const PurchaseOrder = require('../models/PurchaseOrder');
const Grn = require('../models/Grn');
const Invoice = require('../models/Invoice');
const { normalizeCode } = require('../utils/normalizeCode');

async function persistDocument(documentType, parsedData, resolvedItems, sourceFile, duplicateInfo) {
  const poNumber = normalizeCode(parsedData.poNumber);
  const isDuplicate = duplicateInfo.isDuplicate;
  const duplicateOf = duplicateInfo.duplicateOf;

  if (documentType === 'po') {
    const doc = new PurchaseOrder({
      poNumber,
      poDate: new Date(parsedData.poDate),
      vendorName: parsedData.vendorName,
      items: resolvedItems,
      rawParsed: parsedData,
      sourceFile,
      isDuplicate,
      duplicateOf,
    });
    return doc.save();
  }

  if (documentType === 'grn') {
    const doc = new Grn({
      grnNumber: normalizeCode(parsedData.grnNumber),
      poNumber,
      grnDate: new Date(parsedData.grnDate),
      items: resolvedItems,
      rawParsed: parsedData,
      sourceFile,
      isDuplicate,
      duplicateOf,
    });
    return doc.save();
  }

  if (documentType === 'invoice') {
    const doc = new Invoice({
      invoiceNumber: normalizeCode(parsedData.invoiceNumber),
      poNumber,
      invoiceDate: new Date(parsedData.invoiceDate),
      items: resolvedItems,
      rawParsed: parsedData,
      sourceFile,
      isDuplicate,
      duplicateOf,
    });
    return doc.save();
  }

  throw new Error(`Unknown documentType "${documentType}"`);
}

module.exports = { persistDocument };
