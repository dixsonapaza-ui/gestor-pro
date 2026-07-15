const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const isPostgres = !!process.env.DATABASE_URL;
let db = null;
let pgPool = null;

if (isPostgres) {
  console.log('Using PostgreSQL database...');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false // Required for serverless platforms like Neon, Render, etc.
    }
  });
} else {
  // Ensure data directory exists
  const dbPath = process.env.DB_PATH || './data/database.sqlite';
  const dbDir = path.dirname(path.resolve(dbPath));
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('Error opening database:', err.message);
    } else {
      console.log('Connected to SQLite database at:', dbPath);
      // Enable WAL mode for better concurrent read/write performance
      db.run('PRAGMA journal_mode=WAL');
      // Enforce foreign key constraints
      db.run('PRAGMA foreign_keys=ON');
    }
  });
}

// Convert SQLite parameter placeholders (?) to PostgreSQL style ($1, $2, ...)
function sqliteToPgQuery(sql) {
  let index = 1;
  let pgSql = sql.replace(/\?/g, () => `$${index++}`);
  
  // Translate SQL table types if running schema initialization
  pgSql = pgSql.replace(/INTEGER PRIMARY KEY AUTOINCREMENT/gi, 'SERIAL PRIMARY KEY');
  pgSql = pgSql.replace(/DATETIME/gi, 'TIMESTAMP');
  pgSql = pgSql.replace(/CHECK\s*\(\s*role\s+IN\s+\(\s*'admin'\s*,\s*'colaborador'\s*\)\s*\)/gi, '');
  pgSql = pgSql.replace(/CHECK\s*\(\s*status\s+IN\s+\(\s*'Pendiente'\s*,\s*'En Progreso'\s*,\s*'Finalizado'\s*\)\s*\)/gi, '');
  pgSql = pgSql.replace(/CHECK\s*\(\s*priority\s+IN\s+\(\s*'Alta'\s*,\s*'Media'\s*,\s*'Baja'\s*\)\s*\)/gi, '');
  
  return pgSql;
}

// Helper functions for Promises
const query = {
  async run(sql, params = []) {
    if (isPostgres) {
      const pgSql = sqliteToPgQuery(sql);
      let finalSql = pgSql;
      const isInsert = sql.trim().toUpperCase().startsWith('INSERT');
      if (isInsert && !pgSql.toUpperCase().includes('RETURNING')) {
        finalSql = `${pgSql} RETURNING id`;
      }
      
      const res = await pgPool.query(finalSql, params);
      const insertedId = res.rows[0]?.id;
      return { id: insertedId, changes: res.rowCount };
    } else {
      return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, changes: this.changes });
        });
      });
    }
  },
  async get(sql, params = []) {
    if (isPostgres) {
      const pgSql = sqliteToPgQuery(sql);
      const res = await pgPool.query(pgSql, params);
      return res.rows[0] || null;
    } else {
      return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });
    }
  },
  async all(sql, params = []) {
    if (isPostgres) {
      const pgSql = sqliteToPgQuery(sql);
      const res = await pgPool.query(pgSql, params);
      return res.rows;
    } else {
      return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });
    }
  }
};

// Initialize schema and seed data
async function initDatabase() {
  try {
    // Create Users table
    await query.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin', 'colaborador')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Projects table
    await query.run(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL CHECK(status IN ('Pendiente', 'En Progreso', 'Finalizado')) DEFAULT 'Pendiente',
        start_date TEXT NOT NULL,
        due_date TEXT NOT NULL,
        priority TEXT NOT NULL CHECK(priority IN ('Alta', 'Media', 'Baja')) DEFAULT 'Media',
        responsible_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (responsible_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    // Create Project Assignments (Collaborators) table
    await query.run(`
      CREATE TABLE IF NOT EXISTS project_assignments (
        project_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (project_id, user_id),
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create Comments table
    await query.run(`
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create Notes table
    await query.run(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content TEXT NOT NULL,
        user_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create Note History table
    await query.run(`
      CREATE TABLE IF NOT EXISTS note_histories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        note_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        user_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('Database tables verified/created successfully.');

    // Seed default users if empty
    const userCount = await query.get('SELECT COUNT(*) as count FROM users');
    if (userCount.count === 0) {
      console.log('Seeding initial users...');
      const adminPass = await bcrypt.hash('admin123', 10);
      const user1Pass = await bcrypt.hash('user123', 10);
      const user2Pass = await bcrypt.hash('user123', 10);

      const adminId = (await query.run(
        'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
        ['admin', adminPass, 'Administrador Principal', 'admin']
      )).id;

      const user1Id = (await query.run(
        'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
        ['juan', user1Pass, 'Juan Pérez', 'colaborador']
      )).id;

      const user2Id = (await query.run(
        'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
        ['maria', user2Pass, 'María Gómez', 'colaborador']
      )).id;

      console.log('Users seeded successfully. Inserting seed projects...');

      // Seed default projects
      const p1Id = (await query.run(`
        INSERT INTO projects (name, description, status, start_date, due_date, priority, responsible_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          'Rediseño de Sitio Web',
          'Actualizar la web corporativa a una SPA interactiva moderna, responsiva y con soporte multi-idioma.',
          'En Progreso',
          '2026-07-01',
          '2026-08-15',
          'Alta',
          adminId
        ]
      )).id;

      const p2Id = (await query.run(`
        INSERT INTO projects (name, description, status, start_date, due_date, priority, responsible_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          'Migración de Base de Datos',
          'Migrar datos del servidor local heredado a una instancia en la nube para mejorar la disponibilidad.',
          'Pendiente',
          '2026-08-01',
          '2026-09-30',
          'Media',
          user1Id
        ]
      )).id;

      const p3Id = (await query.run(`
        INSERT INTO projects (name, description, status, start_date, due_date, priority, responsible_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          'Capacitación de Seguridad IT',
          'Realizar talleres y evaluaciones de seguridad informática para todo el personal administrativo.',
          'Finalizado',
          '2026-06-10',
          '2026-07-10',
          'Baja',
          user2Id
        ]
      )).id;

      // Seed assignments
      // Juan is collaborator in Project 1 (Rediseño de Sitio Web)
      await query.run('INSERT INTO project_assignments (project_id, user_id) VALUES (?, ?)', [p1Id, user1Id]);
      // María is collaborator in Project 1 (Rediseño de Sitio Web)
      await query.run('INSERT INTO project_assignments (project_id, user_id) VALUES (?, ?)', [p1Id, user2Id]);
      // María is collaborator in Project 2 (Migración de Base de Datos)
      await query.run('INSERT INTO project_assignments (project_id, user_id) VALUES (?, ?)', [p2Id, user2Id]);

      // Seed comments
      await query.run(
        'INSERT INTO comments (project_id, user_id, content) VALUES (?, ?, ?)',
        [p1Id, user1Id, 'He completado los bocetos iniciales de la landing page. Subiré los mocks pronto.']
      );
      await query.run(
        'INSERT INTO comments (project_id, user_id, content) VALUES (?, ?, ?)',
        [p1Id, adminId, 'Excelente trabajo, Juan. Asegúrate de coordinar la paleta de colores con María.']
      );
      await query.run(
        'INSERT INTO comments (project_id, user_id, content) VALUES (?, ?, ?)',
        [p3Id, user2Id, 'Capacitación finalizada con éxito. 95% de asistencia registrada.']
      );

      console.log('Seed data inserted successfully.');
    }
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

module.exports = {
  db,
  query,
  initDatabase
};
