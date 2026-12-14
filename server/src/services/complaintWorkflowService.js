const AppError = require('../utils/AppError');
const {
  ALLOWED_STATUS_TRANSITIONS,
  COMPLAINT_STATUSES,
  ROLES,
} = require('../constants/domain');
const {
  Assignment,
  Complaint,
  ComplaintUpdate,
  Department,
  User,
} = require('../models');
const {
  assertComplaintAccess,
  getEffectiveKebeleIds,
} = require('./authorizationService');
const { recordAuditLog } = require('./auditService');
const {
  createNotifications,
  notifyKebeleAdmins,
  notifyRoleUsers,
} = require('./notificationService');
const { uploadComplaintAttachment } = require('./storageService');

function assertTransitionAllowed(fromStatus, toStatus) {
  if (fromStatus === toStatus) return;
  const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    throw new AppError(
      `Invalid status transition from "${fromStatus}" to "${toStatus}".`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }
}

async function appendUpdateAndUpload({
  complaint,
  files = [],
  actorId,
  previousStatus,
  newStatus,
  comment,
  isInternal = false,
}) {
  const uploaded = [];
  for (const file of files || []) {
    const saved = await uploadComplaintAttachment(file, actorId);
    uploaded.push(saved);
  }
  if (uploaded.length > 0) {
    complaint.attachments.push(...uploaded);
  }

  const update = await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId,
    previousStatus,
    newStatus,
    comment,
    isInternal,
    attachmentRefs: uploaded.map((a) => ({
      storageKey: a.storageKey,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      provider: a.provider,
    })),
  });

  return { uploaded, update };
}

