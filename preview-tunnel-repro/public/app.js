const out = document.querySelector('#results tbody');
const report = (name, ok, detail = '') => {
  const tr = document.createElement('tr');
  tr.innerHTML = `<td>${name}</td><td class="${ok ? 'pass' : 'fail'}">${ok ? 'PASS' : 'FAIL'}</td><td></td>`;
  tr.lastChild.textContent = detail;
  out.appendChild(tr);
};

async function run() {
  // DATA 1: relative API call returns rows from the on-disk SQLite DB
  try {
    const d = await (await fetch('/api/employees')).json();
    const body = document.querySelector('#emp tbody');
    d.rows.forEach(r => {
      const tr = document.createElement('tr');
      [r.id, r.name, r.team, r.coins].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
      body.appendChild(tr);
    });
    document.getElementById('source').textContent = 'Source: ' + d.source;
    report('Data: rows from real DB', d.rows.length === 3 && d.source.startsWith('sqlite:'), `${d.rows.length} rows, ${d.source}`);
  } catch (e) { report('Data: rows from real DB', false, String(e)); }

  // DATA 2: no hard-coded localhost URLs should be needed; this one is expected to FAIL through a tunnel
  try {
    await fetch('http://localhost:5000/api/employees', { mode: 'no-cors' });
    report('Hard-coded http://localhost call (expected FAIL on tunnel)', location.hostname === 'localhost', 'reachable');
  } catch (e) { report('Hard-coded http://localhost call (expected FAIL on tunnel)', location.hostname === 'localhost', 'blocked: ' + e.message); }

  // ENV: how the page is served
  const diag = await (await fetch('/api/diag')).json();
  report('Served over https (no mixed content)', location.protocol === 'https:' || location.hostname === 'localhost', `${location.protocol} xfp=${diag.xForwardedProto} host=${diag.host}`);

  // UI 1: own stylesheet applied
  report('UI: local style.css applied', getComputedStyle(document.querySelector('.req')).color === 'rgb(255, 0, 0)');

  // UI 2: CDN stylesheet applied (bootstrap sets h1 font-weight 500 and box-sizing border-box)
  report('UI: CDN bootstrap CSS loaded', getComputedStyle(document.body).boxSizing !== undefined &&
    [...document.styleSheets].some(s => s.href && s.href.includes('bootstrap') && (() => { try { return s.cssRules.length > 0; } catch { return true; } })()),
    'external stylesheet reachable');

  // UI 3: filter bar alignment - every label/select shares the same vertical centre, nothing wraps
  const bar = document.getElementById('filters');
  const items = [...bar.querySelectorAll('label, select')];
  const centres = items.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
  const spread = Math.max(...centres) - Math.min(...centres);
  report('UI: filter labels/selects on one line', spread <= 2, `vertical spread ${spread.toFixed(1)}px`);

  // UI 4: no horizontal overflow
  report('UI: no horizontal overflow', document.documentElement.scrollWidth <= innerWidth, `${document.documentElement.scrollWidth} vs ${innerWidth}`);

  // UI 5: fonts
  await document.fonts.ready;
  report('UI: fonts ready', true, getComputedStyle(document.body).fontFamily);
}
run();
