const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  key:      { type: String, default: 'main', unique: true },
  name:     { type: String, default: 'Me', trim: true, maxlength: 60 },
  greeting: { type: String, default: 'Good Morning Team,', trim: true, maxlength: 120 },
  signOff:  { type: String, default: 'Thank you.', trim: true, maxlength: 120 },
  phone:    { type: String, default: '', trim: true, maxlength: 20 } // digits with country code, optional
}, { timestamps: true });

schema.statics.get = function () {
  return this.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Settings', schema);
