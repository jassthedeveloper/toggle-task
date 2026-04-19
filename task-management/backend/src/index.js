const express = require('express');
const cors = require('cors');
const passport = require('passport');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const userRoutes = require('./routes/users');
const projectRoutes = require('./routes/projects');
const issueRoutes = require('./routes/issues');
const workflowRoutes = require('./routes/workflows');
const boardRoutes = require('./routes/boards');
const searchRoutes = require('./routes/search');
const notificationRoutes = require('./routes/notifications');
const automationRoutes = require('./routes/automation');
const { startWorker } = require('./worker/automationWorker');

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (e.g. curl, mobile apps)
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json());
app.use(passport.initialize());

app.use('/auth', authRoutes);
app.use('/tasks', taskRoutes);
app.use('/users', userRoutes);
app.use('/projects', projectRoutes);
app.use('/', issueRoutes);
app.use('/', workflowRoutes);
app.use('/', boardRoutes);
app.use('/', searchRoutes);
app.use('/', notificationRoutes);
app.use('/', automationRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Task Management API is running' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Start background worker in-process for dev.
// In Docker/prod we can run this as a separate container/process.
if (process.env.RUN_WORKER !== 'false') {
  startWorker({ intervalMs: 2000 }).catch((err) => console.error('Worker failed:', err));
}