const pool = require('../config/db');

const Workflow = {
  async getForProject({ org_id, project_id }) {
    const w = await pool.query(
      `SELECT id, org_id, project_id, name
       FROM workflows
       WHERE org_id = $1 AND project_id = $2`,
      [org_id, project_id]
    );
    const workflow = w.rows[0];
    if (!workflow) return null;

    const statuses = await pool.query(
      `SELECT id, name, category, position
       FROM workflow_statuses
       WHERE org_id = $1 AND workflow_id = $2
       ORDER BY position ASC, id ASC`,
      [org_id, workflow.id]
    );

    const transitions = await pool.query(
      `SELECT id, from_status_id, to_status_id, name, required_project_role
       FROM workflow_transitions
       WHERE org_id = $1 AND workflow_id = $2`,
      [org_id, workflow.id]
    );

    return { workflow, statuses: statuses.rows, transitions: transitions.rows };
  },

  async findTransition({ org_id, workflow_id, from_status_id, to_status_id }) {
    const result = await pool.query(
      `SELECT id, name, required_project_role
       FROM workflow_transitions
       WHERE org_id = $1 AND workflow_id = $2 AND from_status_id = $3 AND to_status_id = $4
       LIMIT 1`,
      [org_id, workflow_id, from_status_id, to_status_id]
    );
    return result.rows[0] || null;
  }
};

module.exports = Workflow;

