const path = require('path');

const serverDir = path.resolve(__dirname, '../server');
const mongoose = require(path.join(serverDir, 'node_modules/mongoose'));
const { connectDatabase, disconnectDatabase } = require(
  path.join(serverDir, 'src/config/db')
);
const { seedDatabase } = require(path.join(serverDir, 'src/seeds/seedDev'));

const E2E_MONGO_URI =
  process.env.E2E_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/shashemene_citizen_reporting_e2e';

module.exports = async function globalSetup() {
  await connectDatabase(E2E_MONGO_URI);
  await mongoose.connection.dropDatabase();
  await seedDatabase({ quiet: true });
  await disconnectDatabase();

  return async function globalTeardown() {
    await connectDatabase(E2E_MONGO_URI);
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  };
};
