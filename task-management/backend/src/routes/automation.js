const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/rbacMiddleware');
const pool = require('../config/db');

const router = express.Router();
router.use(authMiddleware);

// GET /automation/rules
router.get('/automation/rules', isAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, project_id, name, enabled, trigger, conditions, actions, created_at
       FROM automation_rules
       WHERE org_id = $1
       ORDER BY created_at DESC`,
      [req.user.org_id]
    );
    res.json({ rules: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /automation/rules
router.post('/automation/rules', isAdmin, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const trigger = req.body?.trigger;
  const actions = req.body?.actions;
  const conditions = req.body?.conditions || null;
  const project_id = req.body?.project_id ? Number(req.body.project_id) : null;

  if (!name) return res.status(400).json({ error: 'Name is required' });
  if (!trigger || typeof trigger !== 'object') return res.status(400).json({ error: 'trigger is required' });
  if (!actions || typeof actions !== 'object') return res.status(400).json({ error: 'actions is required' });

  try {
    const result = await pool.query(
      `INSERT INTO automation_rules (org_id, project_id, name, enabled, trigger, conditions, actions, created_by)
       VALUES ($1,$2,$3,TRUE,$4,$5,$6,$7)
       RETURNING id, name, enabled, trigger, conditions, actions, created_at`,
      [
        req.user.org_id,
        project_id,
        name,
        JSON.stringify(trigger),
        conditions ? JSON.stringify(conditions) : null,
        JSON.stringify(actions),
        req.user.id
      ]
    );
    res.status(201).json({ rule: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /automation/jobs (enqueue) - admin only for now
router.post('/automation/jobs', isAdmin, async (req, res) => {
  const rule_id = req.body?.rule_id ? Number(req.body.rule_id) : null;
  const payload = req.body?.payload || null;
  const run_at = req.body?.run_at || null;

  try {
    const result = await pool.query(
      `INSERT INTO automation_jobs (org_id, rule_id, run_at, status, payload)
       VALUES ($1,$2, COALESCE($3, NOW()), 'queued', $4)
       RETURNING id, status, run_at, created_at`,
      [req.user.org_id, rule_id, run_at, payload ? JSON.stringify(payload) : null]
    );
    res.status(201).json({ job: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

