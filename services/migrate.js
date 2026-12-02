const Task = require('../models/Task');
const Note = require('../models/Note');

// Earlier version stored notes as tasks with module "NOTE". Move them into Notes once.
module.exports = async function migrateOldNoteTasks() {
  try {
    const old = await Task.find({ module: 'NOTE' }).lean();
    if (!old.length) return;
    await Note.insertMany(old.map(t => ({ text: t.title, date: t.date })));
    await Task.deleteMany({ module: 'NOTE' });
    console.log(`Moved ${old.length} old NOTE task(s) into Notes.`);
  } catch (e) {
    console.error('Note migration skipped:', e.message);
  }
};
