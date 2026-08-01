import type { SummaryResult } from '@/lib/types';
import { formatCurrency, formatDate, formatNumber, STATUS_LABELS, STATUS_STYLES } from '@/lib/format';

function StatCard({ icon, tone, label, value }: { icon: string; tone: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-white px-3 py-2.5">
      <span className={`flex h-8 w-8 items-center justify-center rounded ${tone} text-sm`}>{icon}</span>
      <div>
        <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
        <p className="text-base font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

export function SummaryView({ summary }: { summary: SummaryResult }) {
  const poQty = summary.currentStatus.poQty;

  return (
    <div className="space-y-3 p-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard icon="📦" tone="bg-indigo-100 text-indigo-700" label="PO Amount" value={formatCurrency(summary.stats.poAmount)} />
        <StatCard icon="🧾" tone="bg-emerald-100 text-emerald-700" label="Total Invoiced" value={formatCurrency(summary.stats.totalInvoiced)} />
        <StatCard icon="🚚" tone="bg-amber-100 text-amber-700" label="Total Received" value={formatCurrency(summary.stats.totalReceived)} />
      </div>

      <div className="rounded-md border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Associated Invoice &amp; GRN
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-[11px]">
            <thead className="bg-slate-50">
              <tr>
                {['Document Type', 'Document No.', 'Date', 'Quantity', 'Cumulative Invoice', 'Cumulative GRN', 'Pending Delivery'].map(
                  (h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-1.5 text-left font-semibold uppercase tracking-wide text-slate-500">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.rows.map((row, idx) => (
                <tr key={idx} className={row.isDuplicate ? 'bg-amber-50/60' : ''}>
                  <td className="whitespace-nowrap px-2 py-1.5 font-medium text-slate-700">
                    {row.docType}
                    {row.isDuplicate && (
                      <span className="ml-2 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">
                        Duplicate
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-indigo-600">{row.docNumber}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-slate-500">{formatDate(row.date)}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-right text-slate-700">
                    {formatNumber(row.docType === 'GRN' ? row.receivedQty : row.invoicedQty)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-right text-emerald-600">{formatNumber(row.cumulativeInvoicedQty)}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-right text-indigo-600">{formatNumber(row.cumulativeReceivedQty)}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-right text-slate-500">
                    {formatNumber(Math.max(poQty - row.cumulativeReceivedQty, 0))}
                  </td>
                </tr>
              ))}
              <tr className="bg-amber-50 font-semibold text-slate-800">
                <td className="whitespace-nowrap px-2 py-1.5" colSpan={3}>
                  Current Status
                </td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right">—</td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right">{formatNumber(summary.currentStatus.invoicedQty)}</td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right">{formatNumber(summary.currentStatus.receivedQty)}</td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right text-red-600">
                  Remaining: {formatNumber(summary.currentStatus.pendingQty)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] ${STATUS_STYLES[summary.currentStatus.status]}`}>
          {STATUS_LABELS[summary.currentStatus.status]}
        </span>
      </div>
    </div>
  );
}
