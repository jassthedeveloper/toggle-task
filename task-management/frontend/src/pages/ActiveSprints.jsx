import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import TaskSidePanel from '../components/TaskSidePanel';

const ActiveSprints = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => { fetchTasks(); }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tasks');
      setTasks(res.data.tasks || []);
    } catch { addToast('Failed to load sprint', 'error'); }
    finally { setLoading(false); }
  };

  // Sprint = in-progress tasks
  const sprintTasks = useMemo(() =>
    tasks.filter(t => t.status === 'in-progress'),
    [tasks]
  );
  const doneTasks = useMemo(() => tasks.filter(t => t.status === 'done'), [tasks]);
  const pendingTasks = useMemo(() => tasks.filter(t => t.status === 'pending'), [tasks]);

  const sprintProgress = tasks.length
    ? Math.round((doneTasks.length / tasks.length) * 100)
    : 0;

  const handleDrop = async (e, status) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('taskId');
    if (!id) return;
    setTasks(prev => prev.map(t => String(t.id) === String(id) ? { ...t, status } : t));
    try {
      await api.put(`/tasks/${id}`, { status });
      addToast('Task updated', 'success');
    } catch { addToast('Failed', 'error'); fetchTasks(); }
  };

  const columns = [
    { key: 'pending',     label: 'To Do',       icon: '📌', color: 'var(--text-muted)',  tasks: pendingTasks },
    { key: 'in-progress', label: 'In Progress',  icon: '⚡', color: 'var(--primary)',     tasks: sprintTasks  },
    { key: 'done',        label: 'Done',         icon: '✅', color: 'var(--success)',     tasks: doneTasks    },
  ];

  return (
    <div className="sprint-page">
      <div className="dashboard-header">
        <div>
          <h2>⚡ Active Sprint</h2>
          <p className="subtitle">Current sprint — {sprintTasks.length} tasks in progress · {sprintProgress}% done</p>
        </div>
        {user?.role === 'admin' && (
          <button className="btn-primary" onClick={() => setShowModal(true)}>+ Add to Sprint</button>
        )}
      </div>

      {/* Sprint progress bar */}
      <div className="sprint-progress-card task-card">
        <div className="sprint-progress-header">
          <span className="sprint-progress-title">Sprint Progress</span>
          <span className="sprint-progress-pct">{sprintProgress}%</span>
        </div>
        <div className="sprint-progress-track">
          <div className="sprint-progress-fill" style={{ width: `${sprintProgress}%` }} />
        </div>
        <div className="sprint-progress-counts">
          <span>📌 {pendingTasks.length} to do</span>
          <span>⚡ {sprintTasks.length} in progress</span>
          <span>✅ {doneTasks.length} done</span>
        </div>
      </div>

      {loading ? (
        <div className="loading-grid">
          {[1,2,3].map(i => <div key={i} className="loading-skeleton" style={{ height: 300 }} />)}
        </div>
      ) : (
        <div className="kanban-board">
          {columns.map(col => (
            <div
              key={col.key}
              className="kanban-column"
              onDragOver={e => e.preventDefault()}
              onDrop={e => handleDrop(e, col.key)}
            >
              <div className="kanban-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ color: col.color }}>{col.icon}</span>
                  <h3 style={{ color: col.color }}>{col.label}</h3>
                </div>
                <span className="task-count">{col.tasks.length}</span>
              </div>
              <div className="kanban-tasks">
                {col.tasks.map(task => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={e => e.dataTransfer.setData('taskId', task.id)}
                    onClick={() => setSelectedTask(task.id)}
                  >
                    <TaskCard task={task} />
                  </div>
                ))}
                {col.tasks.length === 0 && (
                  <div className="kanban-empty">Drop tasks here</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskModal show={showModal} onClose={() => setShowModal(false)} onSave={fetchTasks} />
      <TaskSidePanel taskId={selectedTask} onClose={() => setSelectedTask(null)} onUpdate={fetchTasks} onDelete={fetchTasks} />
    </div>
  );
};

export default ActiveSprints;
