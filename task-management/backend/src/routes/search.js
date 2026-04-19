const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const pool = require('../config/db');
const { parseJql, buildSqlFromClauses } = require('../lib/jql');

const router = express.Router();
router.use(authMiddleware);

// GET /search?jql=...
router.get('/search', async (req, res) => {
  const jql = String(req.query.jql || '').trim();
  if (!jql) return res.status(400).json({ error: 'jql is required' });

  try {
    const clauses = parseJql(jql);
    const { sql, params } = buildSqlFromClauses({ clauses, org_id: req.user.org_id, user: req.user });
    const result = await pool.query(sql, params);
    res.json({ issues: result.rows });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Invalid JQL' });
  }
});

module.exports = router;

