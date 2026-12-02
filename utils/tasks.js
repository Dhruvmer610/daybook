const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const STATUS_RANK = { 'in-progress': 0, blocked: 1, pending: 2, completed: 3 };

function sortTasks(tasks, dateDir = 1) {
  return [...tasks].sort((a, b) => {
    if (a.date !== b.date) return (a.date < b.date ? -1 : 1) * dateDir;
    const s = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (s) return s;
    const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (p) return p;
    return new Date(a.createdAt) - new Date(b.createdAt);
  });
}

function groupByDate(tasks, dateDir = 1) {
  const map = new Map();
  sortTasks(tasks, dateDir).forEach(t => {
    if (!map.has(t.date)) map.set(t.date, []);
    map.get(t.date).push(t);
  });
  return [...map.entries()].map(([date, items]) => ({ date, tasks: items }));
}

function getStats(tasks) {
  const c = s => tasks.filter(t => t.status === s).length;
  const total = tasks.length;
  const completed = c('completed');
  return {
    total,
    completed,
    inProgress: c('in-progress'),
    pending: c('pending'),
    blocked: c('blocked'),
    percent: total ? Math.round((completed / total) * 100) : 0
  };
}

// "Abante – OKR" <-> { client: 'Abante', site: 'OKR' }
function splitProject(p) {
  const parts = String(p || '').split(/\s+[–-]\s+/);
  return { client: (parts.shift() || '').trim(), site: parts.join(' – ').trim() };
}
function composeProject(client, site) {
  return [client, site].map(v => String(v || '').trim()).filter(Boolean).join(' – ');
}

const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { sortTasks, groupByDate, getStats, escapeRegex, splitProject, composeProject, PRIORITY_RANK };
