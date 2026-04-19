import { useState, useEffect } from 'react';
import api from '../api';
import { useToast } from '../context/ToastContext';

const TaskModal = ({ show, onClose, onSave, existingTask = null }) => {
  const { addToast } = useToast();
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'pending',
    priority: 'medium',
    due_date: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existingTask) {
      setForm({
        title: existingTask.title || '',
        description: existingTask.description || '',
        status: existingTask.status || 'pending',
        priority: existingTask.priority || 'medium',
        due_date: existingTask.due_date ? existingTask.due_date.split('T')[0] : ''
      });
    } else {
      setForm({
        title: '',
        description: '',
        status: 'pending',
        priority: 'medium',
        due_date: ''
      });
    }
  }, [existingTask, show]);

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      addToast('Title is required', 'warning');
      return;
    }
    setSaving(true);
    try {
      if (existingTask) {
        const res = await api.put(`/tasks/${existingTask.id}`, form);
        onSave(res.data.task);
        addToast('Task updated', 'success');
      } else {
        const res = await api.post('/tasks', form);
        onSave(res.data.task);
        addToast('Task created', 'success');
      }
      onClose();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to save task', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>{existingTask ? 'Edit Task' : 'Create Task'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label>Title</label>
            <input autoFocus value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="What needs to be done?" required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea rows="4" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Add more details..." />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})} />
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : (existingTask ? 'Save Changes' : 'Create Task')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
