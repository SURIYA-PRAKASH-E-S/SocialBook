const express = require('express');
const router = express.Router();
const {
    uploadProfilePicture,
    getUserProfile,
    updateUserProfile,
    searchUsers,
    followUser,
    unfollowUser,
    getPublicProfile,
    getFollowers,
    getFollowing
} = require('../controller/userController');
const { protect } = require('../middleware/authMiddleware');


router.route('/profile/upload').post( protect, uploadProfilePicture);
router.route('/profile').get( protect, getUserProfile).put( protect, updateUserProfile);
router.route('/search').get( protect, searchUsers);
router.route('/follow/:id').post( protect, followUser);
router.route('/unfollow/:id').post( protect, unfollowUser);
router.route('/:id/profile').get(protect, getPublicProfile);
router.route('/:id/followers').get(protect, getFollowers);
router.route('/:id/following').get(protect, getFollowing);


module.exports = router;