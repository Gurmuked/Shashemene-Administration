const env = require('../config/env');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { COMPLAINT_STATUSES, ROLES } = require('../constants/domain');
const {
  Category,
  Kebele,
  Complaint,
  ComplaintUpdate,
  Feedback,
  Notification,
  SystemSetting,
} = require('../models');
const { generateComplaintNumber } = require('../services/tokenService');
const {
  buildComplaintScopeFilter,
  assertComplaintAccess,
} = require('../services/authorizationService');
const { recordAuditLog } = require('../services/auditService');
const {
  uploadComplaintAttachment,
  resolveAttachmentDownload,
} = require('../services/storageService');
const { notifyKebeleAdmins } = require('../services/notificationService');
const {
  reviewComplaint,
  assignComplaint,
  updateComplaintStatus,
  escalateComplaint,
} = require('../services/complaintWorkflowService');

async function generateUniqueComplaintNumber() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateComplaintNumber();
    const exists = await Complaint.exists({ complaintNumber: candidate });
    if (!exists) return candidate;
  }
  throw new AppError(
    'Could not allocate a unique complaint reference number. Please retry.',
    500,
    'REFERENCE_GENERATION_FAILED'
  );
}

async function processUploadedFiles(files = [], userId) {
  if (!Array.isArray(files) || files.length === 0) return [];
  const uploaded = [];
  for (const file of files) {
    const saved = await uploadComplaintAttachment(file, userId);
    uploaded.push(saved);
  }
  return uploaded;
}

async function createComplaint(req, res) {
  const { title, description, categoryId, kebeleId, address, priority, location } =
    req.body;

  const [category, kebele] = await Promise.all([
    Category.findOne({ _id: categoryId, isActive: true }),
    Kebele.findOne({ _id: kebeleId, isActive: true }),
  ]);

  if (!category) {
    throw new AppError('Selected category is invalid or inactive.', 400, 'INVALID_CATEGORY');
  }
  if (!kebele) {
    throw new AppError('Selected Kebele is invalid or inactive.', 400, 'INVALID_KEBELE');
  }

  // Validate and store attachments before creating complaint document so invalid files never leave partial records
  const attachments = await processUploadedFiles(req.files, req.user._id);
  const complaintNumber = await generateUniqueComplaintNumber();

  const complaintPayload = {
    complaintNumber,
    citizenId: req.user._id,
    title,
    description,
    categoryId: category._id,
    kebeleId: kebele._id,
    address,
    attachments,
    priority: priority || category.defaultPriority,
    status: COMPLAINT_STATUSES.SUBMITTED,
  };
  if (location) {
    complaintPayload.location = location;
  }

  const complaint = await Complaint.create(complaintPayload);

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: req.user._id,
    previousStatus: null,
    newStatus: COMPLAINT_STATUSES.SUBMITTED,
    comment: 'Complaint submitted by citizen.',
    isInternal: false,
    attachmentRefs: attachments.map((a) => ({
      storageKey: a.storageKey,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      provider: a.provider,
    })),
  });

  await notifyKebeleAdmins(kebele._id, {
    complaintId: complaint._id,
    type: 'complaint_submitted',
    title: `New complaint ${complaint.complaintNumber}`,
    message: `${complaint.title} was submitted in ${kebele.name}.`,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'complaint.created',
    targetType: 'Complaint',
    targetId: complaint._id,
    metadata: {
      complaintNumber,
      kebeleCode: kebele.code,
      categorySlug: category.slug,
      attachmentCount: attachments.length,
    },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Complaint submitted successfully.',
    data: {
      complaintNumber: complaint.complaintNumber,
      status: complaint.status,
      complaint,
    },
  });
}

