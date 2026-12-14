const { COMPLAINT_STATUSES } = require('../constants/domain');
const { Complaint } = require('../models');
const { sendSuccess } = require('../utils/apiResponse');

async function getOfficerDashboard(req, res) {
  const officerId = req.user._id;

  const [grouped, recentAssigned] = await Promise.all([
    Complaint.aggregate([
      { $match: { assignedTo: officerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.find({ assignedTo: officerId })
      .populate('categoryId', 'name slug')
      .populate('kebeleId', 'name code')
      .populate('departmentId', 'name code')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const byStatus = Object.fromEntries(grouped.map((g) => [g._id, g.count]));
  const totalAssigned = grouped.reduce((acc, g) => acc + g.count, 0);

  return sendSuccess(res, {
    message: 'Officer dashboard metrics retrieved.',
    data: {
      counts: {
        totalAssigned,
        assigned: byStatus[COMPLAINT_STATUSES.ASSIGNED] || 0,
        inProgress: byStatus[COMPLAINT_STATUSES.IN_PROGRESS] || 0,
        needsInformation: byStatus[COMPLAINT_STATUSES.NEEDS_INFORMATION] || 0,
        resolved:
          (byStatus[COMPLAINT_STATUSES.RESOLVED] || 0) +
          (byStatus[COMPLAINT_STATUSES.CLOSED] || 0),
      },
      recentAssigned,
    },
  });
}

module.exports = {
  getOfficerDashboard,
};
