const express = require('express');
const kebeleController = require('../controllers/kebeleController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/domain');
const {
  kebeleComplaintsQuerySchema,
  dateRangeQuerySchema,
  createOfficerSchema,
  updateOfficerSchema,
  createKebeleDepartmentSchema,
  updateKebeleDepartmentSchema,
} = require('../validators/kebeleValidators');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.KEBELE_ADMIN));

router.get('/dashboard', validate(dateRangeQuerySchema), kebeleController.getDashboard);
router.get(
  '/complaints',
  validate(kebeleComplaintsQuerySchema),
  kebeleController.listComplaints
);
router.get('/assignments', kebeleController.listAssignments);
router.get('/officers', kebeleController.listOfficers);
router.post('/officers', validate(createOfficerSchema), kebeleController.createOfficer);
router.patch(
  '/officers/:id',
  validate(updateOfficerSchema),
  kebeleController.updateOfficer
);
router.get('/departments', kebeleController.listDepartments);
router.post(
  '/departments',
  validate(createKebeleDepartmentSchema),
  kebeleController.createDepartment
);
router.patch(
  '/departments/:id',
  validate(updateKebeleDepartmentSchema),
  kebeleController.updateDepartment
);
router.get('/escalations', kebeleController.listEscalations);
router.get('/reports', validate(dateRangeQuerySchema), kebeleController.getReports);

module.exports = router;
