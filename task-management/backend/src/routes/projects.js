const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/rbacMiddleware');
const { loadProjectByKey, requireProjectRole } = require('../middleware/projectAccess');
const Project = require('../models/project');
const ProjectMember = require('../models/projectMember');

const router = express.Router();
router.use(authMiddleware);

// GET /projects - list projects user can access
router.get('/', async (req, res) => {
  try {
    const projects = await Project.listForUser({
      org_id: req.user.org_id,
      user_id: req.user.id,
      is_org_admin: req.user.role === 'admin'
    });
    res.json({ projects });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /projects - create project (org admin only, for now)
router.post('/', isAdmin, async (req, res) => {
  const { key, name, type } = req.body || {};
  const projectKey = String(key || '').trim().toUpperCase();
  const projectName = String(name || '').trim();
  const projectType = type === 'scrum' ? 'scrum' : 'kanban';

  if (!projectKey || !/^[A-Z][A-Z0-9]{1,19}$/.test(projectKey)) {
    return res.status(400).json({ error: 'Invalid key (use 2-20 chars, A-Z0-9, starting with a letter)' });
  }
  if (!projectName) return res.status(400).json({ error: 'Name is required' });

  try {
    const project = await Project.create({
      org_id: req.user.org_id,
      key: projectKey,
      name: projectName,
      type: projectType,
      created_by: req.user.id
    });

    // Creator becomes project-admin
    await ProjectMember.addMember({
      org_id: req.user.org_id,
      project_id: project.id,
      user_id: req.user.id,
      role: 'project-admin'
    });

    res.status(201).json({ project });
  } catch (err) {
    console.error(err);
    // likely unique violation
    res.status(400).json({ error: 'Could not create project (key may already exist)' });
  }
});

// GET /projects/:projectKey - project details (viewer+)
router.get('/:projectKey', loadProjectByKey, requireProjectRole('viewer'), async (req, res) => {
  res.json({ project: req.project, project_role: req.project_role });
});

// GET /projects/:projectKey/members - list members (project-admin+)
router.get('/:projectKey/members', loadProjectByKey, requireProjectRole('project-admin'), async (req, res) => {
  try {
    const members = await ProjectMember.listMembers({
      org_id: req.user.org_id,
      project_id: req.project.id
    });
    res.json({ members });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /projects/:projectKey/members/:userId - add/update member role (project-admin+)
router.put('/:projectKey/members/:userId', loadProjectByKey, requireProjectRole('project-admin'), async (req, res) => {
  const { role } = req.body || {};
  const normalizedRole =
    role === 'project-admin' ? 'project-admin' :
    role === 'developer' ? 'developer' :
    role === 'viewer' ? 'viewer' :
    null;

  if (!normalizedRole) return res.status(400).json({ error: 'Invalid project role' });

  try {
    const member = await ProjectMember.addMember({
      org_id: req.user.org_id,
      project_id: req.project.id,
      user_id: Number(req.params.userId),
      role: normalizedRole
    });
    res.json({ member });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /projects/:projectKey/members/:userId - remove member (project-admin+)
router.delete('/:projectKey/members/:userId', loadProjectByKey, requireProjectRole('project-admin'), async (req, res) => {
  try {
    const removed = await ProjectMember.removeMember({
      org_id: req.user.org_id,
      project_id: req.project.id,
      user_id: Number(req.params.userId)
    });
    if (!removed) return res.status(404).json({ error: 'Member not found' });
    res.json({ message: 'Member removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

