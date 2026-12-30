/** Screenshots of the interface alone: plain DOM in one small browser, no WebGL and no engine, so it stays out of the render queue (tools/slot.mjs).
 *   node tools/shot-ui.mjs <outPrefix> [--size 1280x720] [--still picture.png] "screen=menu&progress=1" "screen=cabinet&lang=no" …
 * → outPrefix-0.png, outPrefix-1.png …  One browser at a time machine-wide, closed after the batch. Starts its own short-lived dev server.
 * `--page night` shows the interface of Night Swarm (src/swarm/ui/dev.ts) in the same way.
 * `--still` serves a picture where the diorama would be (it is never copied into the repo). `--eval js` runs before each shot; its result is printed.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); if (i < 0) return d; const [, v] = a.splice(i, 2); return v; };
const size = opt('size', '1280x720'), still = opt('still', ''), js = opt('eval', ''), which = opt('page', 'ui'), [out, ...views] = a; const [width, height] = size.split('x').map(Number);
if (!out || !views.length) { console.error('usage: shot-ui.mjs <outPrefix> [--size WxH] [--still file] "<query>" …'); process.exit(2); }
const lock = path.join(os.tmpdir(), 'vitrine-shot-ui.lock'), alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
for (;;) {
  try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch { let p = 0; try { p = +fs.readFileSync(lock, 'utf8'); } catch { /* just released */ } if (p && !alive(p)) fs.rmSync(lock, { force: true }); else await new Promise((r) => setTimeout(r, 300)); }
}
process.on('exit', () => fs.rmSync(lock, { force: true })); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const base = await openServer(); const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-3d-apis', '--mute-audio'] }); let bad = 0;
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }); page.setDefaultTimeout(90000);
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) || /^\[v\]/.test(m.text())) console.log(m.type() + ': ' + m.text().slice(0, 600)); }); page.on('pageerror', (e) => { bad++; console.log('pageerror: ' + (e.stack ?? e)); });
  if (still) await page.route('**/__still', (r) => r.fulfill({ path: still, contentType: /\.png$/.test(still) ? 'image/png' : 'image/jpeg' }));
  await page.goto(`${base}?page=${which}&shot=1&still=1${still ? '&pic=1' : ''}&${views[0]}`, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__ui);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  for (const [i, q] of views.entries()) {
    await page.evaluate(async (v) => { window.__ui.set(v); await window.__ui.step(Number(new URLSearchParams(v).get('t') ?? 0.4)); await new Promise((r) => setTimeout(r, 90)); await window.__ui.step(0.4); }, q);
    if (js) { const r = await page.evaluate(js); if (r !== undefined) console.log(q, '→', typeof r === 'string' ? r : JSON.stringify(r)); }
    await page.screenshot({ path: `${out}-${i}.png` }); console.log(`${out}-${i}.png  ${q}`);
  }
} catch (e) { bad++; console.log(String(e.stack ?? e).slice(0, 1200)); } finally { await browser.close(); await closeServer(); }
process.exit(bad ? 1 : 0);
