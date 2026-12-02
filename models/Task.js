const mongoose = require('mongoose');

const STATUSES = ['pending', 'in-progress', 'completed', 'blocked'];
const PRIORITIES = ['high', 'medium', 'low'];
const MODULES = ['Work Permit', 'VMS'];

const taskSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true, maxlength: 200 },
  client:      { type: String, trim: true, maxlength: 80, default: '' },
  site:        { type: String, trim: true, maxlength: 80, default: '' },
  pointType:   { type: String, trim: true, maxlength: 60, default: '' }, // "Type of Point" (optional)
  project:     { type: String, trim: true, maxlength: 120, default: '', index: true }, // e.g. "NTT – IN-BOM-MUK1 (Work Permit)"
  module:      { type: String, enum: MODULES, default: 'Work Permit' },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  date:        { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
  priority:    { type: String, enum: PRIORITIES, default: 'medium' },
  status:      { type: String, enum: STATUSES, default: 'pending', index: true },
  category:    { type: String, trim: true, maxlength: 40, default: 'General' },
  notes:       { type: String, trim: true, maxlength: 1000, default: '' }, // progress update shown in reports
  completedAt: { type: Date, default: null },
  carriedOver: { type: Number, default: 0 }
}, { timestamps: true });

taskSchema.statics.STATUSES = STATUSES;
taskSchema.statics.PRIORITIES = PRIORITIES;
taskSchema.statics.MODULES = MODULES;

module.exports = mongoose.model('Task', taskSchema);
