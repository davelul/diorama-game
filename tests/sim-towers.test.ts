import { describe, expect, it } from 'vitest';
import { TOWERS, towerStats } from '@/content/towers';
import { EF, TOWER_IDS, type GameState, type SimEvent } from '@/sim/types';
import { Bot, COMPETENT, MEDIOCRE } from '@/sim/bot';
import { lend } from '@/sim/bot/build';
import { elementMul } from '@/sim/elements';
import { benchOf, chain, damageBarricade, jamTower, liftRoof, toEdge } from '@/sim/towers/core';
import { pick } from '@/sim/towers/pick';
import { player } from '@/sim/setup';
import { Q, type Mob, type TowerX } from '@/sim/world';
import { RULES } from '@/content/rules';
import { flat, Rig } from './sim-util';

const rig = (day = 0.25): Rig => { const r = new Rig().noHero(); r.cmd({ t: 'cheat', what: 'day', v: day }); (r.sim as unknown as { dayFix: number }).dayFix = day; return r; };
const lost = (m: { e: { hp: number; maxHp: number } }): number => m.e.maxHp - m.e.hp;
/** Tinn points there, for this tower */
const point = (x: TowerX, o: { x: number; z: number; t: number; rate?: number; r?: number; far?: number }): void => { x.signal = Object.assign({ rate: 1, r: 3.2, far: 0 }, o); };

