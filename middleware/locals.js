const Settings = require('../models/Settings');
const Task = require('../models/Task');
const dates = require('../utils/dates');
const CLIENTS = require('../config/clients');

const STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'completed', label: 'Completed' }
];
const PRIORITIES = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }
];

const ASSET_VERSION = Date.now(); // changes on every restart, so browsers never keep an old CSS/JS file
const clean = a => a.filter(Boolean).sort((x, y) => x.localeCompare(y));
function mergeUnique(...lists) {
  const seen = new Map();
  lists.flat().filter(Boolean).forEach(v => { if (!seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v); });
  return clean([...seen.values()]);
}

module.exports = async (req, res, next) => {
  // 1) Safe defaults first, so every view (including the error page) can always render.
  const today = dates.todayStr();
  Object.assign(res.locals, {
    settings: { name: 'Me', greeting: 'Good Morning Team,', signOff: 'Thank you.', phone: '' },
    today,
    assetVersion: ASSET_VERSION,
    tomorrow: dates.addDays(today, 1),
    greeting: dates.greeting(),
    fmtLong: dates.fmtLong,
    fmtShort: dates.fmtShort,
    fmtDMY: dates.fmtDMY,
    relLabel: dates.relLabel,
    projectLabel: dates.projectLabel,
    MODULES: Task.MODULES,
    STATUSES,
    PRIORITIES,
    projects: [],
    clients: clean(CLIENTS),
    sites: [],
    flash: { ok: req.query.ok, err: req.query.err }
  });

  // Current URL without flash params, so forms can return the user to the same view.
  const u = new URL(req.originalUrl, 'http://local');
  u.searchParams.delete('ok');
  u.searchParams.delete('err');
  res.locals.returnTo = u.pathname + u.search;

  // 2) Settings are required.
  try {
    res.locals.settings = await Settings.get();
  } catch (e) {
    return next(e);
  }

  // 3) Suggestions are optional: if this fails, the page still works.
  try {
    const [projects, clients, sites] = await Promise.all([
      Task.distinct('project'), Task.distinct('client'), Task.distinct('site')
    ]);
    res.locals.projects = clean(projects);
    res.locals.clients = mergeUnique(CLIENTS, clients);
    res.locals.sites = clean(sites);
  } catch (e) {
    console.error('Could not load suggestions (continuing):', e.message);
  }
  next();
};
