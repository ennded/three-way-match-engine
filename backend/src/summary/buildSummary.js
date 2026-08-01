const { computeMatch, loadDocuments } = require('../matching/computeMatch');

function lineValue(items, qtyField, rateField, fallbackRate) {
  return items.reduce((sum, item) => {
    const qty = item[qtyField] || 0;
    const rate = item[rateField] != null ? item[rateField] : fallbackRate(item);
    return sum + qty * (rate || 0);
  }, 0);
}

/**
 * Builds the GET /summary/:poNumber payload: 3 stat cards + one row per
 * GRN/Invoice document + a final cumulative "Current Status" row.
 */
async function buildSummary(rawPoNumber) {
  const match = await computeMatch(rawPoNumber);
  const { grns, invoices } = await loadDocuments(rawPoNumber);

  const poAmount = match.items.reduce(
    (sum, item) => sum + item.poQty * (item.skuMaster?.agreedRate || 0),
    0
  );

  const rows = [];

  for (const grn of grns) {
    const receivedQty = grn.items.reduce((s, i) => s + (i.receivedQuantity || 0), 0);
    const amount = lineValue(grn.items, 'receivedQuantity', '__none__', (i) => i.skuMaster?.agreedRate);
    rows.push({
      docType: 'GRN',
      docNumber: grn.grnNumber,
      date: grn.grnDate,
      receivedQty,
      invoicedQty: 0,
      amount,
      isDuplicate: !!grn.isDuplicate,
    });
  }

  for (const invoice of invoices) {
    const invoicedQty = invoice.items.reduce((s, i) => s + (i.quantity || 0), 0);
    const amount = lineValue(invoice.items, 'quantity', 'unitRate', (i) => i.skuMaster?.agreedRate);
    rows.push({
      docType: 'Invoice',
      docNumber: invoice.invoiceNumber,
      date: invoice.invoiceDate,
      receivedQty: 0,
      invoicedQty,
      amount,
      isDuplicate: !!invoice.isDuplicate,
    });
  }

  rows.sort((a, b) => new Date(a.date) - new Date(b.date));

  // Duplicate documents still appear as their own row (for audit visibility) but
  // don't contribute to the running/cumulative totals — mirrors how computeMatch
  // excludes them from item-level quantity aggregation.
  let cumulativeReceivedQty = 0;
  let cumulativeInvoicedQty = 0;
  const rowsWithCumulative = rows.map((row) => {
    if (!row.isDuplicate) {
      cumulativeReceivedQty += row.receivedQty;
      cumulativeInvoicedQty += row.invoicedQty;
    }
    return { ...row, cumulativeReceivedQty, cumulativeInvoicedQty };
  });

  const totalPoQty = match.items.reduce((s, i) => s + i.poQty, 0);
  const totalReceivedQty = match.items.reduce((s, i) => s + i.grnQty, 0);
  const totalInvoicedQty = match.items.reduce((s, i) => s + i.invoiceQty, 0);
  const totalReceivedValue = rows
    .filter((r) => r.docType === 'GRN' && !r.isDuplicate)
    .reduce((s, r) => s + r.amount, 0);
  const totalInvoicedValue = rows
    .filter((r) => r.docType === 'Invoice' && !r.isDuplicate)
    .reduce((s, r) => s + r.amount, 0);
  const pendingQty = Math.max(totalPoQty - totalReceivedQty, 0);

  return {
    poNumber: match.poNumber,
    status: match.status,
    stats: {
      poAmount,
      totalInvoiced: totalInvoicedValue,
      totalReceived: totalReceivedValue,
    },
    rows: rowsWithCumulative,
    currentStatus: {
      poQty: totalPoQty,
      receivedQty: totalReceivedQty,
      invoicedQty: totalInvoicedQty,
      pendingQty,
      status: match.status,
    },
  };
}

module.exports = { buildSummary };
