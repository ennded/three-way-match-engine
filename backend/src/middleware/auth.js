const { ApiError } = require('../utils/ApiError');
const { API_TOKEN } = require('../config/env');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Missing or malformed Authorization header'));
  }
  if (token !== API_TOKEN) {
    return next(new ApiError(401, 'Invalid token'));
  }
  next();
}

module.exports = { requireAuth };
