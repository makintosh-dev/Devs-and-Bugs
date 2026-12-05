import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, UserPlus, X } from 'lucide-react';
import { getErrMsg, projectApi, userApi } from '../api/client';
import { AppLayout } from '../components/Layout';
import { formatShortDate, RoleLabel } from '../components/StatusIndicators';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types/domain';

export function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState(null);

  const [activeProj, setActiveProj] = useState(null);
  const [pickedUserId, setPickedUserId] = useState(0);
  const [memberErr, setMemberErr] = useState(null);
  const [memberBusy, setMemberBusy] = useState(false);

  const isAdmin = user?.role === Role.ADMIN;
  const canManageMembers = user?.role === Role.ADMIN || user?.role === Role.MANAGER;

  async function loadProjects() {
    setLoading(true);
    setErr(null);
    try {
      const list = await projectApi.list();
      setProjects(list);
      if (activeProj) {
        const updated = list.find((p) => p.id === activeProj.id) || null;
        setActiveProj(updated);
      }
      if (canManageMembers) {
        const users = await userApi.listDirectory();
        setAllUsers(users);
      }
    } catch (e) {
      setErr(getErrMsg(e, 'Could not load projects.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function openNewModal() {
    setEditing(null);
    setName('');
    setDesc('');
    setFormErr(null);
    setModalOpen(true);
  }

  function openEditModal(proj) {
    setEditing(proj);
    setName(proj.name);
    setDesc(proj.description);
    setFormErr(null);
    setModalOpen(true);
  }

  async function handleSaveProject(e) {
    e.preventDefault();
    setFormErr(null);
    if (name.trim().length < 2) {
      setFormErr('Project name needs at least 2 characters.');
      return;
    }
    if (!desc.trim()) {
      setFormErr('Please write a short description.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await projectApi.update(editing.id, {
          name: name.trim(),
          description: desc.trim(),
        });
      } else {
        await projectApi.create({
          name: name.trim(),
          description: desc.trim(),
        });
      }
      setModalOpen(false);
      await loadProjects();
    } catch (e) {
      setFormErr(getErrMsg(e, 'Could not save project.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(proj) {
    setErr(null);
    try {
      await projectApi.update(proj.id, { active: !proj.active });
      await loadProjects();
    } catch (e) {
      setErr(getErrMsg(e, 'Could not change project status.'));
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!activeProj || !pickedUserId) return;
    setMemberErr(null);
    setMemberBusy(true);
    try {
      const updated = await projectApi.addMember(activeProj.id, pickedUserId);
      setActiveProj(updated);
      setPickedUserId(0);
      await loadProjects();
    } catch (e) {
      setMemberErr(getErrMsg(e, 'Failed to add member.'));
    } finally {
      setMemberBusy(false);
    }
  }

  async function handleRemoveMember(userId) {
    if (!activeProj) return;
    setMemberErr(null);
    setMemberBusy(true);
    try {
      await projectApi.removeMember(activeProj.id, userId);
      await loadProjects();
    } catch (e) {
      setMemberErr(getErrMsg(e, 'Failed to remove member.'));
    } finally {
      setMemberBusy(false);
    }
  }

  const availableUsers = activeProj
    ? allUsers.filter((u) => !(activeProj.members ?? []).some((m) => m.userId === u.id))
    : [];

  return (
    <AppLayout
      primaryAction={
        isAdmin ? (
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {err && (
          <div
            role="alert"
            className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-4 text-sm text-red-700 dark:text-red-300"
          >
            {err}
          </div>
        )}

        {loading && projects.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">No projects accessible</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isAdmin
                ? 'Create a project to organize your team and track bugs.'
                : 'Ask an admin or manager to add you to a project.'}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={openNewModal}
                className="mt-4 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white"
              >
                Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((proj) => (
              <article
                key={proj.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{proj.name}</h2>
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${
                        proj.active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                      }`}
                    >
                      {proj.active ? 'Active' : 'Deactivated'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-3">{proj.description}</p>
                  <div className="mt-4 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>Created by {proj.createdByName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{formatShortDate(proj.createdAt)}</span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-mono-tabular">{proj.memberCount} members</span>
                    <span className="font-mono-tabular">
                      {proj.openBugCount} open / {proj.totalBugCount} total bugs
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/bugs?projectId=${proj.id}`}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                    >
                      View Bugs
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProj(proj);
                        setMemberErr(null);
                        setPickedUserId(0);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
                    >
                      {canManageMembers ? 'Manage Members' : 'Members'}
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(proj)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(proj)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
                        >
                          {proj.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg w-full max-w-md shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 id="project-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editing ? 'Edit Project' : 'Create Project'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                aria-label="Close project modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProject} className="p-5 space-y-4">
              {formErr && (
                <div role="alert" className="p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md">
                  {formErr}
                </div>
              )}
              <div>
                <label htmlFor="project-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Project Name
                </label>
                <input
                  id="project-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
                />
              </div>
              <div>
                <label htmlFor="project-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  id="project-desc"
                  rows={3}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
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
                  {saving ? 'Saving...' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeProj && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="members-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg w-full max-w-lg shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 id="members-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {activeProj.name} — Members
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Members here can report bugs and get assigned to issues.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveProj(null)}
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                aria-label="Close members dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {memberErr && (
                <div role="alert" className="p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md">
                  {memberErr}
                </div>
              )}

              {canManageMembers && (
                <form onSubmit={handleAddMember} className="flex items-end gap-2">
                  <div className="flex-1">
                    <label htmlFor="add-member-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Add team member
                    </label>
                    <select
                      id="add-member-select"
                      value={pickedUserId}
                      onChange={(e) => setPickedUserId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
                    >
                      <option value={0}>Select a user...</option>
                      {availableUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={memberBusy || !pickedUserId}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </form>
              )}

              <div className="border border-slate-200 dark:border-slate-800 rounded-md divide-y divide-slate-200 dark:divide-slate-800 max-h-72 overflow-y-auto">
                {(activeProj.members ?? []).length === 0 ? (
                  <div className="p-4 text-sm text-slate-500 dark:text-slate-400">No members in this project yet.</div>
                ) : (
                  (activeProj.members ?? []).map((m) => (
                    <div key={m.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {m.userName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {m.userEmail} · <RoleLabel role={m.userRole} />
                        </div>
                      </div>
                      {canManageMembers && (
                        <button
                          type="button"
                          disabled={memberBusy}
                          onClick={() => handleRemoveMember(m.userId)}
                          className="px-2.5 py-1 text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded hover:bg-red-50 dark:hover:bg-red-950/50 whitespace-nowrap"
                          aria-label={`Remove ${m.userName}`}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
