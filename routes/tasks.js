const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const { isValidDate, addDays, fmtLong } = require('../utils/dates');
const { groupByDate, escapeRegex, splitProject, composeProject } = require('../utils/tasks');

const router = express.Router();
const { STATUSES, PRIORITIES, MODULES } = Task;

// ---------- helpers ----------
function safeReturn(target, fallback) {
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : fallback;
}

function redirectBack(req, res, fallback, key, msg) {
  const u = new URL(safeReturn(req.body.returnTo, fallback), 'http://local');
  u.searchParams.delete('ok');
  u.searchParams.delete('err');
  if (msg) u.searchParams.set(key, msg);
  res.redirect(u.pathname + u.search + u.hash);
}

function parseBody(b) {
  // Full form sends client + site; quick-add forms send one "Client – Site" project box.
  let client = String(b.client || '').trim().slice(0, 80);
  let site = String(b.site || '').trim().slice(0, 80);
  if (!client && !site && b.project) ({ client, site } = splitProject(String(b.project).slice(0, 160)));
  return {
    client,
    site,
    pointType: String(b.pointType || '').trim().slice(0, 60),
    title: String(b.title || '').trim(),
    project: composeProject(client, site).slice(0, 120),
    module: MODULES.includes(b.module) ? b.module : MODULES[0],
    description: String(b.description || '').trim(),
    date: isValidDate(b.date) ? b.date : null,
    priority: PRIORITIES.includes(b.priority) ? b.priority : 'medium',
    status: STATUSES.includes(b.status) ? b.status : 'pending',
    category: String(b.category || '').trim().slice(0, 40) || 'General',
    notes: String(b.notes || '').trim()
  };
}

function applyStatus(task, status) {
  task.status = status;
  task.completedAt = status === 'completed' ? (task.completedAt || new Date()) : null;
}

function validate(data) {
  if (!data.title) return 'Enter the type of work.';
  if (data.title.length > 200) return 'Title must be 200 characters or fewer.';
  if (!data.date) return 'Choose a valid date.';
  return null;
}

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).render('error', { title: 'Not found', message: 'Task not found.' });
  }
  next();
});

// ---------- list ----------
router.get('/', async (req, res, next) => {
  try {
    const { today, tomorrow } = res.locals;
    const view = ['all', 'today', 'tomorrow', 'upcoming', 'overdue', 'done'].includes(req.query.view) ? req.query.view : 'today';
    const q = {};

    if (view === 'today') q.date = today;
    else if (view === 'tomorrow') q.date = tomorrow;
    else if (view === 'upcoming') q.date = { $gt: today };
    else if (view === 'overdue') { q.date = { $lt: today }; q.status = { $ne: 'completed' }; }
    else if (view === 'done') q.status = 'completed';

    if (STATUSES.includes(req.query.status)) q.status = req.query.status;
    if (PRIORITIES.includes(req.query.priority)) q.priority = req.query.priority;
    if (req.query.category) q.category = String(req.query.category);
    if (req.query.project) q.project = String(req.query.project);
    const search = String(req.query.q || '').trim().slice(0, 100);
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      q.$or = [{ title: rx }, { project: rx }, { description: rx }, { notes: rx }];
    }

    const [tasks, categories] = await Promise.all([Task.find(q).lean(), Task.distinct('category')]);
    const dir = view === 'all' || view === 'done' ? -1 : 1;

    res.render('tasks', {
      title: 'Tasks', active: 'tasks',
      groups: groupByDate(tasks, dir),
      count: tasks.length,
      categories: categories.sort(),
      filters: { view, status: req.query.status || '', priority: req.query.priority || '', category: req.query.category || '', project: req.query.project || '', q: search }
    });
  } catch (e) { next(e); }
});

// ---------- create ----------
router.get('/new', async (req, res, next) => {
  try {
    const q = req.query;
    const clip = (v, n) => String(v || '').trim().slice(0, n);
    const categories = await Task.distinct('category');
    res.render('task-form', {
      title: 'New task', active: 'new', mode: 'new', error: null,
      task: {
        title: '', pointType: '', project: '', description: '', notes: '', status: 'pending',
        // kept from the task just added, so several tasks for the same site go in fast
        client: clip(q.client, 80), site: clip(q.site, 80),
        module: MODULES.includes(q.module) ? q.module : MODULES[0],
        date: isValidDate(q.date) ? q.date : res.locals.today,
        priority: PRIORITIES.includes(q.priority) ? q.priority : 'medium',
        category: clip(q.category, 40) || 'General'
      },
      categories, returnTo: safeReturn(q.returnTo, '/tasks')
    });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = parseBody(req.body);
    const error = validate(data);
    if (error) {
      if (req.body.returnTo && !req.body.fullForm) return redirectBack(req, res, '/', 'err', error);
      const categories = await Task.distinct('category');
      return res.status(400).render('task-form', {
        title: 'New task', active: 'new', mode: 'new', error,
        task: { ...data, date: data.date || res.locals.today }, categories,
        returnTo: safeReturn(req.body.returnTo, '/tasks')
      });
    }
    const task = new Task(data);
    applyStatus(task, data.status);
    await task.save();
    const msg = `Added “${task.title}” for ${fmtLong(task.date)}.`;

    if (req.body.fullForm) { // New task page: stay here with a blank form, keep the site details
      const u = new URL('/tasks/new', 'http://local');
      const keep = { client: data.client, site: data.site, module: data.module, date: data.date, priority: data.priority, category: data.category };
      Object.entries(keep).forEach(([k, v]) => { if (v) u.searchParams.set(k, v); });
      const back = safeReturn(req.body.returnTo, '');
      if (back && !back.startsWith('/tasks/new')) u.searchParams.set('returnTo', back);
      u.searchParams.set('ok', msg);
      return res.redirect(u.pathname + u.search);
    }
    redirectBack(req, res, '/tasks', 'ok', msg); // quick-add on dashboard / planner
  } catch (e) { next(e); }
});

