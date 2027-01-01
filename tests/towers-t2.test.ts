/** Eleven towers (towers.md 6.2 to 6.7, 6.11, 6.12, 6.15, 6.21, 6.24): each in both branches, awake, and with both ways. What the sheet says is tried out on the road, not read from the table. */
import { describe, expect, it } from 'vitest';
import { LENS_RAMP, TOWERS, towerStats, wakeOf } from '@/content/towers';
import { BitReader, BitWriter } from '@/net/bits';
import { buildFrame, diffState, frameToState, newLives, readFrame, writeFrame } from '@/net/codec';
import { capture, readCheckpoint, revive } from '@/net/revive';
import { mayWake } from '@/sim/plots';
import { lift, putBack } from '@/sim/states';
import { player } from '@/sim/setup';
import { damageBarricade, jamTower } from '@/sim/towers/core';
import { SWARM } from '@/sim/towers/pixie';
import { EF, TOWER_IDS, type Branch, type EnemyId, type SimEvent, type TowerId } from '@/sim/types';
import type { Mob, TowerX, World } from '@/sim/world';
import { finite, flat, Rig, setup } from './sim-util';

const MINE = ['thimble', 'pins', 'globe', 'lens', 'leyden', 'lavender', 'falcon', 'brazier', 'titan', 'pixie', 'mortar'] as const satisfies readonly TowerId[];
type Mine = (typeof MINE)[number];
const lost = (m: Mob): number => m.e.maxHp - m.e.hp;
/** everything can be woken, and this one has the steps `c` */
const hand = (type: TowerId, c: string): string => TOWER_IDS.map((id) => (id === type ? c : '1')).join('');
interface Board { r: Rig; w: World; t: TowerX }
/** One tower and nobody who helps it. Plots: 1 stands beside the road at x = 0, 3 in the middle of it. */
function board(type: TowerId, o: { level?: number; branch?: Branch; craft?: string; plot?: number; seed?: number } = {}): Board {
  const r = new Rig(flat(), { seed: o.seed ?? 7, players: [player({ craft: hand(type, o.craft ?? '1') })] }); r.s.gold = 1e6; const plot = o.plot ?? (type === 'pins' ? 3 : 1), h = r.s.heroes[0]; h.x = h.px = -20; h.z = h.pz = 20;
  r.cmd({ t: 'build', plot, tower: type }); for (let l = 2; l <= (o.level ?? 5); l++) r.cmd({ t: 'upgrade', plot, branch: l === 4 ? o.branch || 'a' : undefined }); h.x = h.px = -28; h.z = h.pz = 24; const t = r.sim.towerAt(plot)!; expect(t.t.level, type).toBe(o.level ?? 5); return { r, w: r.sim.w, t };
}
/** Its everyday work does no harm any more: what is left is the great act. */
const numb = (t: TowerX): void => { t.st = { ...t.st, dmg: 0, dps: 0, stun: 0 }; };
const only = <K extends SimEvent['e']>(ev: readonly SimEvent[], e: K): Extract<SimEvent, { e: K }>[] => ev.filter((q): q is Extract<SimEvent, { e: K }> => q.e === e);
const wakes = (ev: readonly SimEvent[]): Extract<SimEvent, { e: 'wake' }>[] => only(ev, 'wake');
/** Runs until it winds up, and then until the blow has fallen. Returns what was told. */
function act({ r, t }: Board, after = 0.05, each?: () => void): { told: Extract<SimEvent, { e: 'wake' }>; ev: SimEvent[] } {
  for (let i = 0; i < 900; i++) { const ev = r.sim.step(r.input, []), g = wakes(ev).find((e) => e.id === t.t.id); each?.(); if (g) return { told: g, ev: r.run(g.t + after, each) }; } throw new Error(`${t.t.type} does not wake`);
}
/** Runs until the tower has done something, at most so long. */
function shot({ r, t }: Board, max = 8): number { const was = t.t.shotT, t0 = r.s.time; for (let i = 0; i < max * 30; i++) { r.sim.step(r.input, []); if (t.t.shotT !== was) return r.s.time - t0; } throw new Error(`${t.t.type} does nothing`); }
/** No cooldown left from being built. */
const ready = (b: Board): void => { b.t.cd = 0; };
const WAYS: readonly string[] = ['1', '2', 'c', '5'];

describe('each of the eleven', () => {
  const AIR: readonly EnemyId[] = ['moth', 'wyvern', 'balloon', 'moth'], FOOT: readonly EnemyId[] = ['beetle', 'pillbug', 'mold', 'larva'];
  /** what it does to those who stand there, in four seconds and a bit (awake: with its first act) */
  const harm = (type: Mine, level: number, branch: Branch, kinds: readonly EnemyId[][]): number[] => { const b = board(type, { level, branch, craft: level === 5 ? '5' : '1' }), at = type === 'pins' ? 29.4 : 29, l = kinds.map((g) => g.map((k, i) => b.r.dummy(k, at + i * 0.4))); b.r.run(7); finite(b.r.s); return l.map((g) => g.reduce((n, m) => n + lost(m) + m.e.maxShield - m.e.shield, 0)); };
  it.each(MINE)('%s works from the first level to the fifth in both ways, and touches only what its sign says', (type) => {
    const T = TOWERS[type]; for (const [level, branch] of [[1, ''], [3, ''], [4, 'a'], [4, 'b'], [5, 'a'], [5, 'b']] as const) {
      const why = `${type} ${level}${branch}`; if (T.air) expect(harm(type, level, branch, [[...AIR]])[0], why).toBeGreaterThan(20); if (T.ground && type !== 'pins') expect(harm(type, level, branch, [[...FOOT]])[0], why).toBeGreaterThan(20);
      const [air, foot] = harm(type, level, branch, [[...AIR], [...FOOT]]); if (!T.air) expect(air, why).toBe(0); if (!T.ground) expect(foot, why).toBe(0);
    }
  });
  it.each(MINE)('%s does no harm to anything between its blows and the sale: sold, it is over', (type) => { const b = board(type, { craft: '5' }), m = b.r.dummy('mold', 29.4), a = b.r.dummy('moth', 30); b.r.run(5); b.r.cmd({ t: 'sell', plot: b.t.t.plot }); b.r.run(9); const was = [m, a].map(lost); b.r.run(3); expect([m, a].map(lost)).toEqual(was); });
  it.each(MINE)('%s waits with its act until it is worth it, and then does not wait a moment longer', (type) => {
    const b = board(type), at = type === 'pins' ? 27 : 30; expect(wakes(b.r.run(wakeOf(type, 'a').every + 2))).toHaveLength(0); expect(b.t.t.act).toBe(1); for (let i = 0; i < 3; i++) b.r.dummy('mold', at + i * 0.4); const ev = b.r.run(0.2); expect(wakes(ev)).toHaveLength(1); expect(wakes(ev)[0].t).toBeLessThanOrEqual(1.2); expect(wakes(b.r.run(wakeOf(type, 'a').every - 0.6))).toHaveLength(0); expect(wakes(b.r.run(1))).toHaveLength(1);
  });
  it('a jam stops what it does, and it comes back from it', () => { for (const type of MINE) { if (type === 'pins') continue; const b = board(type, { level: 4, branch: 'b' }); b.r.dummy(type === 'falcon' ? 'moth' : 'mold', 30); b.r.run(3); jamTower(b.w, b.t, 9, 'web'); b.r.run(7); const m = b.r.dummy(type === 'falcon' ? 'moth' : 'mold', 31); b.r.run(1); expect(lost(m), type).toBe(0); b.r.run(10); expect(lost(m), type).toBeGreaterThan(0); } });
  it('a door stops what comes from the front, and is no help against thorns, cold, smoke and a titan', () => {
    const through = (type: Mine, level: number, branch: Branch): number => { const [up, down] = [false, true].map((open) => { const b = board(type, { level, branch }), m = b.r.dummy('knight', type === 'pins' ? 29 : 27); b.r.run(5, () => { if (open) m.guardT = b.r.s.time + 1; }); return lost(m); }); return up / down; };
    for (const [type, level, branch] of [['lens', 3, ''], ['leyden', 3, ''], ['leyden', 4, 'b'], ['brazier', 3, '']] as const) { const k = through(type, level, branch); expect(k, `${type} ${level}${branch}`).toBeGreaterThan(0.15); expect(k, `${type} ${level}${branch}`).toBeLessThan(0.5); }
    const lights = through('pixie', 3, ''); expect(lights).toBeGreaterThan(0.5); expect(lights).toBeLessThan(1);   // some of them find their way round it
    for (const [type, level, branch] of [['pins', 3, ''], ['globe', 4, 'b'], ['lavender', 3, ''], ['titan', 3, '']] as const) expect(through(type, level, branch), `${type} ${level}${branch}`).toBeCloseTo(1, 1);
  });
  it('the great moment asks no door, and neither do the lights it sends out', () => {
    const hurt = (type: Mine, open: boolean): number => { const b = board(type), at = type === 'pins' ? 27 : 24, l = [0, 1.2, 2.4].map((d) => b.r.dummy('knight', at + d)); numb(b.t); act(b, 5.5, () => { if (open) for (const m of l) m.guardT = b.r.s.time + 1; }); return l.reduce((n, m) => n + lost(m), 0); };
    for (const type of MINE) { const up = hurt(type, false), down = hurt(type, true); expect(down, type).toBeGreaterThan(0); expect(up / down, type).toBeCloseTo(1, 2); }
  });
  it('at the end of a lifeline it goes through any armour, with everything it does', () => {
    const harm = (type: Mine, branch: Branch, armour: number, line: boolean): number => { const b = board(type, { level: 4, branch }), l = [0, 0.4, 0.8, 1.2].map((d) => b.r.dummy(type === 'falcon' || (type === 'mortar' && d < 1) ? 'moth' : 'silverfish', (type === 'pins' ? 29 : 30) + d)); for (const m of l) m.armour = armour; if (line) b.t.line = { t: 1e9, far: 0 }; if (type === 'pins' && branch === 'b') damageBarricade(b.w, b.t, 1, l[0]); b.r.run(8); return l.reduce((n, m) => n + lost(m), 0); };
    for (const type of MINE) for (const branch of ['a', 'b'] as const) { const bare = harm(type, branch, 0, false), held = harm(type, branch, 20, true); expect(bare, type).toBeGreaterThan(0); expect(held / bare, `${type} ${branch}`).toBeGreaterThan(type === 'brazier' ? 0.88 : 0.97); }   // what burns on a monster by itself belongs to nobody's hand
  });
  it('the wire carries everything they leave lying about, to the last number', () => {
    for (const type of MINE) for (const branch of ['a', 'b'] as const) {
      const b = board(type, { craft: '5', branch }), at = type === 'pins' ? 26 : 28; for (let i = 0; i < 4; i++) b.r.dummy(type === 'falcon' ? 'moth' : 'silverfish', at + i * 0.7); let n = 0;
      act(b, 4.5, () => { if (b.r.s.tick % 7) return; n += b.r.s.zones.length; const f = buildFrame(b.r.s, 1, b.r.s.tick * 33, 0, null), w = new BitWriter(8192); writeFrame(w, null, f, newLives()); expect(diffState(b.r.s, frameToState(readFrame(new BitReader(w.finish()), null, 1, f.tick, f.ms, f.ev, newLives()))), `${type} ${branch}`).toEqual([]); for (const z of b.r.s.zones) expect(Number.isInteger(z.p), `${type} ${z.kind}.p`).toBe(true); }); if (type === 'leyden' || type === 'brazier') expect(n).toBeGreaterThan(10);
    }
  });
  it('the same seed gives the same evening, with all of them awake on one road', () => {
    const play = (): string => { const r = house(3); for (let i = 0; i < 900; i++) { if (i % 20 === 0) for (const k of ['beetle', 'moth', 'pillbug', 'bats'] as const) r.spawn(k, 6 + (i % 7), { hp: 6 }); r.sim.step(r.input, []); } finite(r.s); return JSON.stringify([r.s.enemies, r.s.towers, r.s.projectiles, r.s.zones, r.s.gold]); }; const a = play(); expect(a.length).toBeGreaterThan(2000); expect(play()).toBe(a);
  });
  it('a full house and a hundred and fifty monsters cost little', () => {
    const r = house(5), K = ['mold', 'moth', 'beetle', 'bats', 'pillbug'] as const; for (let i = 0; i < 150; i++) { const m = r.dummy(K[i % 5], 18 + (i % 50) * 0.5); m.e.lane = ((i % 7) - 3) * 0.3; } r.run(2); let best = 1e9; for (let i = 0; i < 10; i++) { const c0 = process.cpuUsage(); r.run(1); const c = process.cpuUsage(c0); best = Math.min(best, (c.user + c.system) / 30000); } expect(best, 'ms of processor a step, in the calmest second').toBeLessThan(6);
  });
});
/** All eleven awake and with both ways, on roads they share. */
function house(seed: number): Rig {
  const plots = [...flat().plots, { x: -8, z: -4, kind: 'std' as const }, { x: 8, z: -4, kind: 'std' as const }, { x: -14, z: -4, kind: 'std' as const }, { x: 14, z: -4, kind: 'std' as const }], r = new Rig(flat({ plots }), { seed, players: [player({ craft: '5'.repeat(24) })] }); r.s.gold = 1e6; r.s.heroes[0].buy |= 4; r.s.heroes[0].x = -20; r.s.heroes[0].z = 20;
  const at: Record<Mine, number> = { pins: 3, thimble: 0, globe: 1, lens: 2, leyden: 4, lavender: 5, falcon: 6, brazier: 7, titan: 8, pixie: 9, mortar: 10 }; MINE.forEach((type, i) => { r.cmd({ t: 'build', plot: at[type], tower: type }); for (let l = 2; l <= 4; l++) r.cmd({ t: 'upgrade', plot: at[type], branch: i % 2 ? 'b' : 'a' }); const t = r.sim.towerAt(at[type])!; t.t.level = 5; t.actCd = 1 + i * 0.3; r.sim.w.towers.includes(t); });
  for (const t of r.sim.w.towers) t.st = towerStats(t.t.type, 5, t.t.branch, 5); r.s.heroes[0].x = -28; r.s.heroes[0].z = 24; return r;
}

