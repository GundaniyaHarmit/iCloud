const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');

// Send Message using Phone Number
router.post('/send', async (req, res) => {
  const { senderId, receiverNumber, text, messageType, fileData, fileName, fileSize, audioDuration } = req.body;

  try {
    const receiver = await User.findOne({ phoneNumber: receiverNumber });
    if (!receiver) {
      return res.status(404).json({ message: "Recipient not found with this number" });
    }

    const newMessage = new Message({
      senderId,
      receiverId: receiver._id,
      text,
      messageType: messageType || 'text',
      fileData: fileData || undefined,
      fileName: fileName || undefined,
      fileSize: fileSize || undefined,
      audioDuration: audioDuration || undefined
    });

    await newMessage.save();
    res.status(201).json(newMessage);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update message (Edit)
router.put('/edit/:id', async (req, res) => {
  const { text } = req.body;
  try {
    const updatedMessage = await Message.findByIdAndUpdate(
      req.params.id,
      { text, isEdited: true },
      { new: true }
    );
    if (!updatedMessage) return res.status(404).json({ message: "Message not found" });
    res.json(updatedMessage);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete message (Mark as deleted)
router.delete('/delete/:id', async (req, res) => {
  try {
    const deletedMessage = await Message.findByIdAndUpdate(
      req.params.id,
      { text: "", isDeleted: true },
      { new: true }
    );
    if (!deletedMessage) return res.status(404).json({ message: "Message not found" });
    res.json(deletedMessage);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get conversation list (users you've chatted with)
router.get('/conversations/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const messages = await Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }]
    }).sort({ createdAt: -1 });

    const conversationUsers = new Set();
    messages.forEach(msg => {
      if (msg.senderId && msg.senderId.toString() !== userId) {
        conversationUsers.add(msg.senderId.toString());
      }
      if (msg.receiverId && msg.receiverId.toString() !== userId) {
        conversationUsers.add(msg.receiverId.toString());
      }
    });

    const userIds = Array.from(conversationUsers);
    const users = await User.find({ _id: { $in: userIds } }, 'fullname phoneNumber profilePhoto');
    
    // Attach last message to each user
    const usersWithLastMsg = await Promise.all(users.map(async (u) => {
        const lastMsg = await Message.findOne({
            $or: [
                { senderId: userId, receiverId: u._id },
                { senderId: u._id, receiverId: userId }
            ]
        }).sort({ createdAt: -1 });
        return { 
          ...u.toObject(), 
          id: u._id, 
          lastMessage: lastMsg 
        };
    }));

    // Sort by last message time (descending)
    usersWithLastMsg.sort((a, b) => {
        const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
        const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
        return timeB - timeA;
    });

    res.json(usersWithLastMsg);
  } catch (err) {
    console.error("[MESSAGES] Conversations Fetch Error:", err);
    res.status(500).json({ message: "Internal server error fetching conversations" });
  }
});

// Get Messages between two users
router.get('/:senderId/:receiverId', async (req, res) => {
  const { senderId, receiverId } = req.params;
  
  if (senderId === 'null' || receiverId === 'null') {
    return res.json([]);
  }

  try {
    const messages = await Message.find({
      $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId }
      ]
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Clear entire chat history between two users
router.delete('/clear/:senderId/:receiverId', async (req, res) => {
  const { senderId, receiverId } = req.params;
  try {
    await Message.deleteMany({
      $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId }
      ]
    });
    res.json({ message: "Chat history cleared" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
