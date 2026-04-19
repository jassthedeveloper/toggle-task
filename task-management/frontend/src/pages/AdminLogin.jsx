import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const AdminLogin = () => {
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
      const res = await api.post('/auth/login/admin', form);
      login(res.data.user, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="split-login-root admin-theme">
      {/* Left panel */}
      <div className="split-left admin-split-left">
        <div className="split-left-content">
          <div className="split-brand">
            <span className="split-logo-icon">⚡</span>
            <span className="split-logo-text">ToggleTask</span>
          </div>
          <div className="split-shield">🛡️</div>
          <h2 className="split-tagline">Admin Control Center</h2>
          <p className="split-description">
            Full access to manage your organization, teams, tasks, and workflows.
          </p>
          <ul className="split-features">
            <li>✅ Manage team members</li>
            <li>✅ Create &amp; assign all tasks</li>
            <li>✅ View analytics &amp; audit logs</li>
            <li>✅ Configure organization settings</li>
          </ul>
          <button
            className="split-switch-btn"
            onClick={() => navigate('/login/member')}
          >
            Switch to Member Login →
          </button>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="split-right">
        <div className="split-form-card">
          <div className="split-form-header">
            <span className="split-role-badge admin-role-badge">Admin Portal</span>
            <h1 className="split-form-title">Sign in as Admin</h1>
            <p className="split-form-subtitle">Enter your admin credentials to continue</p>
          </div>

          {error && (
            <div className="split-error" role="alert">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="split-form">
            <div className="split-form-group">
              <label htmlFor="admin-email">Email address</label>
              <div className="split-input-wrap">
                <span className="split-input-icon">✉️</span>
                <input
                  id="admin-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="admin@company.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="split-form-group">
              <label htmlFor="admin-password">Password</label>
              <div className="split-input-wrap">
                <span className="split-input-icon">🔒</span>
                <input
                  id="admin-password"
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
              id="btn-admin-submit"
              type="submit"
              className="split-submit-btn admin-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <span className="spinner-inline">⏳ Signing in...</span>
              ) : (
                '🛡️ Sign in as Admin'
              )}
            </button>
          </form>

          <div className="split-form-footer">
            <p>
              Not an admin?{' '}
              <Link to="/login/member" className="split-link">
                Member login
              </Link>
            </p>
            <p>
              No account yet?{' '}
              <Link to="/register" className="split-link">
                Register your org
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

export default AdminLogin;
