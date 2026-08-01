const { asyncHandler } = require('../utils/asyncHandler');
const { computeMatch } = require('../matching/computeMatch');

const getMatch = asyncHandler(async (req, res) => {
  const result = await computeMatch(req.params.poNumber);
  res.json(result);
});

module.exports = { getMatch };
