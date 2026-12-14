import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';

import createApp from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { seedDatabase } from '../src/seeds/seedDev.js';
import { Complaint, Notification } from '../src/models/index.js';
import { LOCAL_UPLOAD_ROOT } from '../src/services/storageService.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/shashemene_citizen_reporting_test';

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

describe('Phase 4 Kebele & Department Officer Workflows', () => {
  const app = createApp();
  let seeded;
  const createdStorageKeys = [];

  beforeAll(async () => {
    await connectDatabase(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
    seeded = await seedDatabase({ quiet: true });
  });

  afterAll(async () => {
    for (const key of createdStorageKeys) {
      await fs.unlink(path.resolve(LOCAL_UPLOAD_ROOT, path.basename(key))).catch(() => {});
    }
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('enforces Kebele scope isolation across review, assignment, officer management, and department management', async () => {
    const k1Admin = request.agent(app);
    await k1Admin.post('/api/v1/auth/login').send({
      identifier: 'kebele01.admin@sscrcms.local',
      password: 'DevPass123!',
    });

    const k2Complaint = await Complaint.findOne({ complaintNumber: 'SHS-2026-DEV002' });
    expect(k2Complaint).toBeTruthy();

    // Cross-Kebele review, assign, status, escalate attempts must fail with 403
    const crossReview = await k1Admin
      .post(`/api/v1/complaints/${k2Complaint._id}/review`)
      .send({ decision: 'accept' });
    expect(crossReview.status).toBe(403);
    expect(crossReview.body.error.code).toBe('KEBELE_SCOPE_DENIED');

    const crossEscalate = await k1Admin
      .post(`/api/v1/complaints/${k2Complaint._id}/escalate`)
      .send({ reason: 'Cross Kebele escalation attempt' });
    expect(crossEscalate.status).toBe(403);

    const crossDashboard = await k1Admin.get(
      `/api/v1/kebele/dashboard?kebeleId=${seeded.kebeleMap['KEBELE-02']._id}`
    );
    expect(crossDashboard.status).toBe(403);

    // Kebele 01 admin cannot create department or officer inside Kebele 02
    const crossDept = await k1Admin.post('/api/v1/kebele/departments').send({
      name: 'Unauthorized K02 Dept',
      kebeleId: String(seeded.kebeleMap['KEBELE-02']._id),
    });
    expect(crossDept.status).toBe(403);

    const crossOfficer = await k1Admin.post('/api/v1/kebele/officers').send({
      fullName: 'Unauthorized Officer',
      email: 'bad.officer@sscrcms.local',
      kebeleId: String(seeded.kebeleMap['KEBELE-02']._id),
      password: 'Password123',
    });
    expect(crossOfficer.status).toBe(403);
  });

  it('executes full Kebele review -> department/officer assignment -> officer progress + evidence -> resolution -> reopen approval -> escalation + CSV report', async () => {
    const citizen1 = request.agent(app);
    const k1Admin = request.agent(app);
    const officer = request.agent(app);

    await Promise.all([
      citizen1
        .post('/api/v1/auth/login')
        .send({ identifier: 'citizen.k01@sscrcms.local', password: 'DevPass123!' }),
      k1Admin
        .post('/api/v1/auth/login')
        .send({ identifier: 'kebele01.admin@sscrcms.local', password: 'DevPass123!' }),
      officer
        .post('/api/v1/auth/login')
        .send({ identifier: 'officer.roads@sscrcms.local', password: 'DevPass123!' }),
    ]);

    // 1. Kebele creates a Kebele department and a new officer
    const deptRes = await k1Admin.post('/api/v1/kebele/departments').send({
      name: 'Kebele 01 Electrical Liaison',
      categoryIds: [String(seeded.categoryMap.electricity._id)],
    });
    expect(deptRes.status).toBe(201);
    const deptId = deptRes.body.data.department._id;

    const newOfficerRes = await k1Admin.post('/api/v1/kebele/officers').send({
      fullName: 'Kebele 01 Field Officer',
      email: 'k01.field@sscrcms.local',
      departmentId: deptId,
      password: 'OfficerPass123',
    });
    expect(newOfficerRes.status).toBe(201);

    // 2. Citizen submits a new complaint in Kebele 01
    const submitRes = await citizen1.post('/api/v1/complaints').send({
      title: 'Damaged streetlight transformer box on Kebele 01 avenue',
      description: 'Transformer cover door is open and sparking during rain.',
      categoryId: String(seeded.categoryMap.electricity._id),
      kebeleId: String(seeded.kebeleMap['KEBELE-01']._id),
      address: 'Kebele 01, Avenue 3',
      priority: 'high',
    });
    expect(submitRes.status).toBe(201);
    const complaintId = submitRes.body.data.complaint._id;
    const complaintNumber = submitRes.body.data.complaintNumber;

    // 3. Kebele Admin reviews -> request info without comment fails -> accept succeeds
    const badReqInfo = await k1Admin
      .post(`/api/v1/complaints/${complaintId}/review`)
      .send({ decision: 'request_info', comment: 'ok' });
    expect(badReqInfo.status).toBe(400);

    const acceptRes = await k1Admin
      .post(`/api/v1/complaints/${complaintId}/review`)
      .send({ decision: 'accept', comment: 'Verified hazardous streetlight junction.' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.complaint.status).toBe('accepted');

    // 4. Assign to seeded Roads Officer
    const officerId = String(seeded.userMap['officer.roads@sscrcms.local']._id);
    const assignRes = await k1Admin
      .post(`/api/v1/complaints/${complaintId}/assign`)
      .send({
        departmentId: deptId,
        assignedTo: officerId,
        notes: 'Inspect and isolate hazard immediately.',
      });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.complaint.status).toBe('assigned');

    // 5. Officer views dashboard, updates to in_progress, then recommends resolution with evidence
    const officerDash = await officer.get('/api/v1/officer/dashboard');
    expect(officerDash.status).toBe(200);
    expect(officerDash.body.data.counts.assigned).toBeGreaterThanOrEqual(1);

    const startRes = await officer
      .post(`/api/v1/complaints/${complaintId}/status`)
      .send({
        status: 'in_progress',
        comment: 'Field crew arrived on site and shut off damaged breaker.',
      });
    expect(startRes.status).toBe(200);
    expect(startRes.body.data.complaint.status).toBe('in_progress');

    const recommendRes = await officer
      .post(`/api/v1/complaints/${complaintId}/status`)
      .field('recommendResolution', 'true')
      .field('comment', 'Replaced latch and secured weatherproof cover.')
      .attach('attachments', VALID_PNG_BUFFER, {
        filename: 'repaired.png',
        contentType: 'image/png',
      });
    expect(recommendRes.status).toBe(200);
    expect(recommendRes.body.data.complaint.resolutionRecommendedAt).toBeTruthy();
    createdStorageKeys.push(
      recommendRes.body.data.complaint.attachments[0].storageKey
    );

    // Officer cannot directly mark complaint resolved
    const officerResolveAttempt = await officer
      .post(`/api/v1/complaints/${complaintId}/status`)
      .send({ status: 'resolved', comment: 'Trying direct resolve' });
    expect(officerResolveAttempt.status).toBe(403);

    // 6. Kebele Admin marks resolved -> citizen requests reopen -> Kebele Admin approves reopen
    const resolveRes = await k1Admin
      .post(`/api/v1/complaints/${complaintId}/status`)
      .send({
        status: 'resolved',
        comment: 'Verified officer evidence and confirmed streetlight works safely.',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.complaint.status).toBe('resolved');

    const reopenReq = await citizen1
      .post(`/api/v1/complaints/${complaintId}/reopen`)
      .send({ reason: 'Light went off again the same night at 11 PM.' });
    expect(reopenReq.status).toBe(200);

    const approveReopen = await k1Admin
      .post(`/api/v1/complaints/${complaintId}/review`)
      .send({ decision: 'approve_reopen', comment: 'Reopened for transformer utility check.' });
    expect(approveReopen.status).toBe(200);
    expect(approveReopen.body.data.complaint.status).toBe('reopened');

    // 7. Kebele Admin escalates to City Administration -> notifies City Admin
    const escalateRes = await k1Admin
      .post(`/api/v1/complaints/${complaintId}/escalate`)
      .send({ reason: 'Requires Ethiopian Electric Utility high-voltage crew coordination.' });
    expect(escalateRes.status).toBe(200);
    expect(escalateRes.body.data.complaint.status).toBe('escalated');

    const cityNotif = await Notification.findOne({
      userId: seeded.userMap['city.admin@sscrcms.local']._id,
      complaintId,
      type: 'complaint_escalated',
    });
    expect(cityNotif).toBeTruthy();

    // 8. Kebele dashboard, escalations, and PII-safe CSV report
    const [dashRes, escRes, csvRes] = await Promise.all([
      k1Admin.get('/api/v1/kebele/dashboard'),
      k1Admin.get('/api/v1/kebele/escalations'),
      k1Admin.get('/api/v1/kebele/reports?format=csv'),
    ]);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.totalComplaints).toBeGreaterThanOrEqual(2);
    expect(escRes.status).toBe(200);
    expect(escRes.body.data.complaints.some((c) => c.complaintNumber === complaintNumber)).toBe(true);

    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain(complaintNumber);
    expect(csvRes.text).not.toContain('citizen.k01@sscrcms.local');
    expect(csvRes.text).not.toContain('+251911000001');
  });

  it('requires a reason when rejecting a complaint', async () => {
    const k1Admin = request.agent(app);
    await k1Admin.post('/api/v1/auth/login').send({
      identifier: 'kebele01.admin@sscrcms.local',
      password: 'DevPass123!',
    });

    const dev1 = await Complaint.findOne({ complaintNumber: 'SHS-2026-DEV001' });

    const missingReason = await k1Admin
      .post(`/api/v1/complaints/${dev1._id}/review`)
      .send({ decision: 'reject', reason: '' });
    expect(missingReason.status).toBe(400);

    const validReject = await k1Admin
      .post(`/api/v1/complaints/${dev1._id}/review`)
      .send({
        decision: 'reject',
        reason: 'Reported pole belongs to private compound outside public lighting grid.',
      });
    expect(validReject.status).toBe(200);
    expect(validReject.body.data.complaint.status).toBe('rejected');
    expect(validReject.body.data.complaint.rejectionReason).toContain('private compound');
  });
});