describe('Stone-thrower', () => {
  it('the mountain falls where they stand thickest, a little less at the rim, and with the signature the ground stays broken', () => {
    for (const craft of ['1', '4']) {
      const b = board('thimble', { craft }); numb(b.t); const mid = [0, 1, 2].map((i) => b.r.dummy('larva', 29.95 + i * 0.05)), rim = b.r.dummy('larva', 35), lone = b.r.dummy('larva', 21), fly = b.r.dummy('moth', 30), { told } = act(b); expect(Math.abs(told.x)).toBeLessThan(0.2); expect(told.r).toBe(4.8);
      expect(Math.max(...mid.map(lost)) + 62).toBeGreaterThan(1190); expect(lost(rim)).toBeLessThan(900); expect(lost(rim)).toBeGreaterThan(640); expect(lost(lone)).toBe(0); expect(lost(fly)).toBe(0); expect(mid[1].stunT).toBeGreaterThan(b.r.s.time + 1);
      for (const m of b.w.mobs) m.dead = true; const hold = (): void => { b.t.cd = 1e9; }; b.r.run(2.5, hold); const m = b.r.spawn('beetle', 27, { hp: 1e4 }), s0 = m.e.s; b.r.run(1, hold); const walked = (m.e.s - s0) / m.base; expect(walked).toBeGreaterThan(craft === '4' ? 0.5 : 0.9); expect(walked).toBeLessThan(craft === '4' ? 0.72 : 1.1);
    }
  });
  it('Two Smaller Ones: both crowds at once, each for 58 %; if there is only one, both stones go there', () => {
    const one = (craft: string, groups: number): number[] => { const b = board('thimble', { level: 3, craft }), g = [24, 32].slice(0, groups).map((s) => b.r.dummy('mold', s)); ready(b); shot(b); b.t.cd = 1e9; b.r.run(1.6); return g.map(lost); };
    const D = towerStats('thimble', 3).dmg, plain = one('1', 2), two = one('2', 2), both = one('2', 1); expect(plain.filter((v) => v > 0)).toHaveLength(1); expect(Math.max(...plain)).toBeCloseTo(D, 0); for (const v of two) expect(v).toBeCloseTo(D * 0.58, 0); expect(both[0]).toBeCloseTo(D * 1.16, 0);
  });
  it('Keeps Rolling: on toward the gate, over whoever it meets there, each once', () => {
    const roll = (craft: string): number[] => { const b = board('thimble', { level: 3, craft }); const crowd = [0, 1, 2].map((i) => b.r.dummy('mold', 31 + i * 0.2)), out = b.r.dummy('mold', 27.6), past = b.r.dummy('mold', 35), fly = b.r.dummy('moth', 28.4); ready(b); shot(b); b.t.cd = 1e9; b.r.run(2.4); return [crowd[1], out, past, fly].map(lost); };
    const D = towerStats('thimble', 3).dmg, a = roll('1'), c = roll('c'); expect(a[1]).toBe(0); expect(c[1]).toBeCloseTo(D * 0.4, 0); expect(c[0] - a[0]).toBeGreaterThan(D * 0.3); expect(c[0] - a[0]).toBeLessThan(D * 0.45); expect(c[2]).toBe(0); expect(c[3]).toBe(0);
  });
});

