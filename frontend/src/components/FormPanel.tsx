export function FormPanel({
  title,
  accent = 'indigo',
  fields,
  columns = 4,
}: {
  title: string;
  accent?: 'indigo' | 'emerald' | 'amber' | 'slate';
  fields: { label: string; value: React.ReactNode }[];
  columns?: 3 | 4 | 5;
}) {
  const colClass = { 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4', 5: 'sm:grid-cols-5' }[columns];
  const accentDot: Record<string, string> = {
    indigo: 'bg-indigo-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    slate: 'bg-slate-400',
  };

  return (
    <div className="rounded-md border border-slate-200 bg-white">
      <div className="flex items-center gap-1.5 border-b border-slate-100 px-3 py-1.5">
        <span className={`h-3 w-1 rounded-full ${accentDot[accent]}`} />
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      </div>
      <div className={`grid grid-cols-2 gap-2 p-3 ${colClass}`}>
        {fields.map((f) => (
          <label key={f.label} className="block">
            <span className="block text-[10px] uppercase tracking-wide text-slate-400">{f.label}</span>
            <div className="mt-0.5 truncate rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-700">
              {f.value ?? '—'}
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
