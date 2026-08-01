function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

const ITEM_REQUIREMENTS = {
  po: ['itemCode', 'description', 'quantity'],
  grn: ['itemCode', 'description', 'receivedQuantity'],
  invoice: ['itemCode', 'description', 'quantity'],
};

const HEADER_REQUIREMENTS = {
  po: ['poNumber', 'poDate', 'vendorName'],
  grn: ['grnNumber', 'poNumber', 'grnDate'],
  invoice: ['invoiceNumber', 'poNumber', 'invoiceDate'],
};

function validateExtracted(documentType, data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Gemini did not return a parseable JSON object'] };
  }

  for (const field of HEADER_REQUIREMENTS[documentType] || []) {
    if (!isNonEmptyString(data[field])) {
      errors.push(`Missing or invalid required field "${field}"`);
    }
  }

  if (!Array.isArray(data.items) || data.items.length === 0) {
    errors.push('"items" must be a non-empty array');
  } else {
    const itemFields = ITEM_REQUIREMENTS[documentType] || [];
    data.items.forEach((item, index) => {
      if (!item || typeof item !== 'object') {
        errors.push(`items[${index}] is not an object`);
        return;
      }
      for (const field of itemFields) {
        const value = item[field];
        const ok = field === 'quantity' || field === 'receivedQuantity' ? isFiniteNumber(value) : isNonEmptyString(value);
        if (!ok) {
          errors.push(`items[${index}].${field} is missing or invalid`);
        }
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

module.exports = { validateExtracted };
