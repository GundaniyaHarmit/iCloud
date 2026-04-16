const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    default: '',
  },
  phone: {
    type: String,
    required: true,
  },
}, { 
  timestamps: true,
  bufferCommands: false 
});

module.exports = mongoose.model('Contact', contactSchema);