async function reviewComplaint({ complaintId, actor, payload, ipAddress }) {
  const complaint = await Complaint.findById(complaintId);
  assertComplaintAccess(actor, complaint);

  if (![ROLES.KEBELE_ADMIN, ROLES.CITY_ADMIN].includes(actor.role)) {
    throw new AppError('Only authorized administrators can review complaints.', 403, 'FORBIDDEN');
  }

  const previousStatus = complaint.status;
  const { decision, comment, reason, duplicateOfComplaintId, duplicateComplaintNumber } = payload;

  let nextStatus = previousStatus;
  let timelineComment = comment || '';
  let notifType = 'status_changed';
  let notifTitle = `Update on ${complaint.complaintNumber}`;
  let notifMessage = '';

  switch (decision) {
    case 'under_review': {
      nextStatus = COMPLAINT_STATUSES.UNDER_REVIEW;
      assertTransitionAllowed(previousStatus, nextStatus);
      timelineComment = comment || 'Complaint placed under review.';
      notifMessage = 'Your complaint is now under review.';
      break;
    }
    case 'accept': {
      nextStatus = COMPLAINT_STATUSES.ACCEPTED;
      assertTransitionAllowed(previousStatus, nextStatus);
      timelineComment = comment || 'Complaint accepted for processing.';
      notifMessage = 'Your complaint has been accepted for processing.';
      break;
    }
    case 'request_info': {
      if (!comment || comment.trim().length < 5) {
        throw new AppError(
          'Please describe what additional information is needed.',
          400,
          'COMMENT_REQUIRED'
        );
      }
      nextStatus = COMPLAINT_STATUSES.NEEDS_INFORMATION;
      assertTransitionAllowed(previousStatus, nextStatus);
      timelineComment = comment.trim();
      notifType = 'needs_information';
      notifTitle = `More information needed for ${complaint.complaintNumber}`;
      notifMessage = timelineComment;
      break;
    }
    case 'reject': {
      const rejectText = (reason || comment || '').trim();
      if (rejectText.length < 5) {
        throw new AppError(
          'A rejection reason (at least 5 characters) is required.',
          400,
          'REJECTION_REASON_REQUIRED'
        );
      }
      nextStatus = COMPLAINT_STATUSES.REJECTED;
      assertTransitionAllowed(previousStatus, nextStatus);
      complaint.rejectionReason = rejectText;
      complaint.closedAt = new Date();
      timelineComment = `Rejected: ${rejectText}`;
      notifType = 'complaint_rejected';
      notifTitle = `Complaint ${complaint.complaintNumber} rejected`;
      notifMessage = rejectText;
      break;
    }
    case 'duplicate': {
      let targetDuplicate = null;
      if (duplicateOfComplaintId) {
        targetDuplicate = await Complaint.findById(duplicateOfComplaintId);
      } else if (duplicateComplaintNumber) {
        targetDuplicate = await Complaint.findOne({
          complaintNumber: duplicateComplaintNumber.trim().toUpperCase(),
        });
      }
      if (!targetDuplicate || String(targetDuplicate._id) === String(complaint._id)) {
        throw new AppError(
          'Specify a valid existing complaint as the original duplicate target.',
          400,
          'INVALID_DUPLICATE_TARGET'
        );
      }
      const dupReason = (reason || comment || '').trim();
      if (dupReason.length < 5) {
        throw new AppError(
          'Provide a reason when marking a complaint as duplicate.',
          400,
          'REJECTION_REASON_REQUIRED'
        );
      }
      nextStatus = COMPLAINT_STATUSES.REJECTED;
      assertTransitionAllowed(previousStatus, nextStatus);
      complaint.duplicateOfComplaintId = targetDuplicate._id;
      complaint.rejectionReason = `Duplicate of ${targetDuplicate.complaintNumber}: ${dupReason}`;
      complaint.closedAt = new Date();
      timelineComment = complaint.rejectionReason;
      notifType = 'complaint_rejected';
      notifTitle = `Complaint ${complaint.complaintNumber} marked duplicate`;
      notifMessage = complaint.rejectionReason;
      break;
    }
    case 'approve_reopen': {
      if (complaint.reopenRequest?.status !== 'pending') {
        throw new AppError(
          'There is no pending reopening request for this complaint.',
          400,
          'NO_PENDING_REOPEN'
        );
      }
      nextStatus = COMPLAINT_STATUSES.REOPENED;
      assertTransitionAllowed(previousStatus, nextStatus);
      complaint.reopenRequest.status = 'approved';
      complaint.reopenRequest.reviewedBy = actor._id;
      complaint.reopenRequest.reviewedAt = new Date();
      complaint.reopenRequest.decisionNote = (comment || 'Reopening request approved.').trim();
      complaint.closedAt = null;
      timelineComment = `Reopening approved: ${complaint.reopenRequest.decisionNote}`;
      notifType = 'reopen_approved';
      notifTitle = `Complaint ${complaint.complaintNumber} reopened`;
      notifMessage = complaint.reopenRequest.decisionNote;
      break;
    }
    case 'decline_reopen': {
      if (complaint.reopenRequest?.status !== 'pending') {
        throw new AppError(
          'There is no pending reopening request for this complaint.',
          400,
          'NO_PENDING_REOPEN'
        );
      }
      const decisionNote = (reason || comment || '').trim();
      if (decisionNote.length < 5) {
        throw new AppError(
          'Provide a reason when declining a reopening request.',
          400,
          'DECISION_NOTE_REQUIRED'
        );
      }
      complaint.reopenRequest.status = 'declined';
      complaint.reopenRequest.reviewedBy = actor._id;
      complaint.reopenRequest.reviewedAt = new Date();
      complaint.reopenRequest.decisionNote = decisionNote;
      timelineComment = `Reopening declined: ${decisionNote}`;
      notifType = 'reopen_declined';
      notifTitle = `Reopening declined for ${complaint.complaintNumber}`;
      notifMessage = decisionNote;
      break;
    }
    default:
      throw new AppError('Unsupported review decision.', 400, 'INVALID_DECISION');
  }

  complaint.status = nextStatus;
  await complaint.save();

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: actor._id,
    previousStatus,
    newStatus: nextStatus,
    comment: timelineComment,
    isInternal: false,
  });

  await createNotifications({
    userIds: [complaint.citizenId],
    complaintId: complaint._id,
    type: notifType,
    title: notifTitle,
    message: notifMessage,
  });

  await recordAuditLog({
    actorId: actor._id,
    action: `complaint.review_${decision}`,
    targetType: 'Complaint',
    targetId: complaint._id,
    metadata: {
      complaintNumber: complaint.complaintNumber,
      previousStatus,
      newStatus: nextStatus,
    },
    ipAddress,
  });

  return complaint;
}

