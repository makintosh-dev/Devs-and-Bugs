import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { bugApi, getErrMsg } from '../api/client';
import { BugPriority, BugSeverity } from '../types/domain';

export function ReportBugModal({ open, projects, defaultProjectId, onClose, onCreated }) {
  const activeProjects = projects.filter((p) => p.active);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [projectId, setProjectId] = useState(defaultProjectId ?? activeProjects[0]?.id ?? 0);
  const [severity, setSeverity] = useState(BugSeverity.MEDIUM);
  const [priority, setPriority] = useState(BugPriority.MEDIUM);
  const [tip, setTip] = useState(null);
  const [saving, setSaving] = useState(false);
  const [checkingPriority, setCheckingPriority] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (open) {
      setTitle('');
      setDesc('');
      setSeverity(BugSeverity.MEDIUM);
      setPriority(BugPriority.MEDIUM);
      setTip(null);
      setErr(null);
      setProjectId(defaultProjectId ?? activeProjects[0]?.id ?? 0);
    }
  }, [open, defaultProjectId, projects]);

  if (!open) return null;

  async function handleSuggestPriority() {
    setCheckingPriority(true);
    setErr(null);
    try {
      const rec = await bugApi.recommendPriority({
        severity,
        title,
        description: desc,
        strategy: 'KEYWORD_URGENCY',
      });
      setPriority(rec.recommendedPriority);
      setTip(`${rec.strategyUsed}: ${rec.rationale}`);
    } catch (e) {
      setErr(getErrMsg(e, 'Could not suggest a priority right now.'));
    } finally {
      setCheckingPriority(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErr(null);

    if (!title.trim()) {
      setErr('Please enter a bug title.');
      return;
    }
    if (!desc.trim()) {
      setErr('Please add a description.');
      return;
    }
    if (!projectId) {
      setErr('Pick an active project first.');
      return;
    }

    setSaving(true);
    try {
      const created = await bugApi.create({
        title: title.trim(),
        description: desc.trim(),
        projectId,
        severity,
        priority,
      });
      onCreated(created);
      onClose();
    } catch (e) {
      setErr(getErrMsg(e, 'Failed to submit bug report.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-bug-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg w-full max-w-lg shadow-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 id="report-bug-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Report New Bug
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md"
            aria-label="Close Report Bug dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {err && (
            <div
              role="alert"
              className="px-3 py-2.5 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md"
            >
              {err}
            </div>
          )}

          <div>
            <label htmlFor="bug-project" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Project
            </label>
            <select
              id="bug-project"
              value={projectId}
              onChange={(e) => setProjectId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
            >
              {activeProjects.length === 0 && <option value={0}>No active projects available</option>}
              {activeProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bug-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Title
            </label>
            <input
              id="bug-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short summary of the bug"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="bug-description"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Description &amp; Reproduction Steps
            </label>
            <textarea
              id="bug-description"
              rows={4}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="What happened vs what you expected, plus steps to reproduce"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="bug-severity"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Severity
              </label>
              <select
                id="bug-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              >
                {Object.values(BugSeverity).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="bug-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Priority
                </label>
                <button
                  type="button"
                  onClick={handleSuggestPriority}
                  disabled={checkingPriority}
                  className="text-xs font-medium text-slate-700 dark:text-slate-300 underline hover:text-slate-950 dark:hover:text-white"
                >
                  {checkingPriority ? 'Checking...' : 'Suggest Priority'}
                </button>
              </div>
              <select
                id="bug-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              >
                {Object.values(BugPriority).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {tip && (
            <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2">
              {tip}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || activeProjects.length === 0}
              className="px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50"
            >
              {saving ? 'Submitting...' : 'Submit Bug Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
