const Task = require('../models/task');

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

const canModifyTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id, req.user.org_id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    if (req.user.role === 'admin' || task.created_by === req.user.id) {
      req.task = task;
      return next();
    }

    // Avoid leaking existence of tasks within the org to members.
    return res.status(404).json({ error: 'Task not found' });

  } catch (err) {
    return res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { isAdmin, canModifyTask };