async function assignComplaint({ complaintId, actor, payload, ipAddress }) {
  const complaint = await Complaint.findById(complaintId);
  assertComplaintAccess(actor, complaint);

  if (![ROLES.KEBELE_ADMIN, ROLES.CITY_ADMIN].includes(actor.role)) {
    throw new AppError('Only authorized administrators can assign complaints.', 403, 'FORBIDDEN');
  }

  const { departmentId, assignedTo, notes } = payload;
  if (!departmentId && !assignedTo) {
    throw new AppError(
      'Specify a department or officer to assign.',
      400,
      'ASSIGNMENT_TARGET_REQUIRED'
    );
  }

  let department = null;
  if (departmentId) {
    department = await Department.findOne({ _id: departmentId, isActive: true });
    if (!department) {
      throw new AppError('Selected department is invalid or inactive.', 400, 'INVALID_DEPARTMENT');
    }
    if (
      actor.role === ROLES.KEBELE_ADMIN &&
      department.scope === 'kebele' &&
      department.kebeleId &&
      !getEffectiveKebeleIds(actor).includes(String(department.kebeleId))
    ) {
      throw new AppError(
        'Cannot assign to a department outside your Kebele scope.',
        403,
        'KEBELE_SCOPE_DENIED'
      );
    }
  }

  let officer = null;
  if (assignedTo) {
    officer = await User.findOne({
      _id: assignedTo,
      role: ROLES.DEPARTMENT_OFFICER,
      isActive: true,
    });
    if (!officer) {
      throw new AppError(
        'Selected officer must be an active department officer.',
        400,
        'INVALID_OFFICER'
      );
    }
    if (actor.role === ROLES.KEBELE_ADMIN) {
      const actorKebeles = getEffectiveKebeleIds(actor);
      const officerKebeles = getEffectiveKebeleIds(officer);
      const sharesKebele = officerKebeles.some((id) => actorKebeles.includes(id));
      if (!sharesKebele) {
        throw new AppError(
          'Cannot assign an officer outside your Kebele scope.',
          403,
          'KEBELE_SCOPE_DENIED'
        );
      }
    }
  }

  const previousStatus = complaint.status;
  if (
    previousStatus !== COMPLAINT_STATUSES.ASSIGNED &&
    previousStatus !== COMPLAINT_STATUSES.IN_PROGRESS
  ) {
    assertTransitionAllowed(previousStatus, COMPLAINT_STATUSES.ASSIGNED);
  }

  // Close prior active assignments for history integrity
  await Assignment.updateMany(
    { complaintId: complaint._id, status: 'active' },
    { $set: { status: 'reassigned', endedAt: new Date() } }
  );

  const assignment = await Assignment.create({
    complaintId: complaint._id,
    assignedBy: actor._id,
    assignedTo: officer ? officer._id : null,
    departmentId: department ? department._id : officer?.departmentId || null,
    notes: notes || '',
    status: 'active',
  });

  if (department) {
    complaint.departmentId = department._id;
  } else if (officer?.departmentId) {
    complaint.departmentId = officer.departmentId;
  }
  if (officer) {
    complaint.assignedTo = officer._id;
  }

  const nextStatus =
    previousStatus === COMPLAINT_STATUSES.IN_PROGRESS
      ? COMPLAINT_STATUSES.IN_PROGRESS
      : COMPLAINT_STATUSES.ASSIGNED;
  complaint.status = nextStatus;
  await complaint.save();

  const summaryParts = [];
  if (department) summaryParts.push(`Department: ${department.name}`);
  if (officer) summaryParts.push(`Officer: ${officer.fullName}`);
  const timelineComment =
    notes && notes.trim()
      ? `Assigned (${summaryParts.join(', ')}). ${notes.trim()}`
      : `Assigned (${summaryParts.join(', ')}).`;

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: actor._id,
    previousStatus,
    newStatus: nextStatus,
    comment: timelineComment,
    isInternal: false,
  });

  const notifyTargets = [complaint.citizenId];
  if (officer) notifyTargets.push(officer._id);
  await createNotifications({
    userIds: notifyTargets,
    complaintId: complaint._id,
    type: 'complaint_assigned',
    title: `Assignment updated for ${complaint.complaintNumber}`,
    message: timelineComment,
  });

  await recordAuditLog({
    actorId: actor._id,
    action: 'complaint.assigned',
    targetType: 'Complaint',
    targetId: complaint._id,
    metadata: {
      complaintNumber: complaint.complaintNumber,
      departmentId: department ? String(department._id) : null,
      assignedTo: officer ? String(officer._id) : null,
    },
    ipAddress,
  });

  return { complaint, assignment };
}

