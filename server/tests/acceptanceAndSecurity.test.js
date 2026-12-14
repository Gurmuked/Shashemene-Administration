import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

import createApp from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { seedDatabase } from '../src/seeds/seedDev.js';
import { AuditLog, Complaint } from '../src/models/index.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/shashemene_citizen_reporting_test';

describe('Phase 7 Security Hardening & SRS §14.2 Acceptance Verification', () => {
  const app = createApp();
  let seeded;

  beforeAll(async () => {
    await connectDatabase(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
    seeded = await seedDatabase({ quiet: true });
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('blocks cross-origin cookie-authenticated state mutations (CSRF origin check)', async () => {
    const citizenAgent = request.agent(app);
    await citizenAgent.post('/api/v1/auth/login').send({
      identifier: 'citizen.k01@sscrcms.local',
      password: 'DevPass123!',
    });

    const csrfAttempt = await citizenAgent
      .post('/api/v1/complaints')
      .set('Origin', 'https://evil-attacker.example.com')
      .send({
        title: 'CSRF forged complaint',
        description: 'Should be rejected by server origin validation.',
        categoryId: String(seeded.categoryMap.roads._id),
        kebeleId: String(seeded.kebeleMap['KEBELE-01']._id),
        address: 'Kebele 01',
      });

    expect(csrfAttempt.status).toBe(403);
    expect(csrfAttempt.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');
  });

  it('prevents operator injection and validates route parameter ObjectIds cleanly', async () => {
    const citizenAgent = request.agent(app);

    const injectionLogin = await citizenAgent.post('/api/v1/auth/login').send({
      identifier: { $ne: null },
      password: { $ne: null },
    });
    expect(injectionLogin.status).toBe(400);
    expect(injectionLogin.body.error.code).toBe('VALIDATION_ERROR');

    await citizenAgent.post('/api/v1/auth/login').send({
      identifier: 'citizen.k01@sscrcms.local',
      password: 'DevPass123!',
    });

    const badIdRes = await citizenAgent.get('/api/v1/complaints/not-an-objectid');
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('prevents Kebele admin from bypassing scope via request body fields and verifies audit logging', async () => {
    const k1Admin = request.agent(app);
    await k1Admin.post('/api/v1/auth/login').send({
      identifier: 'kebele01.admin@sscrcms.local',
      password: 'DevPass123!',
    });

    const k2Complaint = await Complaint.findOne({ complaintNumber: 'SHS-2026-DEV002' });
    const k1Officer = seeded.userMap['officer.roads@sscrcms.local'];

    // Attempt to assign Kebele 02 complaint by injecting Kebele 01 kebeleId in body
    const bodyTamper = await k1Admin
      .post(`/api/v1/complaints/${k2Complaint._id}/assign`)
      .send({
        kebeleId: String(seeded.kebeleMap['KEBELE-01']._id),
        assignedTo: String(k1Officer._id),
        notes: 'Cross-Kebele tampering attempt',
      });

    expect(bodyTamper.status).toBe(403);
    expect(bodyTamper.body.error.code).toBe('KEBELE_SCOPE_DENIED');

    const logs = await AuditLog.find({ action: 'auth.login' }).lean();
    expect(logs.length).toBeGreaterThanOrEqual(1);
    for (const log of logs) {
      expect(log.metadata?.password).toBeUndefined();
      expect(log.metadata?.passwordHash).toBeUndefined();
    }
  });
});
