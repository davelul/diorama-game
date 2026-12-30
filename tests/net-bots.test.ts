import { describe, expect, it, vi } from 'vitest';
import { Rng } from '@/core/rng';
import { ManualClock } from '@/net/clock';
import { NetClientSession } from '@/net/client';
import { NetHostSession } from '@/net/host';
import { isCosmetic } from '@/net/codec';
import { LoopNet } from '@/net/transport-loop';
import { def } from '@/levels/testbed/def';
import { Bot, COMPETENT } from '@/sim/bot';
import type { SimEvent } from '@/sim/types';
import { runSetup } from './net-util';

/** Real matches: the sim's own bots play on every machine, each guest's bot seeing only what its guest session shows. 120 ms round trip, ± 40 ms jitter, 5 % loss. */
describe('bots in co-op', () => {
  for (const [label, wave] of [['from the first wave', 0], ['late waves', 9]] as const) it(`play ${label}`, { timeout: 120000 }, async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), fail = vi.spyOn(console, 'error').mockImplementation(() => {});
    const clock = new ManualClock(), rng = new Rng(21), net = new LoopNet(clock, () => rng.next(), { latency: 60, jitter: 40, loss: 0.05 }), setup = { ...runSetup(4), difficulty: 'infestation' as const };
    const host = new NetHostSession(setup, def, 0, { clock, selfCheck: true }), guests: NetClientSession[] = [], room = await net.transport().listen(); let n = 0;
    room.onLink = (l) => { const id = 'g' + ++n; l.onMessage = (_, d) => { expect(host.receive(id, d)).toBe(true); }; host.attach(id, l, n); };
    for (let k = 1; k < 4; k++) { const c = new NetClientSession(setup, def, k, { clock }); guests.push(c); const p = net.transport().connect(room.code); clock.advance(500); const l = await p; l.onMessage = (_, d) => { expect(c.receive(d)).toBe(true); }; c.setLink(l); }
    const all = [host, ...guests], bots = all.map((_, i) => new Bot(def, i, COMPETENT, 5)), crit = { host: [] as SimEvent[], guests: guests.map(() => [] as SimEvent[]) }; let left = 0;
    const jumps: number[] = [], own: number[] = [], big: string[] = [], last = all.map(() => ({ x: 0, z: 0, vx: 0, vz: 0, calm: 0 })), kb: number[] = [], bytes = guests.map(() => 0); let most = 0, sec = 0, ticks = 0, cpu = 0;
    const keep = (e: SimEvent): boolean => !isCosmetic(e) && e.e !== 'dash' && e.e !== 'q' && e.e !== 'r';
    const frame = (): void => {
      clock.advance(1000 / 60); left += 0.5; if (left >= 1) { left--; ticks++; all.forEach((s, i) => { for (const c of bots[i].think(s.state)) s.send(i, c); s.setInput(i, bots[i].input); }); }
      const t0 = performance.now(); for (const s of all) s.update(1 / 60); cpu += performance.now() - t0; crit.host.push(...host.drainEvents().filter(keep));
      guests.forEach((c, i) => { crit.guests[i].push(...c.drainEvents().filter(keep)); });
      all.forEach((c, i) => {
        const h = c.state.heroes[i], a = c.alpha, x = h.px + (h.x - h.px) * a, z = h.pz + (h.z - h.pz) * a, p = last[i], vx = x - p.x, vz = z - p.z;
        // jerk while running in a straight line: what a rubber band would look like. The host's own hero has no network in between and is the yardstick.
        const steady = h.moving > 0.9 && h.dashT <= 0 && Math.abs(Math.atan2(vx, vz) - Math.atan2(p.vx, p.vz)) < 0.05; p.calm = steady ? p.calm + 1 : 0;
        if (p.calm > 10) { const j = Math.abs(Math.hypot(vx, vz) - Math.hypot(p.vx, p.vz)); (i ? jumps : own).push(j); if (i && j > 0.03 && process.env.NET_DEBUG) big.push(`t${c.state.tick} g${i} ${j.toFixed(3)} v ${Math.hypot(p.vx, p.vz).toFixed(3)}>${Math.hypot(vx, vz).toFixed(3)} err ${guests[i - 1].stats.error.toFixed(3)} speed ${h.speed.toFixed(2)} fl ${h.flags}`); } last[i] = { x, z, vx, vz, calm: p.calm };
      });
      most = Math.max(most, host.state.enemies.length); if (clock.now() - sec > 1000) { sec = clock.now(); guests.forEach((c, i) => { kb.push((c.stats.bytes - bytes[i]) / 1000); bytes[i] = c.stats.bytes; }); }
    };
    host.begin(); if (wave) { for (let k = 0; k < 60; k++) frame(); host.send(0, { t: 'cheat', what: 'gold', v: 6000 }); host.send(0, { t: 'cheat', what: 'wave', v: wave }); }
    for (let k = 0; k < 60 * 240 && host.state.phase !== 'victory' && host.state.phase !== 'defeat'; k++) frame();
    bots.forEach((b) => { b.think = () => []; b.input = { mx: 0, mz: 0, pour: false, focus: 0 }; }); for (let k = 0; k < 60; k++) frame(); host.paused = true; for (let k = 0; k < 120; k++) frame();
    const s = host.state; kb.sort((a, b) => a - b); jumps.sort((a, b) => a - b); own.sort((a, b) => a - b); if (big.length) process.stderr.write(big.slice(0, 40).join('\n') + '\n'); const q = (a: number[], p: number): number => a[Math.min(a.length - 1, Math.floor(a.length * p))] ?? 0;
    process.stderr.write(`${label}: ${(s.time / 60).toFixed(1)} min, wave ${s.wave} ${s.phase}, up to ${most} pests, ${s.towers.length} towers; per guest median ${q(kb, 0.5).toFixed(1)} p99 ${q(kb, 0.99).toFixed(1)} max ${q(kb, 1).toFixed(1)} kB/s; speed change while running straight p99 ${q(jumps, 0.99).toFixed(4)} max ${q(jumps, 1).toFixed(4)} u/frame (host's own hero p99 ${q(own, 0.99).toFixed(4)} max ${q(own, 1).toFixed(4)}; step ${(s.heroes[1].speed / 60).toFixed(3)}, n ${jumps.length}); CPU ${(cpu / ticks).toFixed(2)} ms per tick for all 4\n`);
    expect(warn.mock.calls.map((c) => c.join(' '))).toEqual([]); expect(fail.mock.calls).toEqual([]); warn.mockRestore(); fail.mockRestore();
    expect(q(kb, 0.99)).toBeLessThan(40);
    guests.forEach((c, i) => {
      const g = c.state; expect(g.tick).toBe(s.tick); expect(g.enemies.map((e) => [e.id, e.type])).toEqual(s.enemies.map((e) => [e.id, e.type])); expect(g.towers.map((t) => [t.type, t.level, t.branch, t.plot])).toEqual(s.towers.map((t) => [t.type, t.level, t.branch, t.plot])); expect([g.gold, g.lampHp, g.wave, g.phase, g.plots, g.stats]).toEqual([s.gold, s.lampHp, s.wave, s.phase, s.plots, s.stats].map((v) => (typeof v === 'number' ? Math.fround(v) : JSON.parse(JSON.stringify(v), (_, x) => (typeof x === 'number' ? Math.fround(x) : x))))); expect(g.heroes.map((h) => h.charms)).toEqual(s.heroes.map((h) => h.charms));
      expect(crit.guests[i].map((e) => e.e)).toEqual(crit.host.map((e) => e.e));
    });
  });
});
