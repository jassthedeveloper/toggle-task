const pool = require('../config/db');

const Sprint = {
  async listByProject({ org_id, project_id }) {
    const result = await pool.query(
      `SELECT id, name, state, goal, start_date, end_date, created_at
       FROM sprints
       WHERE org_id = $1 AND project_id = $2
       ORDER BY created_at DESC`,
      [org_id, project_id]
    );
    return result.rows;
  },

  async create({ org_id, project_id, name, goal, start_date, end_date, created_by }) {
    const result = await pool.query(
      `INSERT INTO sprints (org_id, project_id, name, goal, start_date, end_date, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, name, state, goal, start_date, end_date, created_at`,
      [org_id, project_id, name, goal || null, start_date || null, end_date || null, created_by || null]
    );
    return result.rows[0];
  },

  async setState({ org_id, sprint_id, state }) {
    const result = await pool.query(
      `UPDATE sprints
       SET state = $1
       WHERE org_id = $2 AND id = $3
       RETURNING id, name, state, goal, start_date, end_date, created_at`,
      [state, org_id, sprint_id]
    );
    return result.rows[0] || null;
  }
};

module.exports = Sprint;

