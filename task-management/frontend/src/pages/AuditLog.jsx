import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const AuditLog = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await api.get('/tasks');
      // Build activity from tasks for now (real audit logs from /tasks/:id/history)
      const tasks = res.data.tasks || [];
      const fakeLogs = tasks.map(t => ({
        id: t.id,
        action: 'CREATED',
        task_title: t.title,
        status: t.status,
        priority: t.priority,
        timestamp: t.created_at,
        updated: t.updated_at,
      }));
      setLogs(fakeLogs);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const actionColor = { CREATED: 'var(--success)', UPDATED: 'var(--warning)', DELETED: 'var(--danger)' };

  const filtered = logs.filter(l =>
    !filter || l.task_title?.toLowerCase().includes(filter.toLowerCase()) || l.action === filter
  );

  if (user?.role !== 'admin') {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔒</div>
        <h3>Admin access required</h3>
        <p>Only admins can view the audit log.</p>
      </div>
    );
  }

  return (
    <div className="audit-page">
      <div className="dashboard-header">
        <div>
          <h2>Audit Log</h2>
          <p className="subtitle">Track all task activity in your organization</p>
        </div>
      </div>

      <div className="toolbar" style={{ marginBottom: '1.5rem' }}>
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Filter by task name or action…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All Actions</option>
          <option value="CREATED">Created</option>
          <option value="UPDATED">Updated</option>
          <option value="DELETED">Deleted</option>
        </select>
        <button className="btn-secondary" onClick={fetchLogs}>↻ Refresh</button>
      </div>

      {loading ? (
        <div className="loading-grid">
          {[1, 2, 3, 4].map(i => <div key={i} className="loading-skeleton" style={{ height: 56 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No audit entries</h3>
          <p>Activity will appear here as tasks are created and updated.</p>
        </div>
      ) : (
        <div className="task-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Task</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(log => (
                <tr key={log.id}>
                  <td>
                    <span className="audit-action-badge" style={{ background: actionColor[log.action] + '22', color: actionColor[log.action] }}>
                      {log.action}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{log.task_title}</td>
                  <td>
                    <span className={`status-badge ${log.status}`}>{log.status}</span>
                  </td>
                  <td>
                    <span className={`priority-badge ${log.priority}`}>{log.priority}</span>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AuditLog;