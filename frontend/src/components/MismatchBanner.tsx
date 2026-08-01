import { REASON_LABELS } from '@/lib/format';
import { HARD_REASON_CODES } from '@/lib/hooks';

export function MismatchBanner({ reasons }: { reasons: { code: string; message?: string }[] }) {
  if (!reasons.length) return null;
  const hasHard = reasons.some((r) => HARD_REASON_CODES.has(r.code));

  return (
    <div
      className={`mb-3 rounded-md border px-3 py-2 text-xs ${
        hasHard ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700'
      }`}
    >
      <ul className="space-y-0.5">
        {reasons.map((r) => (
          <li key={r.code} className="flex items-center gap-1.5">
            <span className="text-[8px]">●</span>
            {r.message || REASON_LABELS[r.code] || r.code}
          </li>
        ))}
      </ul>
    </div>
  );
}
