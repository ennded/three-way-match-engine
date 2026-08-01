const PurchaseOrder = require('../models/PurchaseOrder');
const Grn = require('../models/Grn');
const Invoice = require('../models/Invoice');
const { normalizeCode } = require('../utils/normalizeCode');
const { buildLookupMaps } = require('../pipeline/resolveMasters');
const { REASON_CODES, HARD_REASON_CODES, STATUS } = require('./reasonCodes');

const REASON_MESSAGES = {
  [REASON_CODES.GRN_QTY_EXCEEDS_PO_QTY]: 'Total received quantity exceeds the PO quantity',
  [REASON_CODES.INVOICE_QTY_EXCEEDS_GRN_QTY]: 'Total invoiced quantity exceeds the total received quantity',
  [REASON_CODES.INVOICE_QTY_EXCEEDS_PO_QTY]: 'Total invoiced quantity exceeds the PO quantity',
  [REASON_CODES.INVOICE_DATE_AFTER_PO_DATE]: 'An invoice date falls after the PO date',
  [REASON_CODES.DUPLICATE_PO]: 'A duplicate PO was uploaded for this poNumber',
  [REASON_CODES.DUPLICATE_DOCUMENT]: 'A duplicate GRN/Invoice number was uploaded for this poNumber',
  [REASON_CODES.ITEM_MISSING_IN_PO]: 'Item on a GRN/Invoice has no corresponding PO line',
  [REASON_CODES.PRICE_MISMATCH]: 'Invoice unit rate differs from the agreed SKU Master rate beyond tolerance',
  [REASON_CODES.MRP_MISMATCH]: 'MRP differs from the SKU Master MRP by more than ~1%',
  [REASON_CODES.UNMAPPED_MASTER_SKU]: 'Item could not be resolved to any SKU Master record',
};

function isValidNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

async function loadDocuments(rawPoNumber) {
  const poNumber = normalizeCode(rawPoNumber);
  const [pos, grns, invoices] = await Promise.all([
    PurchaseOrder.find({ poNumber }).sort({ createdAt: 1 }).populate('items.skuMaster').lean(),
    Grn.find({ poNumber }).sort({ createdAt: 1 }).populate('items.skuMaster').lean(),
    Invoice.find({ poNumber }).sort({ createdAt: 1 }).populate('items.skuMaster').lean(),
  ]);
  return { poNumber, pos, grns, invoices };
}

/**
 * A document's item.skuMaster is resolved once, at upload time, and frozen on that
 * document forever. If the matching SKU Master record didn't exist yet at upload time
 * but has since been created, re-resolving live here (instead of trusting the stored
 * reference) is what makes a recomputed match "pick it up" per the spec, without
 * needing to re-touch already-persisted documents.
 */
function resolveLive(item, lookupMaps) {
  if (item.skuMaster) return item.skuMaster;
  const normalized = normalizeCode(item.itemCode);
  return lookupMaps.byErpCode.get(normalized) || lookupMaps.byEanCode.get(normalized) || null;
}

function keyFor(skuMaster, itemCode) {
  return skuMaster ? `sku:${skuMaster._id}` : `raw:${normalizeCode(itemCode)}`;
}

/**
 * Recomputes the full three-way match for a poNumber directly from whatever
 * PO/GRN/Invoice documents currently exist — never cached, never stale.
 */
