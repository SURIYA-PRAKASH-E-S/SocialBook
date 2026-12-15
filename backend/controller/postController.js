const asyncHandler = require('express-async-handler');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Post = require('../models/Post');
const Notification = require('../models/Notification');

const uploadDirectory = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDirectory),
    filename: (req, file, cb) => {
        const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9.-]/g, '_');
        cb(null, `${Date.now()}-${safeName}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only JPEG, JPG, PNG, and WebP images are allowed'));
        }
    }
});

const getPosts = asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 30);

    const [posts, total] = await Promise.all([
        Post.find()
            .populate('user', 'username profilePicture')
            .populate('comments.user', 'username profilePicture')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Post.countDocuments()
    ]);

    res.json({
        posts,
        page,
        pages: Math.ceil(total / limit),
        total
    });
});

const getPostById = asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id)
        .populate('user', 'username profilePicture')
        .populate('comments.user', 'username profilePicture');

    if (!post) {
        return res.status(404).json({ message: 'Post not found' });
    }
    res.json(post);
});

const createPost = [
    upload.single('image'),
    asyncHandler(async (req, res) => {
        const content = (req.body.content || '').trim();
        if (!content && !req.file) {
            return res.status(400).json({ message: 'Post content or image is required' });
        }
        if (content.length > 2000) {
            return res.status(400).json({ message: 'Post content must be 2000 characters or fewer' });
        }

        const post = await Post.create({
            user: req.user._id,
            content,
            image: req.file ? `/uploads/${req.file.filename}` : null
        });

        const populatedPost = await Post.findById(post._id)
            .populate('user', 'username profilePicture');
        res.status(201).json(populatedPost);
    })
];

const updatePost = [
    upload.single('image'),
    asyncHandler(async (req, res) => {
        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }
        if (post.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'You can only edit your own posts' });
        }

        if (typeof req.body.content === 'string') {
            const content = req.body.content.trim();
            if (content.length > 2000) {
                return res.status(400).json({ message: 'Post content must be 2000 characters or fewer' });
            }
            post.content = content;
        }
        if (!post.content && !req.file && !post.image) {
            return res.status(400).json({ message: 'Post content or image is required' });
        }
        if (req.file) {
            if (post.image) {
                const oldImagePath = path.join(uploadDirectory, path.basename(post.image));
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
            post.image = `/uploads/${req.file.filename}`;
        }

        await post.save();
        const populatedPost = await Post.findById(post._id)
            .populate('user', 'username profilePicture');
        res.json(populatedPost);
    })
];

const deletePost = asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
        return res.status(404).json({ message: 'Post not found' });
    }
    if (post.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only delete your own posts' });
    }

    if (post.image) {
        const imagePath = path.join(uploadDirectory, path.basename(post.image));
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }
    }
    await post.deleteOne();
    res.json({ message: 'Post deleted successfully' });
});

const togglePostLike = asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
        return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user._id.toString();
    const liked = post.likes.some((id) => id.toString() === userId);
    if (liked) {
        post.likes = post.likes.filter((id) => id.toString() !== userId);
    } else {
        post.likes.push(req.user._id);
    }
    await post.save();

    if (!liked && post.user.toString() !== userId) {
        const notification = await Notification.create({
            recipient: post.user,
            sender: req.user._id,
            type: 'like',
            post: post._id
        });
        await notification.populate('sender', 'username profilePicture');
        req.app.get('io')?.to(post.user.toString()).emit('notification:new', notification);
    }

    res.json({
        liked: !liked,
        likesCount: post.likes.length
    });
});

const addComment = asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
        return res.status(404).json({ message: 'Post not found' });
    }

    const content = (req.body.content || '').trim();
    if (!content) {
        return res.status(400).json({ message: 'Comment content is required' });
    }
    if (content.length > 500) {
        return res.status(400).json({ message: 'Comment must be 500 characters or fewer' });
    }

    post.comments.push({
        user: req.user._id,
        content
    });
    await post.save();

    if (post.user.toString() !== req.user._id.toString()) {
        const notification = await Notification.create({
            recipient: post.user,
            sender: req.user._id,
            type: 'comment',
            post: post._id
        });
        await notification.populate('sender', 'username profilePicture');
        req.app.get('io')?.to(post.user.toString()).emit('notification:new', notification);
    }

    const savedComment = post.comments[post.comments.length - 1];
    await post.populate('comments.user', 'username profilePicture');
    const populatedComment = post.comments.find(
        (comment) => comment._id.toString() === savedComment._id.toString()
    );

    res.status(201).json(populatedComment);
});

const deleteComment = asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) {
        return res.status(404).json({ message: 'Post not found' });
    }

    const comment = post.comments.id(req.params.commentId);
    if (!comment) {
        return res.status(404).json({ message: 'Comment not found' });
    }
    if (comment.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only delete your own comments' });
    }

    post.comments = post.comments.filter(
        (item) => item._id.toString() !== req.params.commentId
    );
    await post.save();
    res.json({ message: 'Comment deleted successfully' });
});

module.exports = {
    getPosts,
    getPostById,
    createPost,
    updatePost,
    deletePost,
    togglePostLike,
    addComment,
    deleteComment
};
