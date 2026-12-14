import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Search,
  ArrowRight,
  CheckCircle2,
  Lock,
  Wrench,
  Calendar,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { QuotationCard } from '../components/QuotationCard';
import { RepairTimeline } from '../components/RepairTimeline';
import { PageLoader } from '../components/LoadingSkeleton';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../api/client';
import { formatDate } from '../utils/formatters';

const PROGRESS_STEPS = [
  { key: 'received', label: 'Received' },
  { key: 'diagnosing', label: 'Diagnosing' },
  { key: 'awaiting_approval', label: 'Awaiting Approval' },
  { key: 'approved', label: 'Approved' },
  { key: 'in_repair', label: 'In Repair' },
  { key: 'testing', label: 'Testing' },
  { key: 'completed', label: 'Completed' },
];

export const TrackingPage = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [inputCode, setInputCode] = useState(code || '');
  const [trackingData, setTrackingData] = useState(null);
  const [loading, setLoading] = useState(Boolean(code));
  const [error, setError] = useState('');

  const fetchTracking = useCallback(async (targetCode) => {
    const cleaned = String(targetCode || '').trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/tracking/${encodeURIComponent(cleaned)}`);
      setTrackingData(data);
    } catch (err) {
      setTrackingData(null);
      setError(getErrorMessage(err, 'Unable to find a repair job with that code.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (code) {
      setInputCode(code.toUpperCase());
      fetchTracking(code);
    } else {
      setTrackingData(null);
      setLoading(false);
    }
  }, [code, fetchTracking]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${cleaned}`);
  };

  const job = trackingData?.job;
  const quotations = trackingData?.quotations || [];
  const activities = trackingData?.activities || [];

  const activeStepIdx = job
    ? PROGRESS_STEPS.findIndex((s) => s.key === job.status)
    : -1;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-slate-900">RepairProof</span>
          </Link>

          <div className="flex items-center gap-3 text-sm">
            {isAuthenticated ? (
              <Link
                to={
                  user?.role === 'provider'
                    ? '/provider/dashboard'
                    : '/customer/dashboard'
                }
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Search Box */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-card p-6 sm:p-8 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-3">
            <Lock className="w-3.5 h-3.5" />
            Independent Customer Tracking Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Track your repair &amp; review quotations
          </h1>
          <p className="mt-2 text-sm text-slate-500 max-w-xl mx-auto">
            Enter the unique tracking code provided by your repair shop (format:{' '}
            <span className="font-mono text-slate-700">RP-XXXX-XXXX</span>).
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 max-w-lg mx-auto flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="RP-8X4K-9M2P"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 font-mono uppercase text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              Track Job
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {loading && <PageLoader label="Looking up tracking code..." />}

        {error && !loading && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-700 text-sm">
            {error}
          </div>
        )}

        {job && !loading && (
          <div className="space-y-6">
            {/* Status Header & Stepper */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-card p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xl font-extrabold text-blue-600">
                      {job.trackingCode}
                    </span>
                    <StatusBadge status={job.status} />
                    <StatusBadge status={job.priority} type="priority" />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Serviced by{' '}
                    <span className="font-semibold text-slate-900">
                      {job.providerSummary?.businessName || job.providerSummary?.name}
                    </span>
                  </p>
                </div>

                <div className="text-left sm:text-right text-xs text-slate-500 space-y-1">
                  <p className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Logged {formatDate(job.createdAt)}
                  </p>
                  {job.estimatedCompletionDate && (
                    <p className="block">
                      Target Completion: {formatDate(job.estimatedCompletionDate)}
                    </p>
                  )}
                </div>
              </div>

              {job.status === 'cancelled' ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                  This repair job has been marked as cancelled.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {PROGRESS_STEPS.map((step, idx) => {
                    const completed = activeStepIdx >= idx;
                    const current = activeStepIdx === idx;
                    return (
                      <div
                        key={step.key}
                        className={`p-3 rounded-xl border text-center transition-colors ${
                          current
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : completed
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        <div className="flex justify-center mb-1">
                          <CheckCircle2
                            className={`w-4 h-4 ${
                              current
                                ? 'text-white'
                                : completed
                                ? 'text-emerald-600'
                                : 'text-slate-300'
                            }`}
                          />
                        </div>
                        <p className="text-[11px] font-semibold leading-tight">
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-6 pt-2">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Equipment
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {job.equipment?.brand} {job.equipment?.model}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Category: {job.equipment?.type}
                    {job.equipment?.serialNumber && ` • S/N: ${job.equipment.serialNumber}`}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Customer: {job.customerSummary?.name} ({job.customerSummary?.maskedEmail})
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Reported Issue &amp; Diagnostics
                  </p>
                  <p className="text-sm text-slate-800">{job.reportedProblem}</p>
                  {job.diagnosticNotes && (
                    <p className="mt-2 text-xs text-slate-600 border-t border-slate-200 pt-2">
                      <span className="font-semibold">Technician Notes:</span>{' '}
                      {job.diagnosticNotes}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Quotations + Timeline */}
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-blue-600" />
                  Quotations &amp; Cost Estimates ({quotations.length})
                </h2>

                {quotations.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                    No quotations have been sent yet. Check back once diagnosis is
                    complete.
                  </div>
                ) : (
                  quotations.map((q) => (
                    <QuotationCard
                      key={q._id}
                      quotation={q}
                      actions={
                        q.status === 'sent' ? (
                          <Link
                            to={`/approve/${job.trackingCode}/${q._id}`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm transition-colors"
                          >
                            Review &amp; Approve Quotation
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        ) : null
                      }
                    />
                  ))
                )}
              </div>

              <div className="lg:col-span-5">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6">
                  <h2 className="text-base font-bold text-slate-900 mb-4">
                    Repair Audit History
                  </h2>
                  <RepairTimeline activities={activities} />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
