const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/notes - List all notes
router.get('/', authenticateToken, async (req, res) => {
  try {
    const notes = await query.all(`
      SELECT n.*, u.name as user_name, u.role as user_role 
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      ORDER BY n.updated_at DESC
    `);
    res.json(notes);
  } catch (error) {
    console.error('List notes error:', error);
    res.status(500).json({ error: 'Error al obtener las notas.' });
  }
});

// GET /api/notes/:id/history - Get note history
router.get('/:id/history', authenticateToken, async (req, res) => {
  const noteId = req.params.id;
  try {
    const history = await query.all(`
      SELECT h.*, u.name as user_name, u.role as user_role 
      FROM note_histories h
      LEFT JOIN users u ON h.user_id = u.id
      WHERE h.note_id = ?
      ORDER BY h.created_at DESC
    `, [noteId]);
    res.json(history);
  } catch (error) {
    console.error('Get note history error:', error);
    res.status(500).json({ error: 'Error al obtener el historial de la nota.' });
  }
});

// POST /api/notes - Create a new note
router.post('/', authenticateToken, async (req, res) => {
  const { content } = req.body;

  if (!content || content.trim() === '') {
    return res.status(400).json({ error: 'El contenido de la nota es requerido.' });
  }

  try {
    // Insert into notes
    const result = await query.run(
      'INSERT INTO notes (content, user_id) VALUES (?, ?)',
      [content, req.user.id]
    );

    const noteId = result.id;

    // Save initial history
    await query.run(
      'INSERT INTO note_histories (note_id, content, user_id) VALUES (?, ?, ?)',
      [noteId, content, req.user.id]
    );

    const newNote = await query.get(`
      SELECT n.*, u.name as user_name, u.role as user_role 
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE n.id = ?
    `, [noteId]);

    res.status(201).json(newNote);
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({ error: 'Error al crear la nota.' });
  }
});

// PUT /api/notes/:id - Update an existing note
router.put('/:id', authenticateToken, async (req, res) => {
  const noteId = req.params.id;
  const { content } = req.body;

  if (!content || content.trim() === '') {
    return res.status(400).json({ error: 'El contenido de la nota es requerido.' });
  }

  try {
    const existingNote = await query.get('SELECT * FROM notes WHERE id = ?', [noteId]);
    if (!existingNote) {
      return res.status(404).json({ error: 'Nota no encontrada.' });
    }

    // Update note content and updated_at
    const updated_at = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await query.run(
      'UPDATE notes SET content = ?, updated_at = ?, user_id = ? WHERE id = ?',
      [content, updated_at, req.user.id, noteId]
    );

    // Add to history
    await query.run(
      'INSERT INTO note_histories (note_id, content, user_id) VALUES (?, ?, ?)',
      [noteId, content, req.user.id]
    );

    const updatedNote = await query.get(`
      SELECT n.*, u.name as user_name, u.role as user_role 
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE n.id = ?
    `, [noteId]);

    res.json(updatedNote);
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({ error: 'Error al actualizar la nota.' });
  }
});

// DELETE /api/notes/:id - Delete a note
router.delete('/:id', authenticateToken, async (req, res) => {
  const noteId = req.params.id;

  try {
    const existingNote = await query.get('SELECT * FROM notes WHERE id = ?', [noteId]);
    if (!existingNote) {
      return res.status(404).json({ error: 'Nota no encontrada.' });
    }

    // Deleting the note will cascade and delete its history due to FOREIGN KEY ON DELETE CASCADE
    await query.run('DELETE FROM notes WHERE id = ?', [noteId]);
    res.json({ message: 'Nota eliminada con éxito.' });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({ error: 'Error al eliminar la nota.' });
  }
});

module.exports = router;
