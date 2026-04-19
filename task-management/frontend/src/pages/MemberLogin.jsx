import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const MemberLogin = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login/member', form);
      login(res.data.user, res.data.token);
      navigate('/my-tasks');
    } catch (err) {
      setError(err.response?.data?.error || 'Member login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="split-login-root member-theme">
      {/* Left panel */}
      <div className="split-left member-split-left">
        <div className="split-left-content">
          <div className="split-brand">
            <span className="split-logo-icon">⚡</span>
            <span className="split-logo-text">ToggleTask</span>
          </div>
          <div className="split-shield">👤</div>
          <h2 className="split-tagline">Member Workspace</h2>
          <p className="split-description">
            Your personal task hub — see what's assigned to you and track your progress.
          </p>
          <ul className="split-features">
            <li>✅ View your assigned tasks</li>
            <li>✅ Update task status &amp; progress</li>
            <li>✅ Add comments &amp; collaborate</li>
            <li>✅ Track your personal workload</li>
          </ul>
          <button
            className="split-switch-btn member-switch-btn"
            onClick={() => navigate('/login/admin')}
          >
            Switch to Admin Login →
          </button>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="split-right">
        <div className="split-form-card">
          <div className="split-form-header">
            <span className="split-role-badge member-role-badge">Member Portal</span>
            <h1 className="split-form-title">Sign in as Member</h1>
            <p className="split-form-subtitle">Enter your credentials to access your tasks</p>
          </div>

          {error && (
            <div className="split-error" role="alert">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="split-form">
            <div className="split-form-group">
              <label htmlFor="member-email">Email address</label>
              <div className="split-input-wrap">
                <span className="split-input-icon">✉️</span>
                <input
                  id="member-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="you@company.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="split-form-group">
              <label htmlFor="member-password">Password</label>
              <div className="split-input-wrap">
                <span className="split-input-icon">🔒</span>
                <input
                  id="member-password"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              id="btn-member-submit"
              type="submit"
              className="split-submit-btn member-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <span className="spinner-inline">⏳ Signing in...</span>
              ) : (
                '👤 Sign in as Member'
              )}
            </button>
          </form>

          <div className="split-form-footer">
            <p>
              You're an admin?{' '}
              <Link to="/login/admin" className="split-link">
                Admin login
              </Link>
            </p>
            <p>
              <button className="link-btn" onClick={() => navigate('/login')}>
                ← Back to login selection
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MemberLogin;
