import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { bugApi, getErrMsg, projectApi } from '../api/client';
import { AppLayout } from '../components/Layout';
import { ReportBugModal } from '../components/ReportBugModal';
import {
  formatShortDate,
  PriorityText,
  SeverityText,
  StatusTag,
} from '../components/StatusIndicators';
import { BugPriority, BugSeverity, BugStatus } from '../types/domain';

export function BugReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialProj = searchParams.get('projectId')
    ? Number(searchParams.get('projectId'))
    : undefined;

  const [projects, setProjects] = useState([]);
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState(initialProj);
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);
  const pageSize = 8;

  useEffect(() => {
    projectApi.list().then(setProjects).catch(() => {});
  }, []);

  async function loadBugs() {
    setLoading(true);
    setErr(null);
    try {
      const data = await bugApi.list({
        projectId,
        status: status || undefined,
        severity: severity || undefined,
        priority: priority || undefined,
        search: search.trim() || undefined,
        sortBy,
        sortDir,
        page,
        size: pageSize,
      });
      setPageData(data);
    } catch (e) {
      setErr(getErrMsg(e, 'Could not load bug reports.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBugs();
  }, [projectId, status, severity, priority, sortBy, sortDir, page, search]);

  function onProjectChange(val) {
    const nextId = val ? Number(val) : undefined;
    setProjectId(nextId);
    setPage(0);
    setSearchParams(nextId ? { projectId: String(nextId) } : {});
  }

  function resetAllFilters() {
    setSearch('');
    setProjectId(undefined);
    setStatus('');
    setSeverity('');
    setPriority('');
    setSortBy('updatedAt');
    setSortDir('desc');
    setPage(0);
    setSearchParams({});
  }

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
      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 relative">
              <label htmlFor="bug-search" className="sr-only">
                Search bugs by ID or title
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="bug-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search by ID (e.g. BUG-001) or title..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              />
            </div>

            <div>
              <label htmlFor="filter-project" className="sr-only">
                Filter by project
              </label>
              <select
                id="filter-project"
                value={projectId ?? ''}
                onChange={(e) => onProjectChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="filter-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(0);
                }}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              >
                <option value="">All Statuses</option>
                {Object.values(BugStatus).map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-severity" className="sr-only">
                Filter by severity
              </label>
              <select
                id="filter-severity"
                value={severity}
                onChange={(e) => {
                  setSeverity(e.target.value);
                  setPage(0);
                }}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              >
                <option value="">All Severities</option>
                {Object.values(BugSeverity).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-priority" className="sr-only">
                Filter by priority
              </label>
              <select
                id="filter-priority"
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  setPage(0);
                }}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
              >
                <option value="">All Priorities</option>
                {Object.values(BugPriority).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <label htmlFor="sort-by" className="font-medium">
                Sort by
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-2.5 py-1 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded text-xs"
              >
                <option value="updatedAt">Last Updated</option>
                <option value="createdAt">Created Date</option>
                <option value="priority">Priority</option>
                <option value="severity">Severity</option>
                <option value="id">Bug ID</option>
              </select>
              <button
                type="button"
                onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
                className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {sortDir === 'desc' ? 'Descending' : 'Ascending'}
              </button>
            </div>

            <div className="flex items-center gap-4">
              {pageData && (
                <span className="font-mono-tabular">
                  {pageData.totalElements} matching bugs
                </span>
              )}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-slate-700 dark:text-slate-300 underline hover:text-slate-950 dark:hover:text-white"
              >
                Reset filters
              </button>
            </div>
          </div>
        </div>

        {err && (
          <div role="alert" className="p-4 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg">
            {err}
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          {loading && !pageData ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Loading bug reports...</div>
          ) : pageData && pageData.content.length === 0 ? (
            <div className="p-10 text-center">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">No matching bug reports</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Try clearing filters or report a new bug.
              </p>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="mt-4 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-md hover:bg-slate-800 dark:hover:bg-white"
              >
                Report Bug
              </button>
            </div>
          ) : pageData ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">Title &amp; Project</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Severity</th>
                      <th className="py-2.5 px-4">Priority</th>
                      <th className="py-2.5 px-4">Assignee</th>
                      <th className="py-2.5 px-4 text-right">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                    {pageData.content.map((bug) => (
                      <tr key={bug.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          <Link to={`/bugs/${bug.id}`} className="hover:underline">
                            {bug.bugKey}
                          </Link>
                        </td>
                        <td className="py-3 px-4 max-w-md">
                          <Link
                            to={`/bugs/${bug.id}`}
                            className="font-medium text-slate-900 dark:text-slate-100 hover:underline line-clamp-1"
                          >
                            {bug.title}
                          </Link>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {bug.projectName} · Reported by {bug.reportedByName}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusTag status={bug.status} />
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <SeverityText severity={bug.severity} />
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <PriorityText priority={bug.priority} />
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {bug.assignedToName ?? (
                            <span className="text-slate-400 dark:text-slate-500 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatShortDate(bug.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span className="font-mono-tabular">
                  Page {pageData.page + 1} of {pageData.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pageData.page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={pageData.page + 1 >= pageData.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      <ReportBugModal
        open={showModal}
        projects={projects}
        defaultProjectId={projectId}
        onClose={() => setShowModal(false)}
        onCreated={() => {
          setPage(0);
          loadBugs();
        }}
      />
    </AppLayout>
  );
}
