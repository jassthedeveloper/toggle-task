const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { loadProjectByKey, requireProjectRole } = require('../middleware/projectAccess');
const Issue = require('../models/issue');
const IssueComment = require('../models/issueComment');
const IssueActivity = require('../models/issueActivity');
const Notification = require('../models/notification');

const router = express.Router();
router.use(authMiddleware);

// GET /projects/:projectKey/issues
router.get('/projects/:projectKey/issues', loadProjectByKey, requireProjectRole('viewer'), async (req, res) => {
  try {
    const issues = await Issue.listByProject({
      org_id: req.user.org_id,
      project_id: req.project.id,
      limit: Math.min(Number(req.query.limit) || 50, 200),
      offset: Math.max(Number(req.query.offset) || 0, 0)
    });
    res.json({ project: req.project, issues });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /projects/:projectKey/issues
router.post('/projects/:projectKey/issues', loadProjectByKey, requireProjectRole('developer'), async (req, res) => {
  const { type, summary, description, priority } = req.body || {};
  const normalizedType =
    type === 'epic' ? 'epic' :
    type === 'story' ? 'story' :
    type === 'bug' ? 'bug' :
    'task';

  const normalizedPriority =
    priority === 'low' ? 'low' :
    priority === 'high' ? 'high' :
    'medium';

  const s = String(summary || '').trim();
  if (!s) return res.status(400).json({ error: 'Summary is required' });

  try {
    const issue = await Issue.create({
      org_id: req.user.org_id,
      project_id: req.project.id,
      type: normalizedType,
      summary: s,
      description: description ? String(description) : null,
      priority: normalizedPriority,
      reporter_id: req.user.id,
      created_by: req.user.id
    });

    await IssueActivity.create({
      org_id: req.user.org_id,
      issue_id: issue.id,
      user_id: req.user.id,
      action: 'ISSUE_CREATED',
      changes: { issue_key: issue.issue_key, summary: issue.summary, type: issue.type, priority: issue.priority }
    });

    // Notify creator (inbox) as a baseline; watchers/mentions will expand later.
    await Notification.create({
      org_id: req.user.org_id,
      user_id: req.user.id,
      type: 'ISSUE_CREATED',
      payload: { issue_key: issue.issue_key, project_id: issue.project_id }
    });

    res.status(201).json({ issue });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /issues/:issueKey
router.get('/issues/:issueKey', async (req, res) => {
  const issueKey = String(req.params.issueKey || '').trim().toUpperCase();
  if (!issueKey) return res.status(400).json({ error: 'issueKey is required' });

  try {
    const issue = await Issue.findByKey({ org_id: req.user.org_id, issue_key: issueKey });
    if (!issue) return res.status(404).json({ error: 'Issue not found' });

    // Minimal access enforcement: require membership on the project unless org admin.
    // (We don't have projectKey in URL, so we check via project_members.)
    if (req.user.role !== 'admin') {
      // Reuse membership check by pretending projectKey load is not available.
      // We do a direct query here to avoid extra joins in Issue model.
      const ProjectMember = require('../models/projectMember');
      const role = await ProjectMember.findRole({
        org_id: req.user.org_id,
        project_id: issue.project_id,
        user_id: req.user.id
      });
      if (!role) return res.status(404).json({ error: 'Issue not found' });
    }

    const comments = await IssueComment.list({ org_id: req.user.org_id, issue_id: issue.id });
    const activity = await IssueActivity.list({ org_id: req.user.org_id, issue_id: issue.id });

    res.json({ issue, comments, activity });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /issues/:issueKey - update core fields
router.patch('/issues/:issueKey', async (req, res) => {
  const issueKey = String(req.params.issueKey || '').trim().toUpperCase();
  if (!issueKey) return res.status(400).json({ error: 'issueKey is required' });

  try {
    const current = await Issue.findByKey({ org_id: req.user.org_id, issue_key: issueKey });
    if (!current) return res.status(404).json({ error: 'Issue not found' });

    if (req.user.role !== 'admin') {
      const ProjectMember = require('../models/projectMember');
      const role = await ProjectMember.findRole({
        org_id: req.user.org_id,
        project_id: current.project_id,
        user_id: req.user.id
      });
      if (!role) return res.status(404).json({ error: 'Issue not found' });
      if (role === 'viewer') return res.status(403).json({ error: 'Insufficient project permissions' });
    }

    const fields = {};
    if (req.body.summary !== undefined) fields.summary = String(req.body.summary).trim();
    if (req.body.description !== undefined) fields.description = String(req.body.description);
    if (req.body.priority !== undefined) fields.priority = req.body.priority;
    if (req.body.assignee_id !== undefined) fields.assignee_id = req.body.assignee_id ? Number(req.body.assignee_id) : null;
    if (req.body.type !== undefined) fields.type = req.body.type;

    const updated = await Issue.updateFields({ org_id: req.user.org_id, issue_key: issueKey, fields });
    if (!updated) return res.status(404).json({ error: 'Issue not found' });

    await IssueActivity.create({
      org_id: req.user.org_id,
      issue_id: updated.id,
      user_id: req.user.id,
      action: 'ISSUE_UPDATED',
      changes: Object.keys(fields)
    });

    res.json({ issue: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /issues/:issueKey/comments
router.post('/issues/:issueKey/comments', async (req, res) => {
  const issueKey = String(req.params.issueKey || '').trim().toUpperCase();
  const body = String(req.body?.body || '').trim();
  if (!body) return res.status(400).json({ error: 'Comment body is required' });

  try {
    const issue = await Issue.findByKey({ org_id: req.user.org_id, issue_key: issueKey });
    if (!issue) return res.status(404).json({ error: 'Issue not found' });

    if (req.user.role !== 'admin') {
      const ProjectMember = require('../models/projectMember');
      const role = await ProjectMember.findRole({
        org_id: req.user.org_id,
        project_id: issue.project_id,
        user_id: req.user.id
      });
      if (!role) return res.status(404).json({ error: 'Issue not found' });
      if (role === 'viewer') return res.status(403).json({ error: 'Insufficient project permissions' });
    }

    const comment = await IssueComment.create({
      org_id: req.user.org_id,
      issue_id: issue.id,
      user_id: req.user.id,
      body
    });

    await IssueActivity.create({
      org_id: req.user.org_id,
      issue_id: issue.id,
      user_id: req.user.id,
      action: 'COMMENT_ADDED',
      changes: { comment_id: comment.id }
    });

    await Notification.create({
      org_id: req.user.org_id,
      user_id: req.user.id,
      type: 'COMMENT_ADDED',
      payload: { issue_key: issue.issue_key, issue_id: issue.id }
    });

    res.status(201).json({ comment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

