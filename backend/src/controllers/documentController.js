const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { asyncHandler } = require('../utils/asyncHandler');
const { ApiError } = require('../utils/ApiError');
const { normalizeCode } = require('../utils/normalizeCode');
const PurchaseOrder = require('../models/PurchaseOrder');
const Grn = require('../models/Grn');
const Invoice = require('../models/Invoice');
const { runUploadPipeline } = require('../pipeline/uploadPipeline');
const { UPLOAD_DIR } = require('../middleware/upload');

const MODELS_BY_TYPE = { po: PurchaseOrder, grn: Grn, invoice: Invoice };

async function findDocumentById(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  for (const [documentType, Model] of Object.entries(MODELS_BY_TYPE)) {
    const doc = await Model.findById(id).lean();
    if (doc) return { documentType, doc };
  }
  return null;
}

const upload = asyncHandler(async (req, res) => {
  const { documentType } = req.body;
  if (!MODELS_BY_TYPE[documentType]) {
    throw new ApiError(400, 'documentType must be one of "po", "grn", "invoice"');
  }
  if (!req.file) {
    throw new ApiError(400, 'A file is required');
  }

  const result = await runUploadPipeline({ file: req.file, documentType });
  res.status(201).json({
    documentType,
    document: result.document,
    warnings: result.warnings,
    duplicate: result.duplicate,
  });
});

const getById = asyncHandler(async (req, res) => {
  const found = await findDocumentById(req.params.id);
  if (!found) throw new ApiError(404, 'Document not found');
  res.json({ documentType: found.documentType, document: found.doc });
});

const getFile = asyncHandler(async (req, res) => {
  const found = await findDocumentById(req.params.id);
  if (!found || !found.doc.sourceFile || !found.doc.sourceFile.filename) {
    throw new ApiError(404, 'File not found for this document');
  }

  const filePath = path.join(UPLOAD_DIR, found.doc.sourceFile.filename);
  if (!fs.existsSync(filePath)) {
    throw new ApiError(404, 'The stored file is missing on disk');
  }

  res.setHeader('Content-Type', found.doc.sourceFile.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${found.doc.sourceFile.originalName || 'document'}"`);
  fs.createReadStream(filePath).pipe(res);
});

const list = asyncHandler(async (req, res) => {
  const { type, poNumber } = req.query;
  if (type && !MODELS_BY_TYPE[type]) {
    throw new ApiError(400, 'type must be one of "po", "grn", "invoice"');
  }

  const filter = {};
  if (poNumber) filter.poNumber = normalizeCode(poNumber);

  const typesToQuery = type ? [type] : Object.keys(MODELS_BY_TYPE);
  const results = await Promise.all(
    typesToQuery.map(async (docType) => {
      const docs = await MODELS_BY_TYPE[docType].find(filter).sort({ createdAt: 1 }).lean();
      return docs.map((doc) => ({ documentType: docType, document: doc }));
    })
  );

  res.json(results.flat());
});

module.exports = { upload, getById, getFile, list };
