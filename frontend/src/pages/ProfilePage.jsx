import React, { useState } from 'react';
import { authApi, getErrMsg } from '../api/client';
import { AppLayout } from '../components/Layout';
import { formatShortDate, RoleLabel } from '../components/StatusIndicators';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);

  async function handleSave(e) {
    e.preventDefault();
    setErr(null);
    setMsg(null);

    if (name.trim().length < 2) {
      setErr('Display name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await authApi.updateProfile({
        name: name.trim(),
        ...(newPass ? { currentPassword: currPass, newPassword: newPass } : {}),
      });
      await refreshProfile();
      setCurrPass('');
      setNewPass('');
      setMsg('Profile updated.');
    } catch (e) {
      setErr(getErrMsg(e, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout>
      <div className="max-w-2xl space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">Account Info</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Email</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Role</dt>
              <dd className="mt-0.5">{user && <RoleLabel role={user.role} />}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Account Status</dt>
              <dd className="mt-0.5 font-medium text-emerald-700 dark:text-emerald-400">
                {user?.active ? 'Active' : 'Deactivated'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Member Since</dt>
              <dd className="mt-0.5 font-mono-tabular text-slate-700 dark:text-slate-300">
                {user ? formatShortDate(user.createdAt) : ''}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">Update Profile &amp; Password</h2>

          {err && (
            <div role="alert" className="mb-4 p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md">
              {err}
            </div>
          )}
          {msg && (
            <div role="status" className="mb-4 p-3 text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 rounded-md">
              {msg}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Leave these blank if you only want to change your display name.
              </p>
              <div>
                <label
                  htmlFor="current-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50"
              >
                {saving ? 'Updating...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </AppLayout>
  );
}
