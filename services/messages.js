// Builds WhatsApp-ready text. Tasks are grouped by client, site and module:
//   1. Client – Site (Work Permit)
//
//   * task – Done
//
// Notes (meeting times etc.) come from the Notes page and always form the last group, "NOTE".
const { fmtDMY, projectLabel } = require('../utils/dates');

const STATUS_LABEL = { completed: 'Done', 'in-progress': 'In Progress', pending: 'Pending', blocked: 'Blocked' };

function groupByProject(tasks) {
  const sorted = [...tasks].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const map = new Map();
  sorted.forEach(t => {
    const key = projectLabel(t) || 'Other tasks';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(t);
  });
  return [...map.entries()];
}

function groupsText(tasks, notes, { withStatus }) {
  const blocks = groupByProject(tasks).map(([label, items]) => ({
    label,
    lines: items.map(t => {
      if (!withStatus) return `* ${t.title}`;
      let line = `* ${t.title.replace(/[.\s]+$/, '')}`; // no "too. – Done"
      if (t.notes) line += ` (${t.notes})`;
      return `${line} – ${STATUS_LABEL[t.status] || 'Pending'}`;
    })
  }));
  if (notes.length) blocks.push({ label: 'NOTE', lines: notes.map(n => `* ${n.text}`) });
  return blocks.map((b, i) => `${i + 1}. ${b.label}\n\n${b.lines.join('\n')}`).join('\n\n');
}

const openTasks = tasks => tasks.filter(t => t.status !== 'completed');
const noteBlock = note => (note ? `Note: ${note}` : '');
const join = blocks => blocks.filter(Boolean).join('\n\n');

function summaryText(date, tasks, notes) {
  const body = tasks.length || notes.length ? groupsText(tasks, notes, { withStatus: true }) : 'No tasks were logged for this day.';
  return `Daily Summary – ${fmtDMY(date)}\n${body}`;
}

function planBody(tasks, notes) {
  const open = openTasks(tasks);
  return open.length || notes.length ? groupsText(open, notes, { withStatus: false }) : 'No tasks scheduled yet.';
}

// "Daily Summary" – what happened on `date`
function buildSummary({ date, tasks, notes = [], note }) {
  return join([summaryText(date, tasks, notes), noteBlock(note)]);
}

// "Good Morning Team, Today I am working on:" (when = 'today') or tomorrow's plan (when = 'tomorrow')
function buildPlan({ settings, tasks, notes = [], when, note }) {
  const intro = when === 'today' ? 'Today I am working on:' : 'Tomorrow I will be working on:';
  return join([`${settings.greeting}\n${intro}\n${planBody(tasks, notes)}`, noteBlock(note), settings.signOff]);
}

// Summary of `date` followed by tomorrow's plan, one message
function buildEndOfDay({ settings, date, tasks, notes = [], nextTasks, nextNotes = [], note }) {
  return join([
    summaryText(date, tasks, notes),
    noteBlock(note),
    `Tomorrow I will be working on:\n${planBody(nextTasks, nextNotes)}`,
    settings.signOff
  ]);
}

module.exports = { buildSummary, buildPlan, buildEndOfDay };
