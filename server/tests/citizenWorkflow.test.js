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

// Minimal valid 1x1 PNG binary signature
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

describe('Phase 3 Citizen Workflow, Uploads, Tracking, Feedback & Notifications', () => {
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

  it('rejects fake image signatures without creating a partial complaint', async () => {
    const citizenAgent = request.agent(app);
    await citizenAgent.post('/api/v1/auth/login').send({
      identifier: 'citizen.k01@sscrcms.local',
      password: 'DevPass123!',
    });

    const beforeCount = await Complaint.countDocuments();

    const res = await citizenAgent
      .post('/api/v1/complaints')
      .field('title', 'Fake attachment test case')
      .field('description', 'Attempt to upload invalid PNG bytes should be blocked.')
      .field('categoryId', String(seeded.categoryMap.roads._id))
      .field('kebeleId', String(seeded.kebeleMap['KEBELE-01']._id))
      .field('address', 'Kebele 01 Main Street')
      .attach('attachments', Buffer.from('not-a-real-png'), {
        filename: 'spoof.png',
        contentType: 'image/png',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE_SIGNATURE');
    expect(await Complaint.countDocuments()).toBe(beforeCount);
  });

  it('submits complaint with valid image + GeoJSON pin, protects attachment access, and exposes non-personal tracking', async () => {
    const citizen1 = request.agent(app);
    const citizen2 = request.agent(app);
    const kebele1Admin = request.agent(app);
    const kebele2Admin = request.agent(app);

    await Promise.all([
      citizen1
        .post('/api/v1/auth/login')
        .send({ identifier: 'citizen.k01@sscrcms.local', password: 'DevPass123!' }),
      citizen2
        .post('/api/v1/auth/login')
        .send({ identifier: 'citizen.k02@sscrcms.local', password: 'DevPass123!' }),
      kebele1Admin
        .post('/api/v1/auth/login')
        .send({ identifier: 'kebele01.admin@sscrcms.local', password: 'DevPass123!' }),
      kebele2Admin
        .post('/api/v1/auth/login')
        .send({ identifier: 'kebele02.admin@sscrcms.local', password: 'DevPass123!' }),
    ]);

    const createRes = await citizen1
      .post('/api/v1/complaints')
      .field('title', 'Pothole near Kebele 01 primary school')
      .field('description', 'Deep pothole near school entrance collecting stagnant water.')
      .field('categoryId', String(seeded.categoryMap.roads._id))
      .field('kebeleId', String(seeded.kebeleMap['KEBELE-01']._id))
      .field('address', 'Kebele 01, School Road')
      .field(
        'location',
        JSON.stringify({ type: 'Point', coordinates: [38.598, 7.201] })
      )
      .attach('attachments', VALID_PNG_BUFFER, {
        filename: 'pothole.png',
        contentType: 'image/png',
      });

    expect(createRes.status).toBe(201);
    const { complaint, complaintNumber } = createRes.body.data;
    expect(complaint.attachments).toHaveLength(1);
    expect(complaint.location.coordinates).toEqual([38.598, 7.201]);
    createdStorageKeys.push(complaint.attachments[0].storageKey);

    const attachmentId = complaint.attachments[0]._id;
    const downloadUrl = `/api/v1/complaints/${complaint._id}/attachments/${attachmentId}`;

    // Owner and matching Kebele Admin can download attachment
    const ownerFile = await citizen1.get(downloadUrl);
    expect(ownerFile.status).toBe(200);
    expect(ownerFile.headers['content-type']).toBe('image/png');

    const k1File = await kebele1Admin.get(downloadUrl);
    expect(k1File.status).toBe(200);

    // Other citizen & other Kebele Admin are blocked
    const otherCitizenFile = await citizen2.get(downloadUrl);
    expect(otherCitizenFile.status).toBe(403);

    const k2File = await kebele2Admin.get(downloadUrl);
    expect(k2File.status).toBe(403);

    // Public tracking exposes only non-personal fields
    const trackRes = await request(app).get(`/api/v1/complaints/track/${complaintNumber}`);
    expect(trackRes.status).toBe(200);
    const tracking = trackRes.body.data.tracking;
    expect(tracking.complaintNumber).toBe(complaintNumber);
    expect(tracking.status).toBe('submitted');
    expect(tracking.kebele.code).toBe('KEBELE-01');
    expect(tracking.citizenId).toBeUndefined();
    expect(tracking.address).toBeUndefined();
    expect(tracking.attachments).toBeUndefined();

    // Kebele 01 admin received a notification
    const k1Notifs = await kebele1Admin.get('/api/v1/notifications?unreadOnly=true');
    expect(k1Notifs.status).toBe(200);
    expect(
      k1Notifs.body.data.notifications.some((n) => n.title.includes(complaintNumber))
    ).toBe(true);
  });

  it('supports citizen dashboard summary, needs_information reply, feedback, reopening request, and notification isolation', async () => {
    const citizen1 = request.agent(app);
    const citizen2 = request.agent(app);

    await Promise.all([
      citizen1
        .post('/api/v1/auth/login')
        .send({ identifier: 'citizen.k01@sscrcms.local', password: 'DevPass123!' }),
      citizen2
        .post('/api/v1/auth/login')
        .send({ identifier: 'citizen.k02@sscrcms.local', password: 'DevPass123!' }),
    ]);

    const summaryRes = await citizen1.get('/api/v1/complaints/my/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.counts.total).toBeGreaterThanOrEqual(2);

    // Simulate admin asking for more information on a citizen1 complaint
    const complaint = await Complaint.findOne({
      citizenId: seeded.userMap['citizen.k01@sscrcms.local']._id,
    });
    complaint.status = 'needs_information';
    await complaint.save();

    const replyRes = await citizen1
      .patch(`/api/v1/complaints/${complaint._id}`)
      .send({
        address: 'Kebele 01, Main Market Junction, Pole #12',
        comment: 'Added exact pole number #12 near clinic.',
      });
    expect(replyRes.status).toBe(200);
    expect(replyRes.body.data.complaint.status).toBe('under_review');

    // Simulate resolution to test feedback and reopening request
    complaint.status = 'resolved';
    complaint.resolvedAt = new Date();
    await complaint.save();

    const feedbackRes = await citizen1
      .post(`/api/v1/complaints/${complaint._id}/feedback`)
      .send({
        rating: 4,
        resolutionConfirmed: true,
        comment: 'Fixed promptly after follow-up.',
      });
    expect(feedbackRes.status).toBe(201);

    const dupFeedbackRes = await citizen1
      .post(`/api/v1/complaints/${complaint._id}/feedback`)
      .send({ rating: 5, resolutionConfirmed: true });
    expect(dupFeedbackRes.status).toBe(409);

    const reopenRes = await citizen1
      .post(`/api/v1/complaints/${complaint._id}/reopen`)
      .send({ reason: 'Light flickered out again two hours later.' });
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.data.complaint.reopenRequest.status).toBe('pending');

    // Citizen 2 cannot mark Citizen 1 notification read
    const c1Notif = await Notification.create({
      userId: seeded.userMap['citizen.k01@sscrcms.local']._id,
      complaintId: complaint._id,
      type: 'status_changed',
      title: 'Status updated',
      message: 'Your complaint status changed.',
    });

    const otherRead = await citizen2.patch(`/api/v1/notifications/${c1Notif._id}/read`);
    expect(otherRead.status).toBe(403);

    const ownRead = await citizen1.patch(`/api/v1/notifications/${c1Notif._id}/read`);
    expect(ownRead.status).toBe(200);
    expect(ownRead.body.data.notification.isRead).toBe(true);
  });
});
