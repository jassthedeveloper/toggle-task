import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';

const Settings = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [profileForm, setProfileForm] = useState({ name: user?.name, email: user?.email });
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '' });
  const [orgForm, setOrgForm] = useState({ name: user?.org_name });

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    // Assuming backend has /users/profile update or similar. If not, this is a placeholder.
    addToast('Profile update endpoint needs wiring on backend', 'info');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    addToast('Password update endpoint needs wiring on backend', 'info');
  };

  const handleOrgUpdate = async (e) => {
    e.preventDefault();
    addToast('Org update endpoint needs wiring on backend', 'info');
  };

  return (
    <div className="settings-page">
      <div className="dashboard-header">
        <div>
          <h2>Settings</h2>
          <p className="subtitle">Manage your personal and workspace preferences</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="task-card">
          <h3 style={{ marginBottom: '1.25rem' }}>Your Profile</h3>
          <form onSubmit={handleProfileUpdate}>
            <div className="form-group">
              <label>Full Name</label>
              <input value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" value={profileForm.email} onChange={e => setProfileForm({...profileForm, email: e.target.value})} required />
            </div>
            <button type="submit" className="btn-primary" style={{ width: 'auto' }}>Save Changes</button>
          </form>
        </div>

        <div className="task-card">
          <h3 style={{ marginBottom: '1.25rem' }}>Change Password</h3>
          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label>Current Password</label>
              <input type="password" value={passwordForm.current} onChange={e => setPasswordForm({...passwordForm, current: e.target.value})} />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input type="password" value={passwordForm.new} onChange={e => setPasswordForm({...passwordForm, new: e.target.value})} />
            </div>
            <button type="submit" className="btn-secondary" style={{ width: 'auto' }}>Update Password</button>
          </form>
        </div>

        {user?.role === 'admin' && (
          <div className="task-card" style={{ gridColumn: '1 / -1' }}>
            <h3 style={{ marginBottom: '1.25rem' }}>Organization Settings</h3>
            <form onSubmit={handleOrgUpdate} style={{ maxWidth: '500px' }}>
              <div className="form-group">
                <label>Organization Name</label>
                <input value={orgForm.name} onChange={e => setOrgForm({...orgForm, name: e.target.value})} required />
              </div>
              <button type="submit" className="btn-primary" style={{ width: 'auto' }}>Save Workspace</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