describe('every tower', () => {
  it('has three levels and two branches that improve on what came before', () => {
    for (const id of TOWER_IDS) { const d = TOWERS[id]; expect(d.levels.length).toBe(3); expect(d.levels[1].cost).toBeGreaterThan(0); for (const b of ['a', 'b'] as const) { const s = towerStats(id, 4, b); if (id !== 'leyden' && id !== 'watch') expect(s.range).toBeGreaterThanOrEqual(towerStats(id, 1).range); } }
  });
  it('shoots further from a high plot', () => { const r = rig(); expect(r.tower(4, 'watch').t.range).toBeGreaterThan(r.tower(1, 'watch').t.range * 1.15); });
  it('does nothing while jammed, and works again faster with a hero beside it', () => {
    const r = rig(); const t = r.tower(1, 'watch'), m = r.dummy('beetle', 30); t.t.disabledT = 4; r.run(1); expect(lost(m)).toBe(0); expect(t.t.disabledT).toBeCloseTo(3, 1); r.run(5); expect(lost(m)).toBeGreaterThan(20); const q = new Rig(); const u = q.tower(1, 'watch'); q.s.heroes[0].x = 0; q.s.heroes[0].z = 6; u.t.disabledT = 4; q.run(1); expect(u.t.disabledT).toBeCloseTo(1, 1);
  });
});
describe('what all of them share', () => {
  it('a bell hurries, but nothing that stands takes it past the roof; the Great Bell lifts it, for a while', () => { const r = rig(), x = r.tower(1, 'watch'), w = r.sim.w; w.team.towerRate = 5; r.run(0.1); expect(x.t.boost).toBeCloseTo(2.6, 5); liftRoof(w, x, 4, 2); r.run(0.1); expect(x.t.boost).toBeCloseTo(4, 5); point(x, { x: 99, z: 99, t: w.time + 1, rate: 1.25 }); r.run(0.1); expect(x.t.boost).toBeCloseTo(5, 5); r.run(2.2); expect(x.t.boost).toBeCloseTo(2.6, 5); });
  it('what lets it reach further is over when it is over, and never more than half as far again', () => { const r = rig(), x = r.tower(1, 'watch'), at = x.t.range; x.line = { t: r.sim.w.time + 1, far: 0.3 }; r.run(0.2); expect(x.t.range).toBeCloseTo(at * 1.3, 3); x.line.far = 3; r.run(0.2); expect(x.t.range).toBeCloseTo(at * 1.5, 3); jamTower(r.sim.w, x, 5, 'web'); expect(x.t.disabledT).toBe(0); r.run(1); expect(x.t.range).toBeCloseTo(at, 3); jamTower(r.sim.w, x, 5, 'web'); expect(x.t.disabledT).toBeGreaterThan(0); });
  it('a tower on its line goes through any shell', () => { const hurt = (line: boolean): number => { const r = rig(), x = r.tower(1, 'watch'), m = r.dummy('stag', 30); m.armour = 15; if (line) x.line = { t: 99, far: 0 }; r.run(3); return lost(m); }; expect(hurt(true)).toBeGreaterThan(hurt(false) * 2); });
  it('finds the edge of the island whichever way it looks', () => { const w = rig().sim.w; expect(toEdge(w, 10, 4, Math.PI / 2)).toBeCloseTo(20, 5); expect(toEdge(w, 10, 4, 0)).toBeCloseTo(22, 5); expect(toEdge(w, 0, 0, Math.PI / 4)).toBeCloseTo(26 * Math.SQRT2, 5); const c = new Rig(flat({ bounds: { type: 'circle', r: 30 } })).sim.w; for (let a = 0; a < 6.2; a += 0.7) { const d = toEdge(c, 7, -12, a); expect(Math.hypot(7 + Math.sin(a) * d, -12 + Math.cos(a) * d)).toBeCloseTo(30, 5); } });
  it('lightning comes from the one before: a door held towards the tower is no help against a neighbour behind it, and one held towards the neighbour is', () => {
    /** the knight stands at x 0 and looks along the road, to where the others go */
    const run = (tower: number, first: number): { dmg: number; door: number }[] => { const r = new Rig(flat()).noHero(), x = r.tower(tower, 'leyden'), w = r.sim.w, k = r.dummy('knight', 30), n = r.dummy('ant', first); x.cd = 1e9; k.armour = n.armour = 0; r.run(0.2); const at = w.ev.length; chain(w, 100 + x.t.id, x.t.id, [x.t.x, 3, x.t.z], n, 2, 100, 4); return w.ev.slice(at).flatMap((e) => (e.e === 'hit' && e.id === k.e.id ? [{ dmg: e.dmg, door: e.g ?? 0 }] : [])); };
    const ahead = new Rig(flat()).noHero(), K = ahead.dummy('knight', 30); ahead.run(0.2); expect(K.e.flags & EF.GUARD).toBeTruthy(); expect(Math.sin(K.e.dir)).toBeGreaterThan(0.9);
    const back = run(2, 28), face = run(0, 32); expect(back).toHaveLength(1); expect(back[0].door).toBe(0); expect(face).toHaveLength(1); expect(face[0].door).toBe(1); expect(back[0].dmg).toBeCloseTo(face[0].dmg * 4, 0);
    // the first one is hit from where the lightning starts
    const r = new Rig(flat()).noHero(), x = r.tower(2, 'leyden'), m = r.dummy('knight', 30), w = r.sim.w; x.cd = 1e9; m.armour = 0; r.run(0.2); const at = w.ev.length; chain(w, 100 + x.t.id, x.t.id, [x.t.x, 3, x.t.z], m, 1, 100, 4); expect(w.ev.slice(at).find((e) => e.e === 'hit')).toMatchObject({ id: m.e.id, g: 1 }); expect(w.origin.on).toBe(false);
    // two bolts with one list: never the same one twice, and each as long as it was told
    const q = rig(), y = q.tower(1, 'leyden'), l = [24, 26, 28, 30, 32, 34].map((s) => q.dummy('ant', s)), seen: Mob[] = [l[0], l[5]]; y.cd = 1e9; q.run(0.1); chain(q.sim.w, 100 + y.t.id, y.t.id, [0, 3, 4], l[0], 3, 10, 3, 99, seen); chain(q.sim.w, 100 + y.t.id, y.t.id, [0, 3, 4], l[5], 2, 10, 3, 99, seen); expect(l.map((m) => lost(m) > 0)).toEqual([true, true, true, false, true, true]); expect(Math.max(...l.map(lost))).toBeLessThan(13.1); expect(new Set(seen).size).toBe(5);
  });
  it('whom it sees stays its own list, whatever anybody asks in between', () => {
    const r = rig(), x = r.tower(1, 'watch'), y = r.tower(0, 'watch'), a = r.dummy('ant', 29), b = r.dummy('ant', 31); r.dummy('ant', 5); r.run(0.1); const w = r.sim.w, B = benchOf(w, x), l = B.list(); expect(l.map((m) => m.e.id).sort()).toEqual([a.e.id, b.e.id]); w.query(-25, 0, 3, Q.towers); benchOf(w, y).list(); w.spot(0, 0, 0.1, Q.towers); expect(B.list()).toBe(l); expect(l.map((m) => m.e.id).sort()).toEqual([a.e.id, b.e.id]);
    a.dead = true; expect(benchOf(w, x).list()).toEqual([b]);   // and made anew in the next step
  });
  it('looks where Tinn points, as wide as his circle, and a little further than it would', () => {
    const r = rig(), x = r.tower(1, 'watch'), front = r.dummy('ant', 36), in1 = r.dummy('ant', 26), w = r.sim.w; r.run(0.1); const at = x.t.range, aim = (off: number, circle: number): Mob | null => { point(x, { x: in1.e.x - off, z: in1.e.z, t: w.time + 9, r: circle }); return pick(w, x, benchOf(w, x).list()); };
    for (const rank of [3.2, 3.4, 3.7, 4.2]) { expect(aim(rank - 0.1, rank), `inside ${rank}`).toBe(in1); expect(aim(rank + in1.r + 0.1, rank), `outside ${rank}`).toBe(front); }
    const two = r.dummy('ant', 24); r.run(0.1); expect(aim(0.5, 4.2)).toBe(in1); expect(aim(1.8, 4.2)).toBe(two);   // the one nearest to the middle
    point(x, { x: 0, z: 0, t: w.time + 1, far: 0.3 }); r.run(0.2); expect(x.t.range).toBeCloseTo(at * 1.3, 3); x.line = { t: w.time + 9, far: 0.32 }; r.run(0.2); expect(x.t.range).toBeCloseTo(at * 1.5, 3); x.line = null; r.run(1); expect(x.t.range).toBeCloseTo(at, 3);
  });
  it('looks for what it has been told to: the one in front, the strongest, whoever flies', () => {
    const r = rig(), x = r.tower(1, 'watch'), front = r.dummy('beetle', 34, 100), big = r.dummy('pillbug', 28, 9000), fly = r.dummy('moth', 26, 50), boss = r.dummy('mouse', 22, 500); const on = (mode: number): number => { r.cmd({ t: 'mode', plot: 1, mode }); r.run(0.3); return x.t.targetId; }; const tell = on.bind(null);
    r.sim.w.heroes[0].h.state = 'alive'; r.s.heroes[0].x = -25; r.s.heroes[0].z = 20; expect(tell(1)).toBe(boss.e.id); expect(tell(0)).toBe(front.e.id); expect(tell(2)).toBe(fly.e.id); boss.dead = true; expect(tell(1)).toBe(big.e.id); fly.dead = true; expect(tell(2)).toBe(front.e.id);   // nobody flies: as if it had been told nothing
  });
});
describe('watch', () => {
  it('leads a moving target and hits pests in the air', () => { for (const type of ['silverfish', 'moth'] as const) { const r = rig(); r.tower(1, 'watch'); const m = r.spawn(type, 20, { hp: 50 }); r.run(4); const shots = 4 / 0.8; expect(lost(m)).toBeGreaterThan(shots * 10 * 0.6); } });
  it('marksman picks the biggest and pierces shells; pincushion sprays', () => {
    const r = rig(); expect(r.tower(1, 'watch', 4, 'a').t.mode).toBe(1); const small = r.dummy('beetle', 33, 1000), big = r.dummy('stag', 20, 5000); r.run(4); expect(lost(big)).toBeGreaterThan(100); expect(lost(small)).toBeLessThan(lost(big)); const q = rig(); expect(q.tower(1, 'watch', 4, 'b').t.mode).toBe(0); const l = [28, 29, 30, 31, 32].map((s) => q.dummy('beetle', s)); q.run(3); expect(l.filter((m) => lost(m) > 0).length).toBeGreaterThanOrEqual(3);
  });
  it('what the player has chosen before the branch stays chosen', () => { const r = new Rig(); r.tower(1, 'watch', 3); r.cmd({ t: 'mode', plot: 1, mode: 2 }); r.s.gold = 9999; r.cmd({ t: 'upgrade', plot: 1, branch: 'a' }); expect(r.s.towers[0].mode).toBe(2); });
  /** a Ballista whose builder has come so far with it: how hard each bolt that lands hits whom */
  const made = (craft: string, level: number, branch: '' | 'a' | 'b', at: number[], sec: number, each?: (r: Rig, l: Mob[]) => void): { l: Mob[]; hits: { id: number; dmg: number; t: number }[] } => { const r = new Rig(flat(), { players: [player({ craft: craft + '0'.repeat(23) })] }); r.s.heroes[0].x = -28; r.s.heroes[0].z = 24; r.tower(1, 'watch', level, branch); const l = at.map((s) => r.dummy('ant', s)), hits: { id: number; dmg: number; t: number }[] = []; for (const m of l) m.armour = 0; for (let i = 0; i < sec * 30; i++) { for (const e of r.sim.step(r.input, []) as SimEvent[]) if (e.e === 'hit') hits.push({ id: e.id, dmg: e.dmg, t: r.s.time }); each?.(r, l); } return { l, hits }; };
  it('well rested: the first bolt at somebody new after two seconds of quiet, and only that one', () => {
    const d = TOWERS.watch.levels[0].dmg!, one = made('2', 1, '', [30], 4); expect(one.hits[0].dmg).toBeCloseTo(3 * d, 0); expect(one.hits.slice(1).every((h) => h.dmg < 1.1 * d)).toBe(true); expect(one.hits.length).toBeGreaterThan(3); expect(made('1', 1, '', [30], 4).hits[0].dmg).toBeCloseTo(d, 0);
    const quick = made('2', 1, '', [30, 28], 6, (r, l) => { if (r.s.time > 2) l[0].dead = true; }); expect(quick.hits.filter((h) => h.dmg > 2 * d)).toHaveLength(1);   // the next one is there at once: no rest, no gift
    const back = made('2', 1, '', [30], 9, (r, l) => { const away = r.s.time > 3 && r.s.time < 6; l[0].e.flags = away ? l[0].e.flags | EF.HIDDEN : l[0].e.flags; l[0].burrow = away ? 1 : 0; }); expect(back.hits.filter((h) => h.dmg > 2 * d)).toHaveLength(1);   // and the same one again is nobody new
  });
  it('well rested: slow is not rested. In a sandstorm the lance does half as much, not more', () => {
    /** four alike, one shot after another at whoever is next: nobody ever makes it wait */
    const steady = (craft: string, pace: number): { all: number; gifts: number } => { let x: TowerX | undefined, turn = 0, last = -1; const q = made(craft, 4, 'a', [27, 29, 31, 33], 40, (r, l) => { x = r.sim.towerAt(1)!; x.dust = pace; if (x.t.shotT !== last) { last = x.t.shotT; turn = (turn + 1) % 4; l.forEach((m, i) => { m.e.hp = i === turn ? 2e6 : 1e6; }); } }); const top = Math.min(...q.hits.slice(1).map((h) => h.dmg)); return { all: q.hits.slice(1).reduce((s, h) => s + h.dmg, 0), gifts: q.hits.slice(1).filter((h) => h.dmg > 2.5 * top && h.dmg > 250).length }; };
    const plain = steady('1', 1), full = steady('2', 1); expect(full.gifts).toBe(0); expect(full.all).toBeCloseTo(plain.all, -2); for (const pace of [0.9, 0.5]) { const slow = steady('2', pace); expect(slow.gifts, `pace ${pace}`).toBe(0); expect(slow.all).toBeLessThan(full.all * (pace + 0.08)); }
    const d = TOWERS.watch.levels[0].dmg!, lull = made('2', 1, '', [30, 28], 8, (r, l) => { const t = r.s.time; if (t > 2) l[0].dead = true; l[1].burrow = t < 5 ? 1 : 0; }); expect(lull.hits.filter((h) => h.dmg > 2 * d).map((h) => h.id)).toEqual(lull.l.map((m) => m.e.id));   // three seconds with nobody there, and then somebody new
  });
  it('and the next: one more behind the first, for half, and in the fan only the three in the middle', () => {
    const d = TOWERS.watch.levels[0].dmg!, /* four in a file, straight behind each other: what one single bolt does to them */ row = (craft: string, level = 1, branch: '' | 'a' = ''): number[] => { const q = new Rig(flat({ plots: [{ x: 0, z: 0.01, kind: 'std' }] }), { players: [player({ craft: craft + '0'.repeat(23) })] }); q.s.heroes[0].z = 24; q.tower(0, 'watch', level, branch); const l = [33, 34.5, 36, 37.5].map((s) => q.dummy('ant', s)); for (const m of l) m.armour = 0; let n = 0; while (!l.some((m) => lost(m) > 0) && n++ < 90) q.run(1 / 30); q.run(0.35); return l.map(lost); };
    const a = row('1'), b = row('c'); expect(a.filter((x) => x > 0)).toHaveLength(1); expect(b.filter((x) => x > 0)).toHaveLength(2); expect(b[0]).toBeCloseTo(d, 0); expect(b[1]).toBeCloseTo(d / 2, 0); expect(row('1', 4, 'a').filter((x) => x > 0)).toHaveLength(2); const c = row('c', 4, 'a').filter((x) => x > 0); expect(c).toHaveLength(3); expect(c[2]).toBeCloseTo(c[0] / 2, 0);
    const fan = (craft: string): number => { const r = new Rig(flat(), { players: [player({ craft: craft + '0'.repeat(23) })] }); r.s.heroes[0].z = 24; r.tower(1, 'watch', 4, 'b'); r.dummy('ant', 30); let most = 0, more = 0; for (let i = 0; i < 45; i++) { r.run(1 / 30); const P = r.sim.w.shots.map((s) => s.pierce); if (P.length > most) { most = P.length; more = P.filter((p) => p > 1).length; } } expect(most).toBe(7); return more; }; expect(fan('1')).toBe(0); expect(fan('c')).toBe(3);
  });
});
describe('thimble', () => {
  it('splashes a crowd on the ground and ignores wings', () => { const r = rig(); r.tower(1, 'thimble'); const l = [29, 30, 31].map((s) => r.dummy('beetle', s)), m = r.dummy('moth', 30); r.run(6); for (const x of l) expect(lost(x)).toBeGreaterThan(10); expect(lost(m)).toBe(0); });
  it('beads scatter; the flatiron stuns', () => { const r = rig(); r.tower(1, 'thimble', 4, 'a'); r.dummy('beetle', 30); const ev = r.run(5); expect(ev.filter((e) => e.e === 'impact' && e.kind === 'bead').length).toBeGreaterThanOrEqual(6); const q = rig(); q.tower(1, 'thimble', 4, 'b'); const m = q.dummy('pillbug', 30); let st = false; q.run(8, () => { st ||= !!(m.e.flags & EF.STUNNED); }); expect(st).toBe(true); expect(lost(m)).toBeGreaterThan(200); });
});
describe('globe', () => {
  it('slows what is near', () => { const a = rig(), b = rig(); a.tower(1, 'globe'); const m = a.spawn('beetle', 25, { hp: 100 }), n = b.spawn('beetle', 25, { hp: 100 }); m.base = n.base = 2; a.run(3); b.run(3); expect(m.e.s).toBeLessThan(n.e.s - 1.2); expect(m.e.flags & EF.SLOWED).toBeTruthy(); });
  it('blizzard freezes; frostglass makes brittle', () => { const r = rig(); r.tower(1, 'globe', 4, 'a'); const m = r.dummy('beetle', 30); let f = false; r.run(6, () => { f ||= !!(m.e.flags & EF.FROZEN); }); expect(f).toBe(true); const q = rig(); q.tower(1, 'globe', 4, 'b'); const n = q.dummy('beetle', 30); q.run(1); expect(n.e.flags & EF.BRITTLE).toBeTruthy(); const h = n.e.hp; q.sim.w.damage(n, 100, 'arrow', -1); expect(h - n.e.hp).toBeCloseTo(100 * (1 + TOWERS.globe.b.brittle!), 0); });
});
describe('lens', () => {
  it('heats up on one target, and prefers daylight', () => { const day = rig(0.25), night = rig(0.85); for (const r of [day, night]) { r.tower(1, 'lens'); r.dummy('beetle', 30); } day.run(1); const first = lost(day.sim.w.mobs[0]); day.run(4); day.run(1, undefined); const a = lost(day.sim.w.mobs[0]); night.run(6); const b = lost(night.sim.w.mobs[0]); expect(a / 6).toBeGreaterThan(first * 1.3); expect(a).toBeGreaterThan(b * 1.4); expect(b).toBeGreaterThan(20); expect(day.s.towers[0].beams.length).toBe(1); });
  it('the prism holds three', () => { const r = rig(); r.tower(1, 'lens', 4, 'a'); for (const s of [28, 30, 32, 34]) r.dummy('beetle', s); r.run(1); expect(r.s.towers[0].beams.length).toBe(3); });
});
describe('leyden', () => {
  it('jumps between pests that stand close', () => { const r = rig(); r.tower(1, 'leyden'); const l = [26, 28, 30, 32, 34, 36].map((s) => r.dummy('beetle', s)); const ev = r.run(1); const c = ev.find((e) => e.e === 'chain'); expect(c && c.e === 'chain' && c.pts.length).toBe(5); expect(l.filter((m) => lost(m) > 0).length).toBe(4); });
  it('the static field stuns all around', () => { const r = rig(); r.tower(1, 'leyden', 4, 'b'); const l = [28, 30, 32].map((s) => r.dummy('beetle', s)); let n = 0; r.run(3, () => { n = Math.max(n, l.filter((m) => m.e.flags & EF.STUNNED).length); }); expect(n).toBe(3); });
});
describe('lavender', () => {
  it('smoke goes through shells, strongest dose only', () => { const r = rig(); r.tower(1, 'lavender'); r.tower(5, 'lavender'); const m = r.dummy('stag', 32); r.run(6); expect(lost(m)).toBeGreaterThan(25); expect(lost(m)).toBeLessThan(TOWERS.lavender.levels[0].dps! * 6 * 1.1 * elementMul(r.sim.w, m, 4)); });
  it('mothballs mind wings; drowsy smoke sends them back', () => { const r = rig(); r.tower(1, 'lavender', 4, 'a'); const m = r.dummy('moth', 30); r.run(5); expect(lost(m)).toBeGreaterThan(250); const q = rig(); q.tower(1, 'lavender', 4, 'b'); const b = q.spawn('beetle', 27, { hp: 1000 }); let back = false, prev = b.e.s; q.run(8, () => { back ||= b.e.s < prev - 0.01 && !!(b.e.flags & EF.CONFUSED); prev = b.e.s; }); expect(back).toBe(true); });
});
describe('toybox', () => {
  it('they hold pests up, they do not close the road: everybody gets away in the end, and the others squeeze past', () => {
    const plots = [-6, -2, 2, 6].map((x) => ({ x, z: 4, kind: 'std' as const })), r = new Rig(flat({ plots })).noHero(); for (const p of [0, 1, 2]) r.tower(p, 'toybox', 3); r.run(12);
    const all = Array.from({ length: 30 }, (_, i) => r.spawn(i % 2 ? 'ant' : 'beetle', 8 + i * 0.4, { hp: 400, lane: ((i * 7) % 5 - 2) * 0.4 })); let worst = 0; const since = all.map(() => 0), at = all.map((m) => m.e.s); const late = (): void => all.forEach((m, i) => { if (m.e.s > at[i] + 0.3 || m.e.s > 44) { at[i] = m.e.s; since[i] = 0; } else worst = Math.max(worst, ++since[i] / 30); });
    r.run(45, late); expect(all.filter((m) => m.e.s > 44).length).toBe(30); expect(worst).toBeLessThan(RULES.grip.hold + 2.5);
  });
  it('soldiers hold the line and are replaced', () => { const r = rig(); const t = r.tower(1, 'toybox'); r.run(8); expect(r.s.soldiers.length).toBe(3); const m = r.spawn('beetle', 24, { hp: 200 }); let held = 0; r.run(8, () => { if (m.held) held++; }); expect(m.e.s).toBeLessThan(34); expect(held / 30).toBeGreaterThan(RULES.grip.hold * 0.9); r.s.soldiers[0].hp = 0; r.run(1); expect(r.s.soldiers.length).toBe(2); let most = 0; r.run(8, () => { most = Math.max(most, r.s.soldiers.length); }); expect(most).toBe(3); r.cmd({ t: 'sell', plot: t.t.plot }); });
  it('nutcracker is one; the band has a drummer who hurries the towers', () => { const r = rig(); r.tower(1, 'toybox', 4, 'a'); r.run(3); expect(r.s.soldiers.map((s) => s.kind)).toEqual(['nutcracker']); const q = rig(); const w = q.tower(5, 'watch'); q.tower(1, 'toybox', 4, 'b'); q.run(32); expect(q.s.soldiers.some((s) => s.kind === 'drummer')).toBe(true); expect(w.t.boost).toBeGreaterThan(1.1); });
});
describe('musicbox', () => {
  it('hurries towers in reach, does not stack, and gives bows the beat as well', () => { const r = new Rig(); const w = r.tower(1, 'watch'); r.tower(5, 'musicbox'); r.run(0.2); const one = w.t.boost; expect(one).toBeCloseTo(1 + TOWERS.musicbox.levels[0].rate!, 2); r.tower(6, 'musicbox'); r.run(0.2); expect(w.t.boost).toBeCloseTo(one, 2); const h = r.s.heroes[0]; h.x = 4; h.z = 7; r.run(0.2); const near = h.shotPeriod; h.x = -20; r.run(0.2); expect(near).toBeLessThan(h.shotPeriod * 0.97); });
  it('the lullaby puts a few to sleep', () => { const r = rig(); r.tower(1, 'musicbox', 4, 'b'); const l = [28, 30, 32].map((s) => r.dummy('beetle', s)); r.run(1.5); expect(l.every((m) => m.e.flags & EF.ASLEEP)).toBe(true); });
});
describe('moneybox', () => {
  it('the magnet fetches coins alone and makes pests nearby worth more', () => { const r = rig(); r.tower(1, 'moneybox', 4, 'b'); r.s.gold = 0; const m = r.spawn('stag', 30); r.sim.w.kill(m, -1); r.run(4); expect(r.s.gold).toBeGreaterThan(28 * 1.2); });
});
describe('pins', () => {
  it('stop the road until chewed through, give some coins back, and are mended between waves', () => {
    const r = rig(); const t = r.tower(3, 'pins'); const m = r.spawn('beetle', 24, { hp: 40 }); r.run(6); expect(m.e.s).toBeLessThan(30); expect(t.t.hp).toBeLessThan(t.t.maxHp); expect(lost(m)).toBeGreaterThan(0); (r.sim as unknown as { queue: unknown[] }).queue = []; r.sim.w.kill(m, -1); r.run(0.2); expect(t.t.hp).toBe(t.t.maxHp); const q = rig(); q.tower(3, 'pins'); q.s.gold = 0; for (let i = 0; i < 12; i++) q.spawn('beetle', 22 + i * 0.5, { hp: 60 }); const ev = q.run(30); expect(ev.some((e) => e.e === 'broke')).toBe(true); expect(q.s.towers.length).toBe(0); expect(ev.filter((e) => e.e === 'coin').reduce((a, e) => a + (e.e === 'coin' ? e.value : 0), 0)).toBeGreaterThan(8);
  });
  it('flypaper slows, thorns bite', () => { const r = rig(); r.tower(3, 'pins', 4, 'b'); const m = r.spawn('beetle', 27.5, { hp: 100 }); r.run(0.5); expect(m.e.flags & EF.SLOWED).toBeTruthy(); const q = rig(); q.tower(3, 'pins', 4, 'a'); const n = q.spawn('beetle', 26, { hp: 100 }); q.run(4); expect(lost(n)).toBeGreaterThan(40); });
  it('its thorns are a blow like any other: all that makes a tower hit harder counts, no door and no shell on a line helps', () => {
    const prick = (f: (x: TowerX) => void = () => {}, who: 'pillbug' | 'knight' = 'pillbug', shell = 0, more: 'ant' | '' = ''): { dmg: number; n: number; ev: SimEvent[] } => { const r = rig(), x = r.tower(3, 'pins', 3), w = r.sim.w, m = r.dummy(who, 28); m.armour = shell; if (more) r.dummy(more, 26.5); r.run(0.2); f(x); const at = w.ev.length; damageBarricade(w, x, 1, m); const ev = w.ev.slice(at); return { dmg: ev.reduce((s, e) => s + (e.e === 'hit' && e.id === m.e.id ? e.dmg : 0), 0), n: x.temper?.n ?? -1, ev }; };
    const plain = prick().dmg; expect(plain).toBeGreaterThan(10); expect(prick((x) => { x.hard = { k: 1, t: 99 }; }).dmg).toBeCloseTo(plain * 2, 0); expect(prick((x) => { x.hit = 1.5; }).dmg).toBeCloseTo(plain * 1.5, 0);
    expect(prick(() => {}, 'pillbug', 14).dmg).toBeLessThan(plain * 0.6); expect(prick((x) => { x.line = { t: 99, far: 0 }; }, 'pillbug', 14).dmg).toBeCloseTo(plain, 0);
    const hot = prick((x) => { x.temper = { n: 2, t: 99, mul: 2, form: '', by: 0 }; }, 'pillbug', 0, 'ant'); expect(hot.dmg).toBeCloseTo(plain * 2, 0); expect(hot.n).toBe(1); expect(hot.ev.filter((e) => e.e === 'hit' && e.src === 'spark')).toHaveLength(1);   // one of Tora's blows, and it jumps on
    const door = prick(() => {}, 'knight').ev.find((e) => e.e === 'hit'); expect(door).toBeDefined(); expect(door).not.toHaveProperty('g');
  });
  it('only fit on the road', () => { const r = new Rig(flat()); r.s.gold = 999; r.cmd({ t: 'build', plot: 0, tower: 'pins' }); expect(r.s.towers.length).toBe(0); });
});