describe('Bramble Wall', () => {
  const tear = (b: Board, by: Mob): void => damageBarricade(b.w, b.t, 1e6, by);
  it('the roots hold whoever stands along the road, hurt them, and the wall grows together again; a boss is only slowed', () => {
    const b = board('pins'); numb(b.t); b.t.t.hp = b.t.t.maxHp * 0.5; const near = b.r.dummy('larva', 24), far = b.r.dummy('larva', 12), behind = b.r.dummy('larva', 33), boss = b.r.dummy('spider', 20), fly = b.r.dummy('moth', 25); near.e.shield = 0; act(b);
    expect(lost(near)).toBeCloseTo(260, 0); expect(lost(behind)).toBeGreaterThan(190); expect(lost(far)).toBe(0); expect(lost(fly)).toBe(0); expect(near.e.held).toBe(1); expect(near.rootT - b.r.s.time).toBeGreaterThan(1.6); expect(boss.rootT).toBeLessThan(b.r.s.time); expect(boss.slowT).toBeGreaterThan(b.r.s.time); expect(b.t.t.hp / b.t.t.maxHp).toBeCloseTo(0.8, 2);
  });
  it('Grows Back: only when nobody has bitten it for three seconds', () => { for (const [craft, want] of [['1', 0.5], ['2', 0.5 + 0.03 * 4]] as const) { const b = board('pins', { level: 4, craft }), m = b.r.dummy('beetle', 3); b.r.run(0.1); damageBarricade(b.w, b.t, b.t.t.maxHp * 0.5, m); b.r.run(2.9); expect(b.t.t.hp / b.t.t.maxHp).toBeCloseTo(0.5, 2); b.r.run(4.1); expect(b.t.t.hp / b.t.t.maxHp, craft).toBeCloseTo(want, 2); } });
  it('Last Word: torn down it takes them along, sold it does not', () => {
    for (const [craft, want] of [['1', 0], ['c', 0.45]] as const) { const b = board('pins', { level: 4, craft }), m = b.r.dummy('silverfish', 29), far = b.r.dummy('silverfish', 25), full = b.t.t.maxHp; b.r.run(0.1); const biter = b.r.dummy('mold', 3); tear(b, biter); expect(lost(m)).toBeCloseTo(full * want, -1); expect(lost(far)).toBe(0); expect(b.w.towers).toHaveLength(0); }
    const q = board('pins', { level: 4, branch: 'b', craft: 'c' }), m = q.r.dummy('silverfish', 29); q.r.run(0.1); q.r.cmd({ t: 'sell', plot: 3 }); q.r.run(0.2); expect(lost(m)).toBe(0);
  });
  it('the signature: back after four seconds with half its health, once in a wave, and no coin is made of it', () => {
    const b = board('pins', { craft: '4' }), m = b.r.dummy('mold', 3), paid = b.t.t.invested, clock = b.t.actCd; let coins = 0; const count = (ev: readonly SimEvent[]): void => { for (const e of only(ev, 'coin')) coins += e.value; }; tear(b, m); count(b.w.ev); count(b.r.run(3.8)); expect(b.r.sim.towerAt(3)).toBeUndefined(); b.r.run(0.3);
    const t = b.r.sim.towerAt(3)!; expect(t.t).toMatchObject({ type: 'pins', level: 5, branch: 'a', by: 0, craft: 4 }); expect(t.t.hp / t.t.maxHp).toBeCloseTo(0.5, 1); expect(Math.abs(t.actCd - clock)).toBeLessThan(0.3); expect(t.blocks.length).toBe(1);
    damageBarricade(b.w, t, 1e6, m); count(b.w.ev); b.r.run(6); expect(b.r.sim.towerAt(3)).toBeUndefined(); expect(coins).toBeLessThanOrEqual(paid);
    const u = board('pins', { craft: '4' }), n = u.r.dummy('mold', 3); tear(u, n); u.r.run(5); u.r.s.wave++; damageBarricade(u.w, u.r.sim.towerAt(3)!, 1e6, n); u.r.run(5); expect(u.r.sim.towerAt(3)?.t.level).toBe(5);
    const v = board('pins', { craft: '4' }); tear(v, v.r.dummy('mold', 3)); v.r.run(1); v.r.cmd({ t: 'build', plot: 3, tower: 'brazier' }); v.r.run(5); expect(v.r.sim.towerAt(3)?.t.type).toBe('brazier');   // somebody has thought of something better in the meantime
  });
  it('the signature gives nobody a second tower that is awake: if the place has been taken meanwhile, it comes back at its branch', () => {
    const two = (buy: number): Board & { o: TowerX } => { const b = board('pins', { craft: '4' }), h = b.r.s.heroes[0]; h.buy |= buy; h.x = -20; b.r.cmd({ t: 'build', plot: 1, tower: 'thimble' }); for (let l = 2; l <= 4; l++) b.r.cmd({ t: 'upgrade', plot: 1, branch: l === 4 ? 'a' : undefined }); return { ...b, o: b.r.sim.towerAt(1)! }; }, awake = (b: Board): string[] => b.r.s.towers.filter((t) => t.level === 5 && t.by === 0).map((t) => t.type).sort();
    for (const [buy, level, all] of [[0, 4, ['thimble']], [4, 5, ['pins', 'thimble']]] as const) { const b = two(buy), m = b.r.dummy('mold', 3); tear(b, m); b.r.run(1); b.r.cmd({ t: 'upgrade', plot: 1 }); expect(b.o.t.level).toBe(5); b.r.run(4); const t = b.r.sim.towerAt(3)!; expect(t.t).toMatchObject({ type: 'pins', level, branch: 'a', by: 0 }); expect(t.t.hp / t.t.maxHp).toBeCloseTo(0.5, 1); if (level === 4) { expect(t.t.act).toBe(0); expect(t.st.hp).toBe(towerStats('pins', 4, 'a', 4).hp); } expect(awake(b)).toEqual(all); b.r.run(0.5); finite(b.r.s); }
    const c = two(0), q = c.r.s.plots[1]; tear(c, c.r.dummy('mold', 3)); c.r.run(1); q.by = 0; q.poured = 10; c.r.run(4); expect(c.r.sim.towerAt(3)!.t.level, 'under way counts as well').toBe(4);
    const d = two(0); tear(d, d.r.dummy('mold', 3)); d.r.run(1); d.r.cmd({ t: 'upgrade', plot: 1 }); d.r.cmd({ t: 'sell', plot: 1 }); d.r.run(4); expect(d.r.sim.towerAt(3)!.t.level, 'and what is gone does not').toBe(5);
  });
  it('the signature: whoever left the game owns no wall, and finds it again when they are back', () => {
    // before it falls, or while it is down; somebody else in the seat, or the same one again
    for (const first of [true, false]) for (const same of [true, false]) { const b = board('pins', { craft: '4' }), h = b.r.s.heroes[0], why = `${first} ${same}`, out = (): void => b.r.sim.removePlayer(0); b.r.sim.addPlayer(player({ playerId: 'p9' })); if (first) out(); tear(b, b.r.dummy('mold', 3)); b.r.run(1); if (!first) out(); b.r.run(4); const t = (): TowerX => b.r.sim.towerAt(3)!; expect(t().t, why).toMatchObject({ level: 5, by: -1 }); if (!same) h.playerId = 'new'; b.r.sim.restorePlayer(0); expect(t().t.by, why).toBe(same ? 0 : -1); expect(b.r.s.towers).toContain(t().t); const other = { ...t().t, id: 999, type: 'watch', level: 4 } as TowerX['t']; expect(mayWake(b.r.s, 0, other), why).toBe(same ? 'taken' : 'ok'); }
    const c = board('pins', { craft: '4' }), h = c.r.s.heroes[0]; c.r.sim.addPlayer(player({ playerId: 'p9' })); tear(c, c.r.dummy('mold', 3)); c.r.sim.removePlayer(0); h.playerId = 'new'; c.r.sim.restorePlayer(0); c.r.run(5); expect(c.r.sim.towerAt(3)!.t, 'somebody new has sat down by the time it is up').toMatchObject({ level: 5, by: -1 });
    const d = board('pins', { craft: '4' }); d.r.sim.addPlayer(player({ playerId: 'p9' })); tear(d, d.r.dummy('mold', 3)); d.r.sim.removePlayer(0); d.r.run(1); d.r.sim.restorePlayer(0); d.r.run(4); expect(d.r.sim.towerAt(3)!.t, 'a line that was down for a moment').toMatchObject({ level: 5, by: 0 });
  });
});

