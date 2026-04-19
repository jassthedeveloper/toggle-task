const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const pool = require('../config/db');
const User = require('../models/user');
const authMiddleware = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/rbacMiddleware');
require('dotenv').config();

const router = express.Router();

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      org_id: user.org_id,
      role: user.role,
      name: user.name,
      email: user.email
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

// DEMO LOGIN (bypass) - for dev only
router.post('/demo', async (req, res) => {
  if (String(process.env.DEMO_MODE || '').toLowerCase() !== 'true') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    const orgName = 'Demo Organization';
    const demoEmail = 'demo@local';

    // organizations.name is not unique in current schema, so we do a get-or-create manually.
    let org;
    const existingOrg = await pool.query(`SELECT * FROM organizations WHERE name = $1 ORDER BY id ASC LIMIT 1`, [orgName]);
    org = existingOrg.rows[0];
    if (!org) {
      const created = await pool.query(`INSERT INTO organizations (name) VALUES ($1) RETURNING *`, [orgName]);
      org = created.rows[0];
    }

    let user = await User.findByEmail(demoEmail);
    if (!user) {
      user = await User.create({
        org_id: org.id,
        name: 'Demo Admin',
        email: demoEmail,
        password: null,
        role: 'admin'
      });
    }

    const token = generateToken(user);
    res.json({
      message: 'Demo login',
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, org_id: user.org_id, org_name: org.name }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// REGISTER
router.post('/register', async (req, res) => {
  const { org_name, name, email, password, role } = req.body;

  if (!org_name || !name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const orgResult = await pool.query(
      `INSERT INTO organizations (name) VALUES ($1) RETURNING *`,
      [org_name]
    );
    const org = orgResult.rows[0];

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      org_id: org.id,
      name,
      email,
      password: hashedPassword,
      role: role || 'admin'
    });

    const token = generateToken(user);

    res.status(201).json({
      message: 'Organization and user created successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        org_id: user.org_id,
        org_name: org.name
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// LOGIN (generic — kept for backward compatibility)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const orgResult = await pool.query(
      `SELECT * FROM organizations WHERE id = $1`,
      [user.org_id]
    );
    const org = orgResult.rows[0];

    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        org_id: user.org_id,
        org_name: org.name
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ADMIN LOGIN — validates role is 'admin'
router.post('/login/admin', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. This login is for admins only.' });
    }

    const orgResult = await pool.query(
      `SELECT * FROM organizations WHERE id = $1`,
      [user.org_id]
    );
    const org = orgResult.rows[0];

    const token = generateToken(user);

    res.json({
      message: 'Admin login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        org_id: user.org_id,
        org_name: org ? org.name : null
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// MEMBER LOGIN — validates role is 'member'
router.post('/login/member', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.role !== 'member') {
      return res.status(403).json({ error: 'Access denied. This login is for members only.' });
    }

    const orgResult = await pool.query(
      `SELECT * FROM organizations WHERE id = $1`,
      [user.org_id]
    );
    const org = orgResult.rows[0];

    const token = generateToken(user);

    res.json({
      message: 'Member login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        org_id: user.org_id,
        org_name: org ? org.name : null
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// INVITE MEMBER (Admin only)
// Note: Email delivery is not configured; this creates the member record.
router.post('/invite', authMiddleware, isAdmin, async (req, res) => {
  const { email, name, role } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const normalizedEmail = String(email).trim().toLowerCase();
  const inviteRole = role === 'admin' ? 'admin' : 'member';
  const displayName = name ? String(name).trim() : normalizedEmail.split('@')[0];

  try {
    const existing = await pool.query(
      `SELECT id FROM users WHERE org_id = $1 AND email = $2`,
      [req.user.org_id, normalizedEmail]
    );
    if (existing.rows[0]) {
      return res.status(400).json({ error: 'User already exists in organization' });
    }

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

// GOOGLE OAUTH
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
  },
async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findByGoogleId(profile.id);

    if (user) return done(null, user);

    const email = profile.emails[0].value;
    let existingUser = await User.findByEmail(email);

    if (existingUser) {
      // Link Google account to existing user record.
      await pool.query(
        `UPDATE users SET google_id = $1 WHERE id = $2`,
        [profile.id, existingUser.id]
      );
      existingUser.google_id = profile.id;
      return done(null, existingUser);
    }

    const orgResult = await pool.query(
      `INSERT INTO organizations (name) VALUES ($1) RETURNING *`,
      [profile.displayName + "'s Org"]
    );
    const org = orgResult.rows[0];

    user = await User.create({
      org_id: org.id,
      name: profile.displayName,
      email: email,
      password: null,
      role: 'admin',
      google_id: profile.id
    });

    return done(null, user);

  } catch (err) {
    return done(err, null);
  }
}));
}

router.get('/google',
  (req, res, next) => {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_CALLBACK_URL) {
      return res.status(500).json({
        error: 'Google OAuth is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL.'
      });
    }
    return next();
  },
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  (req, res) => {
    const token = generateToken(req.user);
    // Frontend route will store token and redirect into app.
    res.redirect(`${process.env.CLIENT_URL}/oauth-success?token=${encodeURIComponent(token)}`);
  }
);

module.exports = router;