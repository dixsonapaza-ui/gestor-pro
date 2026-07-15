const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// GET /api/projects/stats - Dashboard stats
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    let projectQuery = 'SELECT id, status, responsible_id FROM projects';
    let params = [];

    // Colaboradores only see stats for their own projects
    if (req.user.role === 'colaborador') {
      projectQuery = `
        SELECT DISTINCT p.id, p.status 
        FROM projects p 
        LEFT JOIN project_assignments pa ON p.id = pa.project_id 
        WHERE p.responsible_id = ? OR pa.user_id = ?
      `;
      params = [req.user.id, req.user.id];
    }

    const projects = await query.all(projectQuery, params);
    
    // Count stats
    const total = projects.length;
    const pending = projects.filter(p => p.status === 'Pendiente').length;
    const inProgress = projects.filter(p => p.status === 'En Progreso').length;
    const completed = projects.filter(p => p.status === 'Finalizado').length;

    // Colaboradores count
    let collaboratorsCount = 0;
    if (req.user.role === 'admin') {
      const colabs = await query.get("SELECT COUNT(*) as count FROM users WHERE role = 'colaborador'");
      collaboratorsCount = colabs.count;
    } else {
      // For colaborador, count unique teammates across their assigned projects
      const team = await query.get(`
        SELECT COUNT(DISTINCT pa.user_id) as count 
        FROM project_assignments pa
        WHERE pa.project_id IN (
          SELECT DISTINCT p.id 
          FROM projects p 
          LEFT JOIN project_assignments pa2 ON p.id = pa2.project_id 
          WHERE p.responsible_id = ? OR pa2.user_id = ?
        ) AND pa.user_id != ?
      `, [req.user.id, req.user.id, req.user.id]);
      collaboratorsCount = team.count;
    }

    res.json({
      total,
      pending,
      inProgress,
      completed,
      collaboratorsCount
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas del dashboard.' });
  }
});