describe('Frost Spire', () => {
  it('midwinter needs three, or one large one; it freezes them and the cold stays on them wherever they go', () => {
    const b = board('globe'); numb(b.t); b.r.dummy('pillbug', 30); b.r.dummy('pillbug', 31); expect(wakes(b.r.run(8))).toHaveLength(0); const m = b.r.dummy('pillbug', 38); act(b); expect(lost(m)).toBeCloseTo(520, 0); expect(m.freezeT - b.r.s.time).toBeGreaterThan(2.3); m.base = 1; b.r.run(2.6); m.e.s = m.path.gate + 6; b.r.run(0.2); const s0 = m.e.s; b.r.run(3); expect(m.e.s - s0).toBeGreaterThan(1.3); expect(m.e.s - s0).toBeLessThan(1.7);
    const c = board('globe'), stag = c.r.dummy('stag', 30); numb(c.t); act(c); expect(lost(stag)).toBeCloseTo(520, 0);
  });
  it('the signature: who falls in the ice bursts and hits the others; bosses never', () => {
    for (const [craft, want] of [['1', 0], ['4', 240 - 7]] as const) { const b = board('globe', { craft }); numb(b.t); const weak = b.r.dummy('pillbug', 30, 2000), by = b.r.dummy('pillbug', 31.5), off = b.r.dummy('pillbug', 35); act(b); b.r.run(0.5); const h = [lost(by), lost(off)]; b.w.damage(weak, 1e5, 'mech', -1, 99); b.r.run(0.3); expect(lost(by) - h[0], craft).toBeCloseTo(want, -1); expect(lost(off) - h[1]).toBe(0); }
    const b = board('globe', { craft: '4' }); numb(b.t); const boss = b.r.dummy('mouse', 30, 3000), by = b.r.dummy('pillbug', 32); act(b); const h = lost(by); b.w.damage(boss, 1e5, 'mech', -1, 99); b.r.run(0.3); expect(lost(by)).toBe(h);
  });
  it('Black Ice: whatever pushes a cold one pushes it half as far again, and nobody else', () => {
    const push = (craft: string, s: number, how: (w: World, m: Mob) => void): number => { const b = board('globe', { level: 3, craft }), m = b.r.dummy('pillbug', s); b.r.run(0.3); const s0 = m.e.s; how(b.w, m); b.r.run(1.5); return s0 - m.e.s; };
    const knock = (w: World, m: Mob): void => w.knock(m, 2); expect(push('1', 30, knock)).toBeCloseTo(2, 1); expect(push('2', 30, knock)).toBeCloseTo(3, 1); expect(push('5', 30, knock)).toBeCloseTo(3, 1); expect(push('2', 12, knock)).toBeCloseTo(2, 1);
    const twice = (w: World, m: Mob): void => { w.knock(m, 1); w.after(0.2, () => w.knock(m, 1)); }; expect(push('2', 30, twice)).toBeCloseTo(3, 1);
    const b = board('globe', { level: 3, craft: '2' }); b.r.s.gold = 1e6; b.r.s.heroes[0].x = -20; b.r.cmd({ t: 'build', plot: 6, tower: 'globe' }); const m = b.r.dummy('pillbug', 28); b.r.run(0.3); const s0 = m.e.s; b.w.knock(m, 2); b.r.run(1.5); expect(s0 - m.e.s, 'two spires are no better than one').toBeCloseTo(3, 1);
  });
  it('Black Ice: whoever is put back goes half as far again every time, one cast after another, and is as tired after four units of it as without the ice', () => {
    const great = (): World['deal'] => ({ el: 0, great: { left: 12 }, jump: null }), far = (craft: string, casts: readonly (readonly [at: number, by: number, deal?: World['deal']])[], sec = 1.5): number[] => {
      const b = board('globe', { level: 3, craft }), m = b.r.dummy('pillbug', 31), out: number[] = []; b.r.run(0.3); let was = m.e.s, k = 0; for (let i = 0; k < casts.length || i < (casts[casts.length - 1][0] + sec) * 30; i++) { if (k > 0 && k < casts.length && casts[k][0] - casts[k - 1][0] > 1 && Math.round((casts[k][0] - 0.3) * 30) === i) { out.push(was - m.e.s); was = m.e.s = 31; } while (k < casts.length && i >= casts[k][0] * 30 - 1e-6) { const [, d, deal] = casts[k++]; if (deal) b.w.with(deal, () => putBack(b.w, m, d)); else putBack(b.w, m, d); } b.r.run(1 / 30); } out.push(was - m.e.s); return out;
    }, near = (got: number[], want: number[]): void => { expect(got).toHaveLength(want.length); got.forEach((v, i) => expect(v, `${got.map((q) => q.toFixed(2))}`).toBeCloseTo(want[i], 1)); };
    near(far('1', [[0, 2], [3.7, 2]]), [2, 2]); near(far('2', [[0, 2], [3.7, 2], [7.4, 2]]), [3, 3, 3]); near(far('2', [[0, 1], [3, 1.2], [6, 1.4], [9, 1.2]]), [1.5, 1.8, 2.1, 1.8]);
    near(far('2', [[0, 1], [0.3, 2, great()]]), [4.5]); near(far('2', [[0, 1, great()], [0.1, 1], [0.2, 1, great()]]), [4.5]);   // one right after the other, and each of them its own cast
    const one = great(), bits = Array.from({ length: 10 }, (_, i) => [i / 30, 0.25, one] as const); near(far('2', bits), [3.75]);   // one cast in many small pieces is one
    const long = Array.from({ length: 12 }, (_, i) => [i / 30, 0.5, one] as const); for (const craft of ['1', '2']) { const k = craft === '2' ? 1.5 : 1, [a, c] = far(craft, [...long, [3, 2, great()]]); expect(a, craft).toBeCloseTo(6 * k, 1); expect(c, `${craft}: tired after more than four units`).toBeCloseTo(2 * 0.35 * k, 1); }
  });
  it('Lingering Cold: for a second and a half after they have got away', () => {
    const cold = (craft: string, after: number): number => { const b = board('globe', { level: 4, branch: 'b', craft }), m = b.r.dummy('pillbug', 30); b.r.run(0.3); m.e.s = 12; b.r.run(after); m.base = 2; const s0 = m.e.s; b.r.run(0.2); return (m.e.s - s0) / 0.4; };
    expect(cold('1', 0.5)).toBeGreaterThan(0.95); expect(cold('c', 0.5)).toBeLessThan(0.55); expect(cold('c', 1.2)).toBeLessThan(0.55); expect(cold('c', 1.7)).toBeGreaterThan(0.95);
  });
});

describe('Sun Obelisk', () => {
  const dps = (o: { craft?: string; branch?: Branch; level?: number }, day: number): number => { const b = board('lens', { level: 3, ...o }), m = b.r.dummy('mold', 30); b.r.run(4, () => { b.r.s.day = day; }); const h = lost(m); b.r.run(2, () => { b.r.s.day = day; }); return (lost(m) - h) / 2; };
  const NOON = 0.3, NIGHT = 0.8;
  it('Night Owl: never under 80 % at night, a little less by day, and with the masterwork nothing less', () => { const top = towerStats('lens', 3).dps * LENS_RAMP.max; expect(dps({}, NIGHT) / top).toBeCloseTo(0.42, 1); expect(dps({ craft: 'c' }, NIGHT) / top).toBeCloseTo(0.8, 1); expect(dps({}, NOON) / top).toBeCloseTo(1.15, 1); expect(dps({ craft: 'c' }, NOON) / top).toBeCloseTo(1.05, 1); expect(dps({ craft: '5' }, NOON)).toBeCloseTo(dps({}, NOON), 0); });
  it('Afterglow: somebody has fallen, and the next one is half hot from the start', () => {
    for (const branch of ['', 'b'] as const) { const first = (craft: string, falls: boolean): number => { const b = board('lens', { level: branch ? 4 : 3, branch, craft }), day = (): void => { b.r.s.day = NOON; }; const m = b.r.dummy('mold', 30); b.r.run(0.5, day); if (falls) b.w.damage(m, 1e7, 'mech', -1, 99); else m.e.s = 3.2; b.r.run(1.6, day); const n = b.r.dummy('mold', 30); b.r.run(0.3, day); return lost(n); }; expect(first('2', true), branch).toBeGreaterThan(first('1', true) * 1.25); expect(first('2', false), branch).toBeCloseTo(first('1', false), 0); }
  });
  it('Afterglow on the Sun Mirror: it keeps its heat anyway, and so whoever falls in it makes it hotter still for a moment', () => {
    const two = (craft: string, falls: boolean): [number, number] => { const b = board('lens', { level: 4, branch: 'b', craft }), day = (): void => { b.r.s.day = NOON; }, big = b.r.dummy('mold', 31, 1e7), m = b.r.dummy('silverfish', 31.3); b.r.run(4, day); expect(b.t.t.ramp).toBe(1); if (falls) b.w.damage(m, 1e9, 'mech', -1, 99); const h = lost(big); b.r.run(2, day); const h2 = lost(big); b.r.run(2, day); expect(b.t.t.ramp).toBeLessThanOrEqual(1); return [h2 - h, lost(big) - h2]; };
    const [a, a2] = two('1', true), [g, g2] = two('2', true), [n] = two('2', false), [n1] = two('1', false); expect(g / a).toBeGreaterThan(1.08); expect(g / a).toBeLessThan(1.3); expect(n).toBeCloseTo(n1, 0); expect(g2).toBeCloseTo(a2, 0);
  });
  it('High Noon: the eight strongest, a hundred and seventy a second for five seconds, by day and by night alike; and shows whom', () => {
    for (const day of [NOON, NIGHT]) { const b = board('lens'), l = Array.from({ length: 10 }, (_, i) => b.r.dummy('pillbug', 25 + i, 1e6 + i * 1e5)), keep = (): void => { b.r.s.day = day; }; numb(b.t); act(b, 1, keep); expect(b.t.t.beams.length).toBeGreaterThanOrEqual(8); b.r.run(5, keep); expect(l.map((m) => Math.round(lost(m))), String(day)).toEqual([0, 0, 850, 850, 850, 850, 850, 850, 850, 850]); expect(b.t.t.beams.length).toBeLessThan(8); }
  });
  it('the signature: who falls at noon goes up in light; before and after it nobody does', () => {
    for (const [craft, want] of [['1', 0], ['4', 90]] as const) { const b = board('lens', { craft }); numb(b.t); const a = b.r.dummy('silverfish', 30, 1e5), by = b.r.dummy('silverfish', 31.5, 100), strong = Array.from({ length: 8 }, (_, i) => b.r.dummy('mold', 24 + i * 0.1)); by.e.hp = by.e.maxHp = 5000; act(b); void strong; b.r.run(0.3); const h = lost(by); b.w.damage(a, 1e7, 'mech', -1, 99); b.r.run(0.1); expect(lost(by) - h, craft).toBeCloseTo(want, 0); b.r.run(6); const c = b.r.dummy('silverfish', 31.5, 50); b.r.run(0.1); const g = lost(by); b.w.damage(c, 1e7, 'mech', -1, 99); b.r.run(0.1); expect(lost(by) - g).toBe(0); }
  });
});

