const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/domain');
const {
  listUsersQuerySchema,
  createAdminUserSchema,
  updateUserRoleScopeSchema,
} = require('../validators/adminValidators');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.CITY_ADMIN, ROLES.SYSTEM_ADMIN));

router.get('/', validate(listUsersQuerySchema), adminController.listUsers);
router.post('/', validate(createAdminUserSchema), adminController.createUserAccount);
router.patch(
  '/:id/role',
  validate(updateUserRoleScopeSchema),
  adminController.updateUserRoleAndScope
);

module.exports = router;
