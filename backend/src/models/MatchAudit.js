const mongoose = require('mongoose');

const auditStepSchema = new mongoose.Schema(
  {
    step: { type: String, required: true },
    status: { type: String, required: true },
    message: { type: String },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const matchAuditSchema = new mongoose.Schema(
  {
    poNumber: { type: String, required: true, trim: true },
    steps: { type: [auditStepSchema], default: [] },
  },
  { timestamps: true }
);

matchAuditSchema.index({ poNumber: 1 });

module.exports = mongoose.model('MatchAudit', matchAuditSchema);
