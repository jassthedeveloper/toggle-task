import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useState, useRef, useEffect } from 'react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊', roles: ['admin', 'member'] },
    { to: '/my-tasks', label: 'My Tasks', icon: '✅', roles: ['admin', 'member'] },
    { to: '/team', label: 'Team', icon: '👥', roles: ['admin'] },
    { to: '/settings', label: 'Settings', icon: '⚙️', roles: ['admin', 'member'] },
  ].filter(l => l.roles.includes(user?.role));

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const notifications = [
    { id: 1, icon: '🎉', text: 'Welcome to ToggleTask!', time: 'Just now', unread: true },
    { id: 2, icon: '📋', text: 'Your org is set up and ready.', time: '2m ago', unread: true },
    { id: 3, icon: '💡', text: 'Tip: Use the sidebar to navigate.', time: '5m ago', unread: false },
  ];
  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <nav className="navbar">
      {/* ── LEFT: Brand + Nav links ── */}
      <div className="navbar-left">
        <Link to="/dashboard" className="navbar-brand-link">
          <span className="logo-icon">💠</span>
          <span className="brand-name">ToggleTask</span>
        </Link>

        <div className="navbar-nav-links">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`nav-link ${isActive(link.to) ? 'nav-link-active' : ''}`}
            >
              <span className="nav-link-icon">{link.icon}</span>
              <span className="nav-link-label">{link.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── RIGHT: Actions ── */}
      <div className="navbar-right">

        {/* Search */}
        <div className="nav-search-wrap" ref={searchRef}>
          <button
            className="nav-icon-btn"
            title="Search"
            onClick={() => setSearchOpen(o => !o)}
          >🔍</button>
          {searchOpen && (
            <div className="nav-search-dropdown">
              <input
                autoFocus
                type="text"
                placeholder="Search tasks, team…"
                value={searchVal}
                onChange={e => setSearchVal(e.target.value)}
                className="nav-search-input"
              />
              {searchVal && (
                <div className="nav-search-hint">Press Enter to search</div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          className="nav-icon-btn theme-toggle-btn"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* Notifications */}
        <div className="nav-notif-wrap" ref={notifRef}>
          <button
            className="nav-icon-btn notif-btn"
            title="Notifications"
            onClick={() => setNotifOpen(o => !o)}
          >
            🔔
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>
          {notifOpen && (
            <div className="nav-dropdown notif-dropdown">
              <div className="dropdown-header">
                <span>Notifications</span>
                <span className="dropdown-badge">{unreadCount} new</span>
              </div>
              <div className="notif-list">
                {notifications.map(n => (
                  <div key={n.id} className={`notif-item ${n.unread ? 'unread' : ''}`}>
                    <span className="notif-icon">{n.icon}</span>
                    <div className="notif-body">
                      <p className="notif-text">{n.text}</p>
                      <span className="notif-time">{n.time}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="dropdown-footer">
                <button className="dropdown-footer-btn">Mark all as read</button>
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="nav-divider" />

        {/* Org Badge */}
        <div className="org-badge" title="Your organization">
          🏢 {user?.org_name}
        </div>

        {/* User Dropdown */}
        <div className="nav-user-wrap" ref={dropdownRef}>
          <button
            className="nav-avatar-btn"
            onClick={() => setDropdownOpen(o => !o)}
            title="Account menu"
          >
            <div className="avatar">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="nav-user-text">
              <span className="user-name">{user?.name}</span>
              <span className={`role-badge role-${user?.role}`}>{user?.role}</span>
            </div>
            <span className="chevron">{dropdownOpen ? '▴' : '▾'}</span>
          </button>

          {dropdownOpen && (
            <div className="nav-dropdown user-dropdown">
              <div className="dropdown-user-info">
                <div className="avatar avatar-lg">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="dropdown-user-name">{user?.name}</p>
                  <p className="dropdown-user-email">{user?.email}</p>
                </div>
              </div>
              <div className="dropdown-divider" />
              <Link to="/settings" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                <span>⚙️</span> Account Settings
              </Link>
              {user?.role === 'admin' && (
                <Link to="/team" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                  <span>👥</span> Manage Team
                </Link>
              )}
              <button className="dropdown-item" onClick={toggleTheme}>
                <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </button>
              <div className="dropdown-divider" />
              {/* Demo Credentials hint */}
              <div className="dropdown-demo-block">
                <p className="demo-label">🎭 Demo Credentials</p>
                <p className="demo-cred">Admin: admin@demo.com / Demo@1234</p>
                <p className="demo-cred">Member: member@demo.com / Member@1234</p>
              </div>
              <div className="dropdown-divider" />
              <button className="dropdown-item dropdown-item-danger" onClick={handleLogout}>
                <span>🚪</span> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;