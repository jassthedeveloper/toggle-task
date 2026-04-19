import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';

const ProjectBoard = () => {
  const { projectKey } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [board, setBoard] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [issues, setIssues] = useState([]);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/projects/${projectKey}/board`);
        setBoard(res.data.board);
        setWorkflow(res.data.workflow);
        setIssues(res.data.issues || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load board');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [projectKey]);

  const columns = useMemo(() => {
    const cols = board?.config?.columns;
    if (Array.isArray(cols) && cols.length > 0) return cols;
    const statuses = workflow?.statuses || [];
    return statuses.map((s) => ({ status: s.name, status_id: s.id }));
  }, [board, workflow]);

  const grouped = useMemo(() => {
    const by = new Map();
    for (const col of columns) by.set(col.status_id, []);
    for (const i of issues) {
      // If status_id not in columns, drop into first column.
      const statusId = i.status_id || columns[0]?.status_id;
      if (!by.has(statusId)) by.set(statusId, []);
      by.get(statusId).push(i);
    }
    return by;
  }, [issues, columns]);

  const transition = async (issueKey, to_status_id) => {
    try {
      await api.post(`/issues/${issueKey}/transition`, { to_status_id });
      // refresh
      const res = await api.get(`/projects/${projectKey}/board`);
      setIssues(res.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Transition failed');
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h2>{projectKey} Board</h2>
          <p className="subtitle">Columns are mapped to workflow statuses. Click a status to transition.</p>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading board...</div>
      ) : error ? (
        <div className="error-msg">{error}</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(columns.length, 1)}, minmax(240px, 1fr))`, gap: '0.75rem', alignItems: 'start' }}>
          {columns.map((c) => (
            <div key={c.status_id} className="task-card" style={{ background: '#f8fafc' }}>
              <div style={{ fontWeight: 800, marginBottom: '0.75rem' }}>{c.status}</div>
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {(grouped.get(c.status_id) || []).map((i) => (
                  <div key={i.issue_key} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 6 }}>{i.issue_key}</div>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>
                      <Link to={`/browse/${i.issue_key}`} style={{ textDecoration: 'none', color: '#0f172a' }}>
                        {i.summary}
                      </Link>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {columns.filter((x) => x.status_id !== c.status_id).slice(0, 3).map((x) => (
                        <button
                          key={x.status_id}
                          className="btn-secondary"
                          type="button"
                          onClick={() => transition(i.issue_key, x.status_id)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                        >
                          {x.status}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {(grouped.get(c.status_id) || []).length === 0 ? (
                  <div className="subtitle">No issues</div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectBoard;

