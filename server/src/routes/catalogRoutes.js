const express = require('express');
const catalogController = require('../controllers/catalogController');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/domain');
const {
  createCategorySchema,
  updateCategorySchema,
} = require('../validators/adminValidators');

const router = express.Router();

router.get('/kebeles', catalogController.listKebeles);
router.get('/categories', catalogController.listCategories);
router.get('/public/summary', catalogController.getPublicSummary);
router.post(
  '/categories',
  authenticate,
  authorizeRoles(ROLES.CITY_ADMIN, ROLES.SYSTEM_ADMIN),
  validate(createCategorySchema),
  adminController.createCategory
);
router.patch(
  '/categories/:id',
  authenticate,
  authorizeRoles(ROLES.CITY_ADMIN, ROLES.SYSTEM_ADMIN),
  validate(updateCategorySchema),
  adminController.updateCategory
);

module.exports = router;
