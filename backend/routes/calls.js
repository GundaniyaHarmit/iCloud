const express = require('express');
const router = express.Router();
const Call = require('../models/Call');
const User = require('../models/User');
const Message = require('../models/Message');

// Save a call log
router.post('/log', async (req, res) => {
  const { callerId, receiverId, status, duration, type } = req.body;
  try {
    const newCall = new Call({
      callerId,
      receiverId,
      status,
      duration,
      type: type || 'audio'
    });
    await newCall.save();

    // Also save to chat history
    const callMessage = new Message({
      senderId: callerId,
      receiverId: receiverId,
      messageType: 'call',
      callStatus: status,
      callDuration: duration,
      text: status === 'missed' ? 'Missed voice call' : `Voice call ended (${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')})`
    });
    await callMessage.save();

    res.status(201).json({ call: newCall, message: callMessage });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get call history for a user
router.get('/history/:userId', async (req, res) => {
  try {
    const calls = await Call.find({
      $or: [{ callerId: req.params.userId }, { receiverId: req.params.userId }]
    })
    .populate('callerId', 'fullname phoneNumber profilePhoto')
    .populate('receiverId', 'fullname phoneNumber profilePhoto')
    .sort({ createdAt: -1 });
    res.json(calls);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
