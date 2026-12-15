const mongoose = require('mongoose');

const conversationSchema = mongoose.Schema({
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }],
    latestMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message'
    },
    latestMessageAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

conversationSchema.index({ participants: 1, latestMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
