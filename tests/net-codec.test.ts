import { describe, expect, it } from 'vitest';
import { BitReader, BitWriter, WireError } from '@/net/bits';
import { buildFrame, diffState, frameToState, newLives, readEvents, readFrame, writeEvents, writeFrame, type Frame } from '@/net/codec';
import { EVENTS, TABLES, value } from '@/net/schema';
import { canon, equal, readDelta, readValue, WORD_COUNT, writeDelta, writeValue, type Json } from '@/net/value';
import { Rng } from '@/core/rng';
import { Sim } from '@/sim/sim';
import { def } from '@/levels/testbed/def';
import { HEROES } from '@/content/heroes';
import type { Command, GameState, SimEvent } from '@/sim/types';
import { bigState, runSetup } from './net-util';

describe('bits', () => {
  it('round-trips every integer class', () => {
    const w = new BitWriter(4), vs = [0, 1, -1, 4, -4, 5, -5, 36, 37, -37, 548, 549, -549, 33316, 33317, -33317, 1e6, -1e6, 2147483647, -2147483647];
    for (const v of vs) w.sv(v); for (const v of vs) if (v >= 0) w.uv(v); w.bits(0xdeadbeef, 32); w.f32(1.5); w.f64(Math.PI); w.utf8('Nål & Ærfugl');
    const r = new BitReader(w.finish());
    for (const v of vs) expect(r.sv()).toBe(v); for (const v of vs) if (v >= 0) expect(r.uv()).toBe(v);
    expect(r.bits(32)).toBe(0xdeadbeef); expect(r.f32()).toBe(1.5); expect(r.f64()).toBe(Math.PI); expect(r.utf8()).toBe('Nål & Ærfugl');
  });
});

describe('generic values', () => {
  const v = { a: 1, b: [1.5, NaN, Infinity, -Infinity, -3], c: null, d: undefined, e: { f: 'tekst', g: true }, h: [[1, 2], []], big: 123456789012 };
  it('round-trips', () => { const w = new BitWriter(); const c = canon(v); writeValue(w, c); expect(equal(readValue(new BitReader(w.finish())), c)).toBe(true); });
  it('deltas are structural and tiny when little changes', () => {
    const a = canon(v), b = canon({ ...v, e: { f: 'tekst', g: false }, b: [1.5, NaN, Infinity, -Infinity, -4, 9] });
    const w = new BitWriter(); writeDelta(w, a, b); const by = w.finish(); expect(by.length).toBeLessThan(12);
    expect(equal(readDelta(new BitReader(by), a), b)).toBe(true);
  });
  it('refuses prototype pollution', () => { const w = new BitWriter(); w.bits(9, 4); w.uv(1); w.bit(0); w.utf8('__proto__'); w.bits(3, 4); expect(() => readValue(new BitReader(w.finish()))).toThrow(WireError); });
});

const trip = (base: Frame | null, cur: Frame, lives = newLives(), out = newLives()): { bytes: number; frame: Frame } => {
  const w = new BitWriter(); writeFrame(w, base, cur, lives); const by = w.finish();
  return { bytes: by.length, frame: readFrame(new BitReader(by), base, cur.seq, cur.tick, cur.ms, cur.ev, out) };
};

