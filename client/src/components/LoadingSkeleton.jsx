export const PageLoader = ({ label = 'Loading RepairProof...' }) => (
  <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 text-slate-500">
    <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const DashboardSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {[...Array(5)].map((_, idx) => (
        <div key={idx} className="h-28 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="h-3 w-24 bg-slate-200 rounded mb-4" />
          <div className="h-7 w-16 bg-slate-200 rounded" />
        </div>
      ))}
    </div>
    <div className="h-72 bg-white rounded-2xl border border-slate-200 p-6">
      <div className="h-4 w-40 bg-slate-200 rounded mb-6" />
      <div className="space-y-3">
        {[...Array(4)].map((_, idx) => (
          <div key={idx} className="h-10 bg-slate-100 rounded-xl" />
        ))}
      </div>
    </div>
  </div>
);
