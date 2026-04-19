import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleDemoLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/demo');
      login(res.data.user, res.data.token);
      navigate('/projects');
    } catch (err) {
      setError(err.response?.data?.error || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', form);
      login(res.data.user, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">ToggleTask</h1>
        <h2 className="auth-subtitle">Sign in to your account</h2>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" name="email" value={form.email}
              onChange={handleChange} required placeholder="you@company.com" />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" name="password" value={form.password}
              onChange={handleChange} required placeholder="••••••••" />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <div style={{ marginTop: '0.75rem' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleDemoLogin}
            disabled={loading}
            style={{ width: '100%' }}
          >
            Demo login (bypass)
          </button>
        </div>
        <div style={{ marginTop: '0.75rem' }}>
          <a
            className="btn-secondary"
            href={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/auth/google`}
            style={{ width: '100%', display: 'inline-block', textAlign: 'center', textDecoration: 'none' }}
          >
            Continue with Google
          </a>
        </div>
        <p className="auth-link">
          Don't have an account? <Link to="/register">Register your organization</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;