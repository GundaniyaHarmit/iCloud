const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Mail = require('../models/Mail');
const { Photo, Note, CalendarEvent, CloudFile: File } = require('../models/Services');
const upload = require('../middleware/upload');


const router = express.Router();

// Get all users (Contacts)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, 'fullname email phoneNumber profilePhoto');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Find user by phone number
router.get('/find/:phoneNumber', async (req, res) => {
  try {
    const user = await User.findOne({ phoneNumber: req.params.phoneNumber }, 'fullname email phoneNumber profilePhoto');
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Register
router.post('/register', async (req, res) => {
  const { fullname, email, password, confirmPassword, phoneNumber } = req.body;

  if (password !== confirmPassword) {
    return res.status(400).json({ message: "Passwords don't match" });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ fullname, email, phoneNumber, password: hashedPassword });
    await newUser.save();

    // Auto-login after registration
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
    
    res.status(201).json({ 
      message: "User created successfully", 
      token, 
      user: { id: newUser._id, fullname: newUser.fullname, email: newUser.email, phoneNumber: newUser.phoneNumber, profilePhoto: newUser.profilePhoto, theme: newUser.theme } 
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
    res.json({ token, user: { id: user._id, fullname: user.fullname, email: user.email, phoneNumber: user.phoneNumber, profilePhoto: user.profilePhoto, theme: user.theme } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update Profile
router.put('/update/:id', upload.single('profilePhoto'), async (req, res) => {
  const { fullname, email, theme } = req.body;
  let profilePhoto = req.body.profilePhoto;

  if (req.file) {
    profilePhoto = `http://localhost:5000/uploads/${req.file.filename}`;
  }

  try {
    // If email is being changed, check if it's already taken
    if (email) {
      const existingUser = await User.findOne({ email, _id: { $ne: req.params.id } });
      if (existingUser) {
        return res.status(400).json({ message: "Email already in use by another account" });
      }
    }

    const oldUser = await User.findById(req.params.id);
    if (!oldUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const oldEmail = oldUser.email;

    const updateData = {};
    if (fullname) updateData.fullname = fullname;
    if (profilePhoto) updateData.profilePhoto = profilePhoto;
    if (email) updateData.email = email;
    if (theme) updateData.theme = theme;

    const user = await User.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { new: true }
    );

    // Sync other collections if email changed
    if (email && email !== oldEmail) {
      await Mail.updateMany({ recipient: oldEmail }, { recipient: email });
    }

    res.json({ id: user._id, fullname: user.fullname, email: user.email, profilePhoto: user.profilePhoto, theme: user.theme });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Forgot Email / Account Recovery (Reset Email)
router.post('/reset-email', async (req, res) => {
  const { fullname, password, newEmail } = req.body;

  try {
    // 1. Find user by fullname
    const user = await User.findOne({ fullname });
    if (!user) {
      return res.status(404).json({ message: "User with this name not found" });
    }

    // 2. Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 3. Check if new email is already taken
    const emailTaken = await User.findOne({ email: newEmail });
    if (emailTaken) {
      return res.status(400).json({ message: "The new email is already in use by another account" });
    }

    const oldEmail = user.email;

    // 4. Update Email
    user.email = newEmail;
    await user.save();

    // 5. Sync Mail collection (update recipient for received mails)
    await Mail.updateMany({ recipient: oldEmail }, { recipient: newEmail });

    res.json({ message: "Email updated successfully! You can now log in with your new email." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete Account (Nuclear Option)
router.delete('/delete/:id', async (req, res) => {
  console.log("CRITICAL: Nuclear Account Purge requested for User:", req.params.id);
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // 1. Delete all associated data
    await Photo.deleteMany({ userId });
    await Note.deleteMany({ userId });
    await CalendarEvent.deleteMany({ userId });
    await File.deleteMany({ userId });
    await Mail.deleteMany({ senderId: userId }); // Delete sent mails
    
    // 2. Delete the user
    await User.findByIdAndDelete(userId);

    res.json({ message: "Account and all associated data deleted permanently." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
