const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const catalogRoutes = require('./catalogRoutes');
const complaintRoutes = require('./complaintRoutes');
const notificationRoutes = require('./notificationRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/', catalogRoutes);
router.use('/complaints', complaintRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;
