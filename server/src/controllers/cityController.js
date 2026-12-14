const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { COMPLAINT_STATUSES, ROLES } = require('../constants/domain');
const {
  Assignment,
  Complaint,
  ComplaintUpdate,
  Department,
  Kebele,
  User,
} = require('../models');
const {
  computeScopeAnalytics,
  computeKebeleComparison,
  buildComplaintsCsv,
} = require('../services/analyticsService');
const {
  createNotifications,
  notifyKebeleAdmins,
} = require('../services/notificationService');
const { recordAuditLog } = require('../services/auditService');

async function getCityDashboard(req, res) {
  const query = req.validated?.query || {};
  const baseMatch = query.kebeleId ? { kebeleId: query.kebeleId } : {};

  const [analytics, kebeleComparison] = await Promise.all([
    computeScopeAnalytics(baseMatch, { from: query.from, to: query.to }),
    computeKebeleComparison({ from: query.from, to: query.to }),
  ]);

  return sendSuccess(res, {
    message: 'Citywide dashboard metrics retrieved.',
    data: {
      ...analytics,
      kebeleComparison,
    },
  });
}

async function listCityComplaints(req, res) {
  const query = req.validated?.query || {};
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.kebeleId) filter.kebeleId = query.kebeleId;
  if (query.categoryId) filter.categoryId = query.categoryId;
  if (query.departmentId) filter.departmentId = query.departmentId;
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.search) {
    const safeRegex = new RegExp(
      query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [{ title: safeRegex }, { complaintNumber: safeRegex }];
  }

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('categoryId', 'name slug')
      .populate('kebeleId', 'name code')
      .populate('departmentId', 'name code scope')
      .populate('assignedTo', 'fullName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Citywide complaints retrieved.',
    data: { complaints },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function listCityEscalations(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { status: COMPLAINT_STATUSES.ESCALATED };

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('categoryId', 'name slug')
      .populate('kebeleId', 'name code')
      .populate('departmentId', 'name code scope')
      .populate('assignedTo', 'fullName role')
      .sort({ updatedAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Citywide escalated complaints retrieved.',
    data: { complaints },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function coordinateEscalation(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    throw new AppError('Complaint not found.', 404, 'COMPLAINT_NOT_FOUND');
  }

  const { action, comment = '', departmentId, assignedTo } = req.body;
  const previousStatus = complaint.status;
  let timelineComment = comment.trim();

  switch (action) {
    case 'return_to_kebele': {
      if (timelineComment.length < 5) {
        throw new AppError(
          'Provide guidance when returning an escalated case to the Kebele.',
          400,
          'COMMENT_REQUIRED'
        );
      }
      complaint.status = COMPLAINT_STATUSES.UNDER_REVIEW;
      timelineComment = `Returned by City Administration: ${timelineComment}`;
      break;
    }
    case 'assign_city_department': {
      if (!departmentId && !assignedTo) {
        throw new AppError(
          'Select a city department or officer.',
          400,
          'ASSIGNMENT_TARGET_REQUIRED'
        );
      }
      let dept = null;
      if (departmentId) {
        dept = await Department.findOne({ _id: departmentId, isActive: true });
        if (!dept) {
          throw new AppError('Department not found or inactive.', 400, 'INVALID_DEPARTMENT');
        }
        complaint.departmentId = dept._id;
      }
      let officer = null;
      if (assignedTo) {
        officer = await User.findOne({
          _id: assignedTo,
          role: ROLES.DEPARTMENT_OFFICER,
          isActive: true,
        });
        if (!officer) {
          throw new AppError('Invalid or inactive officer.', 400, 'INVALID_OFFICER');
        }
        complaint.assignedTo = officer._id;
      }
      await Assignment.updateMany(
        { complaintId: complaint._id, status: 'active' },
        { $set: { status: 'reassigned', endedAt: new Date() } }
      );
      await Assignment.create({
        complaintId: complaint._id,
        assignedBy: req.user._id,
        assignedTo: officer ? officer._id : null,
        departmentId: dept ? dept._id : complaint.departmentId,
        notes: timelineComment || 'Assigned via City Escalation Center.',
        status: 'active',
      });
      complaint.status = COMPLAINT_STATUSES.ASSIGNED;
      timelineComment =
        timelineComment ||
        `City Administration assigned ${dept?.name || ''} ${officer?.fullName || ''}`.trim();
      if (officer) {
        await createNotifications({
          userIds: [officer._id],
          complaintId: complaint._id,
          type: 'complaint_assigned',
          title: `City-assigned case ${complaint.complaintNumber}`,
          message: timelineComment,
        });
      }
      break;
    }
    case 'resolve': {
      if (timelineComment.length < 5) {
        throw new AppError('A resolution note is required.', 400, 'RESOLUTION_NOTE_REQUIRED');
      }
      complaint.status = COMPLAINT_STATUSES.RESOLVED;
      complaint.resolutionNote = timelineComment;
      complaint.resolvedAt = new Date();
      await Assignment.updateMany(
        { complaintId: complaint._id, status: 'active' },
        { $set: { status: 'completed', endedAt: new Date() } }
      );
      break;
    }
    case 'reject': {
      if (timelineComment.length < 5) {
        throw new AppError('A rejection reason is required.', 400, 'REJECTION_REASON_REQUIRED');
      }
      complaint.status = COMPLAINT_STATUSES.REJECTED;
      complaint.rejectionReason = timelineComment;
      complaint.closedAt = new Date();
      break;
    }
    default:
      throw new AppError('Unsupported coordination action.', 400, 'INVALID_ACTION');
  }

  await complaint.save();

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: req.user._id,
    previousStatus,
    newStatus: complaint.status,
    comment: timelineComment,
    isInternal: false,
  });

  await Promise.all([
    createNotifications({
      userIds: [complaint.citizenId],
      complaintId: complaint._id,
      type: 'status_changed',
      title: `City update on ${complaint.complaintNumber}`,
      message: timelineComment,
    }),
    notifyKebeleAdmins(complaint.kebeleId, {
      complaintId: complaint._id,
      type: 'city_coordination',
      title: `City action on ${complaint.complaintNumber}`,
      message: timelineComment,
    }),
  ]);

  await recordAuditLog({
    actorId: req.user._id,
    action: `city.escalation_${action}`,
    targetType: 'Complaint',
    targetId: complaint._id,
    metadata: {
      complaintNumber: complaint.complaintNumber,
      previousStatus,
      newStatus: complaint.status,
    },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Escalation coordination action recorded.',
    data: { complaint },
  });
}

async function listAllKebeles(_req, res) {
  const kebeles = await Kebele.find({})
    .populate('adminUserIds', 'fullName email')
    .sort({ code: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'All Kebele records retrieved.',
    data: { kebeles },
  });
}

async function createKebele(req, res) {
  const { name, code, description, isActive } = req.body;
  const kebele = await Kebele.create({
    name: name.trim(),
    code: code.trim().toUpperCase(),
    description,
    isActive,
    isSampleFixture: false,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'kebele.created',
    targetType: 'Kebele',
    targetId: kebele._id,
    metadata: { code: kebele.code, name: kebele.name },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Kebele record created.',
    data: { kebele },
  });
}

async function updateKebele(req, res) {
  const kebele = await Kebele.findById(req.params.id);
  if (!kebele) {
    throw new AppError('Kebele record not found.', 404, 'KEBELE_NOT_FOUND');
  }

  const { name, description, isActive, adminUserIds } = req.body;
  if (name !== undefined) kebele.name = name.trim();
  if (description !== undefined) kebele.description = description;
  if (isActive !== undefined) kebele.isActive = isActive;
  if (adminUserIds !== undefined) kebele.adminUserIds = adminUserIds;
  kebele.isSampleFixture = false;

  await kebele.save();
  await recordAuditLog({
    actorId: req.user._id,
    action: 'kebele.updated',
    targetType: 'Kebele',
    targetId: kebele._id,
    metadata: { code: kebele.code, isActive: kebele.isActive },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Kebele record updated.',
    data: { kebele },
  });
}

async function listAllDepartments(_req, res) {
  const departments = await Department.find({})
    .populate('categoryIds', 'name slug')
    .populate('kebeleId', 'name code')
    .sort({ scope: 1, name: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'All departments retrieved.',
    data: { departments },
  });
}

async function createCityDepartment(req, res) {
  const { name, code, description, scope, kebeleId, categoryIds, contactDetails } = req.body;
  const dept = await Department.create({
    name: name.trim(),
    code: code ? code.trim().toUpperCase() : undefined,
    description,
    scope,
    kebeleId: scope === 'kebele' ? kebeleId || null : null,
    categoryIds,
    contactDetails: contactDetails || {},
    isActive: true,
    isSampleFixture: false,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'department.created',
    targetType: 'Department',
    targetId: dept._id,
    metadata: { name: dept.name, scope: dept.scope },
    ipAddress: req.ip,
  });

  const populated = await Department.findById(dept._id)
    .populate('categoryIds', 'name slug')
    .populate('kebeleId', 'name code');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Department created.',
    data: { department: populated },
  });
}

