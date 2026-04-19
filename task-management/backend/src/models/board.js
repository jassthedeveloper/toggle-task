const pool = require('../config/db');

const Board = {
  async getByProject({ org_id, project_id }) {
    const result = await pool.query(
      `SELECT id, org_id, project_id, type, name, config, created_at
       FROM boards
       WHERE org_id = $1 AND project_id = $2
       ORDER BY id ASC
       LIMIT 1`,
      [org_id, project_id]
    );
    return result.rows[0] || null;
  }
};

module.exports = Board;