async function updateComplaintStatus({ complaintId, actor, payload, files = [], ipAddress }) {
  const complaint = await Complaint.findById(complaintId);
  assertComplaintAccess(actor, complaint);

  const {
    status: requestedStatus,
    comment = '',
    isInternal = false,
    recommendResolution = false,
    requestEscalation = false,
  } = payload;

  const previousStatus = complaint.status;

  if (actor.role === ROLES.DEPARTMENT_OFFICER) {
    // Officer workflow (Use Case 6.3, FR-014, FR-015): progress notes, evidence, resolution recommendation, or escalation request
    if (requestEscalation) {
      if (!comment || comment.trim().length < 5) {
        throw new AppError(
          'Provide a reason when requesting escalation to your administrator.',
          400,
          'COMMENT_REQUIRED'
        );
      }
      const { update } = await appendUpdateAndUpload({
        complaint,
        files,
        actorId: actor._id,
        previousStatus,
        newStatus: previousStatus,
        comment: `Officer escalation request: ${comment.trim()}`,
        isInternal: true,
      });
      await complaint.save();
      await notifyKebeleAdmins(complaint.kebeleId, {
        complaintId: complaint._id,
        type: 'officer_escalation_requested',
        title: `Escalation requested for ${complaint.complaintNumber}`,
        message: comment.trim().slice(0, 140),
      });
      await recordAuditLog({
        actorId: actor._id,
        action: 'complaint.officer_escalation_requested',
        targetType: 'Complaint',
        targetId: complaint._id,
        metadata: { complaintNumber: complaint.complaintNumber },
        ipAddress,
      });
      return { complaint, update };
    }

    if (recommendResolution) {
      if (!comment || comment.trim().length < 5) {
        throw new AppError(
          'A resolution recommendation note is required.',
          400,
          'RESOLUTION_NOTE_REQUIRED'
        );
      }
      const targetStatus =
        previousStatus === COMPLAINT_STATUSES.ASSIGNED
          ? COMPLAINT_STATUSES.IN_PROGRESS
          : previousStatus;
      assertTransitionAllowed(previousStatus, targetStatus);

      complaint.status = targetStatus;
      complaint.resolutionNote = comment.trim();
      complaint.resolutionRecommendedAt = new Date();

      const { update } = await appendUpdateAndUpload({
        complaint,
        files,
        actorId: actor._id,
        previousStatus,
        newStatus: targetStatus,
        comment: `Officer resolution recommendation: ${comment.trim()}`,
        isInternal: Boolean(isInternal),
      });
      await complaint.save();

      await notifyKebeleAdmins(complaint.kebeleId, {
        complaintId: complaint._id,
        type: 'resolution_recommended',
        title: `Resolution recommended for ${complaint.complaintNumber}`,
        message: `${actor.fullName} submitted a resolution recommendation for review.`,
      });
      await recordAuditLog({
        actorId: actor._id,
        action: 'complaint.resolution_recommended',
        targetType: 'Complaint',
        targetId: complaint._id,
        metadata: { complaintNumber: complaint.complaintNumber },
        ipAddress,
      });
      return { complaint, update };
    }

    const officerAllowedTargets = [
      COMPLAINT_STATUSES.IN_PROGRESS,
      COMPLAINT_STATUSES.NEEDS_INFORMATION,
    ];
    const nextStatus = requestedStatus || previousStatus;
    if (!officerAllowedTargets.includes(nextStatus) && nextStatus !== previousStatus) {
      throw new AppError(
        'Officers can move cases to In Progress or Needs Information, or submit a resolution recommendation.',
        403,
        'OFFICER_TRANSITION_RESTRICTED'
      );
    }
    assertTransitionAllowed(previousStatus, nextStatus);
    if (!comment.trim() && files.length === 0 && nextStatus === previousStatus) {
      throw new AppError(
        'Provide a progress note, status change, or evidence attachment.',
        400,
        'UPDATE_CONTENT_REQUIRED'
      );
    }

    complaint.status = nextStatus;
    const { update } = await appendUpdateAndUpload({
      complaint,
      files,
      actorId: actor._id,
      previousStatus,
      newStatus: nextStatus,
      comment: comment.trim() || `Status updated to ${nextStatus}.`,
      isInternal: Boolean(isInternal),
    });
    await complaint.save();

    if (!isInternal && nextStatus !== previousStatus) {
      await createNotifications({
        userIds: [complaint.citizenId],
        complaintId: complaint._id,
        type: 'status_changed',
        title: `Status update on ${complaint.complaintNumber}`,
        message: `Complaint status updated to ${nextStatus.replace(/_/g, ' ')}.`,
      });
    }

    await recordAuditLog({
      actorId: actor._id,
      action: 'complaint.status_updated',
      targetType: 'Complaint',
      targetId: complaint._id,
      metadata: { previousStatus, newStatus: nextStatus },
      ipAddress,
    });

    return { complaint, update };
  }

  // Kebele Admin & City Admin authorized status transitions
  if (![ROLES.KEBELE_ADMIN, ROLES.CITY_ADMIN].includes(actor.role)) {
    throw new AppError('You do not have permission to update complaint status.', 403, 'FORBIDDEN');
  }

  if (!requestedStatus) {
    if (!comment.trim() && files.length === 0) {
      throw new AppError('Provide a status, note, or attachment.', 400, 'UPDATE_CONTENT_REQUIRED');
    }
    const { update } = await appendUpdateAndUpload({
      complaint,
      files,
      actorId: actor._id,
      previousStatus,
      newStatus: previousStatus,
      comment: comment.trim(),
      isInternal: Boolean(isInternal),
    });
    await complaint.save();
    return { complaint, update };
  }

  if (requestedStatus === COMPLAINT_STATUSES.ESCALATED) {
    throw new AppError(
      'Use the escalation endpoint to escalate a complaint with a reason.',
      400,
      'USE_ESCALATION_ENDPOINT'
    );
  }

  assertTransitionAllowed(previousStatus, requestedStatus);

  if (requestedStatus === COMPLAINT_STATUSES.RESOLVED) {
    const resolvedText = (comment || complaint.resolutionNote || '').trim();
    if (resolvedText.length < 5) {
      throw new AppError(
        'A resolution note is required before marking a complaint Resolved.',
        400,
        'RESOLUTION_NOTE_REQUIRED'
      );
    }
    complaint.resolutionNote = resolvedText;
    complaint.resolvedAt = new Date();
    await Assignment.updateMany(
      { complaintId: complaint._id, status: 'active' },
      { $set: { status: 'completed', endedAt: new Date() } }
    );
  } else if (requestedStatus === COMPLAINT_STATUSES.CLOSED) {
    complaint.closedAt = new Date();
  } else if (requestedStatus === COMPLAINT_STATUSES.REJECTED) {
    if (!comment || comment.trim().length < 5) {
      throw new AppError('A rejection reason is required.', 400, 'REJECTION_REASON_REQUIRED');
    }
    complaint.rejectionReason = comment.trim();
    complaint.closedAt = new Date();
  }

  complaint.status = requestedStatus;
  const { update } = await appendUpdateAndUpload({
    complaint,
    files,
    actorId: actor._id,
    previousStatus,
    newStatus: requestedStatus,
    comment: comment.trim() || `Status updated to ${requestedStatus.replace(/_/g, ' ')}.`,
    isInternal: Boolean(isInternal),
  });
  await complaint.save();

  if (!isInternal) {
    await createNotifications({
      userIds: [complaint.citizenId],
      complaintId: complaint._id,
      type:
        requestedStatus === COMPLAINT_STATUSES.RESOLVED
          ? 'complaint_resolved'
          : 'status_changed',
      title: `Update on ${complaint.complaintNumber}`,
      message:
        requestedStatus === COMPLAINT_STATUSES.RESOLVED
          ? 'Your complaint has been marked Resolved. You may submit feedback.'
          : `Status updated to ${requestedStatus.replace(/_/g, ' ')}.`,
    });
  }

  await recordAuditLog({
    actorId: actor._id,
    action: 'complaint.status_updated',
    targetType: 'Complaint',
    targetId: complaint._id,
    metadata: {
      complaintNumber: complaint.complaintNumber,
      previousStatus,
      newStatus: requestedStatus,
    },
    ipAddress,
  });

  return { complaint, update };
}

