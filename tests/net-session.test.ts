import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ManualClock } from '@/net/clock';
import { NetClientSession } from '@/net/client';
import { NetHostSession } from '@/net/host';
import { LoopNet, type Weather } from '@/net/transport-loop';
import type { Link } from '@/net/transport';
import { def } from '@/levels/testbed/def';
import type { GameState, MoveInput, SimEvent } from '@/sim/types';
import { bigState, runSetup } from './net-util';

const BAD: Weather = { latency: 60, jitter: 40, loss: 0.05 }; // 120 ms round trip ± 40 each way, 5 % loss
interface Game { clock: ManualClock; net: LoopNet; host: NetHostSession; guests: NetClientSession[]; ev: { host: SimEvent[]; guests: SimEvent[][] }; links: Link[]; run(ms: number, f?: (t: number) => void): void }
async function game(guests: number, w: Partial<Weather>, seed = 1, slotsPer = 1): Promise<Game> {
  const clock = new ManualClock(), rng = new Rng(seed), net = new LoopNet(clock, () => rng.next(), w), n = 1 + guests * slotsPer, setup = runSetup(n);
  const host = new NetHostSession(setup, def, [0], { clock, selfCheck: true }), cs: NetClientSession[] = [], links: Link[] = [];
  const t = net.transport(), room = await t.listen(); let i = 0;
  room.onLink = (l) => { const id = 'g' + i, slots = Array.from({ length: slotsPer }, (_, k) => 1 + i * slotsPer + k); i++; l.onMessage = (lane, d) => { if (lane === 'fast') expect(host.receive(id, d)).toBe(true); }; l.onClose = () => host.detach(id); host.attach(id, l, slots); };
  for (let k = 0; k < guests; k++) {
    const c = new NetClientSession(setup, def, Array.from({ length: slotsPer }, (_, q) => 1 + k * slotsPer + q), { clock }); cs.push(c); const p = t.connect(room.code); clock.advance(1000); const l = await p; links.push(l);
    l.onMessage = (_lane, d) => { expect(c.receive(d)).toBe(true); }; c.setLink(l);
  }
  const ev = { host: [] as SimEvent[], guests: cs.map(() => [] as SimEvent[]) };
  const g: Game = { clock, net, host, guests: cs, ev, links, run(ms, f) { const end = clock.now() + ms; while (clock.now() < end) { clock.advance(1000 / 60); f?.(clock.now()); host.update(); ev.host.push(...host.drainEvents()); cs.forEach((c, k) => { c.update(); ev.guests[k].push(...c.drainEvents()); }); } } };
  g.run(600); host.begin(); g.run(600); return g;
}
const shown = (s: { state: GameState; alpha: number }, slot: number): { x: number; z: number } => { const h = s.state.heroes[slot]; return { x: h.px + (h.x - h.px) * s.alpha, z: h.pz + (h.z - h.pz) * s.alpha }; };
const still: MoveInput = { mx: 0, mz: 0, pour: false, focus: 0 };

