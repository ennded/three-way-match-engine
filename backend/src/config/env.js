require('dotenv').config();

const env = {
  PORT: process.env.PORT || 4100,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27018/three_way_match',
  API_TOKEN: process.env.API_TOKEN || 'dev-local-token',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
};

module.exports = env;