async function escalateComplaint({ complaintId, actor, payload, ipAddress }) {
  const complaint = await Complaint.findById(complaintId);
  assertComplaintAccess(actor, complaint);

  if (actor.role !== ROLES.KEBELE_ADMIN) {
    throw new AppError(
      'Only Kebele Administrators can escalate cases to City Administration.',
      403,
      'FORBIDDEN'
    );
  }

  const previousStatus = complaint.status;
  assertTransitionAllowed(previousStatus, COMPLAINT_STATUSES.ESCALATED);

  const reason = payload.reason.trim();
  complaint.status = COMPLAINT_STATUSES.ESCALATED;
  await complaint.save();

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    actorId: actor._id,
    previousStatus,
    newStatus: COMPLAINT_STATUSES.ESCALATED,
    comment: `Escalated to City Administration: ${reason}`,
    isInternal: Boolean(payload.isInternal),
  });

  await Promise.all([
    notifyRoleUsers(ROLES.CITY_ADMIN, {
      complaintId: complaint._id,
      type: 'complaint_escalated',
      title: `Escalated case ${complaint.complaintNumber}`,
      message: reason.slice(0, 140),
    }),
    createNotifications({
      userIds: [complaint.citizenId],
      complaintId: complaint._id,
      type: 'complaint_escalated',
      title: `Complaint ${complaint.complaintNumber} escalated`,
      message: 'Your complaint was escalated to Shashemene City Administration for coordination.',
    }),
  ]);

  await recordAuditLog({
    actorId: actor._id,
    action: 'complaint.escalated',
    targetType: 'Complaint',
    targetId: complaint._id,
    metadata: {
      complaintNumber: complaint.complaintNumber,
      previousStatus,
      reason,
    },
    ipAddress,
  });

  return complaint;
}

module.exports = {
  reviewComplaint,
  assignComplaint,
  updateComplaintStatus,
  escalateComplaint,
};
