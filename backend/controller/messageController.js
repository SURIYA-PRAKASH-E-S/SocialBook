const asyncHandler = require('express-async-handler');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const mongoose = require('mongoose');

const getConversations = asyncHandler(async (req, res) => {
    const conversations = await Conversation.find({
        participants: req.user._id
    })
        .populate('participants', 'username profilePicture')
        .populate({
            path: 'latestMessage',
            populate: { path: 'sender', select: 'username profilePicture' }
        })
        .sort({ latestMessageAt: -1 });

    res.json(conversations);
});

const getOrCreateConversation = asyncHandler(async (req, res) => {
    const otherUserId = req.params.userId;
    if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
        return res.status(404).json({ message: 'User does not exist' });
    }
    if (otherUserId === req.user._id.toString()) {
        return res.status(400).json({ message: 'You cannot start a conversation with yourself' });
    }

    const otherUser = await User.findById(otherUserId).select('_id');
    if (!otherUser) {
        return res.status(404).json({ message: 'User does not exist' });
    }

    let conversation = await Conversation.findOne({
        participants: { $all: [req.user._id, otherUserId], $size: 2 }
    });

    if (!conversation) {
        conversation = await Conversation.create({
            participants: [req.user._id, otherUserId]
        });
    }

    conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'username profilePicture');
    res.status(200).json(conversation);
});

const getMessages = asyncHandler(async (req, res) => {
    const conversation = await Conversation.findOne({
        _id: req.params.conversationId,
        participants: req.user._id
    });
    if (!conversation) {
        return res.status(404).json({ message: 'Conversation not found' });
    }

    const messages = await Message.find({ conversation: conversation._id })
        .populate('sender', 'username profilePicture')
        .sort({ createdAt: 1 });
    res.json(messages);
});

const markMessagesRead = asyncHandler(async (req, res) => {
    const conversation = await Conversation.findOne({
        _id: req.params.conversationId,
        participants: req.user._id
    });
    if (!conversation) {
        return res.status(404).json({ message: 'Conversation not found' });
    }

    await Message.updateMany(
        {
            conversation: conversation._id,
            sender: { $ne: req.user._id },
            readAt: null
        },
        { $set: { readAt: new Date() } }
    );
    res.json({ message: 'Messages marked as read' });
});

module.exports = {
    getConversations,
    getOrCreateConversation,
    getMessages,
    markMessagesRead
};
