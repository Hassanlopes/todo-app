const express = require('express');
const router = express.Router();
const { queryAll, runSql } = require('../database');

// GET /api/sushi — Return both counters
router.get('/', (req, res) => {
  try {
    const counters = queryAll('SELECT * FROM sushi_counters ORDER BY id ASC');
    res.json({ success: true, data: counters });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/sushi/:id/increment
router.post('/:id/increment', (req, res) => {
  try {
    const id = Number(req.params.id);
    runSql('UPDATE sushi_counters SET count = count + 1 WHERE id = ?', [id]);
    const updated = queryAll('SELECT * FROM sushi_counters ORDER BY id ASC');
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/sushi/:id/decrement
router.post('/:id/decrement', (req, res) => {
  try {
    const id = Number(req.params.id);
    // Prevent negative sushi (unless they threw it up, but let's assume not)
    runSql('UPDATE sushi_counters SET count = MAX(0, count - 1) WHERE id = ?', [id]);
    const updated = queryAll('SELECT * FROM sushi_counters ORDER BY id ASC');
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/sushi/reset
router.post('/reset', (req, res) => {
  try {
    runSql('UPDATE sushi_counters SET count = 0');
    const updated = queryAll('SELECT * FROM sushi_counters ORDER BY id ASC');
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
