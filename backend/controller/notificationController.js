const asyncHandler = require('express-async-handler');
const Notification = require('../models/Notification');

const getNotifications = asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ recipient: req.user._id })
        .populate('sender', 'username profilePicture')
        .populate('post', 'content image')
        .sort({ createdAt: -1 })
        .limit(50);
    const unreadCount = await Notification.countDocuments({
        recipient: req.user._id,
        read: false
    });
    res.json({ notifications, unreadCount });
});

const markNotificationRead = asyncHandler(async (req, res) => {
    const notification = await Notification.findOneAndUpdate(
        { _id: req.params.id, recipient: req.user._id },
        { $set: { read: true } },
        { new: true }
    );
    if (!notification) {
        return res.status(404).json({ message: 'Notification not found' });
    }
    res.json(notification);
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
    await Notification.updateMany(
        { recipient: req.user._id, read: false },
        { $set: { read: true } }
    );
    res.json({ message: 'All notifications marked as read' });
});

module.exports = {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
};
