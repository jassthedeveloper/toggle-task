const pool = require('../config/db');

const Task = {

  async create({ org_id, created_by, title, description, status, priority, due_date }) {
    const result = await pool.query(
      `INSERT INTO tasks (org_id, created_by, title, description, status, priority, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [org_id, created_by, title, description, status || 'pending', priority || 'medium', due_date || null]
    );
    return result.rows[0];
  },

  async findAll(org_id, created_by = null) {
    if (created_by) {
      const result = await pool.query(
        `SELECT tasks.*, users.name as creator_name 
         FROM tasks JOIN users ON tasks.created_by = users.id
         WHERE tasks.org_id = $1 AND tasks.created_by = $2
         ORDER BY tasks.created_at DESC`,
        [org_id, created_by]
      );
      return result.rows;
    }
    const result = await pool.query(
      `SELECT tasks.*, users.name as creator_name 
       FROM tasks JOIN users ON tasks.created_by = users.id
       WHERE tasks.org_id = $1
       ORDER BY tasks.created_at DESC`,
      [org_id]
    );
    return result.rows;
  },

  async findById(id, org_id) {
    const result = await pool.query(
      `SELECT tasks.*, users.name as creator_name 
       FROM tasks JOIN users ON tasks.created_by = users.id
       WHERE tasks.id = $1 AND tasks.org_id = $2`,
      [id, org_id]
    );
    return result.rows[0];
  },

  async update(id, org_id, fields) {
    const { title, description, status, priority, due_date } = fields;
    const result = await pool.query(
      `UPDATE tasks SET
         title = COALESCE($1, title),
         description = COALESCE($2, description),
         status = COALESCE($3, status),
         priority = COALESCE($4, priority),
         due_date = COALESCE($5, due_date),
         updated_at = NOW()
       WHERE id = $6 AND org_id = $7
       RETURNING *`,
      [title, description, status, priority, due_date, id, org_id]
    );
    return result.rows[0];
  },

  async delete(id, org_id) {
    const result = await pool.query(
      `DELETE FROM tasks WHERE id = $1 AND org_id = $2 RETURNING *`,
      [id, org_id]
    );
    return result.rows[0];
  },

  async statsByStatus(org_id, created_by = null) {
    if (created_by) {
      const result = await pool.query(
        `SELECT status, COUNT(*)::int as count
         FROM tasks
         WHERE org_id = $1 AND created_by = $2
         GROUP BY status`,
        [org_id, created_by]
      );
      return result.rows;
    }

    const result = await pool.query(
      `SELECT status, COUNT(*)::int as count
       FROM tasks
       WHERE org_id = $1
       GROUP BY status`,
      [org_id]
    );
    return result.rows;
  }

};

module.exports = Task;