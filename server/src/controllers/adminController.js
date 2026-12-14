const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../config/env');
const { getDatabaseStatus } = require('../config/db');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { ROLES } = require('../constants/domain');
const {
  Announcement,
  AuditLog,
  Category,
  Complaint,
  Department,
  Kebele,
  SystemSetting,
  User,
} = require('../models');
const {
  assertKebeleScope,
  getEffectiveKebeleIds,
} = require('../services/authorizationService');
const { recordAuditLog } = require('../services/auditService');

// --- Categories ---

async function createCategory(req, res) {
  const { name, slug, description, examples, defaultPriority, routingGuidance } =
    req.body;
  const category = await Category.create({
    name: name.trim(),
    slug: slug.trim().toLowerCase(),
    description,
    examples,
    defaultPriority,
    routingGuidance,
    isActive: true,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'category.created',
    targetType: 'Category',
    targetId: category._id,
    metadata: { slug: category.slug, name: category.name },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created.',
    data: { category },
  });
}

async function updateCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  }

  const { name, description, examples, defaultPriority, routingGuidance, isActive } =
    req.body;
  if (name !== undefined) category.name = name.trim();
  if (description !== undefined) category.description = description;
  if (examples !== undefined) category.examples = examples;
  if (defaultPriority !== undefined) category.defaultPriority = defaultPriority;
  if (routingGuidance !== undefined) category.routingGuidance = routingGuidance;
  if (isActive !== undefined) category.isActive = isActive;

  await category.save();
  await recordAuditLog({
    actorId: req.user._id,
    action: 'category.updated',
    targetType: 'Category',
    targetId: category._id,
    metadata: { slug: category.slug, isActive: category.isActive },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Category updated.',
    data: { category },
  });
}

// --- Users Administration ---

