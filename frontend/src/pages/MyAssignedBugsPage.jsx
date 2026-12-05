import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bugApi, getErrMsg } from '../api/client';
import { AppLayout } from '../components/Layout';
import {
  formatShortDate,
  PriorityText,
  SeverityText,
  StatusTag,
} from '../components/StatusIndicators';
import { BugStatus } from '../types/domain';

const TABS = [
  { label: 'All Assigned', value: 'ALL' },
  { label: 'Assigned', value: BugStatus.ASSIGNED },
  { label: 'In Progress', value: BugStatus.IN_PROGRESS },
  { label: 'Reopened', value: BugStatus.REOPENED },
  { label: 'Fixed', value: BugStatus.FIXED },
  { label: 'Closed', value: BugStatus.CLOSED },
];

export function MyAssignedBugsPage() {
  const [bugs, setBugs] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [busyId, setBusyId] = useState(null);

  async function loadAssigned() {
    setLoading(true);
    setErr(null);
    try {
      const list = await bugApi.myAssigned(filter === 'ALL' ? undefined : filter);
      setBugs(list);
    } catch (e) {
      setErr(getErrMsg(e, 'Could not load your assigned bugs.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssigned();
  }, [filter]);

  async function handleQuickMove(bugId, targetStatus) {
    setBusyId(bugId);
    setErr(null);
    try {
      await bugApi.changeStatus(bugId, targetStatus);
      await loadAssigned();
    } catch (e) {
      setErr(getErrMsg(e, 'Could not update status.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab.value
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {err && (
          <div role="alert" className="p-4 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg">
            {err}
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading your assigned bugs...
            </div>
          ) : bugs.length === 0 ? (
            <div className="p-10 text-center">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">No assigned bugs found</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                When a manager assigns a bug to you, it will show up here.
              </p>
              <Link
                to="/bugs"
                className="inline-block mt-4 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white"
              >
                Browse Bug Reports
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {bugs.map((bug) => (
                <div
                  key={bug.id}
                  className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                        {bug.bugKey}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{bug.projectName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">Updated {formatShortDate(bug.updatedAt)}</span>
                    </div>
                    <Link
                      to={`/bugs/${bug.id}`}
                      className="block text-base font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                    >
                      {bug.title}
                    </Link>
                    <div className="flex items-center gap-3 pt-1">
                      <StatusTag status={bug.status} />
                      <SeverityText severity={bug.severity} />
                      <PriorityText priority={bug.priority} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {bug.allowedNextStatuses.map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        disabled={busyId === bug.id}
                        onClick={() => handleQuickMove(bug.id, nextStatus)}
                        className="px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 whitespace-nowrap"
                      >
                        Mark {nextStatus.replace('_', ' ')}
                      </button>
                    ))}
                    <Link
                      to={`/bugs/${bug.id}`}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Open Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
