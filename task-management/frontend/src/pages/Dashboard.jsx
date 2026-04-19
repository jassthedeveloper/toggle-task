import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Link } from 'react-router-dom';
import api from '../api';

const Dashboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, 'in-progress': 0, done: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetches = [
      api.get('/tasks'),
      api.get('/tasks/stats'),
    ];
    if (user?.role === 'admin') fetches.push(api.get('/users'));

    Promise.all(fetches)
      .then(([tasksRes, statsRes, membersRes]) => {
        setTasks(tasksRes.data.tasks || []);
        setStats(statsRes.data.stats || {});
        if (membersRes) setMembers(membersRes.data.users || []);
      })
      .catch(() => addToast('Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const completionRate = stats.total ? Math.round(((stats.done || 0) / stats.total) * 100) : 0;
  const overdueTasks = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done');
  const recentTasks = [...tasks].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5);
  const highPriority = tasks.filter(t => t.priority === 'high' && t.status !== 'done');

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return '🌅 Good morning';
    if (h < 17) return '☀️ Good afternoon';
    return '🌙 Good evening';
  };

  if (loading) return (
    <div className="loading-grid">
      {[1,2,3,4].map(i => <div key={i} className="loading-skeleton" style={{ height: 120 }} />)}
    </div>
  );

  return (
    <div className="dash-page">

      {/* ── WELCOME BANNER ── */}
      <div className="dash-welcome">
        <div className="dash-welcome-text">
          <p className="dash-greeting">{greeting()},</p>
          <h2 className="dash-name">{user?.name} <span className={`role-pill role-pill-${user?.role}`}>{user?.role}</span></h2>
          <p className="dash-sub">Here's what's happening in <strong>{user?.org_name}</strong> today.</p>
        </div>
        <div className="dash-completion-ring">
          <svg viewBox="0 0 80 80" width="80" height="80">
            <circle cx="40" cy="40" r="32" fill="none" stroke="var(--bg-border)" strokeWidth="8" />
            <circle
              cx="40" cy="40" r="32" fill="none"
              stroke="var(--success)" strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 32 * completionRate / 100} ${2 * Math.PI * 32}`}
              transform="rotate(-90 40 40)"
            />
            <text x="40" y="44" textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--text-main)">{completionRate}%</text>
          </svg>
          <span className="dash-ring-label">Done</span>
        </div>
      </div>

      {/* ── STAT CARDS ── */}
      <div className="dash-stats">
        {[
          { label: 'Total Tasks',  value: stats.total || 0,             color: 'var(--primary)',  icon: '📋' },
          { label: 'Pending',      value: stats.pending || 0,           color: 'var(--warning)',  icon: '⏳' },
          { label: 'In Progress',  value: stats['in-progress'] || 0,    color: 'var(--primary)',  icon: '🔄' },
          { label: 'Completed',    value: stats.done || 0,              color: 'var(--success)',  icon: '✅' },
          { label: 'Overdue',      value: overdueTasks.length,          color: 'var(--danger)',   icon: '🚨' },
          { label: 'High Priority',value: highPriority.length,          color: '#8b5cf6',         icon: '🔥' },
        ].map(s => (
          <div key={s.label} className="dash-stat-card">
            <div className="dash-stat-icon">{s.icon}</div>
            <div className="dash-stat-value" style={{ color: s.color }}>{s.value}</div>
            <div className="dash-stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="dash-body">

        {/* ── RECENT TASKS ── */}
        <div className="dash-section task-card">
          <div className="dash-section-header">
            <h3>🕒 Recent Tasks</h3>
            <Link to="/my-tasks" className="dash-link">View all →</Link>
          </div>
          {recentTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No tasks yet</div>
          ) : (
            <div className="dash-task-list">
              {recentTasks.map(t => (
                <div key={t.id} className="dash-task-row">
                  <div className="dash-task-left">
                    <span className={`dash-priority-dot priority-dot-${t.priority}`} />
                    <span className="dash-task-title">{t.title}</span>
                  </div>
                  <div className="dash-task-right">
                    <span className={`status-badge ${t.status}`}>{t.status}</span>
                    {t.due_date && (
                      <span className={`dash-due ${new Date(t.due_date) < new Date() && t.status !== 'done' ? 'overdue' : ''}`}>
                        {new Date(t.due_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="dash-right-col">

          {/* ── OVERDUE ALERT ── */}
          {overdueTasks.length > 0 && (
            <div className="dash-alert-card">
              <div className="dash-alert-icon">🚨</div>
              <div>
                <p className="dash-alert-title">{overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}</p>
                <p className="dash-alert-sub">Need immediate attention</p>
                {overdueTasks.slice(0, 3).map(t => (
                  <p key={t.id} className="dash-alert-item">• {t.title}</p>
                ))}
              </div>
            </div>
          )}

          {/* ── TEAM MEMBERS (admin only) ── */}
          {user?.role === 'admin' && members.length > 0 && (
            <div className="task-card">
              <div className="dash-section-header" style={{ marginBottom: '1rem' }}>
                <h3>👥 Team</h3>
                <Link to="/team" className="dash-link">Manage →</Link>
              </div>
              <div className="dash-team-list">
                {members.map(m => (
                  <div key={m.id} className="dash-member-row">
                    <div className="avatar" style={{ width: 32, height: 32, fontSize: '0.82rem' }}>
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="dash-member-info">
                      <span className="dash-member-name">{m.name}</span>
                      <span className="dash-member-email">{m.email}</span>
                    </div>
                    <span className={`role-pill role-pill-${m.role}`}>{m.role}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── QUICK ACTIONS ── */}
          <div className="task-card">
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem' }}>⚡ Quick Actions</h3>
            <div className="dash-quick-actions">
              <Link to="/my-tasks" className="dash-quick-btn">📋 My Tasks</Link>
              <Link to="/projects" className="dash-quick-btn">📁 Projects</Link>
              <Link to="/calendar" className="dash-quick-btn">📅 Calendar</Link>
              <Link to="/reports" className="dash-quick-btn">📈 Reports</Link>
              {user?.role === 'admin' && <Link to="/team" className="dash-quick-btn">👥 Team</Link>}
              {user?.role === 'admin' && <Link to="/audit" className="dash-quick-btn">📋 Audit</Link>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;