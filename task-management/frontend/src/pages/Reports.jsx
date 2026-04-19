import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';

const Bar = ({ value, max, color }) => (
  <div className="report-bar-track">
    <div className="report-bar-fill" style={{ width: max ? `${Math.round((value / max) * 100)}%` : '0%', background: color }} />
  </div>
);

const Reports = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, 'in-progress': 0, done: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/tasks'), api.get('/tasks/stats')])
      .then(([tr, sr]) => {
        setTasks(tr.data.tasks || []);
        setStats(sr.data.stats || { total: 0, pending: 0, 'in-progress': 0, done: 0 });
      })
      .catch(() => addToast('Failed to load report data', 'error'))
      .finally(() => setLoading(false));
  }, []);

  // Derived metrics
  const completionRate = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
  const priorityCount = { high: 0, medium: 0, low: 0 };
  const statusCount = { pending: 0, 'in-progress': 0, done: 0 };
  const overdue = [];

  tasks.forEach(t => {
    if (priorityCount[t.priority] !== undefined) priorityCount[t.priority]++;
    if (statusCount[t.status] !== undefined) statusCount[t.status]++;
    if (t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done') overdue.push(t);
  });

  const maxPriority = Math.max(...Object.values(priorityCount), 1);

  const statusConfig = [
    { key: 'pending',     label: 'Pending',     color: 'var(--warning)',  icon: '⏳' },
    { key: 'in-progress', label: 'In Progress',  color: 'var(--primary)',  icon: '🔄' },
    { key: 'done',        label: 'Done',         color: 'var(--success)',  icon: '✅' },
  ];

  const priorityConfig = [
    { key: 'high',   label: 'High',   color: 'var(--danger)'  },
    { key: 'medium', label: 'Medium', color: 'var(--warning)' },
    { key: 'low',    label: 'Low',    color: 'var(--success)' },
  ];

  if (loading) return (
    <div className="loading-grid">
      {[1,2,3,4].map(i => <div key={i} className="loading-skeleton" style={{ height: 160 }} />)}
    </div>
  );

  return (
    <div className="reports-page">
      <div className="dashboard-header">
        <div>
          <h2>Reports &amp; Analytics</h2>
          <p className="subtitle">Insights into your team's productivity and task distribution</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-bar" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-sub">across all members</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completion Rate</div>
          <div className="stat-value text-success">{completionRate}%</div>
          <div className="report-mini-bar">
            <div style={{ width: `${completionRate}%`, background: 'var(--success)', height: '100%', borderRadius: 4, transition: 'width 0.8s ease' }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value text-danger">{overdue.length}</div>
          <div className="stat-sub">{overdue.length === 0 ? '🎉 All on track!' : 'Need attention'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value text-primary">{stats['in-progress']}</div>
          <div className="stat-sub">actively being worked on</div>
        </div>
      </div>

      <div className="reports-grid">
        {/* Status Breakdown */}
        <div className="task-card">
          <h3 className="report-section-title">Status Breakdown</h3>
          <div className="report-donut-wrap">
            <svg viewBox="0 0 120 120" className="report-donut">
              {(() => {
                let offset = 0;
                const r = 45, circ = 2 * Math.PI * r;
                return statusConfig.map(s => {
                  const pct = stats.total ? (statusCount[s.key] / stats.total) : 0;
                  const dash = circ * pct;
                  const el = (
                    <circle key={s.key} cx="60" cy="60" r={r}
                      fill="none" strokeWidth="18" stroke={s.color}
                      strokeDasharray={`${dash} ${circ - dash}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 60 60)"
                    />
                  );
                  offset += dash;
                  return el;
                });
              })()}
              <text x="60" y="56" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--text-main)">{completionRate}%</text>
              <text x="60" y="72" textAnchor="middle" fontSize="9" fill="var(--text-muted)">complete</text>
            </svg>
          </div>
          <div className="report-legend">
            {statusConfig.map(s => (
              <div key={s.key} className="report-legend-item">
                <span className="report-legend-dot" style={{ background: s.color }} />
                <span className="report-legend-label">{s.icon} {s.label}</span>
                <span className="report-legend-val">{statusCount[s.key]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="task-card">
          <h3 className="report-section-title">Priority Distribution</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
            {priorityConfig.map(p => (
              <div key={p.key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: p.color }}>{p.label}</span>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{priorityCount[p.key]} tasks</span>
                </div>
                <Bar value={priorityCount[p.key]} max={maxPriority} color={p.color} />
              </div>
            ))}
          </div>
        </div>

        {/* Overdue Tasks */}
        <div className="task-card" style={{ gridColumn: '1 / -1' }}>
          <h3 className="report-section-title">⚠️ Overdue Tasks ({overdue.length})</h3>
          {overdue.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-icon">🎉</div>
              <h3>No overdue tasks!</h3>
              <p>Everything is on schedule.</p>
            </div>
          ) : (
            <div style={{ padding: 0, overflow: 'hidden', marginTop: '1rem' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Due Date</th>
                    <th>Days Overdue</th>
                  </tr>
                </thead>
                <tbody>
                  {overdue.map(t => {
                    const daysOver = Math.floor((new Date() - new Date(t.due_date)) / 86400000);
                    return (
                      <tr key={t.id}>
                        <td style={{ fontWeight: 600 }}>{t.title}</td>
                        <td><span className={`priority-badge ${t.priority}`}>{t.priority}</span></td>
                        <td><span className={`status-badge ${t.status}`}>{t.status}</span></td>
                        <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{new Date(t.due_date).toLocaleDateString()}</td>
                        <td>
                          <span style={{ color: 'var(--danger)', fontWeight: 700 }}>
                            {daysOver}d overdue
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
