import { Routes, Route, Navigate, Link } from 'react-router-dom';

const AdminHome = () => {
  return (
    <div>
      <h2>Admin</h2>
      <p className="subtitle">User + org + project administration.</p>
      <div className="task-card">
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link className="btn-view" to="users">Users</Link>
          <Link className="btn-view" to="projects">Projects</Link>
          <Link className="btn-view" to="workflows">Workflows</Link>
          <Link className="btn-view" to="automation">Automation</Link>
        </div>
      </div>
    </div>
  );
};

const Placeholder = ({ title }) => (
  <div>
    <h2>{title}</h2>
    <div className="task-card">Placeholder: admin page wiring in progress.</div>
  </div>
);

const Admin = () => {
  return (
    <Routes>
      <Route path="/" element={<AdminHome />} />
      <Route path="users" element={<Placeholder title="Admin • Users" />} />
      <Route path="projects" element={<Placeholder title="Admin • Projects" />} />
      <Route path="workflows" element={<Placeholder title="Admin • Workflows" />} />
      <Route path="automation" element={<Placeholder title="Admin • Automation" />} />
      <Route path="*" element={<Navigate to="/admin" />} />
    </Routes>
  );
};

export default Admin;

