// Zero-dependency repro app for Preview Tunnel checks. Needs Node 22.5+ (node:sqlite).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const PORTS = (process.env.PORTS || '5000,8080').split(',').map(Number);
const DB_FILE = path.join(__dirname, 'app.db');
const PUB = path.join(__dirname, 'public');

// "Real" database: created once on disk, not generated per request.
const db = new DatabaseSync(DB_FILE);
db.exec(`CREATE TABLE IF NOT EXISTS employees(id INTEGER PRIMARY KEY, name TEXT, team TEXT, coins INTEGER)`);
if (db.prepare('SELECT COUNT(*) c FROM employees').get().c === 0) {
  const ins = db.prepare('INSERT INTO employees(name,team,coins) VALUES(?,?,?)');
  [['Asha Rao', 'Team A', 120], ['Ben Carter', 'Team B', 80], ['Chitra N', 'Team A', 45]].forEach(r => ins.run(...r));
}

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/employees') {
    const rows = db.prepare('SELECT * FROM employees ORDER BY id').all();
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ source: 'sqlite:' + path.basename(DB_FILE), rows }));
  }
  if (url.pathname === '/api/diag') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({
      host: req.headers.host,
      xForwardedProto: req.headers['x-forwarded-proto'] || null,
      xForwardedHost: req.headers['x-forwarded-host'] || null,
      port: req.socket.localPort,
      node: process.version,
    }));
  }
  const file = path.join(PUB, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
  if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404;
    return res.end('Not found');
  }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}

for (const p of PORTS) {
  http.createServer(handler).listen(p, '0.0.0.0', () => console.log(`listening on 0.0.0.0:${p}`));
}
