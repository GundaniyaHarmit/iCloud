const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  text: {
    type: String,
    required: function() { return !this.isDeleted && this.messageType === 'text'; },
  },
  fileData: {
    type: String, // base64 payload (for audio/images/docs)
  },
  fileName: {
    type: String, // original file name
  },
  fileSize: {
    type: String, // human readable size
  },
  audioDuration: {
    type: Number, // in seconds (for audio only)
  },
  messageType: {
    type: String,
    enum: ['text', 'call', 'audio', 'image', 'document'],
    default: 'text',
  },
  callDuration: {
    type: Number, // in seconds
  },
  callStatus: {
    type: String,
    enum: ['missed', 'accepted', 'rejected', 'ended'],
  },
  isEdited: {
    type: Boolean,
    default: false,
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
}, { 
  timestamps: true,
  bufferCommands: false 
});

module.exports = mongoose.model('Message', messageSchema);