describe('guest session', { timeout: 60000 }, () => {
  it('converges to the host state in bad weather', async () => {
    const g = await game(3, BAD);
    g.host.send(0, { t: 'build', plot: 0, tower: 'watch' }); g.host.send(0, { t: 'ready', on: true }); g.guests.forEach((c, i) => c.send(i + 1, { t: 'ready', on: true }));
    g.run(12000, (t) => g.guests.forEach((c, i) => c.setInput(i + 1, { mx: Math.sin(t / 700 + i), mz: Math.cos(t / 900 + i), pour: false, focus: 0 })));
    g.guests.forEach((c, i) => c.setInput(i + 1, still)); g.run(1500);
    g.host.paused = true; g.run(3000); // stand still so that both sides show the same moment
    for (const [i, c] of g.guests.entries()) {
      expect(c.net.hostPaused).toBe(true); const a = g.host.state, b = c.state; expect(b.tick).toBe(a.tick);
      expect(b.enemies.map((e) => e.id)).toEqual(a.enemies.map((e) => e.id)); expect(b.towers.length).toBe(a.towers.length); expect(b.gold).toBe(a.gold); expect(b.phase).toBe(a.phase); expect(b.lampHp).toBeCloseTo(a.lampHp, 4);
      for (const [k, e] of a.enemies.entries()) { expect(Math.hypot(b.enemies[k].x - e.x, b.enemies[k].z - e.z)).toBeLessThan(0.03); expect(b.enemies[k].hp).toBeCloseTo(e.hp, 0); }
      const h = shown(c, i + 1), t = a.heroes[i + 1]; expect(Math.hypot(h.x - t.x, h.z - t.z)).toBeLessThan(0.02);
    }
    expect(g.host.state.enemies.length + g.ev.host.filter((e) => e.e === 'die').length).toBeGreaterThan(3);
  });

  it('never loses, repeats or reorders a command', async () => {
    const g = await game(1, { ...BAD, loss: 0.2 }); const sent: string[] = []; let n = 0; const got: string[] = []; const step = g.host.sim.step.bind(g.host.sim);
    g.host.sim.step = (inp, cmds) => { for (const c of cmds) if (c.slot === 1) got.push(c.cmd.t === 'ping' ? 'ping' + c.cmd.x : c.cmd.t); return step(inp, cmds); };
    g.run(20000, (t) => { if (n < Math.floor(t / 180)) { n = Math.floor(t / 180); const c = n % 5 === 0 ? ({ t: 'dash' } as const) : ({ t: 'ping', x: n % 25, z: 0, kind: 0 } as const); g.guests[0].send(1, c); sent.push(c.t === 'ping' ? 'ping' + c.x : c.t); } });
    g.run(1500); expect(sent.length).toBeGreaterThan(90); expect(got).toEqual(sent);
  });

  it('every reliable event arrives exactly once, in order', async () => {
    const g = await game(2, { ...BAD, loss: 0.15 }); const step = g.host.sim.step.bind(g.host.sim); let n = 0; const out: number[] = [];
    g.host.sim.step = (i, c) => { const e = step(i, c).slice(); if (++n % 4 === 0) { e.push({ e: 'income', tower: n, value: 1 }); out.push(n); } return e; };
    g.run(15000); g.host.sim.step = step; g.run(1500);
    for (const l of g.ev.guests) expect(l.filter((e) => e.e === 'income').map((e) => (e as { tower: number }).tower)).toEqual(out);
  });

  it('the local hero answers at once and never rubber-bands', async () => {
    const g = await game(1, BAD, 3); const c = g.guests[0]; let p = shown(c, 1), v = { x: 0, z: 0 }, worst = 0, back = 0, frames = 0; const speed = g.host.state.heroes[1].speed / 60; let heading = 0;
    // first response: one local tick, not a round trip
    c.setInput(1, { mx: 1, mz: 0, pour: false, focus: 0 }); g.run(70); expect(shown(c, 1).x - p.x).toBeGreaterThan(speed); p = shown(c, 1); let turned = 0;
    g.run(20000, (t) => {
      const h = Math.floor(t / 1700) * 1.9; if (h !== heading) { heading = h; turned = t; } c.setInput(1, { mx: Math.sin(h), mz: Math.cos(h), pour: false, focus: 0 });
      const q = shown(c, 1), d = { x: q.x - p.x, z: q.z - p.z }; frames++; const jump = Math.hypot(d.x - v.x, d.z - v.z);
      if (t - turned > 250) { worst = Math.max(worst, jump); if (d.x * Math.sin(h) + d.z * Math.cos(h) < -0.005) back++; } p = q; v = d;
    });
    console.log(`local hero: worst frame-to-frame velocity change ${(worst * 100).toFixed(2)} cm (a normal step is ${(speed * 100).toFixed(1)} cm), backward frames ${back}/${frames}, last correction ${c.stats.error.toFixed(4)}, host ran dry on ${g.host.peers.get('g0')!.dry} ticks of 600`);
    expect(back).toBe(0); expect(worst).toBeLessThan(speed * 0.6);
  });

  it('dash is felt immediately, seen once, and lands where the host says', async () => {
    const g = await game(1, BAD, 4); const c = g.guests[0]; g.run(500); const p = shown(c, 1); c.setInput(1, { mx: 1, mz: 0, pour: false, focus: 0 }); c.send(1, { t: 'dash' }); g.run(100);
    expect(shown(c, 1).x - p.x).toBeGreaterThan(0.8); expect(g.ev.guests[0].filter((e) => e.e === 'dash').length).toBe(1);
    c.setInput(1, still); g.run(2500); expect(g.ev.guests[0].filter((e) => e.e === 'dash').length).toBe(1); expect(g.ev.host.filter((e) => e.e === 'dash').length).toBe(1);
    const a = shown(c, 1), b = g.host.state.heroes[1]; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.02);
  });

  it('Flint\'s strike carries a guest at once, to where the host puts him', async () => {
    const g = await game(2, BAD, 14); const c = g.guests[1]; expect(c.state.heroes[2].hero).toBe('flint'); let worst = 0;
    for (const reach of [0, 1]) {
      if (reach) { g.host.send(0, { t: 'cheat', what: 'elite:beetle', v: 12 }); g.run(800); expect(c.state.enemies.length).toBeGreaterThan(5); for (let k = 0; k < 400 && c.state.enemies.length && Math.hypot(c.state.enemies[0].x - shown(c, 2).x, c.state.enemies[0].z - shown(c, 2).z) > 6; k++) { const q = shown(c, 2), t = c.state.enemies[0], d = Math.hypot(t.x - q.x, t.z - q.z); c.setInput(2, { mx: (t.x - q.x) / d, mz: (t.z - q.z) / d, pour: false, focus: 0 }); g.run(17); } }
      c.setInput(2, still); g.host.send(0, { t: 'cheat', what: 'ult' }); g.run(700); const n = g.ev.guests[1].filter((e) => e.e === 'q').length, p = shown(c, 2); c.stats.error = 0;
      c.send(2, { t: 'q' }); g.run(110); const q = shown(c, 2); expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(1); g.run(2500, () => { worst = Math.max(worst, c.stats.error); });
      expect(g.ev.guests[1].filter((e) => e.e === 'q').length).toBe(n + 1); const a = shown(c, 2), b = g.host.state.heroes[2]; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.03);
    }
    console.log(`strike: worst correction ${worst.toFixed(4)} u`); expect(worst).toBeLessThan(0.1);
  });

  it('others move smoothly: playback speed stays even through jitter and loss', async () => {
    const g = await game(1, BAD, 5); const c = g.guests[0]; let last = -1; const st: number[] = [];
    g.run(1500); g.run(15000, () => { const r = c.state.tick - 1 + c.alpha; if (last >= 0) st.push(r - last); last = r; });
    st.sort((a, b) => a - b); console.log(`playback: ticks per frame min ${st[0].toFixed(3)} p1 ${st[Math.floor(st.length * 0.01)].toFixed(3)} median ${st[st.length >> 1].toFixed(3)} max ${st[st.length - 1].toFixed(3)} (ideal 0.5), delay ${c.timeline.delay.toFixed(0)} ms, measured loss ${(c.timeline.loss * 100).toFixed(1)} %`);
    expect(st[Math.floor(st.length * 0.01)]).toBeGreaterThan(0.3); expect(st[st.length - 1]).toBeLessThan(0.75); expect(c.timeline.delay).toBeLessThan(160);
  });

  it('two heroes on one connection', async () => {
    const g = await game(1, BAD, 6, 2); const c = g.guests[0]; const a = shown(c, 1), b = shown(c, 2);
    c.setInput(1, { mx: 1, mz: 0, pour: false, focus: 0 }); c.setInput(2, { mx: 0, mz: 1, pour: false, focus: 0 }); g.run(1000); c.setInput(1, still); c.setInput(2, still); g.run(1500);
    expect(shown(c, 1).x).toBeGreaterThan(a.x + 2); expect(shown(c, 2).z).toBeGreaterThan(b.z + 2);
    for (const s of [1, 2]) { const h = g.host.state.heroes[s]; expect(Math.hypot(shown(c, s).x - h.x, shown(c, s).z - h.z)).toBeLessThan(0.02); }
  });

  it('host pause stops the world, resume starts it again', async () => {
    const g = await game(1, BAD, 7); const c = g.guests[0]; g.host.paused = true; g.run(1500); expect(c.net.hostPaused).toBe(true); const t = c.state.tick; g.run(1000); expect(c.state.tick).toBe(t); expect(t).toBe(g.host.state.tick);
    g.host.paused = false; g.run(1500); expect(c.net.hostPaused).toBe(false); expect(c.state.tick).toBeGreaterThan(t + 25);
  });

  it('survives a cut cable: same hero, same page', async () => {
    const g = await game(1, BAD, 8); const c = g.guests[0]; g.run(1000); g.net.cut = true; g.run(2500); expect(c.net.phase).toBe('lagging'); g.net.cut = false; g.run(1500); expect(c.net.phase).toBe('ok');
    c.setInput(1, { mx: 1, mz: 0, pour: false, focus: 0 }); g.run(800); c.setInput(1, still); g.run(1500); const h = g.host.state.heroes[1], s = shown(c, 1); expect(h.state).toBe('alive'); expect(Math.hypot(s.x - h.x, s.z - h.z)).toBeLessThan(0.02);
  });

  it('bandwidth with 200 pests, 4 players', async () => {
    const g = await game(3, BAD, 9); const big = bigState(4, 200), s = g.host.sim.state; s.enemies = big.enemies.map((e) => ({ ...e, id: e.id + 1e6 })); s.pickups = big.pickups; 
    // keep them alive and walking, with a realistic storm of hits, shots and impacts
    let id = 5e6; const rng = new Rng(2);
    g.host.sim.step = () => {
      s.tick++; s.time += 1 / 30; const ev: SimEvent[] = [];
      for (const e of s.enemies) { e.px = e.x; e.pz = e.z; e.pdir = e.dir; const d = e.speed / 30; e.x += Math.sin(e.dir) * d; e.z += Math.cos(e.dir) * d; e.s += d; e.walk += d; if (rng.chance(0.5)) e.dir += rng.range(-0.05, 0.05); }
      for (const h of s.heroes) { h.px = h.x; h.pz = h.z; h.x = Math.sin(s.time + h.id) * 9; h.z = Math.cos(s.time * 0.8 + h.id) * 9; h.dir = s.time % 3; h.hp = 90 + (s.tick % 40) / 4; h.rCharge = (s.time / 40) % 1; h.targetId = s.enemies[(s.tick >> 3) % 200].id; h.aim = s.time; }
      for (const t of s.towers) { t.aim += 0.05; t.targetId = s.enemies[(s.tick >> 3) % 200].id; t.damage += 3; }
      for (const p of s.projectiles) { p.px = p.x; p.py = p.y; p.pz = p.z; p.x += p.vx / 30; p.y += p.vy / 30; p.z += p.vz / 30; p.vy -= 0.3; } if (s.tick % 20 === 0) s.projectiles = s.projectiles.slice(-30);
      for (let k = 0; k < 3; k++) { const e = rng.pick(s.enemies); if (k < 2) { const p = { id: ++id, kind: 'arrow' as const, x: rng.range(-20, 20), y: 2, z: rng.range(-20, 20), px: 0, py: 0, pz: 0, vx: rng.range(-20, 20), vy: 2, vz: rng.range(-20, 20), owner: 0, crit: false }; s.projectiles.push(p); ev.push({ e: 'shot', owner: 0, kind: 'arrow', x: p.x, y: 2, z: p.z, dir: 1 }); } e.hp -= 1; e.hitT = s.time; ev.push({ e: 'hit', id: e.id, x: e.x, y: 1, z: e.z, dmg: 12, crit: false, src: 'arrow' }); }
      if (s.tick % 6 === 0) { const e = s.enemies[0]; ev.push({ e: 'die', id: e.id, type: e.type, x: e.x, y: 0, z: e.z, dir: 0, scale: 1, by: 0 }); s.enemies.splice(0, 1); s.enemies.push({ ...e, id: ++id, hp: 40 }); }
      return ev;
    };
    g.run(2000); const b0 = g.guests.map((c) => c.stats.bytes), s0 = g.host.sent, n0 = g.guests[0].stats.snaps; const t0 = performance.now(); g.run(10000); const cpu = performance.now() - t0;
    const per = g.guests.map((c, i) => (c.stats.bytes - b0[i]) / 10 / 1000); const rate = (g.guests[0].stats.snaps - n0) / 10;
    console.log(`200 pests, 90 hits/s, 60 shots/s: ${per.map((v) => v.toFixed(1)).join(' / ')} kB/s received per guest at ${rate.toFixed(1)} snapshots/s, host sends ${((g.host.sent - s0) / 10000).toFixed(1)} kB/s in total; 10 s of host + 3 guests took ${cpu.toFixed(0)} ms CPU`);
    for (const v of per) expect(v).toBeLessThan(40);
  });

  it('malformed and hostile packets are refused without harm', async () => {
    const g = await game(1, {}, 10); const rng = new Rng(4); const good: Uint8Array[] = []; const l = g.links[0]; const send = l.send.bind(l); l.send = (lane, d) => { good.push(d.slice()); send(lane, d); }; g.guests[0].send(1, { t: 'build', plot: 1, tower: 'watch' }); g.run(500); let bad = 0;
    for (let i = 0; i < 3000; i++) { const d = rng.pick(good).slice(0, 60); for (let k = 0; k < 4; k++) d[rng.int(0, d.length - 1)] = rng.int(0, 255); if (!g.host.receive('g0', d)) bad++; }
    expect(bad).toBeGreaterThan(100); g.run(1000); expect(Number.isFinite(g.host.state.heroes[1].x)).toBe(true); expect(g.host.state.heroes[1].speed).toBeLessThan(20);
  });
});
