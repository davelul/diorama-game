#!/usr/bin/env node
/**
 * Plays online co-op through the real menus of a finished build, served from a sub-path like GitHub Pages does, in separate browser contexts (WebRTC, introduced by
 * tools/peer-broker.mjs): a run alone → invite from the pause page → a friend comes in through the link → another one → reloads, by guest and host → the host leaves
 * and a friend keeps the room → report → lobby → second run → the host disappears → and what happens when only one of them has the new release.
 *   node tools/coop-e2e.mjs [outDir] [--level cove] [--shots] [--site dir --newer dir]     default: builds twice into outDir
 *   --only run | release     one half of it
 * The game loop runs without drawing, so it is bearable on a software renderer; screenshots draw single frames.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { startBroker } from './peer-broker.mjs'; import { openSite } from './pages.mjs'; import { takeSlot } from './slot.mjs';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const out = a[0] && !a[0].startsWith('--') ? path.resolve(a[0]) : '/tmp/vitrine-e2e', shots = a.includes('--shots'), level = opt('level', 'cove'), only = opt('only', ''); fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), say = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + 's', ...x); let bad = 0;
const check = (ok, what, extra = '') => { say(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) bad++; return ok; }; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const build = (name, env) => { const d = path.join(out, name), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); execFileSync('npx', ['vite', 'build', '--outDir', d, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, ...env }, stdio: 'inherit' }); say('built', name, fs.readFileSync(path.join(d, 'version.json'), 'utf8')); return d; };
const now = opt('site') ?? build('site-now', { VITRINE_BUILD: '2030-01-01T00:00:00.000Z' }), newer = only === 'run' ? '' : opt('newer') ?? build('site-newer', { VITRINE_BUILD: '2030-02-02T00:00:00.000Z', VITRINE_RULES: 'other-rules' });
await takeSlot();
const broker = await startBroker(0), site = await openSite(now), errs = new Set(); say('site', site.url);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
const boot = async (p) => { // the real app, with a plain timer in place of drawing
  await p.waitForFunction(() => !!window.__v); await p.evaluate(async () => { await window.__v.ready; if (window.__ticking) return; window.__ticking = true; let last = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n; window.__v.game.tick(dt); }, 33); }); };
const DEV = `shot=1&q=low&net=peer&broker=localhost:${broker.port}`;
const open = async (who, link = site.url) => { const p = await (await b.newContext({ viewport: { width: 1100, height: 640 }, locale: 'en-GB' })).newPage(); p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.add(`${who} ${(e.stack ?? e).toString().slice(0, 700)}`)); p.on('console', (m) => { if (m.type() === 'error' || /\[net\]/.test(m.text())) errs.add(`${who} ${m.text().slice(0, 700)}`); }); await p.goto(link + (link.includes('?') ? '&' : '?') + DEV); await boot(p); return p; };
const until = async (p, what, f, ms = 60000, arg) => { const ok = await p.waitForFunction(f, arg, { timeout: ms, polling: 100 }).then(() => true, () => false); if (what) { check(ok, what); if (!ok) say('     ', await why(p)); } return ok; };
const shot = async (p, n) => { if (!shots) return; await p.evaluate(() => { document.getAnimations().forEach((x) => { try { x.finish(); } catch {} }); window.__v.engine.render(); }); await p.screenshot({ path: `${out}/coop-${n}.png` }); say('shot', n); };
const click = async (p, sel) => { await p.waitForFunction((s) => { const e = document.querySelector(s); return !!e && !e.disabled; }, sel, { timeout: 30000, polling: 100 }).catch(() => { throw new Error('nothing to click: ' + sel); }); await p.evaluate((s) => document.querySelector(s).click(), sel); };
const twice = async (p, sel) => { await click(p, sel); await sleep(150); await click(p, sel); };   // buttons that ask once more
const playing = (p, what, ms = 200000) => until(p, what, () => { const r = window.__v.game.run; return !!r && !r.over && (!r.net || r.net.net.phase === 'ok') && r.session.state.tick > 15; }, ms);
/** what the page thinks is going on, for failures */
const why = (p) => p.evaluate(() => { const g = window.__v?.game, r = g?.run, l = g?.lobby, s = l?.state; return JSON.stringify({ lobby: s?.status, host: s?.isHost, error: s?.error, advice: s?.advice?.en, starting: s?.starting, reconnecting: s?.reconnecting, players: s?.players.map((x) => [x.name, x.away ? 'away' : '', x.progress]), run: r && { over: r.over, paused: !!r.paused, phase: r.net?.net.phase, error: r.net?.net.error, tick: r.session.state.tick }, screen: document.querySelector('#ui')?.innerText.slice(0, 200).replace(/\s+/g, ' ') }); }).catch(String);
const inLobby = (p, what, ms = 60000) => until(p, what, () => !window.__v.game.run && !!document.querySelector('.page.lobby.room .codecard'), ms);
const see = (p) => p.evaluate(() => { const r = window.__v.game.run, s = r.session.state; return { slot: r.session.slot, host: r.session.isHost, tick: s.tick, wave: s.wave, phase: s.phase, towers: s.towers.map((t) => t.type), pests: s.enemies.length, heroes: s.heroes.map((h) => [h.name, h.state, h.x, h.z]) }; });
const cheat = (p, what, v) => p.evaluate(([w, n]) => { const s = window.__v.game.run.session; s.send(s.slot, { t: 'cheat', what: w, v: n }); }, [what, v]);
const come = async (name, link, before = async () => {}) => { const p = await open(name, link); await before(p); await until(p, `${name}: the link opens the invitation`, () => !!document.querySelector('[data-k=name]') && !!document.querySelector('[data-k=join]'), 30000); await p.fill('[data-k=name]', name); await click(p, '[data-k=join]'); return p; };

