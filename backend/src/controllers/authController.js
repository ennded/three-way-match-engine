const { asyncHandler } = require('../utils/asyncHandler');
const { API_TOKEN } = require('../config/env');

// No real identity provider — this is a static bearer token per the assignment spec.
const login = asyncHandler(async (req, res) => {
  res.json({ token: API_TOKEN });
});

module.exports = { login };