async function listUsers(req, res) {
  const query = req.validated?.query || {};
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.kebeleId) {
    filter.$or = [{ kebeleId: query.kebeleId }, { kebeleIds: query.kebeleId }];
  }
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }
  if (query.search) {
    const safeRegex = new RegExp(
      query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    const searchCondition = [{ fullName: safeRegex }, { email: safeRegex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
      delete filter.$or;
    } else {
      filter.$or = searchCondition;
    }
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .populate('kebeleId', 'name code')
      .populate('kebeleIds', 'name code')
      .populate('departmentId', 'name code scope')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Users retrieved.',
    data: { users: users.map((u) => u.toJSON()) },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function createUserAccount(req, res) {
  const { fullName, email, phone, role, kebeleId, kebeleIds, departmentId, password } =
    req.body;

  if (role === ROLES.SYSTEM_ADMIN && req.user.role !== ROLES.SYSTEM_ADMIN) {
    throw new AppError(
      'Only a System Administrator can provision another System Administrator.',
      403,
      'FORBIDDEN'
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone ? phone.replace(/[\s-]/g, '').trim() : undefined;

  const dupFilter = [{ email: normalizedEmail }];
  if (normalizedPhone) dupFilter.push({ phone: normalizedPhone });
  const existing = await User.findOne({ $or: dupFilter });
  if (existing) {
    throw new AppError(
      'An account with this email or phone already exists.',
      409,
      'DUPLICATE_ACCOUNT'
    );
  }

  const passwordHash = await bcrypt.hash(password, env.isTest ? 8 : 12);
  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
    role,
    kebeleId: kebeleId || (Array.isArray(kebeleIds) ? kebeleIds[0] : null) || null,
    kebeleIds: kebeleIds || (kebeleId ? [kebeleId] : []),
    departmentId: departmentId || null,
    emailVerified: true,
    isActive: true,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'user.created',
    targetType: 'User',
    targetId: user._id,
    metadata: { role: user.role },
    ipAddress: req.ip,
  });

  const populated = await User.findById(user._id)
    .populate('kebeleId', 'name code')
    .populate('kebeleIds', 'name code')
    .populate('departmentId', 'name code scope');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'User account provisioned.',
    data: { user: populated.toJSON() },
  });
}

async function updateUserRoleAndScope(req, res) {
  if (String(req.params.id) === String(req.user._id)) {
    throw new AppError(
      'Administrators cannot modify their own role or active status.',
      403,
      'SELF_MODIFICATION_FORBIDDEN'
    );
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  const { role, kebeleId, kebeleIds, departmentId, isActive } = req.body;
  if (role === ROLES.SYSTEM_ADMIN && req.user.role !== ROLES.SYSTEM_ADMIN) {
    throw new AppError(
      'Only a System Administrator can assign the System Administrator role.',
      403,
      'FORBIDDEN'
    );
  }

  const previousRole = user.role;
  const previousActive = user.isActive;

  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  if (departmentId !== undefined) user.departmentId = departmentId;
  if (kebeleIds !== undefined) {
    user.kebeleIds = kebeleIds;
    user.kebeleId = kebeleIds[0] || null;
  } else if (kebeleId !== undefined) {
    user.kebeleId = kebeleId;
    user.kebeleIds = kebeleId ? [kebeleId] : [];
  }

  await user.save();

  await recordAuditLog({
    actorId: req.user._id,
    action: 'user.role_updated',
    targetType: 'User',
    targetId: user._id,
    metadata: {
      previousRole,
      newRole: user.role,
      previousActive,
      isActive: user.isActive,
    },
    ipAddress: req.ip,
  });

  const populated = await User.findById(user._id)
    .populate('kebeleId', 'name code')
    .populate('kebeleIds', 'name code')
    .populate('departmentId', 'name code scope');

  return sendSuccess(res, {
    message: 'User account updated.',
    data: { user: populated.toJSON() },
  });
}

// --- Announcements ---

async function listPublicAnnouncements(_req, res) {
  const now = new Date();
  const announcements = await Announcement.find({
    audienceType: 'public',
    isActive: true,
    startAt: { $lte: now },
    $or: [{ endAt: null }, { endAt: { $gte: now } }],
  })
    .populate('kebeleIds', 'name code')
    .sort({ startAt: -1, createdAt: -1 })
    .limit(50)
    .lean();

  return sendSuccess(res, {
    message: 'Public announcements retrieved.',
    data: { announcements },
  });
}

async function listScopedAnnouncements(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const now = new Date();
  let filter = {};

  if (req.user.role === ROLES.CITY_ADMIN) {
    filter = {};
  } else if (req.user.role === ROLES.CITIZEN) {
    const kebeleIds = getEffectiveKebeleIds(req.user).map(
      (id) => new mongoose.Types.ObjectId(id)
    );
    filter = {
      isActive: true,
      audienceType: { $in: ['public', 'citizens'] },
      startAt: { $lte: now },
      $and: [
        { $or: [{ endAt: null }, { endAt: { $gte: now } }] },
        { $or: [{ kebeleIds: { $size: 0 } }, { kebeleIds: { $in: kebeleIds } }] },
      ],
    };
  } else {
    const kebeleIds = getEffectiveKebeleIds(req.user).map(
      (id) => new mongoose.Types.ObjectId(id)
    );
    filter = {
      audienceType: { $in: ['public', 'kebele_staff', 'all_staff'] },
      $or: [{ kebeleIds: { $size: 0 } }, { kebeleIds: { $in: kebeleIds } }],
    };
  }

  const [announcements, total] = await Promise.all([
    Announcement.find(filter)
      .populate('kebeleIds', 'name code')
      .populate('createdBy', 'fullName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Announcement.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Announcements retrieved.',
    data: { announcements },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function createAnnouncement(req, res) {
  const { title, body, audienceType, kebeleIds, startAt, endAt, isActive } = req.body;

  let effectiveKebeleIds = kebeleIds || [];
  if (req.user.role === ROLES.KEBELE_ADMIN) {
    if (audienceType === 'all_staff') {
      throw new AppError(
        'Kebele administrators cannot publish citywide staff announcements.',
        403,
        'FORBIDDEN'
      );
    }
    const assigned = getEffectiveKebeleIds(req.user);
    if (effectiveKebeleIds.length === 0) {
      effectiveKebeleIds = assigned;
    } else {
      for (const kid of effectiveKebeleIds) {
        assertKebeleScope(req.user, kid);
      }
    }
  }

  const announcement = await Announcement.create({
    title: title.trim(),
    body: body.trim(),
    audienceType,
    kebeleIds: effectiveKebeleIds,
    startAt: startAt ? new Date(startAt) : new Date(),
    endAt: endAt ? new Date(endAt) : null,
    createdBy: req.user._id,
    isActive,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'announcement.created',
    targetType: 'Announcement',
    targetId: announcement._id,
    metadata: { audienceType, title: announcement.title },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Announcement published.',
    data: { announcement },
  });
}

async function updateAnnouncement(req, res) {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) {
    throw new AppError('Announcement not found.', 404, 'ANNOUNCEMENT_NOT_FOUND');
  }

  if (req.user.role === ROLES.KEBELE_ADMIN) {
    if (String(announcement.createdBy) !== String(req.user._id)) {
      throw new AppError(
        'You can only update announcements created within your Kebele.',
        403,
        'FORBIDDEN'
      );
    }
  }

  const { title, body, audienceType, kebeleIds, endAt, isActive } = req.body;
  if (title !== undefined) announcement.title = title.trim();
  if (body !== undefined) announcement.body = body.trim();
  if (audienceType !== undefined) announcement.audienceType = audienceType;
  if (kebeleIds !== undefined) announcement.kebeleIds = kebeleIds;
  if (endAt !== undefined) announcement.endAt = endAt ? new Date(endAt) : null;
  if (isActive !== undefined) announcement.isActive = isActive;

  await announcement.save();
  await recordAuditLog({
    actorId: req.user._id,
    action: 'announcement.updated',
    targetType: 'Announcement',
    targetId: announcement._id,
    metadata: { isActive: announcement.isActive },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Announcement updated.',
    data: { announcement },
  });
}

// --- Audit Logs ---

async function listAuditLogs(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (req.query.targetType) filter.targetType = req.query.targetType;
  if (req.query.action) {
    filter.action = new RegExp(
      req.query.action.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
  }

  if (req.user.role === ROLES.KEBELE_ADMIN) {
    const kebeleIds = getEffectiveKebeleIds(req.user).map(
      (id) => new mongoose.Types.ObjectId(id)
    );
    const localActors = await User.find({
      $or: [{ kebeleId: { $in: kebeleIds } }, { kebeleIds: { $in: kebeleIds } }],
    }).distinct('_id');
    filter.actorId = { $in: localActors };
  } else if (req.user.role === ROLES.SYSTEM_ADMIN) {
    // System admins view technical, auth, user, and configuration logs (not private complaint content)
    filter.targetType = {
      $in: ['User', 'SystemSetting', 'Category', 'Kebele', 'Department', 'Announcement'],
    };
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('actorId', 'fullName email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Audit logs retrieved.',
    data: { logs },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

// --- System Settings ---

async function listSettings(_req, res) {
  const settings = await SystemSetting.find({})
    .populate('updatedBy', 'fullName email')
    .sort({ key: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'System settings retrieved.',
    data: { settings },
  });
}

async function updateSetting(req, res) {
  const { key } = req.params;
  const { value, description } = req.body;

  const updateFields = {
    value,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  };
  if (description !== undefined) {
    updateFields.description = description;
  }

  const setting = await SystemSetting.findOneAndUpdate(
    { key },
    { $set: updateFields },
    { upsert: true, returnDocument: 'after' }
  );

  await recordAuditLog({
    actorId: req.user._id,
    action: 'setting.updated',
    targetType: 'SystemSetting',
    targetId: setting._id,
    metadata: { key, value },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'System setting updated.',
    data: { setting },
  });
}

// --- System Admin Operational Overview ---

async function getSystemOverview(_req, res) {
  const [
    userCount,
    kebeleCount,
    categoryCount,
    departmentCount,
    complaintCount,
    auditCount,
    recentTechnicalLogs,
  ] = await Promise.all([
    User.countDocuments(),
    Kebele.countDocuments(),
    Category.countDocuments(),
    Department.countDocuments(),
    Complaint.countDocuments(),
    AuditLog.countDocuments(),
    AuditLog.find({
      targetType: { $in: ['User', 'SystemSetting', 'Category', 'Kebele', 'Department'] },
    })
      .populate('actorId', 'fullName role')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  return sendSuccess(res, {
    message: 'System operational overview retrieved.',
    data: {
      health: {
        environment: env.NODE_ENV,
        nodeVersion: process.version,
        databaseStatus: getDatabaseStatus(),
        uptimeSeconds: Math.round(process.uptime()),
        integrations: {
          cloudinary: env.cloudinaryConfigured ? 'configured' : 'local_fallback',
          email: env.emailConfigured ? 'configured' : 'disabled',
          sms: env.smsConfigured ? 'configured' : 'disabled',
        },
      },
      collectionCounts: {
        users: userCount,
        kebeles: kebeleCount,
        categories: categoryCount,
        departments: departmentCount,
        complaints: complaintCount,
        auditLogs: auditCount,
      },
      recentTechnicalLogs,
    },
  });
}

module.exports = {
  createCategory,
  updateCategory,
  listUsers,
  createUserAccount,
  updateUserRoleAndScope,
  listPublicAnnouncements,
  listScopedAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  listAuditLogs,
  listSettings,
  updateSetting,
  getSystemOverview,
};
