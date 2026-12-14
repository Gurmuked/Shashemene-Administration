const express = require('express');
const officerController = require('../controllers/officerController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { ROLES } = require('../constants/domain');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.DEPARTMENT_OFFICER));
router.get('/dashboard', officerController.getOfficerDashboard);

module.exports = router;
