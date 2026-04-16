const mongoose = require('mongoose');

// Photo Model
const photoSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  url: { type: String, required: true },
  caption: { type: String }
}, { 
  timestamps: true,
  bufferCommands: false 
});

// Note Model
const noteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true }
}, { 
  timestamps: true,
  bufferCommands: false 
});

// Calendar Event Model
const eventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  date: { type: Date, required: true },
  location: { type: String }
}, { 
  timestamps: true,
  bufferCommands: false 
});

// File Model (iCloud Drive)
const fileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  size: { type: String },
  type: { type: String },
  url: { type: String },
  caption: { type: String }
}, { 
  timestamps: true,
  bufferCommands: false 
});

// Exporting
module.exports = {
  Photo: mongoose.models.Photo || mongoose.model('Photo', photoSchema),
  Note: mongoose.models.Note || mongoose.model('Note', noteSchema),
  CalendarEvent: mongoose.models.CalendarEvent || mongoose.model('CalendarEvent', eventSchema),
  CloudFile: mongoose.models.CloudFile || mongoose.model('CloudFile', fileSchema)
};

