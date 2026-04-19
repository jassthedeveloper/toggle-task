const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const Notification = require('../models/notification');

const router = express.Router();
router.use(authMiddleware);

// GET /notifications
router.get('/notifications', async (req, res) => {
  try {
    const notifications = await Notification.list({
      org_id: req.user.org_id,
      user_id: req.user.id,
      limit: Math.min(Number(req.query.limit) || 50, 200)
    });
    res.json({ notifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /notifications/:id/read
router.post('/notifications/:id/read', async (req, res) => {
  try {
    const updated = await Notification.markRead({
      org_id: req.user.org_id,
      user_id: req.user.id,
      id: Number(req.params.id)
    });
    if (!updated) return res.status(404).json({ error: 'Notification not found' });
    res.json({ notification: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

