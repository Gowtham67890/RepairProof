import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Check,
  FilePlus2,
  Send,
  ExternalLink,
  RefreshCw,
  Save,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { StatusBadge } from '../components/StatusBadge';
import { QuotationCard } from '../components/QuotationCard';
import { RepairTimeline } from '../components/RepairTimeline';
import { PageLoader } from '../components/LoadingSkeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { JOB_STATUS_OPTIONS, formatDate } from '../utils/formatters';

export const JobDetailsPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [copied, setCopied] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [diagnosticNotes, setDiagnosticNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [sendingQuoteId, setSendingQuoteId] = useState(null);

  const isProvider = user?.role === 'provider';

  const loadJobDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/jobs/${id}`);
      setJob(data.job);
      setQuotations(data.quotations || []);
      setActivities(data.activities || []);
      setNewStatus(data.job.status);
      setDiagnosticNotes(data.job.diagnosticNotes || '');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load repair job details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadJobDetails();
  }, [loadJobDetails]);

  const handleCopyCode = async () => {
    if (!job?.trackingCode) return;
    try {
      await navigator.clipboard.writeText(job.trackingCode);
      setCopied(true);
      toast.success('Tracking code copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`Tracking code: ${job.trackingCode}`);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdatingStatus(true);
    try {
      await api.patch(`/jobs/${id}/status`, {
        status: newStatus,
        note: statusNote,
      });
      toast.success('Repair job status updated.');
      setStatusNote('');
      await loadJobDetails();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await api.patch(`/jobs/${id}`, { diagnosticNotes });
      toast.success('Diagnostic notes saved.');
      await loadJobDetails();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save diagnostic notes.'));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSendQuotation = async (quoteId) => {
    setSendingQuoteId(quoteId);
    try {
      await api.post(`/quotations/${quoteId}/send`);
      toast.success('Quotation sent to customer for approval.');
      await loadJobDetails();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send quotation.'));
    } finally {
      setSendingQuoteId(null);
    }
  };

  const backPath = isProvider ? '/provider/dashboard' : '/customer/dashboard';

  return (
    <AppLayout
      title={job ? `Repair Job ${job.trackingCode}` : 'Repair Job Details'}
      subtitle={
        job
          ? `${job.equipment?.brand} ${job.equipment?.model} • ${job.customerInfo?.name}`
          : 'Loading job details'
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backPath}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {job && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/track/${job.trackingCode}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Tracking View
            </Link>
            {isProvider && (
              <Link
                to={`/provider/quotations?jobId=${job._id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Create Quotation
              </Link>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tracking Code & Status Banner */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                Unique Tracking Code
              </p>
              <div className="mt-1 flex items-center gap-3">
                <span className="font-mono text-2xl font-bold text-blue-400">
                  {job.trackingCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={job.priority} type="priority" />
              <StatusBadge status={job.status} />
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Left column: Job Info + Quotations */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-5">
                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Customer Details
                    </h3>
                    <p className="text-sm font-bold text-slate-900">
                      {job.customerInfo?.name}
                    </p>
                    <p className="text-sm text-slate-600">{job.customerInfo?.email}</p>
                    <p className="text-sm text-slate-600">{job.customerInfo?.phone}</p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Equipment Details
                    </h3>
                    <p className="text-sm font-bold text-slate-900">
                      {job.equipment?.brand} {job.equipment?.model}
                    </p>
                    <p className="text-sm text-slate-600">Type: {job.equipment?.type}</p>
                    {job.equipment?.serialNumber && (
                      <p className="text-xs font-mono text-slate-500 mt-0.5">
                        S/N: {job.equipment.serialNumber}
                      </p>
                    )}
                    {job.equipment?.accessoriesIncluded && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Accessories: {job.equipment.accessoriesIncluded}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Reported Problem
                  </h3>
                  <p className="text-sm text-slate-800 whitespace-pre-line">
                    {job.reportedProblem}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Diagnostic Notes
                    </h3>
                    <span className="text-xs text-slate-400">
                      Est. Completion: {formatDate(job.estimatedCompletionDate)}
                    </span>
                  </div>
                  {isProvider ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={diagnosticNotes}
                        onChange={(e) => setDiagnosticNotes(e.target.value)}
                        placeholder="Add technician findings or diagnostic summary..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={handleSaveNotes}
                        disabled={savingNotes}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingNotes ? 'Saving...' : 'Save Diagnostic Notes'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-700">
                      {job.diagnosticNotes || 'No diagnostic notes recorded yet.'}
                    </p>
                  )}
                </div>
              </div>

              {/* Provider Status Update Panel */}
              {isProvider && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="bg-white rounded-2xl border border-slate-200 shadow-card p-6"
                >
                  <h3 className="text-base font-bold text-slate-900 mb-4">
                    Update Repair Status
                  </h3>
                  <div className="grid sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-4">
                      <select
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-blue-600"
                      >
                        {JOB_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        placeholder="Optional status update note..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="submit"
                        disabled={updatingStatus}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60"
                      >
                        <RefreshCw className="w-4 h-4" />
                        {updatingStatus ? 'Updating...' : 'Update'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Quotations */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">
                    Repair Quotations ({quotations.length})
                  </h2>
                  {isProvider && (
                    <Link
                      to={`/provider/quotations?jobId=${job._id}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      + New Quotation
                    </Link>
                  )}
                </div>

                {quotations.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                    No quotations created for this repair job yet.
                  </div>
                ) : (
                  quotations.map((q) => (
                    <QuotationCard
                      key={q._id}
                      quotation={q}
                      actions={
                        <>
                          {isProvider && q.status === 'draft' && (
                            <button
                              type="button"
                              onClick={() => handleSendQuotation(q._id)}
                              disabled={sendingQuoteId === q._id}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60"
                            >
                              <Send className="w-3.5 h-3.5" />
                              {sendingQuoteId === q._id
                                ? 'Sending...'
                                : 'Send to Customer'}
                            </button>
                          )}
                          {isProvider && ['draft', 'sent'].includes(q.status) && (
                            <Link
                              to={`/provider/quotations?editId=${q._id}`}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                            >
                              Edit Quotation
                            </Link>
                          )}
                          {!isProvider && q.status === 'sent' && (
                            <Link
                              to={`/approve/${job.trackingCode}/${q._id}`}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                            >
                              Approve or Reject Quotation
                            </Link>
                          )}
                        </>
                      }
                    />
                  ))
                )}
              </div>
            </div>

            {/* Right column: Full Repair History */}
            <div className="lg:col-span-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  Complete Repair History
                </h2>
                <RepairTimeline activities={activities} />
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
