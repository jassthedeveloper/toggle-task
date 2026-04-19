import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const LoginLanding = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  return (
    <div className="landing-root">
      {/* Animated background */}
      <div className="landing-bg">
        <div className="landing-blob blob-1" />
        <div className="landing-blob blob-2" />
        <div className="landing-blob blob-3" />
      </div>

      <div className="landing-inner">
        {/* Brand */}
        <div className="landing-brand">
          <span className="landing-logo-icon">⚡</span>
          <span className="landing-logo-text">ToggleTask</span>
        </div>

        <h1 className="landing-headline">
          Welcome back to<br />
          <span className="landing-gradient-text">ToggleTask</span>
        </h1>
        <p className="landing-subtext">
          Choose how you'd like to sign in. Your role determines what you can see and do.
        </p>

        <div className="landing-cards">
          {/* Admin card */}
          <button
            id="btn-admin-login"
            className="login-role-card admin-card"
            onClick={() => navigate('/login/admin')}
          >
            <div className="role-card-icon admin-icon">🛡️</div>
            <div className="role-card-title">Admin Login</div>
            <div className="role-card-desc">
              Full access · Manage team & tasks · View all projects
            </div>
            <div className="role-card-arrow">→</div>
          </button>

          {/* Member card */}
          <button
            id="btn-member-login"
            className="login-role-card member-card"
            onClick={() => navigate('/login/member')}
          >
            <div className="role-card-icon member-icon">👤</div>
            <div className="role-card-title">Member Login</div>
            <div className="role-card-desc">
              View assigned tasks · Update progress · Collaborate
            </div>
            <div className="role-card-arrow">→</div>
          </button>
        </div>

        <p className="landing-register-link">
          New here?{' '}
          <button className="link-btn" onClick={() => navigate('/register')}>
            Create your organization
          </button>
        </p>
      </div>
    </div>
  );
};

export default LoginLanding;
