const mongoose = require('mongoose');
const config = require('./config');
const app = require('./app');

async function start() {
  if (!config.mongoUri || !config.jwtSecret) {
    console.error('Missing MONGO_URI or JWT_SECRET. Copy .env.example to .env and fill it in.');
    process.exit(1);
  }
  await mongoose.connect(config.mongoUri);
  console.log('Connected to MongoDB');
  app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));
}

start().catch((err) => {
  console.error('Could not start the server:', err.message);
  process.exit(1);
});
