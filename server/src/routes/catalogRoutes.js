const express = require('express');
const catalogController = require('../controllers/catalogController');

const router = express.Router();

router.get('/kebeles', catalogController.listKebeles);
router.get('/categories', catalogController.listCategories);

module.exports = router;
