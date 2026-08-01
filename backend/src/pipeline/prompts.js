const COMMON_INSTRUCTIONS = `You are extracting structured data from a scanned procurement document (PDF or image).
Read every line item in the item table — do not skip rows, and do not invent data that is not visibly present.
Respond with ONLY a single JSON object matching the schema below. No markdown fences, no commentary.
Dates must be ISO 8601 ("YYYY-MM-DD"). Numbers must be plain numbers (no currency symbols, no thousands separators).
itemCode must be copied exactly as printed on the document (the vendor/ERP code in that document's item table), as a string.
If a field is not present on the document, use null (except items[], which must always be an array).`;

const PROMPTS = {
  po: `${COMMON_INSTRUCTIONS}

Document type: Purchase Order (PO).

Schema:
{
  "poNumber": string,
  "poDate": string,
  "vendorName": string,
  "items": [
    { "itemCode": string, "description": string, "quantity": number }
  ]
}`,

  grn: `${COMMON_INSTRUCTIONS}

Document type: Goods Receipt Note (GRN) — records what was actually received at the warehouse.

Schema:
{
  "grnNumber": string,
  "poNumber": string,
  "grnDate": string,
  "items": [
    { "itemCode": string, "description": string, "receivedQuantity": number, "mrp": number | null }
  ]
}`,

  invoice: `${COMMON_INSTRUCTIONS}

Document type: Invoice — what the vendor is billing for.

Schema:
{
  "invoiceNumber": string,
  "poNumber": string,
  "invoiceDate": string,
  "items": [
    { "itemCode": string, "description": string, "quantity": number, "unitRate": number | null, "mrp": number | null }
  ]
}`,
};

function getPrompt(documentType) {
  const prompt = PROMPTS[documentType];
  if (!prompt) {
    throw new Error(`No Gemini prompt defined for documentType "${documentType}"`);
  }
  return prompt;
}

module.exports = { getPrompt };
