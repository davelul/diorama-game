#!/usr/bin/env node
/**
 * The first minutes of somebody who has never played: a fresh profile, a run in the cove, and a visitor who does what the hints say and nothing else.
 *   node tools/first.mjs [outDir] [--size 1280x720] [--secs 150] [--lang no] [--hash "&cheat=…"] [--touch] [--q low] [--every 6]
 * Takes a picture whenever a new hint, title card or slip is up (outDir/first-NN-<what>.png), lists them with the time they came, and says what the interface covers.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs';
import { takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const out = a[0] && !a[0].startsWith('--') ? a[0] : '/tmp/vitrine-first', touch = a.includes('--touch'), SECS = +opt('secs', 150), EVERY = +opt('every', 0); fs.mkdirSync(out, { recursive: true });
await takeSlot(); const base = await openServer(); const t0 = Date.now(), say = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(5) + 's', ...x); let bad = 0, n = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] }); const [w, h] = opt('size', '1280x720').split('x').map(Number);
const page = await b.newPage({ viewport: { width: w, height: h }, hasTouch: touch }); page.setDefaultTimeout(90000); if (opt('lang')) await page.addInitScript((l) => { try { localStorage.setItem('vitrine.lang', l); } catch { /* fine */ } }, opt('lang')); page.on('pageerror', (e) => { bad++; say('ERROR', String(e.stack ?? e).slice(0, 700)); }); page.on('console', (m) => { if (m.type() === 'error') { bad++; say('ERROR', m.text().slice(0, 500)); } });
const step = (s) => page.evaluate((s) => window.__v.step(s, 1), s);
const shot = async (what) => { await page.evaluate(() => document.getAnimations().forEach((x) => { try { if (!/rays|v-breathe/.test(x.animationName ?? '') && !x.effect?.target?.closest?.('.cutin')) x.finish(); } catch { /* endless */ } })); const f = `${out}/first-${String(++n).padStart(2, '0')}-${what}.png`; await page.screenshot({ path: f }); return f; };
/** state of play, and which parts of the interface lie on top of each other or of the hero */
const look = () => page.evaluate(() => {
  const r = window.__v.game.run; if (!r) return null; const s = r.session.state, x = s.heroes[0], box = (q) => { const e = document.querySelector(q); if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const c = e.getBoundingClientRect(); return c.width && c.height && getComputedStyle(e).visibility !== 'hidden' ? { l: c.left, t: c.top, r: c.right, b: c.bottom } : null; };
  const hud = r.hud, hint = hud.hints?.cur ?? null, parts = { hint: box('.hint:not([hidden])'), lamp: box('.lampbox, .tl'), wave: box('.wavebox, .tr'), keys: box('.crow'), card: box('.wcard'), boss: box('.bosscard'), hoop: box('.radial .rcard') };
  const p = hud.o.project(x.x, r.def.height(x.x, x.z) + 1, x.z); parts.hero = p.behind ? null : { l: p.x - 14, t: p.y - 26, r: p.x + 14, b: p.y + 26 }; const over = [], K = Object.keys(parts); K.forEach((a, i) => K.slice(i + 1).forEach((b) => { const A = parts[a], B = parts[b]; if (A && B && Math.min(A.r, B.r) - Math.max(A.l, B.l) > 3 && Math.min(A.b, B.b) - Math.max(A.t, B.t) > 3) over.push(a + '+' + b); }));
  const cut = K.filter((k) => k !== 'hero' && parts[k] && (parts[k].l < -2 || parts[k].t < -2 || parts[k].r > innerWidth + 2 || parts[k].b > innerHeight + 2));
  return { t: s.time, wave: s.wave, phase: s.phase, left: s.waveLeft, gold: Math.round(s.gold), lamp: Math.round(s.lampHp ?? s.lamp?.hp ?? 0), towers: s.towers.length, hint, text: hint ? document.querySelector('.hint p')?.textContent : '', card: document.querySelector('.wcard .disp, .bosscard .disp')?.textContent ?? '', slip: document.querySelector('.slip')?.textContent ?? '', draft: !!s.draft, over, cut, err: hud.err ?? '' };
});
const go = (what) => page.evaluate((what) => { const r = window.__v.game.run, s = r.session.state, x = s.heroes[0], i = window.__v.game.ui.input; let g = null, d = 1e9; const near = (p) => { const q = Math.hypot(p.x - x.x, p.z - x.z); if (q < d) { d = q; g = p; } };
  if (what === 'plot') r.def.plots.forEach((p, k) => { if (p.kind === 'std' && !s.towers.some((w) => w.plot === k)) near(p); }); else if (what === 'coins') s.pickups.forEach((p) => { if (p.to < 0) near(p); }); else if (what === 'lamp') { const e = r.def.paths[0].pts.at(-1); g = { x: e[0], z: e[1] }; } else if (what === 'mech') near(r.def.mechs.find((m) => m.kind === 'interact')); else if (what === 'tower') s.towers.forEach(near); if (g) i.moveTo(0, { x: g.x, z: g.z }); return d; }, what);
