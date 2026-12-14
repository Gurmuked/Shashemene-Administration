const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Notification } = require('../models');

async function listMyNotifications(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { userId: req.user._id };

  if (req.query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, isRead: false }),
  ]);

  return sendSuccess(res, {
    message: 'Notifications retrieved.',
    data: {
      notifications,
      unreadCount,
    },
    meta: buildPaginationMeta({ page, limit, total }),
  });
}

async function markNotificationRead(req, res) {
  const notification = await Notification.findById(req.params.id);
  if (!notification) {
    throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
  }
  if (String(notification.userId) !== String(req.user._id)) {
    throw new AppError(
      'You cannot modify another user notification.',
      403,
      'FORBIDDEN'
    );
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return sendSuccess(res, {
    message: 'Notification marked as read.',
    data: { notification },
  });
}

async function markAllNotificationsRead(req, res) {
  const result = await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return sendSuccess(res, {
    message: 'All unread notifications marked as read.',
    data: { updatedCount: result.modifiedCount },
  });
}

module.exports = {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
