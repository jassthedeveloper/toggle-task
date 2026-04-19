import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';

const ProjectBacklog = () => {
  const { projectKey } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [issues, setIssues] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [newIssue, setNewIssue] = useState({ type: 'task', summary: '', priority: 'medium' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/projects/${projectKey}/backlog`);
        setIssues(res.data.issues || []);
        setSprints(res.data.sprints || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load backlog');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [projectKey]);

  const createIssue = async (e) => {
    e.preventDefault();
    const summary = newIssue.summary.trim();
    if (!summary) return;
    setCreating(true);
    setError('');
    try {
      await api.post(`/projects/${projectKey}/issues`, { ...newIssue, summary });
      const res = await api.get(`/projects/${projectKey}/backlog`);
      setIssues(res.data.issues || []);
      setNewIssue({ type: 'task', summary: '', priority: 'medium' });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create issue');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h2>{projectKey} Backlog</h2>
          <p className="subtitle">Create issues here, then view them on the board.</p>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="task-card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Create issue</h3>
        <form onSubmit={createIssue}>
          <div className="form-row" style={{ gridTemplateColumns: '1fr 4fr 1fr' }}>
            <div className="form-group">
              <label>Type</label>
              <select value={newIssue.type} onChange={(e) => setNewIssue({ ...newIssue, type: e.target.value })}>
                <option value="task">Task</option>
                <option value="story">Story</option>
                <option value="bug">Bug</option>
                <option value="epic">Epic</option>
              </select>
            </div>
            <div className="form-group">
              <label>Summary</label>
              <input value={newIssue.summary} onChange={(e) => setNewIssue({ ...newIssue, summary: e.target.value })} placeholder="What needs to be done?" />
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select value={newIssue.priority} onChange={(e) => setNewIssue({ ...newIssue, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn-primary" type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <div className="loading">Loading backlog...</div>
      ) : (
        <div className="task-card">
          <h3 style={{ marginBottom: '0.5rem' }}>Backlog issues</h3>
          <div className="subtitle" style={{ marginBottom: '0.75rem' }}>Sprints: {sprints.length}</div>
          {issues.length === 0 ? (
            <div className="subtitle">No issues yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {issues.map((i) => (
                <div key={i.issue_key} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.75rem' }}>
                  <div style={{ width: 90, fontSize: '0.85rem', color: '#64748b' }}>{i.issue_key}</div>
                  <div style={{ flex: 1, fontWeight: 700 }}>
                    <Link to={`/browse/${i.issue_key}`} style={{ textDecoration: 'none', color: '#0f172a' }}>
                      {i.summary}
                    </Link>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{i.status_name || 'To Do'}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProjectBacklog;

