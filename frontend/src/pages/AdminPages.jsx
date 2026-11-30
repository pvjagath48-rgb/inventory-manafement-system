import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FiCheckCircle, FiEdit2, FiPlus, FiRefreshCw, FiSearch, FiShield, FiXCircle } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi, healthApi, userApi } from '../services/inventoryApi';
import { formatDateTime } from '../utils/formatters';
import {
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  LoadingBox,
  Modal,
  PageHeader,
  PaginationBar,
  SearchInput
} from '../components/UiComponents';

export function UsersPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const blank = { username: '', email: '', fullName: '', phone: '', password: '', roles: ['STAFF'], active: true };
  const [form, setForm] = useState(blank);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await userApi.list({ search: search || undefined, page, size: 10 }));
    } catch (e) {
      setError(e.friendlyMessage || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, page]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await userApi.update(editing.id, {
          email: form.email,
          fullName: form.fullName,
          phone: form.phone,
          password: form.password || undefined,
          roles: form.roles,
          active: form.active
        });
      } else {
        await userApi.create(form);
      }
      showToast(`User ${editing ? 'updated' : 'created'}.`, 'success');
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmToggle) return;
    setBusy(true);
    try {
      await userApi.updateStatus(confirmToggle.id, !confirmToggle.active);
      showToast(`Account ${confirmToggle.active ? 'deactivated' : 'activated'}.`, 'success');
      setConfirmToggle(null);
      load();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="User Management"
        subtitle="Manage administrator and staff accounts"
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setForm(blank);
              setOpen(true);
            }}
          >
            <FiPlus className="me-2" />Add user
          </button>
        }
      />

      <div className="erp-card p-3">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            placeholder="Search username, name, or email..."
          />
        </div>
        {loading ? (
          <LoadingBox />
        ) : error ? (
          <ErrorBox message={error} onRetry={load} />
        ) : (
          <>
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Roles</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.fullName}</strong>
                        <small className="d-block text-secondary">@{row.username}</small>
                      </td>
                      <td>{row.email}</td>
                      <td>{row.phone || '-'}</td>
                      <td>
                        {row.roles?.map((r) => (
                          <span key={r} className={`badge me-1 ${r === 'ADMIN' ? 'bg-warning text-dark' : 'bg-success'}`}>
                            {r}
                          </span>
                        ))}
                      </td>
                      <td>
                        <span className={`badge ${row.active ? 'bg-success' : 'bg-secondary'}`}>
                          {row.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{formatDateTime(row.createdAt)}</td>
                      <td className="text-end">
                        <button
                          className="icon-btn me-1"
                          title="Edit user"
                          onClick={() => {
                            setEditing(row);
                            setForm({
                              username: row.username,
                              email: row.email,
                              fullName: row.fullName,
                              phone: row.phone || '',
                              password: '',
                              roles: Array.from(row.roles || ['STAFF']),
                              active: row.active
                            });
                            setOpen(true);
                          }}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className={`icon-btn ${row.active ? 'danger' : ''}`}
                          title={row.active ? 'Deactivate account' : 'Activate account'}
                          onClick={() => setConfirmToggle(row)}
                        >
                          <FiRefreshCw />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(data?.content?.length) && <EmptyState />}
            </div>
            <PaginationBar
              page={data?.page}
              totalPages={data?.totalPages}
              totalElements={data?.totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal open={open} title={editing ? 'Edit user' : 'Create staff account'} onClose={() => setOpen(false)}>
        <form onSubmit={submit}>
          <div className="row g-3">
            {!editing && (
              <div className="col-md-6">
                <label className="form-label">Username</label>
                <input className="form-control" required minLength="3" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </div>
            )}
            <div className={editing ? 'col-md-12' : 'col-md-6'}>
              <label className="form-label">Email</label>
              <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Full name</label>
              <input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Phone</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label">{editing ? 'New password (optional)' : 'Password'}</label>
              <input
                type="password"
                className="form-control"
                required={!editing}
                minLength="8"
                placeholder={editing ? 'Leave blank to keep existing password' : 'Minimum 8 characters'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Role</label>
              <select className="form-select" value={form.roles[0] || 'STAFF'} onChange={(e) => setForm({ ...form, roles: [e.target.value] })}>
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div className="col-md-6 d-flex align-items-end">
              <div className="form-check mb-2">
                <input className="form-check-input" type="checkbox" id="activeUser" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                <label className="form-check-label" htmlFor="activeUser">Active account</label>
              </div>
            </div>
          </div>
          <div className="text-end mt-4">
            <button type="button" className="btn btn-light me-2" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Save user</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmToggle)}
        title={confirmToggle?.active ? 'Deactivate user' : 'Activate user'}
        message={`Are you sure you want to ${confirmToggle?.active ? 'deactivate' : 'activate'} @${confirmToggle?.username}?`}
        confirmLabel={confirmToggle?.active ? 'Deactivate' : 'Activate'}
        confirmVariant={confirmToggle?.active ? 'danger' : 'primary'}
        busy={busy}
        onCancel={() => setConfirmToggle(null)}
        onConfirm={handleConfirmToggle}
      />
    </>
  );
}

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ email: user?.email || '', fullName: user?.fullName || '', phone: user?.phone || '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    setForm({ email: user?.email || '', fullName: user?.fullName || '', phone: user?.phone || '' });
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await authApi.updateProfile(form);
      await refreshProfile();
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (password.newPassword !== password.confirmPassword) {
      showToast('New passwords do not match.', 'warning');
      return;
    }
    try {
      await authApi.changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword
      });
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password changed successfully.', 'success');
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  return (
    <>
      <PageHeader title="Profile" subtitle="Manage your account details and password" />
      <div className="row g-3">
        <div className="col-lg-7">
          <div className="erp-card p-4">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="profile-avatar">{user?.fullName?.charAt(0) || 'U'}</div>
              <div>
                <h5 className="mb-1">{user?.fullName}</h5>
                <div className="text-secondary small">
                  @{user?.username} · {user?.roles?.join(', ')}
                </div>
              </div>
            </div>
            <form onSubmit={saveProfile}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Full name</label>
                  <input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone</label>
                  <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Username</label>
                  <input className="form-control" disabled value={user?.username || ''} />
                </div>
              </div>
              <button className="btn btn-primary mt-4">Save changes</button>
            </form>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="erp-card p-4">
            <h5 className="mb-3"><FiShield className="me-2 text-primary" />Change password</h5>
            <form onSubmit={changePassword}>
              <label className="form-label">Current password</label>
              <input
                type="password"
                className="form-control mb-3"
                required
                value={password.currentPassword}
                onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })}
              />
              <label className="form-label">New password</label>
              <input
                type="password"
                className="form-control mb-3"
                required
                minLength="8"
                value={password.newPassword}
                onChange={(e) => setPassword({ ...password, newPassword: e.target.value })}
              />
              <label className="form-label">Confirm new password</label>
              <input
                type="password"
                className="form-control mb-4"
                required
                value={password.confirmPassword}
                onChange={(e) => setPassword({ ...password, confirmPassword: e.target.value })}
              />
              <button className="btn btn-primary">Update password</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

