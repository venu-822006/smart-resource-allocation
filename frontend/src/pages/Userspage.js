import React, { useEffect, useState, useCallback } from 'react';
import { volunteerAPI, authAPI } from '../services/apiService';
import { RoleBadge, StatusBadge, DataTable, Modal, Spinner, useToast, ConfirmDialog, FilterBar, Pagination } from '../components/shared/UIComponents';

const ROLES = ['volunteer','team_leader','coordinator','field_supervisor','data_analyst','ngo_partner','admin'];

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', q: '' });
  const [page, setPage] = useState(1);
  const [editUser, setEditUser] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);
  const [newRole, setNewRole] = useState('');
  const [saving, setSaving] = useState(false);
  const { show, ToastContainer } = useToast();
  const LIMIT = 15;

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await volunteerAPI.getAll({ ...filters, page, limit: LIMIT });
      setUsers(data.data); setTotal(data.total);
    } catch (e) { show('Failed to load users', 'error'); }
    finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleRoleChange = async () => {
    setSaving(true);
    try {
      await authAPI.updateRole(editUser._id, newRole);
      show(`Role updated to ${newRole}`, 'success');
      setEditUser(null);
      fetch();
    } catch (e) { show(e.response?.data?.message || 'Failed to update role', 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await volunteerAPI.delete(deleteUser._id);
      show('User removed', 'success');
      setDeleteUser(null);
      fetch();
    } catch { show('Failed to delete user', 'error'); }
  };

  const ROLE_COLORS = { admin: '#dc2626', coordinator: '#1d4ed8', field_supervisor: '#7c3aed', team_leader: '#0891b2', data_analyst: '#059669', ngo_partner: '#d97706', volunteer: '#64748b' };

  const columns = [
    {
      key: 'name', label: 'User',
      render: u => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: ROLE_COLORS[u.role] || '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
            {u.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{u.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.email}</div>
          </div>
        </div>
      )
    },
    { key: 'role',     label: 'Role',     render: u => <RoleBadge role={u.role} /> },
    { key: 'status',   label: 'Status',   render: u => <StatusBadge status={u.status} /> },
    { key: 'location', label: 'Location', render: u => <span style={{ fontSize: 12 }}>{u.location?.area}, {u.location?.city}</span> },
    { key: 'tasks',    label: 'Tasks Done', render: u => <span style={{ fontWeight: 600 }}>{u.performance?.tasksCompleted || 0}</span> },
    { key: 'auth',     label: 'Auth',     render: u => <span className="badge badge-blue">{u.authProvider || 'local'}</span> },
    { key: 'actions',  label: 'Actions',
      render: u => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-outline btn-sm" onClick={() => { setEditUser(u); setNewRole(u.role); }}>Edit Role</button>
          <button className="btn btn-danger btn-sm" onClick={() => setDeleteUser(u)}>Remove</button>
        </div>
      )
    }
  ];

  return (
    <div className="fade-in">
      <ToastContainer />
      <div className="page-header">
        <h1>User Management</h1>
        <p>Manage all registered users, roles, and permissions</p>
      </div>

      {/* Role summary cards */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        {Object.entries(ROLE_COLORS).map(([role, color]) => (
          <div key={role} className="card" style={{ padding: '12px 16px', borderLeft: `3px solid ${color}` }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'capitalize' }}>{role.replace('_',' ')}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color }}>
              {users.filter(u => u.role === role).length}
            </div>
          </div>
        ))}
      </div>

      <FilterBar
        filters={filters}
        onChange={(k, v) => { setFilters(f => ({ ...f, [k]: v })); setPage(1); }}
        onSearch={true}
        options={[
          { key: 'role', placeholder: 'All Roles', choices: ROLES.map(r => ({ value: r, label: r.replace('_',' ') })) },
          { key: 'status', placeholder: 'All Status', choices: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }, { value: 'deployed', label: 'Deployed' }] }
        ]}
      />

      <DataTable columns={columns} data={users} loading={loading} emptyMessage="No users found" />
      <Pagination page={page} total={total} limit={LIMIT} onPage={setPage} />

      {/* Edit Role Modal */}
      <Modal open={!!editUser} onClose={() => setEditUser(null)} title={`Change Role — ${editUser?.name}`} width={420}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current Role</div>
          <RoleBadge role={editUser?.role} />
        </div>
        <div className="form-group">
          <label>New Role</label>
          <select value={newRole} onChange={e => setNewRole(e.target.value)}>
            {ROLES.map(r => <option key={r} value={r}>{r.replace('_',' ')}</option>)}
          </select>
        </div>

        {/* Permission preview */}
        <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginTop: 12, marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>Permissions for this role</div>
          {[
            ['Manage Needs', ['coordinator','field_supervisor','admin']],
            ['Assign Volunteers', ['team_leader','coordinator','field_supervisor','admin']],
            ['View Reports', ['team_leader','coordinator','field_supervisor','data_analyst','ngo_partner','admin']],
            ['Process Surveys', ['coordinator','field_supervisor','admin']],
            ['Manage Users', ['admin']],
            ['View Analytics', ['team_leader','coordinator','field_supervisor','data_analyst','ngo_partner','admin']],
          ].map(([label, allowedRoles]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, fontSize: 12 }}>
              <span style={{ color: allowedRoles.includes(newRole) ? 'var(--success)' : 'var(--text-muted)' }}>
                {allowedRoles.includes(newRole) ? '✓' : '○'}
              </span>
              <span style={{ color: allowedRoles.includes(newRole) ? 'var(--text-primary)' : 'var(--text-muted)' }}>{label}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={() => setEditUser(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleRoleChange} disabled={saving || newRole === editUser?.role}>
            {saving ? 'Saving…' : 'Update Role'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteUser}
        title="Remove User"
        message={`Are you sure you want to remove ${deleteUser?.name}? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteUser(null)}
      />
    </div>
  );
};

export default UsersPage;