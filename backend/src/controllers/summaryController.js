const { asyncHandler } = require('../utils/asyncHandler');
const { buildSummary } = require('../summary/buildSummary');

const getSummary = asyncHandler(async (req, res) => {
  const result = await buildSummary(req.params.poNumber);
  res.json(result);
});

module.exports = { getSummary };
