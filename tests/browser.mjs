/* Pilota Chrome via DevTools Protocol, senza dipendenze (serve Node 22+).
   CHROME_PATH indica un altro eseguibile Chrome/Chromium. */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

/* I test usano il sito costruito (npm test lo ricostruisce prima), servito da questo piccolo server */
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg'
};
let base;
export const pageUrl = (name, hash = '') => base + name + hash;
async function serve() {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('manca dist/: lancia npm run build');
  const server = createServer(async (req, res) => {
    const path = join(DIST, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    const file = path.endsWith('/') ? path + 'index.html' : path;
    if (!file.startsWith(DIST) || !existsSync(file)) return res.writeHead(404).end();
    res
      .writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' })
      .end(await readFile(file));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  return server;
}

function chromePath() {
  const found = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].find(p => p && existsSync(p));
  if (!found) throw new Error('Chrome non trovato: imposta CHROME_PATH');
  return found;
}

export async function launch() {
  const server = await serve();
  const profile = mkdtempSync(join(tmpdir(), 'hornm-test-'));
  const proc = spawn(
    chromePath(),
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      'about:blank'
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  const exited = new Promise(r => proc.once('exit', r));
  const wsUrl = await new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error('Chrome non si avvia:\n' + out)), 20000);
    proc.stderr.on('data', d => {
      out += d;
      const m = out.match(/ws:\/\/\S+/);
      if (m) {
        clearTimeout(timer);
        resolve(m[0]);
      }
    });
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => {
    ws.onopen = r;
    ws.onerror = j;
  });
  let seq = 0;
  const pending = new Map(),
    listeners = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) p.reject(new Error(m.error.message));
      else p.resolve(m.result);
    } else listeners.get(m.sessionId)?.(m);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  /* Ogni pagina ha un contesto isolato: localStorage sempre vuoto.
     speed > 1 accorcia i timer (IA, effetti) senza cambiarne l'ordine. */
  async function newPage({ width = 1440, height = 900, speed = 1, touch = false, seed } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const c = (m, p) => send(m, p, sessionId);
    const errors = [],
      onLoad = [];
    listeners.set(sessionId, m => {
      if (m.method === 'Runtime.exceptionThrown')
        errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Page.loadEventFired') onLoad.splice(0).forEach(f => f());
    });
    await c('Page.enable');
    await c('Runtime.enable');
    // con un seme, il caso di ogni pagina aperta qui è sempre lo stesso
    if (seed !== undefined)
      await c('Page.addScriptToEvaluateOnNewDocument', {
        source: `{ let s = ${seed}; Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }`
      });
    if (touch) await c('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    if (speed !== 1)
      await c('Page.addScriptToEvaluateOnNewDocument', {
        source: `{ const st = window.setTimeout; window.setTimeout = (f, ms = 0, ...a) => st(f, ms / ${speed}, ...a); }`
      });
    const page = {
      errors,
      resize: (w, h) =>
        c('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }),
      nextLoad: () => new Promise(r => onLoad.push(r)),
      async goto(url) {
        const l = page.nextLoad();
        await c('Page.navigate', { url });
        await l;
      },
      async eval(fn, ...args) {
        const r = await c('Runtime.evaluate', {
          expression: `(${fn})(...${JSON.stringify(args)})`,
          awaitPromise: true,
          returnByValue: true
        });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
      },
      async waitFor(fn, ...args) {
        const end = Date.now() + 15000;
        while (!(await page.eval(fn, ...args))) {
          if (Date.now() > end) throw new Error('attesa scaduta: ' + fn);
          await new Promise(r => setTimeout(r, 20));
        }
      },
      /* Aspetta la fine delle animazioni finite e due frame. */
      settle: () =>
        page.eval(async () => {
          const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          await frames();
          await Promise.all(
            document
              .getAnimations()
              .filter(a => a.effect.getComputedTiming().endTime !== Infinity)
              .map(a => a.finished.catch(e => console.warn('Animazione interrotta', e)))
          );
          await frames();
        }),
      /* Clic reale nel centro dell'elemento: fallisce se qualcosa lo copre. */
      async click(selector) {
        await page.settle();
        const p = await page.eval(sel => {
          const el = document.querySelector(sel);
          if (!el) throw new Error('manca ' + sel);
          el.scrollIntoView({ block: 'nearest' });
          const b = (el.querySelector('.beast') || el).getBoundingClientRect();
          const x = b.x + b.width / 2,
            y = b.y + b.height / 2,
            hit = document.elementFromPoint(x, y);
          if (!hit || !(el.contains(hit) || hit.closest(sel)))
            throw new Error(`${sel} è coperto da ${hit && hit.outerHTML.slice(0, 120)}`);
          return { x, y };
        }, selector);
        for (const type of ['mousePressed', 'mouseReleased'])
          await c('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
      },
      /* Clic reale in un punto qualsiasi: arriva a quello che c'è sotto */
      async clickAt(x, y, hold = 0) {
        await c('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); // un mouse vero ci arriva prima di premere
        const button = { x, y, button: 'left', clickCount: 1 };
        await c('Input.dispatchMouseEvent', { type: 'mousePressed', ...button });
        if (hold) await new Promise(r => setTimeout(r, hold)); // quanto resta premuto il tasto
        await c('Input.dispatchMouseEvent', { type: 'mouseReleased', ...button });
      },
      /* Tocco vero: il browser ne ricava gli eventi del mouse nel suo ordine */
      async tapAt(x, y) {
        await c('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await c('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      },
      async hover(selector) {
        const p = await page.eval(sel => {
          const b = document.querySelector(sel).getBoundingClientRect();
          return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        }, selector);
        await c('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p });
      },
      async key(key) {
        const code = key === ' ' ? 'Space' : key,
          vk = { Enter: 13, Escape: 27, ' ': 32 }[key] || key.charCodeAt(0);
        for (const type of ['keyDown', 'keyUp'])
          await c('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk });
      },
      async screenshot(file) {
        await page.settle();
        writeFileSync(file, Buffer.from((await c('Page.captureScreenshot')).data, 'base64'));
      },
      close: () => send('Target.disposeBrowserContext', { browserContextId })
    };
    await page.resize(width, height);
    return page;
  }
  return {
    newPage,
    async close() {
      send('Browser.close').catch(e => console.warn('Chiusura di Chrome', e)); // Chrome può uscire senza rispondere: si aspetta il processo
      const timer = setTimeout(() => proc.kill('SIGKILL'), 5000);
      await exited;
      clearTimeout(timer);
      ws.close();
      server.closeAllConnections();
      server.close();
      proc.stderr.destroy(); // i processi figli di Chrome possono tenerla aperta
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  };
}