describe('state codec', { timeout: 60000 }, () => {
  it('decode(encode(state)) ≅ state for every field of the real sim, full and delta, with mixed baselines', () => {
    const sim = new Sim(runSetup(4), def); const rng = new Rng(5); const host: Frame[] = [], client: Frame[] = []; let seq = 0; let checks = 0;
    for (const p of [0, 1, 2, 3, 4, 5, 6]) { sim.step([], [{ slot: p % 4, cmd: { t: 'cheat', what: 'gold', v: 99999 } }, { slot: p % 4, cmd: { t: 'build', plot: p, tower: (['watch', 'thimble', 'globe', 'lens', 'leyden', 'lavender', 'toybox'] as const)[p] } }]); }
    sim.step([], [0, 1, 2, 3].map((slot) => ({ slot, cmd: { t: 'ready' as const, on: true } })));
    for (let i = 0; i < 2400; i++) {
      const inp = [0, 1, 2, 3].map((s) => ({ mx: Math.sin(i / 40 + s), mz: Math.cos(i / 33 + s * 2), pour: i % 200 > 150, focus: 0 }));
      const cmds = i % 97 === 5 ? [0, 1, 2, 3].map((slot) => ({ slot, cmd: ([{ t: 'dash' }, { t: 'cast', slot: HEROES[sim.state.heroes[slot].hero].echo }, { t: 'cast', slot: 'r' }] satisfies Command[])[(i + slot) % 3] })) : i % 300 === 10 ? [{ slot: 0, cmd: { t: 'ready' as const, on: true } }] : [];
      if (sim.state.draft) for (let s = 0; s < 4; s++) { const id = sim.state.draft.options[s]?.[0]; if (id && !sim.state.draft.picked[s]) cmds.push({ slot: s, cmd: { t: 'charm', id } } as never); }
      sim.step(inp, cmds);
      if (i % 2) continue;
      const f = buildFrame(sim.state, ++seq, i * 33, 0, host[host.length - 1] ?? null); host.push(f);
      const back = Math.min(client.length, rng.int(1, 12)), useFull = client.length === 0 || rng.chance(0.05);
      const b = useFull ? null : client[client.length - back];
      const g = trip(b, f).frame; client.push(g);
      // slow fields may lag by design, but must be exact on refresh frames
      const d = diffState(sim.state, frameToState(g), (seq & 7) === 0); expect(d.slice(0, 5)).toEqual([]); checks++;
    }
    expect(checks).toBeGreaterThan(1000); expect(sim.state.tick).toBeGreaterThan(1000);
  });
  it('carries fields it has never heard of, odd values and type changes', () => {
    const s = structuredClone(bigState(3, 20)) as unknown as Record<string, any>;
    s.futureThing = { nested: [1, { deep: 'x' }], n: 0.25 }; s.enemies[0].aura = 'gold'; s.enemies[1].stacks = [1, 2, 3]; s.enemies[2].hp = Infinity; s.enemies[3].type = 'unknownpest'; s.towers[0].beams = [4, 5]; s.pickups[0].value = 1.5; s.heroes[0].charms = ['a', 'b']; delete s.enemies[4].walk;
    const f = buildFrame(s as unknown as GameState, 1, 0, 0, null); const g = trip(null, f).frame;
    expect(diffState(s as unknown as GameState, frameToState(g))).toEqual([]);
    const s2 = structuredClone(s); s2.enemies[0].aura = 'silver'; s2.enemies.splice(5, 3); s2.enemies.reverse(); s2.enemies[2].x += 3; s2.futureThing.n = 0.5; s2.heroes[0].charms.push('c'); s2.tick += 2;
    const f2 = buildFrame(s2 as unknown as GameState, 8, 66, 0, f); expect(diffState(s2 as unknown as GameState, frameToState(trip(g, f2).frame))).toEqual([]);
  });
  it('a record with every optional field left out comes back with its defaults and without extras', () => {
    const s = structuredClone(bigState(2, 3)) as unknown as Record<string, any>; s.zones = [{ id: 1, kind: 'fire', x: 1, z: 1, r: 1, t: 0, dur: 1, owner: 0 }]; for (const k of ['mark', 'held', 'maxShield', 'act', 'actD']) delete s.enemies[0][k]; for (const k of ['craft', 'mode', 'act', 'lent', 'by']) delete s.towers[0][k];
    const f = buildFrame(s as unknown as GameState, 1, 0, 0, null), g = trip(null, f).frame, n = frameToState(g); expect(diffState(s as unknown as GameState, n)).toEqual([]);
    expect(n.zones[0]).toMatchObject({ dir: 0, len: 0, path: -1, v: 0, p: 0 }); expect(n.enemies[0]).toMatchObject({ mark: 0, held: 0, maxShield: 0, act: '', actD: 0 }); expect(n.towers[0]).toMatchObject({ craft: 0, mode: 0, act: 0, lent: 0, by: -1 });
    TABLES.forEach((t, i) => { const lists: Record<string, string[]> = { heroes: ['playerId', 'name', 'charms', 'craft', 'kept', 'woke'], towers: ['beams'] }; for (const [id, r] of g.tabs[i]!.recs) expect(Object.keys(r.x ?? {}).filter((k) => !lists[t.key]?.includes(k)), `${t.key} ${id}`).toEqual([]); });
    // events the same way: what is left out is not sent, and it does not make the event a generic one
    for (const l of EVENTS) { const e = { e: l.key } as unknown as SimEvent, w = new BitWriter(); writeEvents(w, [{ i: 1, tick: 5, ev: e }], 5); const by = w.finish(), got = readEvents(new BitReader(by), 5)[0].ev as unknown as Record<string, unknown>; expect(by.length, l.key).toBeLessThan(8); expect(Object.keys(got).sort(), l.key).toEqual(['e', ...l.fields.map((q) => q.k)].sort()); for (const q of l.fields) expect(got[q.k], `${l.key}.${q.k}`).toEqual(value(q, q.def)); }
  });
  it('the dictionary is no longer than its code', () => { expect(WORD_COUNT).toBeLessThanOrEqual(512); });
  it('falls back to generic when ids are unusable', () => {
    const s = structuredClone(bigState(2, 5)) as unknown as Record<string, any>; s.zones = [{ id: 1, kind: 'fire', x: 1, z: 1, r: 1, t: 0, dur: 1, owner: 0 }, { id: 1, kind: 'web', x: 2, z: 1, r: 1, t: 0, dur: 1, owner: 0 }]; delete s.soldiers;
    const f = buildFrame(s as unknown as GameState, 1, 0, 0, null); expect(diffState(s as unknown as GameState, frameToState(trip(null, f).frame))).toEqual([]);
  });
  it('random and truncated bytes only ever throw', () => {
    const f = buildFrame(bigState(4, 60), 1, 0, 0, null); const w = new BitWriter(); writeFrame(w, null, f, newLives()); const good = w.finish(); const rng = new Rng(9); let threw = 0;
    for (let i = 0; i < 400; i++) {
      const by = good.slice(0, rng.int(0, good.length)); for (let k = 0; k < 6; k++) if (by.length) by[rng.int(0, by.length - 1)] = rng.int(0, 255);
      try { readFrame(new BitReader(by), i % 2 ? f : null, 2, 2, 0, 0, newLives()); } catch (e) { threw++; expect(e).toBeInstanceOf(WireError); }
      try { readEvents(new BitReader(by), 3); } catch (e) { expect(e).toBeInstanceOf(WireError); }
    }
    expect(threw).toBeGreaterThan(300);
  });
  it('events round-trip, known and unknown', () => {
    const ev = [
      { e: 'hit', id: 77, x: 1.25, y: 2, z: -3.5, dmg: 12, crit: true, src: 'arrow' }, { e: 'hit', id: 78, x: 1.25, y: 2, z: -3.5, dmg: 7.5, crit: false, src: 'smoke' }, { e: 'chain', pts: [[1, 2, 3], [4, 5, 6]], tower: 3 },
      { e: 'wave', wave: 3, boss: null }, { e: 'shot', owner: 101, kind: 'bead', x: 4, y: 1, z: 2, dir: 0 }, { e: 'newthing', foo: 'bar' }, { e: 'tell', id: 5, x: 1, z: 2, r: 3, dir: 0.5, len: 4, dur: 1 }, { e: 'coin', x: 1, z: 1, value: 1 },
    ] as unknown as SimEvent[];
    const list = ev.map((e, i) => ({ i: 40 + i * (i > 3 ? 2 : 1), tick: 100 + (i >> 1), ev: e })); const w = new BitWriter(); writeEvents(w, list, 104);
    const got = readEvents(new BitReader(w.finish()), 104); expect(got.map((g) => [g.i, g.tick])).toEqual(list.map((g) => [g.i, g.tick])); expect(got.map((g) => g.ev)).toEqual(ev.map((e) => (e.e === 'hit' ? { ...e, g: 0 } : e)));
  });
});
void ({} as Json);
