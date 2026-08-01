import type { MatchResult, PurchaseOrderDoc } from '@/lib/types';
import { formatDate, STATUS_LABELS, STATUS_STYLES } from '@/lib/format';
import { FormPanel } from './FormPanel';
import { FilePreview } from './FilePreview';
import { MismatchBanner } from './MismatchBanner';
import { ItemGrid, type ItemGridRow } from './ItemGrid';

export function PurchaseOrderView({ po, match }: { po: PurchaseOrderDoc | null; match: MatchResult }) {
  if (!po) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-400">
        No Purchase Order uploaded yet for this PO number.
      </div>
    );
  }

  const rows: ItemGridRow[] = match.items.map((item) => ({
    key: item.key,
    skuName: item.description || '',
    skuId: item.itemCode,
    mappedSkuName: item.skuMaster?.name || null,
    erpCode: item.skuMaster?.skuErpCode || null,
    ean: item.skuMaster?.eanCode || null,
    hsn: item.skuMaster?.hsnCode || null,
    uom: item.skuMaster?.uom || null,
    qtyColumns: [
      { label: 'PO Qty', value: item.poQty },
      { label: 'GRN Qty', value: item.grnQty },
      { label: 'Invoice Qty', value: item.invoiceQty },
    ],
    unitPrice: item.invoiceUnitRate ?? null,
    agreedRate: item.skuMaster?.agreedRate ?? null,
    priceTolerance: null,
    unitMrp: item.invoiceMrp ?? item.grnMrp ?? item.skuMaster?.mrp ?? null,
    grossAmount:
      item.invoiceUnitRate != null
        ? item.invoiceQty * item.invoiceUnitRate
        : item.skuMaster?.agreedRate != null
        ? item.poQty * item.skuMaster.agreedRate
        : null,
    unmapped: !item.resolved,
    priceMismatch: item.reasons.includes('price_mismatch'),
    mrpMismatch: item.reasons.includes('mrp_mismatch'),
    itemMissing: item.reasons.includes('item_missing_in_po'),
    reasons: item.reasons,
  }));

  return (
    <div className="space-y-3 p-3">
      <MismatchBanner reasons={match.reasons} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <FormPanel
          title="Purchase Order Details"
          accent={match.status === 'mismatch' ? 'amber' : 'indigo'}
          fields={[
            { label: 'PO Number', value: po.poNumber },
            { label: 'PO Date', value: formatDate(po.poDate) },
            { label: 'Vendor Name', value: po.vendorName },
            {
              label: 'Status',
              value: (
                <span
                  className={`inline-block rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[match.status]}`}
                >
                  {STATUS_LABELS[match.status]}
                </span>
              ),
            },
            { label: 'Uploaded', value: formatDate(po.createdAt) },
            { label: 'Duplicate', value: po.isDuplicate ? 'Yes' : 'No' },
          ]}
        />
        <FilePreview key={po._id} documentId={po._id} fileName={po.sourceFile?.originalName} />
      </div>

      <ItemGrid rows={rows} />
    </div>
  );
}
