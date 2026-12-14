import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Wrench,
  Clock,
  CheckCircle2,
  FileWarning,
  FileCheck2,
  Search,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { RepairTimeline } from '../components/RepairTimeline';
import api, { getErrorMessage } from '../api/client';
import { formatCurrency, formatDate } from '../utils/formatters';

export const CustomerDashboardPage = () => {
  const [data, setData] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, jobsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/jobs', { params: { status: statusFilter, search } }),
      ]);
      setData(statsRes.data);
      setJobs(jobsRes.data.jobs || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load your repair dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = data?.stats || {};
  const pendingQuotes = data?.pendingActionQuotations || [];

  return (
    <AppLayout
      title="Customer Repair Dashboard"
      subtitle="Monitor active repairs, review itemized estimates, and authorize quotations."
    >
      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading && !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              title="Total Repair Jobs"
              value={stats.totalJobs ?? 0}
              icon={Wrench}
              tone="blue"
            />
            <StatCard
              title="Pending Jobs"
              value={stats.pendingJobs ?? 0}
              icon={Clock}
              tone="indigo"
            />
            <StatCard
              title="Completed Jobs"
              value={stats.completedJobs ?? 0}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              title="Pending Quotations"
              value={stats.pendingQuotations ?? 0}
              icon={FileWarning}
              tone="amber"
            />
            <StatCard
              title="Approved Quotations"
              value={stats.approvedQuotations ?? 0}
              icon={FileCheck2}
              tone="emerald"
            />
          </div>

          {/* Action Required: Pending Quotations */}
          {pendingQuotes.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div>
                  <h2 className="text-sm font-bold text-amber-950">
                    Quotations Awaiting Your Approval
                  </h2>
                  <p className="text-xs text-amber-800">
                    Review itemized repair estimates and approve or reject to proceed.
                  </p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {pendingQuotes.map((q) => (
                  <div
                    key={q._id}
                    className="bg-white rounded-xl border border-amber-200 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {q.quoteNumber}
                        </span>
                        <span className="font-mono text-xs text-blue-600">
                          {q.repairJob?.trackingCode}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800 truncate mt-1">
                        {q.repairJob?.equipment?.brand} {q.repairJob?.equipment?.model}
                      </p>
                      <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                        {formatCurrency(q.totalAmount, q.currency)}
                      </p>
                    </div>
                    <Link
                      to={`/approve/${q.repairJob?.trackingCode}/${q._id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 shrink-0 transition-colors"
                    >
                      Review
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Jobs Table + Recent Activity */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900">My Repair Jobs</h2>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search tracking code or device..."
                        className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="all">All Statuses</option>
                      <option value="received">Received</option>
                      <option value="diagnosing">Diagnosing</option>
                      <option value="awaiting_approval">Awaiting Approval</option>
                      <option value="approved">Approved</option>
                      <option value="in_repair">In Repair</option>
                      <option value="testing">Quality Testing</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>

                {jobs.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={Wrench}
                      title="No repair jobs linked yet"
                      description="When a service provider logs a repair under your email address, it will appear here automatically. You can also track any job directly with its tracking code."
                      action={
                        <Link
                          to="/track"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                        >
                          Enter Tracking Code
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="text-left px-5 py-3 font-semibold">Tracking Code</th>
                          <th className="text-left px-4 py-3 font-semibold">Equipment</th>
                          <th className="text-left px-4 py-3 font-semibold">Provider</th>
                          <th className="text-left px-4 py-3 font-semibold">Status</th>
                          <th className="text-left px-4 py-3 font-semibold">Updated</th>
                          <th className="text-right px-5 py-3 font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {jobs.map((job) => (
                          <tr key={job._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-600">
                              {job.trackingCode}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-slate-900">
                                {job.equipment?.brand} {job.equipment?.model}
                              </p>
                              <p className="text-xs text-slate-500">{job.equipment?.type}</p>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              {job.provider?.businessName || job.provider?.name || 'Provider'}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={job.status} />
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                              {formatDate(job.updatedAt)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <Link
                                to={`/jobs/${job._id}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                              >
                                Details
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  Recent Activities
                </h2>
                <RepairTimeline activities={data?.recentActivities || []} />
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
