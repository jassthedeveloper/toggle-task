import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const navSections = [
  {
    title: 'Home',
    items: [
      { to: '/dashboard', icon: '📊', label: 'Dashboard', roles: ['admin','member'] },
      { to: '/my-tasks',  icon: '✅', label: 'My Tasks',  roles: ['admin','member'] },
    ],
  },
  {
    title: 'Planning',
    items: [
      { to: '/timeline', icon: '📐', label: 'Timeline',       roles: ['admin','member'] },
      { to: '/backlog',  icon: '📋', label: 'Backlog',        roles: ['admin','member'] },
      { to: '/sprints',  icon: '⚡', label: 'Active Sprints', roles: ['admin','member'] },
      { to: '/reports',  icon: '📈', label: 'Reports',        roles: ['admin','member'] },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { to: '/projects', icon: '📁', label: 'Projects',  roles: ['admin','member'] },
      { to: '/calendar', icon: '📅', label: 'Calendar',  roles: ['admin','member'] },
    ],
  },
  {
    title: 'Administration',
    adminOnly: true,
    items: [
      { to: '/team',  icon: '👥', label: 'Team Members', roles: ['admin'] },
      { to: '/audit', icon: '🛡️', label: 'Audit Logs',   roles: ['admin'] },
    ],
  },
  {
    title: 'Settings',
    items: [
      { to: '/settings', icon: '⚙️', label: 'Settings', roles: ['admin','member'] },
    ],
  },
];

const Sidebar = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <aside className="sidebar">
      {navSections.map(section => {
        if (section.adminOnly && user?.role !== 'admin') return null;
        const visibleItems = section.items.filter(i => i.roles.includes(user?.role));
        if (visibleItems.length === 0) return null;

        return (
          <div className="sidebar-section" key={section.title}>
            <div className="sidebar-title">{section.title}</div>
            {visibleItems.map(item => (
              <Link
                key={item.to}
                to={item.to}
                className={`sidebar-link ${isActive(item.to) ? 'active' : ''}`}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        );
      })}

      <div style={{ flex: 1 }} />

      {/* DEMO CREDENTIALS */}
      <div className="sidebar-demo-card">
        <div className="sidebar-demo-title">🎭 Demo Login</div>
        <div className="sidebar-demo-row">
          <span className="demo-role admin-tag">Admin</span>
          <span className="demo-info">admin@demo.com</span>
        </div>
        <div className="sidebar-demo-row">
          <span className="demo-role member-tag">Member</span>
          <span className="demo-info">member@demo.com</span>
        </div>
        <div className="sidebar-demo-pass">Pass: Demo@1234 / Member@1234</div>
      </div>

      {/* THEME TOGGLE */}
      <button className="sidebar-theme-btn" onClick={toggleTheme}>
        <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
        <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
      </button>
    </aside>
  );
};

export default Sidebar;
