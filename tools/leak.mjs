#!/usr/bin/env node
/**
 * What does a long run leave behind? Plays a while, then samples what is allocated during the next minutes and still alive after a collection, by the line that made it.
 *   node tools/leak.mjs <level> [--from 180] [--secs 300] [--players 1] [--q low] [--top 14]
 */
import { createRequire } from 'node:module'; import { takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
await takeSlot(); const base = await openServer(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--js-flags=--expose-gc'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.setDefaultTimeout(280000);
await p.goto(`${base}?shot=1&level=${a[0]}&bot&players=${opt('players', 1)}&diff=proper&q=${opt('q', 'low')}&seed=7`); await p.waitForFunction(() => !!window.__v); await p.evaluate(() => window.__v.ready);
const run = async (s) => { for (let k = 0; k < s; k += 6) await p.evaluate(() => window.__v.step(6, 1)); }; await run(+opt('from', 180));
const c = await p.context().newCDPSession(p); await c.send('HeapProfiler.collectGarbage'); await c.send('HeapProfiler.startSampling', { samplingInterval: 2048 }); const secs = +opt('secs', 300); await run(secs); await c.send('HeapProfiler.collectGarbage');
const { profile } = await c.send('HeapProfiler.stopSampling'), sum = new Map(); let all = 0;
const walk = (n, up) => { const f = n.callFrame, me = `${f.functionName || '(anonymous)'} ${f.url.replace(/^.*\/(src|node_modules)\//, '$1/').replace(/\?.*/, '')}:${f.lineNumber + 1}`; if (n.selfSize) { const k = `${me}   <  ${up.slice(-3).reverse().join('  <  ')}`; sum.set(k, (sum.get(k) ?? 0) + n.selfSize); all += n.selfSize; } for (const x of n.children) walk(x, [...up, me]); }; walk(profile.head, []);
console.log(`${a[0]}: ${(all / 1e6).toFixed(2)} MB still alive of what was made in ${secs} s of play, ${(all / 1e3 / (secs / 60)).toFixed(0)} KB per minute`);
for (const [k, n] of [...sum].sort((x, y) => y[1] - x[1]).slice(0, +opt('top', 14))) console.log(`${(n / 1e3).toFixed(0).padStart(7)} KB  ${k}`);
await b.close(); await closeServer(); process.exit(0);
