// Front-end glue. Note the deliberately unsafe innerHTML sinks below — that is
// what makes the XSS demos actually fire.

async function doSearch() {
  const q = document.getElementById('xssIn').value;
  const html = await fetch('/api/search?q=' + encodeURIComponent(q)).then(r => r.text());
  document.getElementById('xssOut').innerHTML = html; // <-- unsafe sink (XSS)
}

async function doLogin() {
  const username = document.getElementById('sqlUser').value;
  const password = document.getElementById('sqlPass').value;
  const r = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  }).then(r => r.json());
  document.getElementById('sqlOut').textContent =
    (r.ok ? '✅ Logged in as ' + r.user.username + ' (' + r.user.role + ')\n'
          : '❌ ' + (r.message || r.error) + '\n') +
    'SQL run: ' + r.sql;
}

async function addComment() {
  const name = document.getElementById('cmtName').value || 'anon';
  const text = document.getElementById('cmtText').value;
  await fetch('/api/comments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, text })
  });
  document.getElementById('cmtText').value = '';
  loadComments();
}

async function loadComments() {
  const list = await fetch('/api/comments').then(r => r.json());
  document.getElementById('cmtOut').innerHTML = // <-- unsafe sink (stored XSS)
    list.map(c => '<div><b>' + c.name + ':</b> ' + c.text + '</div>').join('')
    || '<i>no comments yet</i>';
}

async function doPing() {
  const host = document.getElementById('pingIn').value;
  const r = await fetch('/api/ping?host=' + encodeURIComponent(host)).then(r => r.json());
  document.getElementById('pingOut').textContent = '$ ' + r.cmd + '\n\n' + r.output;
}

async function doRead() {
  const file = document.getElementById('fileIn').value;
  const r = await fetch('/api/readfile?file=' + encodeURIComponent(file)).then(r => r.json());
  document.getElementById('fileOut').textContent = r.file + '\n\n' + r.content;
}

// EICAR standard antivirus test file — harmless, universally recognised.
function loadEicar() {
  document.getElementById('upBody').value =
    'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
}

async function doUpload() {
  const filename = document.getElementById('upName').value;
  const content = document.getElementById('upBody').value;
  const r = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, content })
  }).then(r => r.json());
  document.getElementById('upOut').textContent =
    '✅ Saved ' + r.saved + ' (' + r.bytes + ' bytes) into /uploads\n' +
    'Now read it back in section 5, or check /uploads on disk.';
}

loadComments();
