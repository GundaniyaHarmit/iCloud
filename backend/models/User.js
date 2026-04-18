const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullname: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
  },
  profilePhoto: {
    type: String,
    default: '',
  },
  theme: {
    type: String,
    default: 'linear-gradient(135deg, #1d976c 0%, #93f9b9 100%)',
  },
}, { 
  timestamps: true,
  bufferCommands: false 
});

module.exports = mongoose.model('User', userSchema);
