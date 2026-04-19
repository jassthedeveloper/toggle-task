import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const Search = () => {
  const [jql, setJql] = useState('project = TM');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [issues, setIssues] = useState([]);

  const runSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/search`, { params: { jql } });
      setIssues(res.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h2>Search</h2>
          <p className="subtitle">JQL-like subset: project, status in (...), type, priority, assignee, text ~ \"...\".</p>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="task-card" style={{ marginBottom: '1rem' }}>
        <form onSubmit={runSearch}>
          <div className="form-group">
            <label>JQL</label>
            <input value={jql} onChange={(e) => setJql(e.target.value)} placeholder='project = TM and text ~ "bug"' />
          </div>
          <div className="form-actions">
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>
      </div>

      <div className="task-card">
        <h3 style={{ marginBottom: '0.75rem' }}>Results</h3>
        {issues.length === 0 ? (
          <div className="subtitle">No results yet.</div>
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
    </div>
  );
};

export default Search;

