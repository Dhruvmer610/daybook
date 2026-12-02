document.addEventListener('DOMContentLoaded', () => {
  // Selects and date pickers that submit their form on change
  document.querySelectorAll('[data-autosubmit]').forEach(el => {
    el.addEventListener('change', () => { if (el.value || el.type !== 'date') el.form.submit(); });
  });

  // Confirm before destructive actions
  document.querySelectorAll('form[data-confirm]').forEach(f => {
    f.addEventListener('submit', e => { if (!window.confirm(f.dataset.confirm)) e.preventDefault(); });
  });

  // "Today" / "Tomorrow" buttons on the task form
  document.querySelectorAll('[data-setdate]').forEach(b => {
    b.addEventListener('click', () => { document.getElementById('date').value = b.dataset.setdate; });
  });

  // Report tabs
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  function showTab(key) {
    tabs.forEach(t => t.classList.toggle('on', t.dataset.tab === key));
    panels.forEach(p => { p.hidden = p.dataset.panel !== key; });
  }
  tabs.forEach(t => t.addEventListener('click', () => { showTab(t.dataset.tab); history.replaceState(null, '', '#' + t.dataset.tab); }));
  const initial = location.hash.slice(1);
  if (initial && tabs.some(t => t.dataset.tab === initial)) showTab(initial);

  // Copy message
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const ta = document.getElementById(btn.dataset.copy);
      try { await navigator.clipboard.writeText(ta.value); }
      catch (e) { ta.select(); document.execCommand('copy'); }
      const flag = btn.parentElement.querySelector('[data-copied]');
      if (flag) { flag.hidden = false; setTimeout(() => { flag.hidden = true; }, 1800); }
    });
  });

  // Keep the WhatsApp link in sync with edits to the message text
  document.querySelectorAll('[data-wa]').forEach(a => {
    const ta = document.getElementById(a.dataset.wa);
    const update = () => { a.href = 'https://wa.me/' + (a.dataset.phone || '') + '?text=' + encodeURIComponent(ta.value); };
    ta.addEventListener('input', update);
    update();
  });
});
