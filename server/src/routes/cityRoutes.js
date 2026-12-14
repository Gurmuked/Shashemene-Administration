const express = require('express');
const cityController = require('../controllers/cityController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/domain');
const { dateRangeQuerySchema } = require('../validators/kebeleValidators');
const {
  cityComplaintsQuerySchema,
  coordinateEscalationSchema,
  createKebeleSchema,
  updateKebeleSchema,
  createCityDepartmentSchema,
  updateCityDepartmentSchema,
} = require('../validators/adminValidators');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.CITY_ADMIN));

router.get('/dashboard', validate(dateRangeQuerySchema), cityController.getCityDashboard);
router.get(
  '/complaints',
  validate(cityComplaintsQuerySchema),
  cityController.listCityComplaints
);
router.get('/escalations', cityController.listCityEscalations);
router.post(
  '/escalations/:id/coordinate',
  validate(coordinateEscalationSchema),
  cityController.coordinateEscalation
);
router.get('/kebeles', cityController.listAllKebeles);
router.post('/kebeles', validate(createKebeleSchema), cityController.createKebele);
router.patch('/kebeles/:id', validate(updateKebeleSchema), cityController.updateKebele);
router.get('/departments', cityController.listAllDepartments);
router.post(
  '/departments',
  validate(createCityDepartmentSchema),
  cityController.createCityDepartment
);
router.patch(
  '/departments/:id',
  validate(updateCityDepartmentSchema),
  cityController.updateCityDepartment
);
router.get('/reports', validate(dateRangeQuerySchema), cityController.getCityReports);

module.exports = router;
