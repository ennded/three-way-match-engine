const path = require('path');
const mongoose = require('mongoose');
const { connectDb } = require('../src/db/connect');
const SkuMaster = require('../src/models/SkuMaster');
const seedData = require('./data/skuMasterSeed.json');

async function seed() {
  await connectDb();

  let created = 0;
  let updated = 0;

  for (const record of seedData) {
    const result = await SkuMaster.findOneAndUpdate(
      { skuErpCode: record.skuErpCode },
      { $set: record },
      { upsert: true, new: true, rawResult: true }
    );
    if (result.lastErrorObject && result.lastErrorObject.updatedExisting) {
      updated += 1;
    } else {
      created += 1;
    }
  }

  console.log(`SKU Master seed complete: ${created} created, ${updated} updated (from ${path.basename(__filename)}).`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('SKU Master seed failed:', err);
  process.exitCode = 1;
});
