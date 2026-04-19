const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { loadProjectByKey, requireProjectRole } = require('../middleware/projectAccess');
const Board = require('../models/board');
const Workflow = require('../models/workflow');
const Issue = require('../models/issue');
const Sprint = require('../models/sprint');

const router = express.Router();
router.use(authMiddleware);

// GET /projects/:projectKey/board - board config + columns + issues
router.get('/projects/:projectKey/board', loadProjectByKey, requireProjectRole('viewer'), async (req, res) => {
  try {
    const board = await Board.getByProject({ org_id: req.user.org_id, project_id: req.project.id });
    const wf = await Workflow.getForProject({ org_id: req.user.org_id, project_id: req.project.id });
    const issues = await Issue.listByProject({ org_id: req.user.org_id, project_id: req.project.id, limit: 500, offset: 0 });
    res.json({ project: req.project, board, workflow: wf, issues });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /projects/:projectKey/backlog - backlog issues + sprints
router.get('/projects/:projectKey/backlog', loadProjectByKey, requireProjectRole('viewer'), async (req, res) => {
  try {
    const sprints = await Sprint.listByProject({ org_id: req.user.org_id, project_id: req.project.id });
    const issues = await Issue.listByProject({ org_id: req.user.org_id, project_id: req.project.id, limit: 500, offset: 0 });
    res.json({ project: req.project, sprints, issues });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /projects/:projectKey/sprints - create sprint (developer+)
router.post('/projects/:projectKey/sprints', loadProjectByKey, requireProjectRole('developer'), async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Name is required' });
  try {
    const sprint = await Sprint.create({
      org_id: req.user.org_id,
      project_id: req.project.id,
      name,
      goal: req.body?.goal,
      start_date: req.body?.start_date,
      end_date: req.body?.end_date,
      created_by: req.user.id
    });
    res.status(201).json({ sprint });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /sprints/:id/state - set sprint state
router.post('/sprints/:id/state', authMiddleware, async (req, res) => {
  const state = req.body?.state;
  const normalized = state === 'active' ? 'active' : state === 'completed' ? 'completed' : state === 'planned' ? 'planned' : null;
  if (!normalized) return res.status(400).json({ error: 'Invalid state' });

  try {
    // TODO: enforce project role based on sprint.project_id; keep simple for now.
    const sprint = await Sprint.setState({ org_id: req.user.org_id, sprint_id: Number(req.params.id), state: normalized });
    if (!sprint) return res.status(404).json({ error: 'Sprint not found' });
    res.json({ sprint });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

