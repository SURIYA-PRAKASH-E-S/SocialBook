const asyncHandler = require('express-async-handler');
const multer = require('multer');
const path = require('path');
const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');


// set up multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});


//upload middleware
const upload = multer({ storage , fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
        cb(null, true);
    } else {
        cb(new Error('Only .jpeg, .jpg, and .png files are allowed!'));
    }
}, limits: { fileSize: 5 * 1024 * 1024 }});


// @routes POST /api/users/profile/upload
const uploadProfilePicture = [
    upload.single('profilePicture'),
    asyncHandler(async (req, res) => {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (!req.file) {
            return res.status(400).json({ message: 'Profile picture is required' });
        }
        user.profilePicture =`/uploads/${req.file.filename}`;
        await user.save();
        res.json({ message: 'Profile picture uploaded successfully',profilePicture: user.profilePicture });
    })
]


// @routes GET /api/users/profile/:id
const getUserProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
        .select('-password -twoFactorAuthSecret')
        .populate('followers', 'username profilePicture')
        .populate('followings', 'username profilePicture');
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }
    const postsCount = await Post.countDocuments({ user: user._id });
    res.json({ ...user.toObject(), postsCount });
});

// @routes PUT /api/users/profile/:id
const updateUserProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }
    else{
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : user.username;
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : user.email;
    if (username.length < 3) {
        return res.status(400).json({ message: 'Username must be at least 3 characters' });
    }
    const duplicate = await User.findOne({
        _id: { $ne: user._id },
        $or: [{ username }, { email }]
    });
    if (duplicate) {
        return res.status(400).json({ message: 'Username or email is already in use' });
    }
    user.username = username;
    user.email = email;
    if (typeof req.body.bio === 'string') user.bio = req.body.bio;
    if (typeof req.body.location === 'string') user.location = req.body.location;
    if (typeof req.body.website === 'string') user.website = req.body.website;
    if (req.body.password) {
        user.password = req.body.password;
    }
    const updateUser=await user.save();
    res.json({ message: 'Profile updated successfully', 
        _id: updateUser._id, 
        username: updateUser.username, 
        email: updateUser.email, 
        profilePicture: updateUser.profilePicture,
        followers: updateUser.followers,
        following: updateUser.following,
     });
    }
});

//@routes GET /api/users/search
const searchUsers = asyncHandler(async (req, res) => {
    const keyword = (req.query.keyword || '').trim();
    if (!keyword) return res.json([]);
    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = await User.find({
        username: { $regex: escapedKeyword, $options: 'i' }
    }).select('_id username profilePicture followers followings');
    res.json(users);

});

//@routes POST /api/users/follow/:id
const followUser = asyncHandler(async (req, res) => {
    const userToFollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!userToFollow) {
        return res.status(404).json({ message: 'User to follow not found' });
    }
    if (userToFollow._id.toString() === currentUser._id.toString()) {
        return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    // Check if the current user is already following the user
    if (currentUser.followings.some((id) => id.toString() === userToFollow._id.toString())) {
        return res.status(400).json({ message: 'You are already following this user' });
    }

    // Add the user to the current user's following list
    currentUser.followings.push(userToFollow._id);
    await currentUser.save();

    // Add the current user to the user's followers list
    userToFollow.followers.push(currentUser._id);
    await userToFollow.save();

    const notification = await Notification.create({
        recipient: userToFollow._id,
        sender: currentUser._id,
        type: 'follow'
    });
    await notification.populate('sender', 'username profilePicture');
    req.app.get('io')?.to(userToFollow._id.toString()).emit('notification:new', notification);

    res.json({ message: 'User followed successfully' });
});

const unfollowUser = asyncHandler(async (req, res) => {
    const userToUnfollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!userToUnfollow) {
        return res.status(404).json({ message: 'User to unfollow not found' });
    }

    if (!currentUser) {
        return res.status(404).json({ message: 'Current user not found' });
    }

    // Check if the current user is following the user
    if (!currentUser.followings.some((id) => id.toString() === userToUnfollow._id.toString())) {
        return res.status(400).json({ message: 'You are not following this user' });
    }

    // Remove the user from the current user's following list
    currentUser.followings = currentUser.followings.filter(
        (id) => id.toString() !== userToUnfollow._id.toString()
    );
    await currentUser.save();

    // Remove the current user from the user's followers list
    userToUnfollow.followers = userToUnfollow.followers.filter(
        (id) => id.toString() !== currentUser._id.toString()
    );
    await userToUnfollow.save();

    res.json({ message: 'User unfollowed successfully' });
});

const getPublicProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id)
        .select('username profilePicture bio location website followers followings')
        .populate('followers', 'username profilePicture')
        .populate('followings', 'username profilePicture');
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }
    const postsCount = await Post.countDocuments({ user: user._id });
    res.json({ ...user.toObject(), postsCount });
});

const getFollowers = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id)
        .populate('followers', 'username profilePicture');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user.followers);
});

const getFollowing = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id)
        .populate('followings', 'username profilePicture');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user.followings);
});

module.exports = {
    uploadProfilePicture,
    getUserProfile,
    updateUserProfile,
    searchUsers,
    followUser,
    unfollowUser,
    getPublicProfile,
    getFollowers,
    getFollowing
};

