const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
    getConversations,
    getOrCreateConversation,
    getMessages,
    markMessagesRead
} = require('../controller/messageController');

const router = express.Router();

router.get('/conversations', protect, getConversations);
router.post('/conversations/:userId', protect, getOrCreateConversation);
router.get('/conversations/:conversationId/messages', protect, getMessages);
router.put('/conversations/:conversationId/read', protect, markMessagesRead);

module.exports = router;
