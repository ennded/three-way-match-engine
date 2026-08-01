const mongoose = require('mongoose');

const grnItemSchema = new mongoose.Schema(
  {
    itemCode: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    receivedQuantity: { type: Number, required: true },
    mrp: { type: Number, default: null },
    skuMaster: { type: mongoose.Schema.Types.ObjectId, ref: 'SkuMaster', default: null },
  },
  { _id: false }
);

const grnSchema = new mongoose.Schema(
  {
    grnNumber: { type: String, required: true, trim: true },
    poNumber: { type: String, required: true, trim: true },
    grnDate: { type: Date, required: true },
    items: { type: [grnItemSchema], default: [] },
    rawParsed: { type: mongoose.Schema.Types.Mixed },
    sourceFile: {
      filename: String,
      originalName: String,
      mimeType: String,
    },
    isDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Grn', default: null },
  },
  { timestamps: true }
);

grnSchema.index({ poNumber: 1 });
grnSchema.index({ poNumber: 1, grnNumber: 1 });

module.exports = mongoose.model('Grn', grnSchema);