describe('Thunder Spire', () => {
  it('the ring saves up while nobody is near, shows it, and gives it away all at once', () => {
    const blow = (rest: number, craft = '1'): [number, number] => { const b = board('leyden', { level: 4, branch: 'b', craft }); b.r.run(rest + 0.3); const shown = b.t.t.act, m = b.r.dummy('knight', 30); b.r.run(0.1); return [lost(m), shown]; }, D = towerStats('leyden', 4, 'b').dmg;
    const [a, s0] = blow(0), [half, s1] = blow(2.5), [full, s2] = blow(8), [quick] = blow(2.6, 'c'); expect(a).toBeLessThan(D * 1.1); expect(half / D).toBeCloseTo(1.78, 1); expect(full / D).toBeCloseTo(2.5, 1); expect([s0, s1, s2].map((v) => Math.round(v * 10) / 10)).toEqual([0, 0.5, 1]); expect(quick / D).toBeCloseTo(2.5, 1);
    const b = board('leyden', { level: 4, branch: 'b' }), m = b.r.dummy('knight', 30); b.r.run(0.5); const h = lost(m); b.r.run(towerStats('leyden', 4, 'b').period); expect(lost(m) - h).toBeCloseTo(D, 0);   // the next one is an ordinary one
  });
  it('Forked: two at once although they stand too far apart to jump, and one jump fewer; the masterwork keeps them all', () => {
    const hit = (craft: string, at: readonly number[]): number => { const b = board('leyden', { level: 2, craft }), l = at.map((s) => b.r.dummy('knight', s)); ready(b); shot(b); return l.filter((m) => lost(m) > 0).length; };
    expect(hit('1', [24, 33])).toBe(1); expect(hit('2', [24, 33])).toBe(2); const row = Array.from({ length: 9 }, (_, i) => 26 + i); expect(hit('1', row)).toBe(5); expect(hit('2', row)).toBe(4); expect(hit('5', row)).toBe(5);
    const near = (craft: string): number => { const b = board('leyden', { level: 4, branch: 'b', craft }), edge = b.r.dummy('knight', 36), out = b.r.dummy('knight', 39.5); b.r.run(0.5); expect(lost(edge)).toBeGreaterThan(0); return lost(out); }; expect(near('1')).toBe(0); expect(near('2')).toBeGreaterThan(50);
  });
  it('every jump comes from the one before: a door that faces the spire does not stop it from behind', () => {
    const behind = (open: boolean): [number, number] => { const b = board('leyden', { level: 4, branch: 'a' }); b.t.t.mode = 1; const back = b.r.dummy('mold', 24, 2e6), m = b.r.dummy('knight', 27); b.r.run(0.2, () => { b.t.cd = 1; if (open) m.guardT = b.r.s.time + 1; }); expect((m.e.flags & EF.GUARD) > 0).toBe(!open); const h = lost(m), g = lost(back); ready(b); shot(b); expect(lost(back) - g).toBeGreaterThan(0); return [lost(m) - h, lost(back) - g]; };
    const [up] = behind(false), [down] = behind(true); expect(down).toBeGreaterThan(80); expect(up).toBeCloseTo(down, 1);
    const front = (open: boolean): number => { const b = board('leyden', { level: 4, branch: 'a' }), m = b.r.dummy('knight', 27); b.r.run(0.2, () => { b.t.cd = 1; if (open) m.guardT = b.r.s.time + 1; }); ready(b); shot(b); return lost(m); }; expect(front(false) / front(true)).toBeCloseTo(0.25, 1);   // the first one does come from the spire
  });
  it('Saved Up: double after three seconds of rest, once', () => { const b = board('leyden', { level: 3, craft: 'c' }), D = towerStats('leyden', 3).dmg; b.r.run(1); const m = b.r.dummy('knight', 30); ready(b); shot(b); expect(lost(m)).toBeCloseTo(D * 2, 0); shot(b); expect(lost(m)).toBeCloseTo(D * 3, 0); m.e.s = 3.5; b.r.run(3.1); m.e.s = 30; shot(b); expect(lost(m)).toBeCloseTo(D * 5, 0); });
  it('the storm: eight bolts in two seconds, every other at the strongest; and a ball that rolls up the road', () => {
    for (const craft of ['1', '4']) { const b = board('leyden', { craft }); numb(b.t); const big = b.r.dummy('mouse', 24), small = [30, 34, 38].map((s) => b.r.dummy('knight', s, 5e5)), up = b.r.dummy('knight', 15), { ev } = act(b, 2.05); expect(only(ev, 'chain').filter((e) => e.pts[1][1] < 0.2)).toHaveLength(8); expect(lost(big)).toBeGreaterThanOrEqual(4 * 260 - 1); for (const m of small) expect(lost(m)).toBeGreaterThan(200); expect(lost(up)).toBe(0); const Z = b.w.zones.find((z) => z.z.kind === 'ball'); expect(!!Z).toBe(craft === '4'); if (Z) { const x0 = Z.z.x; b.r.run(2); expect(x0 - Z.z.x).toBeCloseTo(8, 0); b.r.run(2.5); expect(b.w.zones.some((z) => z.z.kind === 'ball')).toBe(false); expect(lost(big) + lost(up)).toBeGreaterThan(4 * 260 + 50); } }
  });
});

describe('Witch’s Cauldron', () => {
  it('boils over along the road: poison and slow feet, each way from where it stands, later further out', () => {
    const b = board('lavender'); numb(b.t); const near = b.r.dummy('silverfish', 30.2), end = b.r.dummy('silverfish', 19.4), off = b.r.dummy('silverfish', 14); act(b, 0.2); expect(near.poisonT).toBeGreaterThan(b.r.s.time); expect(end.poisonT).toBeLessThan(0); b.r.run(1); expect(end.poisonT).toBeGreaterThan(b.r.s.time); const h = lost(near); b.r.run(2); expect(lost(near) - h).toBeCloseTo(180, -1); expect(near.slow).toBeCloseTo(0.75, 2); expect(lost(off)).toBe(0);
  });
  it('the signature: a small cloud for everyone who falls in it, six at a time at most', () => {
    for (const craft of ['1', '4']) { const b = board('lavender', { craft }); b.t.cd = 1e9; const l = Array.from({ length: 9 }, (_, i) => b.r.dummy('pillbug', 26 + i)); act(b, 1, () => { b.t.cd = 1e9; }); const n = b.w.zones.length; for (const m of l) b.w.damage(m, 1e8, 'mech', -1, 99); b.r.run(0.3, () => { b.t.cd = 1e9; }); const more = b.w.zones.slice(n); expect(more.length).toBe(craft === '4' ? 6 : 0); for (const z of more) { expect(z.z.r).toBeCloseTo(1.2); expect(z.dps).toBeCloseTo(towerStats('lavender', 5, 'a', 4).dps / 2, 1); } }
  });
  it('Strong Brew and Thin Soup: smaller and stronger, larger and longer', () => {
    const cloud = (craft: string): number[] => { const b = board('lavender', { level: 3, craft }); b.r.dummy('pillbug', 30); ready(b); shot(b); const z = b.w.zones.find((q) => q.z.kind === 'smoke')!; return [z.z.r, z.dps, z.z.dur]; }, S = towerStats('lavender', 3), [r, d, t] = cloud('1'); expect([r, d]).toEqual([S.radius, S.dps]);
    const w1 = cloud('2'), w2 = cloud('c'), w5 = cloud('5'); expect(w1[0] / r).toBeCloseTo(0.82, 2); expect(w1[1] / d).toBeCloseTo(1.25, 2); expect(w1[2]).toBe(t); expect(w2[0] / r).toBeCloseTo(1.2, 2); expect(w2[1] / d).toBeCloseTo(0.9, 2); expect(w2[2] - t).toBeCloseTo(1.5, 2); expect(w5[0] / r).toBeCloseTo(1.2, 2); expect(w5[1] / d).toBeCloseTo(1.25, 2); expect(w5[2]).toBe(w2[2]);
    const flask = (craft: string): number => { const b = board('lavender', { level: 4, craft }), m = b.r.dummy('pillbug', 30); ready(b); shot(b); b.t.cd = 1e9; while (m.poisonT < 0) b.r.run(0.04); return m.poisonT - b.r.s.time; }; expect(flask('c') - flask('1')).toBeCloseTo(1.5, 1);
  });
  it('smoke marks whoever stands in it, and what stays in the body does not', () => { const b = board('lavender', { level: 1 }), m = b.r.dummy('silverfish', 30); ready(b); shot(b); b.t.cd = 1e9; b.r.run(0.5); expect(m.e.mark).toBe(4); m.e.s = 8; b.r.run(0.1); m.e.mark = 0; m.markT = -1; b.r.run(0.8); expect(m.poisonT).toBeGreaterThan(b.r.s.time); expect(m.e.mark).toBe(0); });
});

