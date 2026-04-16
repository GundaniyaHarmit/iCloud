const express = require('express');
const mongoose = require('mongoose');
const { Photo, Note, CalendarEvent, CloudFile } = require('../models/Services');

const upload = require('../middleware/upload');

const router = express.Router();



// --- Photos ---
router.delete('/photo-delete/:id', async (req, res) => {
  const photoId = req.params.id;
  console.log(`[SERVICE] Forced Delete Hit: ${photoId}`);
  try {
    const deletedPhoto = await Photo.findByIdAndDelete(photoId);
    if (!deletedPhoto) return res.status(404).json({ message: "DB: ID Not Found" });
    res.json({ message: "Photo Purged" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/photos/:id', async (req, res) => {
  try {
    const photo = await Photo.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(photo);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/photos/add', upload.single('image'), async (req, res) => {
  console.log("Gallery Upload Attempt for User:", req.body.userId);
  try {
    const { userId, caption } = req.body;
    let url = req.body.url;

    if (req.file) {
      url = `http://localhost:5000/uploads/${req.file.filename}`;
    }

    const photo = new Photo({ userId, url, caption });
    await photo.save();
    res.status(201).json(photo);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/photos/:userId', async (req, res) => {
  try {
    const photos = await Photo.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(photos);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// --- Notes ---
router.post('/notes/add', async (req, res) => {
  const { userId, title, content } = req.body;
  try {
    const note = new Note({ userId, title, content });
    await note.save();
    res.status(201).json(note);
  } catch (err) {
    console.error("Note Add Error:", err);
    res.status(400).json({ message: err.message });
  }
});

router.get('/notes/:userId', async (req, res) => {
  try {
    const notes = await Note.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(notes);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/notes/:id', async (req, res) => {
  console.log("Service Request: Delete Note ID", req.params.id);
  try {
    await Note.findByIdAndDelete(req.params.id);
    res.json({ message: "Note deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/notes/:id', async (req, res) => {
  try {
    const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(note);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// --- Events ---
router.post('/events/add', async (req, res) => {
  console.log("Adding Event:", req.body);
  const { userId, title, date, location } = req.body;
  try {
    if (!userId || !title || !date) {
      return res.status(400).json({ message: "userId, title, and date are required" });
    }
    const event = new CalendarEvent({ userId, title, date, location });
    await event.save();
    res.status(201).json(event);
  } catch (err) { 
    console.error("Event Add Error:", err);
    res.status(400).json({ message: err.message }); 
  }
});

router.get('/events/:userId', async (req, res) => {
  try {
    const events = await CalendarEvent.find({ userId: req.params.userId }).sort({ date: 1 });
    res.json(events);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/events/:id', async (req, res) => {
  console.log("Service Request: Delete Event ID", req.params.id);
  try {
    await CalendarEvent.findByIdAndDelete(req.params.id);
    res.json({ message: "Event deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/events/:id', async (req, res) => {
  console.log("Service Request: Update Event ID", req.params.id, "Data:", req.body);
  try {
    const event = await CalendarEvent.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(event);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// --- Files ---
router.post('/files/add', (req, res, next) => {
    // Explicitly handle multer to catch its errors separately
    upload.single('file')(req, res, (err) => {
        if (err) {
            console.error("[DRIVE] Multer Error:", err.message);
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(413).json({ message: "File is too large. Max 1GB permitted." });
            }
            return res.status(500).json({ message: "Multer processing failed.", details: err.message });
        }
        next();
    });
}, async (req, res) => {
    console.log("[DRIVE] Processing upload for user:", req.body.userId);
    
    try {
        // 1. Connection Check
        if (mongoose.connection.readyState !== 1) {
            return res.status(500).json({ message: "Database connection lost. Please try again." });
        }

        // 2. Data Validation
        const userId = req.body.userId;
        const caption = req.body.caption || "";

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            console.error("[DRIVE] Rejected: Invalid UserID:", userId);
            return res.status(400).json({ message: "A valid User ID string is required for cloud storage." });
        }

        if (!req.file) {
            return res.status(400).json({ message: "No file was received. Please select a file to upload." });
        }

        // 3. File Metadata
        const name = req.body.name || req.file.originalname;
        const sizeBytes = req.file.size;
        const sizeDisplay = `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`;
        const type = req.file.mimetype;
        const url = `http://localhost:5000/uploads/${req.file.filename}`;

        // 4. Database Creation
        const newFile = new CloudFile({
            userId: new mongoose.Types.ObjectId(userId),
            name: name,
            size: sizeDisplay,
            type: type,
            url: url,
            caption: caption
        });

        const savedFile = await newFile.save();
        console.log("[DRIVE] Upload successful:", name);
        res.status(201).json(savedFile);

    } catch (err) {
        console.error("[DRIVE] Server-side catch-all error:", err);
        res.status(500).json({ 
            message: "Cloud storage failure.", 
            details: err.message,
            trace: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
});

router.get('/files/:userId', async (req, res) => {
  try {
    const files = await CloudFile.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(files);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/files/:id', async (req, res) => {
  console.log("Service Request: Delete File ID", req.params.id);
  try {
    await CloudFile.findByIdAndDelete(req.params.id);
    res.json({ message: "File deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/files/:id', async (req, res) => {
  try {
    const file = await CloudFile.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(file);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
