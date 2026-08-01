const app = require('./app');
const { connectDb } = require('./db/connect');
const { PORT } = require('./config/env');

async function start() {
  await connectDb();
  app.listen(PORT, () => {
    console.log(`Three-way match engine API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
