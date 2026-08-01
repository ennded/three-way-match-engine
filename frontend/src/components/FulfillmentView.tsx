import type { InvoiceDoc, MatchResult } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { buildMatchItemLookup } from '@/lib/hooks';
import { FormPanel } from './FormPanel';
import { FilePreview } from './FilePreview';
import { MismatchBanner } from './MismatchBanner';
import { ItemGrid, type ItemGridRow } from './ItemGrid';

export function FulfillmentView({ invoice, match }: { invoice: InvoiceDoc | null; match: MatchResult }) {
  if (!invoice) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-400">
        No Invoice selected.
      </div>
    );
  }

  const { lookup } = buildMatchItemLookup(match.items);

  const reasons: { code: string; message?: string }[] = [];
  const seen = new Set<string>();
  for (const item of invoice.items) {
    const matched = lookup(item.skuMaster, item.itemCode);
    if (!matched) continue;
    for (const code of matched.reasons) {
      if (!seen.has(code)) {
        seen.add(code);
        reasons.push({ code });
      }
    }
  }
  if (invoice.isDuplicate && !seen.has('duplicate_document')) {
    reasons.push({ code: 'duplicate_document', message: 'This invoice number was already uploaded for this PO' });
  }

  const rows: ItemGridRow[] = invoice.items.map((item, idx) => {
    const matched = lookup(item.skuMaster, item.itemCode);
    return {
      key: `${invoice._id}-${idx}`,
      skuName: item.description || '',
      skuId: item.itemCode,
      mappedSkuName: matched?.skuMaster?.name || null,
      erpCode: matched?.skuMaster?.skuErpCode || null,
      ean: matched?.skuMaster?.eanCode || null,
      hsn: matched?.skuMaster?.hsnCode || null,
      uom: matched?.skuMaster?.uom || null,
      qtyColumns: [{ label: 'Invoice Qty', value: item.quantity }],
      unitPrice: item.unitRate ?? null,
      agreedRate: matched?.skuMaster?.agreedRate ?? null,
      priceTolerance: null,
      unitMrp: item.mrp ?? null,
      grossAmount: item.unitRate != null ? item.quantity * item.unitRate : null,
      unmapped: !matched?.resolved,
      priceMismatch: !!matched?.reasons.includes('price_mismatch'),
      mrpMismatch: !!matched?.reasons.includes('mrp_mismatch'),
      itemMissing: !!matched?.reasons.includes('item_missing_in_po'),
      reasons: matched?.reasons || [],
    };
  });

  return (
    <div className="space-y-3 p-3">
      <MismatchBanner reasons={reasons} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <FormPanel
          title="Invoice Details"
          accent={reasons.length ? 'amber' : 'emerald'}
          fields={[
            { label: 'Invoice Number', value: invoice.invoiceNumber },
            { label: 'PO Number', value: invoice.poNumber },
            { label: 'Invoice Date', value: formatDate(invoice.invoiceDate) },
            { label: 'Uploaded', value: formatDate(invoice.createdAt) },
            { label: 'Duplicate', value: invoice.isDuplicate ? 'Yes' : 'No' },
          ]}
        />
        <FilePreview key={invoice._id} documentId={invoice._id} fileName={invoice.sourceFile?.originalName} />
      </div>

      <ItemGrid rows={rows} />
    </div>
  );
}
