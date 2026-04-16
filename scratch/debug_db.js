const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const MessageSchema = new mongoose.Schema({
  senderId: mongoose.Schema.Types.ObjectId,
  receiverId: mongoose.Schema.Types.ObjectId,
  text: String
});

const UserSchema = new mongoose.Schema({
    fullname: String,
    email: String
});

const Message = mongoose.model('Message', MessageSchema);
const User = mongoose.model('User', UserSchema);

async function checkData() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const userId = '69d5f83931a20fdf2ec1e7bd';
    console.log('Checking conversations for user:', userId);

    const messages = await Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }]
    });

    console.log(`Found ${messages.length} messages`);

    const conversationUsers = new Set();
    messages.forEach(msg => {
      console.log(`Checking message: ${msg._id}, sender: ${msg.senderId}, receiver: ${msg.receiverId}`);
      if (msg.senderId && msg.senderId.toString() !== userId) {
        conversationUsers.add(msg.senderId.toString());
      }
      if (msg.receiverId && msg.receiverId.toString() !== userId) {
        conversationUsers.add(msg.receiverId.toString());
      }
    });

    const userIds = Array.from(conversationUsers);
    console.log('Conversation User IDs:', userIds);

    for (const uid of userIds) {
        try {
            const user = await User.findById(uid);
            console.log(`User ${uid}: ${user ? user.fullname : 'NOT FOUND'}`);
        } catch (e) {
            console.error(`Error finding user ${uid}:`, e.message);
        }
    }

    console.log('Check complete');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

checkData();
