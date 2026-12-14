const { COMPLAINT_STATUSES } = require('../constants/domain');
const { Complaint, Feedback, Kebele, SystemSetting } = require('../models');

function buildDateFilter(from, to) {
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setUTCHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
}

async function computeScopeAnalytics(baseMatch = {}, { from, to } = {}) {
  const match = { ...baseMatch };
  const dateRange = buildDateFilter(from, to);
  if (dateRange) {
    match.createdAt = dateRange;
  }

  const slaSetting = await SystemSetting.findOne({ key: 'slaTargetsConfigured' }).lean();
  const slaConfigured = Boolean(slaSetting?.value);

  const [
    totalComplaints,
    statusBreakdown,
    categoryBreakdown,
    priorityBreakdown,
    resolutionStats,
    overdueCount,
    recentComplaints,
    matchingComplaintIds,
    dailyTrendAgg,
  ] = await Promise.all([
    Complaint.countDocuments(match),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          categoryId: '$_id',
          name: { $ifNull: ['$category.name', 'Uncategorized'] },
          slug: '$category.slug',
          count: 1,
          _id: 0,
        },
      },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      {
        $match: {
          ...match,
          resolvedAt: { $ne: null },
        },
      },
      {
        $project: {
          resolutionMs: { $subtract: ['$resolvedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: null,
          resolvedCount: { $sum: 1 },
          avgResolutionMs: { $avg: '$resolutionMs' },
        },
      },
    ]),
    slaConfigured
      ? Complaint.countDocuments({
          ...match,
          dueAt: { $ne: null, $lt: new Date() },
          status: {
            $nin: [
              COMPLAINT_STATUSES.RESOLVED,
              COMPLAINT_STATUSES.CLOSED,
              COMPLAINT_STATUSES.REJECTED,
            ],
          },
        })
      : Promise.resolve(0),
    Complaint.find(match)
      .populate('categoryId', 'name slug')
      .populate('kebeleId', 'name code')
      .populate('assignedTo', 'fullName')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Complaint.find(match).select('_id').lean(),
    Complaint.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          submitted: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$status',
                    [COMPLAINT_STATUSES.RESOLVED, COMPLAINT_STATUSES.CLOSED],
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
  ]);

  const ids = matchingComplaintIds.map((d) => d._id);
  const feedbackAgg =
    ids.length > 0
      ? await Feedback.aggregate([
          { $match: { complaintId: { $in: ids } } },
          {
            $group: {
              _id: null,
              totalFeedback: { $sum: 1 },
              averageRating: { $avg: '$rating' },
              confirmedCount: {
                $sum: { $cond: [{ $eq: ['$resolutionConfirmed', true] }, 1, 0] },
              },
            },
          },
        ])
      : [];

  const countsByStatus = {};
  for (const row of statusBreakdown) {
    countsByStatus[row._id] = row.count;
  }

  const countsByPriority = {};
  for (const row of priorityBreakdown) {
    countsByPriority[row._id] = row.count;
  }

  const awaitingReview =
    (countsByStatus[COMPLAINT_STATUSES.SUBMITTED] || 0) +
    (countsByStatus[COMPLAINT_STATUSES.UNDER_REVIEW] || 0) +
    (countsByStatus[COMPLAINT_STATUSES.REOPENED] || 0);

  const assignedAndInProgress =
    (countsByStatus[COMPLAINT_STATUSES.ASSIGNED] || 0) +
    (countsByStatus[COMPLAINT_STATUSES.IN_PROGRESS] || 0);

  const resolvedAndClosed =
    (countsByStatus[COMPLAINT_STATUSES.RESOLVED] || 0) +
    (countsByStatus[COMPLAINT_STATUSES.CLOSED] || 0);

  const reopenedCount = countsByStatus[COMPLAINT_STATUSES.REOPENED] || 0;
  const escalatedCount = countsByStatus[COMPLAINT_STATUSES.ESCALATED] || 0;

  const avgMs = resolutionStats[0]?.avgResolutionMs;
  const averageResolutionHours =
    typeof avgMs === 'number' ? Number((avgMs / (1000 * 60 * 60)).toFixed(2)) : null;

  const fb = feedbackAgg[0] || {};
  return {
    totalComplaints,
    countsByStatus,
    countsByPriority,
    categoryBreakdown,
    summary: {
      awaitingReview,
      assignedAndInProgress,
      escalatedCount,
      resolvedAndClosed,
      reopenedCount,
      rejectedCount: countsByStatus[COMPLAINT_STATUSES.REJECTED] || 0,
      overdueCount,
      slaConfigured,
      averageResolutionHours,
      resolutionRatePercent:
        totalComplaints > 0
          ? Number(((resolvedAndClosed / totalComplaints) * 100).toFixed(1))
          : 0,
      feedbackCount: fb.totalFeedback || 0,
      averageRating:
        typeof fb.averageRating === 'number'
          ? Number(fb.averageRating.toFixed(2))
          : null,
      confirmedResolutionCount: fb.confirmedCount || 0,
    },
    recentComplaints,
    dailyTrend: dailyTrendAgg.map((row) => ({
      date: row._id,
      submitted: row.submitted,
      resolved: row.resolved,
    })),
  };
}

function escapeCsvField(val) {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildComplaintsCsv(complaints = []) {
  const headers = [
    'ComplaintNumber',
    'Title',
    'Category',
    'Kebele',
    'Priority',
    'Status',
    'Department',
    'CreatedAt',
    'ResolvedAt',
  ];
  const rows = complaints.map((c) => [
    c.complaintNumber,
    c.title,
    c.categoryId?.name || '',
    c.kebeleId?.name || '',
    c.priority,
    c.status,
    c.departmentId?.name || '',
    c.createdAt ? new Date(c.createdAt).toISOString() : '',
    c.resolvedAt ? new Date(c.resolvedAt).toISOString() : '',
  ]);

  return [headers, ...rows]
    .map((line) => line.map(escapeCsvField).join(','))
    .join('\n');
}

async function computeKebeleComparison({ from, to } = {}) {
  const match = {};
  const dateRange = buildDateFilter(from, to);
  if (dateRange) {
    match.createdAt = dateRange;
  }

  const [kebeles, agg] = await Promise.all([
    Kebele.find({ isActive: true }).select('name code').sort({ code: 1 }).lean(),
    Complaint.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$kebeleId',
          total: { $sum: 1 },
          escalated: {
            $sum: {
              $cond: [{ $eq: ['$status', COMPLAINT_STATUSES.ESCALATED] }, 1, 0],
            },
          },
          resolved: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$status',
                    [COMPLAINT_STATUSES.RESOLVED, COMPLAINT_STATUSES.CLOSED],
                  ],
                },
                1,
                0,
              ],
            },
          },
          open: {
            $sum: {
              $cond: [
                {
                  $not: {
                    $in: [
                      '$status',
                      [
                        COMPLAINT_STATUSES.RESOLVED,
                        COMPLAINT_STATUSES.CLOSED,
                        COMPLAINT_STATUSES.REJECTED,
                      ],
                    ],
                  },
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const byKebeleId = Object.fromEntries(agg.map((row) => [String(row._id), row]));
  return kebeles.map((k) => {
    const stats = byKebeleId[String(k._id)] || {};
    return {
      kebeleId: k._id,
      name: k.name,
      code: k.code,
      total: stats.total || 0,
      open: stats.open || 0,
      escalated: stats.escalated || 0,
      resolved: stats.resolved || 0,
    };
  });
}

module.exports = {
  computeScopeAnalytics,
  buildComplaintsCsv,
  computeKebeleComparison,
};
