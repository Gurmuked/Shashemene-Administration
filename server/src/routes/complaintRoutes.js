const express = require('express');
const complaintController = require('../controllers/complaintController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { trackingLimiter } = require('../middleware/rateLimiter');
const { handleComplaintUpload } = require('../middleware/upload');
const { ROLES } = require('../constants/domain');
const {
  createComplaintSchema,
  listComplaintsSchema,
  complaintIdParamSchema,
  attachmentParamSchema,
  trackReferenceSchema,
  citizenUpdateComplaintSchema,
  feedbackSchema,
  reopenSchema,
  reviewComplaintSchema,
  assignComplaintSchema,
  statusUpdateSchema,
  escalateComplaintSchema,
} = require('../validators/complaintValidators');

const router = express.Router();

router.get(
  '/track/:reference',
  trackingLimiter,
  validate(trackReferenceSchema),
  complaintController.trackComplaintPublic
);

router.get(
  '/my/summary',
  authenticate,
  authorizeRoles(ROLES.CITIZEN),
  complaintController.getMyCitizenSummary
);

router.get(
  '/my',
  authenticate,
  authorizeRoles(ROLES.CITIZEN),
  validate(listComplaintsSchema),
  complaintController.listMyComplaints
);

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.CITIZEN),
  handleComplaintUpload,
  validate(createComplaintSchema),
  complaintController.createComplaint
);

router.get(
  '/',
  authenticate,
  authorizeRoles(ROLES.KEBELE_ADMIN, ROLES.DEPARTMENT_OFFICER, ROLES.CITY_ADMIN),
  validate(listComplaintsSchema),
  complaintController.listScopedComplaints
);

router.get(
  '/:id/attachments/:attachmentId',
  authenticate,
  validate(attachmentParamSchema),
  complaintController.downloadAttachment
);

router.get(
  '/:id',
  authenticate,
  validate(complaintIdParamSchema),
  complaintController.getComplaintById
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.CITIZEN),
  handleComplaintUpload,
  validate(citizenUpdateComplaintSchema),
  complaintController.updateComplaintByCitizen
);

router.post(
  '/:id/feedback',
  authenticate,
  authorizeRoles(ROLES.CITIZEN),
  validate(feedbackSchema),
  complaintController.submitFeedback
);

router.post(
  '/:id/reopen',
  authenticate,
  authorizeRoles(ROLES.CITIZEN),
  validate(reopenSchema),
  complaintController.requestReopening
);

router.post(
  '/:id/review',
  authenticate,
  authorizeRoles(ROLES.KEBELE_ADMIN, ROLES.CITY_ADMIN),
  validate(reviewComplaintSchema),
  complaintController.reviewComplaintAction
);

router.post(
  '/:id/assign',
  authenticate,
  authorizeRoles(ROLES.KEBELE_ADMIN, ROLES.CITY_ADMIN),
  validate(assignComplaintSchema),
  complaintController.assignComplaintAction
);

router.post(
  '/:id/status',
  authenticate,
  authorizeRoles(ROLES.KEBELE_ADMIN, ROLES.DEPARTMENT_OFFICER, ROLES.CITY_ADMIN),
  handleComplaintUpload,
  validate(statusUpdateSchema),
  complaintController.updateComplaintStatusAction
);

router.post(
  '/:id/escalate',
  authenticate,
  authorizeRoles(ROLES.KEBELE_ADMIN),
  validate(escalateComplaintSchema),
  complaintController.escalateComplaintAction
);

module.exports = router;
