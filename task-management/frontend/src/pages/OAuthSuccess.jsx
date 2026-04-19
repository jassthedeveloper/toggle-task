import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const OAuthSuccess = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      navigate('/login');
      return;
    }
    // We don't have user profile endpoint yet; store token only, user will hydrate later.
    login(null, token);
    navigate('/projects');
  }, [params, login, navigate]);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Signing you in…</h1>
        <p className="auth-subtitle">Completing OAuth login.</p>
      </div>
    </div>
  );
};

export default OAuthSuccess;

