const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/domain');
const {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} = require('../validators/adminValidators');

const router = express.Router();

router.get('/public', adminController.listPublicAnnouncements);

router.get('/', authenticate, adminController.listScopedAnnouncements);
router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.CITY_ADMIN, ROLES.KEBELE_ADMIN),
  validate(createAnnouncementSchema),
  adminController.createAnnouncement
);
router.patch(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.CITY_ADMIN, ROLES.KEBELE_ADMIN),
  validate(updateAnnouncementSchema),
  adminController.updateAnnouncement
);

module.exports = router;