describe('Falcon Loft', () => {
  it('takes only those in the air, one after the other, and a walker somebody has thrown up', () => {
    const b = board('falcon', { level: 2 }), foot = b.r.dummy('beetle', 30), two = [b.r.dummy('moth', 28), b.r.dummy('moth', 31)]; b.r.run(3); expect(lost(foot)).toBe(0); const [p, q] = two.map(lost); expect(Math.min(p, q)).toBeGreaterThan(0); expect(Math.abs(p - q)).toBeLessThan(towerStats('falcon', 2).dmg * 1.1);
    const c = board('falcon', { level: 3 }), m = c.r.dummy('beetle', 30); c.r.run(1); expect(lost(m)).toBe(0); expect(lift(c.w, m, 1.2, 0, 0, {})).toBe(true); c.r.run(1.1); expect(lost(m)).toBeGreaterThan(0); c.r.run(1); const h = lost(m); c.r.run(3); expect(lost(m)).toBe(h);
    const d = board('falcon', { level: 1 }), low = d.r.dummy('moth', 30); d.r.run(0.2); low.mode = 'lamp'; low.e.alt = 0.4; d.r.run(0.2); low.e.flags &= ~EF.LOW; const g = lost(low); d.r.run(3, () => { low.e.flags &= ~EF.LOW; }); expect(lost(low)).toBeGreaterThan(g);   // what can fly is prey, however low it is
  });
  it('the large ones bring them down; the eyes make them softer for everybody', () => {
    const b = board('falcon', { level: 4, branch: 'a' }), m = b.r.dummy('wyvern', 30); b.r.run(1.2); expect(m.downT).toBeGreaterThan(b.r.s.time); expect(m.e.flags & EF.LOW).toBeTruthy(); const c = board('falcon', { level: 4, branch: 'b' }), n = c.r.dummy('balloon', 30), foot = c.r.dummy('beetle', 30); c.r.run(0.5); expect(n.brittle).toBeCloseTo(0.3); expect(foot.brittleT).toBeLessThan(c.r.s.time);
  });
  it('cloth tears: half as much again on a balloon', () => { const one = (type: EnemyId): number => { const b = board('falcon', { level: 1 }), m = b.r.dummy(type, 30); ready(b); shot(b); b.t.cd = 1e9; b.r.run(1); return lost(m); }; expect(one('balloon') / one('moth')).toBeCloseTo(1.5, 1); });
  it('the Queen takes all of them down, and if nothing flies she finds the strongest on foot; her mate comes a second later', () => {
    for (const [craft, more] of [['1', 1], ['4', 1.5]] as const) { const b = board('falcon', { craft }); numb(b.t); const a = b.r.dummy('moth', 20), c = b.r.dummy('balloon', 41), foot = b.r.dummy('mouse', 30); act(b); expect(a.downT).toBeGreaterThan(b.r.s.time + 1.5); b.r.run(1.1); expect(lost(a)).toBeCloseTo(320 * more, 0); expect(lost(c)).toBeCloseTo(320 * more, 0); expect(lost(foot)).toBe(0); }
    const b = board('falcon'), weak = b.r.dummy('beetle', 28, 1e5), big = b.r.dummy('mold', 33); act(b); expect(lost(big)).toBeCloseTo(510, 0); expect(lost(weak)).toBe(0);
  });
  it('Retrievers: eight coins in a wave and not one more, none while something flies, and the purse of the team still holds', () => {
    const coins = (craft: string, o: { fly?: boolean; purse?: number; wave2?: boolean } = {}): number => { const b = board('falcon', { level: 1, craft }); b.w.extraLeft = o.purse ?? 25; if (o.fly) b.r.dummy('moth', 30); let n = 0; const see = (sec: number): void => { for (const e of only(b.r.run(sec), 'coin')) n += e.value; }; see(20); if (o.wave2) { b.r.s.wave++; see(20); } return n; };
    expect(coins('1')).toBe(0); expect(coins('2')).toBe(8); expect(coins('2', { fly: true })).toBe(0); expect(coins('2', { purse: 3 })).toBe(3); expect(coins('2', { wave2: true })).toBe(16);
  });
  it('Riders First: the hornet before the moth that is further along, and harder; the others a little less, until the masterwork', () => {
    const one = (craft: string, types: readonly EnemyId[]): number[] => { const b = board('falcon', { level: 1, craft }), l = types.map((k, i) => b.r.dummy(k, 32 - i * 3)); ready(b); shot(b); b.t.cd = 1e9; b.r.run(1); return l.map(lost); }, D = towerStats('falcon', 1).dmg;
    expect(one('1', ['moth', 'hornet'])[1]).toBe(0); expect(one('c', ['moth', 'hornet'])[0]).toBe(0); expect(one('c', ['moth', 'hornet'])[1]).toBeCloseTo(D * 1.25 - 3, 0); expect(one('1', ['moth'])[0]).toBeCloseTo(D, 1); expect(one('c', ['moth'])[0]).toBeCloseTo(D * 0.92, 1); expect(one('5', ['moth'])[0]).toBeCloseTo(D, 1);
  });
});

describe('Flame Gate', () => {
  it('burns everybody in the cone it turns to, and nobody behind it; fire on them does not pile up', () => {
    const b = board('brazier', { level: 3 }), a = b.r.dummy('silverfish', 31), c = b.r.dummy('silverfish', 30), side = b.r.dummy('silverfish', 25.6); b.r.run(3); expect(lost(a)).toBeGreaterThan(60); expect(lost(c)).toBeGreaterThan(60); expect(lost(side)).toBe(0); expect(a.burnN).toBe(1); expect(a.burn).toBeCloseTo(towerStats('brazier', 3).dps * 0.12, 1); const h = lost(a); b.r.run(2); expect((lost(a) - h) / 2).toBeCloseTo(towerStats('brazier', 3).dps * 1.12, 0);
  });
  it('a fire of somebody else burns as long as it would have, in the cone as anywhere, and a weak one is not lost', () => {
    const twenty = (lit: (w: World, m: Mob) => void, level = 1): number => { const b = board('brazier', { level }), m = b.r.dummy('silverfish', 30); m.armour = 0; b.r.run(1); lit(b.w, m); const h = lost(m); b.r.run(20); return lost(m) - h; }, none = twenty(() => undefined), hot = twenty((w, m) => { for (let i = 0; i < 3; i++) w.burn(m, 30, 1.5, -1); });
    expect(hot - none).toBeGreaterThan(125); expect(hot - none).toBeLessThan(136);
    const b = board('brazier', { level: 3 }), m = b.r.dummy('silverfish', 30), own = towerStats('brazier', 3).dps * 0.12; m.armour = 0; b.r.run(1); b.w.burn(m, 0.001, 0.1, -1); b.r.run(2); m.burnT = -1; b.w.burn(m, 1, 10, -1); b.r.run(0.2); expect(m.burn).toBeCloseTo(own, 5); expect(m.burnN).toBe(1); m.e.s = 5; b.r.run(0.1); const h = lost(m); b.r.run(12); expect(lost(m) - h).toBeGreaterThan(own * 1.5 + 6.5); expect(lost(m) - h).toBeLessThan(own * 1.5 + 9);
  });
  it('what has gone through the wall burns for three seconds, and then only as the cone makes it burn', () => {
    for (const branch of ['a', 'b'] as const) for (const craft of ['1', '4']) { const b = board('brazier', { branch, craft }), m = b.r.dummy('silverfish', 29), own = towerStats('brazier', 5, branch).dps * 0.12, why = `${branch} ${craft}`, heat = (): number => (m.burnT > b.r.s.time ? m.burn * m.burnN : 0); b.t.st = { ...b.t.st, period: 1e9 }; let top = 0; act(b, 2, () => { top = Math.max(top, heat()); }); expect(top, why).toBeCloseTo(20, 5); b.r.run(4); expect(heat(), why).toBeCloseTo(own, 5); }
  });
  it('stands across the road as well: they walk right through it, and nobody bites it', () => { const b = board('brazier', { level: 3, plot: 3 }), m = b.r.spawn('beetle', 24, { hp: 1e4 }); expect(b.t.t.plot).toBe(3); const hp = b.t.t.hp; b.r.run(8); expect(m.e.s).toBeGreaterThan(36); expect(lost(m)).toBeGreaterThan(60); expect(b.t.t.hp).toBe(hp); });
  it('a shade it cannot see burns all the same, once the flame is lit for somebody else', () => { const b = board('brazier', { level: 3 }), m = b.r.dummy('beetle', 30), s = b.r.dummy('shade', 30.6); let hid = 0; b.r.run(3, () => { if (s.e.flags & EF.HIDDEN) hid++; }); expect(lost(m)).toBeGreaterThan(50); expect(hid + lost(s)).toBeGreaterThan(20); });
  it('the strip across the road: once for each of them, and then it goes on burning on them', () => {
    const b = board('brazier', { level: 4, branch: 'b' }); b.t.st = { ...b.t.st, dps: 0 }; const m = b.r.spawn('silverfish', 22, { hp: 1e5 }); let Z: World['zones'][number] | undefined; for (let i = 0; i < 90 && !Z; i++) { b.r.sim.step(b.r.input, []); Z = b.w.zones.find((z) => z.z.kind === 'fire'); } expect(Z!.z).toMatchObject({ len: 3.8, r: 0.6 }); expect(Z!.z.x + 30).toBeGreaterThan(m.e.s); expect(Math.abs(Math.sin(Z!.z.dir))).toBeLessThan(0.01);   // it lies across
    m.base = 1.2; b.r.run(4.6); const first = lost(m); expect(first).toBeGreaterThan(90); expect(first).toBeLessThan(90 + 20 * 4); expect(m.burnT).toBeGreaterThan(-1); const fly = b.r.dummy('moth', 30); b.r.run(6); expect(lost(fly)).toBe(0);
  });
  it('the wall rolls up the road, over everybody once, and with the signature the road burns behind it', () => {
    for (const craft of ['1', '4']) { const b = board('brazier', { craft }); numb(b.t); const l = [32, 27, 20].map((s) => b.r.dummy('silverfish', s)), after = b.r.dummy('silverfish', 35), fly = b.r.dummy('moth', 27); act(b, 0.3); expect(lost(l[0])).toBeGreaterThan(770); expect(lost(l[2])).toBe(0); b.r.run(0.5); expect(lost(l[1])).toBeGreaterThan(770); expect(lost(l[2])).toBe(0); b.r.run(1.4); expect(lost(l[2])).toBeGreaterThan(770); expect(lost(l[0])).toBeLessThan(1000); expect(lost(after)).toBe(0); expect(lost(fly)).toBe(0); const f = b.w.zones.filter((z) => z.z.kind === 'fire'); expect(f.length > 4).toBe(craft === '4'); const late = b.r.dummy('silverfish', 27); b.r.run(1); expect(lost(late) > 15).toBe(craft === '4'); }
  });
  it('the road behind it burns thirty a second for four seconds, wherever one stands on it, and sets nobody alight', () => {
    const at = [22, 23.3, 24.6, 25.9, 27.2, 28.5, 29.8], run = (craft: string): Mob[] => { const b = board('brazier', { craft }), l = at.map((s, i) => b.r.dummy('silverfish', s)); l.forEach((m, i) => { m.armour = 0; m.e.lane = m.laneT = ((i % 3) - 1) * 0.9; }); numb(b.t); act(b, 8, () => { for (const m of l) if (m.burnN > 1) throw new Error('it piles up'); }); return l; }, without = run('1').map(lost), more = run('4').map((m, i) => lost(m) - without[i]);
    for (const [i, v] of more.entries()) { expect(v, `at ${at[i]}: ${more.map((q) => q.toFixed(0))}`).toBeGreaterThan(112); expect(v, `at ${at[i]}`).toBeLessThan(136); }   // where two patches meet it begins with the first and ends with the second
    const b = board('brazier', { craft: '4' }); b.r.dummy('silverfish', 29); numb(b.t); act(b, 1.5); expect(b.w.zones.some((z) => z.z.kind === 'fire')).toBe(true); b.r.cmd({ t: 'sell', plot: 1 }); b.r.run(0.1); expect(b.w.zones.filter((z) => z.z.kind === 'fire')).toHaveLength(0); b.r.run(1.5); expect(b.w.zones.filter((z) => z.z.kind === 'fire'), 'and none of it is laid any more').toHaveLength(0);
  });
  it('Bellows: starts smaller, grows, and falls back; Pilot Light: all of it at once after a rest', () => {
    const over = (craft: string, from: number, sec: number): number => { const b = board('brazier', { level: 3, craft }); b.r.run(3.2); const m = b.r.dummy('silverfish', 30); b.t.t.aim = Math.PI; b.r.run(from); const h = lost(m); b.r.run(sec); return (lost(m) - h) / sec; }, D = towerStats('brazier', 3).dps;
    expect(over('2', 0, 0.5) / over('1', 0, 0.5)).toBeLessThan(0.95); expect(over('5', 0.2, 0.5) / over('1', 0.2, 0.5)).toBeGreaterThan(1); expect(over('2', 6, 1) / over('1', 6, 1)).toBeCloseTo(1.3, 1); const all = over('c', 0, 0.5) * 0.5 - over('1', 0, 0.5) * 0.5; expect(all).toBeCloseTo(D * 3.5, 0); expect(over('c', 1, 1)).toBeCloseTo(over('1', 1, 1), 0);
  });
});

