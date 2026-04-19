const pool = require('../config/db');

const IssueActivity = {
  async create({ org_id, issue_id, user_id, action, changes }) {
    const result = await pool.query(
      `INSERT INTO issue_activity (org_id, issue_id, user_id, action, changes)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, issue_id, user_id, action, changes, created_at`,
      [org_id, issue_id || null, user_id || null, action, changes ? JSON.stringify(changes) : null]
    );
    return result.rows[0];
  },

  async list({ org_id, issue_id }) {
    const result = await pool.query(
      `SELECT a.*, u.name AS user_name
       FROM issue_activity a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE a.org_id = $1 AND a.issue_id = $2
       ORDER BY a.created_at ASC`,
      [org_id, issue_id]
    );
    return result.rows;
  }
};

module.exports = IssueActivity;

