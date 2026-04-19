const pool = require('./db');

const createTables = async () => {
  try {

    await pool.query(`
      CREATE TABLE IF NOT EXISTS organizations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255),
        role VARCHAR(50) DEFAULT 'member' CHECK (role IN ('admin', 'member')),
        google_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Jira-like core entities
    await pool.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        key VARCHAR(20) NOT NULL,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('scrum', 'kanban')),
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE (org_id, key)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS project_members (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(30) NOT NULL CHECK (role IN ('project-admin', 'developer', 'viewer')),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE (project_id, user_id)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS project_counters (
        project_id INTEGER PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
        next_issue_number INTEGER NOT NULL DEFAULT 1
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS workflows (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE (project_id)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS workflow_statuses (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        workflow_id INTEGER NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
        name VARCHAR(60) NOT NULL,
        category VARCHAR(20) NOT NULL CHECK (category IN ('todo', 'in-progress', 'done')),
        position INTEGER NOT NULL DEFAULT 0
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS workflow_transitions (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        workflow_id INTEGER NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
        from_status_id INTEGER REFERENCES workflow_statuses(id) ON DELETE CASCADE,
        to_status_id INTEGER NOT NULL REFERENCES workflow_statuses(id) ON DELETE CASCADE,
        name VARCHAR(60) NOT NULL,
        required_project_role VARCHAR(30) CHECK (required_project_role IN ('project-admin', 'developer', 'viewer'))
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS issues (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        issue_number INTEGER NOT NULL,
        issue_key VARCHAR(40) NOT NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('epic', 'story', 'task', 'bug')),
        summary VARCHAR(255) NOT NULL,
        description TEXT,
        status_id INTEGER REFERENCES workflow_statuses(id) ON DELETE SET NULL,
        priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        rank BIGINT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE (project_id, issue_number),
        UNIQUE (org_id, issue_key)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS issue_comments (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        issue_id INTEGER NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        body TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS issue_watchers (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        issue_id INTEGER NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE (issue_id, user_id)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS issue_attachments (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        issue_id INTEGER NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        filename VARCHAR(255) NOT NULL,
        mime_type VARCHAR(120),
        size_bytes INTEGER,
        storage_path TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS issue_activity (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        issue_id INTEGER REFERENCES issues(id) ON DELETE SET NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        action VARCHAR(80) NOT NULL,
        changes JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS boards (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        type VARCHAR(20) NOT NULL CHECK (type IN ('scrum', 'kanban')),
        name VARCHAR(255) NOT NULL,
        config JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sprints (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        state VARCHAR(20) NOT NULL DEFAULT 'planned' CHECK (state IN ('planned', 'active', 'completed')),
        goal TEXT,
        start_date DATE,
        end_date DATE,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sprint_issues (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        sprint_id INTEGER NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
        issue_id INTEGER NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE (sprint_id, issue_id)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS saved_filters (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        name VARCHAR(255) NOT NULL,
        jql TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(80) NOT NULL,
        payload JSONB,
        read_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS automation_rules (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        enabled BOOLEAN NOT NULL DEFAULT TRUE,
        trigger JSONB NOT NULL,
        conditions JSONB,
        actions JSONB NOT NULL,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS automation_jobs (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        rule_id INTEGER REFERENCES automation_rules(id) ON DELETE SET NULL,
        run_at TIMESTAMP NOT NULL DEFAULT NOW(),
        status VARCHAR(20) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'succeeded', 'failed')),
        payload JSONB,
        last_error TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Legacy tables (existing app)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'in-progress', 'done')),
        priority VARCHAR(50) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        due_date DATE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        action VARCHAR(50) NOT NULL CHECK (action IN ('CREATED', 'UPDATED', 'DELETED')),
        changes JSONB,
        timestamp TIMESTAMP DEFAULT NOW()
      );
    `);

    // Best-effort migration: if you already have tasks, create a default project per org and import tasks as issues.
    // Safe to run multiple times due to NOT EXISTS/unique constraints.
    await pool.query(`
      INSERT INTO projects (org_id, key, name, type, created_by)
      SELECT o.id, 'TM', 'Task Management', 'kanban', NULL
      FROM organizations o
      WHERE NOT EXISTS (
        SELECT 1 FROM projects p WHERE p.org_id = o.id
      );
    `);

    await pool.query(`
      INSERT INTO project_counters (project_id, next_issue_number)
      SELECT p.id, 1
      FROM projects p
      WHERE NOT EXISTS (
        SELECT 1 FROM project_counters c WHERE c.project_id = p.id
      );
    `);

    // Seed default workflow per project if missing
    await pool.query(`
      INSERT INTO workflows (org_id, project_id, name)
      SELECT p.org_id, p.id, 'Default Workflow'
      FROM projects p
      WHERE NOT EXISTS (SELECT 1 FROM workflows w WHERE w.project_id = p.id);
    `);

    // Seed default statuses (Todo/In Progress/Done) for workflows without statuses
    await pool.query(`
      INSERT INTO workflow_statuses (org_id, workflow_id, name, category, position)
      SELECT w.org_id, w.id, s.name, s.category, s.position
      FROM workflows w
      JOIN (VALUES
        ('To Do', 'todo', 0),
        ('In Progress', 'in-progress', 1),
        ('Done', 'done', 2)
      ) AS s(name, category, position) ON TRUE
      WHERE NOT EXISTS (SELECT 1 FROM workflow_statuses ws WHERE ws.workflow_id = w.id);
    `);

    // Seed basic transitions (from any -> any) for workflows without transitions
    await pool.query(`
      INSERT INTO workflow_transitions (org_id, workflow_id, from_status_id, to_status_id, name, required_project_role)
      SELECT w.org_id, w.id, fs.id, ts.id,
        (fs.name || ' → ' || ts.name) AS name,
        'developer'::varchar
      FROM workflows w
      JOIN workflow_statuses fs ON fs.workflow_id = w.id
      JOIN workflow_statuses ts ON ts.workflow_id = w.id
      WHERE fs.id <> ts.id
        AND NOT EXISTS (SELECT 1 FROM workflow_transitions t WHERE t.workflow_id = w.id);
    `);

    // Create a default board per project if missing
    await pool.query(`
      INSERT INTO boards (org_id, project_id, type, name, config)
      SELECT p.org_id, p.id, p.type, (p.name || ' Board'),
        jsonb_build_object('columns', jsonb_agg(jsonb_build_object('status', ws.name, 'status_id', ws.id) ORDER BY ws.position))
      FROM projects p
      JOIN workflows w ON w.project_id = p.id
      JOIN workflow_statuses ws ON ws.workflow_id = w.id
      WHERE NOT EXISTS (SELECT 1 FROM boards b WHERE b.project_id = p.id)
      GROUP BY p.org_id, p.id, p.type, p.name;
    `);

    // Import tasks into issues (summary/title, description, priority). Status maps into default statuses.
    await pool.query(`
      WITH default_project AS (
        SELECT p.id AS project_id, p.org_id, p.key
        FROM projects p
      ),
      workflow_map AS (
        SELECT w.project_id, ws.id AS status_id, ws.category, ws.name
        FROM workflows w
        JOIN workflow_statuses ws ON ws.workflow_id = w.id
      ),
      task_rows AS (
        SELECT t.*, dp.project_id, dp.key,
          CASE
            WHEN t.status = 'done' THEN 'done'
            WHEN t.status = 'in-progress' THEN 'in-progress'
            ELSE 'todo'
          END AS status_category
        FROM tasks t
        JOIN default_project dp ON dp.org_id = t.org_id
      ),
      rows_to_insert AS (
        SELECT tr.org_id, tr.project_id, tr.id AS legacy_task_id, tr.title, tr.description, tr.priority,
          (SELECT wm.status_id FROM workflow_map wm WHERE wm.project_id = tr.project_id AND wm.category = tr.status_category ORDER BY wm.status_id LIMIT 1) AS status_id
        FROM task_rows tr
      )
      INSERT INTO issues (org_id, project_id, issue_number, issue_key, type, summary, description, status_id, priority, assignee_id, reporter_id, created_by, rank)
      SELECT r.org_id, r.project_id,
        (row_number() OVER (PARTITION BY r.project_id ORDER BY r.legacy_task_id))::int AS issue_number,
        (dp.key || '-' || (row_number() OVER (PARTITION BY r.project_id ORDER BY r.legacy_task_id))::int)::varchar AS issue_key,
        'task'::varchar AS type,
        r.title AS summary,
        r.description,
        r.status_id,
        CASE WHEN r.priority IN ('low','medium','high') THEN r.priority ELSE 'medium' END::varchar AS priority,
        NULL, NULL, NULL,
        r.legacy_task_id::bigint
      FROM rows_to_insert r
      JOIN projects dp ON dp.id = r.project_id
      WHERE NOT EXISTS (SELECT 1 FROM issues i WHERE i.org_id = r.org_id);
    `);

    console.log('All tables created successfully');
    process.exit(0);

  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  }
};

createTables();