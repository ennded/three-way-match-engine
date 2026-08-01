const SkuMaster = require('../models/SkuMaster');
const { normalizeCode } = require('../utils/normalizeCode');

async function buildLookupMaps() {
  const records = await SkuMaster.find({}).lean();
  const byErpCode = new Map();
  const byEanCode = new Map();
  for (const record of records) {
    if (record.skuErpCode) byErpCode.set(normalizeCode(record.skuErpCode), record);
    if (record.eanCode) byEanCode.set(normalizeCode(record.eanCode), record);
  }
  return { byErpCode, byEanCode };
}

/**
 * Resolves each item's itemCode against the SKU Master catalogue.
 * Never drops an item — unresolved items keep skuMaster: null and get a warning.
 */
async function resolveMasters(items) {
  const { byErpCode, byEanCode } = await buildLookupMaps();
  const warnings = [];

  const resolvedItems = items.map((item) => {
    const normalized = normalizeCode(item.itemCode);
    const match = byErpCode.get(normalized) || byEanCode.get(normalized) || null;

    if (!match) {
      warnings.push({ itemCode: item.itemCode, warning: 'unmapped_master_sku' });
    }

    return { ...item, skuMaster: match ? match._id : null };
  });

  return { items: resolvedItems, warnings };
}

module.exports = { resolveMasters, buildLookupMaps };
