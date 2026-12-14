const { Kebele, Category } = require('../models');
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

async function listCategories(_req, res) {
  const categories = await Category.find({ isActive: true })
    .select('name slug description examples defaultPriority routingGuidance isActive')
    .sort({ name: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'Active complaint categories retrieved.',
    data: { categories },
  });
}

module.exports = {
  listKebeles,
  listCategories,
};
