// All task dates are stored as plain "YYYY-MM-DD" strings so there are no timezone surprises.
const TZ = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(s) {
  if (typeof s !== 'string' || !RE.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

function todayStr() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
}

function addDays(s, n) {
  const d = new Date(s + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function fmtLong(s) {
  return new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
  });
}

function fmtShort(s) {
  return new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'
  });
}

function fmtDMY(s) {
  return new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
  });
}

// "Client – Site" + module -> "Client – Site (Work Permit)"
function projectLabel(t) {
  if (!t.project) return '';
  return t.module ? `${t.project} (${t.module})` : t.project;
}

function relLabel(s) {
  const t = todayStr();
  if (s === t) return 'Today';
  if (s === addDays(t, 1)) return 'Tomorrow';
  if (s === addDays(t, -1)) return 'Yesterday';
  return fmtShort(s);
}

function greeting() {
  const h = parseInt(new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hour: 'numeric', hourCycle: 'h23'
  }).format(new Date()), 10);
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

module.exports = { TZ, isValidDate, todayStr, addDays, fmtLong, fmtShort, fmtDMY, projectLabel, relLabel, greeting };
