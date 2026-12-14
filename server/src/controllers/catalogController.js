const { Kebele, Category, Complaint } = require('../models');
const { COMPLAINT_STATUSES } = require('../constants/domain');
const { sendSuccess } = require('../utils/apiResponse');

async function listKebeles(_req, res) {
  const kebeles = await Kebele.find({ isActive: true })
    .select('name code description isActive isSampleFixture')
    .sort({ code: 1, name: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'Active Kebeles retrieved.',
    data: { kebeles },
  });
}

async function listCategories(req, res) {
  const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
  const categories = await Category.find(filter)
    .select('name slug description examples defaultPriority routingGuidance isActive')
    .sort({ name: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'Complaint categories retrieved.',
    data: { categories },
  });
}

async function getPublicSummary(_req, res) {
  const [totalComplaints, resolvedComplaints, activeKebeles, activeCategories] =
    await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({
        status: { $in: [COMPLAINT_STATUSES.RESOLVED, COMPLAINT_STATUSES.CLOSED] },
      }),
      Kebele.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: true }),
    ]);

  return sendSuccess(res, {
    message: 'Verified public summary retrieved.',
    data: {
      totalComplaints,
      resolvedComplaints,
      activeKebeles,
      activeCategories,
    },
  });
}

module.exports = {
  listKebeles,
  listCategories,
  getPublicSummary,
};