export function SettingsPage() {
  const [compact, setCompact] = useState(localStorage.getItem('ims_compact') === 'true');
  const [health, setHealth] = useState({ checking: true, ok: false, info: null });
  const { showToast } = useToast();

  const checkHealth = async () => {
    setHealth({ checking: true, ok: false, info: null });
    try {
      const info = await healthApi.check();
      setHealth({ checking: false, ok: true, info });
    } catch {
      setHealth({ checking: false, ok: false, info: null });
    }
  };

  useEffect(() => {
    document.documentElement.classList.toggle('compact-mode', compact);
    checkHealth();
  }, []);

  const toggleCompact = () => {
    const next = !compact;
    setCompact(next);
    localStorage.setItem('ims_compact', String(next));
    document.documentElement.classList.toggle('compact-mode', next);
    showToast('Display preference saved.', 'success');
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Workspace display preferences and backend connectivity" />
      <div className="row g-3">
        <div className="col-lg-8">
          <div className="erp-card p-4">
            <h5 className="mb-3">Display preferences</h5>
            <div className="settings-row">
              <div>
                <strong>Compact mode</strong>
                <small className="d-block text-secondary">Reduce page spacing for denser tables and forms</small>
              </div>
              <div className="form-check form-switch">
                <input className="form-check-input" type="checkbox" checked={compact} onChange={toggleCompact} />
              </div>
            </div>
            <hr />
            <h5 className="mb-3">System & API status</h5>
            <div className="settings-row">
              <div>
                <strong>API Base URL</strong>
                <small className="d-block text-secondary">Spring Boot REST API endpoint</small>
              </div>
              <code>{import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'}</code>
            </div>
            <div className="settings-row mt-2">
              <div>
                <strong>Backend Health</strong>
                <small className="d-block text-secondary">Live status check via /api/health</small>
              </div>
              <div className="d-flex align-items-center gap-2">
                {health.checking ? (
                  <span className="text-secondary small">Checking...</span>
                ) : health.ok ? (
                  <span className="badge bg-success"><FiCheckCircle className="me-1" />Connected ({health.info?.status})</span>
                ) : (
                  <span className="badge bg-danger"><FiXCircle className="me-1" />Unreachable</span>
                )}
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={checkHealth}>
                  <FiRefreshCw />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function NotFoundPage() {
  return (
    <div className="not-found">
      <FiSearch />
      <h1>404</h1>
      <h4>Page not found</h4>
      <p>The requested inventory workspace page does not exist.</p>
      <NavLink to="/dashboard" className="btn btn-primary mt-2">Back to dashboard</NavLink>
    </div>
  );
}
