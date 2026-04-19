const pool = require('../config/db');

const Notification = {
  async create({ org_id, user_id, type, payload }) {
    const result = await pool.query(
      `INSERT INTO notifications (org_id, user_id, type, payload)
       VALUES ($1,$2,$3,$4)
       RETURNING id, user_id, type, payload, created_at, read_at`,
      [org_id, user_id, type, payload ? JSON.stringify(payload) : null]
    );
    return result.rows[0];
  },

  async list({ org_id, user_id, limit = 50 }) {
    const result = await pool.query(
      `SELECT id, type, payload, created_at, read_at
       FROM notifications
       WHERE org_id = $1 AND user_id = $2
       ORDER BY created_at DESC
       LIMIT $3`,
      [org_id, user_id, limit]
    );
    return result.rows;
  },

  async markRead({ org_id, user_id, id }) {
    const result = await pool.query(
      `UPDATE notifications
       SET read_at = NOW()
       WHERE org_id = $1 AND user_id = $2 AND id = $3
       RETURNING id, read_at`,
      [org_id, user_id, id]
    );
    return result.rows[0] || null;
  }
};

module.exports = Notification;

