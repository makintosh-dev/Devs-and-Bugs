import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { dashboardApi, getErrMsg, projectApi } from '../api/client';
import { AppLayout } from '../components/Layout';
import { ReportBugModal } from '../components/ReportBugModal';
import {
  formatShortDate,
  PriorityText,
  SeverityText,
  StatusTag,
} from '../components/StatusIndicators';
import { useAuth } from '../context/AuthContext';
import { BugPriority, BugStatus, Role } from '../types/domain';

const STATUS_BARS = {
  [BugStatus.OPEN]: 'bg-sky-600 dark:bg-sky-500',
  [BugStatus.ASSIGNED]: 'bg-indigo-600 dark:bg-indigo-500',
  [BugStatus.IN_PROGRESS]: 'bg-amber-600 dark:bg-amber-500',
  [BugStatus.FIXED]: 'bg-emerald-600 dark:bg-emerald-500',
  [BugStatus.CLOSED]: 'bg-slate-500 dark:bg-slate-400',
  [BugStatus.REOPENED]: 'bg-rose-600 dark:bg-rose-500',
};

const PRIORITY_BARS = {
  [BugPriority.URGENT]: 'bg-red-600 dark:bg-red-500',
  [BugPriority.HIGH]: 'bg-amber-600 dark:bg-amber-500',
  [BugPriority.MEDIUM]: 'bg-slate-700 dark:bg-slate-400',
  [BugPriority.LOW]: 'bg-slate-400 dark:bg-slate-600',
};

export function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [showModal, setShowModal] = useState(false);

  async function loadDashboard() {
    setLoading(true);
    setErr(null);
    try {
      const [sumData, projList] = await Promise.all([
        dashboardApi.summary(),
        projectApi.list(),
      ]);
      setSummary(sumData);
      setProjects(projList);
    } catch (e) {
      setErr(getErrMsg(e, 'Could not load dashboard stats.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  let subtitle = 'Your projects and assigned bugs';
  if (user?.role === Role.ADMIN) subtitle = 'Overview across all projects';
  else if (user?.role === Role.MANAGER) subtitle = 'Overview for projects you manage';

  return (
    <AppLayout
      primaryAction={
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Report Bug</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        </div>

        {err && (
          <div
            role="alert"
            className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-4 flex items-center justify-between gap-4"
          >
            <span className="text-sm text-red-700 dark:text-red-300">{err}</span>
            <button
              type="button"
              onClick={loadDashboard}
              className="px-3 py-1.5 text-xs font-medium text-red-800 dark:text-red-200 bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800 rounded-md hover:bg-red-50 dark:hover:bg-slate-800"
            >
              Retry
            </button>
          </div>
        )}

        {loading && !summary ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg animate-pulse p-5"
              />
            ))}
          </div>
        ) : summary ? (
          <>
            <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Accessible Projects</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                    {summary.totalProjects}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {summary.activeProjects} active
                  </span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Bugs Tracked</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                    {summary.totalBugs}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {summary.unassignedBugsCount} unassigned
                  </span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Critical / High</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-red-700 dark:text-red-400 font-mono-tabular">
                    {summary.criticalAndHighBugs}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">active defects</span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Assigned to Me</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                    {summary.assignedToMeCount}
                  </span>
                  <Link
                    to="/my-bugs"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300 underline hover:text-slate-950 dark:hover:text-white"
                  >
                    View queue
                  </Link>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Status Breakdown
                </h2>
                <div className="space-y-3">
                  {summary.statusBreakdown.map((item) => {
                    const pct = summary.totalBugs > 0 ? Math.round((item.count / summary.totalBugs) * 100) : 0;
                    return (
                      <div key={item.status} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {item.status.replace('_', ' ')}
                          </span>
                          <span className="font-mono-tabular text-slate-600 dark:text-slate-400">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${STATUS_BARS[item.status]}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Priority Breakdown
                </h2>
                <div className="space-y-3">
                  {summary.priorityBreakdown.map((item) => {
                    const pct = summary.totalBugs > 0 ? Math.round((item.count / summary.totalBugs) * 100) : 0;
                    return (
                      <div key={item.priority} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300">{item.priority}</span>
                          <span className="font-mono-tabular text-slate-600 dark:text-slate-400">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${PRIORITY_BARS[item.priority]}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Project Summary</h2>
                <Link
                  to="/projects"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300 underline hover:text-slate-950 dark:hover:text-white"
                >
                  All projects
                </Link>
              </div>
              {summary.projectStats.length === 0 ? (
                <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No projects assigned yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <th className="py-2.5 px-4">Project</th>
                        <th className="py-2.5 px-4 text-right">Total</th>
                        <th className="py-2.5 px-4 text-right">Open / Reopened</th>
                        <th className="py-2.5 px-4 text-right">In Progress</th>
                        <th className="py-2.5 px-4 text-right">Fixed</th>
                        <th className="py-2.5 px-4 text-right">Closed</th>
                        <th className="py-2.5 px-4 text-right">Critical / High</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                      {summary.projectStats.map((ps) => (
                        <tr key={ps.projectId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                            {ps.projectName}
                            {!ps.active && (
                              <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">(Inactive)</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular">{ps.totalBugs}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular">{ps.openBugs}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular">{ps.inProgressBugs}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular">{ps.fixedBugs}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular">{ps.closedBugs}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular text-red-700 dark:text-red-400 font-medium">
                            {ps.criticalOrHighBugs}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">My Assigned Active Bugs</h2>
                  <Link
                    to="/my-bugs"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300 underline hover:text-slate-950 dark:hover:text-white"
                  >
                    Open queue
                  </Link>
                </div>
                {summary.assignedBugs.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
                    Nothing active is assigned to you right now.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {summary.assignedBugs.map((bug) => (
                      <Link
                        key={bug.id}
                        to={`/bugs/${bug.id}`}
                        className="block px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                            {bug.bugKey} · {bug.projectName}
                          </span>
                          <StatusTag status={bug.status} />
                        </div>
                        <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                          {bug.title}
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                          <span>
                            Severity: <SeverityText severity={bug.severity} />
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Priority: <PriorityText priority={bug.priority} />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Changes</h2>
                  <Link
                    to="/bugs"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300 underline hover:text-slate-950 dark:hover:text-white"
                  >
                    All bugs
                  </Link>
                </div>
                {summary.recentActivity.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No recent changes yet.</div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {summary.recentActivity.map((act) => (
                      <Link
                        key={act.id}
                        to={`/bugs/${act.bugId}`}
                        className="block px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-tabular">{act.bugKey}</span>
                          <span className="font-mono-tabular">{formatShortDate(act.changedAt)}</span>
                        </div>
                        <div className="mt-1 text-sm text-slate-900 dark:text-slate-100 line-clamp-1">{act.bugTitle}</div>
                        <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {act.changedByName} changed <span className="font-medium">{act.fieldName}</span>:{' '}
                          <span className="font-mono-tabular">{act.oldValue ?? 'none'}</span> →{' '}
                          <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">{act.newValue}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        ) : null}
      </div>

      <ReportBugModal
        open={showModal}
        projects={projects}
        onClose={() => setShowModal(false)}
        onCreated={loadDashboard}
      />
    </AppLayout>
  );
}
