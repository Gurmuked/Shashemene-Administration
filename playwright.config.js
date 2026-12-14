const { defineConfig } = require('@playwright/test');

const E2E_MONGO_URI =
  process.env.E2E_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/shashemene_citizen_reporting_e2e';

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  retries: 0,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5179',
    channel: 'msedge',
    headless: true,
    trace: 'on-first-retry',
  },
  globalSetup: require.resolve('./e2e/globalSetup.js'),
  webServer: [
    {
      command: 'node server/src/server.js',
      url: 'http://127.0.0.1:5055/api/v1/health',
      reuseExistingServer: false,
      timeout: 30000,
      env: {
        NODE_ENV: 'development',
        PORT: '5055',
        CLIENT_URL: 'http://127.0.0.1:5179',
        MONGODB_URI: E2E_MONGO_URI,
      },
    },
    {
      command: 'npm --prefix frontend run dev -- --port 5179 --host 127.0.0.1',
      url: 'http://127.0.0.1:5179',
      reuseExistingServer: false,
      timeout: 30000,
      env: {
        VITE_DEV_API_PROXY: 'http://127.0.0.1:5055',
      },
    },
  ],
});
