import { BugPriority, BugSeverity, BugStatus, Role } from '../types/domain';

const STATUS_STYLES = {
  [BugStatus.OPEN]: {
    label: 'Open',
    cls: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  },
  [BugStatus.ASSIGNED]: {
    label: 'Assigned',
    cls: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  },
  [BugStatus.IN_PROGRESS]: {
    label: 'In Progress',
    cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  [BugStatus.FIXED]: {
    label: 'Fixed',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  [BugStatus.CLOSED]: {
    label: 'Closed',
    cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  [BugStatus.REOPENED]: {
    label: 'Reopened',
    cls: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  },
};

const SEVERITY_STYLES = {
  [BugSeverity.CRITICAL]: { label: 'Critical', cls: 'text-red-700 dark:text-red-400 font-semibold' },
  [BugSeverity.HIGH]: { label: 'High', cls: 'text-amber-700 dark:text-amber-400 font-semibold' },
  [BugSeverity.MEDIUM]: { label: 'Medium', cls: 'text-slate-700 dark:text-slate-300 font-medium' },
  [BugSeverity.LOW]: { label: 'Low', cls: 'text-slate-500 dark:text-slate-400 font-normal' },
};

const PRIORITY_STYLES = {
  [BugPriority.URGENT]: { label: 'Urgent', cls: 'text-red-700 dark:text-red-400 font-semibold' },
  [BugPriority.HIGH]: { label: 'High', cls: 'text-amber-700 dark:text-amber-400 font-medium' },
  [BugPriority.MEDIUM]: { label: 'Medium', cls: 'text-slate-700 dark:text-slate-300 font-medium' },
  [BugPriority.LOW]: { label: 'Low', cls: 'text-slate-500 dark:text-slate-400 font-normal' },
};

export function StatusTag({ status }) {
  const info = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${info.cls}`}
    >
      {info.label}
    </span>
  );
}

export function SeverityText({ severity }) {
  const info = SEVERITY_STYLES[severity];
  return <span className={`text-xs whitespace-nowrap ${info.cls}`}>{info.label}</span>;
}

export function PriorityText({ priority }) {
  const info = PRIORITY_STYLES[priority];
  return <span className={`text-xs whitespace-nowrap ${info.cls}`}>{info.label}</span>;
}

export function RoleLabel({ role }) {
  let label = 'Member';
  if (role === Role.ADMIN) label = 'Admin';
  else if (role === Role.MANAGER) label = 'Project Manager';
  return <span className="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">{label}</span>;
}

export function formatShortDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
