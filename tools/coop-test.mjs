#!/usr/bin/env node
/**
 * End-to-end co-op test in real browser pages (uses the net lab, no 3D rendering).
 *   node tools/coop-test.mjs [local] [webrtc] [public]     default: local webrtc
 *   local   BroadcastChannel between pages of one browser context
 *   webrtc  PeerJS + real RTCDataChannels between separate browser contexts, introduced by tools/peer-broker.mjs on loopback
 *   public  the same through the public broker 0.peerjs.com (HTTPS_PROXY is honoured)
 * Starts its own short-lived dev server. With VITRINE_URL it tests that built site instead (through ?lab=net), as players get it.
 */
import { createRequire } from 'node:module'; import { startBroker } from './peer-broker.mjs'; import { openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright');
const modes = process.argv.slice(2).filter((a) => ['local', 'webrtc', 'public'].includes(a)); if (!modes.length) modes.push('local', 'webrtc');
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const base = await openServer(); let failed = 0;
const check = (ok, what, extra = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${extra ? '  ' + extra : ''}`); if (!ok) failed++; return ok; };
/** Load the lab without the 3D engine. On the dev server any script URL gives us an empty same-origin page to import it into. */
const built = !!process.env.VITRINE_URL;
const load = async (page, q) => {
  if (built) await page.goto(`${base}?shot=1&lab=net&${q}`, { waitUntil: 'load' });
  else { await page.goto(`${base}src/core/rng.ts?${q}`, { waitUntil: 'load' }); await page.evaluate(async () => { const m = await import('/src/labs/net.ts'); await m.default(null, new URLSearchParams(location.search)); }); }
  await page.waitForFunction(() => window.__net || window.__v?.error, null, { timeout: 90000 }); const err = await page.evaluate(() => window.__v?.error); if (err) throw new Error(err);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function scenario(mode) {
  console.log(`\n== ${mode}`); const broker = mode === 'webrtc' ? await startBroker(0) : null;
  const proxy = mode === 'public' && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
  const browser = await chromium.launch({ proxy, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
  const query = { local: 'net=local', webrtc: `net=peer&broker=localhost:${broker?.port}`, public: 'net=peer' }[mode]; let shared = null; const logs = [];
  const open = async (who, q) => { // separate contexts share nothing, like separate machines
    const ctx = mode === 'local' ? (shared ??= await browser.newContext({ viewport: { width: 640, height: 420 } })) : await browser.newContext({ viewport: { width: 640, height: 420 } });
    const page = await ctx.newPage(); page.on('pageerror', (e) => logs.push(`${who}: ${e.stack ?? e}`)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && /\[net\]|sim\.step|Uncaught/.test(m.text())) logs.push(`${who}: ${m.text().slice(0, 400)}`); });
page.__q = `${query}&name=${who}&${q}`; await load(page, page.__q); return page;
  };
  const get = (p, f, a) => p.evaluate(f, a); const until = (p, f, ms = 20000, a) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
  const playing = (p, ms) => until(p, () => window.__net.playing && window.__net.session?.net.phase === 'ok' && window.__net.session.state.tick > 10, ms);
  try {
    const t0 = Date.now(), host = await open('Host', 'host=1&hero=linnea&bot=1'); const up = await until(host, () => window.__net.lobby.state.status === 'open' || window.__net.error, 30000), code = await get(host, () => window.__net.lobby.state.code), herr = await get(host, () => window.__net.error);
    if (!check(up && !herr && /^[A-Z]{5}$/.test(code), 'host opens a room', herr ? `error "${herr}"` : `${code} after ${((Date.now() - t0) / 1000).toFixed(1)} s`)) return;
    const wrong = await open('Lost', 'join=QQQQQ&hero=tinn'); check(await until(wrong, () => window.__net.lobby.state.error, 40000) && (await get(wrong, () => window.__net.lobby.state.error)) === 'not-found', 'a wrong code says "not-found"'); await wrong.close();
    const g1 = await open('Kari', `join=${code}&hero=tinn&bot=1`), g2 = await open('Per', `join=${code}&hero=flint&bot=1`), g3 = await open('Liv', `join=${code}&hero=naal&bot=1`);
    check(await until(host, () => window.__net.lobby.state.players.length === 4, 40000), 'three guests join', JSON.stringify(await get(host, () => window.__net.lobby.state.players.map((p) => p.name))));
    await sleep(2500); console.log('       pings', await get(host, () => window.__net.lobby.state.players.map((p) => p.ping)));
    await load(host, `${query}&name=Host&join=${code}&hero=linnea&bot=1`); check(await until(host, () => window.__net.lobby.state.isHost && window.__net.lobby.state.players.length === 4 && window.__net.lobby.state.players.every((p) => !p.away), 30000) && (await get(host, () => window.__net.lobby.state.code)) === code, 'the host reloads in the lobby and has the room and everybody in it again');
    await get(host, () => { window.__net.lobby.setLevel('testbed', 'proper', 'campaign'); window.__net.lobby.start(); });
    check((await Promise.all([host, g1, g2, g3].map((p) => playing(p, 30000)))).every(Boolean), 'everyone loads, waits for each other and starts');
    await get(host, () => { const s = window.__net.session; s.send(0, { t: 'cheat', what: 'gold', v: 9999 }); s.send(0, { t: 'build', plot: 0, tower: 'watch' }); s.send(0, { t: 'build', plot: 4, tower: 'thimble' }); }); const slot = (p) => get(p, () => window.__net.session.slot), k1 = await slot(g1), k3 = await slot(g3); await get(g1, () => { const s = window.__net.session; s.send(s.slot, { t: 'build', plot: 1, tower: 'leyden' }); });
    check(await until(g2, () => window.__net.session.state.towers.length === 3, 8000), 'buildings by host and guest appear for the third player');
    await sleep(10000);
    // bring everything to rest and compare worlds
    const pages = [host, g1, g2, g3]; await Promise.all(pages.map((p) => get(p, () => { window.__net.drive = () => ({ mx: 0, mz: 0 }); }))); await sleep(1200); await get(host, () => { window.__net.session.paused = true; }); await sleep(1200); const view = () => { const s = window.__net.session.state; return { tick: s.tick, wave: s.wave, phase: s.phase, gold: s.gold, lamp: s.lampHp, towers: s.towers.map((t) => t.type + t.level), pests: s.enemies.map((e) => [e.id, e.type, +e.x.toFixed(1), +e.z.toFixed(1), Math.round(e.hp)]), heroes: s.heroes.map((h) => [h.name, h.hero, +h.x.toFixed(1), +h.z.toFixed(1)]) }; };
    const [a, b, c] = await Promise.all([host, g1, g2].map((p) => get(p, view))); const close = (u, v) => JSON.stringify([u.tick, u.wave, u.phase, u.gold, u.lamp, u.towers]) === JSON.stringify([v.tick, v.wave, v.phase, v.gold, v.lamp, v.towers]) && u.pests.length === v.pests.length && u.pests.every((e, i) => e[0] === v.pests[i][0] && Math.abs(e[2] - v.pests[i][2]) < 0.11 && Math.abs(e[3] - v.pests[i][3]) < 0.11) && u.heroes.every((h, i) => Math.abs(h[2] - v.heroes[i][2]) < 0.11 && Math.abs(h[3] - v.heroes[i][3]) < 0.11);
    const same = close(a, b) && close(a, c); check(same, 'all three see the same world when it stands still', `tick ${a.tick}, wave ${a.wave} ${a.phase}, ${a.pests.length} pests, ${a.towers.length} towers`); if (!same) console.log(JSON.stringify(a), '\n', JSON.stringify(b), '\n', JSON.stringify(c)); check(await get(g1, () => window.__net.session.net.hostPaused), 'guests are told that the host paused');
    await Promise.all(pages.map((p) => get(p, () => { window.__net.drive = null; }))); await get(host, () => { window.__net.session.paused = false; }); await sleep(3000);
    for (const [n, p] of [['Kari', g1], ['Per', g2]]) { const m = await get(p, () => { const n = window.__net, s = n.session; return { rtt: s.net.rtt, delay: s.timeline.delay, loss: s.timeline.loss, bad: s.stats.bad, kb: s.stats.bytes / 1000, snaps: s.stats.snaps, tick: s.state.tick, worst: n.jumps.worst, err: s.stats.error, fps: n.frames, ev: n.events }; }); console.log(`       ${n}: rtt ${m.rtt.toFixed(1)} ms, playback delay ${m.delay.toFixed(0)} ms, loss ${(m.loss * 100).toFixed(1)} %, ${(m.kb / m.tick * 30).toFixed(1)} kB/s, ${m.snaps} snapshots, last correction ${m.err.toFixed(3)} u, events ${JSON.stringify(m.ev)}`); check(m.bad === 0 && m.snaps > 100, `${n} received a clean stream`); }
    if (shots) { await g1.screenshot({ path: `${shots}/coop-${mode}-guest.png` }); await host.screenshot({ path: `${shots}/coop-${mode}-host.png` }); }
    // host's tab goes to the background: no more animation frames there
    const tk = await get(g1, () => window.__net.session.state.tick); await get(host, () => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; }); await sleep(3000); const tk2 = await get(g1, () => window.__net.session.state.tick); check(tk2 - tk > 75, 'the world keeps running while the host draws nothing', `${((tk2 - tk) / 3).toFixed(1)} ticks/s`); check(await get(g1, () => window.__net.session.net.phase) === 'ok', 'and the guests notice nothing'); await get(host, () => { window.requestAnimationFrame = window.__raf; });
    // reload = same hero
    if (mode === 'webrtc') { broker.dropAll(); check(await until(host, () => window.__net.lobby.state.reachable === false, 5000), 'the host notices that the broker is gone'); check(await until(host, () => window.__net.lobby.state.reachable === true, 15000), 'host finds its way back to a broker that dropped it'); }
    const was = await get(g1, () => { const s = window.__net.session; return s.state.heroes[s.slot].name; }); await load(g1, g1.__q); check(await playing(g1, 40000), 'a guest reloads the page and is back in the run', `as ${was}, slot ${await get(g1, () => window.__net.session?.slot)}`); check((await get(host, () => window.__net.session.state.heroes.length)) === 4 && (await slot(g1)) === k1, 'with the same hero');
    // full, leave, host leave
    const e = await open('Femte', `join=${code}&hero=naal`); await until(e, () => window.__net.lobby.state.error, 40000); check((await get(e, () => window.__net.lobby.state.error)) === 'started', 'a fifth player is turned away politely'); await e.close();
    await g3.close(); check(await until(host, (k) => window.__net.session.state.heroes[k].state === 'gone', 25000, k3), 'a closed tab leaves the stage'); check(await get(host, () => window.__net.notices.some((n) => ['left', 'away'].includes(n.t) && n.name.startsWith('Liv'))), 'and the others are told');
    await sleep(58000); const e2 = await open('Eva', `join=${code}&hero=naal&bot=1`); check((await playing(e2, 40000)) && (await slot(e2)) === k3, 'after a minute somebody new may take the place, in the middle of the run');
    // the host's page: reloaded by mistake, then left for good
    await get(host, () => { const s = window.__net.session; s.send(0, { t: 'cheat', what: 'wave', v: 6 }); });
    await sleep(1500); const before = await get(host, () => { const s = window.__net.session.state; return { wave: s.wave, towers: s.towers.length, phase: s.phase }; }); await load(host, `${query}&name=Host&join=${code}&hero=linnea&bot=1`);
    check((await Promise.all([host, g1, g2, e2].map((p) => playing(p, 60000)))).every(Boolean) && (await get(host, () => window.__net.lobby.state.isHost)), 'the host reloads the page and everybody plays on', JSON.stringify([before, await get(g1, () => { const s = window.__net.session.state; return { wave: s.wave, towers: s.towers.length, phase: s.phase }; })]));
    const to = await get(host, () => window.__net.lobby.handOver()); check(!!to, 'the host has to go and hands the run on', String(to)); await host.close(); const heir = to === 'Kari' ? g1 : g2, other = to === 'Kari' ? g2 : g1;
    check((await until(heir, () => window.__net.lobby.state.isHost, 30000)) && (await Promise.all([heir, other, e2].map((p) => playing(p, 60000)))).every(Boolean), 'the friends play on under the same code', await get(other, () => window.__net.lobby.state.code)); await e2.close();
    await get(heir, () => window.__net.lobby.endRun()); check(await until(other, () => window.__net.over > 0 && window.__net.lobby.state.status === 'open' && !window.__net.lobby.state.starting, 8000), 'host brings everyone back to the lobby');
    await get(heir, () => { window.__net.launch = null; window.__net.playing = false; window.__net.lobby.start(); }); check((await playing(heir, 60000)) && (await playing(other, 60000)), 'and starts a second run');
    await heir.close(); check(await until(other, () => window.__net.lobby.state.error === 'host-left', 90000), 'when the host closes the tab, the guest is told why', await get(other, () => window.__net.session?.net.phase));
  } catch (e) { failed++; console.log('  FAIL', String(e).slice(0, 800)); }
  finally { if (logs.length) console.log('  page logs:\n   ' + [...new Set(logs)].slice(0, 10).join('\n   ')); await browser.close(); broker?.close(); }
}
for (const m of modes) await scenario(m);
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0);
