const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { ROLES } = require('../constants/domain');

const router = express.Router();

router.use(
  authenticate,
  authorizeRoles(ROLES.CITY_ADMIN, ROLES.SYSTEM_ADMIN, ROLES.KEBELE_ADMIN)
);
router.get('/', adminController.listAuditLogs);

module.exports = router;
