const express = require('express');
const Task = require('../models/task');
const AuditLog = require('../models/auditLog');
const authMiddleware = require('../middleware/authMiddleware');
const { canModifyTask } = require('../middleware/rbacMiddleware');

const router = express.Router();

// All routes below require a valid JWT token
router.use(authMiddleware);

// GET TASK STATS
router.get('/stats', async (req, res) => {
  try {
    const created_by = req.user.role === 'admin' ? null : req.user.id;
    const rows = await Task.statsByStatus(req.user.org_id, created_by);

    const stats = { total: 0, pending: 0, 'in-progress': 0, done: 0 };
    for (const r of rows) {
      const key = r.status;
      const count = Number(r.count) || 0;
      if (stats[key] !== undefined) stats[key] = count;
      stats.total += count;
    }

    res.json({ stats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// CREATE TASK
router.post('/', async (req, res) => {
  const { title, description, status, priority, due_date } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  try {
    const task = await Task.create({
      org_id: req.user.org_id,
      created_by: req.user.id,
      title,
      description,
      status,
      priority,
      due_date
    });

    await AuditLog.create({
      org_id: req.user.org_id,
      task_id: task.id,
      user_id: req.user.id,
      action: 'CREATED',
      changes: { title, status: task.status, priority: task.priority }
    });

    res.status(201).json({ message: 'Task created', task });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET ALL TASKS
router.get('/', async (req, res) => {
  try {
    // Admin sees all tasks, member sees only their own
    const created_by = req.user.role === 'admin' ? null : req.user.id;
    const tasks = await Task.findAll(req.user.org_id, created_by);
    res.json({ tasks });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET SINGLE TASK
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id, req.user.org_id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Member can only view their own task
    if (req.user.role === 'member' && task.created_by !== req.user.id) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ task });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// UPDATE TASK
router.put('/:id', canModifyTask, async (req, res) => {
  const { title, description, status, priority, due_date } = req.body;

  try {
    const oldTask = req.task;

    const updated = await Task.update(req.params.id, req.user.org_id, {
      title, description, status, priority, due_date
    });

    // Track what changed
    const changes = {};
    if (title && title !== oldTask.title) changes.title = [oldTask.title, title];
    if (status && status !== oldTask.status) changes.status = [oldTask.status, status];
    if (priority && priority !== oldTask.priority) changes.priority = [oldTask.priority, priority];
    if (description && description !== oldTask.description) changes.description = 'updated';
    if (due_date && due_date !== oldTask.due_date) changes.due_date = [oldTask.due_date, due_date];

    await AuditLog.create({
      org_id: req.user.org_id,
      task_id: updated.id,
      user_id: req.user.id,
      action: 'UPDATED',
      changes
    });

    res.json({ message: 'Task updated', task: updated });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE TASK
router.delete('/:id', canModifyTask, async (req, res) => {
  try {
    const deleted = await Task.delete(req.params.id, req.user.org_id);

    await AuditLog.create({
      org_id: req.user.org_id,
      task_id: req.params.id,
      user_id: req.user.id,
      action: 'DELETED',
      changes: { title: deleted.title }
    });

    res.json({ message: 'Task deleted' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET TASK HISTORY
router.get('/:id/history', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id, req.user.org_id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    if (req.user.role === 'member' && task.created_by !== req.user.id) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const history = await AuditLog.findByTaskId(req.params.id, req.user.org_id);
    res.json({ history });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;