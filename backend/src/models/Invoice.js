const mongoose = require('mongoose');

const invoiceItemSchema = new mongoose.Schema(
  {
    itemCode: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    quantity: { type: Number, required: true },
    unitRate: { type: Number, default: null },
    mrp: { type: Number, default: null },
    skuMaster: { type: mongoose.Schema.Types.ObjectId, ref: 'SkuMaster', default: null },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, trim: true },
    poNumber: { type: String, required: true, trim: true },
    invoiceDate: { type: Date, required: true },
    items: { type: [invoiceItemSchema], default: [] },
    rawParsed: { type: mongoose.Schema.Types.Mixed },
    sourceFile: {
      filename: String,
      originalName: String,
      mimeType: String,
    },
    isDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null },
  },
  { timestamps: true }
);

invoiceSchema.index({ poNumber: 1 });
invoiceSchema.index({ poNumber: 1, invoiceNumber: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
