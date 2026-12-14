import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Send,
  Save,
  FileText,
  Edit3,
  ExternalLink,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/LoadingSkeleton';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const emptyServiceItem = () => ({ description: '', cost: '' });
const emptySparePart = () => ({
  name: '',
  partNumber: '',
  quantity: 1,
  unitCost: '',
});

export const QuotationManagementPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const initialJobId = searchParams.get('jobId') || '';
  const initialEditId = searchParams.get('editId') || '';

  const [quotations, setQuotations] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [showBuilder, setShowBuilder] = useState(
    Boolean(initialJobId || initialEditId)
  );
  const [editingId, setEditingId] = useState(initialEditId || null);

  const [repairJobId, setRepairJobId] = useState(initialJobId);
  const [repairDescription, setRepairDescription] = useState('');
  const [serviceItems, setServiceItems] = useState([emptyServiceItem()]);
  const [spareParts, setSpareParts] = useState([]);
  const [taxRate, setTaxRate] = useState(0);
  const [validUntil, setValidUntil] = useState('');
  const [providerNotes, setProviderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [quotesRes, jobsRes] = await Promise.all([
        api.get('/quotations', { params: { status: statusFilter } }),
        api.get('/jobs', { params: { limit: 100 } }),
      ]);
      setQuotations(quotesRes.data.quotations || []);
      setJobs(jobsRes.data.jobs || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load quotations.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const populateForEdit = useCallback(
    async (quoteId) => {
      try {
        const { data } = await api.get(`/quotations/${quoteId}`);
        const q = data.quotation;
        setEditingId(q._id);
        setRepairJobId(q.repairJob?._id || q.repairJob);
        setRepairDescription(q.repairDescription || '');
        setServiceItems(
          q.serviceItems?.length
            ? q.serviceItems.map((s) => ({ description: s.description, cost: s.cost }))
            : []
        );
        setSpareParts(
          q.spareParts?.length
            ? q.spareParts.map((p) => ({
                name: p.name,
                partNumber: p.partNumber || '',
                quantity: p.quantity,
                unitCost: p.unitCost,
              }))
            : []
        );
        setTaxRate(q.taxRate || 0);
        setValidUntil(
          q.validUntil ? new Date(q.validUntil).toISOString().slice(0, 10) : ''
        );
        setProviderNotes(q.providerNotes || '');
        setShowBuilder(true);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not load quotation for editing.'));
      }
    },
    [toast]
  );

  useEffect(() => {
    if (initialEditId) {
      populateForEdit(initialEditId);
    }
  }, [initialEditId, populateForEdit]);

  const resetBuilder = () => {
    setEditingId(null);
    setRepairJobId('');
    setRepairDescription('');
    setServiceItems([emptyServiceItem()]);
    setSpareParts([]);
    setTaxRate(0);
    setValidUntil('');
    setProviderNotes('');
    setError('');
    setShowBuilder(false);
    setSearchParams({});
  };

  const totals = useMemo(() => {
    const servicesSum = serviceItems.reduce(
      (sum, item) => sum + (Number(item.cost) || 0),
      0
    );
    const partsSum = spareParts.reduce(
      (sum, part) =>
        sum + (Number(part.quantity) || 0) * (Number(part.unitCost) || 0),
      0
    );
    const preTax = servicesSum + partsSum;
    const taxAmount = (preTax * (Number(taxRate) || 0)) / 100;
    return {
      servicesSum,
      partsSum,
      taxAmount,
      grandTotal: preTax + taxAmount,
    };
  }, [serviceItems, spareParts, taxRate]);

  const handleSaveQuotation = async (sendImmediately) => {
    setError('');

    const cleanServices = serviceItems
      .filter((s) => s.description.trim() !== '')
      .map((s) => ({
        description: s.description.trim(),
        cost: Number(s.cost || 0),
      }));

    const cleanParts = spareParts
      .filter((p) => p.name.trim() !== '')
      .map((p) => ({
        name: p.name.trim(),
        partNumber: p.partNumber?.trim() || '',
        quantity: Math.max(1, Number(p.quantity || 1)),
        unitCost: Number(p.unitCost || 0),
      }));

    if (!editingId && !repairJobId) {
      setError('Please select a repair job.');
      return;
    }
    if (repairDescription.trim().length < 5) {
      setError('Repair description must be at least 5 characters.');
      return;
    }
    if (cleanServices.length === 0 && cleanParts.length === 0) {
      setError('Add at least one service cost or spare part item.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await api.patch(`/quotations/${editingId}`, {
          repairDescription,
          serviceItems: cleanServices,
          spareParts: cleanParts,
          taxRate: Number(taxRate) || 0,
          validUntil: validUntil || null,
          providerNotes,
        });
        toast.success('Quotation updated successfully.');
      } else {
        await api.post('/quotations', {
          repairJobId,
          repairDescription,
          serviceItems: cleanServices,
          spareParts: cleanParts,
          taxRate: Number(taxRate) || 0,
          validUntil: validUntil || null,
          providerNotes,
          sendImmediately,
        });
        toast.success(
          sendImmediately
            ? 'Quotation created and sent to customer!'
            : 'Quotation draft saved.'
        );
      }

      resetBuilder();
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save quotation.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendDraft = async (quoteId) => {
    try {
      await api.post(`/quotations/${quoteId}/send`);
      toast.success('Quotation sent to customer for approval.');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send quotation.'));
    }
  };

  return (
    <AppLayout
      title="Quotation Management"
      subtitle="Build itemized service and spare-part estimates, calculate totals, and send for approval."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'draft', 'sent', 'approved', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-colors ${
                statusFilter === st
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st === 'sent' ? 'Pending Approval' : st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (showBuilder) {
              resetBuilder();
            } else {
              setShowBuilder(true);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm"
        >
          {showBuilder ? (
            <>
              <X className="w-4 h-4" />
              Close Builder
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Create Quotation
            </>
          )}
        </button>
      </div>

      {/* Quotation Builder */}
      {showBuilder && (
        <div className="mb-8 bg-white rounded-2xl border border-slate-200 shadow-elevated p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Quotation' : 'New Itemized Quotation'}
              </h2>
              <p className="text-xs text-slate-500">
                Totals calculate automatically on both the UI and backend server.
              </p>
            </div>
            <button
              type="button"
              onClick={resetBuilder}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Repair Job *
              </label>
              <select
                value={repairJobId}
                disabled={Boolean(editingId)}
                onChange={(e) => setRepairJobId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100 focus:outline-none focus:border-blue-600"
              >
                <option value="">Select a repair job...</option>
                {jobs.map((j) => (
                  <option key={j._id} value={j._id}>
                    {j.trackingCode} — {j.customerInfo?.name} ({j.equipment?.brand}{' '}
                    {j.equipment?.model})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Tax Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Valid Until
                </label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Repair Description &amp; Scope *
            </label>
            <textarea
              rows={2}
              value={repairDescription}
              onChange={(e) => setRepairDescription(e.target.value)}
              placeholder="Explain diagnostic findings and exact repair procedures..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Service Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Service &amp; Labor Costs
              </h3>
              <button
                type="button"
                onClick={() => setServiceItems((prev) => [...prev, emptyServiceItem()])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Service Cost
              </button>
            </div>
            <div className="space-y-2">
              {serviceItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => {
                      const next = [...serviceItems];
                      next[idx].description = e.target.value;
                      setServiceItems(next);
                    }}
                    placeholder="e.g. Board diagnostics & thermal repaste"
                    className="col-span-8 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.cost}
                    onChange={(e) => {
                      const next = [...serviceItems];
                      next[idx].cost = e.target.value;
                      setServiceItems(next);
                    }}
                    placeholder="Cost ($)"
                    className="col-span-3 px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setServiceItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
                    aria-label="Remove service item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Spare Parts */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Spare Parts
              </h3>
              <button
                type="button"
                onClick={() => setSpareParts((prev) => [...prev, emptySparePart()])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Spare Part
              </button>
            </div>
            {spareParts.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                No spare parts added yet. Click &ldquo;Add Spare Part&rdquo; if parts are
                needed.
              </p>
            ) : (
              <div className="space-y-2">
                {spareParts.map((part, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={part.name}
                      onChange={(e) => {
                        const next = [...spareParts];
                        next[idx].name = e.target.value;
                        setSpareParts(next);
                      }}
                      placeholder="Part name"
                      className="col-span-5 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="text"
                      value={part.partNumber}
                      onChange={(e) => {
                        const next = [...spareParts];
                        next[idx].partNumber = e.target.value;
                        setSpareParts(next);
                      }}
                      placeholder="Part # (opt)"
                      className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="number"
                      min="1"
                      value={part.quantity}
                      onChange={(e) => {
                        const next = [...spareParts];
                        next[idx].quantity = e.target.value;
                        setSpareParts(next);
                      }}
                      placeholder="Qty"
                      className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={part.unitCost}
                      onChange={(e) => {
                        const next = [...spareParts];
                        next[idx].unitCost = e.target.value;
                        setSpareParts(next);
                      }}
                      placeholder="Unit ($)"
                      className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSpareParts((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
                      aria-label="Remove spare part"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-end pt-4 border-t border-slate-100">
            <div className="md:col-span-7">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Internal Provider Notes (Hidden from public tracker)
              </label>
              <input
                type="text"
                value={providerNotes}
                onChange={(e) => setProviderNotes(e.target.value)}
                placeholder="Supplier ETA or technician reminders..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="md:col-span-5 bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-1 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Services</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(totals.servicesSum)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Spare Parts</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(totals.partsSum)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax ({taxRate || 0}%)</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(totals.taxAmount)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                <span>Calculated Total</span>
                <span className="font-mono text-blue-600 tabular-nums">
                  {formatCurrency(totals.grandTotal)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSaveQuotation(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {editingId ? 'Save Changes' : 'Save as Draft'}
            </button>
            {!editingId && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSaveQuotation(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 shadow-sm"
              >
                <Send className="w-4 h-4" />
                Save &amp; Send for Approval
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quotations Table */}
      {loading ? (
        <PageLoader />
      ) : quotations.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No quotations found"
          description="Create an itemized quotation for any repair job to send transparent service and spare-part pricing to your customer."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Quote #</th>
                  <th className="text-left px-4 py-3 font-semibold">Tracking &amp; Customer</th>
                  <th className="text-left px-4 py-3 font-semibold">Breakdown</th>
                  <th className="text-right px-4 py-3 font-semibold">Total</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Updated</th>
                  <th className="text-right px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quotations.map((q) => (
                  <tr key={q._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {q.quoteNumber}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        v{q.version || 1}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs font-semibold text-blue-600">
                        {q.repairJob?.trackingCode}
                      </p>
                      <p className="text-xs text-slate-600">
                        {q.repairJob?.customerInfo?.name}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {q.serviceItems?.length || 0} services • {q.spareParts?.length || 0}{' '}
                      parts
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatCurrency(q.totalAmount, q.currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={q.status} type="quotation" />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                      {formatDateTime(q.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {q.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => handleSendDraft(q._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                          >
                            <Send className="w-3 h-3" />
                            Send
                          </button>
                        )}
                        {['draft', 'sent'].includes(q.status) && (
                          <button
                            type="button"
                            onClick={() => populateForEdit(q._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                          >
                            <Edit3 className="w-3 h-3" />
                            Edit
                          </button>
                        )}
                        {q.repairJob?._id && (
                          <Link
                            to={`/jobs/${q.repairJob._id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                          >
                            Job
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
