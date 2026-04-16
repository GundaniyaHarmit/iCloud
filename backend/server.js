const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const mailRoutes = require('./routes/mail');
const serviceRoutes = require('./routes/services');
const adminRoutes = require('./routes/admin');
const messageRoutes = require('./routes/messages');
const contactRoutes = require('./routes/contacts');
const callsRoutes = require('./routes/calls');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Global Request Logger
app.use((req, res, next) => {
  console.log(`[INCOMING] ${req.method} ${req.url}`);
  next();
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', authRoutes);
app.use('/api/mail', mailRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/calls', callsRoutes);

// Socket.io Signaling for WebRTC (Audio Calls)
const users = {}; // userId -> socketId

io.on('connection', (socket) => {
  console.log('[SOCKET] User connected:', socket.id);

  socket.on('join', (userId) => {
    users[userId] = socket.id;
    console.log(`[SOCKET] User ${userId} joined with socket ${socket.id}`);
  });

  socket.on('callUser', ({ userToCall, signalData, from, name }) => {
    const targetSocketId = users[userToCall];
    if (targetSocketId) {
        io.to(targetSocketId).emit('callUser', { signal: signalData, from, name });
    }
  });

  socket.on('answerCall', (data) => {
    const targetSocketId = users[data.to];
    if (targetSocketId) {
        io.to(targetSocketId).emit('callAccepted', data.signal);
    }
  });

  socket.on('endCall', ({ to }) => {
    const targetSocketId = users[to];
    if (targetSocketId) {
        io.to(targetSocketId).emit('callEnded');
    }
  });

  socket.on('disconnect', () => {
    // Remove user mapping
    for (const userId in users) {
      if (users[userId] === socket.id) {
        delete users[userId];
        break;
      }
    }
    console.log('[SOCKET] User disconnected');
  });
});

// MongoDB connection
mongoose.set('strictQuery', false);
mongoose.connect(process.env.MONGO_URI);

const db = mongoose.connection;
db.once('open', async () => {
    console.log('MongoDB Connected');
    // Auto-seed Admin
    try { 
      const Admin = require('./models/Admin');
      const bcrypt = require('bcryptjs');
      const existingAdmin = await Admin.findOne({ adminId: 'admin' });
      if (!existingAdmin) {
        const hash = await bcrypt.hash('admin123', 10);
        await Admin.create({ adminId: 'admin', password: hash });
      }
    } catch (e) { console.log('Admin auto-seed error:', e.message); }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: "File is too large. Maximum limit is 1GB." });
  }
  res.status(err.status || 500).json({ 
    message: err.message || "Internal Server Error",
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
