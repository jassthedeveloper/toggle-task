import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';

const IssueView = () => {
  const { issueKey } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/issues/${issueKey}`);
        setIssue(res.data.issue);
        setComments(res.data.comments || []);
        setActivity(res.data.activity || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load issue');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [issueKey]);

  const submitComment = async (e) => {
    e.preventDefault();
    const body = newComment.trim();
    if (!body) return;
    try {
      const res = await api.post(`/issues/${issueKey}/comments`, { body });
      setComments([...comments, { ...res.data.comment, user_name: 'You' }]);
      setNewComment('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add comment');
    }
  };

  return (
    <div>
      {loading ? (
        <div className="loading">Loading issue...</div>
      ) : error ? (
        <div className="error-msg">{error}</div>
      ) : !issue ? (
        <div className="empty">Issue not found</div>
      ) : (
        <div>
          <div className="detail-header">
            <h2 style={{ marginBottom: 0 }}>{issue.issue_key}</h2>
          </div>
          <div className="task-card" style={{ marginBottom: '1rem' }}>
            <div className="task-title" style={{ fontSize: '1.1rem' }}>{issue.summary}</div>
            <div className="subtitle" style={{ marginTop: '0.4rem' }}>
              {issue.project_key} • {issue.type} • {issue.status_name || 'To Do'} • priority {issue.priority}
            </div>
          </div>

          <div className="task-card" style={{ marginBottom: '1rem' }}>
            <h3 style={{ marginBottom: '0.75rem' }}>Comments</h3>
            {comments.length === 0 ? (
              <div className="subtitle">No comments yet.</div>
            ) : (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {comments.map((c) => (
                  <div key={c.id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.75rem' }}>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>{c.user_name || 'User'}</div>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{c.body}</div>
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={submitComment} style={{ marginTop: '1rem' }}>
              <div className="form-group">
                <label>Add a comment</label>
                <textarea rows={3} value={newComment} onChange={(e) => setNewComment(e.target.value)} />
              </div>
              <div className="form-actions">
                <button className="btn-primary" type="submit">Comment</button>
              </div>
            </form>
          </div>

          <div className="task-card">
            <h3 style={{ marginBottom: '0.75rem' }}>Activity</h3>
            {activity.length === 0 ? (
              <div className="subtitle">No activity yet.</div>
            ) : (
              <div className="timeline" style={{ paddingLeft: '1.25rem' }}>
                {activity.map((a) => (
                  <div key={a.id} className="timeline-item">
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <span className="action-badge" style={{ background: '#334155' }}>{a.action}</span>
                        <span className="timeline-user">{a.user_name || 'User'}</span>
                        <span className="timeline-time">{new Date(a.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default IssueView;

