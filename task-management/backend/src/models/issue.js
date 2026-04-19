const pool = require('../config/db');

const Issue = {
  async listByProject({ org_id, project_id, limit = 50, offset = 0 }) {
    const result = await pool.query(
      `SELECT i.id, i.issue_key, i.type, i.summary, i.priority, i.created_at, i.updated_at,
              i.rank, i.issue_number,
              ws.name AS status_name, ws.category AS status_category,
              au.id AS assignee_id, au.name AS assignee_name,
              ru.id AS reporter_id, ru.name AS reporter_name
       FROM issues i
       LEFT JOIN workflow_statuses ws ON ws.id = i.status_id
       LEFT JOIN users au ON au.id = i.assignee_id
       LEFT JOIN users ru ON ru.id = i.reporter_id
       WHERE i.org_id = $1 AND i.project_id = $2
       ORDER BY i.rank DESC, i.issue_number DESC
       LIMIT $3 OFFSET $4`,
      [org_id, project_id, limit, offset]
    );
    return result.rows;
  },

  async findByKey({ org_id, issue_key }) {
    const result = await pool.query(
      `SELECT i.*,
              p.key AS project_key, p.name AS project_name, p.type AS project_type,
              ws.name AS status_name, ws.category AS status_category,
              au.name AS assignee_name,
              ru.name AS reporter_name,
              cu.name AS creator_name
       FROM issues i
       JOIN projects p ON p.id = i.project_id
       LEFT JOIN workflow_statuses ws ON ws.id = i.status_id
       LEFT JOIN users au ON au.id = i.assignee_id
       LEFT JOIN users ru ON ru.id = i.reporter_id
       LEFT JOIN users cu ON cu.id = i.created_by
       WHERE i.org_id = $1 AND i.issue_key = $2`,
      [org_id, issue_key]
    );
    return result.rows[0];
  },

  async create({ org_id, project_id, type, summary, description, priority, reporter_id, created_by }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Lock counter row, increment atomically
      const counter = await client.query(
        `UPDATE project_counters
         SET next_issue_number = next_issue_number + 1
         WHERE project_id = $1
         RETURNING next_issue_number`,
        [project_id]
      );
      const nextIssueNumber = Number(counter.rows[0]?.next_issue_number);
      const issueNumber = nextIssueNumber - 1;

      const projectRow = await client.query(
        `SELECT key FROM projects WHERE id = $1 AND org_id = $2`,
        [project_id, org_id]
      );
      const projectKey = projectRow.rows[0]?.key;
      if (!projectKey) throw new Error('Project not found');

      const issueKey = `${projectKey}-${issueNumber}`;

      // Default status: first todo status in workflow
      const statusRes = await client.query(
        `SELECT ws.id
         FROM workflows w
         JOIN workflow_statuses ws ON ws.workflow_id = w.id
         WHERE w.project_id = $1 AND w.org_id = $2 AND ws.category = 'todo'
         ORDER BY ws.position ASC, ws.id ASC
         LIMIT 1`,
        [project_id, org_id]
      );
      const status_id = statusRes.rows[0]?.id || null;

      const inserted = await client.query(
        `INSERT INTO issues (
           org_id, project_id, issue_number, issue_key,
           type, summary, description, status_id, priority,
           reporter_id, created_by, rank
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING *`,
        [
          org_id,
          project_id,
          issueNumber,
          issueKey,
          type,
          summary,
          description || null,
          status_id,
          priority,
          reporter_id || null,
          created_by || null,
          Date.now()
        ]
      );

      await client.query('COMMIT');
      return inserted.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async updateFields({ org_id, issue_key, fields }) {
    const { summary, description, priority, assignee_id, status_id, type } = fields;
    const result = await pool.query(
      `UPDATE issues SET
         summary = COALESCE($1, summary),
         description = COALESCE($2, description),
         priority = COALESCE($3, priority),
         assignee_id = COALESCE($4, assignee_id),
         status_id = COALESCE($5, status_id),
         type = COALESCE($6, type),
         updated_at = NOW()
       WHERE org_id = $7 AND issue_key = $8
       RETURNING *`,
      [summary, description, priority, assignee_id, status_id, type, org_id, issue_key]
    );
    return result.rows[0];
  }
};

module.exports = Issue;