async function listComplaintsQuery(baseFilter, queryParams = {}) {
  const { page, limit, skip } = parsePagination(queryParams);
  const filter = { ...baseFilter };

  if (queryParams.status) filter.status = queryParams.status;
  if (queryParams.priority) filter.priority = queryParams.priority;
  if (queryParams.categoryId) filter.categoryId = queryParams.categoryId;
  if (queryParams.search) {
    const safeRegex = new RegExp(
      queryParams.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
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

  return {
    complaints,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

async function listMyComplaints(req, res) {
  const queryParams = req.validated?.query || {};
  const result = await listComplaintsQuery(
    { citizenId: req.user._id },
    queryParams
  );

  return sendSuccess(res, {
    message: 'Citizen complaints retrieved.',
    data: { complaints: result.complaints },
    meta: result.meta,
  });
}

async function getMyCitizenSummary(req, res) {
  const citizenId = req.user._id;

  const [groupedCounts, recentComplaints, unreadNotifications, recentNotifications] =
    await Promise.all([
      Complaint.aggregate([
        { $match: { citizenId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Complaint.find({ citizenId })
        .populate('categoryId', 'name slug')
        .populate('kebeleId', 'name code')
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      Notification.countDocuments({ userId: citizenId, isRead: false }),
      Notification.find({ userId: citizenId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

  const byStatus = {};
  let total = 0;
  for (const entry of groupedCounts) {
    byStatus[entry._id] = entry.count;
    total += entry.count;
  }

  const counts = {
    total,
    submitted: byStatus[COMPLAINT_STATUSES.SUBMITTED] || 0,
    underReview:
      (byStatus[COMPLAINT_STATUSES.UNDER_REVIEW] || 0) +
      (byStatus[COMPLAINT_STATUSES.NEEDS_INFORMATION] || 0) +
      (byStatus[COMPLAINT_STATUSES.ACCEPTED] || 0),
    inProgress:
      (byStatus[COMPLAINT_STATUSES.ASSIGNED] || 0) +
      (byStatus[COMPLAINT_STATUSES.IN_PROGRESS] || 0) +
      (byStatus[COMPLAINT_STATUSES.ESCALATED] || 0),
    resolved:
      (byStatus[COMPLAINT_STATUSES.RESOLVED] || 0) +
      (byStatus[COMPLAINT_STATUSES.CLOSED] || 0),
    reopened: byStatus[COMPLAINT_STATUSES.REOPENED] || 0,
    rejected: byStatus[COMPLAINT_STATUSES.REJECTED] || 0,
  };

  return sendSuccess(res, {
    message: 'Citizen dashboard summary retrieved.',
    data: {
      counts,
      byStatus,
      recentComplaints,
      unreadNotifications,
      recentNotifications,
    },
  });
}

async function listScopedComplaints(req, res) {
  const queryParams = req.validated?.query || {};
  const scopeFilter = buildComplaintScopeFilter(req.user, queryParams);
  const result = await listComplaintsQuery(scopeFilter, queryParams);

  return sendSuccess(res, {
    message: 'Complaints retrieved within authorized scope.',
    data: { complaints: result.complaints },
    meta: result.meta,
  });
}

async function getComplaintById(req, res) {
  const complaint = await Complaint.findById(req.params.id)
    .populate('categoryId', 'name slug')
    .populate('kebeleId', 'name code')
    .populate('departmentId', 'name code scope')
    .populate('citizenId', 'fullName email phone')
    .populate('assignedTo', 'fullName role');

  assertComplaintAccess(req.user, complaint);

  const updateFilter = { complaintId: complaint._id };
  if (req.user.role === ROLES.CITIZEN) {
    updateFilter.isInternal = false;
  }

  const [updates, feedback] = await Promise.all([
    ComplaintUpdate.find(updateFilter)
      .populate('actorId', 'fullName role')
      .sort({ createdAt: 1 })
      .lean(),
    Feedback.findOne({
      complaintId: complaint._id,
      citizenId: complaint.citizenId?._id || complaint.citizenId,
    }).lean(),
  ]);

  const complaintObj = complaint.toObject();
  if (req.user.role === ROLES.DEPARTMENT_OFFICER) {
    complaintObj.citizenId = complaintObj.citizenId
      ? { _id: complaintObj.citizenId._id, fullName: complaintObj.citizenId.fullName }
      : null;
  }

  return sendSuccess(res, {
    message: 'Complaint detail retrieved.',
    data: {
      complaint: complaintObj,
      timeline: updates,
      feedback: feedback || null,
    },
  });
}

async function trackComplaintPublic(req, res) {
  const trackingSetting = await SystemSetting.findOne({
    key: 'publicTrackingEnabled',
  }).lean();
  if (trackingSetting && trackingSetting.value === false) {
    throw new AppError(
      'Public reference tracking is currently disabled by policy.',
      403,
      'PUBLIC_TRACKING_DISABLED'
    );
  }

  const reference = req.params.reference.trim().toUpperCase();
  const complaint = await Complaint.findOne({ complaintNumber: reference })
    .populate('categoryId', 'name slug')
    .populate('kebeleId', 'name code')
    .lean();

  if (!complaint) {
    throw new AppError(
      'No complaint matching that reference number was found.',
      404,
      'COMPLAINT_NOT_FOUND'
    );
  }

  const publicTimeline = await ComplaintUpdate.find({
    complaintId: complaint._id,
    isInternal: false,
  })
    .select('previousStatus newStatus comment createdAt -_id')
    .sort({ createdAt: 1 })
    .lean();

  // Strictly non-personal fields only (FR-012 & SRS §12.3)
  return sendSuccess(res, {
    message: 'Public complaint tracking summary retrieved.',
    data: {
      tracking: {
        complaintNumber: complaint.complaintNumber,
        status: complaint.status,
        priority: complaint.priority,
        category: complaint.categoryId
          ? { name: complaint.categoryId.name, slug: complaint.categoryId.slug }
          : null,
        kebele: complaint.kebeleId
          ? { name: complaint.kebeleId.name, code: complaint.kebeleId.code }
          : null,
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        resolvedAt: complaint.resolvedAt,
        closedAt: complaint.closedAt,
        timeline: publicTimeline,
      },
    },
  });
}

async function downloadAttachment(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  assertComplaintAccess(req.user, complaint);

  const attachment = complaint.attachments.id(req.params.attachmentId);
  if (!attachment) {
    throw new AppError('Attachment not found.', 404, 'ATTACHMENT_NOT_FOUND');
  }

  const access = await resolveAttachmentDownload(attachment);
  if (access.type === 'redirect') {
    return res.redirect(access.url);
  }

  res.setHeader('Content-Type', access.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${access.originalName.replace(/"/g, '')}"`
  );
  return res.sendFile(access.filePath);
}

async function updateComplaintByCitizen(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  assertComplaintAccess(req.user, complaint);

  const editableStatuses = [
    COMPLAINT_STATUSES.SUBMITTED,
    COMPLAINT_STATUSES.NEEDS_INFORMATION,
  ];
  if (!editableStatuses.includes(complaint.status)) {
    throw new AppError(
      'This complaint can no longer be edited in its current status.',
      400,
      'COMPLAINT_NOT_EDITABLE'
    );
  }

  const newAttachments = await processUploadedFiles(req.files, req.user._id);
  if (
    complaint.attachments.length + newAttachments.length >
    env.MAX_UPLOAD_FILES_PER_COMPLAINT
  ) {
    throw new AppError(
      `Maximum of ${env.MAX_UPLOAD_FILES_PER_COMPLAINT} attachments allowed per complaint.`,
      400,
      'TOO_MANY_ATTACHMENTS'
    );
  }

  const { description, address, location, comment } = req.body;
  if (description !== undefined) complaint.description = description;
  if (address !== undefined) complaint.address = address;
  if (location !== undefined) complaint.location = location;
  if (newAttachments.length > 0) {
    complaint.attachments.push(...newAttachments);
  }

  const previousStatus = complaint.status;
  if (previousStatus === COMPLAINT_STATUSES.NEEDS_INFORMATION) {
    complaint.status = COMPLAINT_STATUSES.UNDER_REVIEW;
  }

  await complaint.save();

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: req.user._id,
    previousStatus,
    newStatus: complaint.status,
    comment:
      comment ||
      (previousStatus === COMPLAINT_STATUSES.NEEDS_INFORMATION
        ? 'Citizen provided requested additional information.'
        : 'Citizen updated complaint details.'),
    isInternal: false,
    attachmentRefs: newAttachments.map((a) => ({
      storageKey: a.storageKey,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      provider: a.provider,
    })),
  });

  if (previousStatus === COMPLAINT_STATUSES.NEEDS_INFORMATION) {
    await notifyKebeleAdmins(complaint.kebeleId, {
      complaintId: complaint._id,
      type: 'citizen_responded',
      title: `Additional details added for ${complaint.complaintNumber}`,
      message: 'Citizen submitted requested information; ready for review.',
    });
  }

  return sendSuccess(res, {
    message: 'Complaint updated successfully.',
    data: { complaint },
  });
}

async function submitFeedback(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  assertComplaintAccess(req.user, complaint);

  const allowedStatuses = [
    COMPLAINT_STATUSES.RESOLVED,
    COMPLAINT_STATUSES.CLOSED,
  ];
  if (!allowedStatuses.includes(complaint.status)) {
    throw new AppError(
      'Feedback can only be submitted after a complaint is resolved or closed.',
      400,
      'FEEDBACK_NOT_ALLOWED'
    );
  }

  const existing = await Feedback.findOne({
    complaintId: complaint._id,
    citizenId: req.user._id,
  });
  if (existing) {
    throw new AppError(
      'Feedback has already been submitted for this complaint.',
      409,
      'FEEDBACK_ALREADY_SUBMITTED'
    );
  }

  const { rating, resolutionConfirmed, comment } = req.body;
  const feedback = await Feedback.create({
    complaintId: complaint._id,
    citizenId: req.user._id,
    rating,
    resolutionConfirmed,
    comment,
  });

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: req.user._id,
    previousStatus: complaint.status,
    newStatus: complaint.status,
    comment: `Citizen submitted feedback (${rating}/5, confirmed: ${
      resolutionConfirmed ? 'Yes' : 'No'
    }).`,
    isInternal: false,
  });

  await notifyKebeleAdmins(complaint.kebeleId, {
    complaintId: complaint._id,
    type: 'feedback_submitted',
    title: `Feedback received for ${complaint.complaintNumber}`,
    message: `Citizen rated resolution ${rating}/5.`,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Thank you. Your feedback has been recorded.',
    data: { feedback },
  });
}

async function requestReopening(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  assertComplaintAccess(req.user, complaint);

  const reopenableStatuses = [
    COMPLAINT_STATUSES.RESOLVED,
    COMPLAINT_STATUSES.CLOSED,
  ];
  if (!reopenableStatuses.includes(complaint.status)) {
    throw new AppError(
      'Only resolved or closed complaints may be requested for reopening.',
      400,
      'REOPEN_NOT_ALLOWED'
    );
  }

  if (complaint.reopenRequest?.status === 'pending') {
    throw new AppError(
      'A reopening request for this complaint is already pending review.',
      409,
      'REOPEN_ALREADY_PENDING'
    );
  }

  const windowSetting = await SystemSetting.findOne({
    key: 'reopenWindowDays',
  }).lean();
  const windowDays =
    typeof windowSetting?.value === 'number' && windowSetting.value > 0
      ? windowSetting.value
      : 14;

  const anchorDate = complaint.resolvedAt || complaint.closedAt || complaint.updatedAt;
  const elapsedDays = (Date.now() - new Date(anchorDate).getTime()) / (1000 * 60 * 60 * 24);
  if (elapsedDays > windowDays) {
    throw new AppError(
      `Reopening window of ${windowDays} days has passed.`,
      400,
      'REOPEN_WINDOW_EXPIRED'
    );
  }

  const { reason } = req.body;
  complaint.reopenRequest = {
    status: 'pending',
    reason,
    requestedAt: new Date(),
    reviewedBy: null,
    reviewedAt: null,
    decisionNote: null,
  };
  await complaint.save();

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: req.user._id,
    previousStatus: complaint.status,
    newStatus: complaint.status,
    comment: `Citizen requested reopening: ${reason}`,
    isInternal: false,
  });

  await notifyKebeleAdmins(complaint.kebeleId, {
    complaintId: complaint._id,
    type: 'reopen_requested',
    title: `Reopening requested for ${complaint.complaintNumber}`,
    message: `Citizen requested reopening: ${reason.slice(0, 120)}`,
  });

  await recordAuditLog({
    actorId: req.user._id,
    action: 'complaint.reopen_requested',
    targetType: 'Complaint',
    targetId: complaint._id,
    metadata: { complaintNumber: complaint.complaintNumber },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Reopening request submitted for administrator review.',
    data: { complaint },
  });
}

async function reviewComplaintAction(req, res) {
  const complaint = await reviewComplaint({
    complaintId: req.params.id,
    actor: req.user,
    payload: req.body,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Complaint review recorded.',
    data: { complaint },
  });
}

async function assignComplaintAction(req, res) {
  const result = await assignComplaint({
    complaintId: req.params.id,
    actor: req.user,
    payload: req.body,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Complaint assigned successfully.',
    data: result,
  });
}

async function updateComplaintStatusAction(req, res) {
  const result = await updateComplaintStatus({
    complaintId: req.params.id,
    actor: req.user,
    payload: req.body,
    files: req.files || [],
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Complaint update recorded.',
    data: result,
  });
}

async function escalateComplaintAction(req, res) {
  const complaint = await escalateComplaint({
    complaintId: req.params.id,
    actor: req.user,
    payload: req.body,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Complaint escalated to City Administration.',
    data: { complaint },
  });
}

module.exports = {
  createComplaint,
  listMyComplaints,
  getMyCitizenSummary,
  listScopedComplaints,
  getComplaintById,
  trackComplaintPublic,
  downloadAttachment,
  updateComplaintByCitizen,
  submitFeedback,
  requestReopening,
  reviewComplaintAction,
  assignComplaintAction,
  updateComplaintStatusAction,
  escalateComplaintAction,
};
