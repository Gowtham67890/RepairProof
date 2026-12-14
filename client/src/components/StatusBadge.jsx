import { formatStatusLabel } from '../utils/formatters';

const JOB_STATUS_STYLES = {
  received: 'bg-slate-100 text-slate-700 border-slate-200',
  diagnosing: 'bg-sky-50 text-sky-700 border-sky-200',
  awaiting_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_repair: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  testing: 'bg-violet-50 text-violet-700 border-violet-200',
  completed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const QUOTATION_STATUS_STYLES = {
  draft: 'bg-slate-100 text-slate-600 border-slate-200',
  sent: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  superseded: 'bg-slate-100 text-slate-500 border-slate-200 line-through',
};

const PRIORITY_STYLES = {
  low: 'bg-slate-100 text-slate-600 border-slate-200',
  medium: 'bg-blue-50 text-blue-700 border-blue-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const StatusBadge = ({ status, type = 'job' }) => {
  const map =
    type === 'quotation'
      ? QUOTATION_STATUS_STYLES
      : type === 'priority'
      ? PRIORITY_STYLES
      : JOB_STATUS_STYLES;

  const classes = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label =
    type === 'quotation' && status === 'sent'
      ? 'Pending Approval'
      : formatStatusLabel(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${classes}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
};
