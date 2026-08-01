import type { GrnDoc, MatchResult } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { buildMatchItemLookup } from '@/lib/hooks';
import { FormPanel } from './FormPanel';
import { FilePreview } from './FilePreview';
import { MismatchBanner } from './MismatchBanner';
import { ItemGrid, type ItemGridRow } from './ItemGrid';

export function DeliveryView({ grn, match }: { grn: GrnDoc | null; match: MatchResult }) {
  if (!grn) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-400">
        No GRN selected.
      </div>
    );
  }

  const { lookup } = buildMatchItemLookup(match.items);

  const reasons: { code: string; message?: string }[] = [];
  const seen = new Set<string>();
  for (const item of grn.items) {
    const matched = lookup(item.skuMaster, item.itemCode);
    if (!matched) continue;
    for (const code of matched.reasons) {
      if (!seen.has(code)) {
        seen.add(code);
        reasons.push({ code });
      }
    }
  }
  if (grn.isDuplicate && !seen.has('duplicate_document')) {
    reasons.push({ code: 'duplicate_document', message: 'This GRN number was already uploaded for this PO' });
  }

  const rows: ItemGridRow[] = grn.items.map((item, idx) => {
    const matched = lookup(item.skuMaster, item.itemCode);
    return {
      key: `${grn._id}-${idx}`,
      skuName: item.description || '',
      skuId: item.itemCode,
      mappedSkuName: matched?.skuMaster?.name || null,
      erpCode: matched?.skuMaster?.skuErpCode || null,
      ean: matched?.skuMaster?.eanCode || null,
      hsn: matched?.skuMaster?.hsnCode || null,
      uom: matched?.skuMaster?.uom || null,
      qtyColumns: [{ label: 'Received Qty', value: item.receivedQuantity }],
      unitPrice: matched?.skuMaster?.agreedRate ?? null,
      agreedRate: matched?.skuMaster?.agreedRate ?? null,
      priceTolerance: null,
      unitMrp: item.mrp ?? null,
      grossAmount: matched?.skuMaster?.agreedRate != null ? item.receivedQuantity * matched.skuMaster.agreedRate : null,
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
          title="GRN Details"
          accent={reasons.length ? 'amber' : 'emerald'}
          fields={[
            { label: 'GRN Number', value: grn.grnNumber },
            { label: 'PO Number', value: grn.poNumber },
            { label: 'GRN Date', value: formatDate(grn.grnDate) },
            { label: 'Uploaded', value: formatDate(grn.createdAt) },
            { label: 'Duplicate', value: grn.isDuplicate ? 'Yes' : 'No' },
          ]}
        />
        <FilePreview key={grn._id} documentId={grn._id} fileName={grn.sourceFile?.originalName} />
      </div>

      <ItemGrid rows={rows} />
    </div>
  );
}
