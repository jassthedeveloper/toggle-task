import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';
import TaskModal from '../components/TaskModal';
import TaskSidePanel from '../components/TaskSidePanel';

const Backlog = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [filter, setFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  useEffect(() => { fetchBacklog(); }, []);

  const fetchBacklog = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tasks');
      setTasks(res.data.tasks || []);
    } catch { addToast('Failed to load backlog', 'error'); }
    finally { setLoading(false); }
  };

  const backlog = useMemo(() => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return tasks
      .filter(t => t.status !== 'done')
      .filter(t => !filter || t.title.toLowerCase().includes(filter.toLowerCase()))
      .filter(t => !priorityFilter || t.priority === priorityFilter)
      .sort((a, b) => (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3));
  }, [tasks, filter, priorityFilter]);

  const done = tasks.filter(t => t.status === 'done').length;
  const total = tasks.length;

  const priorityMeta = {
    high:   { color: 'var(--danger)',  icon: '🔴', bg: 'var(--danger-bg)'  },
    medium: { color: 'var(--warning)', icon: '🟡', bg: 'var(--warning-bg)' },
    low:    { color: 'var(--success)', icon: '🟢', bg: 'var(--success-bg)' },
  };

  const moveToSprint = async (taskId) => {
    try {
      await api.put(`/tasks/${taskId}`, { status: 'in-progress' });
      addToast('Moved to sprint', 'success');
      fetchBacklog();
    } catch { addToast('Failed to update task', 'error'); }
  };

  return (
    <div className="backlog-page">
      <div className="dashboard-header">
        <div>
          <h2>Backlog</h2>
          <p className="subtitle">{backlog.length} issues to work on · {done}/{total} done</p>
        </div>
        {user?.role === 'admin' && (
          <button className="btn-primary" onClick={() => setShowModal(true)}>+ Create Issue</button>
        )}
      </div>

      {/* Progress bar */}
      <div className="backlog-progress-wrap">
        <div className="backlog-progress-bar">
          <div className="backlog-progress-fill" style={{ width: total ? `${Math.round(done/total*100)}%` : '0%' }} />
        </div>
        <span className="backlog-progress-label">{total ? Math.round(done/total*100) : 0}% complete</span>
      </div>

      {/* Filters */}
      <div className="toolbar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input type="text" placeholder="Search backlog…" value={filter} onChange={e => setFilter(e.target.value)} />
        </div>
        <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
          <option value="">All Priorities</option>
          <option value="high">🔴 High</option>
          <option value="medium">🟡 Medium</option>
          <option value="low">🟢 Low</option>
        </select>
        <button className="btn-secondary" onClick={fetchBacklog}>↻ Refresh</button>
      </div>

      {loading ? (
        <div className="loading-grid">{[1,2,3,4].map(i=><div key={i} className="loading-skeleton" style={{height:56}}/>)}</div>
      ) : backlog.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎉</div>
          <h3>Backlog is clear!</h3>
          <p>All tasks are done or no tasks match filters.</p>
        </div>
      ) : (
        <div className="task-card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Group by priority */}
          {['high','medium','low'].map(pri => {
            const group = backlog.filter(t => t.priority === pri);
            if (group.length === 0) return null;
            const meta = priorityMeta[pri];
            return (
              <div key={pri}>
                <div className="backlog-group-header" style={{ borderLeftColor: meta.color }}>
                  <span>{meta.icon}</span>
                  <span style={{ color: meta.color, fontWeight: 700 }}>{pri.toUpperCase()} PRIORITY</span>
                  <span className="backlog-group-count">{group.length}</span>
                </div>
                {group.map(t => (
                  <div key={t.id} className="backlog-row" onClick={() => setSelectedTask(t.id)}>
                    <div className="backlog-row-left">
                      <span className="backlog-issue-id">#{t.id}</span>
                      <span className="backlog-title">{t.title}</span>
                    </div>
                    <div className="backlog-row-right">
                      <span className={`status-badge ${t.status}`}>{t.status}</span>
                      {t.due_date && (
                        <span className={`backlog-due ${new Date(t.due_date) < new Date() ? 'overdue' : ''}`}>
                          📅 {new Date(t.due_date).toLocaleDateString()}
                        </span>
                      )}
                      {user?.role === 'admin' && t.status === 'pending' && (
                        <button
                          className="backlog-sprint-btn"
                          onClick={e => { e.stopPropagation(); moveToSprint(t.id); }}
                        >→ Sprint</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      <TaskModal show={showModal} onClose={() => setShowModal(false)} onSave={fetchBacklog} />
      <TaskSidePanel taskId={selectedTask} onClose={() => setSelectedTask(null)} onUpdate={fetchBacklog} onDelete={fetchBacklog} />
    </div>
  );
};

export default Backlog;