// GET /api/projects - List projects with filters and search
router.get('/', authenticateToken, async (req, res) => {
  const { status, priority, search } = req.query;

  try {
    let sql = '';
    let params = [];

    // Base query depends on role
    if (req.user.role === 'admin') {
      sql = `
        SELECT p.*, u.name as responsible_name 
        FROM projects p 
        LEFT JOIN users u ON p.responsible_id = u.id
        WHERE 1=1
      `;
    } else {
      sql = `
        SELECT DISTINCT p.*, u.name as responsible_name 
        FROM projects p 
        LEFT JOIN users u ON p.responsible_id = u.id
        LEFT JOIN project_assignments pa ON p.id = pa.project_id 
        WHERE (p.responsible_id = ? OR pa.user_id = ?)
      `;
      params.push(req.user.id, req.user.id);
    }

    // Apply Filters
    if (status) {
      sql += ' AND p.status = ?';
      params.push(status);
    }
    if (priority) {
      sql += ' AND p.priority = ?';
      params.push(priority);
    }
    if (search) {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY p.created_at DESC';

    const projects = await query.all(sql, params);

    // Fetch collaborators and comments counts for these projects
    const allAssignments = await query.all(`
      SELECT pa.project_id, pa.user_id, u.name, u.role, u.username
      FROM project_assignments pa
      JOIN users u ON pa.user_id = u.id
    `);

    // Attach collaborators to each project
    const projectsWithDetails = projects.map(project => {
      const collaborators = allAssignments
        .filter(a => a.project_id === project.id)
        .map(a => ({ id: a.user_id, name: a.name, role: a.role, username: a.username }));

      return {
        ...project,
        collaborators
      };
    });

    res.json(projectsWithDetails);
  } catch (error) {
    console.error('List projects error:', error);
    res.status(500).json({ error: 'Error al obtener proyectos.' });
  }
});

// GET /api/projects/:id - Get project by ID
router.get('/:id', authenticateToken, async (req, res) => {
  const projectId = req.params.id;

  try {
    const project = await query.get(`
      SELECT p.*, u.name as responsible_name, u.username as responsible_username
      FROM projects p
      LEFT JOIN users u ON p.responsible_id = u.id
      WHERE p.id = ?
    `, [projectId]);

    if (!project) {
      return res.status(404).json({ error: 'Proyecto no encontrado.' });
    }

    // Check permissions for colaborador
    if (req.user.role === 'colaborador') {
      const isAssigned = await query.get(
        'SELECT 1 FROM project_assignments WHERE project_id = ? AND user_id = ?',
        [projectId, req.user.id]
      );
      if (!isAssigned && project.responsible_id !== req.user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver este proyecto.' });
      }
    }

    // Get collaborators
    const collaborators = await query.all(`
      SELECT u.id, u.name, u.role, u.username
      FROM project_assignments pa
      JOIN users u ON pa.user_id = u.id
      WHERE pa.project_id = ?
    `, [projectId]);

    // Get comments
    const comments = await query.all(`
      SELECT c.*, u.name as user_name, u.role as user_role
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.project_id = ?
      ORDER BY c.created_at DESC
    `, [projectId]);

    res.json({
      ...project,
      collaborators,
      comments
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Error al obtener el proyecto.' });
  }
});

// POST /api/projects - Create a project (Admin only)
router.post('/', authenticateToken, requireRole('admin'), async (req, res) => {
  const { name, description, status, start_date, due_date, priority, responsible_id, collaborators } = req.body;

  if (!name || !start_date || !due_date || !priority || !responsible_id) {
    return res.status(400).json({ error: 'Los campos nombre, fecha inicio, fecha límite, prioridad y responsable son requeridos.' });
  }

  try {
    // Insert project
    const result = await query.run(`
      INSERT INTO projects (name, description, status, start_date, due_date, priority, responsible_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [name, description || '', status || 'Pendiente', start_date, due_date, priority, responsible_id]);

    const projectId = result.id;

    // Insert collaborators (assignments)
    if (collaborators && Array.isArray(collaborators)) {
      for (const userId of collaborators) {
        await query.run(
          'INSERT OR IGNORE INTO project_assignments (project_id, user_id) VALUES (?, ?)',
          [projectId, userId]
        );
      }
    }

    res.status(201).json({
      message: 'Proyecto creado con éxito.',
      id: projectId
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Error al crear el proyecto.' });
  }
});

// PUT /api/projects/:id - Update project
router.put('/:id', authenticateToken, async (req, res) => {
  const projectId = req.params.id;
  const { name, description, status, start_date, due_date, priority, responsible_id, collaborators } = req.body;

  try {
    const project = await query.get('SELECT * FROM projects WHERE id = ?', [projectId]);
    if (!project) {
      return res.status(404).json({ error: 'Proyecto no encontrado.' });
    }

    // Authorization checks
    if (req.user.role === 'colaborador') {
      // Check if colaborador is assigned or responsible
      const isAssigned = await query.get(
        'SELECT 1 FROM project_assignments WHERE project_id = ? AND user_id = ?',
        [projectId, req.user.id]
      );
      if (!isAssigned && project.responsible_id !== req.user.id) {
        return res.status(403).json({ error: 'No tienes permiso para actualizar este proyecto.' });
      }

      // Colaboradores can ONLY update status
      if (!status) {
        return res.status(400).json({ error: 'Los colaboradores solo pueden actualizar el estado del proyecto.' });
      }

      await query.run('UPDATE projects SET status = ? WHERE id = ?', [status, projectId]);
      return res.json({ message: 'Estado del proyecto actualizado con éxito.' });
    }

    // If Admin, full update is allowed
    if (!name || !start_date || !due_date || !priority) {
      return res.status(400).json({ error: 'Los campos nombre, fecha inicio, fecha límite y prioridad son requeridos.' });
    }

    await query.run(`
      UPDATE projects 
      SET name = ?, description = ?, status = ?, start_date = ?, due_date = ?, priority = ?, responsible_id = ?
      WHERE id = ?
    `, [name, description || '', status || 'Pendiente', start_date, due_date, priority, responsible_id || null, projectId]);

    // Update collaborators (delete old ones and insert new ones)
    await query.run('DELETE FROM project_assignments WHERE project_id = ?', [projectId]);
    if (collaborators && Array.isArray(collaborators)) {
      for (const userId of collaborators) {
        await query.run(
          'INSERT OR IGNORE INTO project_assignments (project_id, user_id) VALUES (?, ?)',
          [projectId, userId]
        );
      }
    }

    res.json({ message: 'Proyecto actualizado con éxito.' });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Error al actualizar el proyecto.' });
  }
});

// DELETE /api/projects/:id - Delete project (Admin only)
router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  const projectId = req.params.id;

  try {
    const project = await query.get('SELECT id FROM projects WHERE id = ?', [projectId]);
    if (!project) {
      return res.status(404).json({ error: 'Proyecto no encontrado.' });
    }

    await query.run('DELETE FROM projects WHERE id = ?', [projectId]);
    res.json({ message: 'Proyecto eliminado con éxito.' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Error al eliminar el proyecto.' });
  }
});

// POST /api/projects/:id/comments - Add a comment
router.post('/:id/comments', authenticateToken, async (req, res) => {
  const projectId = req.params.id;
  const { content } = req.body;

  if (!content || content.trim() === '') {
    return res.status(400).json({ error: 'El contenido del comentario es requerido.' });
  }

  try {
    const project = await query.get('SELECT responsible_id FROM projects WHERE id = ?', [projectId]);
    if (!project) {
      return res.status(404).json({ error: 'Proyecto no encontrado.' });
    }

    // Verify assignment / access
    if (req.user.role === 'colaborador') {
      const isAssigned = await query.get(
        'SELECT 1 FROM project_assignments WHERE project_id = ? AND user_id = ?',
        [projectId, req.user.id]
      );
      if (!isAssigned && project.responsible_id !== req.user.id) {
        return res.status(403).json({ error: 'No tienes permiso para comentar en este proyecto.' });
      }
    }

    const result = await query.run(
      'INSERT INTO comments (project_id, user_id, content) VALUES (?, ?, ?)',
      [projectId, req.user.id, content]
    );

    const newComment = await query.get(`
      SELECT c.*, u.name as user_name, u.role as user_role
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `, [result.id]);

    res.status(201).json(newComment);
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Error al agregar el comentario.' });
  }
});

module.exports = router;