const key = async (k, s = 0.1) => { await page.keyboard.down(k); await step(s); await page.keyboard.up(k); await step(0.05); };
try {
  await page.goto(`${base}?shot=1&q=${opt('q', 'low')}${opt('hash', '')}`); await page.waitForFunction(() => !!window.__v); await page.evaluate(() => window.__v.ready);
  await page.click('[data-k=play]'); await step(0.2); await page.click('[data-k=begin]'); for (let i = 0; i < 300 && !(await page.evaluate(() => !!window.__v.game.run && !window.__v.game.loading)); i++) { await page.waitForTimeout(300); await step(0.03); }
  let seen = '', did = '', card = '', slip = '', T = 0, pic = 0, overs = new Set();
  while (T < SECS) {
    const s = await look(); if (!s) break; for (const o of [...s.over.map((x) => 'covers ' + x), ...s.cut.map((x) => 'cut off ' + x)]) if (!overs.has(o + s.hint + s.card)) { overs.add(o + s.hint + s.card); say(`! ${o} (hint ${s.hint}, card ${s.card || '-'}, wave ${s.wave})`, await shot('over')); }
    if (s.hint && s.hint !== seen) { seen = s.hint; await step(0.35); say(`hint ${s.hint} at ${T.toFixed(1)}s, wave ${s.wave} ${s.phase}: "${s.text}"`, await shot('hint-' + s.hint)); }
    if (s.card && s.card !== card) { card = s.card; say(`card "${s.card}" at ${T.toFixed(1)}s`, await shot('card')); } if (s.slip && s.slip !== slip) { slip = s.slip; say(`slip "${s.slip}" at ${T.toFixed(1)}s`, await shot('slip')); }
    if (EVERY && T - pic >= EVERY) { pic = T; say(`t ${T.toFixed(0)} wave ${s.wave} ${s.phase} left ${s.left} gold ${s.gold} lamp ${s.lamp} towers ${s.towers}`, await shot('t' + Math.round(T))); }
    if (s.draft) { say(`charm draft at ${T.toFixed(1)}s`, await shot('draft')); await step(1); await key('Digit1'); T += 1.2; continue; }
    if (s.phase === 'victory' || s.phase === 'defeat') { say(s.phase); break; }
    let dt = 0.5; const h = s.hint;
    if (h === 'move') { await key('KeyD', 0.5); } else if (h === 'plot') await go('plot'); else if (h === 'build') { await key('KeyE'); await step(0.3); say('hoop', await shot('hoop')); await key('Digit1'); T += 0.5; } else if (h === 'pour') { await key('KeyE', 2); T += 2; } else if (h === 'ready') { await step(1); await key('KeyG'); T += 1; }
    else if (h === 'coins') await go('coins'); else if (h === 'dash') await key('Space'); else if (h === 'ability') await key('KeyQ'); else if (h === 'ult') { await key('KeyR', 0.12); say('great ability, half way, strip: ' + (await page.evaluate(() => { const c = document.querySelector('.cutin'); if (!c) return false; for (const x of c.getAnimations({ subtree: true })) { x.pause(); x.currentTime = 300; } return true; })), await page.waitForTimeout(150).then(() => shot('ult'))); } else if (h === 'mech') { await go('mech'); await key('KeyE'); } else if (h === 'upgrade') { await go('tower'); await step(1.2); await key('KeyE', 2.4); T += 3; } else if (h === 'lampup') { for (let i = 0; i < 24 && !(await page.evaluate(() => window.__v.game.run.session.state.heroes[0].nearLamp)); i++) { await go('lamp'); await step(0.4); T += 0.4; } await step(0.3); say('at the Lamp', await shot('lampup')); await key('KeyE', 2.5); T += 4; }
    else if (!h && s.phase === 'build' && s.wave >= 1 && did !== 'g' + s.wave && s.towers) { did = 'g' + s.wave; await step(3); await key('KeyG'); T += 3; }
    await step(dt); T += dt;
  }
  say('finished', JSON.stringify(await look()));
} catch (e) { bad++; say('FAIL', String(e.stack ?? e).slice(0, 1200)); await page.screenshot({ path: `${out}/fail.png` }).catch(() => {}); }
await b.close(); await closeServer(); say(bad ? `${bad} problem(s)` : 'no errors'); process.exit(bad ? 1 : 0);
