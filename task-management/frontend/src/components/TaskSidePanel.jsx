import { useEffect, useState } from 'react';
import api from '../api';
import { useToast } from '../context/ToastContext';

const TaskSidePanel = ({ taskId, onClose, onUpdate, onDelete }) => {
  const [task, setTask] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    if (!taskId) return;
    const loadTask = async () => {
      setLoading(true);
      try {
        const [taskRes, historyRes] = await Promise.all([
          api.get(`/tasks/${taskId}`),
          api.get(`/tasks/${taskId}/history`)
        ]);
        setTask(taskRes.data.task);
        setHistory(historyRes.data.history || []);
      } catch (err) {
        addToast('Failed to load task details', 'error');
        onClose();
      } finally {
        setLoading(false);
      }
    };
    loadTask();
  }, [taskId]);

  const handleInlineStatus = async (e) => {
    const newStatus = e.target.value;
    setTask({...task, status: newStatus});
    try {
      const res = await api.put(`/tasks/${taskId}`, { ...task, status: newStatus });
      onUpdate(res.data.task);
      const hRes = await api.get(`/tasks/${taskId}/history`);
      setHistory(hRes.data.history);
      addToast('Status updated', 'success');
    } catch {
      addToast('Failed to update status', 'error');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task forever?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      onDelete(taskId);
      onClose();
      addToast('Task deleted', 'success');
    } catch {
      addToast('Failed to delete task', 'error');
    }
  };

  return (
    <div className={`side-panel ${taskId ? 'open' : ''}`}>
      <div className="side-panel-overlay" onClick={onClose}></div>
      <div className="side-panel-content">
        <div className="side-panel-header">
          <div className="side-panel-actions">
            <button className="btn-icon" onClick={handleDelete} title="Delete">🗑️</button>
            <button className="btn-icon" onClick={onClose} title="Close">✕</button>
          </div>
        </div>

        {loading ? (
          <div className="side-panel-body">
            <div className="loading-skeleton" style={{ height: 40, marginBottom: 20 }}></div>
            <div className="loading-skeleton" style={{ height: 100, marginBottom: 20 }}></div>
            <div className="loading-skeleton" style={{ height: 200 }}></div>
          </div>
        ) : task ? (
          <div className="side-panel-body">
            <h2 className="panel-title">{task.title}</h2>
            
            <div className="panel-meta">
              <div className="meta-item">
                <label>Status</label>
                <select value={task.status} onChange={handleInlineStatus} className={`status-select ${task.status}`}>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="meta-item">
                <label>Priority</label>
                <div className={`priority-badge ${task.priority}`}>{task.priority}</div>
              </div>
              <div className="meta-item">
                <label>Assignee</label>
                <div>{task.creator_name}</div>
              </div>
              <div className="meta-item">
                <label>Due Date</label>
                <div className={`due-date ${new Date(task.due_date) < new Date() ? 'overdue' : ''}`}>
                  {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'None'}
                </div>
              </div>
            </div>

            <div className="panel-section">
              <label>Description</label>
              <div className="panel-desc">
                {task.description || <span style={{color: '#94a3b8', fontStyle: 'italic'}}>No description provided.</span>}
              </div>
            </div>

            <div className="panel-section history-section">
              <label>Activity History</label>
              <div className="timeline">
                {history.map((a) => (
                  <div key={a.id} className="timeline-item">
                    <div className="timeline-dot"></div>
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <span className={`action-badge ${a.action.toLowerCase()}`}>{a.action}</span>
                        <span className="timeline-user">{a.user_name}</span>
                        <span className="timeline-time">{new Date(a.timestamp).toLocaleString()}</span>
                      </div>
                      {a.changes && (
                        <div className="timeline-changes">
                          {Object.entries(JSON.parse(a.changes)).map(([k, v]) => (
                            <div key={k} className="change-row">
                              <span className="change-key">{k}:</span> 
                              {Array.isArray(v) ? (
                                <><span className="old-value">{v[0]}</span> ➔ <span className="new-value">{v[1]}</span></>
                              ) : (
                                <span>{v}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default TaskSidePanel;
