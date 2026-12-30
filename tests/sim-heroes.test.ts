import { describe, expect, it } from 'vitest';
import { CHARM_IDS, CHARMS } from '@/content/charms';
import { HEROES } from '@/content/heroes';
import { PERK_IDS, PERKS, perksCost } from '@/content/workbench';
import { applyRun, CABINET, emptyProfile, summarise } from '@/content/progress';
import { Nav } from '@/sim/nav';
import { EF, HERO_IDS, type HeroId } from '@/sim/types';
import { flat, Rig } from './sim-util';

const lost = (m: { e: { hp: number; maxHp: number } }): number => m.e.maxHp - m.e.hp;
const at = (hero: HeroId): Rig => { const r = new Rig(flat(), { hero }); const h = r.s.heroes[0]; h.x = h.px = 0; h.z = h.pz = hero === 'saga' ? 2.4 : 5; return r; };   // a sword wants to be closer

describe('weapons', () => {
  it('shoot by themselves, and faster when standing still', () => {
    for (const hero of HERO_IDS) { const r = at(hero); const m = r.dummy('beetle', 30); r.run(4); expect(lost(m), hero).toBeGreaterThan(HEROES[hero].dmg * 2); } const a = at('linnea'), b = at('linnea'); const m = a.dummy('beetle', 30), n = b.dummy('beetle', 30); let k = 0; a.run(6); b.run(6, () => { b.input[0].mx = Math.floor(k++ / 20) % 2 ? 0.5 : -0.5; }); expect(a.s.heroes[0].flags & 1).toBeTruthy(); expect(lost(m)).toBeGreaterThan(lost(n) * 1.1);
  });
  it('hit running targets', () => { for (const hero of HERO_IDS.filter((h) => h !== 'saga')) { const r = at(hero); const m = r.spawn('silverfish', 22, { hp: 200 }); r.run(3); expect(lost(m), hero).toBeGreaterThan((3 / HEROES[hero].period) * HEROES[hero].dmg * 0.5); } });
  it('obey a focused target', () => { const r = at('linnea'); const near = r.dummy('beetle', 30), far = r.dummy('beetle', 36); r.input[0].focus = far.e.id; r.run(3); expect(lost(near)).toBe(0); expect(lost(far)).toBeGreaterThan(0); });
  it('bolts pierce, embers burn, needles bounce', () => { const t = at('tinn'); t.s.heroes[0].x = -8; t.s.heroes[0].z = 0; const l = [25, 27, 29].map((s) => t.dummy('silverfish', s)); t.run(3); expect(l.filter((m) => lost(m) > 0).length).toBeGreaterThan(1); const f = at('flint'), m = f.dummy('beetle', 30); f.run(1.5); expect(m.e.flags & EF.BURNING).toBeTruthy(); const n = at('naal'); const q = [30, 33, 36].map((s) => n.dummy('beetle', s)); n.run(2); expect(q.every((x) => lost(x) > 0)).toBe(true); });
});
describe('abilities', () => {
  it('q and r do something for everyone, then rest', () => {
    for (const hero of HERO_IDS) { const r = at(hero); r.s.lampHp = 50; const l = [27, 29, 30, 31, 33].map((s) => r.dummy('beetle', s)); r.cmd({ t: 'q', x: 0, z: 0 }); expect(r.s.heroes[0].qCd, hero).toBeGreaterThan(2); r.run(3); expect(l.reduce((a, m) => a + lost(m), 0), hero).toBeGreaterThan(20); r.cmd({ t: 'cheat', what: 'ult' }); const before = l.reduce((a, m) => a + lost(m), 0); const ev = r.cmd({ t: 'r', x: 0, z: 0 }); expect(ev.some((e) => e.e === 'r'), hero).toBe(true); r.run(10); expect(r.s.heroes[0].rCharge).toBeLessThan(0.5); if (hero === 'naal') expect(r.s.lampHp).toBeGreaterThan(50); else expect(l.reduce((a, m) => a + lost(m), 0), hero).toBeGreaterThan(before + 100); }
  });
  it('dash moves and rests', () => { const r = at('linnea'); const h = r.s.heroes[0]; r.input[0].mz = 1; r.cmd({ t: 'dash' }); expect(h.dashT).toBeGreaterThan(0); const z = h.z; r.run(0.4); expect(h.z).toBeGreaterThan(z + 1.5); const ev = r.cmd({ t: 'dash' }); expect(ev.some((e) => e.e === 'dash')).toBe(false); });
});
describe('movement', () => {
  it('slides along walls, stays on the slab, never enters a collider', () => { const r = new Rig(flat({ colliders: [{ c: [5, 14], r: 2 }] })); const h = r.s.heroes[0]; r.input[0].mx = 1; r.input[0].mz = 0.15; r.run(6, () => { expect(Math.hypot(h.x - 5, h.z - 14)).toBeGreaterThan(2); }); expect(h.x).toBeGreaterThan(20); expect(h.x).toBeLessThanOrEqual(30); });
});
describe('charms', { timeout: 60000 }, () => {
  it('every one can be taken to its limit, with every hero, without breaking anything', () => {
    for (const id of CHARM_IDS) { const c = CHARMS[id]; const hero = c.heroes?.[0] ?? 'linnea'; const r = at(hero); for (let i = 0; i < c.max; i++) r.cmd({ t: 'cheat', what: `charm:${id}` }); expect(r.s.heroes[0].charms.length, id).toBe(c.max); r.spawn('beetle', 28, { hp: 20 }); r.spawn('moth', 26, { hp: 20 }); r.tower(1, 'watch'); let k = 0; r.run(5, () => { r.input[0].mx = Math.sin(k++ * 0.05); }); r.cmd({ t: 'dash' }); r.run(1); expect(Number.isFinite(r.s.heroes[0].x + r.s.heroes[0].damage + r.s.gold), id).toBe(true); }
  });
  it('do what the label says', () => {
    const base = (id: string, n = 1): number => { const r = at('linnea'); for (let i = 0; i < n; i++) r.cmd({ t: 'cheat', what: `charm:${id}` }); const m = r.dummy('beetle', 30); r.run(12); return lost(m); }; const none = base('deeppockets'); for (const id of ['waxstring', 'brasstip', 'steadyhand', 'fulldraw', 'sulphurtip', 'sparehands', 'papercrane']) expect(base(id), id).toBeGreaterThan(none * 1.03);
    const r = at('linnea'); r.cmd({ t: 'cheat', what: 'charm:splitquill' }); const l = [27, 30, 33].map((s) => r.dummy('beetle', s)); r.run(3); expect(l.filter((m) => lost(m) > 0).length).toBeGreaterThan(1);
  });
});
describe('profile', () => {
  it('perks exist, cost something and point at each other', () => { for (const id of PERK_IDS) { const p = PERKS[id]; expect(p.cost).toBeGreaterThan(0); if (p.requires) expect(PERKS[p.requires]).toBeTruthy(); } expect(perksCost(PERK_IDS)).toBeGreaterThan(40); });
  it('a won run gives stars, the next diorama and new tools; a worse one takes nothing away', () => {
    const r = new Rig(flat({ id: 'cove' }), { levelId: 'cove' } as never, false); r.s.levelId = 'cove'; r.cmd({ t: 'cheat', what: 'win' }); const a = applyRun(emptyProfile(), summarise(r.s)); expect(a.gains.newStars).toBe(3); expect(a.gains.levels).toContain(CABINET[1]); const b = applyRun(a.profile, { ...summarise(r.s), stars: 1 }); expect(b.gains.newStars).toBe(0); expect(b.profile.levels.cove!.stars.proper).toBe(3);
  });
});
describe('finding the way', () => {
  it('goes around ledges thinner than the grid, and coins never land beyond them', () => {
    // a 0.24 u diagonal ledge, open at both ends, that slips between cell centres
    const ledge = (x: number, z: number): boolean => Math.abs(x - z * 1.13 - 0.07) < 0.18 && Math.abs(x + z) < 14; const def = flat({ blocked: ledge, spawn: { x: -6, z: 6 } }), nav = new Nav(def); expect(nav.reachable(-6, 6, 6, -6)).toBe(true);
    for (const [gx, gz] of [[6, -6], [3, -2], [9, 5]] as const) { const r = new Rig(def, {}), h = r.s.heroes[0]; h.x = h.px = -6; h.z = h.pz = 6; r.run(12, () => { const d = nav.dir(h.x, h.z, gx, gz); r.input[0].mx = d.d > 0.4 ? d.x : 0; r.input[0].mz = d.d > 0.4 ? d.z : 0; }); expect(Math.hypot(h.x - gx, h.z - gz), `${gx},${gz}`).toBeLessThan(1); }
    const pen = flat({ blocked: (x, z) => Math.abs(Math.hypot(x - 10, z - 14) - 4) < 0.2 }), shut = new Nav(pen); expect(shut.walkable(10, 14)).toBe(false); const q = shut.snap(10, 14); expect(Math.hypot(q.x - 10, q.z - 14)).toBeGreaterThan(4);
  });
});
