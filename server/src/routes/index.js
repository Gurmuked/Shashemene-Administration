const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const catalogRoutes = require('./catalogRoutes');
const complaintRoutes = require('./complaintRoutes');
const notificationRoutes = require('./notificationRoutes');
const kebeleRoutes = require('./kebeleRoutes');
const officerRoutes = require('./officerRoutes');
const cityRoutes = require('./cityRoutes');
const userRoutes = require('./userRoutes');
const announcementRoutes = require('./announcementRoutes');
const auditRoutes = require('./auditRoutes');
const settingRoutes = require('./settingRoutes');
const systemRoutes = require('./systemRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/', catalogRoutes);
router.use('/complaints', complaintRoutes);
router.use('/notifications', notificationRoutes);
router.use('/kebele', kebeleRoutes);
router.use('/officer', officerRoutes);
router.use('/city', cityRoutes);
router.use('/users', userRoutes);
router.use('/announcements', announcementRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/settings', settingRoutes);
router.use('/system', systemRoutes);

module.exports = router;