describe('Titan’s Fist', () => {
  it('the same for everybody on the ground within reach, those in the earth too, and they come up', () => {
    const b = board('titan', { level: 3 }), S = towerStats('titan', 3), near = b.r.dummy('silverfish', 30), rim = b.r.dummy('silverfish', 33.9), out = b.r.dummy('silverfish', 36), deep = b.r.dummy('woodworm', 31), fly = b.r.dummy('moth', 30); deep.burrow = 9; ready(b); b.r.run(0.6, () => { if (deep.burrow > 0) deep.burrow = 9; }); expect(lost(near)).toBeCloseTo(S.dmg, 0); expect(lost(rim)).toBeCloseTo(S.dmg, 0); expect(lost(out)).toBe(0); expect(lost(fly)).toBe(0); expect(deep.burrow).toBe(0); expect(lost(deep)).toBeCloseTo(S.dmg, 0); deep.ab = 0;
    const c = board('titan', { level: 3 }); expect(c.r.run(4).some((e) => e.e === 'tower')).toBe(false);   // nobody there, nothing struck
  });
  it('the Mountain King waits for four, or for one large one, or strikes before the first is gone; the more of them the harder', () => {
    const blow = (n: number, type: EnemyId = 'silverfish'): number => { const b = board('titan', { level: 4, branch: 'a' }), l = Array.from({ length: n }, (_, i) => b.r.dummy(type, 28 + i * 0.3)); ready(b); b.r.run(1); return lost(l[0]); };
    expect(blow(3)).toBe(0); expect(blow(4)).toBeCloseTo(165 * 1.48, 0); expect(blow(12)).toBeCloseTo(330, 0); expect(blow(1, 'stag')).toBeGreaterThan(150); const b = board('titan', { level: 4, branch: 'a' }), m = b.r.spawn('beetle', 26, { hp: 1e4 }); b.r.run(6); expect(lost(m)).toBeGreaterThan(170); expect(m.brittle).toBeCloseTo(0.2);
  });
  it('Shock Waves run both ways along the road, and not over those who have had the blow', () => { const b = board('titan', { level: 4, branch: 'b' }), at = [30, 19.5, 40.5, 46].map((s) => b.r.dummy('silverfish', s)), D = towerStats('titan', 4, 'b').dmg; ready(b); const ev = b.r.run(2); expect(lost(at[0])).toBeCloseTo(D, 0); expect(lost(at[1])).toBeCloseTo(D * 0.75, 0); expect(lost(at[2])).toBeCloseTo(D * 0.75, 0); expect(lost(at[3])).toBe(0); const q = only(ev, 'tower').filter((e) => e.k === 'quake'); expect(q).toHaveLength(3); expect(Math.sign(q[1].x2 - q[1].x)).toBe(-Math.sign(q[2].x2 - q[2].x)); });
  it('he tries to get up, and with the signature he has another hand', () => { for (const [craft, more] of [['1', 1], ['4', 1.5]] as const) { const b = board('titan', { craft }); numb(b.t); const m = b.r.dummy('silverfish', 30), rim = b.r.dummy('silverfish', 39.5), s0 = m.e.s; act(b); expect(m.stunT - b.r.s.time).toBeGreaterThan(1.3); b.r.run(1.5); expect(lost(m)).toBeGreaterThan(1020 * more); expect(lost(m)).toBeLessThan(1151 * more); expect(lost(rim) / lost(m)).toBeCloseTo(0.82, 1); expect(s0 - m.e.s).toBeGreaterThan(1.8); } });
  it('Slow and Heavy, Impatient', () => {
    const S = towerStats('titan', 3), H = towerStats('titan', 3, '', 2), M = towerStats('titan', 3, '', 5); expect(H.dmg / S.dmg).toBeCloseTo(1.38); expect(H.period / S.period).toBeCloseTo(1.28); expect(M.period).toBe(S.period); const blows = (craft: string, n: number): [number, number] => { const b = board('titan', { level: 3, craft }), l = Array.from({ length: n }, (_, i) => b.r.dummy('silverfish', 28 + i * 0.5)); ready(b); b.r.run(0.5); const h = lost(l[0]); return [h, only(b.r.run(9.6), 'tower').length]; };
    expect(blows('1', 5)[1]).toBe(3); expect(blows('c', 5)[1]).toBeGreaterThan(4); expect(blows('c', 4)[1]).toBe(3); expect(blows('c', 4)[0]).toBeCloseTo(S.dmg * 0.92, 0); expect(blows('c', 5)[0]).toBeCloseTo(S.dmg, 0); expect(blows('5', 4)[0]).toBeCloseTo(S.dmg * 1.38, 0);
  });
});

describe('Pixie Tree', () => {
  it('one for each of them in turn, then round again, high or low', () => { const b = board('pixie', { level: 1 }), l = [b.r.dummy('moth', 31), b.r.dummy('beetle', 30), b.r.dummy('mold', 29)], D = towerStats('pixie', 1).dmg; ready(b); shot(b); b.t.cd = 1e9; b.r.run(3); expect(l.map((m) => Math.round(lost(m) / D))).toEqual([2, 2, 1]); });
  it('the Stingers all at the same one, wings first; told otherwise they do as they are told', () => { const at = (mode: number): number[] => { const b = board('pixie', { level: 4, branch: 'a' }), l = [b.r.dummy('moth', 28, 5e5), b.r.dummy('mouse', 30), b.r.dummy('beetle', 33)]; expect(b.t.t.mode).toBe(1); b.t.t.mode = mode; ready(b); shot(b); b.t.cd = 1e9; b.r.run(3); return l.map((m) => (lost(m) > 0 ? 1 : 0)); }; expect(at(1)).toEqual([1, 0, 0]); expect(at(0)).toEqual([0, 0, 1]); expect(at(2)).toEqual([1, 0, 0]); });
  it('a light whose target falls goes on once; the Curious ones as often as they have to', () => {
    const last = (craft: string): number => { const b = board('pixie', { level: 4, branch: 'b', craft }), l = Array.from({ length: 4 }, (_, i) => b.r.dummy('silverfish', 30 + i * 0.8, 3)), big = b.r.dummy('mold', 27); ready(b); shot(b); b.t.cd = 1e9; b.r.run(4); expect(l.every((m) => m.dead)).toBe(true); return lost(big); }; expect(last('1')).toBeGreaterThan(0); expect(last('2')).toBeGreaterThanOrEqual(last('1'));
    const chase = (craft: string): number => { const b = board('pixie', { level: 2, craft }); let m = b.r.dummy('silverfish', 30); ready(b); shot(b); b.t.cd = 1e9; for (let i = 0; i < 4; i++) { m.dead = true; m = b.r.dummy('silverfish', 30 + (i % 2)); b.r.run(0.1); } b.r.run(2.5); return lost(m); }; expect(chase('1')).toBe(0); expect(chase('2')).toBeGreaterThan(0);
  });
  it('never more than ninety in the air, and nothing of a throw is lost', () => {
    const b = board('pixie', { level: 4, branch: 'b' }); b.r.s.heroes[0].x = -20; for (const plot of [0, 2, 4, 5, 6]) { b.r.cmd({ t: 'build', plot, tower: 'pixie' }); for (let l = 2; l <= 4; l++) b.r.cmd({ t: 'upgrade', plot, branch: 'b' }); } b.r.s.heroes[0].x = -28; const m = b.r.dummy('mold', 30); for (const t of b.w.towers) t.cd = 0; let top = 0; const count = (): void => { top = Math.max(top, b.w.shots.filter((s) => s.p.kind === 'pixie').length); for (const t of b.w.towers) if (t.cd > 0) t.cd = 1e9; }; b.r.run(4, count); expect(top).toBeLessThanOrEqual(SWARM); expect(top).toBeGreaterThan(80); expect(lost(m)).toBeCloseTo(6 * 18 * towerStats('pixie', 4, 'b').dmg * 0.999, -1);
  });
  it('everybody out: forty of them, and with the signature their mark stays twice as long', () => {
    for (const [craft, left] of [['1', 4], ['4', 8]] as const) { const b = board('pixie', { craft }); numb(b.t); const l = [26, 28, 30, 32].map((s) => b.r.dummy('moth', s)); act(b, 5); const all = l.map(lost), sum = all.reduce((p, q) => p + q, 0); expect(sum).toBeCloseTo(40 * 78, 0); expect(Math.min(...all)).toBeGreaterThan(78 * 3); expect(l.every((m) => m.e.mark === 4)).toBe(true); const long = Math.max(...l.map((m) => m.markT)) - b.r.s.time; expect(long).toBeGreaterThan(left - 3.2); expect(long).toBeLessThan(left); }
  });
  it('Homebodies: not as far, harder; the masterwork as far as ever', () => { const S = towerStats('pixie', 3), C = towerStats('pixie', 3, '', 12), M = towerStats('pixie', 3, '', 5); expect(C.range).toBe(S.range - 2); expect(C.dmg / S.dmg).toBeCloseTo(1.12); expect(M.range).toBe(S.range); expect(M.dmg).toBe(C.dmg); });
});

