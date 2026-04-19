import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import api from '../api';

const TaskDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isNew = id === 'new';

  const [form, setForm] = useState({
    title: '', description: '', status: 'pending', priority: 'medium', due_date: ''
  });
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isEdit, setIsEdit] = useState(isNew);

  useEffect(() => {
    if (!isNew) fetchTask();
  }, [id]);

  const fetchTask = async () => {
    try {
      const res = await api.get(`/tasks/${id}`);
      const t = res.data.task;
      setForm({
        title: t.title,
        description: t.description || '',
        status: t.status,
        priority: t.priority,
        due_date: t.due_date ? t.due_date.split('T')[0] : ''
      });
    } catch (err) {
      setError('Task not found');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (isNew) {
        await api.post('/tasks', form);
      } else {
        await api.put(`/tasks/${id}`, form);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="page">
      <Navbar />
      <div className="container">
        <div className="detail-header">
          <button onClick={() => navigate('/dashboard')} className="btn-back">← Back</button>
          <h2>{isNew ? 'New Task' : isEdit ? 'Edit Task' : form.title}</h2>
          {!isNew && !isEdit && (
            <button onClick={() => setIsEdit(true)} className="btn-primary">Edit</button>
          )}
        </div>

        {error && <div className="error-msg">{error}</div>}

        {isEdit ? (
          <form onSubmit={handleSubmit} className="task-form">
            <div className="form-group">
              <label>Title</label>
              <input type="text" name="title" value={form.title}
                onChange={handleChange} required placeholder="Task title" />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea name="description" value={form.description}
                onChange={handleChange} placeholder="Task description" rows={4} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select name="priority" value={form.priority} onChange={handleChange}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input type="date" name="due_date" value={form.due_date} onChange={handleChange} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" onClick={() => isNew ? navigate('/dashboard') : setIsEdit(false)}
                className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Task'}
              </button>
            </div>
          </form>
        ) : (
          <div className="task-detail-view">
            <div className="detail-grid">
              <div className="detail-item">
                <label>Status</label>
                <span className={`status-badge ${form.status}`}>{form.status}</span>
              </div>
              <div className="detail-item">
                <label>Priority</label>
                <span className={`priority-badge ${form.priority}`}>{form.priority}</span>
              </div>
              {form.due_date && (
                <div className="detail-item">
                  <label>Due Date</label>
                  <span>{new Date(form.due_date).toLocaleDateString()}</span>
                </div>
              )}
            </div>
            {form.description && (
              <div className="detail-description">
                <label>Description</label>
                <p>{form.description}</p>
              </div>
            )}
            <button onClick={() => navigate(`/tasks/${id}/history`)} className="btn-secondary">
              View History
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskDetail;