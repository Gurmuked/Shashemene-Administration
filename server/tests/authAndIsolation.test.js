import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

import createApp from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { seedDatabase } from '../src/seeds/seedDev.js';
import {
  User,
  Kebele,
  Category,
  Complaint,
  ComplaintUpdate,
  AuditLog,
} from '../src/models/index.js';
import { clearTestOutbox, getTestOutbox } from '../src/services/emailService.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/shashemene_citizen_reporting_test';

describe('Phase 2 Models, Auth, RBAC & Scope Isolation', () => {
  const app = createApp();
  let seeded;

  beforeAll(async () => {
    await connectDatabase(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
    seeded = await seedDatabase({ quiet: true });
  });

  beforeEach(() => {
    clearTestOutbox();
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('lists Kebele 01..08 and 7 baseline categories from MongoDB', async () => {
    const [kebeleRes, categoryRes] = await Promise.all([
      request(app).get('/api/v1/kebeles'),
      request(app).get('/api/v1/categories'),
    ]);

    expect(kebeleRes.status).toBe(200);
    expect(kebeleRes.body.data.kebeles).toHaveLength(8);
    expect(kebeleRes.body.data.kebeles[0].name).toBe('Kebele 01');
    expect(kebeleRes.body.data.kebeles[7].name).toBe('Kebele 08');

    expect(categoryRes.status).toBe(200);
    expect(categoryRes.body.data.categories).toHaveLength(7);
  });

  it('enforces citizen role on registration and rejects privilege elevation', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Test Resident',
        email: 'new.resident@example.com',
        phone: '+251911999001',
        kebeleCode: 'KEBELE-03',
        password: 'Password123',
        role: 'city_admin',
        isActive: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('citizen');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.kebeleId.code).toBe('KEBELE-03');
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'].some((c) => c.startsWith('accessToken='))).toBe(true);
    expect(res.headers['set-cookie'].some((c) => c.includes('HttpOnly'))).toBe(true);

    // Duplicate registration should fail cleanly
    const dupRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Duplicate User',
        email: 'NEW.RESIDENT@example.com',
        kebeleCode: 'KEBELE-03',
        password: 'Password123',
      });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('DUPLICATE_ACCOUNT');
  });

  it('supports login, me, refresh rotation, logout revocation, and password reset', async () => {
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Reset Flow Citizen',
        email: 'reset.flow@example.com',
        phone: '+251911888001',
        kebeleCode: 'KEBELE-01',
        password: 'InitialPassword1',
      });
    expect(regRes.status).toBe(201);

    const agent = request.agent(app);

    const loginRes = await agent.post('/api/v1/auth/login').send({
      identifier: 'reset.flow@example.com',
      password: 'InitialPassword1',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('citizen');

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('reset.flow@example.com');

    const refreshRes = await agent.post('/api/v1/auth/refresh');
    expect(refreshRes.status).toBe(200);

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const postLogoutMe = await agent.get('/api/v1/auth/me');
    expect(postLogoutMe.status).toBe(401);

    // Forgot & reset password without leaking token in HTTP response
    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ identifier: 'reset.flow@example.com' });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.data).toBeNull();

    const outbox = getTestOutbox();
    expect(outbox).toHaveLength(1);
    const resetToken = outbox[0].meta.resetToken;

    const resetRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword: 'NewPassword456' });
    expect(resetRes.status).toBe(200);

    const oldPassLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'reset.flow@example.com', password: 'InitialPassword1' });
    expect(oldPassLogin.status).toBe(401);

    const newPassLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'reset.flow@example.com', password: 'NewPassword456' });
    expect(newPassLogin.status).toBe(200);
  });

  it('prevents a citizen from accessing another citizen private complaint', async () => {
    const citizen1 = request.agent(app);
    const citizen2 = request.agent(app);

    await citizen1.post('/api/v1/auth/login').send({
      identifier: 'citizen.k01@sscrcms.local',
      password: 'DevPass123!',
    });
    await citizen2.post('/api/v1/auth/login').send({
      identifier: 'citizen.k02@sscrcms.local',
      password: 'DevPass123!',
    });

    const createRes = await citizen1.post('/api/v1/complaints').send({
      title: 'Private household meter damage at gate',
      description: 'Electrical service line bracket near gate came loose this morning.',
      categoryId: String(seeded.categoryMap.electricity._id),
      kebeleId: String(seeded.kebeleMap['KEBELE-01']._id),
      address: 'Kebele 01, Block B, House 14',
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.complaintNumber).toMatch(/^SHS-\d{4}-[A-Z0-9]{6}$/);
    const createdId = createRes.body.data.complaint._id;

    // Citizen 1 can see their own complaint
    const ownList = await citizen1.get('/api/v1/complaints/my');
    expect(ownList.status).toBe(200);
    expect(ownList.body.data.complaints.some((c) => c._id === createdId)).toBe(true);

    // Citizen 2 cannot list or fetch Citizen 1's complaint
    const otherList = await citizen2.get('/api/v1/complaints/my');
    expect(otherList.status).toBe(200);
    expect(otherList.body.data.complaints.some((c) => c._id === createdId)).toBe(false);

    const otherDetail = await citizen2.get(`/api/v1/complaints/${createdId}`);
    expect(otherDetail.status).toBe(403);
    expect(otherDetail.body.error.code).toBe('FORBIDDEN');

    // Citizen cannot call staff-only list endpoint
    const staffListAttempt = await citizen2.get('/api/v1/complaints');
    expect(staffListAttempt.status).toBe(403);
  });

  it('prevents a Kebele admin from accessing another Kebele complaints or changing own Kebele scope', async () => {
    const kebele1Agent = request.agent(app);
    await kebele1Agent.post('/api/v1/auth/login').send({
      identifier: 'kebele01.admin@sscrcms.local',
      password: 'DevPass123!',
    });

    const kebele01Id = String(seeded.kebeleMap['KEBELE-01']._id);
    const kebele02Id = String(seeded.kebeleMap['KEBELE-02']._id);

    // Kebele 01 admin list includes only Kebele 01 records
    const listRes = await kebele1Agent.get('/api/v1/complaints');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.complaints.length).toBeGreaterThanOrEqual(1);
    for (const c of listRes.body.data.complaints) {
      expect(String(c.kebeleId._id)).toBe(kebele01Id);
    }

    // Attempt to query Kebele 02 via URL query parameter is rejected
    const crossQueryRes = await kebele1Agent.get(
      `/api/v1/complaints?kebeleId=${kebele02Id}`
    );
    expect(crossQueryRes.status).toBe(403);
    expect(crossQueryRes.body.error.code).toBe('KEBELE_SCOPE_DENIED');

    // Attempt to directly fetch a Kebele 02 complaint by ID is rejected
    const k2Complaint = await Complaint.findOne({ kebeleId: kebele02Id });
    expect(k2Complaint).toBeTruthy();

    const crossDetailRes = await kebele1Agent.get(
      `/api/v1/complaints/${k2Complaint._id}`
    );
    expect(crossDetailRes.status).toBe(403);
    expect(crossDetailRes.body.error.code).toBe('KEBELE_SCOPE_DENIED');

    // Kebele admin cannot self-edit Kebele scope via profile endpoint
    const selfScopeAttempt = await kebele1Agent
      .patch('/api/v1/auth/me')
      .send({ kebeleId: kebele02Id });
    expect(selfScopeAttempt.status).toBe(403);
    expect(selfScopeAttempt.body.error.code).toBe('KEBELE_SCOPE_SELF_EDIT_FORBIDDEN');
  });

  it('enforces officer assignment scope, citywide oversight, system admin restriction, and append-only history', async () => {
    const k1Complaint = await Complaint.findOne({
      complaintNumber: 'SHS-2026-DEV001',
    });
    const k2Complaint = await Complaint.findOne({
      complaintNumber: 'SHS-2026-DEV002',
    });

    // Assign DEV001 to Roads Officer for isolation test
    k1Complaint.assignedTo = seeded.userMap['officer.roads@sscrcms.local']._id;
    await k1Complaint.save();

    const officerAgent = request.agent(app);
    await officerAgent.post('/api/v1/auth/login').send({
      identifier: 'officer.roads@sscrcms.local',
      password: 'DevPass123!',
    });

    const officerList = await officerAgent.get('/api/v1/complaints');
    expect(officerList.status).toBe(200);
    expect(officerList.body.data.complaints).toHaveLength(1);
    expect(officerList.body.data.complaints[0].complaintNumber).toBe('SHS-2026-DEV001');

    const unassignedAccess = await officerAgent.get(
      `/api/v1/complaints/${k2Complaint._id}`
    );
    expect(unassignedAccess.status).toBe(403);

    // City Admin has citywide visibility across Kebeles
    const cityAgent = request.agent(app);
    await cityAgent.post('/api/v1/auth/login').send({
      identifier: 'city.admin@sscrcms.local',
      password: 'DevPass123!',
    });
    const cityList = await cityAgent.get('/api/v1/complaints');
    expect(cityList.status).toBe(200);
    const numbers = cityList.body.data.complaints.map((c) => c.complaintNumber);
    expect(numbers).toContain('SHS-2026-DEV001');
    expect(numbers).toContain('SHS-2026-DEV002');

    // System Admin cannot directly access complaint records
    const sysAgent = request.agent(app);
    await sysAgent.post('/api/v1/auth/login').send({
      identifier: 'system.admin@sscrcms.local',
      password: 'DevPass123!',
    });
    const sysComplaints = await sysAgent.get('/api/v1/complaints');
    expect(sysComplaints.status).toBe(403);

    // Append-only collections reject updates/deletes
    await expect(
      ComplaintUpdate.updateOne({}, { $set: { comment: 'Tampered' } })
    ).rejects.toThrow(/append-only/i);
    await expect(AuditLog.deleteOne({})).rejects.toThrow(/append-only/i);

    // Verify User / Kebele / Category documents exist cleanly
    expect(await User.countDocuments()).toBeGreaterThanOrEqual(7);
    expect(await Kebele.countDocuments()).toBe(8);
    expect(await Category.countDocuments()).toBe(7);
  });
});
