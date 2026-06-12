const express = require('express');
const router = express.Router();
const { queryAll, queryOne, runSql } = require('../database');

// GET /api/tasks — List all tasks with optional filters
router.get('/', (req, res) => {
  try {
    const { status, category, priority, search, sort } = req.query;

    let query = 'SELECT * FROM tasks WHERE 1=1';
    const params = [];

    if (status === 'completed') {
      query += ' AND is_completed = 1';
    } else if (status === 'pending') {
      query += ' AND is_completed = 0';
    }

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (priority && priority !== 'all') {
      query += ' AND priority = ?';
      params.push(priority);
    }

    if (search) {
      query += ' AND (title LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Sort options
    switch (sort) {
      case 'due_date':
        query += ' ORDER BY due_date ASC';
        break;
      case 'priority':
        query += " ORDER BY CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END";
        break;
      case 'created':
        query += ' ORDER BY created_at DESC';
        break;
      default:
        query += ' ORDER BY is_completed ASC, due_date ASC, created_at DESC';
    }

    const tasks = queryAll(query, params);
    res.json({ success: true, data: tasks });
  } catch (error) {
    console.error('Erro ao listar tarefas:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tasks/meta/categories — List categories (must be before /:id)
router.get('/meta/categories', (req, res) => {
  try {
    const categories = queryAll('SELECT * FROM categories ORDER BY name');
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tasks/:id — Get single task
router.get('/:id', (req, res) => {
  try {
    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [Number(req.params.id)]);
    if (!task) {
      return res.status(404).json({ success: false, error: 'Tarefa não encontrada' });
    }
    res.json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tasks — Create task
router.post('/', (req, res) => {
  try {
    const {
      title,
      description = '',
      due_date = null,
      priority = 'medium',
      category = 'Geral',
      notify_email = true,
      notify_push = true,
      notify_before_minutes = 30,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Título é obrigatório' });
    }

    const result = runSql(
      `INSERT INTO tasks (title, description, due_date, priority, category, notify_email, notify_push, notify_before_minutes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        description.trim(),
        due_date,
        priority,
        category,
        notify_email ? 1 : 0,
        notify_push ? 1 : 0,
        notify_before_minutes,
      ]
    );

    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [result.lastInsertRowid]);
    console.log(`✅ Tarefa criada: "${title}"`);
    res.status(201).json({ success: true, data: task });
  } catch (error) {
    console.error('Erro ao criar tarefa:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/tasks/:id — Update task
router.put('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Tarefa não encontrada' });
    }

    const {
      title = existing.title,
      description = existing.description,
      due_date = existing.due_date,
      priority = existing.priority,
      category = existing.category,
      is_completed = existing.is_completed,
      notify_email = existing.notify_email,
      notify_push = existing.notify_push,
      notify_before_minutes = existing.notify_before_minutes,
    } = req.body;

    // Reset notified flag if due_date changes
    let notified = existing.notified;
    if (due_date !== existing.due_date) {
      notified = 0;
    }

    runSql(
      `UPDATE tasks SET
        title = ?, description = ?, due_date = ?, priority = ?,
        category = ?, is_completed = ?, notify_email = ?, notify_push = ?,
        notify_before_minutes = ?, notified = ?,
        updated_at = datetime('now', 'localtime')
      WHERE id = ?`,
      [
        title, description, due_date, priority, category,
        is_completed ? 1 : 0, notify_email ? 1 : 0, notify_push ? 1 : 0,
        notify_before_minutes, notified, id,
      ]
    );

    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    res.json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/tasks/:id/complete — Toggle task completion
router.patch('/:id/complete', (req, res) => {
  try {
    const id = Number(req.params.id);
    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!task) {
      return res.status(404).json({ success: false, error: 'Tarefa não encontrada' });
    }

    const newStatus = task.is_completed ? 0 : 1;
    runSql(
      `UPDATE tasks SET is_completed = ?, updated_at = datetime('now', 'localtime') WHERE id = ?`,
      [newStatus, id]
    );

    const updated = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/tasks/:id — Delete task
router.delete('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!task) {
      return res.status(404).json({ success: false, error: 'Tarefa não encontrada' });
    }

    runSql('DELETE FROM tasks WHERE id = ?', [id]);
    console.log(`🗑️  Tarefa excluída: "${task.title}"`);
    res.json({ success: true, message: 'Tarefa excluída' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
