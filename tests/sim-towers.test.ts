import { describe, expect, it } from 'vitest';
import { TOWERS, towerStats } from '@/content/towers';
import { EF, TOWER_IDS } from '@/sim/types';
import { RULES } from '@/content/rules';
import { flat, Rig } from './sim-util';

const rig = (day = 0.25): Rig => { const r = new Rig().noHero(); r.cmd({ t: 'cheat', what: 'day', v: day }); (r.sim as unknown as { dayFix: number }).dayFix = day; return r; };
const lost = (m: { e: { hp: number; maxHp: number } }): number => m.e.maxHp - m.e.hp;

describe('every tower', () => {
  it('has three levels and two branches that improve on what came before', () => {
    for (const id of TOWER_IDS) { const d = TOWERS[id]; expect(d.levels.length).toBe(3); expect(d.levels[1].cost).toBeGreaterThan(0); for (const b of ['a', 'b'] as const) { const s = towerStats(id, 4, b); if (id !== 'leyden' && id !== 'watch') expect(s.range).toBeGreaterThanOrEqual(towerStats(id, 1).range); } }
  });
  it('shoots further from a high plot', () => { const r = rig(); expect(r.tower(4, 'watch').t.range).toBeGreaterThan(r.tower(1, 'watch').t.range * 1.15); });
  it('does nothing while jammed, and works again faster with a hero beside it', () => {
    const r = rig(); const t = r.tower(1, 'watch'), m = r.dummy('beetle', 30); t.t.disabledT = 4; r.run(1); expect(lost(m)).toBe(0); expect(t.t.disabledT).toBeCloseTo(3, 1); r.run(5); expect(lost(m)).toBeGreaterThan(20); const q = new Rig(); const u = q.tower(1, 'watch'); q.s.heroes[0].x = 0; q.s.heroes[0].z = 6; u.t.disabledT = 4; q.run(1); expect(u.t.disabledT).toBeCloseTo(1, 1);
  });
});
describe('watch', () => {
  it('leads a moving target and hits pests in the air', () => { for (const type of ['silverfish', 'moth'] as const) { const r = rig(); r.tower(1, 'watch'); const m = r.spawn(type, 20, { hp: 50 }); r.run(4); const shots = 4 / 0.8; expect(lost(m)).toBeGreaterThan(shots * 10 * 0.6); } });
  it('marksman picks the biggest and pierces shells; pincushion sprays', () => {
    const r = rig(); r.tower(1, 'watch', 4, 'a'); const small = r.dummy('beetle', 33, 1000), big = r.dummy('stag', 20, 5000); r.run(4); expect(lost(big)).toBeGreaterThan(100); expect(lost(small)).toBeLessThan(lost(big)); const q = rig(); q.tower(1, 'watch', 4, 'b'); const l = [28, 29, 30, 31, 32].map((s) => q.dummy('beetle', s)); q.run(3); expect(l.filter((m) => lost(m) > 0).length).toBeGreaterThanOrEqual(3);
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
  it('smoke goes through shells, strongest dose only', () => { const r = rig(); r.tower(1, 'lavender'); r.tower(5, 'lavender'); const m = r.dummy('stag', 32); r.run(6); expect(lost(m)).toBeGreaterThan(25); expect(lost(m)).toBeLessThan(TOWERS.lavender.levels[0].dps! * 6 * 1.1); });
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
  it('only fit on the road', () => { const r = new Rig(flat()); r.s.gold = 999; r.cmd({ t: 'build', plot: 0, tower: 'pins' }); expect(r.s.towers.length).toBe(0); });
});
