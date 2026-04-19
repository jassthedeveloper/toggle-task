import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import TaskSidePanel from '../components/TaskSidePanel';

const MyTasks = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban');
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });
  const [sortBy, setSortBy] = useState('created_at');
  const [showModal, setShowModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => { fetchTasks(); }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tasks');
      // Members see only their tasks; admins see all (can filter to their own)
      const all = res.data.tasks || [];
      const mine = user?.role === 'admin'
        ? all
        : all.filter(t => t.assigned_to === user?.id || t.created_by === user?.id);
      setTasks(mine);
    } catch {
      addToast('Failed to load tasks', 'error');
    } finally { setLoading(false); }
  };

  const myStats = useMemo(() => ({
    total: tasks.length,
    pending: tasks.filter(t => t.status === 'pending').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    done: tasks.filter(t => t.status === 'done').length,
    overdue: tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done').length,
  }), [tasks]);

  const visible = useMemo(() => {
    return tasks
      .filter(t => {
        if (filters.status && t.status !== filters.status) return false;
        if (filters.priority && t.priority !== filters.priority) return false;
        if (filters.search && !t.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'due_date') {
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;
          return new Date(a.due_date) - new Date(b.due_date);
        }
        if (sortBy === 'priority') {
          const p = { high: 3, medium: 2, low: 1 };
          return (p[b.priority] || 0) - (p[a.priority] || 0);
        }
        return new Date(b.created_at) - new Date(a.created_at);
      });
  }, [tasks, filters, sortBy]);

  const kanban = useMemo(() => ({
    pending: visible.filter(t => t.status === 'pending'),
    'in-progress': visible.filter(t => t.status === 'in-progress'),
    done: visible.filter(t => t.status === 'done'),
  }), [visible]);

  const kanbanMeta = {
    pending:     { label: 'Pending',     color: 'var(--warning)', icon: '⏳' },
    'in-progress': { label: 'In Progress', color: 'var(--primary)', icon: '🔄' },
    done:        { label: 'Done',         color: 'var(--success)', icon: '✅' },
  };

  const handleDragStart = (e, id) => e.dataTransfer.setData('taskId', id);
  const handleDrop = async (e, status) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('taskId');
    if (!id) return;
    setTasks(prev => prev.map(t => String(t.id) === String(id) ? { ...t, status } : t));
    try {
      await api.put(`/tasks/${id}`, { status });
      addToast('Task moved', 'success');
    } catch {
      addToast('Failed to update task', 'error');
      fetchTasks();
    }
  };

  return (
    <div className="mytasks-page">

      {/* ── HEADER ── */}
      <div className="mytasks-header">
        <div>
          <h2 className="mytasks-title">My Tasks</h2>
          <p className="subtitle">Your personal task board — stay focused and productive</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          + Create Task
        </button>
      </div>

      {/* ── PERSONAL STATS ── */}
      <div className="mytasks-stats">
        {[
          { label: 'Total',       value: myStats.total,      color: 'var(--text-main)', bg: 'var(--bg-surface)' },
          { label: 'Pending',     value: myStats.pending,    color: 'var(--warning)',   bg: 'var(--warning-bg)' },
          { label: 'In Progress', value: myStats.inProgress, color: 'var(--primary)',   bg: 'var(--primary-bg)' },
          { label: 'Done',        value: myStats.done,       color: 'var(--success)',   bg: 'var(--success-bg)' },
          { label: 'Overdue',     value: myStats.overdue,    color: 'var(--danger)',    bg: 'var(--danger-bg)'  },
        ].map(s => (
          <div key={s.label} className="mytasks-stat" style={{ background: s.bg }}>
            <span className="mytasks-stat-val" style={{ color: s.color }}>{s.value}</span>
            <span className="mytasks-stat-label">{s.label}</span>
          </div>
        ))}
      </div>

      {/* ── TOOLBAR ── */}
      <div className="toolbar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text" placeholder="Search your tasks…"
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <select value={filters.priority} onChange={e => setFilters({ ...filters, priority: e.target.value })}>
          <option value="">All Priorities</option>
          <option value="high">🔴 High</option>
          <option value="medium">🟡 Medium</option>
          <option value="low">🟢 Low</option>
        </select>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="created_at">Sort: Newest</option>
          <option value="due_date">Sort: Due Date</option>
          <option value="priority">Sort: Priority</option>
        </select>
        <div className="view-toggle">
          <button className={viewMode === 'kanban' ? 'active' : ''} onClick={() => setViewMode('kanban')}>⬛ Board</button>
          <button className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')}>☰ List</button>
        </div>
      </div>

      {/* ── CONTENT ── */}
      {loading ? (
        <div className="loading-grid">
          {[1,2,3].map(i => <div key={i} className="loading-skeleton" style={{ height: 280 }} />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎯</div>
          <h3>No tasks {filters.search || filters.status || filters.priority ? 'match your filters' : 'assigned to you'}</h3>
          <p>{filters.search ? 'Try a different search term.' : 'Create a task to get started!'}</p>
          {!filters.search && !filters.status && !filters.priority && (
            <button className="btn-primary" onClick={() => setShowModal(true)}>+ Create your first task</button>
          )}
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="kanban-board">
          {['pending', 'in-progress', 'done'].map(status => {
            const meta = kanbanMeta[status];
            return (
              <div
                key={status}
                className="kanban-column"
                onDragOver={e => e.preventDefault()}
                onDrop={e => handleDrop(e, status)}
              >
                <div className="kanban-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: meta.color }}>{meta.icon}</span>
                    <h3>{meta.label}</h3>
                  </div>
                  <span className="task-count">{kanban[status].length}</span>
                </div>
                <div className="kanban-tasks">
                  {kanban[status].map(task => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={e => handleDragStart(e, task.id)}
                      onClick={() => setSelectedTask(task.id)}
                    >
                      <TaskCard task={task} />
                    </div>
                  ))}
                  {kanban[status].length === 0 && (
                    <div className="kanban-empty">Drop tasks here</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="task-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(t => (
                <tr key={t.id} onClick={() => setSelectedTask(t.id)} style={{ cursor: 'pointer' }}>
                  <td style={{ fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className={`dash-priority-dot priority-dot-${t.priority}`} />
                      {t.title}
                    </div>
                  </td>
                  <td><span className={`priority-badge ${t.priority}`}>{t.priority}</span></td>
                  <td><span className={`status-badge ${t.status}`}>{t.status}</span></td>
                  <td style={{ fontSize: '0.82rem', color: t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done' ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TaskModal show={showModal} onClose={() => setShowModal(false)} onSave={() => fetchTasks()} />
      <TaskSidePanel
        taskId={selectedTask}
        onClose={() => setSelectedTask(null)}
        onUpdate={() => fetchTasks()}
        onDelete={() => fetchTasks()}
      />
    </div>
  );
};

export default MyTasks;
