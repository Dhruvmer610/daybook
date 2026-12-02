const mongoose = require('mongoose');

// Free notes (meeting times, reminders). Separate from tasks: no status, no project.
const noteSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true, maxlength: 500 },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true }
}, { timestamps: true });

module.exports = mongoose.model('Note', noteSchema);
