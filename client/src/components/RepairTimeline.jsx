import {
  ClipboardPlus,
  FileText,
  Send,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Edit3,
  Clock,
} from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const ACTION_CONFIG = {
  job_created: {
    icon: ClipboardPlus,
    bg: 'bg-blue-50 text-blue-600 border-blue-200',
    label: 'Job Created',
  },
  job_updated: {
    icon: Edit3,
    bg: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Job Updated',
  },
  status_updated: {
    icon: RefreshCw,
    bg: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    label: 'Status Updated',
  },
  quotation_created: {
    icon: FileText,
    bg: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Draft Quotation',
  },
  quotation_updated: {
    icon: Edit3,
    bg: 'bg-amber-50 text-amber-600 border-amber-200',
    label: 'Quotation Updated',
  },
  quotation_sent: {
    icon: Send,
    bg: 'bg-amber-50 text-amber-600 border-amber-200',
    label: 'Quotation Sent',
  },
  quotation_approved: {
    icon: CheckCircle2,
    bg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    label: 'Quotation Approved',
  },
  quotation_rejected: {
    icon: XCircle,
    bg: 'bg-rose-50 text-rose-600 border-rose-200',
    label: 'Quotation Rejected',
  },
};

export const RepairTimeline = ({ activities = [] }) => {
  if (!activities.length) {
    return (
      <div className="text-sm text-slate-500 py-6 text-center">
        No activity history recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-5 before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
      {activities.map((item) => {
        const cfg = ACTION_CONFIG[item.action] || {
          icon: Clock,
          bg: 'bg-slate-100 text-slate-600 border-slate-200',
          label: 'Activity',
        };
        const Icon = cfg.icon;

        return (
          <li key={item._id} className="relative flex items-start gap-4 pl-1">
            <div
              className={`relative z-10 w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${cfg.bg}`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {cfg.label}
                </span>
                <span className="text-xs text-slate-400 tabular-nums">
                  {formatDateTime(item.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                {item.description}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                By <span className="font-medium text-slate-700">{item.actorName}</span>{' '}
                <span className="capitalize text-slate-400">({item.actorRole})</span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
};
