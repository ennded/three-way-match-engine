export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
    value
  );
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const REASON_LABELS: Record<string, string> = {
  grn_qty_exceeds_po_qty: 'GRN Qty > PO Qty',
  invoice_qty_exceeds_grn_qty: 'Invoice Qty > GRN Qty',
  invoice_qty_exceeds_po_qty: 'Invoice Qty > PO Qty',
  invoice_date_after_po_date: 'Invoice Date After PO Date',
  duplicate_po: 'Duplicate PO',
  duplicate_document: 'Duplicate Document',
  item_missing_in_po: 'Item Missing In PO',
  price_mismatch: 'Price Mismatch',
  mrp_mismatch: 'MRP Mismatch',
  unmapped_master_sku: 'Unmapped SKU',
};

export const STATUS_LABELS: Record<string, string> = {
  insufficient_documents: 'Insufficient Documents',
  mismatch: 'Mismatch',
  partially_matched: 'Partially Matched',
  matched: 'Matched',
};

export const STATUS_STYLES: Record<string, string> = {
  insufficient_documents: 'bg-slate-100 text-slate-700 border-slate-300',
  mismatch: 'bg-red-50 text-red-700 border-red-300',
  partially_matched: 'bg-amber-50 text-amber-700 border-amber-300',
  matched: 'bg-emerald-50 text-emerald-700 border-emerald-300',
};