async function computeMatch(rawPoNumber) {
  const [{ poNumber, pos, grns, invoices }, lookupMaps] = await Promise.all([
    loadDocuments(rawPoNumber),
    buildLookupMaps(),
  ]);

  const hasPO = pos.length > 0;
  const hasGRN = grns.length > 0;
  const hasInvoice = invoices.length > 0;
  const canonicalPO = hasPO ? pos[0] : null;
  const extraPOs = hasPO ? pos.slice(1) : [];

  const itemMap = new Map();

  function getOrCreate(item) {
    const skuMaster = resolveLive(item, lookupMaps);
    const key = keyFor(skuMaster, item.itemCode);
    if (!itemMap.has(key)) {
      itemMap.set(key, {
        key,
        skuMaster,
        itemCode: item.itemCode,
        description: item.description,
        poQty: 0,
        grnQty: 0,
        invoiceQty: 0,
        invoiceUnitRate: null,
        invoiceMrp: null,
        grnMrp: null,
        inPO: false,
        reasons: new Set(),
      });
    }
    return itemMap.get(key);
  }

  if (canonicalPO) {
    for (const item of canonicalPO.items) {
      const agg = getOrCreate(item);
      agg.poQty += item.quantity || 0;
      agg.inPO = true;
    }
  }
  // Documents flagged as duplicates are surfaced via duplicate_document but excluded
  // from quantity/value aggregation, so a re-uploaded GRN/Invoice doesn't double-count.
  for (const grn of grns) {
    if (grn.isDuplicate) continue;
    for (const item of grn.items) {
      const agg = getOrCreate(item);
      agg.grnQty += item.receivedQuantity || 0;
      if (item.mrp != null) agg.grnMrp = item.mrp;
    }
  }
  for (const inv of invoices) {
    if (inv.isDuplicate) continue;
    for (const item of inv.items) {
      const agg = getOrCreate(item);
      agg.invoiceQty += item.quantity || 0;
      if (item.unitRate != null) agg.invoiceUnitRate = item.unitRate;
      if (item.mrp != null) agg.invoiceMrp = item.mrp;
    }
  }

  for (const agg of itemMap.values()) {
    if (!agg.inPO) {
      agg.reasons.add(REASON_CODES.ITEM_MISSING_IN_PO);
    } else {
      if (agg.grnQty > agg.poQty) agg.reasons.add(REASON_CODES.GRN_QTY_EXCEEDS_PO_QTY);
      if (agg.invoiceQty > agg.poQty) agg.reasons.add(REASON_CODES.INVOICE_QTY_EXCEEDS_PO_QTY);
    }
    if (agg.invoiceQty > agg.grnQty) agg.reasons.add(REASON_CODES.INVOICE_QTY_EXCEEDS_GRN_QTY);

    if (!agg.skuMaster) {
      agg.reasons.add(REASON_CODES.UNMAPPED_MASTER_SKU);
    } else {
      const { agreedRate, mrp, priceTolerance } = agg.skuMaster;
      const tolerance = isValidNumber(priceTolerance) ? priceTolerance : 0.05;

      if (isValidNumber(agreedRate) && agreedRate > 0 && isValidNumber(agg.invoiceUnitRate)) {
        const diff = Math.abs(agg.invoiceUnitRate - agreedRate) / agreedRate;
        if (diff > tolerance) agg.reasons.add(REASON_CODES.PRICE_MISMATCH);
      }

      const observedMrp = agg.invoiceMrp != null ? agg.invoiceMrp : agg.grnMrp;
      if (isValidNumber(mrp) && mrp > 0 && isValidNumber(observedMrp)) {
        const diff = Math.abs(observedMrp - mrp) / mrp;
        if (diff > 0.01) agg.reasons.add(REASON_CODES.MRP_MISMATCH);
      }
    }
  }

  const poReasonCodes = new Set();
  if (hasPO && hasInvoice) {
    const poDate = new Date(canonicalPO.poDate).getTime();
    const lateInvoice = invoices.some((inv) => new Date(inv.invoiceDate).getTime() > poDate);
    if (lateInvoice) poReasonCodes.add(REASON_CODES.INVOICE_DATE_AFTER_PO_DATE);
  }
  if (extraPOs.length > 0) poReasonCodes.add(REASON_CODES.DUPLICATE_PO);
  if (grns.some((g) => g.isDuplicate) || invoices.some((inv) => inv.isDuplicate)) {
    poReasonCodes.add(REASON_CODES.DUPLICATE_DOCUMENT);
  }

  let status;
  if (!hasPO || !hasGRN || !hasInvoice) {
    status = STATUS.INSUFFICIENT_DOCUMENTS;
  } else {
    const items = [...itemMap.values()];
    const anyHard =
      [...poReasonCodes].some((c) => HARD_REASON_CODES.has(c)) ||
      items.some((agg) => [...agg.reasons].some((c) => HARD_REASON_CODES.has(c)));

    if (anyHard) {
      status = STATUS.MISMATCH;
    } else {
      const anySoft = items.some((agg) => agg.reasons.size > 0);
      const anyUnreconciled = items.some((agg) => agg.poQty !== agg.grnQty || agg.poQty !== agg.invoiceQty);
      status = anySoft || anyUnreconciled ? STATUS.PARTIALLY_MATCHED : STATUS.MATCHED;
    }
  }

  return {
    poNumber,
    status,
    reasons: [...poReasonCodes].map((code) => ({ code, message: REASON_MESSAGES[code] })),
    documents: {
      po: pos.map((p) => ({
        id: p._id,
        poNumber: p.poNumber,
        poDate: p.poDate,
        vendorName: p.vendorName,
        createdAt: p.createdAt,
        isDuplicate: p.isDuplicate,
      })),
      grns: grns.map((g) => ({
        id: g._id,
        grnNumber: g.grnNumber,
        grnDate: g.grnDate,
        createdAt: g.createdAt,
        isDuplicate: g.isDuplicate,
      })),
      invoices: invoices.map((inv) => ({
        id: inv._id,
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.invoiceDate,
        createdAt: inv.createdAt,
        isDuplicate: inv.isDuplicate,
      })),
    },
    items: [...itemMap.values()].map((agg) => ({
      key: agg.key,
      itemCode: agg.itemCode,
      description: agg.description,
      resolved: !!agg.skuMaster,
      skuMaster: agg.skuMaster
        ? {
            id: agg.skuMaster._id,
            skuErpCode: agg.skuMaster.skuErpCode,
            eanCode: agg.skuMaster.eanCode,
            name: agg.skuMaster.name,
            hsnCode: agg.skuMaster.hsnCode,
            uom: agg.skuMaster.uom,
            agreedRate: agg.skuMaster.agreedRate,
            mrp: agg.skuMaster.mrp,
          }
        : null,
      poQty: agg.poQty,
      grnQty: agg.grnQty,
      invoiceQty: agg.invoiceQty,
      invoiceUnitRate: agg.invoiceUnitRate,
      invoiceMrp: agg.invoiceMrp,
      grnMrp: agg.grnMrp,
      reasons: [...agg.reasons],
    })),
  };
}

module.exports = { computeMatch, loadDocuments, isValidNumber, REASON_MESSAGES };
