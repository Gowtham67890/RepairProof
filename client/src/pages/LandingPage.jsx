import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Search,
  ArrowRight,
  FileCheck2,
  Clock,
  Lock,
  Wrench,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage = () => {
  const [trackingCode, setTrackingCode] = useState('');
  const [lookupError, setLookupError] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const dashboardPath =
    user?.role === 'provider' ? '/provider/dashboard' : '/customer/dashboard';

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackingCode.trim().toUpperCase();
    if (!cleaned) {
      setLookupError('Enter a tracking code like RP-8X4K-9M2P.');
      return;
    }
    setLookupError('');
    navigate(`/track/${cleaned}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              RepairProof
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#workflow" className="hover:text-slate-900 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Platform Features
            </a>
            <Link to="/track" className="hover:text-slate-900 transition-colors">
              Track a Repair
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-grid-pattern border-b border-slate-200/80">
        <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-white/85 to-slate-50 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                Verified Quotation &amp; Tracking Transparency
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
                Every repair job,{' '}
                <span className="text-blue-600">itemized and approved</span> before work
                begins.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                RepairProof gives service centers and customers a shared source of truth:
                unique tracking codes, transparent labor and spare-part breakdowns, and
                tamper-proof approval timestamps.
              </p>

              {/* Quick Tracking Lookup Widget */}
              <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-elevated max-w-xl">
                <form
                  onSubmit={handleTrackSubmit}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      placeholder="Enter tracking code (e.g. RP-8X4K-9M2P)"
                      className="w-full pl-10 pr-4 py-3 rounded-xl text-sm font-mono uppercase text-slate-900 placeholder-slate-400 focus:outline-none bg-slate-50 focus:bg-white border border-transparent focus:border-blue-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors shrink-0"
                  >
                    Track Repair
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
                {lookupError && (
                  <p className="px-3 pt-2 text-xs text-rose-600 font-medium">
                    {lookupError}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs sm:text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  No surprise repair bills
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Timestamped approval audit log
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Dedicated customer &amp; provider portals
                </span>
              </div>
            </div>

            {/* Interactive Preview Card */}
            <div className="lg:col-span-5">
              <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-elevated border border-slate-800 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                      Live Tracking Snapshot
                    </p>
                    <p className="font-mono text-lg font-bold text-blue-400 mt-0.5">
                      RP-9K4M-2X7Q
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                    Approved
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Device</span>
                    <span className="font-medium text-white">MacBook Pro 14&quot; M3</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Service Labor</span>
                    <span className="font-mono tabular-nums">$85.00</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>OEM Display Assembly (x1)</span>
                    <span className="font-mono tabular-nums">$420.00</span>
                  </div>
                  <div className="pt-3 border-t border-slate-800 flex justify-between font-bold text-base">
                    <span>Approved Total</span>
                    <span className="font-mono text-emerald-400 tabular-nums">$505.00</span>
                  </div>
                </div>

                <div className="bg-slate-800/70 rounded-2xl p-4 flex items-center gap-3 text-xs text-slate-300">
                  <Activity className="w-5 h-5 text-blue-400 shrink-0" />
                  <span>
                    Customer approval locked with timestamp &amp; tracking code verification.
                    Technician notified immediately.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            End-to-End Transparency
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            From intake to verified sign-off in four clear stages
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Intake & Tracking Code',
              desc: 'Service providers log customer equipment, reported issues, and priority to generate a unique RP-XXXX-XXXX tracking code.',
              icon: Wrench,
            },
            {
              step: '02',
              title: 'Itemized Quotation',
              desc: 'Providers break down individual labor fees, spare-part quantities, unit costs, and taxes with automatic totals.',
              icon: FileCheck2,
            },
            {
              step: '03',
              title: 'Tracking-Code Approval',
              desc: 'Customers review costs independently on the tracking portal and securely approve or reject with recorded timestamps.',
              icon: ShieldCheck,
            },
            {
              step: '04',
              title: 'Live Repair Audit Trail',
              desc: 'Every status change, quote revision, and approval decision is stored in an immutable activity timeline.',
              icon: Clock,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-400">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dual Role CTA */}
      <section id="features" className="py-14 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8">
          <div className="rounded-3xl bg-slate-900 text-white p-8 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                For Service Providers
              </span>
              <h3 className="mt-2 text-2xl font-bold">
                Eliminate disputes and speed up repair approvals
              </h3>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Manage active repairs, build accurate itemized estimates, get notified the
                moment customers approve, and keep complete job audit trails.
              </p>
            </div>
            <div className="mt-6">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                Create Provider Account
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="rounded-3xl bg-slate-100 border border-slate-200 p-8 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                For Customers
              </span>
              <h3 className="mt-2 text-2xl font-bold text-slate-900">
                Track progress and approve costs with full clarity
              </h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Follow every repair step using your tracking code or customer dashboard,
                inspect every spare part cost, and approve only what you authorize.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                Track with Code
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                Customer Sign Up
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto py-8 border-t border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            RepairProof
          </div>
          <p>Transparent repair management &amp; verified quotation approvals.</p>
        </div>
      </footer>
    </div>
  );
};
