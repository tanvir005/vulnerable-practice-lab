// ============================================================================
//  VULNERABLE-BY-DESIGN PRACTICE LAB  —  FOR LOCAL LEARNING ONLY
// ============================================================================
//  This server contains DELIBERATE security holes so you can learn how common
//  web attacks work by trying them yourself. Every route is intentionally
//  insecure. NEVER expose this to the internet. It binds to 127.0.0.1 only.
//
//  Run:  node server.js      then open  http://127.0.0.1:3000
// ============================================================================

const http = require('http');
const { URL } = require('url');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { DatabaseSync } = require('node:sqlite'); // built into Node 22.5+/24

const HOST = '127.0.0.1';
const PORT = 3000;
const PUBLIC = path.join(__dirname, 'public');
const UPLOADS = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS);

// ---- in-memory database (reset every restart) ------------------------------
const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password TEXT, role TEXT);
  INSERT INTO users (username, password, role) VALUES
    ('admin', 'S3cr3tAdminPass!', 'admin'),
    ('alice', 'password123',      'user'),
    ('bob',   'hunter2',          'user');
`);

// stored-XSS comment board lives in memory
const comments = [];

// ---- tiny helpers ----------------------------------------------------------
function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type });
  const out = (typeof body === 'string' || Buffer.isBuffer(body))
    ? body : JSON.stringify(body);
  res.end(out);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); }
      catch { resolve(Object.fromEntries(new URLSearchParams(data))); }
    });
  });
}

// ---- static file serving for the front end ---------------------------------
function serveStatic(res, urlPath) {
  const file = urlPath === '/' ? '/index.html' : urlPath;
  const full = path.join(PUBLIC, file);
  if (!full.startsWith(PUBLIC)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.readFile(full, (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    const ext = path.extname(full);
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
    send(res, 200, data, types[ext] || 'application/octet-stream');
  });
}

// ============================================================================
//  ROUTES  (each is intentionally vulnerable — comments explain the flaw)
// ============================================================================
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${HOST}:${PORT}`);
  const p = u.pathname;

  // ---------- 1. REFLECTED XSS --------------------------------------------
  // The `q` parameter is written straight into HTML with no escaping.
  // Try:  ?q=<script>alert('xss')</script>
  if (p === '/api/search') {
    const q = u.searchParams.get('q') || '';
    return send(res, 200,
      `<div>You searched for: ${q}</div>`, 'text/html'); // <-- unescaped!
  }

  // ---------- 2. SQL INJECTION --------------------------------------------
  // Username/password are concatenated straight into the SQL string.
  // Try username:  admin' --      or      ' OR '1'='1
  if (p === '/api/login' && req.method === 'POST') {
    const { username = '', password = '' } = await readBody(req);
    const sql = `SELECT id, username, role FROM users
                 WHERE username = '${username}' AND password = '${password}'`;
    try {
      const rows = db.prepare(sql).all(); // <-- injectable
      if (rows.length) return send(res, 200, { ok: true, user: rows[0], sql });
      return send(res, 200, { ok: false, message: 'Invalid credentials', sql });
    } catch (e) {
      return send(res, 200, { ok: false, error: e.message, sql });
    }
  }

  // ---------- 3. STORED XSS -----------------------------------------------
  // Comments are saved and later rendered without sanitising.
  if (p === '/api/comments' && req.method === 'POST') {
    const { name = 'anon', text = '' } = await readBody(req);
    comments.push({ name, text }); // stored raw
    return send(res, 200, { ok: true, count: comments.length });
  }
  if (p === '/api/comments' && req.method === 'GET') {
    return send(res, 200, comments); // front end renders these with innerHTML
  }

  // ---------- 4. COMMAND INJECTION ----------------------------------------
  // The host value is passed to a shell. Try:  127.0.0.1 & whoami
  if (p === '/api/ping') {
    const host = u.searchParams.get('host') || '127.0.0.1';
    const cmd = process.platform === 'win32'
      ? `ping -n 1 ${host}` : `ping -c 1 ${host}`;
    return exec(cmd, (err, stdout, stderr) => // <-- shell injection
      send(res, 200, { cmd, output: stdout || stderr || String(err) }));
  }

  // ---------- 5. PATH TRAVERSAL -------------------------------------------
  // Reads any file the process can access. Try:  ?file=../server.js
  if (p === '/api/readfile') {
    const file = u.searchParams.get('file') || 'welcome.txt';
    const full = path.join(UPLOADS, file); // no traversal check
    return fs.readFile(full, 'utf8', (err, data) =>
      send(res, 200, { file: full, content: err ? err.message : data }));
  }

  // ---------- 6. UNRESTRICTED FILE UPLOAD ----------------------------------
  // Stores whatever you send with no type/size checks. Good place to drop the
  // harmless EICAR antivirus test string and watch your AV react.
  if (p === '/api/upload' && req.method === 'POST') {
    const { filename = 'file.txt', content = '' } = await readBody(req);
    const safeName = path.basename(filename); // (only bit of safety here)
    fs.writeFileSync(path.join(UPLOADS, safeName), content);
    return send(res, 200, { ok: true, saved: safeName, bytes: content.length });
  }

  // ---------- static front end --------------------------------------------
  if (req.method === 'GET') return serveStatic(res, p);
  return send(res, 404, { error: 'not found' });
});

// seed a file for the path-traversal demo
fs.writeFileSync(path.join(UPLOADS, 'welcome.txt'),
  'Hello! This is a normal file inside /uploads.\nTry reading files OUTSIDE this folder.');

server.listen(PORT, HOST, () => {
  console.log(`\n  ⚠  VULNERABLE PRACTICE LAB — local learning only`);
  console.log(`  → http://${HOST}:${PORT}\n`);
});
