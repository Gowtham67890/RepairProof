import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { QuotationCard } from '../components/QuotationCard';
import { PageLoader } from '../components/LoadingSkeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatDateTime } from '../utils/formatters';

export const CustomerApprovalPage = () => {
  const { code, quotationId } = useParams();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [quotation, setQuotation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [customerEmail, setCustomerEmail] = useState('');
  const [customerComment, setCustomerComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadQuotation = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/tracking/${encodeURIComponent(code)}`);
      setJob(data.job);
      const quotes = data.quotations || [];
      let target = null;
      if (quotationId) {
        target = quotes.find((q) => q._id === quotationId);
      } else {
        target =
          quotes.find((q) => q.status === 'sent') ||
          quotes.find((q) => ['approved', 'rejected'].includes(q.status)) ||
          quotes[0];
      }
      if (!target) {
        setError('No quotation found for this tracking code.');
      } else {
        setQuotation(target);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load quotation details.'));
    } finally {
      setLoading(false);
    }
  }, [code, quotationId]);

  useEffect(() => {
    loadQuotation();
  }, [loadQuotation]);

  const isProviderLoggedIn = isAuthenticated && user?.role === 'provider';
  const isCustomerLoggedIn = isAuthenticated && user?.role === 'customer';

  const handleDecision = async (decision) => {
    if (!quotation) return;
    if (!isCustomerLoggedIn && !customerEmail.trim()) {
      toast.error(
        'Please enter the customer email address registered on this repair job to verify authorization.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        quotationId: quotation._id,
        decision,
        customerComment,
        ...(!isCustomerLoggedIn ? { customerEmail: customerEmail.trim() } : {}),
      };

      const { data } = await api.post(
        `/tracking/${encodeURIComponent(code)}/decision`,
        payload
      );
      setQuotation(data.quotation);
      toast.success(
        decision === 'approved'
          ? 'Quotation approved! The service provider has been notified.'
          : 'Quotation rejected. The service provider has been notified.'
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to submit decision.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-slate-900">RepairProof</span>
          </Link>

          <Link
            to={`/track/${code}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Tracking Overview
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        {loading ? (
          <PageLoader label="Loading secure quotation..." />
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-700 text-sm">
            {error}
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Authorized Quotation Review
                </p>
                <h1 className="mt-1 text-xl font-extrabold text-slate-900">
                  {job.equipment?.brand} {job.equipment?.model}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tracking Code:{' '}
                  <span className="font-mono font-bold text-blue-600">
                    {job.trackingCode}
                  </span>{' '}
                  • Provider:{' '}
                  <span className="font-medium text-slate-700">
                    {job.providerSummary?.businessName || job.providerSummary?.name}
                  </span>
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5 text-blue-600" />
                Tamper-Protected Decision
              </div>
            </div>

            <QuotationCard quotation={quotation} />

            {/* Decision Box */}
            {quotation.status === 'sent' ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Customer Authorization
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Once submitted, your decision is permanently locked with an audit
                    timestamp.
                  </p>
                </div>

                {isProviderLoggedIn ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Provider account active</p>
                      <p className="text-xs mt-0.5">
                        Service providers cannot approve or reject their own quotations.
                        Share this approval URL with your customer (
                        <span className="font-mono">{job.customerSummary?.maskedEmail}</span>
                        ).
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {isCustomerLoggedIn ? (
                      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
                        Signed in as <span className="font-bold">{user.email}</span> — your
                        account authorization will be verified against this repair job.
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          Confirm Customer Email Address * (registered on job:{' '}
                          <span className="font-mono text-slate-500">
                            {job.customerSummary?.maskedEmail}
                          </span>
                          )
                        </label>
                        <input
                          type="email"
                          required
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          placeholder="Enter your email address to authorize"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Customer Comment or Instructions (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={customerComment}
                        onChange={(e) => setCustomerComment(e.target.value)}
                        placeholder="e.g. Approved to proceed with OEM parts..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDecision('approved')}
                        className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 shadow-sm transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {submitting ? 'Processing...' : 'Approve Quotation'}
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDecision('rejected')}
                        className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl border border-rose-300 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 disabled:opacity-60 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject Quotation
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div
                className={`rounded-2xl border p-6 ${
                  quotation.status === 'approved'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-slate-100 border-slate-300 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 font-bold text-base">
                  {quotation.status === 'approved' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600" />
                  )}
                  Quotation Locked ({quotation.status.toUpperCase()})
                </div>
                <p className="mt-1.5 text-sm">
                  {quotation.customerDecision?.decidedAt
                    ? `Decision recorded on ${formatDateTime(
                        quotation.customerDecision.decidedAt
                      )}. Duplicate modifications are blocked.`
                    : `This quotation is currently "${quotation.status}" and cannot be modified.`}
                </p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
