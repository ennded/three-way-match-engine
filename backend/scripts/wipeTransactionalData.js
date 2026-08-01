require('dotenv').config();
const mongoose = require('mongoose');
const PurchaseOrder = require('../src/models/PurchaseOrder');
const Grn = require('../src/models/Grn');
const Invoice = require('../src/models/Invoice');
const MatchAudit = require('../src/models/MatchAudit');

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const results = await Promise.all([
    PurchaseOrder.deleteMany({}),
    Grn.deleteMany({}),
    Invoice.deleteMany({}),
    MatchAudit.deleteMany({}),
  ]);
  console.log('Deleted:', {
    purchaseOrders: results[0].deletedCount,
    grns: results[1].deletedCount,
    invoices: results[2].deletedCount,
    matchAudits: results[3].deletedCount,
  });
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
