export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center flex flex-col items-center justify-center">
    {Icon && (
      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
    )}
    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
    {description && (
      <p className="mt-1.5 text-sm text-slate-500 max-w-md">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
