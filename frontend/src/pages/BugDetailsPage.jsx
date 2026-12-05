import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2, X } from 'lucide-react';
import { bugApi, getErrMsg, projectApi } from '../api/client';
import { AppLayout } from '../components/Layout';
import {
  formatDateTime,
  PriorityText,
  SeverityText,
  StatusTag,
} from '../components/StatusIndicators';
import { useAuth } from '../context/AuthContext';
import { BugPriority, BugSeverity, BugStatus, Role } from '../types/domain';

export function BugDetailsPage() {
  const { id } = useParams();
  const bugId = Number(id);
  const { user } = useAuth();

  const [bug, setBug] = useState(null);
  const [members, setMembers] = useState([]);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [actionErr, setActionErr] = useState(null);
  const [actionMsg, setActionMsg] = useState(null);

  const [assigneeId, setAssigneeId] = useState(0);
  const [assignBusy, setAssignBusy] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editSeverity, setEditSeverity] = useState(BugSeverity.MEDIUM);
  const [editPriority, setEditPriority] = useState(BugPriority.MEDIUM);
  const [editBusy, setEditBusy] = useState(false);

  async function loadBugDetails() {
    setLoading(true);
    setErr(null);
    try {
      const [bugData, commentList, historyList] = await Promise.all([
        bugApi.get(bugId),
        bugApi.listComments(bugId),
        bugApi.listHistory(bugId),
      ]);
      setBug(bugData);
      setAssigneeId(bugData.assignedToId ?? 0);
      setComments(commentList);
      setHistory(historyList);

      const proj = await projectApi.get(bugData.projectId);
      setMembers((proj.members ?? []).filter((m) => m.userActive));
    } catch (e) {
      setErr(getErrMsg(e, 'Could not load bug details.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (Number.isInteger(bugId) && bugId > 0) {
      loadBugDetails();
    } else {
      setErr('Invalid bug ID.');
      setLoading(false);
    }
  }, [bugId]);

  const isManagerOrAdmin = user?.role === Role.ADMIN || user?.role === Role.MANAGER;
  const canEdit = bug !== null && (isManagerOrAdmin || bug.reportedById === user?.id);

  async function handleAssign(e) {
    e.preventDefault();
    if (!bug || !assigneeId) return;
    setActionErr(null);
    setActionMsg(null);
    setAssignBusy(true);
    try {
      await bugApi.assign(bug.id, assigneeId);
      setActionMsg('Bug assignment updated.');
      await loadBugDetails();
    } catch (e) {
      setActionErr(getErrMsg(e, 'Could not assign bug.'));
    } finally {
      setAssignBusy(false);
    }
  }

  async function handleStatusChange(nextStatus) {
    if (!bug) return;
    setActionErr(null);
    setActionMsg(null);
    setStatusBusy(true);
    try {
      await bugApi.changeStatus(bug.id, nextStatus);
      setActionMsg(`Status updated to ${nextStatus}.`);
      await loadBugDetails();
    } catch (e) {
      setActionErr(getErrMsg(e, 'Could not change status.'));
    } finally {
      setStatusBusy(false);
    }
  }

  async function handlePostComment(e) {
    e.preventDefault();
    if (!bug) return;
    setActionErr(null);
    if (!commentText.trim()) {
      setActionErr('Write something before posting.');
      return;
    }
    setCommentBusy(true);
    try {
      await bugApi.addComment(bug.id, commentText.trim());
      setCommentText('');
      await loadBugDetails();
    } catch (e) {
      setActionErr(getErrMsg(e, 'Could not post comment.'));
    } finally {
      setCommentBusy(false);
    }
  }

  async function handleDeleteComment(commentId) {
    setActionErr(null);
    try {
      await bugApi.deleteComment(commentId);
      await loadBugDetails();
    } catch (e) {
      setActionErr(getErrMsg(e, 'Could not delete comment.'));
    }
  }

  function openEditModal() {
    if (!bug) return;
    setEditTitle(bug.title);
    setEditDesc(bug.description);
    setEditSeverity(bug.severity);
    setEditPriority(bug.priority);
    setEditOpen(true);
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!bug) return;
    setActionErr(null);
    setEditBusy(true);
    try {
      await bugApi.update(bug.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
        severity: editSeverity,
        priority: editPriority,
      });
      setEditOpen(false);
      setActionMsg('Bug details saved.');
      await loadBugDetails();
    } catch (e) {
      setActionErr(getErrMsg(e, 'Failed to update bug.'));
    } finally {
      setEditBusy(false);
    }
  }

  return (
    <AppLayout
      primaryAction={
        canEdit ? (
          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Bug</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <Link
          to="/bugs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Bug Reports</span>
        </Link>

        {loading && !bug ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-sm text-slate-500 dark:text-slate-400">
            Loading bug details...
          </div>
        ) : err ? (
          <div role="alert" className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-5 text-sm text-red-700 dark:text-red-300">
            {err}
          </div>
        ) : bug ? (
          <>
            {actionErr && (
              <div role="alert" className="p-3.5 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg">
                {actionErr}
              </div>
            )}
            {actionMsg && (
              <div role="status" className="p-3.5 text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 rounded-lg">
                {actionMsg}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                        {bug.bugKey}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{bug.projectName}</span>
                    </div>
                    <StatusTag status={bug.status} />
                  </div>

                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{bug.title}</h2>
                  <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {bug.description}
                  </p>
                </section>

                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                    Comments ({comments.length})
                  </h3>

                  {comments.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                      No comments yet. Add notes or updates below.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 mb-5">
                      {comments.map((c) => {
                        const canDelete = c.userId === user?.id || user?.role === Role.ADMIN;
                        return (
                          <div key={c.id} className="py-3.5 first:pt-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs text-slate-600 dark:text-slate-400">
                                <span className="font-semibold text-slate-900 dark:text-slate-100">{c.userName}</span>{' '}
                                <span>({c.userRole})</span>
                                <span aria-hidden="true" className="mx-1.5">·</span>
                                <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                                  {formatDateTime(c.createdAt)}
                                </span>
                              </div>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(c.id)}
                                  className="p-1 text-slate-400 hover:text-red-700 dark:hover:text-red-400 rounded"
                                  aria-label={`Delete comment by ${c.userName}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                              {c.content}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form onSubmit={handlePostComment} className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <label htmlFor="new-comment" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Add a comment
                    </label>
                    <textarea
                      id="new-comment"
                      rows={3}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write a comment or update..."
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={commentBusy}
                        className="px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50"
                      >
                        {commentBusy ? 'Posting...' : 'Post Comment'}
                      </button>
                    </div>
                  </form>
                </section>

                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                    Audit History ({history.length})
                  </h3>
                  {history.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No changes logged yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {history.map((h) => (
                        <div key={h.id} className="py-3 first:pt-0 last:pb-0 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-slate-900 dark:text-slate-100">
                              <span className="font-medium">{h.changedByName}</span> updated{' '}
                              <span className="font-mono-tabular text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                                {h.fieldName}
                              </span>
                            </span>
                            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                              {formatDateTime(h.changedAt)}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
                            {h.oldValue ?? 'none'} → <span className="font-semibold text-slate-900 dark:text-slate-100">{h.newValue}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="space-y-6">
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Bug Details</h3>
                  <dl className="space-y-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Severity</dt>
                      <dd>
                        <SeverityText severity={bug.severity} />
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Priority</dt>
                      <dd>
                        <PriorityText priority={bug.priority} />
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Reporter</dt>
                      <dd className="text-slate-900 dark:text-slate-100 font-medium">{bug.reportedByName}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Assignee</dt>
                      <dd className="text-slate-900 dark:text-slate-100 font-medium">
                        {bug.assignedToName ?? 'Unassigned'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Created</dt>
                      <dd className="font-mono-tabular text-xs text-slate-700 dark:text-slate-300">
                        {formatDateTime(bug.createdAt)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Updated</dt>
                      <dd className="font-mono-tabular text-xs text-slate-700 dark:text-slate-300">
                        {formatDateTime(bug.updatedAt)}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Status Actions</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Current status: <span className="font-semibold text-slate-800 dark:text-slate-200">{bug.status}</span>
                  </p>
                  {bug.allowedNextStatuses.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No status actions available for your role right now.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {bug.allowedNextStatuses.map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={statusBusy}
                          onClick={() => handleStatusChange(nextStatus)}
                          className="px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 whitespace-nowrap"
                        >
                          Move to {nextStatus.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                {isManagerOrAdmin && bug.status !== BugStatus.CLOSED && (
                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Assign Developer</h3>
                    <form onSubmit={handleAssign} className="space-y-3">
                      <div>
                        <label htmlFor="assign-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Project Member
                        </label>
                        <select
                          id="assign-select"
                          value={assigneeId}
                          onChange={(e) => setAssigneeId(Number(e.target.value))}
                          className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
                        >
                          <option value={0}>Select assignee...</option>
                          {members.map((m) => (
                            <option key={m.userId} value={m.userId}>
                              {m.userName} ({m.userRole})
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={assignBusy || !assigneeId}
                        className="w-full px-3 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50"
                      >
                        {assignBusy ? 'Assigning...' : bug.assignedToId ? 'Reassign Bug' : 'Assign Bug'}
                      </button>
                    </form>
                  </section>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>

      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-bug-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg w-full max-w-lg shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 id="edit-bug-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Edit Bug {bug?.bugKey}
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                aria-label="Close edit dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div>
                <label htmlFor="edit-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  id="edit-title"
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
                />
              </div>
              <div>
                <label htmlFor="edit-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  id="edit-desc"
                  rows={4}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-severity" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Severity
                  </label>
                  <select
                    id="edit-severity"
                    value={editSeverity}
                    onChange={(e) => setEditSeverity(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                  >
                    {Object.values(BugSeverity).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    id="edit-priority"
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                  >
                    {Object.values(BugPriority).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50"
                >
                  {editBusy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
