const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { COMPLAINT_STATUSES, ROLES } = require('../constants/domain');
const {
  Assignment,
  Complaint,
  Department,
  User,
} = require('../models');
const {
  assertKebeleScope,
  buildComplaintScopeFilter,
  getEffectiveKebeleIds,
} = require('../services/authorizationService');
const {
  computeScopeAnalytics,
  buildComplaintsCsv,
} = require('../services/analyticsService');
const { recordAuditLog } = require('../services/auditService');

function resolveScopedKebeleId(user, requestedKebeleId) {
  if (requestedKebeleId) {
    assertKebeleScope(user, requestedKebeleId);
    return requestedKebeleId;
  }
  const allowed = getEffectiveKebeleIds(user);
  if (allowed.length === 0) {
    throw new AppError(
      'No Kebele scope is assigned to this administrator account.',
      403,
      'KEBELE_SCOPE_DENIED'
    );
  }
  return allowed[0];
}

async function getDashboard(req, res) {
  const query = req.validated?.query || {};
  const scopeFilter = buildComplaintScopeFilter(req.user, {
    kebeleId: query.kebeleId,
  });

  const analytics = await computeScopeAnalytics(scopeFilter, {
    from: query.from,
    to: query.to,
  });

  return sendSuccess(res, {
    message: 'Kebele dashboard metrics retrieved.',
    data: analytics,
  });
}

