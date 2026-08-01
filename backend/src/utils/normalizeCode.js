function normalizeCode(code) {
  if (code === undefined || code === null) return '';
  return String(code).trim().toUpperCase();
}

module.exports = { normalizeCode };
