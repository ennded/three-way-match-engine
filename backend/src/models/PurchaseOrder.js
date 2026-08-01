const mongoose = require('mongoose');

const poItemSchema = new mongoose.Schema(
  {
    itemCode: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    quantity: { type: Number, required: true },
    skuMaster: { type: mongoose.Schema.Types.ObjectId, ref: 'SkuMaster', default: null },
  },
  { _id: false }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: { type: String, required: true, trim: true },
    poDate: { type: Date, required: true },
    vendorName: { type: String, trim: true },
    items: { type: [poItemSchema], default: [] },
    rawParsed: { type: mongoose.Schema.Types.Mixed },
    sourceFile: {
      filename: String,
      originalName: String,
      mimeType: String,
    },
    isDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', default: null },
  },
  { timestamps: true }
);

purchaseOrderSchema.index({ poNumber: 1, createdAt: 1 });

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema);