// ---------- bulk (declared before /:id routes) ----------
router.post('/bulk/carry', async (req, res, next) => {
  try {
    const { today } = res.locals;
    const to = isValidDate(req.body.to) ? req.body.to : addDays(today, 1);
    const from = req.body.from;
    let filter;
    if (from === 'overdue') filter = { date: { $lt: today }, status: { $ne: 'completed' } };
    else if (isValidDate(from)) filter = { date: from, status: { $ne: 'completed' } };
    else return redirectBack(req, res, '/', 'err', 'Nothing to move.');

    const r = await Task.updateMany(filter, { $set: { date: to }, $inc: { carriedOver: 1 } });
    const n = r.modifiedCount;
    redirectBack(req, res, '/', 'ok', n ? `Moved ${n} task${n === 1 ? '' : 's'} to ${fmtLong(to)}.` : 'No open tasks to move.');
  } catch (e) { next(e); }
});

// ---------- edit / update ----------
router.get('/:id/edit', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task) return res.status(404).render('error', { title: 'Not found', message: 'Task not found.' });
    if (!task.client && !task.site && task.project) Object.assign(task, splitProject(task.project));
    const categories = await Task.distinct('category');
    res.render('task-form', {
      title: 'Edit task', active: 'tasks', mode: 'edit', error: null, task, categories,
      returnTo: safeReturn(req.query.returnTo, '/tasks')
    });
  } catch (e) { next(e); }
});

router.post('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).render('error', { title: 'Not found', message: 'Task not found.' });

    const data = parseBody(req.body);
    const error = validate(data);
    if (error) {
      const categories = await Task.distinct('category');
      return res.status(400).render('task-form', {
        title: 'Edit task', active: 'tasks', mode: 'edit', error,
        task: { _id: task._id, ...data, date: data.date || task.date }, categories,
        returnTo: safeReturn(req.body.returnTo, '/tasks')
      });
    }
    if (data.date !== task.date && data.date > task.date) task.carriedOver += 1;
    Object.assign(task, { title: data.title, client: data.client, site: data.site, pointType: data.pointType, project: data.project, module: data.module, description: data.description, date: data.date,
      priority: data.priority, category: data.category, notes: data.notes });
    applyStatus(task, data.status);
    await task.save();
    redirectBack(req, res, '/tasks', 'ok', 'Task saved.');
  } catch (e) { next(e); }
});

// ---------- quick actions ----------
router.post('/:id/status', async (req, res, next) => {
  try {
    if (!STATUSES.includes(req.body.status)) return redirectBack(req, res, '/tasks', 'err', 'Unknown status.');
    const task = await Task.findById(req.params.id);
    if (!task) return redirectBack(req, res, '/tasks', 'err', 'Task not found.');
    applyStatus(task, req.body.status);
    await task.save();
    redirectBack(req, res, '/tasks');
  } catch (e) { next(e); }
});

router.post('/:id/reschedule', async (req, res, next) => {
  try {
    if (!isValidDate(req.body.date)) return redirectBack(req, res, '/tasks', 'err', 'Choose a valid date.');
    const task = await Task.findById(req.params.id);
    if (!task) return redirectBack(req, res, '/tasks', 'err', 'Task not found.');
    if (req.body.date > task.date) task.carriedOver += 1;
    task.date = req.body.date;
    await task.save();
    redirectBack(req, res, '/tasks', 'ok', `Moved to ${fmtLong(task.date)}.`);
  } catch (e) { next(e); }
});

router.post('/:id/carry', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return redirectBack(req, res, '/tasks', 'err', 'Task not found.');
    task.date = res.locals.tomorrow;
    task.carriedOver += 1;
    await task.save();
    redirectBack(req, res, '/tasks', 'ok', 'Moved to tomorrow.');
  } catch (e) { next(e); }
});

router.post('/:id/delete', async (req, res, next) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    redirectBack(req, res, '/tasks', 'ok', 'Task deleted.');
  } catch (e) { next(e); }
});

module.exports = router;
