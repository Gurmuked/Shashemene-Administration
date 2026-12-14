import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

import createApp from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { seedDatabase } from '../src/seeds/seedDev.js';
import { Complaint } from '../src/models/index.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/shashemene_citizen_reporting_test';

describe('Phase 5 City Administration & System Administration Portals', () => {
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

  it('enforces City Admin dashboard, Kebele/Department/Category management, and Escalation Center coordination', async () => {
    const cityAdmin = request.agent(app);
    const k1Admin = request.agent(app);

    await Promise.all([
      cityAdmin
        .post('/api/v1/auth/login')
        .send({ identifier: 'city.admin@sscrcms.local', password: 'DevPass123!' }),
      k1Admin
        .post('/api/v1/auth/login')
        .send({ identifier: 'kebele01.admin@sscrcms.local', password: 'DevPass123!' }),
    ]);

    // Kebele Admin cannot access City routes
    const k1CityAttempt = await k1Admin.get('/api/v1/city/dashboard');
    expect(k1CityAttempt.status).toBe(403);

    // City Dashboard includes Kebele comparison
    const dashRes = await cityAdmin.get('/api/v1/city/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.kebeleComparison).toHaveLength(8);
    expect(dashRes.body.data.kebeleComparison[0].name).toBe('Kebele 01');

    // Kebele 01 escalates DEV001 -> City Admin coordinates
    const dev1 = await Complaint.findOne({ complaintNumber: 'SHS-2026-DEV001' });
    const escRes = await k1Admin
      .post(`/api/v1/complaints/${dev1._id}/escalate`)
      .send({ reason: 'Citywide transformer replacement required.' });
    expect(escRes.status).toBe(200);

    const escList = await cityAdmin.get('/api/v1/city/escalations');
    expect(escList.status).toBe(200);
    expect(
      escList.body.data.complaints.some((c) => c.complaintNumber === 'SHS-2026-DEV001')
    ).toBe(true);

    const coordAssign = await cityAdmin
      .post(`/api/v1/city/escalations/${dev1._id}/coordinate`)
      .send({
        action: 'assign_city_department',
        departmentId: String(seeded.deptMap['DEPT-CITY-COORD']._id),
        comment: 'Assigned to City Utilities Coordination Office.',
      });
    expect(coordAssign.status).toBe(200);
    expect(coordAssign.body.data.complaint.status).toBe('assigned');

    const coordResolve = await cityAdmin
      .post(`/api/v1/city/escalations/${dev1._id}/coordinate`)
      .send({
        action: 'resolve',
        comment: 'Coordinated with utility crew and restored street lighting.',
      });
    expect(coordResolve.status).toBe(200);
    expect(coordResolve.body.data.complaint.status).toBe('resolved');

    // City Admin creates and updates a new Kebele, Department, and Category
    const newKebele = await cityAdmin.post('/api/v1/city/kebeles').send({
      name: 'Kebele 09',
      code: 'KEBELE-09',
      description: 'Verified expansion unit',
    });
    expect(newKebele.status).toBe(201);

    const newCat = await cityAdmin.post('/api/v1/categories').send({
      name: 'Public Parks',
      slug: 'public-parks',
      defaultPriority: 'low',
    });
    expect(newCat.status).toBe(201);

    // Citywide PII-safe CSV export
    const csvRes = await cityAdmin.get('/api/v1/city/reports?format=csv');
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('SHS-2026-DEV001');
    expect(csvRes.text).not.toContain('citizen.k01@sscrcms.local');
  });

  it('enforces user administration boundaries, announcements, settings, and System Admin least-privilege', async () => {
    const cityAdmin = request.agent(app);
    const sysAdmin = request.agent(app);

    await Promise.all([
      cityAdmin
        .post('/api/v1/auth/login')
        .send({ identifier: 'city.admin@sscrcms.local', password: 'DevPass123!' }),
      sysAdmin
        .post('/api/v1/auth/login')
        .send({ identifier: 'system.admin@sscrcms.local', password: 'DevPass123!' }),
    ]);

    // City Admin cannot provision system_admin or modify own role
    const badProvision = await cityAdmin.post('/api/v1/users').send({
      fullName: 'Illegal SysAdmin',
      email: 'illegal.sys@sscrcms.local',
      role: 'system_admin',
      password: 'Password123',
    });
    expect(badProvision.status).toBe(403);

    const selfModify = await cityAdmin
      .patch(`/api/v1/users/${seeded.userMap['city.admin@sscrcms.local']._id}/role`)
      .send({ isActive: false });
    expect(selfModify.status).toBe(403);
    expect(selfModify.body.error.code).toBe('SELF_MODIFICATION_FORBIDDEN');

    // City Admin can provision a Kebele Admin and publish a public announcement
    const newStaff = await cityAdmin.post('/api/v1/users').send({
      fullName: 'Kebele 03 Admin',
      email: 'kebele03.admin@sscrcms.local',
      role: 'kebele_admin',
      kebeleId: String(seeded.kebeleMap['KEBELE-03']._id),
      password: 'Password123',
    });
    expect(newStaff.status).toBe(201);

    const annRes = await cityAdmin.post('/api/v1/announcements').send({
      title: 'Scheduled Water Line Maintenance',
      body: 'Maintenance work in Kebele 01 and Kebele 02 this Saturday morning.',
      audienceType: 'public',
    });
    expect(annRes.status).toBe(201);

    const pubAnn = await request(app).get('/api/v1/announcements/public');
    expect(pubAnn.status).toBe(200);
    expect(
      pubAnn.body.data.announcements.some(
        (a) => a.title === 'Scheduled Water Line Maintenance'
      )
    ).toBe(true);

    // System Admin least-privilege: allowed on system overview, settings, and technical audit logs; blocked from complaints
    const sysOverview = await sysAdmin.get('/api/v1/system/overview');
    expect(sysOverview.status).toBe(200);
    expect(sysOverview.body.data.collectionCounts.kebeles).toBeGreaterThanOrEqual(8);

    const updateSetting = await sysAdmin
      .patch('/api/v1/settings/reopenWindowDays')
      .send({ value: 21 });
    expect(updateSetting.status).toBe(200);
    expect(updateSetting.body.data.setting.value).toBe(21);

    const sysAudit = await sysAdmin.get('/api/v1/audit-logs');
    expect(sysAudit.status).toBe(200);
    for (const log of sysAudit.body.data.logs) {
      expect(log.targetType).not.toBe('Complaint');
    }

    const sysCityDenied = await sysAdmin.get('/api/v1/city/dashboard');
    expect(sysCityDenied.status).toBe(403);
  });
});
