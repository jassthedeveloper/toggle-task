const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { loadProjectByKey, requireProjectRole } = require('../middleware/projectAccess');
const Issue = require('../models/issue');
const Workflow = require('../models/workflow');
const IssueActivity = require('../models/issueActivity');

const router = express.Router();
router.use(authMiddleware);

// GET /projects/:projectKey/workflow
router.get('/projects/:projectKey/workflow', loadProjectByKey, requireProjectRole('viewer'), async (req, res) => {
  try {
    const wf = await Workflow.getForProject({ org_id: req.user.org_id, project_id: req.project.id });
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });
    res.json(wf);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /issues/:issueKey/transition { to_status_id }
router.post('/issues/:issueKey/transition', async (req, res) => {
  const issueKey = String(req.params.issueKey || '').trim().toUpperCase();
  const to_status_id = Number(req.body?.to_status_id);
  if (!issueKey) return res.status(400).json({ error: 'issueKey is required' });
  if (!to_status_id) return res.status(400).json({ error: 'to_status_id is required' });

  try {
    const issue = await Issue.findByKey({ org_id: req.user.org_id, issue_key: issueKey });
    if (!issue) return res.status(404).json({ error: 'Issue not found' });

    // Role check: require developer by default; allow org admin bypass.
    let projectRole = 'project-admin';
    if (req.user.role !== 'admin') {
      const ProjectMember = require('../models/projectMember');
      const role = await ProjectMember.findRole({
        org_id: req.user.org_id,
        project_id: issue.project_id,
        user_id: req.user.id
      });
      if (!role) return res.status(404).json({ error: 'Issue not found' });
      if (role === 'viewer') return res.status(403).json({ error: 'Insufficient project permissions' });
      projectRole = role;
    }

    const wf = await Workflow.getForProject({ org_id: req.user.org_id, project_id: issue.project_id });
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });

    const transition = await Workflow.findTransition({
      org_id: req.user.org_id,
      workflow_id: wf.workflow.id,
      from_status_id: issue.status_id,
      to_status_id
    });
    if (!transition) return res.status(400).json({ error: 'Invalid transition' });

    const required = transition.required_project_role || 'developer';
    const rank = { viewer: 1, developer: 2, 'project-admin': 3 };
    if ((rank[projectRole] || 0) < (rank[required] || 0)) {
      return res.status(403).json({ error: 'Insufficient project permissions' });
    }

    const updated = await Issue.updateFields({
      org_id: req.user.org_id,
      issue_key: issueKey,
      fields: { status_id: to_status_id }
    });

    await IssueActivity.create({
      org_id: req.user.org_id,
      issue_id: updated.id,
      user_id: req.user.id,
      action: 'STATUS_CHANGED',
      changes: { from: issue.status_id, to: to_status_id, transition: transition.name }
    });

    res.json({ issue: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

