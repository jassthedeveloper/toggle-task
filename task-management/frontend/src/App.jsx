import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import PrivateRoute from './components/PrivateRoute';
import LoginLanding from './pages/LoginLanding';
import AdminLogin from './pages/AdminLogin';
import MemberLogin from './pages/MemberLogin';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import AppShell from './layout/AppShell';
import Team from './pages/Team';
import Settings from './pages/Settings';
import AuditLog from './pages/AuditLog';
import Projects from './pages/Projects';
import CalendarView from './pages/CalendarView';
import Reports from './pages/Reports';
import Timeline from './pages/Timeline';
import Backlog from './pages/Backlog';
import ActiveSprints from './pages/ActiveSprints';
import OAuthSuccess from './pages/OAuthSuccess';
import './App.css';

const RoleRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/dashboard" replace />;
  return <Navigate to="/my-tasks" replace />;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/my-tasks" replace />;
  return children;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginLanding />} />
              <Route path="/login/admin" element={<AdminLogin />} />
              <Route path="/login/member" element={<MemberLogin />} />
              <Route path="/login/legacy" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/oauth-success" element={<OAuthSuccess />} />
              <Route path="/" element={<PrivateRoute><RoleRedirect /></PrivateRoute>} />
              <Route path="/" element={<PrivateRoute><AppShell /></PrivateRoute>}>
                {/* Home */}
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="my-tasks" element={<MyTasks />} />
                {/* Planning */}
                <Route path="timeline" element={<Timeline />} />
                <Route path="backlog" element={<Backlog />} />
                <Route path="sprints" element={<ActiveSprints />} />
                <Route path="reports" element={<Reports />} />
                {/* Workspace */}
                <Route path="projects" element={<Projects />} />
                <Route path="calendar" element={<CalendarView />} />
                {/* Admin */}
                <Route path="team" element={<AdminRoute><Team /></AdminRoute>} />
                <Route path="audit" element={<AdminRoute><AuditLog /></AdminRoute>} />
                {/* Preferences */}
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={
                  <div className="empty-state">
                    <div className="empty-icon">🔍</div>
                    <h3>404 — Page not found</h3>
                    <p>The page you're looking for doesn't exist.</p>
                  </div>
                } />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;