async function updateCityDepartment(req, res) {
  const dept = await Department.findById(req.params.id);
  if (!dept) {
    throw new AppError('Department not found.', 404, 'DEPARTMENT_NOT_FOUND');
  }

  const { name, description, scope, kebeleId, categoryIds, isActive, contactDetails } = req.body;
  if (name !== undefined) dept.name = name.trim();
  if (description !== undefined) dept.description = description;
  if (scope !== undefined) dept.scope = scope;
  if (kebeleId !== undefined) dept.kebeleId = kebeleId;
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

async function getCityReports(req, res) {
  const query = req.validated?.query || {};
  const match = query.kebeleId ? { kebeleId: query.kebeleId } : {};

  if (query.format === 'csv') {
    const csvMatch = { ...match };
    if (query.from || query.to) {
      csvMatch.createdAt = {};
      if (query.from) csvMatch.createdAt.$gte = new Date(query.from);
      if (query.to) {
        const end = new Date(query.to);
        end.setUTCHours(23, 59, 59, 999);
        csvMatch.createdAt.$lte = end;
      }
    }
    const complaints = await Complaint.find(csvMatch)
      .populate('categoryId', 'name')
      .populate('kebeleId', 'name')
      .populate('departmentId', 'name')
      .sort({ createdAt: -1 })
      .limit(5000)
      .lean();

    const csv = buildComplaintsCsv(complaints);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="citywide-complaints-report.csv"'
    );
    return res.status(200).send(csv);
  }

  const [analytics, kebeleComparison] = await Promise.all([
    computeScopeAnalytics(match, { from: query.from, to: query.to }),
    computeKebeleComparison({ from: query.from, to: query.to }),
  ]);

  return sendSuccess(res, {
    message: 'Citywide report generated.',
    data: {
      ...analytics,
      kebeleComparison,
    },
  });
}

module.exports = {
  getCityDashboard,
  listCityComplaints,
  listCityEscalations,
  coordinateEscalation,
  listAllKebeles,
  createKebele,
  updateKebele,
  listAllDepartments,
  createCityDepartment,
  updateCityDepartment,
  getCityReports,
};
