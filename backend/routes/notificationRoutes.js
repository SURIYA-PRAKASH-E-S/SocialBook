const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
} = require('../controller/notificationController');

const router = express.Router();

router.get('/', protect, getNotifications);
router.put('/read-all', protect, markAllNotificationsRead);
router.put('/:id/read', protect, markNotificationRead);

module.exports = router;
