const mongoose = require('mongoose');
const { MONGODB_URI } = require('../config/env');

async function connectDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(MONGODB_URI);
  return mongoose.connection;
}

module.exports = { connectDb };
