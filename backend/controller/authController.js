const User=require('../models/User');
const generateToken=require('../utils/generateToken');
const { generateTwoFactorAuthSecret,verifyToken}=require('../utils/twoFactorAuth');


exports.signup=async(req,res)=>{
    const {username,email,password}=req.body;
    try{
        if (!username || !email || !password) {
            return res.status(400).json({message:'Username, email, and password are required'});
        }
        if (username.trim().length < 3) {
            return res.status(400).json({message:'Username must be at least 3 characters'});
        }
        if (password.length < 6) {
            return res.status(400).json({message:'Password must be at least 6 characters'});
        }
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email)) {
            return res.status(400).json({message:'Invalid email address'});
        }
        const userExistsemail=await User.findOne({email});
        const userExists=await User.findOne({username});
        if(userExistsemail || userExists){
            return res.status(400).json({message:'User already exists'});
        }
        const secret=await generateTwoFactorAuthSecret(email);
        const user=await User.create({
            username,
            email,
            password,
            twoFactorAuthSecret: secret.base32
        });
        const token=generateToken(user._id);
        res.status(201).json({message:'User created successfully',_id:user._id,username:user.username,email:user.email,token});
    }catch(error){
        res.status(500).json({message:'Error creating user'});
    }
};



exports.login = async (req, res) => {
    const { email, password, token: twoFactorToken, otp } = req.body;
    const submittedOtp = twoFactorToken ?? otp;

    try {
        const user = await User.findOne({ email });

        // Check user and password
        if (!user || !(await user.matchPassword(password))) {
            return res.status(400).json({
                message: 'Invalid credentials'
            });
        }

        // Verify 2FA only if enabled
        if (user.twoFactorAuth === true) {

            if (!submittedOtp) {
                return res.status(400).json({
                    message: 'Two-factor authentication token required'
                });
            }

            if (!user.twoFactorAuthSecret) {
                return res.status(409).json({
                    message: 'Two-factor authentication is not configured'
                });
            }

            const isTokenValid = verifyToken(
                submittedOtp,
                user.twoFactorAuthSecret
            );

            if (!isTokenValid) {
                return res.status(401).json({
                    message: 'Invalid two-factor authentication token'
                });
            }
        }

        // Generate JWT
        const jwtToken = generateToken(user._id);

        return res.status(200).json({
            message: 'Login successful',
            _id: user._id,
            username: user.username,
            email: user.email,
            token: jwtToken,
            secret: user.twoFactorAuth,
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Error logging in'
        });
    }
};

// Enable Two-Factor Authentication
exports.enableTwoFactorAuth = async (req, res) => {
    const user=await User.findById(req.user._id);

    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }
    let secretBase32 = user.twoFactorAuthSecret;
    let otpauthUrl;

    if (!secretBase32) {
        const secret = await generateTwoFactorAuthSecret(user.email);
        secretBase32 = secret.base32;
        user.twoFactorAuthSecret = secretBase32;
    }

    otpauthUrl = require('speakeasy').otpauthURL({
        secret: secretBase32,
        label: `SocialBook (${user.email})`,
        issuer: 'SocialBook',
        encoding: 'base32',
        algorithm: 'sha1',
        digits: 6,
        period: 30
    });

    user.twoFactorAuth = true;
    await user.save();

    return res.status(200).json({
        message: 'Two-factor authentication enabled',
        secret: otpauthUrl
    });

}