async function listComplaints(req, res) {
  const query = req.validated?.query || {};
  const scopeFilter = buildComplaintScopeFilter(req.user, query);
  const { page, limit, skip } = parsePagination(query);

  const filter = { ...scopeFilter };
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.categoryId) filter.categoryId = query.categoryId;
  if (query.search) {
    const safeRegex = new RegExp(
      query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [{ title: safeRegex }, { complaintNumber: safeRegex }];
  }

  let sortSpec = { createdAt: -1 };
  if (query.sort === 'oldest') {
    sortSpec = { createdAt: 1 };
  }

  let complaints;
  let total;
  if (query.sort === 'priority') {
    const priorityRankExpr = {
      $switch: {
        branches: [
          { case: { $eq: ['$priority', 'critical'] }, then: 4 },
          { case: { $eq: ['$priority', 'high'] }, then: 3 },
          { case: { $eq: ['$priority', 'medium'] }, then: 2 },
          { case: { $eq: ['$priority', 'low'] }, then: 1 },
        ],
        default: 0,
      },
    };
    const [aggRows, count] = await Promise.all([
      Complaint.aggregate([
        { $match: filter },
        { $addFields: { priorityRank: priorityRankExpr } },
        { $sort: { priorityRank: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ]),
      Complaint.countDocuments(filter),
    ]);
    complaints = await Complaint.populate(aggRows, [
      { path: 'categoryId', select: 'name slug' },
      { path: 'kebeleId', select: 'name code' },
      { path: 'departmentId', select: 'name code scope' },
      { path: 'assignedTo', select: 'fullName role' },
    ]);
    total = count;
  } else {
    const [rows, count] = await Promise.all([
      Complaint.find(filter)
        .populate('categoryId', 'name slug')
        .populate('kebeleId', 'name code')
        .populate('departmentId', 'name code scope')
        .populate('assignedTo', 'fullName role')
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .lean(),
      Complaint.countDocuments(filter),
    ]);
    complaints = rows;
    total = count;
  }

  return sendSuccess(res, {
    message: 'Kebele complaints retrieved.',
    data: { complaints },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function listAssignments(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const scopeFilter = buildComplaintScopeFilter(req.user);
  const scopedIds = await Complaint.find(scopeFilter).distinct('_id');

  const assignmentFilter = { complaintId: { $in: scopedIds } };
  if (req.query.status) assignmentFilter.status = req.query.status;

  const [assignments, total] = await Promise.all([
    Assignment.find(assignmentFilter)
      .populate({
        path: 'complaintId',
        select: 'complaintNumber title status priority kebeleId',
        populate: { path: 'kebeleId', select: 'name code' },
      })
      .populate('assignedTo', 'fullName email')
      .populate('assignedBy', 'fullName')
      .populate('departmentId', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Assignment.countDocuments(assignmentFilter),
  ]);

  return sendSuccess(res, {
    message: 'Kebele assignments retrieved.',
    data: { assignments },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function listOfficers(req, res) {
  const kebeleIds = getEffectiveKebeleIds(req.user).map(
    (id) => new mongoose.Types.ObjectId(id)
  );
  const officers = await User.find({
    role: ROLES.DEPARTMENT_OFFICER,
    $or: [{ kebeleId: { $in: kebeleIds } }, { kebeleIds: { $in: kebeleIds } }],
  })
    .populate('departmentId', 'name code')
    .populate('kebeleId', 'name code')
    .sort({ fullName: 1 })
    .lean();

  const officerIds = officers.map((o) => o._id);
  const workloadAgg =
    officerIds.length > 0
      ? await Complaint.aggregate([
          {
            $match: {
              assignedTo: { $in: officerIds },
              status: {
                $in: [
                  COMPLAINT_STATUSES.ASSIGNED,
                  COMPLAINT_STATUSES.IN_PROGRESS,
                  COMPLAINT_STATUSES.REOPENED,
                ],
              },
            },
          },
          { $group: { _id: '$assignedTo', activeCount: { $sum: 1 } } },
        ])
      : [];

  const workloadMap = Object.fromEntries(
    workloadAgg.map((row) => [String(row._id), row.activeCount])
  );

  const enriched = officers.map((officer) => ({
    ...officer,
    activeCaseCount: workloadMap[String(officer._id)] || 0,
  }));

  return sendSuccess(res, {
    message: 'Kebele officers retrieved.',
    data: { officers: enriched },
  });
}

async function createOfficer(req, res) {
  const { fullName, email, phone, kebeleId, departmentId, password } = req.body;
  const targetKebeleId = resolveScopedKebeleId(req.user, kebeleId);

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone ? phone.replace(/[\s-]/g, '').trim() : undefined;

  const duplicateChecks = [{ email: normalizedEmail }];
  if (normalizedPhone) duplicateChecks.push({ phone: normalizedPhone });

  const exists = await User.findOne({ $or: duplicateChecks });
  if (exists) {
    throw new AppError(
      'An account with this email or phone number already exists.',
      409,
      'DUPLICATE_ACCOUNT'
    );
  }

  if (departmentId) {
    const dept = await Department.findOne({ _id: departmentId, isActive: true });
    if (!dept) {
      throw new AppError('Selected department is invalid or inactive.', 400, 'INVALID_DEPARTMENT');
    }
    if (dept.scope === 'kebele' && dept.kebeleId && String(dept.kebeleId) !== String(targetKebeleId)) {
      throw new AppError(
        'Department belongs to a different Kebele.',
        403,
        'KEBELE_SCOPE_DENIED'
      );
    }
  }

  const passwordHash = await bcrypt.hash(password, env.isTest ? 8 : 12);
  const officer = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
    role: ROLES.DEPARTMENT_OFFICER,
    kebeleId: targetKebeleId,
    kebeleIds: [targetKebeleId],
    departmentId: departmentId || null,
    emailVerified: true,
    isActive: true,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'user.officer_created',
    targetType: 'User',
    targetId: officer._id,
    metadata: { kebeleId: String(targetKebeleId), departmentId: departmentId || null },
    ipAddress: req.ip,
  });

  const populated = await User.findById(officer._id)
    .populate('departmentId', 'name code')
    .populate('kebeleId', 'name code');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Department officer created successfully.',
    data: { officer: populated.toJSON() },
  });
}

async function updateOfficer(req, res) {
  const officer = await User.findOne({
    _id: req.params.id,
    role: ROLES.DEPARTMENT_OFFICER,
  });
  if (!officer) {
    throw new AppError('Department officer not found.', 404, 'OFFICER_NOT_FOUND');
  }

  const adminKebeles = getEffectiveKebeleIds(req.user);
  const officerKebeles = getEffectiveKebeleIds(officer);
  if (!officerKebeles.some((id) => adminKebeles.includes(id))) {
    throw new AppError(
      'Cannot modify an officer outside your Kebele scope.',
      403,
      'KEBELE_SCOPE_DENIED'
    );
  }

  const { fullName, departmentId, isActive } = req.body;
  if (fullName !== undefined) officer.fullName = fullName.trim();
  if (isActive !== undefined) officer.isActive = isActive;
  if (departmentId !== undefined) {
    if (departmentId === null) {
      officer.departmentId = null;
    } else {
      const dept = await Department.findOne({ _id: departmentId, isActive: true });
      if (!dept) {
        throw new AppError('Department not found or inactive.', 400, 'INVALID_DEPARTMENT');
      }
      if (dept.scope === 'kebele' && dept.kebeleId && !adminKebeles.includes(String(dept.kebeleId))) {
        throw new AppError('Department is outside your Kebele scope.', 403, 'KEBELE_SCOPE_DENIED');
      }
      officer.departmentId = dept._id;
    }
  }

  await officer.save();
  await recordAuditLog({
    actorId: req.user._id,
    action: 'user.officer_updated',
    targetType: 'User',
    targetId: officer._id,
    metadata: { isActive: officer.isActive, departmentId: officer.departmentId },
    ipAddress: req.ip,
  });

  const populated = await User.findById(officer._id)
    .populate('departmentId', 'name code')
    .populate('kebeleId', 'name code');

  return sendSuccess(res, {
    message: 'Department officer updated.',
    data: { officer: populated.toJSON() },
  });
}

async function listDepartments(req, res) {
  const kebeleIds = getEffectiveKebeleIds(req.user).map(
    (id) => new mongoose.Types.ObjectId(id)
  );
  const departments = await Department.find({
    $or: [
      { scope: 'kebele', kebeleId: { $in: kebeleIds } },
      { scope: 'city', isActive: true },
    ],
  })
    .populate('categoryIds', 'name slug')
    .populate('kebeleId', 'name code')
    .sort({ scope: 1, name: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'Kebele departments retrieved.',
    data: { departments },
  });
}

async function createDepartment(req, res) {
  const { name, code, description, kebeleId, categoryIds, contactDetails } = req.body;
  const targetKebeleId = resolveScopedKebeleId(req.user, kebeleId);

  const dept = await Department.create({
    name: name.trim(),
    code: code ? code.trim().toUpperCase() : undefined,
    description: description || '',
    kebeleId: targetKebeleId,
    scope: 'kebele',
    categoryIds: categoryIds || [],
    contactDetails: contactDetails || {},
    isActive: true,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'department.created',
    targetType: 'Department',
    targetId: dept._id,
    metadata: { name: dept.name, kebeleId: String(targetKebeleId) },
    ipAddress: req.ip,
  });

  const populated = await Department.findById(dept._id)
    .populate('categoryIds', 'name slug')
    .populate('kebeleId', 'name code');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Kebele department created.',
    data: { department: populated },
  });
}

async function updateDepartment(req, res) {
  const dept = await Department.findById(req.params.id);
  if (!dept || dept.scope !== 'kebele') {
    throw new AppError('Kebele department not found.', 404, 'DEPARTMENT_NOT_FOUND');
  }
  assertKebeleScope(req.user, dept.kebeleId);

  const { name, description, categoryIds, isActive, contactDetails } = req.body;
  if (name !== undefined) dept.name = name.trim();
  if (description !== undefined) dept.description = description;
  if (categoryIds !== undefined) dept.categoryIds = categoryIds;
  if (isActive !== undefined) dept.isActive = isActive;
  if (contactDetails !== undefined) dept.contactDetails = contactDetails;

  await dept.save();
  await recordAuditLog({
    actorId: req.user._id,
    action: 'department.updated',
    targetType: 'Department',
    targetId: dept._id,
    metadata: { isActive: dept.isActive },
    ipAddress: req.ip,
  });

  const populated = await Department.findById(dept._id)
    .populate('categoryIds', 'name slug')
    .populate('kebeleId', 'name code');

  return sendSuccess(res, {
    message: 'Department updated.',
    data: { department: populated },
  });
}

async function listEscalations(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const scopeFilter = buildComplaintScopeFilter(req.user);
  const filter = {
    ...scopeFilter,
    status: COMPLAINT_STATUSES.ESCALATED,
  };

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('categoryId', 'name slug')
      .populate('kebeleId', 'name code')
      .populate('departmentId', 'name code')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Kebele escalations retrieved.',
    data: { complaints },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function getReports(req, res) {
  const query = req.validated?.query || {};
  const scopeFilter = buildComplaintScopeFilter(req.user, {
    kebeleId: query.kebeleId,
  });

  if (query.format === 'csv') {
    const match = { ...scopeFilter };
    if (query.from || query.to) {
      match.createdAt = {};
      if (query.from) match.createdAt.$gte = new Date(query.from);
      if (query.to) {
        const end = new Date(query.to);
        end.setUTCHours(23, 59, 59, 999);
        match.createdAt.$lte = end;
      }
    }
    const complaints = await Complaint.find(match)
      .populate('categoryId', 'name')
      .populate('kebeleId', 'name')
      .populate('departmentId', 'name')
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();

    const csv = buildComplaintsCsv(complaints);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="kebele-complaints-report.csv"'
    );
    return res.status(200).send(csv);
  }

  const analytics = await computeScopeAnalytics(scopeFilter, {
    from: query.from,
    to: query.to,
  });

  return sendSuccess(res, {
    message: 'Kebele report generated.',
    data: analytics,
  });
}

module.exports = {
  getDashboard,
  listComplaints,
  listAssignments,
  listOfficers,
  createOfficer,
  updateOfficer,
  listDepartments,
  createDepartment,
  updateDepartment,
  listEscalations,
  getReports,
};
