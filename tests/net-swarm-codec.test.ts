import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { BitReader, BitWriter } from '@/net/bits';
import type { Json } from '@/net/value';
import { cleanSwarmCommand } from '@/swarm/net/commands';
import { event, isCarried } from '@/swarm/net/events';
import { blankWord, foeFix, foeFull, foeNews, stride, timetable, type Gait } from '@/swarm/net/foes';
import { In, Out, type Io } from '@/swarm/net/io';
import { ENEMIES, FOE_ACTS } from '@/swarm/net/names';
import { Papers, readAffairs } from '@/swarm/net/papers';
import { KINDS, type Line } from '@/swarm/net/things';
import { Watch } from '@/swarm/net/watch';
import { swarmBot } from '@/swarm/sim/bot';
import { SwarmSim } from '@/swarm/sim';
import type { EnemyId, SwarmEvent } from '@/swarm/types';
import { nightSetup, stage } from './swarm-net-util';

const REF = { x: 12.5, z: -7.25 };
/** Writes with one, reads with the other; both must end up with the same, and use up the same number of bits. */
function both<T extends object>(put: (io: Io, v: T) => void, v: T, blank: T): [T, T, number] { const w = new BitWriter(64), o = new Out(w), a = structuredClone(v); o.ref = REF; put(o, a); const n = o.size; w.bits(0x2a, 6); const i = new In(new BitReader(w.finish())); i.ref = REF; put(i, blank); expect(i.n(0, 6)).toBe(0x2a); return [a, blank, n]; }
const FOES = { refOf: (id: number): number => (id > 100 ? id - 100 : -1), idOf: (n: number): number => n + 100 };

