const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
    getPosts,
    getPostById,
    createPost,
    updatePost,
    deletePost,
    togglePostLike,
    addComment,
    deleteComment
} = require('../controller/postController');

const router = express.Router();

router.route('/')
    .get(protect, getPosts)
    .post(protect, createPost);
router.route('/:id')
    .get(protect, getPostById)
    .put(protect, updatePost)
    .delete(protect, deletePost);
router.post('/:id/like', protect, togglePostLike);
router.post('/:id/comments', protect, addComment);
router.delete('/:id/comments/:commentId', protect, deleteComment);

module.exports = router;
