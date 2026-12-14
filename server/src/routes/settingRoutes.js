const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/domain');
const { updateSettingSchema } = require('../validators/adminValidators');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.CITY_ADMIN, ROLES.SYSTEM_ADMIN));
router.get('/', adminController.listSettings);
router.patch('/:key', validate(updateSettingSchema), adminController.updateSetting);

module.exports = router;