describe('the stand-in player', () => {
  /** an evening on the testbed, as far as `until` */
  const evening = (skill: typeof COMPETENT, until: (s: GameState) => boolean, o: { gold?: number; craft?: string } = {}): Rig => { const r = new Rig(flat({ startGold: o.gold ?? 900 }), { players: [player({ craft: o.craft ?? '1'.repeat(24) })] }, false), b = new Bot(r.sim.def, 0, skill, 3); for (let i = 0; i < 30 * 420 && !until(r.s) && r.s.phase !== 'victory' && r.s.phase !== 'defeat'; i++) { const c = b.think(r.s).map((cmd) => ({ slot: 0, cmd })); r.sim.step([b.input], c); } return r; };
  it('wakes one tower when the run is well under way, and no second one', () => { const r = evening(COMPETENT, () => false, { gold: 4000 }); expect(r.s.towers.filter((t) => t.level === 5)).toHaveLength(1); expect(r.s.heroes[0].woke.split(',')).toHaveLength(1); const early = evening(COMPETENT, (s) => s.wave >= 2, { gold: 4000 }); expect(early.s.towers.some((t) => t.level === 5)).toBe(false); expect(early.s.towers.some((t) => t.level === 4)).toBe(true); }, 60000);
  it('wakes nothing it has not learned to', () => { expect(evening(COMPETENT, () => false, { gold: 4000, craft: '0'.repeat(24) }).s.towers.some((t) => t.level === 5)).toBe(false); }, 60000);
  it('points its Ballistas at a boss and lets go again; the middling one never thinks of it', () => {
    const go = (skill: typeof COMPETENT): number[] => { const r = new Rig(); r.tower(1, 'watch', 3); r.tower(2, 'thimble', 2); const b = new Bot(r.sim.def, 0, skill, 3), t = r.s.towers[0], out: number[] = [], play = (sec: number): void => { for (let i = 0; i < sec * 30; i++) { const c = b.think(r.s).map((cmd) => ({ slot: 0, cmd })); r.sim.step([b.input], c); } out.push(t.mode); }; r.dummy('ant', 33); play(2); const m = r.dummy('mouse', 28); play(2); m.dead = true; play(6); for (const s of [28, 30, 31]) r.dummy('moth', s); play(6); return out; };
    expect(go(COMPETENT)).toEqual([0, 1, 0, 2]); expect(go(MEDIOCRE)).toEqual([0, 0, 0, 0]);
  });
  it('lends the element most of them are weak to, if it does something with what stands there', () => { const r = rig(), p = { ...r.tower(1, 'watch').t, type: 'pylon' as const, mode: 0, range: 8 }, s = r.s; s.nextWave = [{ enemy: 'dustbunny', count: 20, path: 0 }]; expect(lend(s, p)).toBe(2); s.nextWave = [{ enemy: 'beetle', count: 20, path: 0 }, { enemy: 'moth', count: 1, path: 0 }]; expect(lend(s, p)).toBe(0); s.nextWave[0].enemy = 'dustbunny'; r.tower(5, 'leyden'); expect(lend(s, p)).not.toBe(2); });
});
