import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';

const Team = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);
  const { user } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    fetchTeam();
  }, []);

  const fetchTeam = async () => {
    try {
      const res = await api.get('/users');
      setMembers(res.data.users);
    } catch (err) {
      addToast('Failed to load team', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setInviting(true);
    try {
      await api.post('/auth/invite', { email: inviteEmail, role: inviteRole });
      addToast('Member invited successfully', 'success');
      setInviteEmail('');
      fetchTeam();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to invite member', 'error');
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (id, newRole) => {
    try {
      await api.put(`/users/${id}/role`, { role: newRole });
      addToast('Role updated', 'success');
      fetchTeam();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to update role', 'error');
    }
  };

  const removeMember = async (id) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    try {
      await api.delete(`/users/${id}`);
      addToast('Member removed', 'success');
      fetchTeam();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to remove member', 'error');
    }
  };

  if (user?.role !== 'admin') {
    return <div className="empty"><h3>Admin access required</h3></div>;
  }

  return (
    <div className="team-page">
      <div className="dashboard-header">
        <div>
          <h2>Team Management</h2>
          <p className="subtitle">Manage members of {user?.org_name}</p>
        </div>
      </div>

      <div className="task-card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Invite Member</h3>
        <form onSubmit={handleInvite} className="form-row" style={{ alignItems: 'flex-end', gridTemplateColumns: 'minmax(200px, 1fr) 150px 100px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Email address</label>
            <input 
              type="email" 
              required 
              value={inviteEmail} 
              onChange={e => setInviteEmail(e.target.value)} 
              placeholder="colleague@example.com" 
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Role</label>
            <select value={inviteRole} onChange={e => setInviteRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={inviting}>
            {inviting ? '...' : 'Invite'}
          </button>
        </form>
      </div>

      <div className="task-card">
        <h3 style={{ marginBottom: '1rem' }}>Organization Members</h3>
        {loading ? (
          <div className="loading-skeleton" style={{ height: '200px' }}></div>
        ) : members.length === 0 ? (
          <div className="empty">No other members</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Joined</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map(m => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 500 }}>{m.name}</td>
                  <td>{m.email}</td>
                  <td>{new Date(m.created_at).toLocaleDateString()}</td>
                  <td>
                    <select 
                      value={m.role} 
                      onChange={(e) => changeRole(m.id, e.target.value)}
                      disabled={m.id === user.id}
                      className="role-select"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    {m.id !== user.id && (
                      <button className="btn-delete" onClick={() => removeMember(m.id)}>
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Team;
