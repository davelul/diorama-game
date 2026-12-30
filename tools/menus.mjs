#!/usr/bin/env node
/**
 * What does a click cost? Opens a built site the way a visitor does and goes through every menu, with the game's own loop running.
 *   node tools/menus.mjs <dist> [--out result.json] [--mbit 10] [--size 1280x720] [--lang no] [--draw] [--run] [--shots dir]
 * For every click: the longest time the page did not answer (`block`, ms), all such pauses over 50 ms added up, files fetched over the line, and how long until nothing moved any more.
 * Drawing is left out unless `--draw` is given: this machine has no graphics card, and the picture would drown everything else. `--mbit` puts the first visit on a slow line.
 */
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { releaseSlot, takeSlot } from './slot.mjs'; import { openSite } from './pages.mjs';
const { chromium } = createRequire('/')('playwright'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, has = (k) => a.includes('--' + k);
const [w, h] = opt('size', '1280x720').split('x').map(Number), mbit = +opt('mbit', 0), shots = opt('shots', ''); if (shots) fs.mkdirSync(shots, { recursive: true });
await takeSlot(); const site = await openSite(a[0]), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const ctx = await b.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); page.setDefaultTimeout(180000);
page.on('pageerror', (e) => console.log('ERROR', String(e.stack ?? e).slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
await cdp.send('Network.enable'); let bytes = 0, files = 0; cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; if (e.encodedDataLength) files++; });
if (mbit) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (mbit * 1e6) / 8, uploadThroughput: 1e6 });
// somebody who has been here a while: every diorama is open, some pests are pinned
await page.addInitScript(([lang, draw]) => {
  try { if (lang) localStorage.setItem('vitrine.lang', lang); if (!localStorage.getItem('vitrine.save.v1')) { const ids = 'cove,mill,stave,aurora,garden,temple,oasis,raincity,forge,aquarium,clouds,workshop'.split(','), pests = 'silverfish,beetle,dustbunny,moth,pillbug,mouse,spider,hawkmoth,centipede,stag,hornet,weevil'.split(','); localStorage.setItem('vitrine.save.v1', JSON.stringify({ v: 1, name: 'Ada', lastLevel: 'cove', profile: { runs: 30, levels: Object.fromEntries(ids.map((i) => [i, { stars: { calm: 3, proper: 2 }, endlessWave: 0, endlessScore: 0, best: 9000 }])), kills: Object.fromEntries(pests.map((p) => [p, 200])) } })); } } catch { /* fine */ }
  const M = (window.__m = { max: 0, sum: 0, last: performance.now(), end: 0, reset() { this.max = this.sum = 0; this.end = this.last = this.t0 = performance.now(); } }), ch = new MessageChannel();
  ch.port1.onmessage = () => { const n = performance.now(), d = n - M.last; M.last = n; if (d > M.max) M.max = d; if (d > 50) { M.sum += d; M.end = n; } if (d > 12) M.end = n; ch.port2.postMessage(0); }; ch.port2.postMessage(0); M.reset();
  if (!draw) { let v; Object.defineProperty(window, '__v', { configurable: true, get: () => v, set: (x) => { v = x; if (x?.engine) x.engine.render = () => {}; } }); }
}, [opt('lang', ''), has('draw')]);
const rows = [], T0 = Date.now(); let paint = 0;
await page.goto(site.url, { waitUntil: 'commit' });
const open = await page.waitForSelector('[data-k=play]', { state: 'visible' }).then(() => page.evaluate(() => performance.now())); 
paint = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1);
const boot = await page.evaluate(() => ({ max: window.__m.max, sum: window.__m.sum })); const quiet = async (ms = 700, lim = 25000) => page.evaluate(([ms, lim]) => new Promise((ok) => { const t0 = performance.now(), look = () => { const n = performance.now(), M = window.__m, r = performance.getEntriesByType('resource'), e = Math.max(M.end, r.length ? r[r.length - 1].responseEnd : 0), wait = document.querySelector('.screens > :not([hidden]) .picwait'); if ((n - e > ms && !wait) || n - t0 > lim) ok(); else setTimeout(look, 60); }; look(); }), [ms, lim]);
const first = { firstPaint: Math.round(paint), menu: Math.round(open), kB: Math.round(bytes / 1024), files }; await quiet(1500, 40000); first.quiet = await page.evaluate(() => Math.round(window.__m.end)); first.kBall = Math.round(bytes / 1024); first.filesAll = files; first.longestPause = Math.round(boot.max); console.log('first visit', JSON.stringify(first));
console.log('steps', await page.evaluate(() => performance.getEntriesByType('mark').filter((m) => m.name.startsWith('door')).map((m) => `${m.name.slice(5)} ${Math.round(m.startTime)}`).join(', ')));
let n = 0; const click = async (name, sel, o = {}) => {
  const b0 = bytes, f0 = files; await page.evaluate(() => window.__m.reset()); const ok = await page.evaluate((q) => { const e = typeof q === 'string' ? [...document.querySelectorAll(q)].filter((x) => x.offsetParent)[0] : null; if (!e) return false; setTimeout(() => e.click(), 0); return true; }, sel); if (!ok) { console.log('  no', sel); return; }
  await page.waitForTimeout(80); await quiet(o.quiet ?? 450, o.lim); const m = await page.evaluate(() => ({ max: window.__m.max, sum: window.__m.sum, done: window.__m.end - window.__m.t0 })); const r = { name, block: Math.round(m.max), over50: Math.round(m.sum), kB: Math.round((bytes - b0) / 1024), files: files - f0, still: Math.round(m.done) }; rows.push(r);
  console.log(name.padEnd(28), `block ${String(r.block).padStart(5)} ms  over50 ${String(r.over50).padStart(5)}  net ${String(r.kB).padStart(5)} kB/${r.files}  still after ${r.still} ms`); if (shots) await page.screenshot({ path: `${shots}/${String(n++).padStart(2, '0')}-${name.replace(/\W+/g, '-')}.png` });
};
const back = (x) => click('back from ' + x, '.screens > :not([hidden]) [data-back]');
if (await page.evaluate(() => !!document.querySelector('.screens > :not([hidden]) [data-k=play]'))) {
  await click('cabinet', '[data-k=play]'); for (const l of ['mill', 'stave', 'garden', 'raincity', 'cove']) await click('choose ' + l, `.niche[data-k=${l}]`);
  await click('figures', '[data-k=hero]'); const figs = await page.evaluate(() => [...document.querySelectorAll('.figbtn')].map((e) => e.dataset.k)); for (const f of figs.slice(1)) await click('figure ' + f, `.figbtn[data-k=${f}]`); await back('figures'); await back('cabinet');
  await click('workbench', '[data-k=bench]'); await click('a tool', '.tool:nth-of-type(2)'); await back('workbench'); await click('drawer', '[data-k=drawer]'); for (const p of ['moth', 'mouse', 'spider']) await click('pest ' + p, `.cell[data-k=${p}]`); await back('drawer'); await click('distinctions', '[data-k=badges]'); await back('distinctions');
  await click('settings', '[data-k=settings]'); await back('settings'); await click('how to play', '[data-k=how]'); await back('how to play'); await click('with friends', '[data-k=online]'); await back('friends');
  await click('night swarm', '[data-k=swarm]'); await click('night: saga', '[data-k=f-saga]'); for (const [k, n] of [['box', 'sewing box'], ['errands', 'errands'], ['album', 'album'], ['vows', 'vows']]) { await click(n, `[data-k=${k}]`); await back(n); } await back('night swarm');
  if (has('run')) {
    await click('cabinet', '[data-k=play]'); await click('choose mill', '.niche[data-k=mill]'); const t = Date.now(); await page.evaluate(() => { window.__m.reset(); document.querySelector('[data-k=begin]').click(); }); await page.waitForFunction(() => window.__v.game.run && !window.__v.game.loading); console.log('begin → play', Date.now() - t, 'ms, longest pause', await page.evaluate(() => Math.round(window.__m.max))); rows.push({ name: 'begin', still: Date.now() - t }); await page.waitForTimeout(1500);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); await click('quit', '[data-k=quit]'); await click('quit, sure', '[data-k=quit]');
  }
}
const res = { site: a[0], mbit, first, rows, missing: [...site.missing] }; if (site.missing.size) console.log('missing', [...site.missing].join(' ')); if (opt('out')) fs.writeFileSync(opt('out'), JSON.stringify(res, null, 1));
await b.close(); site.close(); releaseSlot(); console.log('took', Math.round((Date.now() - T0) / 1000), 's'); process.exit(0);
