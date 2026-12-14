import { CheckCircle2, XCircle, Wrench, Package, CalendarClock } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';

export const QuotationCard = ({ quotation, actions = null }) => {
  if (!quotation) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-sm font-semibold text-slate-900">
              {quotation.quoteNumber}
            </span>
            <StatusBadge status={quotation.status} type="quotation" />
            <span className="text-xs text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
              v{quotation.version || 1}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Created {formatDateTime(quotation.createdAt)}
            {quotation.sentAt && ` • Sent ${formatDateTime(quotation.sentAt)}`}
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Total Estimate
          </p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(quotation.totalAmount, quotation.currency)}
          </p>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Scope of Repair
          </h4>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {quotation.repairDescription}
          </p>
        </div>

        {quotation.serviceItems?.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              <Wrench className="w-3.5 h-3.5" />
              Service &amp; Labor Costs
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-4 py-2 font-semibold">Description</th>
                    <th className="text-right px-4 py-2 font-semibold">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quotation.serviceItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 text-slate-700">{item.description}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                        {formatCurrency(item.cost, quotation.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {quotation.spareParts?.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              <Package className="w-3.5 h-3.5" />
              Spare Parts &amp; Components
            </div>
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-4 py-2 font-semibold">Part</th>
                    <th className="text-center px-3 py-2 font-semibold">Qty</th>
                    <th className="text-right px-3 py-2 font-semibold">Unit</th>
                    <th className="text-right px-4 py-2 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quotation.spareParts.map((part, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5">
                        <span className="text-slate-800 font-medium">{part.name}</span>
                        {part.partNumber && (
                          <span className="ml-2 text-xs font-mono text-slate-400">
                            #{part.partNumber}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums text-slate-700">
                        {part.quantity}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrency(part.unitCost, quotation.currency)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900 font-medium">
                        {formatCurrency(
                          part.totalCost ?? part.quantity * part.unitCost,
                          quotation.currency
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Services Subtotal</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(quotation.subtotalServices, quotation.currency)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Spare Parts Subtotal</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(quotation.subtotalParts, quotation.currency)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Tax ({quotation.taxRate || 0}%)</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(quotation.taxAmount, quotation.currency)}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-base">
            <span>Grand Total</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(quotation.totalAmount, quotation.currency)}
            </span>
          </div>
        </div>

        {quotation.validUntil && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CalendarClock className="w-4 h-4 text-slate-400" />
            Quote valid until {formatDate(quotation.validUntil)}
          </div>
        )}

        {quotation.customerDecision?.decision && (
          <div
            className={`p-4 rounded-xl border ${
              quotation.customerDecision.decision === 'approved'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm">
              {quotation.customerDecision.decision === 'approved' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600" />
              )}
              Customer {quotation.customerDecision.decision} this quotation on{' '}
              {formatDateTime(quotation.customerDecision.decidedAt)}
            </div>
            {quotation.customerDecision.customerComment && (
              <p className="mt-1.5 text-sm opacity-90">
                Note: &ldquo;{quotation.customerDecision.customerComment}&rdquo;
              </p>
            )}
          </div>
        )}

        {actions && <div className="pt-2 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </div>
  );
};
