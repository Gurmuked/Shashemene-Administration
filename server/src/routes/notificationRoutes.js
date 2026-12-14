const express = require('express');
const { z } = require('zod');
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

const idParamSchema = {
  params: z.object({
    id: z.string().trim().regex(/^[0-9a-fA-F]{24}$/, 'Invalid notification ID.'),
  }),
};

router.use(authenticate);

router.get('/', notificationController.listMyNotifications);
router.patch('/read-all', notificationController.markAllNotificationsRead);
router.patch('/:id/read', validate(idParamSchema), notificationController.markNotificationRead);

module.exports = router;
