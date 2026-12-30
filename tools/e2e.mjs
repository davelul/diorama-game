#!/usr/bin/env node
/**
 * Plays the real interface end to end in a headless browser: menu → cabinet → hero → run → build → win → report → next, and reports anything that broke.
 *   node tools/e2e.mjs [outDir] [--level cove] [--q low] [--shots] [--size 1280x720] [--lang no] [--hash "&cheat=…"]
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const out = a[0] && !a[0].startsWith('--') ? a[0] : '/tmp/vitrine-e2e', shots = a.includes('--shots'); fs.mkdirSync(out, { recursive: true });
await takeSlot(); const base = await openServer();
const t0 = Date.now(), say = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + 's', ...x); let bad = 0;
const check = (ok, what) => { say(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const [w, h] = opt('size', '1280x720').split('x').map(Number); const page = await b.newPage({ viewport: { width: w, height: h } }); page.setDefaultTimeout(90000); if (opt('lang')) await page.addInitScript((l) => { try { localStorage.setItem('vitrine.lang', l); } catch { /* fine */ } }, opt('lang'));
const errs = new Set(); page.on('pageerror', (e) => errs.add('pageerror ' + (e.stack ?? e).toString().slice(0, 900))); page.on('console', (m) => { if (m.type() === 'error') errs.add('console ' + m.text().slice(0, 900)); });
const step = (s = 0.1, f = 1) => page.evaluate(([s, f]) => window.__v.step(s, f), [s, f]);
const shot = async (n) => { if (!shots) return; await page.evaluate(() => document.getAnimations().forEach((x) => { try { x.finish(); } catch {} })); await page.screenshot({ path: `${out}/${n}.png` }); say('shot', n); };
const tap = async (sel) => { try { await page.click(sel, { timeout: 6000 }); } catch { check(false, `${sel} can be clicked where it is`); await page.evaluate((q) => document.querySelector(q)?.click(), sel); } };
const until = async (what, fn, tries = 60) => { for (let i = 0; i < tries; i++) { if (await page.evaluate(fn)) return check(true, what); await step(0.034); await page.waitForTimeout(120); } check(false, what); };
try {
  await page.goto(`${base}?shot=1&q=${opt('q', 'low')}${opt('hash', '')}`); await page.waitForFunction(() => !!window.__v); await page.evaluate(() => window.__v.ready);
  check(await page.locator('[data-k=play]').count() > 0, 'menu is up'); await until('a diorama stands behind the menu', () => !!window.__v.game.show.level, 90); await step(0.2); await shot('1-menu');
  check(await page.locator('.duo .lead').count() === 2 && await page.locator('.duo .pals').count() === 2, 'two games, each alone or with friends'); await tap('[data-k=online]'); await step(0.1); check(await page.locator('[data-k=name]').count() === 1 && await page.locator('.way').count() === 2, 'with friends: a name, make a room or join one'); await shot('1b-friends'); await page.keyboard.press('Escape'); await step(0.1); check(await page.locator('[data-k=play]').isVisible(), 'Escape leads back to the menu');
  await tap('[data-k=play]'); check(await page.locator('.niche').count() === 12, 'cabinet shows 12 niches'); const lvl = opt('level', 'cove'); await tap(`.niche[data-k=${lvl}]`); await step(0.3); await shot('2-cabinet');
  await tap('[data-k=hero]'); await step(0.4); await shot('3-hero'); check(await page.locator('.figbtn').count() === 6, 'six figures to choose from'); await page.keyboard.press('Escape'); await step(0.05);
  await tap('[data-k=begin]'); await until('run starts', () => !!window.__v.game.run && !window.__v.game.loading, 120); await step(0.4); await shot('4-intro'); await step(4.5); await shot('5-start');
  const st = await page.evaluate(() => { const r = window.__v.game.run, s = r.session.state, h = s.heroes[0], d = r.def; const g = d.plots.findIndex((p) => (p.kind ?? 'std') === 'std'); h.x = h.px = d.plots[g].x + 1.2; h.z = h.pz = d.plots[g].z + 1.2; r.session.send(0, { t: 'cheat', what: 'gold', v: 2000 }); return { g, x: h.x }; });
  await step(0.4); await page.keyboard.press('KeyE'); await step(0.3); await shot('6-hoop'); await page.keyboard.down('Digit1'); await step(2); await page.keyboard.up('Digit1'); check(await page.evaluate(() => window.__v.game.run.session.state.towers.length) === 1, 'E, then holding 1, builds a tower on plot ' + st.g);
  const x0 = await page.evaluate(() => window.__v.game.run.session.state.heroes[0].x); await page.keyboard.down('KeyD'); await step(0.8); await page.keyboard.up('KeyD'); check(Math.abs(await page.evaluate(() => window.__v.game.run.session.state.heroes[0].x) - x0) > 0.8, 'D walks');
  await page.evaluate(() => window.__v.game.run.session.send(0, { t: 'cheat', what: 'wave', v: 4 })); await step(9); await shot('7-wave'); check(await page.evaluate(() => window.__v.game.run.session.state.enemies.length) > 0, 'pests are on the road');
  await page.keyboard.press('Escape'); await step(0.1); check(await page.evaluate(() => !!window.__v.game.run.paused && window.__v.game.run.session.paused), 'Escape pauses'); check(await page.locator('[data-k=invite]').count() === 1, 'friends can be invited from the pause page'); await shot('8-pause'); await page.keyboard.press('Escape'); await step(0.1); check(await page.evaluate(() => !window.__v.game.run.session.paused), 'Escape resumes');
  await page.evaluate(() => window.__v.game.run.session.send(0, { t: 'cheat', what: 'win' })); await until('report appears', () => !!document.querySelector('.report'), 170); await step(0.2); await shot('9-report');
  const lv = await page.evaluate(() => window.__v.game.run.def.id); await page.evaluate(() => document.querySelector('.foot button')?.click()); await until('the next run starts', () => !!window.__v.game.run && !window.__v.game.run.over && !window.__v.game.loading, 120); say('from', lv, 'to', await page.evaluate(() => window.__v.game.run?.def.id));
  const mem = await page.evaluate(() => { const i = window.__v.engine.renderer.info; return { ...i.memory, programs: i.programs.length }; }); say('memory after second load', JSON.stringify(mem));
} catch (e) { bad++; say('FAIL', String(e).slice(0, 1200)); await page.screenshot({ path: `${out}/fail.png` }).catch(() => {}); }
for (const e of errs) if (!/GPU stall|Performance/.test(e)) { bad++; say('ERROR', e); }
await b.close(); await closeServer(); say(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
