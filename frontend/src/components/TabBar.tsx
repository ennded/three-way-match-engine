export type MainTab = 'po' | 'fulfillment' | 'delivery' | 'summary';

const TAB_DEFS: { key: MainTab; label: string }[] = [
  { key: 'po', label: 'Purchase Order' },
  { key: 'fulfillment', label: 'Fulfillment' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'summary', label: 'Summary' },
];

export function TabBar({
  active,
  onChange,
  counts,
}: {
  active: MainTab;
  onChange: (tab: MainTab) => void;
  counts: Record<MainTab, number | null>;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-slate-200 bg-white px-3">
      {TAB_DEFS.map((tab) => {
        const count = counts[tab.key];
        const isActive = active === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={`flex items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-medium transition ${
              isActive
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
            {count !== null && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                  isActive ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SubTabPills({
  items,
  activeId,
  onChange,
}: {
  items: { id: string; label: string; status?: string; isDuplicate?: boolean }[];
  activeId: string | null;
  onChange: (id: string) => void;
}) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-1.5">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onChange(item.id)}
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
            activeId === item.id
              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
              : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400'
          }`}
        >
          {item.label}
          {item.isDuplicate ? (
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">
              Duplicate
            </span>
          ) : (
            item.status && (
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                {item.status}
              </span>
            )
          )}
        </button>
      ))}
    </div>
  );
}