async function run() {
  // ---- alone first
  const ola = await open('Ola'); await ola.evaluate((l) => { const f = window.__v.game.flow; f.ui.store.update((d) => { d.name = 'Ola'; }); f.levelId = l; f.begin(); }, level); await playing(ola, 'Ola plays alone');
  await cheat(ola, 'gold', 2000); await ola.evaluate(() => { const r = window.__v.game.run, i = r.def.plots.findIndex((q) => (q.kind ?? 'std') === 'std'); r.session.send(0, { t: 'build', plot: i, tower: 'watch' }); window.__sim = r.session.sim; }); await until(ola, 'and builds a tower', () => window.__v.game.run.session.state.towers.length === 1, 10000); await cheat(ola, 'wave', 3); await sleep(500); await cheat(ola, 'start'); await until(ola, 'a wave is on its way', () => window.__v.game.run.session.state.phase === 'wave', 10000);
  await ola.keyboard.press('Escape'); await sleep(300); const s0 = await see(ola); await click(ola, '[data-k=invite]'); const up = await until(ola, 'Ola invites friends from the pause page and gets a code', () => !!document.querySelector('.codecard .tiles'), 40000); if (!up) throw new Error('no room');
  const code = (await ola.getAttribute('.codecard .tiles', 'aria-label')).replace(/ /g, ''), link = await ola.evaluate(() => document.querySelector('.codecard input')?.value ?? ''); check(link === `${site.url}?join=${code}`, 'the link leads to the sub-path', link); await shot(ola, '1-invite');
  const s1 = await see(ola); check(s1.tick === s0.tick && (await ola.evaluate(() => window.__v.game.run.session.sim === window.__sim)), 'his run stands still meanwhile, and is the same one', `tick ${s1.tick}, wave ${s1.wave}`);
  // ---- friends come in
  const kari = await come('Kari', link); await playing(kari, 'Kari is in the middle of it'); await click(ola, '[data-k=resume]'); await sleep(1500); const k1 = await see(kari); check(k1.towers.length === 1 && k1.wave === s1.wave && k1.slot === 1, 'with the tower and the wave that were there', JSON.stringify([k1.wave, k1.phase, k1.towers, k1.heroes.map((h) => h[0])])); await shot(kari, '2-friend');
  const per = await come('Per', link); await playing(per, 'Per too'); check((await see(ola)).heroes.map((h) => h[0]).join() === 'Ola,Kari,Per', 'three figures on the table');
  // walk and build with the keyboard, on a guest
  const x0 = (await see(ola)).heroes[1]; await kari.keyboard.down('KeyD'); await sleep(900); await kari.keyboard.up('KeyD'); await sleep(500); const x1 = (await see(ola)).heroes[1]; check(Math.hypot(x1[2] - x0[2], x1[3] - x0[3]) > 1.5, "Kari's keys move her figure on Ola's machine", Math.hypot(x1[2] - x0[2], x1[3] - x0[3]).toFixed(1) + ' u');
  await kari.keyboard.press('Escape'); await sleep(300); const t1 = (await see(ola)).tick; await sleep(1000); check((await see(ola)).tick - t1 > 20, "a guest's pause page does not stop the others"); await kari.keyboard.press('Escape');
  // ---- pages reloaded, by a guest and by the host
  let t = Date.now(); await kari.reload(); await boot(kari); await playing(kari, 'Kari reloads the page and is back in the run'); check((await see(kari)).slot === 1 && (await see(ola)).heroes.length === 3, 'as the same figure', ((Date.now() - t) / 1000).toFixed(1) + ' s');
  await cheat(ola, 'wave', 5); await sleep(2500); t = Date.now(); await ola.reload(); await boot(ola); await playing(ola, 'Ola, the host, reloads his page and is back too'); const s2 = await see(ola); check(s2.host && s2.wave === 5 && s2.towers.length === 1, 'the run goes on from the start of the wave', JSON.stringify([s2.wave, s2.phase, s2.towers]) + ' ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
  await playing(kari, 'Kari comes along'); await playing(per, 'and Per'); check((await ola.evaluate(() => window.__v.game.lobby.state.code)) === code, 'under the same code');
  // ---- the host has to go
  await cheat(ola, 'gold', 500); await sleep(1500); await ola.keyboard.press('Escape'); await sleep(300); await twice(ola, '[data-k=quit]'); await until(ola, 'Ola quits to the menu', () => !window.__v.game.run && !!document.querySelector('[data-k=play]'), 30000);
  await until(kari, 'the room gets a new host', () => window.__v.game.lobby.state.isHost && window.__v.game.lobby.state.status === 'open', 60000); await playing(kari, 'Kari plays on as the host'); await playing(per, 'and Per with her'); const s3 = await see(per); check(s3.wave === 5 && s3.towers.length === 1 && s3.heroes[0][1] === 'gone', 'same wave, same tower, without Ola', JSON.stringify(s3.heroes.map((h) => h.slice(0, 2)))); await shot(per, '3-handed');
  const ola2 = await come('Ola2', link); await playing(ola2, 'and there is room for him when he comes back'); await ola2.close();
  // ---- the end, the report, and once more
  await cheat(kari, 'win'); await Promise.all([kari, per].map((p, i) => until(p, `${i ? 'Per' : 'Kari'} gets the report`, () => !!document.querySelector('.report'), 30000))); await shot(per, '4-report');
  await kari.evaluate(() => { const x = [...document.querySelectorAll('.result button, .foot button')].find((e) => /room/i.test(e.textContent)); (x ?? [...document.querySelectorAll('.foot button')].pop()).click(); }); await inLobby(kari, 'Kari goes back to the room'); await inLobby(per, 'and Per comes along'); await shot(kari, '5-room');
  if (await per.evaluate(() => !window.__v.game.lobby.state.players.find((q) => q.id === window.__v.game.lobby.state.selfId).ready)) await click(per, '[data-k=act]'); await click(kari, '[data-k=act]'); await Promise.all([kari, per].map((p, i) => playing(p, `second run: ${i ? 'Per' : 'Kari'}`)));
  await kari.close(); await until(per, "Kari's machine dies: Per is taken out of the run", () => !window.__v.game.run && !!document.querySelector('[data-k=play]'), 120000); check(await per.evaluate(() => /host/i.test(document.querySelector('.uislip')?.textContent ?? '')), 'and is told why', await per.evaluate(() => document.querySelector('.uislip')?.textContent ?? '')); await shot(per, '6-host-left');
  await per.context().close(); await ola.context().close();
}
async function release() {
  site.publish(now); const ola = await open('Ola'); const ver = (p) => p.evaluate(() => fetch('version.json').then((r) => r.json()).then((v) => v.build.slice(0, 10)));
  const create = async (p) => { await click(p, '[data-k=online]'); await p.fill('[data-k=name]', 'Ola'); await click(p, '[data-k=create]'); await inLobby(p, 'a room is open'); return `${site.url}?join=${(await p.getAttribute('.codecard .tiles', 'aria-label')).replace(/ /g, '')}`; }; const link = await create(ola);
  // Kari has been here before: her browser keeps the old page for ten minutes
  const kari = await open('Kari'); check((await ver(kari)) === '2030-01-01', 'Kari knows the old release'); site.publish(newer); say('      a new release is out; the old files are gone');
  const script = () => document.querySelector('script[type=module]').src.split('/').pop(), was = await kari.evaluate(script); await kari.goto(`${link}&${DEV}`); await kari.waitForFunction((w) => window.__v && document.querySelector('script[type=module]').src.split('/').pop() !== w, was, { timeout: 60000 }).then(() => check(true, 'the link brings her the new one, past her own cache'), () => check(false, 'the link brings her the new one, past her own cache')); await boot(kari);
  check((await kari.evaluate(() => new URLSearchParams(location.search).get('join')))?.length === 5, 'and still leads to the room'); await kari.fill('[data-k=name]', 'Kari'); await click(kari, '[data-k=join]'); await until(kari, 'she is told that Ola has the old version', () => /reload/i.test(document.querySelector('.note.bad .advice, .note.bad')?.textContent ?? '') && window.__v.game.lobby.state.error === 'version', 30000); say('      ', await kari.evaluate(() => window.__v.game.lobby.state.advice?.en)); await shot(kari, '7-version');
  await until(ola, 'Ola is told as well', () => !!window.__v.game.lobby.state.advice, 10000); say('      ', await ola.evaluate(() => window.__v.game.lobby.state.advice?.en));
  // his page is older than the files on the server: opening a diorama he has not opened needs a piece that is gone
  await ola.reload(); const okBoot = await ola.waitForFunction((w) => window.__v && document.querySelector('script[type=module]').src.split('/').pop() !== w, was, { timeout: 60000 }).then(() => true, () => false); check(okBoot, 'a reload brings him the new release'); await boot(ola); await until(ola, '', () => !!document.querySelector('.lobby, [data-k=online]'), 20000);
  // a cached page whose script has vanished must not stay white
  const per = await (await b.newContext()).newPage(); site.publish(now); await per.goto(site.url); await per.waitForFunction(() => !!window.__v, null, { timeout: 60000 }); site.publish(newer); await per.goto('about:blank'); await (await per.context().newCDPSession(per)).send('Network.enable'); await per.route('**/assets/*', (r) => (fs.existsSync(path.join(newer, 'assets', path.basename(new URL(r.request().url()).pathname))) ? r.continue() : r.abort())); await per.goto(site.url); check(await per.waitForFunction((w) => window.__v && document.querySelector('script[type=module]').src.split('/').pop() !== w, was, { timeout: 60000 }).then(() => true, () => false), 'a stale page whose files are gone mends itself');
  for (const p of [ola, kari, per]) await p.context().close(); site.publish(now);
}
try { if (only !== 'release') await run(); if (only !== 'run') await release(); } catch (e) { bad++; say('FAIL', String(e).slice(0, 900)); for (const [i, c] of b.contexts().entries()) for (const p of c.pages()) { say('     ', await why(p)); await p.screenshot({ path: `${out}/coop-fail-${i}.png`, timeout: 60000 }).catch(() => {}); } }
const lost = [...site.missing].filter((f) => !/favicon/.test(f)); if (lost.length) say('      not found on the server:', lost.slice(0, 6).join(' '));
for (const e of errs) if (!/GPU stall|Performance/.test(e)) say('LOG', e);
await b.close(); broker.close(); site.close(); say(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
