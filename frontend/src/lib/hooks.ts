import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { normalizeCode } from './normalize';
import type { DocumentType, GrnDoc, InvoiceDoc, MatchItem, PurchaseOrderDoc } from './types';

export const HARD_REASON_CODES = new Set([
  'grn_qty_exceeds_po_qty',
  'invoice_qty_exceeds_grn_qty',
  'invoice_qty_exceeds_po_qty',
  'invoice_date_after_po_date',
  'duplicate_po',
  'duplicate_document',
  'item_missing_in_po',
]);

export function usePoList() {
  return useQuery({
    queryKey: ['documents', 'po', 'all'],
    queryFn: () => api.listDocuments({ type: 'po' }),
    select: (entries) => {
      const seen = new Set<string>();
      const poNumbers: string[] = [];
      for (const entry of entries) {
        const doc = entry.document as PurchaseOrderDoc;
        if (!seen.has(doc.poNumber)) {
          seen.add(doc.poNumber);
          poNumbers.push(doc.poNumber);
        }
      }
      return poNumbers;
    },
  });
}

export function useMatch(poNumber: string | null) {
  return useQuery({
    queryKey: ['match', poNumber],
    queryFn: () => api.getMatch(poNumber as string),
    enabled: !!poNumber,
  });
}

export function useSummary(poNumber: string | null) {
  return useQuery({
    queryKey: ['summary', poNumber],
    queryFn: () => api.getSummary(poNumber as string),
    enabled: !!poNumber,
  });
}

export function usePoDocuments(poNumber: string | null) {
  return useQuery({
    queryKey: ['documents', 'byPo', poNumber],
    queryFn: () => api.listDocuments({ poNumber: poNumber as string }),
    enabled: !!poNumber,
    select: (entries) => {
      const po = entries.filter((e) => e.documentType === 'po').map((e) => e.document as PurchaseOrderDoc);
      const grns = entries.filter((e) => e.documentType === 'grn').map((e) => e.document as GrnDoc);
      const invoices = entries.filter((e) => e.documentType === 'invoice').map((e) => e.document as InvoiceDoc);
      po.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      grns.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      invoices.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      return { po, grns, invoices };
    },
  });
}

/** Maps a document item (from a specific GRN/Invoice) back to its resolved,
 * cross-document match aggregate so per-document grids can show SKU master
 * fields and reason-based highlighting without re-deriving matching logic. */
export function buildMatchItemLookup(items: MatchItem[]) {
  const bySkuId = new Map<string, MatchItem>();
  const byRawCode = new Map<string, MatchItem>();
  for (const item of items) {
    if (item.skuMaster) bySkuId.set(item.skuMaster.id, item);
    else byRawCode.set(normalizeCode(item.itemCode), item);
  }
  return {
    lookup(skuMasterId: string | null | undefined, itemCode: string): MatchItem | undefined {
      if (skuMasterId && bySkuId.has(skuMasterId)) return bySkuId.get(skuMasterId);
      return byRawCode.get(normalizeCode(itemCode));
    },
  };
}

export function useInvalidatePo() {
  const queryClient = useQueryClient();
  return (poNumber: string) => {
    queryClient.invalidateQueries({ queryKey: ['match', poNumber] });
    queryClient.invalidateQueries({ queryKey: ['summary', poNumber] });
    queryClient.invalidateQueries({ queryKey: ['documents', 'byPo', poNumber] });
    queryClient.invalidateQueries({ queryKey: ['documents', 'po', 'all'] });
  };
}

export type { DocumentType };
