const mongoose = require('mongoose');
const PostSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        default: ''
    },
    image: {
        type: String,
        default: null
    },
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    comments: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        content: {type: String, required: true},
        createdAt: {type: Date, default: Date.now}
    }]
}, { timestamps: true });

const Post = mongoose.model('Post', PostSchema);
module.exports = Post;