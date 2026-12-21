(() => {
  'use strict';
  const STORE = 'taskflow.v1';
  const STATUS = { todo: 'To Do', inprogress: 'In Progress', done: 'Completed' };
  const COLOR = { todo: 'var(--todo)', inprogress: 'var(--progress)', done: 'var(--done)' };
  const PRIO = { low: 'var(--low)', medium: 'var(--medium)', high: 'var(--high)', urgent: 'var(--urgent)' };
  const RANK = { urgent: 0, high: 1, medium: 2, low: 3 };
  const prioOf = (x) => (Object.prototype.hasOwnProperty.call(PRIO, x.priority) ? x.priority : 'medium');

  const ago = (d) => new Date(Date.now() - d * 3600e3).toISOString();
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

  const sample = () => ({
    tasks: [
      { id: 1, title: 'Design landing page mockups', description: 'Create hero and pricing sections in Figma.', status: 'inprogress', priority: 'high', due: day(2) },
      { id: 2, title: 'Set up CI pipeline', description: 'Run lint and tests on every pull request.', status: 'todo', priority: 'medium', due: day(5) },
      { id: 3, title: 'Write API documentation', description: 'Document auth and task endpoints.', status: 'todo', priority: 'low', due: day(9) },
      { id: 4, title: 'Fix login redirect bug', description: 'Users land on a blank page after sign-in.', status: 'done', priority: 'high', due: day(-1) },
      { id: 5, title: 'Team retrospective', description: 'Prepare notes for Friday sprint retro.', status: 'done', priority: 'low', due: day(-3) },
      { id: 6, title: 'Update dependencies', description: 'Review and bump outdated packages.', status: 'inprogress', priority: 'medium', due: day(-1) },
      { id: 7, title: 'Plan Q3 roadmap', description: 'Collect stakeholder input and prioritise.', status: 'todo', priority: 'high', due: day(14) },
      { id: 8, title: 'Onboard new designer', description: 'Accounts, tools and intro meetings.', status: 'done', priority: 'medium', due: day(-6) },
    ],
    activity: [
      { text: 'Completed "Onboard new designer"', at: ago(72) },
      { text: 'Completed "Team retrospective"', at: ago(26) },
      { text: 'Completed "Fix login redirect bug"', at: ago(5) },
      { text: 'Started "Update dependencies"', at: ago(2) },
      { text: 'Created "Plan Q3 roadmap"', at: ago(0.3) },
    ],
  });

  let state;
  try { state = JSON.parse(localStorage.getItem(STORE)); } catch { state = null; }
  if (!state || !Array.isArray(state.tasks)) state = sample();
  let filter = 'all', query = '', editingId = null, prioFilter = 'all', sortBy = 'default';

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));
  const log = (text) => { state.activity.unshift({ text, at: new Date().toISOString() }); state.activity = state.activity.slice(0, 20); };

  function timeAgo(iso) {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + 'm ago';
    if (m < 1440) return Math.round(m / 60) + 'h ago';
    return Math.round(m / 1440) + 'd ago';
  }

  function renderDashboard() {
    const t = state.tasks, total = t.length;
    const count = (s) => t.filter((x) => x.status === s).length;
    const today = day(0);
    const overdue = t.filter((x) => x.status !== 'done' && x.due && x.due < today).length;
    const stats = $('stats');
    stats.replaceChildren();
    [['Total', total, 'var(--primary)'], ['To Do', count('todo'), COLOR.todo],
     ['In Progress', count('inprogress'), COLOR.inprogress], ['Completed', count('done'), COLOR.done],
     ['Overdue', overdue, 'var(--high)']].forEach(([l, n, c]) => {
      const s = el('div', 'stat');
      s.style.setProperty('--c', c);
      s.append(el('div', 'num', String(n)), el('div', 'label', l));
      stats.append(s);
    });

    const pct = total ? Math.round((count('done') / total) * 100) : 0;
    $('overallFill').style.width = pct + '%';
    $('overallBar').setAttribute('aria-valuenow', pct);
    $('overallPct').textContent = pct + '%';

    const bars = $('statusBars');
    bars.replaceChildren();
    Object.keys(STATUS).forEach((k) => {
      const row = el('div', 'progress-row');
      const bar = el('div', 'progress'), fill = el('div', 'progress-fill');
      fill.style.width = (total ? (count(k) / total) * 100 : 0) + '%';
      fill.style.setProperty('--c', COLOR[k]);
      bar.append(fill);
      row.append(el('span', null, STATUS[k]), bar, el('span', null, String(count(k))));
      bars.append(row);
    });

    const ul = $('activity');
    ul.replaceChildren();
    state.activity.slice(0, 6).forEach((a) => {
      const li = el('li');
      li.append(el('span', null, a.text), el('time', null, timeAgo(a.at)));
      ul.append(li);
    });
    if (!state.activity.length) ul.append(el('li', 'empty', 'No activity yet'));
  }

  function renderTasks() {
    const q = query.trim().toLowerCase();
    const list = state.tasks.filter((x) =>
      (filter === 'all' || x.status === filter) &&
      (prioFilter === 'all' || prioOf(x) === prioFilter) &&
      (!q || (x.title + ' ' + x.description).toLowerCase().includes(q)));
    if (sortBy === 'priority') list.sort((a, b) => RANK[prioOf(a)] - RANK[prioOf(b)]);
    const box = $('taskList');
    box.replaceChildren();
    if (!list.length) { box.append(el('div', 'empty', 'No tasks found.')); return; }
    const today = day(0);
    list.forEach((x) => {
      const card = el('article', 'task' + (x.status === 'done' ? ' done' : ''));
      card.style.setProperty('--c', COLOR[x.status]);
      const info = el('div');
      info.append(el('h4', null, x.title));
      if (x.description) info.append(el('p', null, x.description));
      const meta = el('div', 'meta');
      const st = el('span', 'badge', STATUS[x.status]); st.style.setProperty('--c', COLOR[x.status]);
      const p = prioOf(x);
      const pr = el('span', 'badge', p[0].toUpperCase() + p.slice(1)); pr.style.setProperty('--c', PRIO[p]);
      meta.append(st, pr);
      if (x.due) {
        const late = x.status !== 'done' && x.due < today;
        meta.append(el('span', late ? 'overdue' : '', (late ? 'Overdue · ' : 'Due ') + x.due));
      }
      info.append(meta);

      const acts = el('div', 'task-actions');
      const edit = el('button', 'btn small', 'Edit'); edit.type = 'button';
      edit.addEventListener('click', () => openDialog(x));
      const del = el('button', 'btn small danger', 'Delete'); del.type = 'button';
      del.addEventListener('click', () => {
        if (!confirm('Delete "' + x.title + '"?')) return;
        state.tasks = state.tasks.filter((t) => t.id !== x.id);
        log('Deleted "' + x.title + '"');
        commit();
      });
      acts.append(edit, del);
      card.append(info, acts);
      box.append(card);
    });
  }

  const commit = () => { save(); renderDashboard(); renderTasks(); };

  const dlg = $('taskDialog');
  function openDialog(task) {
    editingId = task ? task.id : null;
    $('dialogTitle').textContent = task ? 'Edit Task' : 'New Task';
    $('fTitle').value = task ? task.title : '';
    $('fDesc').value = task ? task.description : '';
    $('fStatus').value = task ? task.status : 'todo';
    $('fPriority').value = task ? prioOf(task) : 'medium';
    $('fDue').value = task ? task.due : '';
    dlg.showModal();
    $('fTitle').focus();
  }

  $('newTaskBtn').addEventListener('click', () => openDialog(null));
  $('cancelBtn').addEventListener('click', () => dlg.close());
  $('taskForm').addEventListener('submit', () => {
    const data = {
      title: $('fTitle').value.trim(), description: $('fDesc').value.trim(),
      status: $('fStatus').value, priority: $('fPriority').value, due: $('fDue').value,
    };
    if (!data.title) return;
    if (editingId) {
      const t = state.tasks.find((x) => x.id === editingId);
      const prev = t.status;
      Object.assign(t, data);
      log(prev !== data.status
        ? (data.status === 'done' ? 'Completed' : 'Moved to ' + STATUS[data.status] + ':') + ' "' + data.title + '"'
        : 'Updated "' + data.title + '"');
    } else {
      state.tasks.unshift({ id: Date.now(), ...data });
      log('Created "' + data.title + '"');
    }
    commit();
  });

  $('search').addEventListener('input', (e) => { query = e.target.value; renderTasks(); });
  $('prioFilter').addEventListener('change', (e) => { prioFilter = e.target.value; renderTasks(); });
  $('sortBy').addEventListener('change', (e) => { sortBy = e.target.value; renderTasks(); });
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (!b) return;
    filter = b.dataset.filter;
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === b));
    renderTasks();
  });

  save();
  renderDashboard();
  renderTasks();
})();
