import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, PlusCircle, User, Laptop, AlertTriangle } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';
import { JOB_PRIORITY_OPTIONS } from '../utils/formatters';

export const CreateJobPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    equipmentType: '',
    equipmentBrand: '',
    equipmentModel: '',
    serialNumber: '',
    accessoriesIncluded: '',
    reportedProblem: '',
    diagnosticNotes: '',
    priority: 'medium',
    estimatedCompletionDate: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        customerInfo: {
          name: form.customerName,
          email: form.customerEmail,
          phone: form.customerPhone,
        },
        equipment: {
          type: form.equipmentType,
          brand: form.equipmentBrand,
          model: form.equipmentModel,
          serialNumber: form.serialNumber,
          accessoriesIncluded: form.accessoriesIncluded,
        },
        reportedProblem: form.reportedProblem,
        diagnosticNotes: form.diagnosticNotes,
        priority: form.priority,
        estimatedCompletionDate: form.estimatedCompletionDate || null,
      };

      const { data } = await api.post('/jobs', payload);
      toast.success(
        `Job created with tracking code ${data.job.trackingCode}`
      );
      navigate(`/jobs/${data.job._id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create repair job.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout
      title="Create Repair Job"
      subtitle="Log customer & equipment details to generate a unique tracking code."
    >
      <div className="mb-5">
        <Link
          to="/provider/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Provider Dashboard
        </Link>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        {/* Customer Details */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6">
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-100">
            <User className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Customer Information</h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                name="customerName"
                required
                value={form.customerName}
                onChange={handleChange}
                placeholder="Jordan Lee"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Customer Email *
              </label>
              <input
                type="email"
                name="customerEmail"
                required
                value={form.customerEmail}
                onChange={handleChange}
                placeholder="jordan@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Customer Phone *
              </label>
              <input
                type="tel"
                name="customerPhone"
                required
                value={form.customerPhone}
                onChange={handleChange}
                placeholder="+1 (555) 890-1234"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Equipment Details */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6">
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-100">
            <Laptop className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Equipment / Product Details</h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Equipment Type *
              </label>
              <input
                type="text"
                name="equipmentType"
                required
                value={form.equipmentType}
                onChange={handleChange}
                placeholder="Laptop, Smartphone, HVAC..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Brand *
              </label>
              <input
                type="text"
                name="equipmentBrand"
                required
                value={form.equipmentBrand}
                onChange={handleChange}
                placeholder="Apple, Dell, Samsung..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Model *
              </label>
              <input
                type="text"
                name="equipmentModel"
                required
                value={form.equipmentModel}
                onChange={handleChange}
                placeholder="MacBook Pro 14 M3"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Serial Number / Asset ID
              </label>
              <input
                type="text"
                name="serialNumber"
                value={form.serialNumber}
                onChange={handleChange}
                placeholder="SN-C02XY123"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Accessories Included
              </label>
              <input
                type="text"
                name="accessoriesIncluded"
                value={form.accessoriesIncluded}
                onChange={handleChange}
                placeholder="USB-C charger, protective sleeve"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Problem & Priority */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6">
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-100">
            <AlertTriangle className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Problem &amp; Priority</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Reported Problem *
              </label>
              <textarea
                name="reportedProblem"
                required
                minLength={5}
                rows={3}
                value={form.reportedProblem}
                onChange={handleChange}
                placeholder="Describe the customer's reported issue in detail..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Initial Diagnostic Notes
              </label>
              <textarea
                name="diagnosticNotes"
                rows={2}
                value={form.diagnosticNotes}
                onChange={handleChange}
                placeholder="Preliminary technician observations..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Repair Priority
                </label>
                <select
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-blue-600"
                >
                  {JOB_PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Target Completion Date
                </label>
                <input
                  type="date"
                  name="estimatedCompletionDate"
                  value={form.estimatedCompletionDate}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link
            to="/provider/dashboard"
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            {submitting ? 'Creating Repair Job...' : 'Create Job & Generate Tracking Code'}
          </button>
        </div>
      </form>
    </AppLayout>
  );
};
