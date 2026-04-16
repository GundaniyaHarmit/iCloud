const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  adminId: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
}, { 
  timestamps: true,
  bufferCommands: false, // Disable buffering for this model
  autoIndex: true 
});

module.exports = mongoose.model('Admin', adminSchema);
