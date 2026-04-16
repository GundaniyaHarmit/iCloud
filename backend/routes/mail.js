const express = require('express');
const Mail = require('../models/Mail');

const router = express.Router();

// Compose/Insert Mail
router.post('/send', async (req, res) => {
  const { senderId, recipient, subject, body } = req.body;

  try {
    const newMail = new Mail({ senderId, recipient, subject, body });
    await newMail.save();
    res.status(201).json({ message: "Mail sent successfully!", mail: newMail });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get User's Sent Mails
router.get('/sent/:userId', async (req, res) => {
  try {
    const mails = await Mail.find({ senderId: req.params.userId }).sort({ createdAt: -1 });
    res.json(mails);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  const mailId = req.params.id;
  console.log(`[DEBUG] Attempting DELETE for Mail Object ID: ${mailId}`);
  try {
    const deletedMail = await Mail.findByIdAndDelete(mailId);
    if (!deletedMail) {
        console.warn(`[WARN] Mail ID ${mailId} not found during delete operation.`);
        return res.status(404).json({ message: "This email record no longer exists in the cloud database. It may have been already deleted." });
    }
    res.json({ message: "Mail deleted successfully from history" });
  } catch (err) {
    console.error("[CRITICAL DELETE ERROR]", err);
    res.status(500).json({ message: "Database Error: " + err.message });
  }
});

module.exports = router;
