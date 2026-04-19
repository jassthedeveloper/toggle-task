const pool = require('../config/db');

const Project = {
  async listForUser({ org_id, user_id, is_org_admin }) {
    if (is_org_admin) {
      const result = await pool.query(
        `SELECT id, org_id, key, name, type, created_at
         FROM projects
         WHERE org_id = $1
         ORDER BY created_at DESC`,
        [org_id]
      );
      return result.rows;
    }

    const result = await pool.query(
      `SELECT p.id, p.org_id, p.key, p.name, p.type, p.created_at, pm.role AS project_role
       FROM projects p
       JOIN project_members pm ON pm.project_id = p.id
       WHERE p.org_id = $1 AND pm.user_id = $2
       ORDER BY p.created_at DESC`,
      [org_id, user_id]
    );
    return result.rows;
  },

  async findByKey({ org_id, key }) {
    const result = await pool.query(
      `SELECT id, org_id, key, name, type, created_by, created_at
       FROM projects
       WHERE org_id = $1 AND key = $2`,
      [org_id, key]
    );
    return result.rows[0];
  },

  async create({ org_id, key, name, type, created_by }) {
    const result = await pool.query(
      `INSERT INTO projects (org_id, key, name, type, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, org_id, key, name, type, created_by, created_at`,
      [org_id, key, name, type, created_by || null]
    );
    return result.rows[0];
  }
};

module.exports = Project;

