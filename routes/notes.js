const express = require('express');
const mongoose = require('mongoose');
const Note = require('../models/Note');
const { isValidDate, addDays, fmtLong } = require('../utils/dates');

const router = express.Router();

const toDay = (back, fallback) => (isValidDate(back) ? back : fallback);
const go = (res, date, key, msg) =>
  res.redirect(`/notes?date=${date}${msg ? `&${key}=${encodeURIComponent(msg)}` : ''}`);

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(404).render('error', { title: 'Not found', message: 'Note not found.' });
  next();
});

router.get('/', async (req, res, next) => {
  try {
    const date = toDay(req.query.date, res.locals.today);
    const [dayNotes, later] = await Promise.all([
      Note.find({ date }).sort({ createdAt: 1 }).lean(),
      Note.find({ date: { $gt: date, $lte: addDays(date, 14) } }).sort({ date: 1, createdAt: 1 }).lean()
    ]);
    const groups = [];
    later.forEach(n => {
      const last = groups[groups.length - 1];
      if (last && last.date === n.date) last.notes.push(n);
      else groups.push({ date: n.date, notes: [n] });
    });
    res.render('notes', {
      title: 'Notes', active: 'notes',
      date, prev: addDays(date, -1), next: addDays(date, 1), dayNotes, groups
    });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim().slice(0, 500);
    const date = toDay(req.body.date, res.locals.today);
    if (!text) return go(res, date, 'err', 'Write the note first.');
    await Note.create({ text, date });
    go(res, date, 'ok', `Note added for ${fmtLong(date)}.`);
  } catch (e) { next(e); }
});

router.post('/:id', async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim().slice(0, 500);
    const back = toDay(req.body.returnDate, res.locals.today);
    const date = toDay(req.body.date, back);
    if (!text) return go(res, back, 'err', 'A note cannot be empty. Delete it instead.');
    await Note.findByIdAndUpdate(req.params.id, { text, date }, { runValidators: true });
    go(res, back, 'ok', date === back ? 'Note saved.' : `Note moved to ${fmtLong(date)}.`);
  } catch (e) { next(e); }
});

router.post('/:id/delete', async (req, res, next) => {
  try {
    await Note.findByIdAndDelete(req.params.id);
    go(res, toDay(req.body.returnDate, res.locals.today), 'ok', 'Note deleted.');
  } catch (e) { next(e); }
});

module.exports = router;
