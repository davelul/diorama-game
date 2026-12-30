#!/usr/bin/env node
/**
 * Does anything tremble? Plays a diorama at several refresh rates and with uneven frames, and reports what shakes: floating and swimming things, the water itself, pixels that flicker.
 *   node tools/jitter.mjs cove [mill …] [--q medium] [--rates 60,120,144,165,uneven,dips] [--sec 1.5] [--settle 6] [--film n] [--size 960x540] [--views "cam=…;cam=…"] [--out dir] [--day 0.1] [--mech 0,warn,0.5] [--ages 0,600]
 * Numbers are "unrest": second difference of the position in units (1 unit ≈ 25 pixels in play). Below 0.002 nobody sees it; the tool fails above --limit (0.006) for things and heightAt.
 * Every level is measured young and after ten minutes of play (--ages, seconds): what goes by time × something that varies shakes more the longer you play. What shakes twice as much when old is marked GROWS and fails.
 * --late 1: measures with the diorama's time one frame behind its dt, the way the game hands it over.
 * --film n draws n frames per view and saves a picture of the pixels that flicker (<level>-<rate>-<view>-flicker.png) next to the still.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, levels = []; for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) i++; else levels.push(a[i]); }
const rates = opt('rates', '60,120,144,165,uneven').split(','), film = +opt('film', 0), out = opt('out', '/tmp/vitrine-jitter'), limit = +opt('limit', 0.006), views = opt('views', '').split(';'), [w, h] = opt('size', '960x540').split('x').map(Number);
await takeSlot(); const base = await openServer(); fs.mkdirSync(out, { recursive: true }); let bad = 0;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const save = (f, url) => fs.writeFileSync(path.join(out, f), Buffer.from(url.split(',')[1], 'base64'));
for (const level of levels.length ? levels : ['cove']) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), logs = []; page.on('pageerror', (e) => logs.push(String(e.stack ?? e))); page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text().slice(0, 1500)); }); page.setDefaultTimeout(280000);
  try {
    await page.goto(`${base}?shot=1&lab=jitter&level=${level}&q=${opt('q', 'medium')}&day=${opt('day', 0.1)}${opt('mech') ? '&mech=' + opt('mech') : ''}${opt('late') ? '&late=1' : ''}${opt('extra') ? '&' + opt('extra') : ''}`, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__v); await page.evaluate(() => window.__v.ready);
    await page.evaluate((s) => window.__jit.settle(s), +opt('settle', 6));
    const young = {}, ages = opt('ages', '0,600').split(',');
    for (const age of ages) { if (+age) await page.evaluate((s) => window.__jit.age(s), +age); const tag = +age ? `-${age}s` : '';
    for (const r of +opt('sec', 1.5) > 0 ? rates : []) {
      const x = await page.evaluate(([m, s]) => window.__jit.run(m, s), [r, +opt('sec', 1.5)]); const no = x.moving.filter((o) => o.rms > limit).length + x.waters.filter((q) => q.heightAt > limit).length; if (no) bad++;
      console.log(`${level} @${r} age ${age} ${no ? 'UNREST' : 'quiet'}`); for (const o of x.moving) { const k = r + o.name; if (age === ages[0]) young[k] = o.rms; else if (young[k] !== undefined && o.rms > 0.002 && o.rms > 2 * young[k]) { bad++; console.log(`   GROWS ${o.name}: ${young[k]} -> ${o.rms}`); } } for (const o of x.moving.slice(0, +opt('n', 6))) console.log(`   ${o.rms.toFixed(5)} max ${o.max.toFixed(4)}  ${o.name}  at ${o.at}`);
      for (const q of x.waters) console.log(`   ${q.kind} ${q.cells} step ${(q.step * 1000).toFixed(1)} ms  heightAt ${q.heightAt}\n     surface mean ${q.surface.mean} p99 ${q.surface.p99} cells over: ${q.surface.over} blinking: ${q.blink}  ${q.surface.worst.join(' | ')}\n     foam mean ${q.foam.mean} p99 ${q.foam.p99}  ${q.foam.worst.slice(0, 3).join(' | ')}`);
      const heat = await page.evaluate(() => window.__heat); heat.forEach((u, i) => save(`${level}-${r}${tag}-heat${i}.png`, u));
    }
    if (film) for (let v = 0; v < views.length; v++) for (const r of opt('filmrates', '120').split(',')) { if (views[v]) await page.evaluate((q) => window.__v.set(q), views[v]); const f = await page.evaluate(([m, n]) => window.__jit.film(m, n), [r, film]); save(`${level}-${r}-${v}${tag}.png`, f.still); save(`${level}-${r}-${v}${tag}-flicker.png`, f.flicker); const k = 'film' + r + v, was = young[k]; if (age === ages[0]) young[k] = f.mean; const g = was !== undefined && age !== ages[0] && f.mean > 1.5 * was; if (g) bad++; console.log(`${level} @${r} age ${age} view ${v}: flicker mean ${f.mean.toFixed(3)} of 255, pixels over 12: ${f.hot}${g ? '  GROWS from ' + was.toFixed(3) : ''}`); }
    }
  } catch (e) { bad++; console.log('FAIL', level, String(e).slice(0, 1500)); }
  if (logs.length) console.log([...new Set(logs)].slice(0, 5).join('\n')); await page.close();
}
await browser.close(); await closeServer(); releaseSlot(); process.exit(bad ? 1 : 0);
