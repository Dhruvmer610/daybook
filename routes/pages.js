const express = require('express');
const Task = require('../models/Task');
const Settings = require('../models/Settings');
const Note = require('../models/Note');
const { isValidDate, addDays, fmtLong } = require('../utils/dates');
const { groupByDate, sortTasks, getStats } = require('../utils/tasks');
const { buildSummary, buildPlan, buildEndOfDay } = require('../services/messages');

const router = express.Router();

// ---------- dashboard ----------
router.get('/', async (req, res, next) => {
  try {
    const { today, tomorrow } = res.locals;
    const [todayTasks, overdue, upcoming, recent] = await Promise.all([
      Task.find({ date: today }).lean(),
      Task.find({ date: { $lt: today }, status: { $ne: 'completed' } }).lean(),
      Task.find({ date: { $gt: today, $lte: addDays(today, 7) } }).lean(),
      Task.find({ date: { $gte: addDays(today, -6), $lte: today } }).lean()
    ]);

    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(today, -i);
      const day = recent.filter(t => t.date === d);
      week.push({ date: d, total: day.length, done: day.filter(t => t.status === 'completed').length });
    }

    res.render('dashboard', {
      title: 'Dashboard', active: 'dashboard',
      todayTasks: sortTasks(todayTasks),
      stats: getStats(todayTasks),
      overdue: sortTasks(overdue),
      upcomingGroups: groupByDate(upcoming),
      tomorrowCount: upcoming.filter(t => t.date === tomorrow).length,
      week,
      weekMax: Math.max(1, ...week.map(w => w.total))
    });
  } catch (e) { next(e); }
});

// ---------- planner ----------
router.get('/planner', async (req, res, next) => {
  try {
    const { today, tomorrow } = res.locals;
    const start = isValidDate(req.query.start) ? req.query.start : tomorrow;
    const end = addDays(start, 6);
    const [tasks, overdue, later] = await Promise.all([
      Task.find({ date: { $gte: start, $lte: end } }).lean(),
      Task.find({ date: { $lt: today }, status: { $ne: 'completed' } }).lean(),
      Task.countDocuments({ date: { $gt: end } })
    ]);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(start, i);
      const items = sortTasks(tasks.filter(t => t.date === date));
      days.push({ date, tasks: items, high: items.filter(t => t.priority === 'high' && t.status !== 'completed').length });
    }

    res.render('planner', {
      title: 'Planner', active: 'planner',
      start, end, prev: addDays(start, -7), next: addDays(start, 7),
      days, overdue: sortTasks(overdue), later
    });
  } catch (e) { next(e); }
});

// ---------- reports & messages ----------
router.get('/reports', async (req, res, next) => {
  try {
    const { today, settings } = res.locals;
    const date = isValidDate(req.query.date) ? req.query.date : today;
    const nextDate = addDays(date, 1);
    const note = String(req.query.note || '').trim().slice(0, 1000);

    const [tasks, nextTasks, notes, nextNotes] = await Promise.all([
      Task.find({ date }).lean(),
      Task.find({ date: nextDate }).lean(),
      Note.find({ date }).sort({ createdAt: 1 }).lean(),
      Note.find({ date: nextDate }).sort({ createdAt: 1 }).lean()
    ]);

    const messages = {
      summary: buildSummary({ date, tasks, notes, note }),
      tomorrow: buildPlan({ settings, tasks: nextTasks, notes: nextNotes, when: 'tomorrow', note: '' }),
      eod: buildEndOfDay({ settings, date, tasks, notes, nextTasks, nextNotes, note }),
      today: buildPlan({ settings, tasks, notes, when: 'today', note: '' })
    };

    res.render('reports', {
      title: 'Reports', active: 'reports',
      date, nextDate, note, messages, noteCount: notes.length, nextNoteCount: nextNotes.length,
      stats: getStats(tasks),
      unfinished: tasks.filter(t => t.status !== 'completed').length,
      nextCount: nextTasks.filter(t => t.status !== 'completed').length,
      phone: String(settings.phone || '').replace(/\D/g, '')
    });
  } catch (e) { next(e); }
});

// ---------- settings ----------
router.get('/settings', (req, res) => {
  res.render('settings', { title: 'Settings', active: 'settings' });
});

router.post('/settings', async (req, res, next) => {
  try {
    const clean = (v, max, fallback) => String(v || '').trim().slice(0, max) || fallback;
    await Settings.findOneAndUpdate({ key: 'main' }, {
      name: clean(req.body.name, 60, 'Me'),
      greeting: clean(req.body.greeting, 120, 'Good Morning Team,'),
      signOff: clean(req.body.signOff, 120, 'Thank you.'),
      phone: String(req.body.phone || '').replace(/\D/g, '').slice(0, 15)
    });
    res.redirect('/settings?ok=' + encodeURIComponent('Settings saved.'));
  } catch (e) { next(e); }
});

module.exports = router;
