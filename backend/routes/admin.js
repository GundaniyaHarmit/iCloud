const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Mail = require('../models/Mail');
const { Photo, Note, CalendarEvent, CloudFile: File } = require('../models/Services');
const Contact = require('../models/Contact');


const router = express.Router();

// Seed Admin (One-time or if not exists)
router.post('/seed', async (req, res) => {
  try {
    const existingAdmin = await Admin.findOne({ adminId: 'admin' });
    if (existingAdmin) return res.json({ message: "Admin already exists" });

    const hashedPassword = await bcrypt.hash('admin123', 10);
    const newAdmin = new Admin({ adminId: 'admin', password: hashedPassword });
    await newAdmin.save();
    res.json({ message: "Seed successful. User: admin, Pass: admin123" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Admin Login
router.post('/login', async (req, res) => {
  const { adminId, password } = req.body;
  try {
    const admin = await Admin.findOne({ adminId });
    if (!admin) return res.status(400).json({ message: "Admin not found" });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: admin._id, isAdmin: true }, process.env.JWT_SECRET || 'secret', { expiresIn: '2h' });
    res.json({ token, admin: { id: admin._id, adminId: admin.adminId } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Get All Data
router.get('/data', async (req, res) => {
  try {
    console.log("[ADMIN] Fetching admins...");
    const admins = await Admin.find().select('-password');
    console.log("[ADMIN] Fetching users...");
    const users = await User.find();
    console.log("[ADMIN] Fetching mails...");
    const mails = await Mail.find().populate('senderId', 'fullname');
    console.log("[ADMIN] Fetching photos...");
    const photos = await Photo.find().populate('userId', 'fullname');
    console.log("[ADMIN] Fetching notes...");
    const notes = await Note.find().populate('userId', 'fullname');
    console.log("[ADMIN] Fetching events...");
    const events = await CalendarEvent.find().populate('userId', 'fullname');
    console.log("[ADMIN] Fetching files...");
    const files = await File.find().populate('userId', 'fullname');
    console.log("[ADMIN] Fetching contacts...");
    const contacts = await Contact.find().populate('userId', 'fullname');

    res.json({
      admins,
      users,
      mails,
      photos,
      notes,
      events,
      files,
      contacts
    });
  } catch (err) { 
    console.error("[ADMIN DATA ERROR]", err);
    res.status(500).json({ message: err.message }); 
  }
});

// Add New Admin
router.post('/add', async (req, res) => {
  const { adminId, password } = req.body;
  console.log("Adding New Admin Attempt:", adminId);
  try {
    const existing = await Admin.findOne({ adminId });
    if (existing) return res.status(400).json({ message: "Admin ID already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = new Admin({ adminId, password: hashedPassword });
    await newAdmin.save();
    res.status(201).json({ message: "Admin added successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Update Admin Credentials
router.put('/update/:id', async (req, res) => {
  const { adminId, password } = req.body;
  try {
    const updateData = {};
    if (adminId) {
        // Check if new adminId is already taken
        const existing = await Admin.findOne({ adminId, _id: { $ne: req.params.id } });
        if (existing) return res.status(400).json({ message: "Admin ID already exists" });
        updateData.adminId = adminId;
    }
    if (password) {
        updateData.password = await bcrypt.hash(password, 10);
    }
    
    await Admin.findByIdAndUpdate(req.params.id, updateData);
    res.json({ message: "Admin credentials updated successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete Admin
router.delete('/delete/:id', async (req, res) => {
  try {
    const count = await Admin.countDocuments();
    if (count <= 1) return res.status(400).json({ message: "Cannot delete the last admin" });
    
    await Admin.findByIdAndDelete(req.params.id);
    res.json({ message: "Admin deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Add New User (for Admin)
router.post('/users/add', async (req, res) => {
  const { fullname, email, password, phoneNumber } = req.body;
  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "User already exists with this email" });

    const hashedPassword = await bcrypt.hash(password || 'user123', 10);
    const newUser = new User({ fullname, email, password: hashedPassword, phoneNumber });
    await newUser.save();
    res.status(201).json({ message: "User created successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// --- Data Management Deletions ---

// Delete User
router.delete('/users/delete/:id', async (req, res) => {
  console.log("Admin Request: Delete User ID", req.params.id);
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "User deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete Mail
router.delete('/mails/delete/:id', async (req, res) => {
  try {
    await Mail.findByIdAndDelete(req.params.id);
    res.json({ message: "Mail deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete Photo
router.delete('/photos/delete/:id', async (req, res) => {
  try {
    await Photo.findByIdAndDelete(req.params.id);
    res.json({ message: "Photo deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete Note
router.delete('/notes/delete/:id', async (req, res) => {
  try {
    await Note.findByIdAndDelete(req.params.id);
    res.json({ message: "Note deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete Event
router.delete('/events/delete/:id', async (req, res) => {
  try {
    await CalendarEvent.findByIdAndDelete(req.params.id);
    res.json({ message: "Event deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});


// Delete File
router.delete('/files/delete/:id', async (req, res) => {
  try {
    await File.findByIdAndDelete(req.params.id);
    res.json({ message: "File deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/contacts/delete/:id', async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.json({ message: "Contact deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Update Routes for Administration
router.put('/users/update/:id', async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    } else {
      delete updateData.password; // Don't overwrite with empty if not provided
    }
    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/mails/update/:id', async (req, res) => {
  try {
    const mail = await Mail.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(mail);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/photos/update/:id', async (req, res) => {
  try {
    const photo = await Photo.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(photo);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/notes/update/:id', async (req, res) => {
  try {
    const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(note);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/events/update/:id', async (req, res) => {
  try {
    const event = await CalendarEvent.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(event);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/files/update/:id', async (req, res) => {
  try {
    const file = await File.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(file);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/contacts/update/:id', async (req, res) => {
  try {
    const contact = await Contact.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(contact);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
