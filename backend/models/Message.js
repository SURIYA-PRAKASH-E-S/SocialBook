const mongoose = require('mongoose');

const messageSchema = mongoose.Schema({
    conversation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conversation',
        required: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        trim: true,
        maxlength: 2000,
        required: true
    },
    deliveredAt: {
        type: Date
    },
    readAt: {
        type: Date
    }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
