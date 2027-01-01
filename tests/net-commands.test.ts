import { describe, expect, it } from 'vitest';
import { CHARMS } from '@/content/charms';
import { Rng } from '@/core/rng';
import { BitWriter } from '@/net/bits';
import { cleanCommand, quantInput, readInput, REDUNDANCY, writeInput, type InputEntry } from '@/net/protocol';
import { def } from '@/levels/testbed/def';
import type { Command, MoveInput } from '@/sim/types';

describe('commands from guests', () => {
  it('lose nothing on the way to the host', () => {
    // the type makes this list fail to compile when the sim learns a new command
    const every: { [K in Command['t']]: (Command & { t: K })[] } = {
      select: [{ t: 'select', plot: 1, tower: 'watch' }, { t: 'select', plot: 1, tower: 'watch', branch: 'b' }], build: [{ t: 'build', plot: 0, tower: 'lens' }], upgrade: [{ t: 'upgrade', plot: 2 }, { t: 'upgrade', plot: 2, branch: 'a' }], sell: [{ t: 'sell', plot: 3 }],
      dash: [{ t: 'dash' }], cast: [{ t: 'cast', slot: 'a' }, { t: 'cast', slot: 'b', x: 1.5, z: -2.25 }, { t: 'cast', slot: 'r', x: 0, z: 3 }], rank: [{ t: 'rank', slot: 'c' }, { t: 'rank', slot: 'r', form: 2 }], unrank: [{ t: 'unrank' }], mode: [{ t: 'mode', plot: 1, mode: 2 }], keep: [{ t: 'keep', id: 'whetstone' }], twice: [{ t: 'twice' }], pass: [{ t: 'pass' }], mech: [{ t: 'mech', index: 0 }], lamp: [{ t: 'lamp' }], ready: [{ t: 'ready', on: true }, { t: 'ready', on: false }], charm: Object.keys(CHARMS).map((id) => ({ t: 'charm', id })), reroll: [{ t: 'reroll' }], ping: [{ t: 'ping', x: 1, z: 2, kind: 1 }], speed: [], cheat: [],
    };
    const mechs = def.mechs.length ? def.mechs : [{} as never]; for (const c of Object.values(every).flat()) expect(cleanCommand(JSON.parse(JSON.stringify(c)), { ...def, mechs })).toEqual(c);
  });
  it('are refused when they make no sense or belong to the host', () => {
    for (const c of [{ t: 'cheat', what: 'gold', v: 1e9 }, { t: 'speed', v: 0 }, { t: 'select', plot: 99, tower: 'watch' }, { t: 'build', plot: 0, tower: '__proto__' }, { t: 'charm', id: '<img>' }, { t: 'ping', x: NaN, z: 0, kind: 0 }, { t: 'ping', x: 1e9, z: 0, kind: 0 }, null, 7, []]) expect(cleanCommand(c, def)).toBe(null);
  });
  it('an ability keeps its point and its name; a point outside is pulled in and not dropped', () => {
    const B = def.bounds.type === 'rect' ? Math.max(def.bounds.hx, def.bounds.hz) : def.bounds.r, c = (o: object): Command | null => cleanCommand({ t: 'cast', slot: 'a', ...o }, def); expect(c({ x: 1, z: 2, id: 77 })).toEqual({ t: 'cast', slot: 'a', x: 1, z: 2, id: 77 }); expect(c({ x: 1, z: 2, id: -3 })).toEqual({ t: 'cast', slot: 'a', x: 1, z: 2, id: -3 });
    expect(c({ x: 1e9, z: -1e9 })).toEqual({ t: 'cast', slot: 'a', x: B + 5, z: -B - 5 }); for (const id of [0, -5, 1.5, 2 ** 31, NaN, '7', null]) expect(c({ x: 1, z: 2, id })).toEqual({ t: 'cast', slot: 'a', x: 1, z: 2 }); for (const o of [{ x: NaN, z: 1 }, { x: 1 }, { x: '1', z: 2 }, { x: Infinity, z: 0 }]) expect(c(o)).toEqual({ t: 'cast', slot: 'a' }); expect(cleanCommand({ t: 'cast', slot: 'q', x: 1, z: 2 }, def)).toBe(null);
  });
});

