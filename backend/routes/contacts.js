const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');

// Add a contact
router.post('/add', async (req, res) => {
  const { userId, name, email, phone } = req.body;
  console.log(`[CONTACTS] Adding contact for user: ${userId}`);
  try {
    const newContact = new Contact({ userId, name, email, phone });
    await newContact.save();
    res.status(201).json(newContact);
  } catch (err) {
    console.error("[CONTACTS] Add Error Details:", err);
    res.status(400).json({ message: err.message });
  }
});

// Get all contacts for a user
router.get('/:userId', async (req, res) => {
  console.log(`[CONTACTS] Fetching contacts for user: ${req.params.userId}`);
  try {
    const contacts = await Contact.find({ userId: req.params.userId }).sort({ name: 1 });
    res.json(contacts);
  } catch (err) {
    console.error("[CONTACTS] Fetch Error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// Update a contact
router.put('/update/:id', async (req, res) => {
  try {
    const updatedContact = await Contact.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedContact);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete a contact
router.delete('/delete/:id', async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.json({ message: "Contact deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
