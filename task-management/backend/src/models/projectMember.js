const pool = require('../config/db');

const ProjectMember = {
  async findRole({ org_id, project_id, user_id }) {
    const result = await pool.query(
      `SELECT role
       FROM project_members
       WHERE org_id = $1 AND project_id = $2 AND user_id = $3`,
      [org_id, project_id, user_id]
    );
    return result.rows[0]?.role || null;
  },

  async addMember({ org_id, project_id, user_id, role }) {
    const result = await pool.query(
      `INSERT INTO project_members (org_id, project_id, user_id, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (project_id, user_id) DO UPDATE SET role = EXCLUDED.role
       RETURNING id, org_id, project_id, user_id, role, created_at`,
      [org_id, project_id, user_id, role]
    );
    return result.rows[0];
  },

  async listMembers({ org_id, project_id }) {
    const result = await pool.query(
      `SELECT pm.id, pm.user_id, pm.role, pm.created_at, u.name, u.email
       FROM project_members pm
       JOIN users u ON u.id = pm.user_id
       WHERE pm.org_id = $1 AND pm.project_id = $2
       ORDER BY pm.created_at ASC`,
      [org_id, project_id]
    );
    return result.rows;
  },

  async removeMember({ org_id, project_id, user_id }) {
    const result = await pool.query(
      `DELETE FROM project_members
       WHERE org_id = $1 AND project_id = $2 AND user_id = $3
       RETURNING id`,
      [org_id, project_id, user_id]
    );
    return result.rows[0] || null;
  }
};

module.exports = ProjectMember;

