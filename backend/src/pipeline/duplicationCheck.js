const PurchaseOrder = require('../models/PurchaseOrder');
const Grn = require('../models/Grn');
const Invoice = require('../models/Invoice');

/**
 * Looks up whether a document with these business keys already exists.
 * Runs BEFORE persistence so the new record can be saved with the duplicate flag set
 * (documents are never rejected/overwritten for being duplicates — only flagged).
 */
async function checkDuplicate(documentType, { poNumber, docNumber }) {
  if (documentType === 'po') {
    const existing = await PurchaseOrder.findOne({ poNumber }).sort({ createdAt: 1 });
    if (existing) {
      return { isDuplicate: true, duplicateOf: existing._id, reasonCode: 'duplicate_po' };
    }
    return { isDuplicate: false, duplicateOf: null, reasonCode: null };
  }

  const Model = documentType === 'grn' ? Grn : Invoice;
  const numberField = documentType === 'grn' ? 'grnNumber' : 'invoiceNumber';
  const existing = await Model.findOne({ poNumber, [numberField]: docNumber }).sort({ createdAt: 1 });
  if (existing) {
    return { isDuplicate: true, duplicateOf: existing._id, reasonCode: 'duplicate_document' };
  }
  return { isDuplicate: false, duplicateOf: null, reasonCode: null };
}

module.exports = { checkDuplicate };
