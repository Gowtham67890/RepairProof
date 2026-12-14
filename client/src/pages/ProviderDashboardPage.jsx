import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Wrench,
  Clock,
  CheckCircle2,
  FileWarning,
  FileCheck2,
  PlusCircle,
  Search,
  ExternalLink,
  DollarSign,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { RepairTimeline } from '../components/RepairTimeline';
import api, { getErrorMessage } from '../api/client';
import { formatCurrency, formatDate } from '../utils/formatters';

export const ProviderDashboardPage = () => {
  const [data, setData] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, jobsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/jobs', {
          params: { status: statusFilter, priority: priorityFilter, search },
        }),
      ]);
      setData(statsRes.data);
      setJobs(jobsRes.data.jobs || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load provider dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, search]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = data?.stats || {};

  return (
    <AppLayout
      title="Service Provider Dashboard"
      subtitle="Manage repair intake, itemized quotations, and customer approvals."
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
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Approved Quotation Volume:{' '}
                <span className="font-mono text-emerald-700">
                  {formatCurrency(stats.approvedValue ?? 0)}
                </span>
              </p>
              <p className="text-xs text-slate-500">
                {stats.draftQuotations || 0} draft quotations • {stats.pendingQuotations || 0}{' '}
                awaiting customer approval
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/provider/quotations"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                Manage Quotations
              </Link>
              <Link
                to="/provider/jobs/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                New Repair Job
              </Link>
            </div>
          </div>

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
              subtitle={formatCurrency(stats.approvedValue ?? 0)}
              icon={DollarSign}
              tone="emerald"
            />
          </div>

          {/* Interactive Jobs Table + Recent Activity */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900">Repair Queue</h2>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search code, customer, device..."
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
                      <option value="testing">Testing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="all">All Priorities</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                {jobs.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={FileCheck2}
                      title="No repair jobs match your filter"
                      description="Create a new repair job to generate a unique customer tracking code and start managing quotations."
                      action={
                        <Link
                          to="/provider/jobs/new"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                        >
                          <PlusCircle className="w-4 h-4" />
                          Create First Repair Job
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
                          <th className="text-left px-4 py-3 font-semibold">Customer</th>
                          <th className="text-left px-4 py-3 font-semibold">Equipment</th>
                          <th className="text-left px-4 py-3 font-semibold">Priority</th>
                          <th className="text-left px-4 py-3 font-semibold">Status</th>
                          <th className="text-left px-4 py-3 font-semibold">Created</th>
                          <th className="text-right px-5 py-3 font-semibold">Manage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {jobs.map((job) => (
                          <tr key={job._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-600">
                              {job.trackingCode}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-slate-900">
                                {job.customerInfo?.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {job.customerInfo?.email}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-slate-800">
                                {job.equipment?.brand} {job.equipment?.model}
                              </p>
                              <p className="text-xs text-slate-500">{job.equipment?.type}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={job.priority} type="priority" />
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={job.status} />
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                              {formatDate(job.createdAt)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <Link
                                to={`/jobs/${job._id}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                              >
                                Open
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
