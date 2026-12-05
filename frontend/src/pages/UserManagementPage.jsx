import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { getErrMsg, userApi } from '../api/client';
import { AppLayout } from '../components/Layout';
import { formatShortDate, RoleLabel } from '../components/StatusIndicators';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types/domain';

export function UserManagementPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(Role.MEMBER);
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState(null);

  async function loadUsers() {
    setLoading(true);
    setErr(null);
    try {
      const list = await userApi.list();
      setUsers(list);
    } catch (e) {
      setErr(getErrMsg(e, 'Could not load users.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (me?.role === Role.ADMIN) {
      loadUsers();
    } else {
      setLoading(false);
    }
  }, [me?.role]);

  if (me?.role !== Role.ADMIN) {
    return (
      <AppLayout>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Access Restricted</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Only administrators can manage user accounts.
          </p>
        </div>
      </AppLayout>
    );
  }

  function openNewUser() {
    setEditing(null);
    setName('');
    setEmail('');
    setRole(Role.MEMBER);
    setPassword('');
    setFormErr(null);
    setModalOpen(true);
  }

  function openEditUser(u) {
    setEditing(u);
    setName(u.name);
    setEmail(u.email);
    setRole(u.role);
    setPassword('');
    setFormErr(null);
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormErr(null);

    if (name.trim().length < 2) {
      setFormErr('Name needs at least 2 characters.');
      return;
    }
    if (!email.trim()) {
      setFormErr('Email is required.');
      return;
    }
    if (!editing && password.length < 6) {
      setFormErr('Password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await userApi.update(editing.id, {
          name: name.trim(),
          email: email.trim(),
          role,
          ...(password ? { password } : {}),
        });
      } else {
        await userApi.create({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        });
      }
      setModalOpen(false);
      await loadUsers();
    } catch (e) {
      setFormErr(getErrMsg(e, 'Could not save user.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(target) {
    setErr(null);
    try {
      await userApi.updateStatus(target.id, !target.active);
      await loadUsers();
    } catch (e) {
      setErr(getErrMsg(e, 'Could not change user status.'));
    }
  }

  return (
    <AppLayout
      primaryAction={
        <button
          type="button"
          onClick={openNewUser}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Create User</span>
        </button>
      }
    >
      <div className="space-y-4">
        {err && (
          <div role="alert" className="p-4 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg">
            {err}
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Loading users...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Name</th>
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4">Role</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Created</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        #{u.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{u.name}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{u.email}</td>
                      <td className="py-3 px-4">
                        <RoleLabel role={u.role} />
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 text-xs font-medium rounded border ${
                            u.active
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                          }`}
                        >
                          {u.active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {formatShortDate(u.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditUser(u)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={u.id === me?.id}
                          onClick={() => handleToggleActive(u)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          {u.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg w-full max-w-md shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 id="user-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editing ? `Edit ${editing.name}` : 'Create User Account'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                aria-label="Close user modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formErr && (
                <div role="alert" className="p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md">
                  {formErr}
                </div>
              )}

              <div>
                <label htmlFor="user-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  id="user-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="user-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="user-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Role
                </label>
                <select
                  id="user-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                >
                  <option value={Role.ADMIN}>ADMIN</option>
                  <option value={Role.MANAGER}>MANAGER</option>
                  <option value={Role.MEMBER}>MEMBER</option>
                </select>
              </div>

              <div>
                <label htmlFor="user-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {editing ? 'New Password (optional)' : 'Password'}
                </label>
                <input
                  id="user-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editing ? 'Leave blank to keep current password' : 'Minimum 6 characters'}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
