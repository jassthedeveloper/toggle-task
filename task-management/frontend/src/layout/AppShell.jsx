import { Outlet, useLocation, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

const AppShell = () => {
  const location = useLocation();

  const pathParts = location.pathname.split('/').filter(Boolean);

  const crumbLabel = (part) =>
    part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' ');

  return (
    <div className="app-shell">
      <Navbar />
      <div className="app-body">
        <Sidebar />
        <main className="app-main">
          <div className="breadcrumbs">
            <Link to="/dashboard">Home</Link>
            {pathParts.map((part, i) => (
              <span key={i}>
                <span className="breadcrumb-separator"> / </span>
                <span className={i === pathParts.length - 1 ? 'breadcrumb-active' : ''}>
                  {crumbLabel(part)}
                </span>
              </span>
            ))}
          </div>
          <div className="page-content">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppShell;
