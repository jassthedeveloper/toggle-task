const express = require('express');
const bcrypt = require('bcryptjs');
const authMiddleware = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/rbacMiddleware');
const User = require('../models/user');
const pool = require('../config/db');

const router = express.Router();

router.use(authMiddleware);
router.use(isAdmin);

// GET /users — list all users in org (admin only)
router.get('/', async (req, res) => {
  try {
    const users = await User.findAllByOrg(req.user.org_id);
    res.json({ users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /users/:id/role — change role (admin only)
router.put('/:id/role', async (req, res) => {
  const { role } = req.body;
  const valid = role === 'admin' || role === 'member';
  if (!valid) return res.status(400).json({ error: 'Invalid role' });

  try {
    // Don't allow changing role for a user outside org (404)
    const updated = await User.updateRole({
      org_id: req.user.org_id,
      id: req.params.id,
      role
    });

    if (!updated) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'Role updated', user: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /users/:id — remove user from org (admin only)
router.delete('/:id', async (req, res) => {
  try {
    if (String(req.user.id) === String(req.params.id)) {
      return res.status(400).json({ error: 'You cannot remove yourself' });
    }

    const deleted = await User.deleteById({ org_id: req.user.org_id, id: req.params.id });
    if (!deleted) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /users/invite — (alias) invite member by email (admin only)
// Kept here as a convenience; primary spec endpoint is /auth/invite.
router.post('/invite', async (req, res) => {
  const { email, name, role } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const normalizedEmail = String(email).trim().toLowerCase();
  const inviteRole = role === 'admin' ? 'admin' : 'member';
  const displayName = name ? String(name).trim() : normalizedEmail.split('@')[0];

  try {
    // Check for existing user in this org
    const existing = await pool.query(
      `SELECT id FROM users WHERE org_id = $1 AND email = $2`,
      [req.user.org_id, normalizedEmail]
    );
    if (existing.rows[0]) {
      return res.status(400).json({ error: 'User already exists in organization' });
    }

    // Create with a random password hash (no plaintext stored).
    const tempPassword = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    const user = await User.create({
      org_id: req.user.org_id,
      name: displayName,
      email: normalizedEmail,
      password: hashedPassword,
      role: inviteRole
    });

    res.status(201).json({
      message: 'Member invited (placeholder). Email delivery not configured.',
      user: { id: user.id, name: user.name, email: user.email, role: user.role, created_at: user.created_at }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /users/:id/password — admin sets/resets a member's password
router.put('/:id/password', async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  try {
    const hashed = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `UPDATE users SET password = $1 WHERE id = $2 AND org_id = $3 RETURNING id, name, email, role`,
      [hashed, req.params.id, req.user.org_id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'Password updated', user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
