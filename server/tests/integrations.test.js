import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import http from 'http';
import mongoose from 'mongoose';
import { io as ioClient } from 'socket.io-client';

import createApp from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { initSocketServer, closeSocketServer } from '../src/config/socket.js';
import { seedDatabase } from '../src/seeds/seedDev.js';
import { createNotifications } from '../src/services/notificationService.js';
import {
  sendSms,
  getSmsTestOutbox,
  clearSmsTestOutbox,
} from '../src/services/smsService.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/shashemene_citizen_reporting_test';

describe('Phase 6 Public Summary, Socket.IO Notifications & Optional SMS Adapter', () => {
  const app = createApp();
  let server;
  let baseUrl;
  let seeded;

  beforeAll(async () => {
    await connectDatabase(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
    seeded = await seedDatabase({ quiet: true });

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await closeSocketServer();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('serves non-personal aggregated public summary counts', async () => {
    const res = await request(app).get('/api/v1/public/summary');

    expect(res.status).toBe(200);
    expect(res.body.data.totalComplaints).toBeGreaterThanOrEqual(2);
    expect(res.body.data.activeKebeles).toBe(8);
    expect(res.body.data.activeCategories).toBe(7);
  });

  it('delivers real-time Socket.IO notification to authenticated user room and rejects unauthenticated sockets', async () => {
    // Unauthenticated socket fails handshake
    await new Promise((resolve) => {
      const badClient = ioClient(baseUrl, {
        transports: ['websocket'],
        reconnection: false,
      });
      badClient.on('connect_error', (err) => {
        expect(err.message).toMatch(/Authentication required/i);
        badClient.disconnect();
        resolve();
      });
    });

    // Authenticate via HTTP login to capture accessToken cookie
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      identifier: 'citizen.k01@sscrcms.local',
      password: 'DevPass123!',
    });
    const cookies = loginRes.headers['set-cookie'];
    const accessCookie = cookies.find((c) => c.startsWith('accessToken=')).split(';')[0];

    let client;
    try {
      const received = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Socket timeout')), 5000);
        client = ioClient(baseUrl, {
          transports: ['websocket'],
          extraHeaders: { Cookie: accessCookie },
          reconnection: false,
        });

        client.on('connect', async () => {
          await createNotifications({
            userIds: [seeded.userMap['citizen.k01@sscrcms.local']._id],
            type: 'status_changed',
            title: 'Live Socket Test',
            message: 'Real-time update delivered cleanly.',
          });
        });

        client.on('notification:new', (payload) => {
          clearTimeout(timeout);
          resolve(payload);
        });

        client.on('connect_error', (err) => {
          clearTimeout(timeout);
          reject(err);
        });
      });

      expect(received.title).toBe('Live Socket Test');
    } finally {
      if (client) client.disconnect();
    }
  });

  it('keeps SMS adapter cleanly disabled/test-boxed until configured', async () => {
    clearSmsTestOutbox();
    const res = await sendSms({
      to: '+251911000001',
      message: 'Sample SMS notification test',
    });
    expect(res.delivered).toBe(false);
    expect(getSmsTestOutbox()).toHaveLength(1);
  });
});
