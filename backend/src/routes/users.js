const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// GET /api/users - List all users (All authenticated users can see this, to select collaborators/responsibles)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const users = await query.all('SELECT id, username, name, role, created_at FROM users ORDER BY name ASC');
    res.json(users);
  } catch (error) {
    console.error('List users error:', error);
    res.status(500).json({ error: 'Error interno al obtener usuarios.' });
  }
});

// GET /api/users/:id - Get user by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const user = await query.get('SELECT id, username, name, role, created_at FROM users WHERE id = ?', [req.params.id]);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Error al obtener el usuario.' });
  }
});

// POST /api/users - Create a user (Admin only)
router.post('/', authenticateToken, requireRole('admin'), async (req, res) => {
  const { username, password, name, role } = req.body;

  if (!username || !password || !name || !role) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios (username, password, name, role).' });
  }

  if (role !== 'admin' && role !== 'colaborador') {
    return res.status(400).json({ error: 'Rol inválido. Debe ser admin o colaborador.' });
  }

  try {
    // Check if user already exists
    const existing = await query.get('SELECT id FROM users WHERE username = ?', [username]);
    if (existing) {
      return res.status(400).json({ error: 'El nombre de usuario ya está registrado.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await query.run(
      'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
      [username, hashedPassword, name, role]
    );

    res.status(201).json({
      message: 'Usuario creado con éxito.',
      user: {
        id: result.id,
        username,
        name,
        role
      }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Error al crear el usuario.' });
  }
});

// PUT /api/users/:id - Update user details (Admin only)
router.put('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  const { username, password, name, role } = req.body;
  const userId = req.params.id;

  if (!username || !name || !role) {
    return res.status(400).json({ error: 'Username, name y role son requeridos.' });
  }

  if (role !== 'admin' && role !== 'colaborador') {
    return res.status(400).json({ error: 'Rol inválido. Debe ser admin o colaborador.' });
  }

  try {
    // Check if user exists
    const user = await query.get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    // Check username conflict
    const usernameConflict = await query.get('SELECT id FROM users WHERE username = ? AND id != ?', [username, userId]);
    if (usernameConflict) {
      return res.status(400).json({ error: 'El nombre de usuario ya está en uso.' });
    }

    let updateSql = 'UPDATE users SET username = ?, name = ?, role = ?';
    let params = [username, name, role];

    if (password && password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateSql += ', password = ?';
      params.push(hashedPassword);
    }

    updateSql += ' WHERE id = ?';
    params.push(userId);

    await query.run(updateSql, params);

    res.json({
      message: 'Usuario actualizado con éxito.',
      user: {
        id: userId,
        username,
        name,
        role
      }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Error al actualizar el usuario.' });
  }
});

// DELETE /api/users/:id - Delete a user (Admin only)
router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  const userId = req.params.id;

  if (parseInt(userId) === req.user.id) {
    return res.status(400).json({ error: 'No puedes eliminar tu propio usuario administrador.' });
  }

  try {
    const user = await query.get('SELECT id FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    await query.run('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ message: 'Usuario eliminado correctamente.' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Error al eliminar el usuario.' });
  }
});

module.exports = router;
