const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const { ROLES, COMPLAINT_STATUSES, PRIORITIES } = require('../constants/domain');
const {
  User,
  Kebele,
  Category,
  Department,
  Complaint,
  ComplaintUpdate,
  SystemSetting,
} = require('../models');
const {
  SAMPLE_KEBELES,
  DEFAULT_CATEGORIES,
  DEFAULT_SYSTEM_SETTINGS,
} = require('./seedFixtures');

async function seedDatabase({ quiet = false } = {}) {
  if (env.isProduction) {
    throw new Error('Development seed script must never run in production.');
  }

  const log = (...args) => {
    if (!quiet) console.log('[Seed]', ...args);
  };

  // 1. Seed sample Kebeles (Kebele 01 .. Kebele 08)
  const kebeleDocs = await Promise.all(
    SAMPLE_KEBELES.map((item) =>
      Kebele.findOneAndUpdate(
        { code: item.code },
        { $setOnInsert: item },
        { upsert: true, returnDocument: 'after' }
      )
    )
  );
  const kebeleMap = Object.fromEntries(kebeleDocs.map((doc) => [doc.code, doc]));
  log(`Ensured ${Object.keys(kebeleMap).length} sample Kebeles (Kebele 01 - Kebele 08).`);

  // 2. Seed baseline categories
  const categoryDocs = await Promise.all(
    DEFAULT_CATEGORIES.map((item) =>
      Category.findOneAndUpdate(
        { slug: item.slug },
        { $setOnInsert: item },
        { upsert: true, returnDocument: 'after' }
      )
    )
  );
  const categoryMap = Object.fromEntries(categoryDocs.map((doc) => [doc.slug, doc]));
  log(`Ensured ${Object.keys(categoryMap).length} complaint categories.`);

  // 3. Seed system settings
  await Promise.all(
    DEFAULT_SYSTEM_SETTINGS.map((setting) =>
      SystemSetting.findOneAndUpdate(
        { key: setting.key },
        { $setOnInsert: setting },
        { upsert: true, returnDocument: 'after' }
      )
    )
  );
  log('Ensured default system settings.');

  // 4. Seed sample departments
  const sampleDepartments = [
    {
      name: 'Kebele 01 Infrastructure & Roads Unit (Sample)',
      code: 'DEPT-K01-ROADS',
      description: 'Sample Kebele-level unit handling roads and public infrastructure.',
      categoryIds: [
        categoryMap.roads._id,
        categoryMap['public-infrastructure']._id,
      ],
      kebeleId: kebeleMap['KEBELE-01']._id,
      scope: 'kebele',
      isActive: true,
      isSampleFixture: true,
    },
    {
      name: 'Kebele 02 Water & Sanitation Unit (Sample)',
      code: 'DEPT-K02-WATER',
      description: 'Sample Kebele-level unit handling water and sanitation.',
      categoryIds: [categoryMap.water._id, categoryMap.sanitation._id],
      kebeleId: kebeleMap['KEBELE-02']._id,
      scope: 'kebele',
      isActive: true,
      isSampleFixture: true,
    },
    {
      name: 'Shashemene City Utilities & Coordination Office (Sample)',
      code: 'DEPT-CITY-COORD',
      description: 'Sample citywide coordination unit for escalated cases.',
      categoryIds: [
        categoryMap.electricity._id,
        categoryMap.water._id,
        categoryMap['internet-wifi']._id,
      ],
      kebeleId: null,
      scope: 'city',
      isActive: true,
      isSampleFixture: true,
    },
  ];

  const deptDocs = await Promise.all(
    sampleDepartments.map((dept) =>
      Department.findOneAndUpdate(
        { code: dept.code },
        { $setOnInsert: dept },
        { upsert: true, returnDocument: 'after' }
      )
    )
  );
  const deptMap = Object.fromEntries(deptDocs.map((doc) => [doc.code, doc]));
  log(`Ensured ${Object.keys(deptMap).length} sample departments.`);

  // 5. Seed clearly labelled test accounts for all 5 roles
  const devPassword = process.env.DEV_SEED_PASSWORD || 'DevPass123!';
  const passwordHash = await bcrypt.hash(devPassword, env.isTest ? 8 : 10);

  const sampleUsers = [
    {
      fullName: 'Abebe Bekele (Sample Citizen K01)',
      email: 'citizen.k01@sscrcms.local',
      phone: '+251911000001',
      role: ROLES.CITIZEN,
      kebeleId: kebeleMap['KEBELE-01']._id,
      kebeleIds: [kebeleMap['KEBELE-01']._id],
      emailVerified: true,
      isSampleFixture: true,
    },
    {
      fullName: 'Chaltu Gemechu (Sample Citizen K02)',
      email: 'citizen.k02@sscrcms.local',
      phone: '+251911000002',
      role: ROLES.CITIZEN,
      kebeleId: kebeleMap['KEBELE-02']._id,
      kebeleIds: [kebeleMap['KEBELE-02']._id],
      emailVerified: true,
      isSampleFixture: true,
    },
    {
      fullName: 'Kebele 01 Admin (Sample)',
      email: 'kebele01.admin@sscrcms.local',
      phone: '+251911000101',
      role: ROLES.KEBELE_ADMIN,
      kebeleId: kebeleMap['KEBELE-01']._id,
      kebeleIds: [kebeleMap['KEBELE-01']._id],
      emailVerified: true,
      isSampleFixture: true,
    },
    {
      fullName: 'Kebele 02 Admin (Sample)',
      email: 'kebele02.admin@sscrcms.local',
      phone: '+251911000102',
      role: ROLES.KEBELE_ADMIN,
      kebeleId: kebeleMap['KEBELE-02']._id,
      kebeleIds: [kebeleMap['KEBELE-02']._id],
      emailVerified: true,
      isSampleFixture: true,
    },
    {
      fullName: 'Roads Officer (Sample)',
      email: 'officer.roads@sscrcms.local',
      phone: '+251911000201',
      role: ROLES.DEPARTMENT_OFFICER,
      kebeleId: kebeleMap['KEBELE-01']._id,
      kebeleIds: [kebeleMap['KEBELE-01']._id],
      departmentId: deptMap['DEPT-K01-ROADS']._id,
      emailVerified: true,
      isSampleFixture: true,
    },
    {
      fullName: 'City Administrator (Sample)',
      email: 'city.admin@sscrcms.local',
      phone: '+251911000301',
      role: ROLES.CITY_ADMIN,
      kebeleId: null,
      kebeleIds: [],
      emailVerified: true,
      isSampleFixture: true,
    },
    {
      fullName: 'System Administrator (Sample)',
      email: 'system.admin@sscrcms.local',
      phone: '+251911000401',
      role: ROLES.SYSTEM_ADMIN,
      kebeleId: null,
      kebeleIds: [],
      emailVerified: true,
      isSampleFixture: true,
    },
  ];

  const userMap = {};
  for (const userSpec of sampleUsers) {
    let user = await User.findOne({ email: userSpec.email });
    if (!user) {
      user = await User.create({
        ...userSpec,
        passwordHash,
      });
    }
    userMap[userSpec.email] = user;
  }

  // Link Kebele adminUserIds for convenience
  await Kebele.updateOne(
    { _id: kebeleMap['KEBELE-01']._id },
    { $addToSet: { adminUserIds: userMap['kebele01.admin@sscrcms.local']._id } }
  );
  await Kebele.updateOne(
    { _id: kebeleMap['KEBELE-02']._id },
    { $addToSet: { adminUserIds: userMap['kebele02.admin@sscrcms.local']._id } }
  );

  log('Ensured sample dev accounts (domain: @sscrcms.local).');

  // 6. Seed sample complaints if collection is empty
  const existingComplaints = await Complaint.countDocuments();
  if (existingComplaints === 0) {
    const c1 = await Complaint.create({
      complaintNumber: 'SHS-2026-DEV001',
      citizenId: userMap['citizen.k01@sscrcms.local']._id,
      title: 'Streetlight outage near Kebele 01 market road (Sample)',
      description:
        'Three consecutive streetlights have been out for four nights along the main intersection.',
      categoryId: categoryMap.electricity._id,
      kebeleId: kebeleMap['KEBELE-01']._id,
      address: 'Kebele 01, Main Market Junction',
      priority: PRIORITIES.HIGH,
      status: COMPLAINT_STATUSES.SUBMITTED,
      isSampleFixture: true,
    });
    await ComplaintUpdate.create({
      complaintId: c1._id,
      actorId: userMap['citizen.k01@sscrcms.local']._id,
      previousStatus: null,
      newStatus: COMPLAINT_STATUSES.SUBMITTED,
      comment: 'Sample fixture complaint created.',
      isInternal: false,
    });

    const c2 = await Complaint.create({
      complaintNumber: 'SHS-2026-DEV002',
      citizenId: userMap['citizen.k02@sscrcms.local']._id,
      title: 'Leaking public water line in Kebele 02 (Sample)',
      description:
        'Continuous water pipe leakage at the corner tap causing muddy pooling near pedestrian walkway.',
      categoryId: categoryMap.water._id,
      kebeleId: kebeleMap['KEBELE-02']._id,
      address: 'Kebele 02, Neighborhood Tap #4',
      priority: PRIORITIES.HIGH,
      status: COMPLAINT_STATUSES.UNDER_REVIEW,
      isSampleFixture: true,
    });
    await ComplaintUpdate.create({
      complaintId: c2._id,
      actorId: userMap['citizen.k02@sscrcms.local']._id,
      previousStatus: null,
      newStatus: COMPLAINT_STATUSES.SUBMITTED,
      comment: 'Sample fixture complaint created.',
      isInternal: false,
    });
    await ComplaintUpdate.create({
      complaintId: c2._id,
      actorId: userMap['kebele02.admin@sscrcms.local']._id,
      previousStatus: COMPLAINT_STATUSES.SUBMITTED,
      newStatus: COMPLAINT_STATUSES.UNDER_REVIEW,
      comment: 'Kebele 02 administrator started initial review.',
      isInternal: false,
    });

    log('Seeded 2 sample complaints (SHS-2026-DEV001, SHS-2026-DEV002).');
  }

  return { kebeleMap, categoryMap, deptMap, userMap };
}

if (require.main === module) {
  connectDatabase(env.MONGODB_URI)
    .then(() => seedDatabase())
    .then(() => disconnectDatabase())
    .then(() => {
      console.log('[Seed] Complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
};
