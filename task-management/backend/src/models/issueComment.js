const pool = require('../config/db');

const IssueComment = {
  async list({ org_id, issue_id }) {
    const result = await pool.query(
      `SELECT c.id, c.issue_id, c.user_id, c.body, c.created_at, u.name AS user_name
       FROM issue_comments c
       LEFT JOIN users u ON u.id = c.user_id
       WHERE c.org_id = $1 AND c.issue_id = $2
       ORDER BY c.created_at ASC`,
      [org_id, issue_id]
    );
    return result.rows;
  },

  async create({ org_id, issue_id, user_id, body }) {
    const result = await pool.query(
      `INSERT INTO issue_comments (org_id, issue_id, user_id, body)
       VALUES ($1,$2,$3,$4)
       RETURNING id, issue_id, user_id, body, created_at`,
      [org_id, issue_id, user_id || null, body]
    );
    return result.rows[0];
  }
};

module.exports = IssueComment;

