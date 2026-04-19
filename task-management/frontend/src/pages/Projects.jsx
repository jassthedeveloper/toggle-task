import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';

const typeIcon = { kanban: '📋', scrum: '🏃' };
const typeColor = { kanban: 'var(--primary)', scrum: 'var(--success)' };

const Projects = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ key: '', name: '', type: 'kanban' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchProjects(); }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await api.get('/projects');
      setProjects(res.data.projects || []);
    } catch {
      addToast('Failed to load projects', 'error');
    } finally { setLoading(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/projects', form);
      addToast('Project created!', 'success');
      setForm({ key: '', name: '', type: 'kanban' });
      setShowForm(false);
      fetchProjects();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to create project', 'error');
    } finally { setSaving(false); }
  };

  const autoKey = (name) =>
    name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || '';

  return (
    <div className="projects-page">
      <div className="dashboard-header">
        <div>
          <h2>Projects</h2>
          <p className="subtitle">Manage your organization's projects and workflows</p>
        </div>
        {user?.role === 'admin' && (
          <button className="btn-primary" onClick={() => setShowForm(s => !s)}>
            {showForm ? '✕ Cancel' : '+ New Project'}
          </button>
        )}
      </div>

      {showForm && (
        <div className="task-card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem' }}>Create New Project</h3>
          <form onSubmit={handleCreate} className="form-row" style={{ gridTemplateColumns: '1fr 140px 140px auto' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Project Name</label>
              <input
                required value={form.name} placeholder="e.g. Marketing Campaign"
                onChange={e => setForm({ ...form, name: e.target.value, key: autoKey(e.target.value) })}
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Key (unique ID)</label>
              <input
                required value={form.key} maxLength={10} placeholder="e.g. MKTG"
                onChange={e => setForm({ ...form, key: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Type</label>
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                <option value="kanban">Kanban</option>
                <option value="scrum">Scrum</option>
              </select>
            </div>
            <div className="form-group" style={{ margin: 0, justifyContent: 'flex-end' }}>
              <label style={{ opacity: 0 }}>_</label>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? '...' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="loading-grid">
          {[1,2,3].map(i => <div key={i} className="loading-skeleton" style={{ height: 100 }} />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📁</div>
          <h3>No projects yet</h3>
          <p>Create your first project to start organizing issues and sprints.</p>
          {user?.role === 'admin' && (
            <button className="btn-primary" onClick={() => setShowForm(true)}>+ Create Project</button>
          )}
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map(p => (
            <div key={p.id} className="project-card">
              <div className="project-card-header">
                <div className="project-key-badge" style={{ background: typeColor[p.type] + '22', color: typeColor[p.type] }}>
                  {p.key}
                </div>
                <span className="project-type-tag">
                  {typeIcon[p.type]} {p.type}
                </span>
              </div>
              <h3 className="project-name">{p.name}</h3>
              <div className="project-meta">
                <span>Created {new Date(p.created_at).toLocaleDateString()}</span>
              </div>
              <div className="project-actions">
                <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.8rem' }}>
                  View Board →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Projects;
