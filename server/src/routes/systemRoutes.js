const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { ROLES } = require('../constants/domain');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.SYSTEM_ADMIN));
router.get('/overview', adminController.getSystemOverview);

module.exports = router;
