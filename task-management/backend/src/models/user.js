const pool = require('../config/db');

const User = {

  async create({ org_id, name, email, password, role, google_id }) {
    const result = await pool.query(
      `INSERT INTO users (org_id, name, email, password, role, google_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [org_id, name, email, password, role || 'member', google_id || null]
    );
    return result.rows[0];
  },

  async findByEmail(email) {
    const result = await pool.query(
      `SELECT * FROM users WHERE email = $1`,
      [email]
    );
    return result.rows[0];
  },

  async findById(id, org_id) {
    const result = await pool.query(
      `SELECT * FROM users WHERE id = $1 AND org_id = $2`,
      [id, org_id]
    );
    return result.rows[0];
  },

  async findByGoogleId(google_id) {
    const result = await pool.query(
      `SELECT * FROM users WHERE google_id = $1`,
      [google_id]
    );
    return result.rows[0];
  },

  async findAllByOrg(org_id) {
    const result = await pool.query(
      `SELECT id, org_id, name, email, role, created_at
       FROM users
       WHERE org_id = $1
       ORDER BY created_at ASC`,
      [org_id]
    );
    return result.rows;
  },

  async updateRole({ org_id, id, role }) {
    const result = await pool.query(
      `UPDATE users
       SET role = $1
       WHERE id = $2 AND org_id = $3
       RETURNING id, org_id, name, email, role, created_at`,
      [role, id, org_id]
    );
    return result.rows[0];
  },

  async deleteById({ org_id, id }) {
    const result = await pool.query(
      `DELETE FROM users
       WHERE id = $1 AND org_id = $2
       RETURNING id, org_id, name, email, role, created_at`,
      [id, org_id]
    );
    return result.rows[0];
  }

};

module.exports = User;