/**
 * Dev-only test harness: serves the static site and drives headless Chrome
 * through the DevTools protocol. Used by tools/shoot.mjs and tools/smoke.mjs.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = process.cwd();
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.ogg': 'audio/ogg', '.pdf': 'application/pdf',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

export function startServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      let p;
      try {
        p = decodeURIComponent(req.url.split('?')[0]);
      } catch {
        res.writeHead(400);
        return res.end();
      }
      if (p === '/') p = '/index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT)) {
        res.writeHead(403);
        return res.end();
      }
      fs.readFile(file, (err, data) => {
        if (err) {
          res.writeHead(404);
          return res.end('not found');
        }
        res.writeHead(200, {
          'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'cache-control': 'no-store',
        });
        res.end(data);
      });
    });
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

export async function launch({ url, width = 1440, height = 900, mobile = false, waitMs = 0, extraFlags = [], onEvent = null } = {}) {
  const server = await startServer();
  const target = url || `http://127.0.0.1:${server.port}/`;
  const profile = mkdtempSync(path.join(tmpdir(), 'mosslight-'));
  const port = 9300 + Math.floor(Math.random() * 400);
  const chrome = spawn(
    CHROME,
    [
      '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1', ...extraFlags, 'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let ws;
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const l = await r.json();
      const p = l.find((t) => t.type === 'page');
      if (p?.webSocketDebuggerUrl) {
        ws = new WebSocket(p.webSocketDebuggerUrl);
        break;
      }
    } catch {}
    await sleep(180);
  }
  if (!ws) {
    chrome.kill();
    server.srv.close();
    throw new Error('no devtools target');
  }
  await new Promise((res, rej) => {
    ws.addEventListener('open', res);
    ws.addEventListener('error', rej);
  });

  let id = 0;
  const pending = new Map();
  const logs = [];
  const errors = [];
  const emit = (kind, text) => {
    try {
      onEvent?.(kind, text);
    } catch {}
  };
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      const text = d.exception?.description || d.text;
      errors.push('EXC ' + text);
      logs.push('EXC ' + text);
      emit('error', 'EXC ' + text);
    } else if (m.method === 'Runtime.consoleAPICalled') {
      const txt = m.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
      if (m.params.type === 'error') {
        errors.push('ERR ' + txt);
        emit('error', 'console: ' + txt);
      } else {
        emit('console', `[${m.params.type}] ${txt}`);
      }
      logs.push(`[${m.params.type}] ${txt}`);
    } else if (m.method === 'Log.entryAdded') {
      const e = m.params.entry;
      logs.push(`[log:${e.level}] ${e.text}`);
      if (e.level === 'error') {
        errors.push('LOG ' + e.text);
        emit('error', `log: ${e.text} ${e.url || ''}`);
      }
    }
  });
  const send = (method, params = {}) => {
    const mid = ++id;
    ws.send(JSON.stringify({ id: mid, method, params }));
    return new Promise((resolve, reject) => pending.set(mid, { resolve, reject }));
  };

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: target });

  const page = {
    send,
    logs,
    errors,
    async evaluate(expression, opts = {}) {
      const r = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
        ...opts,
      });
      if (r.exceptionDetails) {
        throw new Error('THROWN: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      }
      return r.result?.value;
    },
    async waitFor(expression, timeout = 60000, interval = 350) {
      const start = Date.now();
      for (;;) {
        try {
          const v = await page.evaluate(expression);
          if (v) return v;
        } catch {}
        if (Date.now() - start > timeout) throw new Error('timeout waiting for: ' + expression);
        await sleep(interval);
      }
    },
    async shot(out) {
      const jpeg = /\.jpe?g$/i.test(out);
      const shot = await send('Page.captureScreenshot', jpeg ? { format: 'jpeg', quality: 84 } : { format: 'png' });
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
      return out;
    },
    async key(code, key, type) {
      const text = key && key.length === 1 ? key : undefined;
      await send('Input.dispatchKeyEvent', { type, code, key: key || code, text });
    },
    async press(code, key, holdMs = 90) {
      await page.key(code, key, 'keyDown');
      await sleep(holdMs);
      await page.key(code, key, 'keyUp');
    },
    async click(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await sleep(40);
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    },
  };

  if (waitMs) await sleep(waitMs);

  const close = async () => {
    try {
      ws.close();
    } catch {}
    try {
      chrome.kill();
    } catch {}
    try {
      server.srv.close();
    } catch {}
    await sleep(200);
  };

  return { page, server, chrome, close, target };
}

export async function waitReady(page, timeout = 120000) {
  await page.waitFor(
    `(() => { const a = document.getElementById('app'); return !!(a && a.classList.contains('ready') && window.__isle && window.__isle._firstFrame); })()`,
    timeout
  );
}

export async function clickStart(page) {
  await page.evaluate(`(() => { const b = document.getElementById('startBtn'); if (b) b.click(); return !!b; })()`);
}
