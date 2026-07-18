# 🧪 Vulnerable Practice Lab

A deliberately insecure web app for **learning how common web attacks work** on
your own machine. Same idea as [DVWA](https://github.com/digininja/DVWA) or
[OWASP WebGoat](https://owasp.org/www-project-webgoat/), just tiny and
zero-dependency.

> ⚠️ **Every feature is intentionally broken. Never deploy this or expose it to
> a network.** It binds to `127.0.0.1` only. Use it only for learning, and only
> against this app.

---

## 📖 User Manual (easy English)

This is a small website that is **broken on purpose**. You use it to learn how
hackers attack websites — but in a safe way, only on your own computer.

### What you need
- A computer with **Node.js** installed (you already have it).
- Nothing else. No internet needed.

### Step 1 — Start the website
1. Open a terminal (PowerShell).
2. Go to this folder:
   ```
   cd "C:\Users\Lenovo\Desktop\vulnarable web site"
   ```
3. Type this and press Enter:
   ```
   node server.js
   ```
4. You will see a message: `→ http://127.0.0.1:3000`.
   That means it is running. **Leave this window open.**

### Step 2 — Open the website
- Open your web browser (Chrome, Edge, etc.).
- Go to: **http://127.0.0.1:3000**
- You will see a page with 6 boxes. Each box is one attack you can try.

### Step 3 — Try an attack
Each box tells you what to type. Just copy the example, paste it, and click the
button. The page shows you what happened.

Example — try the **first box (Reflected XSS)**:
1. In the search field, type:
   `<script>alert('hello')</script>`
2. Click **Search**.
3. A small pop-up says "hello". That pop-up should not happen on a safe website —
   you just did your first attack! 🎉

Now try the other boxes the same way. The words under each box tell you exactly
what to type.

### Step 4 — Stop the website
- Go back to the terminal window.
- Press **Ctrl + C**.
- The website stops. Done.

### Good to know
- Everything you type is **erased** when you stop and restart. Nothing is saved
  forever.
- This website only works on **your own computer**. Other people cannot see it.
- **Do not** put this online. It is not safe — that is the whole point.

---

## Run (short version)

```bash
node server.js
```

Then open **http://127.0.0.1:3000**. No `npm install` needed — it uses Node's
built-in HTTP server and SQLite (requires Node 22.5+; you have v24).

The database and comments reset every restart.

## 🛠️ Troubleshooting (easy English)

**Problem: `Error: listen EADDRINUSE ... 127.0.0.1:3000`**
This means the website is **already running** somewhere. You have two choices:
- Easy way: don't start it again — just open **http://127.0.0.1:3000** in your browser.
- Clean way: stop the old one, then start fresh:
  ```
  Get-Process node | Stop-Process -Force
  node server.js
  ```

**Problem: the page shows weird text like `{"type":"Buffer","data":[...]}`**
This means an old, buggy copy of the server is still running. Fix it:
1. Stop the server: click the PowerShell window and press **Ctrl + C**.
2. Start it again: `node server.js`
3. In the browser, press **Ctrl + F5** (this forces a fresh reload).

**Problem: the page does not open at all / "can't reach this site"**
The server is not running. Start it:
```
cd "C:\Users\Lenovo\Desktop\vulnarable web site"
node server.js
```
Wait for the line `→ http://127.0.0.1:3000`, then open that address.

**Rule of thumb:** whenever you change the code, always **stop** the server
(Ctrl + C) and **start** it again, then refresh the browser with **Ctrl + F5**.

## What's in it & how to try each one

| # | Vulnerability | Try this |
|---|---------------|----------|
| 1 | **Reflected XSS** | Search `<script>alert('xss')</script>` |
| 2 | **SQL Injection** | Login username `admin' --` (any password), or `' OR '1'='1` |
| 3 | **Stored XSS** | Post a comment `<img src=x onerror=alert('stored')>` |
| 4 | **Command Injection** | Ping `127.0.0.1 & whoami` (Win) / `127.0.0.1; whoami` (Unix) |
| 5 | **Path Traversal** | Read `../server.js` or `../../../../Windows/win.ini` |
| 6 | **Unrestricted Upload** | Load the **EICAR** test string and upload it |

### About "test malware"
Section 6 uses the **EICAR test file** — an industry-standard 68-byte string that
is completely harmless but is detected by every antivirus. It's the safe,
correct way to test detection/upload handling without touching real malware.
Don't put actual malware on your machine.

## How to learn from it

For each demo the app shows you what happened (e.g. the exact SQL string that
ran). The real lesson is the **fix**:

- **XSS** → escape/encode output; never use `innerHTML` with user data (use
  `textContent`), add a Content-Security-Policy.
- **SQL injection** → use parameterised queries (`db.prepare('… WHERE username = ?')`),
  never string concatenation.
- **Command injection** → avoid the shell; use `execFile`/`spawn` with an
  argument array and validate input.
- **Path traversal** → resolve the path and confirm it stays inside the intended
  directory before reading.
- **Uploads** → whitelist type/extension, cap size, store outside the web root,
  randomise names.

Open `server.js` — each route has a comment marking exactly where the flaw is.

## Files
```
server.js          the vulnerable backend (all flaws live here)
public/index.html  the UI
public/app.js      front-end calls (note the unsafe innerHTML sinks)
uploads/           where the file-read & upload demos operate
```
