const { Notification, User } = require('../models');
const { ROLES } = require('../constants/domain');

async function createNotifications({
  userIds = [],
  complaintId = null,
  type,
  title,
  message,
}) {
  const uniqueIds = Array.from(
    new Set(userIds.filter(Boolean).map((id) => String(id)))
  );
  if (uniqueIds.length === 0) return [];

  const docs = uniqueIds.map((userId) => ({
    userId,
    complaintId,
    type,
    title,
    message,
    isRead: false,
  }));

  return Notification.insertMany(docs);
}

async function notifyKebeleAdmins(
  kebeleId,
  { complaintId = null, type, title, message }
) {
  if (!kebeleId) return [];
  const admins = await User.find({
    role: ROLES.KEBELE_ADMIN,
    isActive: true,
    $or: [{ kebeleId }, { kebeleIds: kebeleId }],
  })
    .select('_id')
    .lean();

  return createNotifications({
    userIds: admins.map((a) => a._id),
    complaintId,
    type,
    title,
    message,
  });
}

module.exports = {
  createNotifications,
  notifyKebeleAdmins,
};
