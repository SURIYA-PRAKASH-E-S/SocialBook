const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
    profilePicture: {
      type: String,
      default: ""
    },
    bio: {
      type: String,
      default: "",
      maxlength: 500
    },
    location: {
      type: String,
      default: "",
      maxlength: 100
    },
    website: {
      type: String,
      default: "",
      maxlength: 200
    },
    followers:[{
      type:mongoose.Schema.Types.ObjectId,
      ref: "User",
    }],
    followings:[{
      type:mongoose.Schema.Types.ObjectId,
      ref: "User",
    }],
    twoFactorAuth: {
      type: Boolean,
      default: false
    },
    twoFactorAuthSecret: {
      type: String
    }
  },{
    timestamps: true
  });

  userSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
  }

  userSchema.pre('save', async function() {
    if(!this.isModified('password')) {
      return;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  });

  const User = mongoose.model('User', userSchema);
  module.exports = User;