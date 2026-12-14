const http = require('http');
const createApp = require('./app');
const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const { initSocketServer } = require('./config/socket');

async function startServer() {
  await connectDatabase(env.MONGODB_URI);

  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server);

  server.listen(env.PORT, () => {
    console.log(
      `[SSCRCMS] Server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`[SSCRCMS] Received ${signal}. Closing server gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[SSCRCMS] Failed to start server:', err);
  process.exit(1);
});