describe('words of the night', { timeout: 60000 }, () => {
  it('a pest: the reader has exactly what the writer believes it has', () => {
    const r = new Rng(3), rnd = (a: number, b: number): number => a + (b - a) * r.next(); let bits = 0;
    for (let i = 0; i < 3000; i++) {
      const w = { ...blankWord(), id: Math.floor(rnd(1, 90000)), type: ENEMIES[1 + Math.floor(rnd(0, ENEMIES.length - 1))] as EnemyId, x: rnd(-60, 60), z: rnd(-60, 60), who: Math.floor(rnd(-1, 4)), turn: rnd(-1.2, 1.2), pace: rnd(0, 16), age: Math.floor(rnd(0, 40)), scale: r.next() < 0.7 ? 1 : rnd(0.5, 4), flags: r.next() < 0.6 ? 0 : Math.floor(rnd(0, 65535)), alt: r.next() < 0.7 ? 0 : rnd(0, 6), act: FOE_ACTS[Math.floor(rnd(0, FOE_ACTS.length))], ago: Math.floor(rnd(0, 100)), actD: rnd(0, 5), hp: rnd(1, 900), maxHp: 900 };
      const [a, b] = both(foeFull, w, blankWord()); expect(b).toEqual(a); expect(Math.hypot(b.x - w.x, b.z - w.z)).toBeLessThan(0.06); expect(b.type).toBe(w.type); expect(b.act).toBe(w.act); const [c, d] = both(foeNews, w, blankWord()); expect([d.x, d.z, d.turn, d.pace, d.flags, d.scale]).toEqual([c.x, c.z, c.turn, c.pace, c.flags, c.scale]); const [e, f, n] = both(foeFix, w, blankWord()); expect([f.x, f.z, f.who, f.turn, f.pace]).toEqual([e.x, e.z, e.who, e.turn, e.pace]); bits = Math.max(bits, n);
    }
    expect(bits).toBeLessThanOrEqual(38);
  });
  it('nobody walks past whoever they walk towards, and backwards is forwards undone', () => {
    const goal = { x: 3, z: 4 }, o = { x: 0, z: 0 }; for (let i = 0; i < 200; i++) stride(o, { who: 0, turn: 0, pace: 3 }, 1, goal); expect(Math.hypot(o.x - 3, o.z - 4)).toBeCloseTo(0.85, 1); const p = { x: 1, z: 1 }; stride(p, { who: -1, turn: 0.7, pace: 4 }, 5, undefined); stride(p, { who: -1, turn: 0.7, pace: 4 }, -5, undefined); expect(p.x).toBeCloseTo(1); expect(p.z).toBeCloseTo(1);
  });
  it('everything a real night brings: events, shots, places, helpers, drops', () => {
    const s = new SwarmSim(nightSetup(2), stage), w = new Watch(s.state, (id) => s.world.byId(id)), bots = [swarmBot(0, 1), swarmBot(1, 2)], kinds = new Set<string>(), seen = [0, 0, 0, 0]; const cheat = (slot: number, what: string, v?: number, id?: string): void => { s.step([], [{ slot, c: { t: 'cheat', what, v, id } }]); };
    cheat(0, 'god'); cheat(0, 'time', 400); for (const id of ['longbow', 'mortar', 'toybox', 'lantern', 'globe', 'leyden']) cheat(0, 'evolve', undefined, id); for (const id of ['quill', 'needle', 'pins', 'censer', 'scissors']) cheat(1, 'evolve', undefined, id); cheat(0, 'spawn', 200); cheat(0, 'spawn', 1, 'spider');
    for (let k = 0; k < 900; k++) {
      const r = bots.map((b) => b.think(s.state, stage)), d = s.state.draft, cmds = r.flatMap((x, slot) => x.commands.map((c) => ({ slot, c }))); if (d) for (const slot of [0, 1]) if (d.picked[slot] === null) cmds.push({ slot, c: { t: 'pick', seq: d.seq, i: 0 } }); if (k % 200 === 0) for (const kind of ['chest', 'magnet', 'jam', 'coin']) cmds.push({ slot: 0, c: { t: 'cheat', what: 'drop', id: kind } }); if (s.state.chest) cmds.push({ slot: s.state.chest.by, c: { t: 'close', seq: s.state.chest.seq } });
      const p = s.state.phase, ev = s.step(r.map((x) => x.move), cmds); w.look(ev, p === 'play');
      for (const e of ev) { if (isCarried(e)) continue; kinds.add(e.e); let got!: SwarmEvent; const [a] = both<{ e: SwarmEvent | null }>((io, v) => { const q = event(io, v.e as SwarmEvent, FOES); v.e = q; got = q; }, { e }, { e: null }); expect(got).toEqual(a.e); expect(got.e).toBe(e.e); if ('x' in e) expect(Math.hypot((got as { x: number }).x - e.x, (got as { z: number }).z - e.z)).toBeLessThan(0.06); }
      if (k % 5 === 0) w.tables.forEach((t, i) => { for (const q of t.all.values()) { const l = { ...t.kind.take(q.e, w.p, w, q.l, q.r0) } as Line & { x: number; z: number }; seen[i]++; const [a, b] = both<Line>((io, v) => t.kind.code(io, v, true, w.p), l, Object.assign(t.kind.blank(), { id: l.id })); expect(b).toEqual(a); const made = t.kind.make(b, w) as { x: number; z: number; id: number }; expect(made.id).toBe(l.id); } });
    }
    for (const [i, n] of seen.entries()) expect(n, w.tables[i].kind.key).toBeGreaterThan(10); expect(kinds.size).toBeGreaterThan(10);
  });
  it('a shove is told with the place where it ends; being dragged along is none', () => {
    const s = new SwarmSim(nightSetup(1, 3), stage), w = new Watch(s.state, (id) => s.world.byId(id)), still = [{ mx: 0, mz: 0 }], step = (): void => { w.look(s.step(still, []), true); };
    s.step(still, [{ slot: 0, c: { t: 'cheat', what: 'spawn', v: 1 } }]); for (let i = 0; i < 5; i++) step(); const f = s.state.foes.find((x) => !s.world.byId(x.id)!.flying)!, m = s.world.byId(f.id)!; s.world.ail(m, 'stun', 3); step();
    const x0 = f.x; f.x += 0.8; w.look([], true); expect(w.foes.get(f.id)!.sx).toBe(0); f.x = x0; // dragged by a great fire
    s.world.push(m, 2, 0); expect(m.kx).toBeGreaterThan(1); step(); const t = w.foes.get(f.id)!, said = f.x + t.sx; expect(t.sx).toBeGreaterThan(0.1); for (let i = 0; i < 9; i++) step(); expect(Math.abs(f.x - said)).toBeLessThan(0.08);
  });
  it.each(['hornet', 'stag'] as const)('a %s that takes aim is believed to rush just as it then does', (type) => {
    const s = new SwarmSim(nightSetup(1, 3), stage), still = [{ mx: 0, mz: 0 }]; s.step(still, [{ slot: 0, c: { t: 'cheat', what: 'god' } }, { slot: 0, c: { t: 'cheat', what: 'spawn', v: 1, id: type } }]); const f = s.state.foes.find((x) => x.type === type)!; expect(f).toBeDefined(); s.state.xpNext = 1e9; // no cards in the middle of it
    let p = 0; const go = (): void => { s.step(still, []); p++; }; for (let i = 0; i < 900 && f.act !== 'windup'; i++) go(); expect(f.act).toBe('windup'); const m = s.world.byId(f.id)!; f.hp = f.maxHp = 1e9;
    const g: Gait = { who: -1, turn: Math.atan2(m.fx, m.fz), pace: 0 }, o = { x: f.x, z: f.z }; timetable(g, { ...blankWord(), type, act: 'windup', actD: f.actD, flags: f.flags }, p); let worst = 0, way = 0; for (let i = 0; i < 60 && !(f.act === '' && i > 20); i++) { const x = f.x, z = f.z; go(); way += Math.hypot(f.x - x, f.z - z); stride(o, g, 1, undefined, p - 1); worst = Math.max(worst, Math.hypot(o.x - f.x, o.z - f.z)); }
    expect(way).toBeGreaterThan(9); expect(worst).toBeLessThan(0.7);
  });
  it('a stall that was only passing through goes from the paper too', () => {
    const host = new SwarmSim(nightSetup(2, 3), stage), guest = new SwarmSim(nightSetup(2, 3), stage).state, p = new Papers(), first = host.state.shrines.length; const say = (was: Json): Json => { const v = p.affairs(host.state); readAffairs(guest, v, was, host.state.tick); return v; };
    host.state.shrines.push({ ...host.state.shrines[0], id: 9999, kind: 'stall' }); const v = structuredClone(say(null)); expect(guest.shrines.map((x) => x.id)).toEqual(host.state.shrines.map((x) => x.id)); expect(guest.shrines).toHaveLength(first + 1);
    host.state.shrines.pop(); say(v); expect(guest.shrines.map((x) => [x.id, x.kind])).toEqual(host.state.shrines.map((x) => [x.id, x.kind]));
  });
  it('a guest may only ask for what a guest may do', () => {
    expect(cleanSwarmCommand({ t: 'dash', extra: 1 })).toEqual({ t: 'dash' }); expect(cleanSwarmCommand({ t: 'pick', seq: 4, i: 2, x: 'y' })).toEqual({ t: 'pick', seq: 4, i: 2 });
    for (const bad of [null, 'dash', { t: 'cheat', what: 'god' }, { t: 'speed', v: 3 }, { t: 'stay', on: true }, { t: 'pick', seq: -1, i: 0 }, { t: 'pick', seq: 1, i: 99 }, { t: 'pick', seq: 1.5, i: 0 }, { t: 'ping', x: NaN, z: 0 }, { t: 'ping', x: 1e9, z: 0 }, {}, []]) expect(cleanSwarmCommand(bad)).toBeNull();
  });
});
