'use client';

import { useMemo, useState } from 'react';
import { formatCurrency, formatNumber, REASON_LABELS } from '@/lib/format';

export interface ItemGridRow {
  key: string;
  skuName: string;
  skuId: string;
  mappedSkuName: string | null;
  erpCode: string | null;
  ean: string | null;
  hsn: string | null;
  uom: string | null;
  qtyColumns: { label: string; value: number }[];
  unitPrice: number | null;
  agreedRate?: number | null;
  priceTolerance?: number | null;
  unitMrp: number | null;
  masterMrp?: number | null;
  grossAmount: number | null;
  unmapped: boolean;
  priceMismatch: boolean;
  mrpMismatch: boolean;
  itemMissing: boolean;
  reasons: string[];
}

type Filter = 'all' | 'exception' | 'unmapped';

export function ItemGrid({ rows }: { rows: ItemGridRow[] }) {
  const [filter, setFilter] = useState<Filter>('all');

  const exceptionCount = rows.filter((r) => r.priceMismatch || r.mrpMismatch || r.itemMissing).length;
  const unmappedCount = rows.filter((r) => r.unmapped).length;

  const visible = useMemo(() => {
    if (filter === 'exception') return rows.filter((r) => r.priceMismatch || r.mrpMismatch || r.itemMissing);
    if (filter === 'unmapped') return rows.filter((r) => r.unmapped);
    return rows;
  }, [rows, filter]);

  const qtyLabels = rows[0]?.qtyColumns.map((c) => c.label) || [];
  const hasAgreedRate = rows.some((r) => r.agreedRate != null);
  const hasTolerance = rows.some((r) => r.priceTolerance != null);

  return (
    <div className="rounded-md border border-slate-200 bg-white">
      <div className="flex gap-1 border-b border-slate-100 px-2 py-1.5 text-[11px]">
        {([
          ['all', `All (${rows.length})`],
          ['exception', `Exception (${exceptionCount})`],
          ['unmapped', `Unmapped (${unmappedCount})`],
        ] as [Filter, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded px-2 py-1 font-medium ${
              filter === key ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-400">No line items in this view</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-[11px]">
            <thead className="bg-slate-50">
              <tr>
                {[
                  '#',
                  'SKU Name',
                  'SKU ID',
                  'Mapped SKU Name',
                  'ERP Code',
                  'EAN',
                  'HSN',
                  'UOM',
                  ...qtyLabels,
                  ...(hasAgreedRate ? ['Agreed Rate'] : []),
                  ...(hasTolerance ? ['Tolerance'] : []),
                  'Unit Price',
                  'Unit MRP',
                  'Gross Amount',
                ].map((h) => (
                  <th
                    key={h}
                    className="whitespace-nowrap px-2 py-1.5 text-left font-semibold uppercase tracking-wide text-slate-500"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row, idx) => (
                <tr key={row.key} className={row.itemMissing ? 'bg-red-50/60' : row.unmapped ? 'bg-amber-50/60' : ''}>
                  <td className="whitespace-nowrap px-2 py-1.5 text-slate-400">{idx + 1}</td>
                  <td className="max-w-[160px] truncate px-2 py-1.5 text-slate-700">{row.skuName || '—'}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 font-mono text-slate-500">{row.skuId}</td>
                  <td className="max-w-[160px] truncate px-2 py-1.5">
                    {row.mappedSkuName || (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                        {REASON_LABELS.unmapped_master_sku}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2 py-1.5 font-mono text-slate-500">{row.erpCode || '—'}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 font-mono text-slate-500">{row.ean || '—'}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-slate-500">{row.hsn || '—'}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-slate-500">{row.uom || '—'}</td>
                  {row.qtyColumns.map((c) => (
                    <td key={c.label} className="whitespace-nowrap px-2 py-1.5 text-right text-slate-700">
                      {formatNumber(c.value)}
                    </td>
                  ))}
                  {hasAgreedRate && (
                    <td className="whitespace-nowrap px-2 py-1.5 text-right text-slate-500">
                      {formatCurrency(row.agreedRate)}
                    </td>
                  )}
                  {hasTolerance && (
                    <td className="whitespace-nowrap px-2 py-1.5 text-right text-slate-500">
                      {row.priceTolerance != null ? `${(row.priceTolerance * 100).toFixed(0)}%` : '—'}
                    </td>
                  )}
                  <td
                    className={`whitespace-nowrap px-2 py-1.5 text-right ${
                      row.priceMismatch ? 'bg-red-100 font-semibold text-red-700' : 'text-slate-700'
                    }`}
                  >
                    {formatCurrency(row.unitPrice)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-2 py-1.5 text-right ${
                      row.mrpMismatch ? 'bg-red-100 font-semibold text-red-700' : 'text-slate-700'
                    }`}
                  >
                    {formatCurrency(row.unitMrp)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-right font-medium text-slate-800">
                    {formatCurrency(row.grossAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
