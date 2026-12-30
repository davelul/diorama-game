#!/usr/bin/env node
/**
 * Bots play whole runs in the real view, start to finish, and we watch for errors, leaks and broken numbers.
 *   node tools/soak.mjs <level> [--players 1] [--diff proper] [--q low] [--max 1500 (sim seconds)] [--every 6 (sim seconds between drawn frames)] [--out prefix]
 * Prints one line per minute of play, then a verdict. Exit code 1 on: page error, WebGL error, NaN in the state, unbounded growth, shaders made during play.
 */
import { createRequire } from 'node:module'; import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }; const level = a[0], every = +opt('every', 6), max = +opt('max', 1500);
await takeSlot(); const base = await openServer(), t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s ${s}`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const page = await b.newPage({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(280000); const errs = new Map();
const note = (s) => errs.set(s, (errs.get(s) ?? 0) + 1); page.on('pageerror', (e) => note('pageerror: ' + String(e.stack ?? e).slice(0, 700)));
page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|ReadPixels|software WebGL/.test(t))) note(m.type() + ': ' + t.slice(0, 500)); });
let bad = 0; const rows = [];
try {
  await page.goto(`${base}?shot=1&level=${level}&bot&players=${opt('players', 1)}&diff=${opt('diff', 'proper')}&q=${opt('q', 'low')}&seed=${opt('seed', 7)}`); await page.waitForFunction(() => !!window.__v);
  const err = await page.evaluate(() => window.__v.ready.then(() => null, (e) => String(e?.stack ?? e))); if (err) throw new Error('boot: ' + err); say(`${level} loaded`);
  for (let t = 0; t < max; t += 60) {
    for (let k = 0; k < 60; k += every) await page.evaluate((s) => window.__v.step(s, 1), every);
    const r = await page.evaluate(() => {
      window.gc?.(); const s = window.__v.game.session.state, i = window.__v.engine.renderer.info; let nan = '', nodes = 0; window.__v.engine.scene?.traverse?.(() => nodes++);
      const walk = (o, p, d) => { if (nan || d > 5) return; if (typeof o === 'number') { if (!Number.isFinite(o) && !/^\.(\w*[tT]ime|.*Until|.*At)$/.test(p)) nan = p; } else if (o && typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k, d + 1); }; walk(s, '', 0);
      return { t: +s.time.toFixed(0), phase: s.phase, wave: s.wave, lamp: Math.round(s.lampHp / s.lampMaxHp * 100), gold: Math.round(s.gold), mobs: (s.enemies ?? s.mobs ?? []).length, geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, late: window.__v.engine.stats.late, nodes, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6), nan };
    });
    rows.push(r); say(JSON.stringify(r)); if (r.nan) { bad++; say('NaN at state' + r.nan); break; } if (/victory|defeat/.test(r.phase)) break;
  }
  if (opt('out', '')) await page.screenshot({ path: opt('out') + '.png' });
  const mid = rows[Math.min(3, rows.length - 1)], end = rows.at(-1); // past the first minutes every pool should have reached its size
  for (const [k, lim] of [['geo', 40], ['tex', 25], ['nodes', 250], ['heap', 120]]) if (end[k] - mid[k] > lim) { bad++; say(`GROWS ${k}: ${mid[k]} → ${end[k]}`); }
  if (end.late) { bad++; say(`${end.late} shader(s) born during play: each is a freeze on Windows. Names below; see Engine.warmup`); }
  say(`${level}: ${end.phase} at wave ${end.wave}, lamp ${end.lamp} %, ${(end.t / 60).toFixed(1)} min of play`);
} catch (e) { bad++; say('FAIL ' + String(e).slice(0, 900)); }
for (const [e, n] of errs) { if (!/^warning/.test(e)) bad++; say(`×${n} ${e}`); }
await b.close(); await closeServer(); releaseSlot(); say(bad ? `${bad} problem(s)` : 'clean'); process.exit(bad ? 1 : 0);
