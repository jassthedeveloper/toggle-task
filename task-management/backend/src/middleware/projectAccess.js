const Project = require('../models/project');
const ProjectMember = require('../models/projectMember');

const roleRank = {
  viewer: 1,
  developer: 2,
  'project-admin': 3
};

async function loadProjectByKey(req, res, next) {
  try {
    const projectKey = String(req.params.projectKey || '').trim().toUpperCase();
    if (!projectKey) return res.status(400).json({ error: 'projectKey is required' });

    const project = await Project.findByKey({ org_id: req.user.org_id, key: projectKey });
    if (!project) return res.status(404).json({ error: 'Project not found' });

    req.project = project;
    return next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}

function requireProjectRole(minRole) {
  return async (req, res, next) => {
    try {
      // Org admin bypass
      if (req.user.role === 'admin') {
        req.project_role = 'project-admin';
        return next();
      }

      const role = await ProjectMember.findRole({
        org_id: req.user.org_id,
        project_id: req.project.id,
        user_id: req.user.id
      });

      if (!role) return res.status(404).json({ error: 'Project not found' });

      const ok = (roleRank[role] || 0) >= (roleRank[minRole] || 0);
      if (!ok) return res.status(403).json({ error: 'Insufficient project permissions' });

      req.project_role = role;
      return next();
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Server error' });
    }
  };
}

module.exports = { loadProjectByKey, requireProjectRole };