describe('the hand on the wire', () => {
  const r = new Rng(3), any = (): MoveInput => ({ mx: r.range(-1, 1), mz: r.range(-1, 1), pour: r.chance(0.2), focus: r.chance(0.5) ? r.int(1, 2 ** 20) : 0, aim: r.range(-4, 4), dist: r.range(0, 40), atk: r.int(0, 3) as 0, hold: r.int(0, 4) as 0 });
  const pack = (entries: InputEntry[]): Uint8Array<ArrayBuffer> => writeInput(new BitWriter(512), { run: 1, ack: 5, mask: 0, ms: 1000, rtt: 80, entries, cmds: [] });
  it('five hundred lists arrive as they were sent; the old ones of a list look where the newer one looks', () => {
    for (let k = 0; k < 500; k++) {
      let last = quantInput(any()); const n = r.int(1, 20), list: InputEntry[] = Array.from({ length: n }, (_, i) => { if (r.chance(0.6)) last = quantInput(r.chance(0.5) ? any() : { ...last, aim: r.range(-3, 3) }); return { seq: 4000 - i, in: last }; }), got = readInput(pack(list)).entries; expect(got.length).toBe(Math.min(REDUNDANCY, n));
      got.forEach((e, i) => { const a = list[i].in; expect(e.seq).toBe(4000 - i); expect({ ...e.in, aim: 0, dist: 0 }).toEqual({ ...a, aim: 0, dist: 0 }); const eye = i < 5 ? a : got[i - 1].in; expect(e.in.aim).toBeCloseTo(eye.aim ?? 0, 9); expect(e.in.dist).toBe(eye.dist); });
    }
  });
  it('one packet in five is lost and no step is: the walk, the button and the chosen one of every tick arrive, whatever the hand does meanwhile', () => {
    const sent: InputEntry[] = [], got = new Map<number, MoveInput>(); let lost = 0, late = 0; for (let t = 1; t <= 3000; t++) {
      sent.unshift({ seq: t, in: quantInput(any()) }); if (sent.length > REDUNDANCY) sent.pop(); const d = pack(sent); if (r.chance(0.2)) { lost++; continue; }
      readInput(d).entries.forEach((e, k) => { const a = sent[k].in; if (got.has(e.seq)) return; if (k) late++; got.set(e.seq, e.in); expect({ ...e.in, aim: 0, dist: 0 }).toEqual({ ...a, aim: 0, dist: 0 }); if (k < 5) expect(e.in.aim).toBeCloseTo(a.aim ?? 0, 9); });
    }
    expect(lost).toBeGreaterThan(450); expect(late).toBeGreaterThan(400); const end = Math.max(...got.keys()); for (let q = 1; q <= end; q++) expect(got.has(q), `step ${q}`).toBe(true); expect(end).toBeGreaterThan(2980);
  });
  it('costs what the sheet says: 7 bytes at rest, 20.5 with the mouse moving, 58.5 with both sticks moving', () => {
    const w = new BitWriter(16); w.uv(900); const fixed = pack([]).length + w.finish().length, bytes = (f: (i: number) => Partial<MoveInput>): number => pack(Array.from({ length: 15 }, (_, i) => ({ seq: 900 - i, in: quantInput({ mx: 0, mz: 0, pour: false, focus: 0, atk: 2, ...f(i) }) }))).length - fixed;
    expect(bytes(() => ({ aim: 1, dist: 8 }))).toBeLessThanOrEqual(7); expect(bytes((i) => ({ mx: 0.7, mz: 0.7, aim: i * 0.05, dist: 8 + i }))).toBeLessThanOrEqual(21); expect(bytes((i) => ({ mx: Math.sin(i), mz: Math.cos(i), aim: i * 0.05, dist: 8 + i }))).toBeLessThanOrEqual(59);
  });
});