describe('Star Mortar', () => {
  const one = (o: Parameters<typeof board>[1], put: (b: Board) => Mob[], sec = 2.5): number[] => { const b = board('mortar', o), l = put(b); ready(b); shot(b); b.t.cd = 1e9; b.r.run(sec); return l.map(lost); };
  it('bursts where wings are thickest, the same all the way out; those below get the sparks', () => { const S = towerStats('mortar', 3), [mid, rim, below, crowd] = one({ level: 3 }, ({ r }) => [r.dummy('moth', 24), r.dummy('moth', 27.2), r.dummy('silverfish', 25), ...[35, 35.3, 35.6].map((s) => r.dummy('silverfish', s))]); expect(mid).toBeCloseTo(S.dmg - 0, 0); expect(rim).toBeCloseTo(mid, 1); expect(below).toBeCloseTo(S.dmg * 0.4, 0); expect(crowd).toBe(0); });
  it('seven stars fall out of it and land on those below', () => { const S = towerStats('mortar', 4, 'a'), put = ({ r }: Board): Mob[] => [r.dummy('moth', 30), r.dummy('silverfish', 32.6), r.dummy('silverfish', 34.1)], [air, foot, out] = one({ level: 4, branch: 'a' }, put); expect(air).toBeCloseTo(S.dmg, 0); expect(foot).toBeGreaterThan(S.dmg * 0.5 + S.dmg * 0.25 - 4); expect(out).toBeLessThan(foot); });
  it('so bright that they come down; on the ground it stuns only if it was for them alone', () => {
    const b = board('mortar', { level: 4, branch: 'b' }), m = b.r.dummy('wyvern', 30), foot = b.r.dummy('silverfish', 30); ready(b); shot(b); b.t.cd = 1e9; while (!(lost(m) > 0)) b.r.run(0.04); expect(m.stunT).toBeGreaterThan(b.r.s.time); expect(foot.stunT).toBeLessThan(b.r.s.time); expect(m.downT).toBeLessThan(0); b.r.run(1.2); expect(m.downT).toBeGreaterThan(b.r.s.time); expect(m.e.alt).toBeLessThan(2.6);
    const c = board('mortar', { level: 4, branch: 'b' }), n = c.r.dummy('silverfish', 30); ready(c); shot(c); c.t.cd = 1e9; while (!(lost(n) > 0)) c.r.run(0.04); expect(n.stunT).toBeGreaterThan(c.r.s.time + 0.4);
  });
  it('Low Burst and Wide Burst', () => {
    const S = towerStats('mortar', 3), put = ({ r }: Board): Mob[] => [r.dummy('moth', 30), r.dummy('silverfish', 30.5)], [a1, g1] = one({ level: 3 }, put), [a2, g2] = one({ level: 3, craft: '2' }, put), [a5, g5] = one({ level: 3, craft: '5' }, put); expect(a2 / a1).toBeCloseTo(0.9, 2); expect(g2 / g1).toBeCloseTo(0.56 / 0.4, 2); expect(a5).toBeCloseTo(a1, 1); expect(g5).toBeCloseTo(g2, 1);
    const wide = ({ r }: Board): Mob[] => [...[30, 30.2, 30.4].map((s) => r.dummy('moth', s, 1e6)), r.dummy('moth', 34.9), r.dummy('silverfish', 34.6)], w1 = one({ level: 3 }, wide), w2 = one({ level: 3, craft: 'c' }, wide); expect([w1[3], w1[4]]).toEqual([0, 0]); expect(w2[3]).toBeCloseTo(S.dmg, 0); expect(w2[4]).toBe(0); expect(towerStats('mortar', 3, '', 12).range).toBe(S.range - 1.5); expect(towerStats('mortar', 3, '', 5).range).toBe(S.range);
  });
  it('the Grand Finale: ten rockets at whatever flies, half for those below; and the last four of other colours set something off', () => {
    for (const craft of ['1', '4']) { const b = board('mortar', { craft }); numb(b.t); const a = b.r.dummy('moth', 30), foot = b.r.dummy('silverfish', 30.5), far = b.r.dummy('silverfish', 40), before = b.r.s.stats.react.reduce((p, q) => p + q, 0), { ev } = act(b, 4), more = b.r.s.stats.react.reduce((p, q) => p + q, 0) - before; expect(only(ev, 'shot').filter((e) => e.kind === 'rocket').length).toBeGreaterThanOrEqual(10); expect(lost(a)).toBeGreaterThanOrEqual(2099); if (craft === '1') { expect(lost(a)).toBeCloseTo(2100, 0); expect(lost(foot)).toBeCloseTo(1050, 0); } expect(lost(far)).toBeLessThan(1); expect(more > 0).toBe(craft === '4'); expect(more).toBeLessThanOrEqual(12); }
  });
});

describe('ways', () => {
  it.each(MINE)('%s: both ways change what it does, each in its own manner, and the fifth step has both', (type) => {
    // a stream of them, some of whom fall; then a rest; then a tight crowd of weak ones
    const evening = (craft: string): string => {
      const b = board(type, { level: 4, branch: type === 'pixie' ? 'b' : 'a', craft }), { r, w, t } = b, T = TOWERS[type], K: readonly EnemyId[] = type === 'falcon' ? ['moth', 'hornet'] : T.air ? ['beetle', 'moth', 'silverfish', 'hornet'] : ['beetle', 'silverfish', 'mold'], out: string[] = []; w.extraLeft = 25; let coins = 0, early = 0;
      for (let i = 0; i < 900; i++) {
        r.s.day = 0.8; if (i < 240 && i % 9 === 0) r.spawn(K[(i / 9) % K.length], type === 'pins' ? 24 : 14, { hp: 2 + (i % 4) * 4, lane: ((i % 5) - 2) * 0.3 }); if (i % 40 === 0) for (const m of w.mobs) w.knock(m, 0.3);
        if (type === 'pins' && i === 60) damageBarricade(w, t, t.t.maxHp * 0.4, w.mobs[0]); if (i === 330) { out.push(w.mobs.map((m) => m.e.s.toFixed(2)).join(' ')); for (const m of w.mobs) m.dead = true; } if (i === 600) { out.push(t.t.hp.toFixed(1)); for (let k = 0; k < 14; k++) { const m = r.dummy(K[k % 2], (type === 'pins' ? 29 : 28) + (k % 7) * 0.2, k % 3 ? 6 : 500); m.e.lane = (k % 3) - 1; } }
        if (type === 'pins' && i === 620) damageBarricade(w, t, 1e6, w.mobs[0]); coins += only(r.sim.step(r.input, []), 'coin').length; early += t.t.damage;
      }
      return [t.t.damage.toFixed(1), early.toFixed(0), t.t.kills, coins, ...out, w.mobs.map((m) => m.e.hp.toFixed(0)).join(' ')].join(' | ');
    }, out = WAYS.map(evening); expect(new Set(out).size, out.join('\n')).toBe(4);
  });
  it('what is counted in a way’s words is what it does', () => { for (const type of MINE) for (const W of TOWERS[type].ways) { const used = [...`${W.desc.en} ${W.desc.no}`.matchAll(/\{(\w+)\}/g)].map((m) => m[1]); for (const k of used) expect(W.v[k], `${type} ${W.name.en} {${k}}`).toBeTypeOf('number'); } });
});

describe('a new host', () => {
  it.each(MINE)('%s is taken over in the calm after a wave that ended in the middle of its act', (type) => {
    const b = board(type, { craft: '4', branch: 'b' }), at = type === 'pins' ? 27 : 30; for (let i = 0; i < 3; i++) b.r.dummy('mold', at + i * 0.4); act(b, 0.3); for (const m of b.w.mobs) m.dead = true; b.r.s.phase = 'build'; b.r.s.buildT = 30; b.r.run(0.2); const set = setup({ players: b.r.sim.setup.players }), c = readCheckpoint(JSON.parse(JSON.stringify(capture(b.r.sim, set))))!, s = revive(c, flat()), u = s.towerAt(b.t.t.plot)!; expect(u.t).toMatchObject({ type, level: 5, branch: 'b', by: 0, craft: 4 }); expect(Math.abs(u.actCd - b.t.actCd)).toBeLessThan(0.7); for (let i = 0; i < 300; i++) s.step(b.r.input, []); b.r.run(5); finite(s.state); finite(b.r.s);
  });
  it('the Ring of Thunder keeps what it has saved up', () => { const b = board('leyden', { level: 4, branch: 'b' }); b.r.run(3.3); b.r.s.phase = 'build'; b.r.s.buildT = 30; b.r.run(0.1); const kept = b.t.t.act; expect(kept).toBeGreaterThan(0.5); const c = readCheckpoint(JSON.parse(JSON.stringify(capture(b.r.sim, setup({ players: b.r.sim.setup.players })))))!, u = revive(c, flat()).towerAt(1)!; expect(u.t.act).toBeCloseTo(kept, 2); });
});
