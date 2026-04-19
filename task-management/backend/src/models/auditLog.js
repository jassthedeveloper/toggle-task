const pool = require('../config/db');

const AuditLog = {

  async create({ org_id, task_id, user_id, action, changes }) {
    const result = await pool.query(
      `INSERT INTO audit_logs (org_id, task_id, user_id, action, changes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [org_id, task_id, user_id, action, changes ? JSON.stringify(changes) : null]
    );
    return result.rows[0];
  },

  async findByTaskId(task_id, org_id) {
    const result = await pool.query(
      `SELECT audit_logs.*, users.name as user_name
       FROM audit_logs JOIN users ON audit_logs.user_id = users.id
       WHERE audit_logs.task_id = $1 AND audit_logs.org_id = $2
       ORDER BY audit_logs.timestamp ASC`,
      [task_id, org_id]
    );
    return result.rows;
  }

};

module.exports = AuditLog;