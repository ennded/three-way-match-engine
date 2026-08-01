const { ApiError } = require('../utils/ApiError');
const { normalizeCode } = require('../utils/normalizeCode');
const MatchAudit = require('../models/MatchAudit');
const { callGemini } = require('./geminiClient');
const { validateExtracted } = require('./validateExtracted');
const { resolveMasters } = require('./resolveMasters');
const { checkDuplicate } = require('./duplicationCheck');
const { persistDocument } = require('./persistDocument');

async function logAuditStep(poNumber, step, status, message) {
  if (!poNumber) return;
  await MatchAudit.findOneAndUpdate(
    { poNumber },
    { $push: { steps: { step, status, message, at: new Date() } } },
    { upsert: true }
  );
}

function docNumberField(documentType) {
  if (documentType === 'grn') return 'grnNumber';
  if (documentType === 'invoice') return 'invoiceNumber';
  return null;
}

/**
 * Orchestrates the upload pipeline as plain sequential steps:
 * parse (Gemini, retry once on malformed output) -> validate -> resolve SKU masters
 * -> duplicate check -> persist. Every stage is logged to MatchAudit.
 * A document is persisted independently of whether a PO already exists for its poNumber.
 */
async function runUploadPipeline({ file, documentType }) {
  let parsed;
  try {
    parsed = await callGemini(file.path, file.mimetype, documentType);
  } catch (err) {
    throw new ApiError(502, 'Failed to reach the document parsing service', { cause: err.message });
  }

  let { valid, errors } = validateExtracted(documentType, parsed);
  if (!valid) {
    try {
      parsed = await callGemini(file.path, file.mimetype, documentType);
    } catch (err) {
      throw new ApiError(502, 'Failed to reach the document parsing service', { cause: err.message });
    }
    ({ valid, errors } = validateExtracted(documentType, parsed));
  }

  if (!valid) {
    throw new ApiError(422, 'Could not extract the required fields from this document', errors);
  }

  const poNumber = normalizeCode(parsed.poNumber);
  await logAuditStep(poNumber, 'parse', 'ok', `Extracted ${parsed.items.length} item(s) as ${documentType}`);

  const { items: resolvedItems, warnings } = await resolveMasters(parsed.items);
  await logAuditStep(
    poNumber,
    'resolve_masters',
    warnings.length ? 'warning' : 'ok',
    warnings.length ? `${warnings.length} item(s) unmapped_master_sku` : 'All items resolved to SKU Master'
  );

  const numberField = docNumberField(documentType);
  const docNumber = numberField ? normalizeCode(parsed[numberField]) : undefined;
  const duplicateInfo = await checkDuplicate(documentType, { poNumber, docNumber });
  await logAuditStep(
    poNumber,
    'duplicate_check',
    duplicateInfo.isDuplicate ? 'warning' : 'ok',
    duplicateInfo.isDuplicate ? `${duplicateInfo.reasonCode} detected` : 'No duplicate found'
  );

  const sourceFile = { filename: file.filename, originalName: file.originalname, mimeType: file.mimetype };
  const saved = await persistDocument(documentType, parsed, resolvedItems, sourceFile, duplicateInfo);
  await logAuditStep(poNumber, 'persist', 'ok', `${documentType} stored (id=${saved._id})`);

  return { document: saved, warnings, duplicate: duplicateInfo };
}

module.exports = { runUploadPipeline };
