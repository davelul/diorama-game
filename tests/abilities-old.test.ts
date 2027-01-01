/** Linnea, Saga and Rune with all four abilities: every rank, every form, every talent does what its text says (heroes.md 3.1 to 3.3, 4, 11). */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ENEMIES } from '@/content/enemies';
import { ABILITIES, abilityOf, abilityText, HEROES, TALENTS, type AbilityDef } from '@/content/heroes';
import { paceOf } from '@/content/heroes/saga';
import { shapeOf } from '@/content/shapes';
import { maxCharges, restOf } from '@/sim/cast';
import { autoAim } from '@/sim/aim';
import { foesOf, groundOf, towersOf, within } from '@/sim/foes';
import { HERO_SIM } from '@/sim/heroes';
import { dashed, dashOf } from '@/sim/heroes/dash';
import { noted } from '@/sim/heroes/rune';
import { catches } from '@/sim/heroes/saga';
import { chosen, hits, landing } from '@/sim/landing';
import { lift } from '@/sim/states';
import { jamTower } from '@/sim/towers/core';
import { EF, HF, SLOTS, type AbilitySlot, type EnemyId, type Form, type HeroId, type SimEvent } from '@/sim/types';
import type { Mob, TowerX } from '@/sim/world';
import { finite, flat, idle, player, Rig } from './sim-util';

const OLD: HeroId[] = ['linnea', 'saga', 'rune'], BOSSES = (Object.keys(ENEMIES) as EnemyId[]).filter((t) => ENEMIES[t].boss);
interface How { x?: number; z?: number; rank?: number; form?: Form; talents?: string[]; n?: number; armed?: boolean }
/** All four learnt, ready, and a weapon that keeps quiet unless it is asked for. */
function rig(who: HeroId, o: How = {}): Rig {
  const { x = 0, z = 5, rank = 2, form = 0, talents = [], n = 1, armed = false } = o, r = new Rig(flat(), { players: Array.from({ length: n }, (_, i) => player({ playerId: `p${i}`, hero: who, talents })) });
  for (const q of r.sim.w.heroes) { const h = q.h; h.x = h.px = x; h.z = h.pz = z; h.rCharge = 1; for (const s of SLOTS) { h[`${s}R`] = rank; h[`${s}F`] = form; if (s !== 'r') h[`${s}N`] = maxCharges(q, s) > 1 ? maxCharges(q, s) : 0; } if (!armed) q.cd = 1e9; } return r;
}
const quiet = (r: Rig): void => { for (const q of r.sim.w.heroes) q.cd = 1e9; };
const lost = (m: Mob): number => m.e.maxHp - m.e.hp, sum = (l: Mob[]): number => l.reduce((a, m) => a + lost(m), 0);
const of = <E extends SimEvent['e']>(ev: SimEvent[], e: E): Extract<SimEvent, { e: E }>[] => ev.filter((q) => q.e === e) as never;
const going = (r: Rig, t: EnemyId, s: number, hp = 1e6): Mob => { const m = r.spawn(t, s); m.e.hp = m.e.maxHp = hp; return m; };
const B = (r: Rig): number => HEROES[r.s.heroes[0].hero].dmg;
const form = (id: string): Form => { for (const a of Object.values(ABILITIES)) { const i = a.forms.findIndex((f) => f.id === id); if (i >= 0) return (i + 1) as Form; } throw new Error(id); };
/** a hand on the keys that points at this spot, without pressing anything */
const hand = (r: Rig, x: number, z: number): void => { for (const h of r.s.heroes) r.input[h.id] = { ...idle, atk: 0, aim: Math.atan2(x - h.x, z - h.z), dist: Math.hypot(x - h.x, z - h.z) }; };
/** a tower that lends its element and does nothing else */
const lends = (r: Rig, plot: number): TowerX => { const t = r.tower(plot, 'globe'); jamTower(r.sim.w, t, 600, 'web'); return t; };
/** a hornet has settled on this tower; seconds it is stuck from now on */
const seated = (r: Rig, t: TowerX, s = 24): Mob => { const m = going(r, 'hornet', s); for (let i = 0; i < 300 && t.t.jam !== 'sting'; i++) { r.run(1 / 30); quiet(r); } expect(t.t.jam).toBe('sting'); return m; };
const stuck = (r: Rig, t: TowerX, sec: number): number => { let n = 0; r.run(sec, () => { quiet(r); if (t.t.disabledT > 0) n++; }); return n / 30; };
/** an enemy's throw on its way to this place */
const thrown = (r: Rig, x: number, z: number, tx: number, tz: number): void => { r.sim.w.fire('web', -1, x, 1, z, null, 6, 0, 'melee', { lob: true, dir: Math.atan2(tx - x, tz - z), reach: Math.hypot(tx - x, tz - z) }); };

describe('what is written about them', () => {
  it('has a number for every gap, at every rank, in both languages', () => {
    for (const who of OLD) for (const s of SLOTS) { const a = abilityOf(who, s); for (const rank of [1, 2, 3, 4]) { const t = abilityText(a, rank); expect(`${t.en} ${t.no}`, a.id).not.toMatch(/[{}]|NaN|undefined|!/); } for (const f of a.forms) expect(`${f.name.en} ${f.name.no} ${f.desc.en} ${f.desc.no}`, f.id).not.toMatch(/[{}]|NaN|undefined|!|\u2014|\u2013/); }
    for (const [id, t] of Object.entries(TALENTS)) if (/^(linnea|saga|rune|dash)/.test(id)) { expect(`${t.name.en} ${t.name.no} ${t.desc.en} ${t.desc.no}`, id).not.toMatch(/[{}]|NaN|undefined|!|\u2014|\u2013/); expect(t.desc.en.length, id).toBeGreaterThan(10); }
  });
  it('gets better with every rank: sooner back, never weaker', () => { for (const who of OLD) for (const s of SLOTS) { const a: AbilityDef = abilityOf(who, s); for (let i = 1; i < 4; i++) { expect(a.cd[i], a.id).toBeLessThanOrEqual(a.cd[i - 1]); for (const k in a.n) expect(a.n[k][i], `${a.id} ${k}`).toBeGreaterThanOrEqual(a.n[k][i - 1]); } } });
  it('the next level at 4, 8, 16 and 20 is always one of two', () => { for (const who of OLD) for (const n of [4, 8, 16, 20]) for (const k of 'ab') expect(TALENTS[`${who}${n}${k}`], `${who}${n}${k}`).toBeTruthy(); });
});

describe('every rank hits harder than the one before', () => {
  const worth: [HeroId, AbilitySlot, number, number][] = [['linnea', 'a', 0, 0], ['linnea', 'b', 0, 0], ['linnea', 'r', 0, 0], ['saga', 'a', 0, -3], ['saga', 'b', 0, 0], ['saga', 'c', 0, 0], ['saga', 'r', 0, 0], ['rune', 'a', 0, 0], ['rune', 'b', 0, 0], ['rune', 'r', 0, 0]];
  it('with everybody standing still', () => {
    for (const [who, s, x, z] of worth) { const got: number[] = []; for (const rank of [1, 2, 3, 4]) { const r = rig(who, { rank, z: who === 'saga' ? 2.5 : 5 }), l = [29, 30, 31].map((q) => r.dummy('beetle', q)); r.cast(s, x, z); r.run(8, () => quiet(r)); got.push(sum(l)); finite(r.s); } for (let i = 1; i < 4; i++) expect(got[i], `${who} ${s} ${got.map(Math.round).join(' ')}`).toBeGreaterThan(got[i - 1] * 1.05); }
  });
  it('the mark is the one that only points', () => { const got = [1, 2, 3, 4].map((rank) => { const r = rig('linnea', { rank }), m = r.dummy('beetle', 30); r.run(0.1); r.cast('c', 0, 0); expect(m.huntT).toBeGreaterThan(0); return [m.huntK, m.huntT - r.sim.w.time]; }); for (let i = 1; i < 4; i++) { expect(got[i][0]).toBeGreaterThan(got[i - 1][0]); expect(got[i][1]).toBeGreaterThan(got[i - 1][1]); } });
});

describe('what was drawn is what is hit', () => {
  it('fifty places each, on foot and in the air', { timeout: 60000 }, () => {
    const g = new Rng(5), list: [HeroId, AbilitySlot, number][] = [['linnea', 'a', 0.3], ['linnea', 'b', 0.1], ['linnea', 'c', 0], ['saga', 'a', 1.3], ['saga', 'b', 0.2], ['rune', 'c', 0.2]];
    for (const [who, s, wait] of list) for (const fo of [0, 1, 2] as Form[]) for (let i = 0; i < 50; i++) {
      const r = rig(who, { form: fo, x: g.range(-4, 4), z: g.range(2, 6) }), h = r.s.heroes[0], l = Array.from({ length: 7 }, () => r.dummy(g.pick(['beetle', 'pillbug', 'moth', 'ant'] as EnemyId[]), g.range(24, 36))); for (const m of l) m.cc = 1; r.run(2); quiet(r); for (const m of l) m.e.hp = m.e.maxHp;
      const p = { x: h.x + g.range(-6, 6), z: g.range(-3, 3) }, id = abilityOf(who, s).id, S = shapeOf(id, fo, 2), F = foesOf(r.s, r.sim.def, 0), near = F.slice().sort((a, b) => (a.x - p.x) ** 2 + (a.z - p.z) ** 2 - (b.x - p.x) ** 2 - (b.z - p.z) ** 2)[0], mark = S.shape === 'unit' ? { id: near.id, x: near.x, z: near.z } : null, at = mark ?? p;
      const L = landing(groundOf(r.sim.def, []), h, s, fo, 2, at, mark), drawn = chosen(L, S, F.filter((f) => hits(L, S, f.x, f.z, f.r, f.air, f.low, f.id, f.path)), (f) => f).map((f) => f.id).sort((a, b) => a - b); expect(within(r.sim.w, L, S).map((m) => m.e.id).sort((a, b) => a - b), `${id} ${fo} ${i}`).toEqual(drawn);
      const go = S.shape === 'path' ? { x: L.x, z: L.z } : at; r.cmd({ t: 'cast', slot: s, x: go.x, z: go.z, ...(mark ? { id: mark.id } : {}) }); if (id === 'goldseam' && fo === 1) continue; /* hangs for five seconds, and they shuffle about */ r.run(wait); const met = l.filter((m) => (id === 'huntmark' ? m.huntT > 0 : lost(m) > 0)).map((m) => m.e.id).sort((a, b) => a - b);
      if (id === 'rootarrow') { if (fo === 1) continue; /* the thicket scratches others besides */ for (const d of drawn) expect(met, `${id} ${fo} ${i}`).toContain(d); for (const m of l) if (met.includes(m.e.id) && !drawn.includes(m.e.id)) expect(l.some((o) => drawn.includes(o.e.id) && Math.hypot(o.e.x - m.e.x, o.e.z - m.e.z) < S.first! + m.r + 0.01), 'a neighbour').toBe(true); } else if (id === 'arrowrain') { if (fo === 2) continue; /* goes along with them */ r.run(0.5); const wet = l.filter((m) => lost(m) > 0).map((m) => m.e.id); for (const m of l) if (drawn.includes(m.e.id) && Math.hypot(m.e.x - L.x, m.e.z - L.z) < L.r) expect(wet, `${id} ${fo} ${i}`).toContain(m.e.id); for (const d of wet) expect(drawn, 'nobody else').toContain(d); } else expect(met, `${id} ${fo} ${i}`).toEqual(drawn);
    }
  });
});

describe('the two rules nobody may break', () => {
  it('no ability, rank, form or talent brings anybody nearer the Hearth, Full Stop aside', { timeout: 110000 }, () => {
    // one at a time, for in a crowd the quick ones get past as soon as a slow one has been put back
    const g = new Rng(11), kinds: EnemyId[] = ['beetle', 'silverfish', 'pillbug', 'ant', 'moth', 'hawkmoth', 'centipede', 'stag', 'knight', 'mouse', 'hornet']; let met = 0;
    for (let i = 0; i < 400; i++) {
      const who = g.pick(OLD), s = g.pick(SLOTS), fo = g.int(0, 2) as Form, rank = g.int(1, 4), id = abilityOf(who, s).id; if (id === 'fullstop') continue; const talents = Object.keys(TALENTS).filter((t) => t.startsWith(who) && g.next() < 0.5), type = g.pick(kinds), s0 = 22 + g.next() * 10, dx = g.range(-3, 3), z = g.range(-4, 4), ax = g.range(-1.5, 1.5), more: AbilitySlot = s === 'c' ? 'a' : 'c';
      const run = (on: boolean): number[] => { const r = rig(who, { x: s0 - 28 + dx, z, rank, form: fo, talents }), m = going(r, type, s0), out: number[] = []; m.ab = m.ab2 = 1e9; r.run(0.7); if (on) { r.cast(s, m.e.x + ax, m.e.z); r.cast(more, m.e.x + ax, m.e.z); if (id === 'goldseam') r.cast('a', m.e.x, m.e.z); else r.run(1 / 30); } else r.run(0.1); for (let t = 0; t < 12; t++) { r.run(0.5, () => quiet(r)); out.push(m.mode === 'road' ? m.e.s : -99); } if (on && (lost(m) > 0 || m.huntT > 0)) met++; finite(r.s); return out; };
      const a = run(true), b = run(false); a.forEach((v, t) => { if (b[t] > 0) expect(v - b[t], `${i} ${id} form ${fo} rank ${rank} ${type} after ${t / 2 + 0.5} s, ${talents.join(' ')}`).toBeLessThan(0.3); });
    }
    expect(met, 'and most of them were hit').toBeGreaterThan(250);
  });
  it('bosses are never held, lifted or frozen still by any of them', { timeout: 60000 }, () => {
    for (const who of OLD) for (const s of SLOTS) for (const fo of [0, 1, 2] as Form[]) for (const t of BOSSES) {
      const r = rig(who, { rank: 4, form: fo, z: 2.5 }), m = going(r, t, 29); m.ab = m.ab2 = 1e9; m.ccN = 0; r.run(0.2); r.cast(s, m.e.x, m.e.z); let bad = ''; r.run(6, () => { quiet(r); if (m.e.held === 1 || m.e.held === 2 || m.e.held === 4) bad = `held ${m.e.held}`; if (m.e.flags & EF.FROZEN) bad = 'frozen'; }); expect(bad, `${abilityOf(who, s).id} ${fo} ${t}`).toBe('');
    }
  });
  it('four Runes who strike as often as they can do not keep a slow one for ever', () => {
    const run = (on: boolean): number => { const r = rig('rune', { rank: 4, n: 4, x: -14 }), m = going(r, 'knight', 8); m.ab = m.ab2 = 1e9; r.run(40, () => { quiet(r); r.s.heroes.forEach((h) => { h.x = m.e.x; if (on && h.cCd <= 0) r.cmd({ t: 'cast', slot: 'c', x: m.e.x, z: m.e.z }, h.id); }); }); return m.e.s - 8; }; expect(run(true)).toBeGreaterThan(run(false) * 0.3);
  });
  it('what stands for a while is up for three quarters of the time at most, whatever shortens the wait', () => {
    for (const fo of [0, 1, 2] as Form[]) for (const rank of [1, 4]) { const r = rig('linnea', { rank, form: fo, talents: ['linnea16b'] }), x = r.sim.w.heroes[0], m = r.dummy('mouse', 30); Object.assign(x.m, { q: 0.3 }); let up = 0; for (let i = 0; i < 120 * 30; i++) { r.input[0] = idle; if (x.h.cCd <= 0) r.cast('c', 0, 0); else r.run(1 / 30); quiet(r); if (m.huntT > r.sim.w.time) up++; } expect(up / (120 * 30), `form ${fo} rank ${rank}`).toBeLessThan(0.78); expect(up / (120 * 30)).toBeGreaterThan(0.3); }
  }, 60000);
});

describe('Linnea', () => {
  it('Root Arrow: the first in the way and its neighbours stay where they are', () => { const r = rig('linnea', { z: 6 }), l = [30, 30.8, 34].map((s) => going(r, 'beetle', s)); for (const m of l) m.laneT = m.e.lane = 0; r.cast('a', l[0].e.x, 0); r.run(0.3); expect(l.map((m) => m.e.held === 1)).toEqual([true, true, false]); const s = l[0].e.s; r.run(0.8); expect(l[0].e.s).toBeCloseTo(s, 2); expect(lost(l[1])).toBeLessThan(lost(l[0])); expect(lost(l[1])).toBeGreaterThan(0); r.run(2); expect(l[0].e.s).toBeGreaterThan(s + 1); });
  it('Thicket stays and scratches whoever comes later; Three Shoots are three', () => {
    const r = rig('linnea', { form: form('thicket'), z: 6 }); r.dummy('beetle', 30); r.cast('a', 0, 0); r.run(0.4); expect(r.s.zones.map((z) => z.kind)).toEqual(['thicket']); const m = going(r, 'beetle', 26.5), b = going(rig('linnea'), 'beetle', 26.5); void b; r.run(2.5); expect(lost(m)).toBeGreaterThan(0); expect(m.e.flags & EF.SLOWED || m.e.s < 32).toBeTruthy(); r.run(3); expect(r.s.zones.length).toBe(0);
    const miss = rig('linnea', { form: form('thicket'), z: 6 }); miss.cast('a', 0, 0); miss.run(0.4); expect(miss.s.zones.length, 'nobody there, nothing grows').toBe(0);
    const q = rig('linnea', { form: form('threeshoots'), z: 6 }), l = [27.5, 30, 32.5].map((s) => q.dummy('beetle', s)); q.cast('a', 0, 0); q.run(0.4); expect(l.filter((m2) => lost(m2) > 0).length).toBeGreaterThan(1);
  });
  it('Arrow Rain: Cloudburst is wider and longer, Following Rain goes along', () => {
    const go = (fo: Form): { n: number; r: number; x: number } => { const r = rig('linnea', { form: fo }); going(r, 'beetle', 30); r.cast('b', 0, 0); const z = r.s.zones[0], x0 = z.x; let n = 0; r.run(5, () => { if (r.s.zones.length) n++; }); return { n: n / 30, r: z.r, x: z.x - x0 }; }; const a = go(0), b = go(1), c = go(2); expect(Math.abs(b.n - a.n * 1.4)).toBeLessThan(0.11); expect(b.r).toBeCloseTo(a.r * 1.2, 5); expect(a.x).toBe(0); expect(c.x).toBeGreaterThan(3);
  });
  it("Hunter's Mark: everybody hits it harder, and it comes back sooner when the marked one falls in time, once", () => {
    const r = rig('linnea'), w = r.sim.w, m = r.dummy('beetle', 30, 500), h = r.s.heroes[0]; r.run(0.1); const blow = (): number => { const v = m.e.hp; w.damage(m, 50, 'bolt', -1, 99); return v - m.e.hp; }, plain = blow(); r.cast('c', 0, 0); expect(blow() / plain).toBeCloseTo(1 + ABILITIES.huntmark.n.k[1], 2); const cd = h.cCd; w.damage(m, 1e5, 'bolt', -1, 99); expect(cd - h.cCd).toBeCloseTo(h.cCdMax * 0.4, 1);
    const q = rig('linnea', { form: form('moregame') }), l = [29, 30, 31, 32].map((s) => q.dummy('beetle', s)); q.run(0.1); q.cast('c', 0, 0); expect(l.filter((o) => o.huntT > 0).length).toBe(3); expect(Math.max(...l.map((o) => o.huntK))).toBeCloseTo(0.24 * 0.65, 5); const c0 = q.s.heroes[0].cCd; for (const o of l) q.sim.w.damage(o, 1e7, 'bolt', -1, 99); expect(c0 - q.s.heroes[0].cCd, 'not three times').toBeCloseTo(q.s.heroes[0].cCdMax * 0.4, 1);
  });
  it('the mark stays with one at a time', () => { const r = rig('linnea'), a = r.dummy('beetle', 28), b = r.dummy('beetle', 34), h = r.s.heroes[0]; r.run(0.1); r.cast('c', a.e.x, 0); expect(a.huntT).toBeGreaterThan(0); h.cCd = 0; r.cast('c', b.e.x, 0); r.run(0.1); expect(a.huntT).toBeLessThanOrEqual(r.sim.w.time); expect(b.huntT).toBeGreaterThan(r.sim.w.time); });
  it('No Way Back: the next arrow ends it, and a boss feels one of them very clearly', () => {
    const r = rig('linnea', { form: form('nowayback'), armed: true }), m = r.dummy('pillbug', 30, 1e6); r.run(0.1); r.cast('c', 0, 0); r.run(1.5); expect(m.dead).toBe(false); m.e.hp = 1e6 * 0.17; r.run(1.5); expect(m.dead).toBe(true);
    const q = rig('linnea', { form: form('nowayback'), armed: true }), b = q.dummy('mouse', 30, 1e6); q.run(0.1); q.cast('c', 0, 0); b.e.hp = 1e6 * 0.17; const ev = q.run(5), hit = of(ev, 'hit').filter((e) => e.id === b.e.id).map((e) => e.dmg).sort((x, y) => y - x); expect(b.dead).toBe(false); expect(hit[0]).toBeGreaterThan(hit[2] * 1.5);
  });
  it('by hand, Arrow Rain falls ten times, and fourteen with Cloudburst', () => {
    for (const fo of [0, 1] as Form[]) for (const rank of [1, 2, 3, 4]) { const r = rig('linnea', { rank, form: fo }), m = r.dummy('beetle', 30); m.armour = 0; hand(r, 0, 0); r.run(0.1); r.cast('b', 0, 0); r.run(5, () => quiet(r)); expect(lost(m) / B(r) / ABILITIES.arrowrain.n.mul[rank - 1], `form ${fo} rank ${rank}`).toBeCloseTo(fo ? 14 : 10, 1); }
  });
  it('by hand, the stag runs down whoever was drawn, and nobody who flies over it', () => {
    for (const t of ['beetle', 'pillbug', 'mouse', 'moth', 'bats', 'wyvern', 'balloon', 'hawkmoth'] as EnemyId[]) for (const up of [false, true]) {
      const r = rig('linnea', { z: 9 }), m = r.dummy(t, 40); hand(r, 10, 0); r.run(0.3, () => quiet(r)); const S = shapeOf('hunt', 0, 2), L = landing(groundOf(r.sim.def, []), r.s.heroes[0], 'r', 0, 2, { x: 10, z: 0 }, null); r.cast('r', 10, 0); let passed = false; if (up && !ENEMIES[t].boss) r.run(1, () => { if (!passed && r.s.soldiers[0]?.x < m.e.x + 4) { passed = true; lift(r.sim.w, m, 1, 0, 0); } });
      const f = foesOf(r.s, r.sim.def, 0).find((q) => q.id === m.e.id)!, drawn = hits(L, S, f.x, f.z, f.r, f.air, f.low, f.id, f.path); r.run(4, () => quiet(r)); expect(lost(m) > 0, `${t} ${up ? 'thrown up' : ''}`).toBe(drawn);
    }
  });
  it('Riderless: a hornet on a tower beside the road has to go as well', () => { const r = rig('linnea', { z: 20, talents: ['linnea20b'] }), t = r.tower(1, 'watch'); seated(r, t); expect(stuck(r, t, 1), 'so far nobody has come').toBeCloseTo(1, 1); r.cast('r', 0, 0); r.run(2.5, () => quiet(r)); expect(stuck(r, t, 3)).toBe(0); });
  it('The Wild Hunt: one stag, or three of half the strength; Rime Riders freeze and crack', () => {
    const go = (fo: Form): { n: number; m: Mob; froze: boolean; b: number } => { const r = rig('linnea', { form: fo, z: 20 }), m = r.dummy('beetle', 30); r.cast('r', 0, 0); const n = r.s.soldiers.filter((s) => s.kind === 'stag').length; let froze = false, b = 0; r.run(5, () => { froze ||= !!(m.e.flags & EF.FROZEN); b = Math.max(b, m.brittle); }); return { n, m, froze, b }; };
    const a = go(0), b = go(1), c = go(2); expect([a.n, b.n, c.n]).toEqual([1, 3, 1]); expect(lost(a.m)).toBeGreaterThan(HEROES.linnea.dmg * 8); expect(a.froze).toBe(false); expect(c.froze).toBe(true); expect(c.b).toBeCloseTo(0.6);
  });
  it('by hand, the first arrow after a dash is a steady one', () => {
    const go = (dash: boolean): number => { const r = rig('linnea', { armed: true, z: 6 }); r.input[0] = { ...idle, atk: 2, aim: Math.PI, dist: 6 }; r.dummy('beetle', 30); const x = r.sim.w.heroes[0]; r.run(0.7); if (dash) { r.input[0].mx = 1; r.cmd({ t: 'dash' }); r.run(0.25); } r.input[0].mx = 0.2; let rate = 0; const before = x.h.shotT; for (let i = 0; i < 40 && x.h.shotT === before; i++) { r.run(1 / 30); rate = x.h.shotPeriod; } return rate; }; expect(go(true)).toBeLessThan(go(false));
  });
  it('talents', () => {
    const pierce = (t: string[]): number => { const r = rig('linnea', { armed: true, talents: t, x: -5, z: 0 }), l = [27, 29].map((s) => r.dummy('beetle', s)); r.run(3); return l.filter((m) => lost(m) > 0).length; }; expect(pierce([])).toBe(1); expect(pierce(['linnea4a'])).toBe(2);
    const walk = (t: string[]): number => { const r = rig('linnea', { armed: true, talents: t }); r.dummy('beetle', 30); let n = 0; r.run(6, () => { r.input[0].mx = Math.sin(r.s.time * 3); }); void n; n = of(r.ev, 'shot').length; return n; }; expect(walk(['linnea4b'])).toBeGreaterThan(walk([]));
    const two = rig('linnea', { talents: ['linnea8a'] }), x = two.sim.w.heroes[0]; expect(x.h.bN).toBe(2); two.cast('b', 0, 0); two.cast('b', 3, 0); expect(two.s.zones.length).toBe(2); expect(restOf(two.sim.w, x, 'b').rest).toBeCloseTo((restOf(two.sim.w, rig('linnea').sim.w.heroes[0], 'b').rest * 4) / 3, 5);
    const heal = (t: string[]): number => { const r = rig('linnea', { talents: t, z: 6 }), m = r.spawn('mold', 30, { hp: 1000 }), o = r.dummy('beetle', 32); m.laneT = m.e.lane = 0; o.e.hp = 1e6 - 3000; m.ab = 0.6; r.cast('a', m.e.x, 0); const v = o.e.hp; r.run(1.3); return o.e.hp - v; }; expect(heal([])).toBeGreaterThan(0); expect(heal(['linnea8b'])).toBeLessThanOrEqual(0);
    const jump = (near: boolean): { cd: number; on: boolean } => { const r = rig('linnea', { talents: ['linnea16a'] }), w = r.sim.w, h = r.s.heroes[0], m = r.dummy('beetle', 30), weak = near ? r.dummy('beetle', 32, 10) : null, big = near ? r.dummy('pillbug', 34, 900) : null; r.run(0.1); r.cast('c', m.e.x, 0); const left = m.huntT, cd = h.cCd; w.damage(m, 1e7, 'bolt', -1, 99); if (big) { expect(big.huntT).toBeCloseTo(left, 5); expect(weak!.huntT).toBeLessThan(w.time); } return { cd: cd - h.cCd, on: !!big && big.huntT > w.time }; };
    expect(jump(true)).toEqual({ cd: 0, on: true }); expect(jump(false).cd).toBeGreaterThan(3);
    const pay = (t: string[]): number => { const r = rig('linnea', { talents: t }), m = r.dummy('beetle', 30); r.sim.w.extraLeft = 40; r.run(0.1); r.cast('c', 0, 0); r.sim.w.damage(m, 1e7, 'bolt', -1, 99); return r.s.pickups.reduce((a, p) => a + p.value, 0); }; expect(pay(['linnea16b']) - pay([])).toBeCloseTo(4, 0);
    const back = (t: string[]): number => { const r = rig('linnea', { talents: t, z: 20 }), m = r.dummy('beetle', 30); r.cast('r', 0, 0); r.run(9); return of(r.ev, 'hit').filter((e) => e.id === m.e.id).length; }; expect(back([])).toBe(1); expect(back(['linnea20a'])).toBe(2);
    const loose = (t: string[]): [string, number] => { const r = rig('linnea', { talents: t, z: 20 }), q = r.tower(1, 'watch'); quiet(r); jamTower(r.sim.w, q, 60, 'web'); r.sim.w.pickup('coin', 4, 3, 1, 0); r.cast('r', 0, 0); r.run(4); return [q.t.jam, r.s.pickups.filter((p) => p.to < 0).length]; }; expect(loose([])[0]).toBe('web'); const L = loose(['linnea20b']); expect(L[0]).toBe(''); expect(L[1]).toBe(0);
  });
});

describe('Saga', () => {
  it('Gold Seam carries what the nearest tower carries, and her third stroke breaks a mark', () => {
    const r = rig('saga', { z: 0, x: -2 }), m = r.dummy('beetle', 30); lends(r, 6); quiet(r); r.run(1, () => quiet(r)); expect(m.e.mark, 'not from the tower itself').toBe(0); r.cast('a', 3, 0); r.run(0.3); expect(m.e.mark).toBe(2); const n = rig('saga', { z: 0, x: -2 }), o = n.dummy('beetle', 30); n.cast('a', 3, 0); n.run(0.3); expect(o.e.mark).toBe(0);
    const chop = (mark: boolean): number => { const q = rig('saga', { armed: true, z: 2 }), b = q.dummy('beetle', 30); let best = 0; q.run(1.7, () => { if (mark && q.s.heroes[0].step === 3 && !b.e.mark) { b.e.mark = 1; b.markT = q.sim.w.time + 5; } for (const e of of(q.ev, 'hit')) void e; }); for (const e of of(q.ev, 'hit')) if (!e.crit) best = Math.max(best, e.dmg); return best; }; expect(chop(true) / chop(false)).toBeCloseTo(1.6, 1);
  });
  it('the one Gold Seam was drawn to is hit, even if it has walked on a little by then, but not if it is gone', () => {
    const go = (ahead: number): number => { const r = rig('saga', { x: -3, z: 2.2 }), m = r.dummy('beetle', 30); r.run(0.1); r.cmd({ t: 'cast', slot: 'a', x: 1.5, z: 1.6, id: m.e.id }); m.e.s = 31.5 + ahead; r.run(0.5); return lost(m); }; expect(go(0)).toBeGreaterThan(0); expect(go(3)).toBe(0);
  });
  it('the forms of Gold Seam, by choice', () => {
    const go = (fo: Form): { z: number; cd: number; l: Mob[] } => { const r = rig('saga', { form: fo, x: -3, z: 0 }), l = [28.5, 30, 31].map((s) => r.dummy('beetle', s)); r.cast('a', 2, 0); r.run(1.6); return { z: r.s.zones.length, cd: r.s.heroes[0].aCd, l }; }; const a = go(0), b = go(1), c = go(2); expect([a.z, b.z, c.z]).toEqual([0, 1, 0]); expect(a.cd - c.cd).toBeCloseTo(2.7, 1); expect(sum(a.l)).toBeGreaterThan(sum(b.l));
  });
  it('Skyward Cut: up they go, and she with them, and down they come', () => {
    const r = rig('saga', { z: 2.5 }), x = r.sim.w.heroes[0], l = [29.5, 30.5].map((s) => r.dummy('beetle', s)), behind = r.dummy('beetle', 30, 1e6); behind.e.z = 99; let up = 0, high = 0; r.cast('b', 0, 0); r.run(1.4, () => { quiet(r); if (x.up > 0) up++; high = Math.max(high, l[0].e.alt); }); expect(up / 30).toBeCloseTo(0.9, 1); expect(high).toBeGreaterThan(2); const b = B(r); for (const m of l) expect(lost(m)).toBeGreaterThan(b * 1.5); expect(l[0].e.alt).toBe(0);
  });
  it('Once More strikes again up there; whoever lands on Hard Ground hits the others, twice at most', () => {
    const go = (fo: Form): { s: number; stun: boolean; swings: number } => { const r = rig('saga', { form: fo, z: 2 }), l = [29.2, 29.6, 30, 30.4, 30.8].map((s) => r.dummy('beetle', s)); let stun = false, swings = 0; r.cast('b', 0, 0); r.run(2.4, () => { quiet(r); stun ||= l.some((m) => !!(m.e.flags & EF.STUNNED)); swings += of(r.sim.w.ev as SimEvent[], 'swing').length; }); return { s: sum(l), stun, swings }; }; const a = go(0), b = go(1), c = go(2); expect(b.s).toBeGreaterThan(a.s * 1.2); expect(c.s).toBeGreaterThan(a.s * 1.3); expect(c.stun).toBe(true); expect(c.s - a.s, 'five of them, two blows each at most').toBeLessThanOrEqual(5 * 2 * 1.3 * HEROES.saga.dmg * 1.05);
  });
  it('walks as paceOf says, tick by tick: a guest goes by it before the host has said anything', () => {
    for (const slot of SLOTS) for (const fo of [0, 1, 2] as Form[]) for (const rank of [1, 2, 3, 4]) {
      const r = rig('saga', { rank, form: fo, z: 20 }), h = r.s.heroes[0]; r.run(0.1); const full = h.speed, P = paceOf(abilityOf('saga', slot).id, fo, rank), got: number[] = []; r.cmd({ t: 'cast', slot, x: 0, z: 14 }); for (let i = 0; i < 240; i++) { r.run(i ? 1 / 30 : 0); got.push(h.speed / full); }
      const off = got.flatMap((v, i) => (Math.abs(v - 1) > 1e-6 ? [i] : [])), what = `${slot} form ${fo} rank ${rank}`; if (!P) { expect(off, what).toEqual([]); continue; }
      for (const i of off) expect(got[i], what).toBeCloseTo(P.k, 6); expect(Math.abs(off[0] - P.wait * 30), what).toBeLessThanOrEqual(1); expect(off[off.length - 1] - off[0] + 1, 'in one piece').toBe(off.length); expect(Math.abs(off.length - P.dur * 30), what).toBeLessThanOrEqual(2);
    }
  });
  it('goes up for as long as the text says, at every rank', () => {
    for (const rank of [1, 2, 3, 4]) { const r = rig('saga', { rank, z: 2.5 }), m = r.dummy('beetle', 30), said = Number(/up for ([\d.]+) seconds?/.exec(abilityText(ABILITIES.risingcut, rank).en)![1]); let up = 0; r.cast('b', 0, 0); r.run(2, () => { quiet(r); if (m.e.held === 2) up++; }); expect(Math.abs(up / 30 - said), `rank ${rank}`).toBeLessThan(0.05); if (rank !== 3) expect(said).toBe([0.8, 0.9, 1, 1.2][rank - 1]); else expect(Math.abs(said - 1), 'a tenth too long until abilityText can say one second').toBeLessThan(0.11); }
  });
  it('four Sagas with every rest at its floor do not juggle one for ever', { timeout: 60000 }, () => {
    for (const t of ['beetle', 'knight'] as EnemyId[]) { const run = (on: boolean): { m: Mob; up: number; most: number } => { const r = rig('saga', { rank: 4, form: form('oncemore'), n: 4 }), m = going(r, t, 6), w = r.sim.w; let up = 0, now = 0, most = 0; for (const q of w.heroes) q.m.q *= 0.5; m.ab = m.ab2 = 1e9; r.run(40, () => { quiet(r); for (const q of w.heroes) { q.h.x = q.h.px = m.e.x + 1.5; q.h.z = q.h.pz = 0.5; } const h = r.s.heroes.find((q) => q.bCd <= 0); if (on && h && m.liftT - w.time < 0.25) r.cmd({ t: 'cast', slot: 'b', x: m.e.x, z: m.e.z }, h.id); if (m.e.held === 2) most = Math.max(most, ++now); else now = 0; if (m.e.held === 2) up++; }); return { m, up: up / 1200, most: most / 30 }; }, a = run(true), b = run(false); expect(a.up, t).toBeGreaterThan(0.15); expect(a.up, t).toBeLessThan(0.5); expect(a.most, t).toBeLessThan(1.7 * 2.7); expect(a.m.e.s - 6, t).toBeGreaterThan((Math.min(b.m.e.s, 58) - 6) * 0.3); }
  });
  it('a hornet that sits on a tower near her has to go at once, and nobody settles there while she protects it', () => {
    const go = (fo: Form): { r: Rig; t: TowerX } => { const r = rig('saga', { z: 7, rank: 4, form: fo, x: 3.8 }), t = r.tower(1, 'watch'); seated(r, t); r.cast('c', 3.8, 0); return { r, t }; }; const a = go(0); expect([a.t.t.jam, a.t.t.disabledT]).toEqual(['', 0]); expect(stuck(a.r, a.t, 5)).toBe(0);
    const b = go(form('inherlee')); b.r.run(1.8, () => quiet(b.r)); const late = going(b.r, 'hornet', 26); expect(stuck(b.r, b.t, 7.5), 'eight seconds').toBe(0); expect(late.dead).toBe(false);
  });
  it('Answer in Kind: what is on its way never arrives, and comes back with interest', () => {
    const go = (n: number, fo: Form = 0, rank = 2): { m: Mob; back: Mob; jam: string; r: Rig; none: number } => { const r = rig('saga', { form: fo, rank, z: 3 }), t = r.tower(1, 'musicbox'), m = r.dummy('beetle', 30), back = r.dummy('moth', 33); back.e.z = 7; quiet(r); jamTower(r.sim.w, t, 60, 'web'); expect(t.t.jam).toBe('web'); r.cast('c', 0, -4); expect(t.t.jam, 'loose at once').toBe(''); expect(r.s.heroes[0].flags & HF.CATCHING).toBeTruthy(); for (let i = 0; i < n; i++) thrown(r, 3, 3, 0, 4); let none = 0; r.run(1.1, () => { quiet(r); none += r.s.projectiles.filter((p) => p.owner < 0).length; }); const mid = lost(m); expect(mid).toBe(0); r.run(0.6, () => quiet(r)); return { m, back, jam: t.t.jam, r, none }; };
    const a = go(0), b = go(3), c = go(9), d = go(20), k = B(a.r); expect(lost(a.m)).toBeGreaterThan(k * 2); expect((lost(b.m) - lost(a.m)) / k).toBeCloseTo(2.4, 0); expect(lost(d.m), 'six at most').toBeCloseTo(lost(c.m), 0); expect(b.jam).toBe(''); expect(b.r.s.heroes[0].flags & HF.CATCHING).toBe(0); expect(lost(a.back)).toBe(0); expect(lost(go(0, 1).back), 'all round').toBeGreaterThan(0); expect(go(0, 0, 4).m.e.hp).toBeLessThan(a.m.e.hp);
  });
  it('whoever touches the blade is stunned, she walks slowly and does not strike', () => { const r = rig('saga', { z: 0.5, armed: true }), m = r.dummy('beetle', 30), far = r.dummy('beetle', 33), v = r.s.heroes[0].speed; r.cast('c', 0, -4); r.run(0.5); expect(m.e.flags & EF.STUNNED).toBeTruthy(); expect(far.e.flags & EF.STUNNED).toBe(0); expect(r.s.heroes[0].speed).toBeCloseTo(v * 0.45, 1); expect(of(r.ev, 'swing').length).toBe(0); });
  it('what comes without flying is caught at the tower', () => { const r = rig('saga', { z: 3 }), t = r.tower(1, 'watch'); expect(catches(r.sim.w, t)).toBe(false); r.cast('c', 0, -4); expect(catches(r.sim.w, t)).toBe(true); const far = r.tower(0, 'watch'); expect(catches(r.sim.w, far)).toBe(false); });
  it('In Her Lee: towers nearby reach further and cannot be jammed, and afterwards everything is as it was', () => {
    const r = rig('saga', { z: 3, form: form('inherlee'), n: 2 }), t = r.tower(1, 'watch'); r.run(0.2); const was = t.range, seen = t.t.range; r.cast('c', 0, -4); r.cmd({ t: 'cast', slot: 'c', x: 0, z: -4 }, 1); r.run(1.6); expect(t.range / was, 'two of her are not more than one').toBeCloseTo(1.2, 5); expect(t.t.range).toBeGreaterThan(seen); jamTower(r.sim.w, t, 5, 'web'); expect(t.t.jam).toBe(''); r.cmd({ t: 'upgrade', plot: 1 }); r.run(8); const clean = rig('saga', { z: 3 }), u = clean.tower(1, 'watch', t.t.level); clean.run(0.2); expect(t.range).toBeCloseTo(u.range, 5); jamTower(r.sim.w, t, 5, 'web'); expect(t.t.jam).toBe('web');
  });
  it('by hand, she comes out of a dash with the heavy stroke', () => { const r = rig('saga', { armed: true, z: 5 }); r.dummy('beetle', 30); r.input[0] = { ...idle, atk: 2, aim: Math.PI, dist: 3 }; r.input[0].mz = -1; r.cmd({ t: 'dash' }); r.input[0].mz = 0; r.run(0.6); expect(of(r.ev, 'swing')[0]?.step).toBe(3); });
  it('talents', () => {
    const swings = (t: string[]): { steps: number[]; reach: number; hit: number } => { const r = rig('saga', { armed: true, talents: t, z: 2 }), far = r.dummy('beetle', 30); r.dummy('beetle', 30); far.e.z = -2.6; r.run(3); const s = of(r.ev, 'swing'); return { steps: s.map((e) => e.step), reach: s[0].reach, hit: lost(far) }; }; const n = swings([]), beat = swings(['saga4a']), arm = swings(['saga4b']); expect(n.steps).not.toContain(4); expect(beat.steps).toContain(4); expect(beat.hit).toBeGreaterThan(n.hit); expect(arm.reach / n.reach).toBeCloseTo(1.15, 2);
    const wide = (off: number): number => { const q = rig('saga', { armed: true, talents: ['saga4a'], x: -5, z: -0.5 }), near = q.dummy('beetle', 27), o = q.dummy('beetle', 29.5); near.laneT = near.e.lane = -0.5; o.laneT = o.e.lane = off - 0.5; q.run(3); expect(o.e.z).toBeCloseTo(off - 0.5, 1); return lost(o); }, { r: body } = rig('saga').dummy('beetle', 30); expect(wide(1 + body - 0.1), 'a step to each side').toBeGreaterThan(0); expect(wide(1 + body + 0.12)).toBe(0);
    const r = rig('saga', { talents: ['saga8a'], x: -3, z: 0 }), h = r.s.heroes[0], m = r.dummy('beetle', 30); r.cast('a', 2, 0); r.run(0.3); expect(h.again).toBe(1); const v = lost(m); r.cast('a', 9, 9); r.run(0.4); expect(Math.hypot(h.x + 3, h.z)).toBeLessThan(0.1); expect(lost(m)).toBeGreaterThan(v); expect(r.s.zones.filter((z) => z.kind === 'seam').length).toBe(2); expect(h.again).toBe(0); r.run(2); expect(r.s.zones.length).toBe(0);
    const road = (t: string[]): number => { const q = rig('saga', { talents: t, x: -3, z: 0, form: 1 }), o = q.s.heroes[0]; q.cast('a', 2, 0); q.run(0.6); o.x = o.px = 0; o.z = o.pz = 2; q.input[0].mz = -1; q.cmd({ t: 'dash' }); q.run(0.3); return o.dashCd; }; expect(road([])).toBeGreaterThan(1); expect(road(['saga8b'])).toBe(0);
    const c = rig('saga', { talents: ['saga16a'], z: 3 }); c.s.heroes[0].rCharge = 0; c.cast('c', 0, -4); const c0 = c.s.heroes[0].rCharge; for (let i = 0; i < 12; i++) thrown(c, 1, 3, 0, 4); c.run(0.3); expect(c.s.heroes[0].rCharge - c0).toBeCloseTo(0.12, 1);
    const air = (t: string[]): number => { const q = rig('saga', { talents: t, z: 2 }), o = q.dummy('beetle', 30); q.cast('b', 0, 0); q.run(0.5); const a = lost(o); q.sim.w.damage(o, 100, 'bolt', -1, 99); return lost(o) - a; }; expect(air(['saga16b']) / air([])).toBeCloseTo(1.2, 2);
    const pull = (t: string[]): number[] => { const q = rig('saga', { talents: t, z: 1 }), l = [28, 32.5].map((s) => q.dummy('beetle', s)), s0 = l.map((o) => o.e.s); q.cast('r', 0, 0); q.run(2, () => { for (const o of l) { o.slow = 1; } quiet(q); }); return l.map((o, i) => o.e.s - s0[i]); }; const p0 = pull([]), p = pull(['saga20a']); expect(p[1]).toBeLessThan(p0[1] - 1); expect(p[0], 'never nearer the Hearth').toBeCloseTo(p0[0], 1);
    const whole = (t: string[]): number[] => { const q = rig('saga', { talents: t, z: 2 }), o = q.s.heroes[0]; o.aCd = o.bCd = o.cCd = 15; q.cast('r', 0, 0); q.run(4); return [o.aCd, o.bCd, o.cCd]; }; expect(whole([]).every((v2) => v2 > 8)).toBe(true); expect(whole(['saga20b'])).toEqual([0, 0, 0]);
  });
});

describe('Rune', () => {
  it('Draw the Line: nobody on foot gets past it while it is there, and then everybody', () => {
    const r = rig('rune', { z: 5 }), m = going(r, 'beetle', 27), fly = going(r, 'moth', 27), b = going(r, 'mouse', 27); b.ab = b.ab2 = 1e9; r.cast('a', 0, 0); r.run(0.3); const z = r.s.zones.find((q) => q.kind === 'inkline')!; expect(z).toBeTruthy(); let over = false; r.run(1.9, () => { quiet(r); over ||= m.e.x > z.x; }); expect(over).toBe(false); expect(lost(m) / B(r), 'once, when it is touched').toBeGreaterThan(0.7); expect(lost(m) / B(r)).toBeLessThan(1.4); expect(m.e.flags & EF.INKED).toBeTruthy(); expect(fly.e.x).toBeGreaterThan(m.e.x + 1); r.run(1.6, () => quiet(r)); expect(m.e.x).toBeGreaterThan(z.x + 0.5); expect(lost(fly)).toBe(0);
  });
  it('a boss steps over it slowly, heavy ones break through half way, diggers go under, and nobody stands before lines for ever', () => {
    const when = (t: EnemyId, n = 1): number => { const r = rig('rune', { rank: 4 }), m = going(r, t, 28.5); m.ab = m.ab2 = 1e9; let k = 0; for (let i = 0; i < n; i++) { r.s.heroes[0].aCd = 0; r.cast('a', 0, 0); } while (m.e.x < 1 && k < 400) { r.run(1 / 30); quiet(r); k++; if (n > 1 && k % 60 === 0) { r.s.heroes[0].aCd = 0; r.cast('a', 0, 0); } } return (k / 30) * m.base; };
    const plain = when('beetle'), heavy = when('stag') / ENEMIES.stag.speed, boss = when('mouse') / ENEMIES.mouse.speed; expect(plain / ENEMIES.beetle.speed).toBeGreaterThan(3); expect(heavy - 2.5 / ENEMIES.stag.speed).toBeLessThan(2.2); expect(boss - 2.5 / ENEMIES.mouse.speed).toBeLessThan(1.5); expect(when('beetle', 9) / ENEMIES.beetle.speed, 'three seconds in eight').toBeLessThan(8);
  });
  it('two lines on one spot hold no shorter than one, and not longer than three seconds either', () => {
    const go = (n: number, rank: number, apart = 0): number => { const r = rig('rune', { n, rank }), m = going(r, 'beetle', 28.6); let held = 0, k = 0, last = m.e.s; r.run(0.1); for (let i = 0; i < 300; i++) { quiet(r); if (k < n && i >= k * apart * 30) r.cmd({ t: 'cast', slot: 'a', x: 0, z: 0 }, k++); else r.run(1 / 30); if (Math.abs(m.e.s - last) < 0.005) held++; last = m.e.s; } return held / 30; };
    for (const rank of [2, 4]) { const one = go(1, rank); expect(one).toBeGreaterThan(1.9); for (const n of [2, 4]) for (const apart of [0, 0.5]) { const v = go(n, rank, apart); expect(v, `${n} of rank ${rank}`).toBeGreaterThan(one - 0.05); expect(v, `${n} of rank ${rank}`).toBeLessThan(3.1); } }
  });
  it('Double Line has a second one behind it; Wet Ink bursts and pushes back', () => {
    const r = rig('rune', { form: form('doubleline') }); r.cast('a', 0, 0); r.run(0.3); expect(r.s.zones.length).toBe(1); r.run(0.5); expect(r.s.zones.length).toBe(2); const [a, b] = r.s.zones; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(3.2, 1);
    const go = (fo: Form): { m: Mob; s: number } => { const q = rig('rune', { form: fo }), m = going(q, 'beetle', 27.5); q.cast('a', 0, 0); q.run(2.1, () => quiet(q)); const s = m.e.s; q.run(0.35, () => quiet(q)); return { m, s: m.e.s - s }; }; const n = go(0), w = go(2); expect(lost(w.m)).toBeGreaterThan(lost(n.m) + HEROES.rune.dmg * 1.5); expect(w.s).toBeLessThan(n.s);
  });
  it('Full Stop marks with what it borrowed when it closes', () => { const r = rig('rune', { z: 5 }), m = r.dummy('beetle', 30); lends(r, 6); quiet(r); r.cast('b', 0, 0); r.run(1.5); expect(m.e.mark).toBe(0); r.run(1.2); expect(m.e.mark).toBe(2); });
  it('Ellipsis and Exclamation Mark, by choice', () => { const r = rig('rune', { form: form('ellipsis') }); r.cast('b', 0, 0); r.run(1.3); expect(r.s.zones.length).toBe(3); const go = (fo: Form): { d: number; st: boolean } => { const q = rig('rune', { form: fo }), m = q.dummy('beetle', 30); let st = false; q.cast('b', 0, 0); q.run(3, () => { st ||= !!(m.e.flags & EF.STUNNED); }); return { d: lost(m), st }; }; const a = go(0), b = go(2); expect(b.d / a.d).toBeCloseTo(1.4, 1); expect([a.st, b.st]).toEqual([false, true]); });
  it('the ink of a fallen one carries its mark along', () => { const r = rig('rune', { armed: true }), m = r.dummy('beetle', 30), o = r.dummy('beetle', 31.2), w = r.sim.w; r.run(1.5); quiet(r); r.run(1); m.e.mark = 1; m.markT = w.time + 5; expect(o.e.mark).toBe(0); m.inkT = w.time + 2; w.damage(m, 1e7, 'bolt', -1, 99); r.run(0.3); expect(o.e.mark).toBe(1); });
  it('Strike That: back to where they were so many seconds ago', () => {
    for (const rank of [1, 2, 3, 4]) { const r = rig('rune', { rank }), m = going(r, 'beetle', 20), f = going(r, 'moth', 18), t = ABILITIES.strikeout.n.t[rank - 1]; r.run(4); const s = m.e.s, sf = f.e.s, v = m.base; r.s.heroes[0].x = m.e.x; r.cast('c', m.e.x, 0); r.run(1, () => quiet(r)); expect((s + v * 1.1 - m.e.s) / (v * t), `rank ${rank}`).toBeGreaterThan(0.85); expect((s + v * 1.1 - m.e.s) / (v * t), `rank ${rank}, and a moment to get there`).toBeLessThan(1.35); if (Math.abs(f.e.x - r.s.heroes[0].x) < 3) expect(f.e.s).toBeLessThan(sf + f.base); expect(m.e.flags & EF.INKED).toBeTruthy(); }
    const r = rig('rune', { x: -28 }), m = going(r, 'beetle', 3); r.run(1); r.cast('c', m.e.x, 0); r.run(1); expect(m.e.s, 'to the mouth of its gate').toBeGreaterThanOrEqual(m.path.gate);
    const still = rig('rune'), d = still.dummy('beetle', 30); still.run(4); still.cast('c', 0, 0); still.run(1); expect(d.e.s, 'nobody goes back who has not come').toBeCloseTo(30, 1);
  });
  /** off the road: a hornet on its way to a tower or back from it, a thief on its way to coins. Where it has been, tick by tick */
  const astray = (what: string, o: How): { r: Rig; m: Mob; was: { x: number; z: number }[] } => {
    const r = rig('rune', { z: 20, ...o }), w = r.sim.w, [mode, t] = what.split(' ') as ['raid' | 'return', EnemyId]; r.run(0.2); if (t === 'hornet') r.tower(1, 'watch'); const m = going(r, t, t === 'hornet' ? 8 : 14), was: { x: number; z: number }[] = [], step = (): void => { r.run(1 / 30); quiet(r); was.push({ x: m.e.x, z: m.e.z }); }; if (t === 'earwig') w.dropCoins(8, 4, 30, 0.1);
    for (let i = 0; i < 900 && m.mode !== 'raid'; i++) step(); if (mode === 'return') { for (let i = 0; i < 90; i++) step(); m.timer = 0; for (let i = 0; i < 90 && m.mode !== 'return'; i++) step(); } for (let i = 0; i < 20; i++) step(); expect(m.mode).toBe(mode); return { r, m, was };
  };
  it('Strike That: one that is off its road goes back to where it was, too', () => {
    for (const what of ['raid hornet', 'return hornet', 'raid earwig']) for (const rank of [1, 2, 4]) { const { r, m, was } = astray(what, { rank }), h = r.s.heroes[0], t = ABILITIES.strikeout.n.t[rank - 1], then = was[was.length - 1 - Math.round((t - 0.1) * 30)]; h.x = h.px = m.e.x; h.z = h.pz = 6; r.cast('c', m.e.x, m.e.z); let best = 99; r.run(0.7, () => { quiet(r); best = Math.min(best, Math.hypot(m.e.x - then.x, m.e.z - then.z)); }); expect(best, `${what} rank ${rank}`).toBeLessThan(0.75); }
  });
  it('Page One: whatever it was at, it starts over from its gate, and nobody is thrown off the island', () => {
    for (const what of ['raid hornet', 'return hornet', 'raid earwig']) { const { r, m } = astray(what, { form: form('pageone'), rank: 3 }), h = r.s.heroes[0], mouth = m.path.at(m.path.gate + m.r), s = m.e.s; h.x = h.px = m.e.x; h.z = h.pz = 6; r.cast('c', m.e.x, m.e.z); let out = 0, best = 99, low = 99; r.run(1, () => { quiet(r); out = Math.max(out, Math.abs(m.e.z) - 6); best = Math.min(best, Math.hypot(m.e.x - mouth.x, m.e.z - mouth.z)); if (m.mode === 'road') low = Math.min(low, m.e.s); }); expect(s).toBeGreaterThan(15); expect(best, what).toBeLessThan(0.6); expect(low, what).toBeLessThan(m.path.gate + 1.5); expect(out, what).toBe(0); expect(m.mode).toBe('road'); }
  });
  it('a Rune who was away does not know where they were meanwhile', () => {
    for (const away of [1, 5, 15]) for (const wait of [0.1, 1, 3.8]) { const r = rig('rune', { n: 2, rank: 2 }), m = going(r, 'stag', 4), h = r.s.heroes[0]; r.sim.removePlayer(1); m.base = 1; m.ab = 1e9; r.run(5, () => quiet(r)); r.sim.restorePlayer(1); r.sim.removePlayer(0); r.sim.removePlayer(1); r.run(away); r.sim.restorePlayer(0); r.run(wait, () => quiet(r)); h.x = h.px = m.e.x; h.z = h.pz = 4; h.cCd = 0; const s = m.e.s; r.cast('c', m.e.x, 0); r.run(0.6, () => quiet(r)); const back = s + 19 / 30 - m.e.s; expect(back, `${away} s away, ${wait} s back`).toBeLessThan(Math.min(2.5, wait) + 0.45); expect(back).toBeGreaterThan(Math.min(2.5, wait) - 0.3); }
  });
  it('Page One sends the strongest home, no boss; And Again does it twice', () => {
    const r = rig('rune', { form: form('pageone'), x: 8 }), big = going(r, 'pillbug', 34, 5000), small = going(r, 'beetle', 34, 100), boss = going(r, 'mouse', 34, 9000); boss.ab = boss.ab2 = 1e9; r.run(0.6); r.s.heroes[0].x = big.e.x; let low = 99; r.cast('c', (big.e.x + small.e.x) / 2, 0); r.run(4, () => { quiet(r); low = Math.min(low, big.e.s); }); expect(low).toBeLessThan(big.path.gate + 2); expect(small.e.s).toBeGreaterThan(30); expect(boss.e.s).toBeGreaterThan(30); expect(restOf(r.sim.w, r.sim.w.heroes[0], 'c').rest).toBeCloseTo(restOf(r.sim.w, rig('rune').sim.w.heroes[0], 'c').rest + 4, 1);
    const go = (fo: Form): number => { const q = rig('rune', { form: fo }), m = going(q, 'beetle', 22); q.run(4); q.s.heroes[0].x = m.e.x; q.cast('c', m.e.x, 0); q.run(4, () => quiet(q)); return m.e.s; }, a = go(0), b = go(2); expect(a - b).toBeGreaterThan(1.2);
  });
  it('The Last Chapter: pools, or harder and once more', () => {
    const go = (fo: Form): { signs: number; pools: number; d: number } => { const r = rig('rune', { form: fo, z: 6 }), m = r.dummy('beetle', 30); let pools = 0; r.cast('r', 0, 0); const ev: SimEvent[] = []; r.run(6, () => { quiet(r); pools = Math.max(pools, r.s.zones.filter((z) => z.kind === 'ink').length); ev.push(); }); return { signs: of(r.ev, 'sign').length, pools, d: lost(m) }; }; const a = go(0), b = go(1), c = go(2); expect(a.pools).toBe(0); expect(b.pools).toBeGreaterThan(3); expect(c.d / a.d).toBeCloseTo(1.35, 1); expect(c.signs).toBe(a.signs);
  });
  it('talents', () => {
    const drop = (t: string[]): number => { const r = rig('rune', { armed: true, talents: t, z: 4 }), m = r.dummy('beetle', 30), o = r.dummy('beetle', 31.9); void m; r.run(6); return lost(o); }; expect(drop(['rune4a'])).toBeGreaterThan(drop([]));
    const r4 = rig('rune', { talents: ['rune4b'] }), m4 = r4.dummy('beetle', 30), w4 = r4.sim.w; expect(noted(w4, m4)).toBe(1); m4.inkT = w4.time + 1; m4.inkBy = 0; expect(noted(w4, m4)).toBeCloseTo(1.07);
    const bold = (t: string[]): number => { const r = rig('rune', { talents: t }), f = going(r, 'moth', 26); r.cast('a', 0, 0); r.run(3, () => quiet(r)); return f.e.s; }; expect(bold(['rune8a'])).toBeLessThan(bold([]) - 1);
    const comma = (t: string[]): [number, number] => { const r = rig('rune', { talents: t }); r.cast('b', 0, 0); const cd = r.s.heroes[0].bCd; r.run(0.4); return [cd, r.s.zones[0].r]; }; const c0 = comma([]), c1 = comma(['rune8b']); expect(c1[0] / c0[0]).toBeCloseTo(0.75, 2); expect(c1[1] / c0[1]).toBeCloseTo(0.85, 5);
    const sore = (t: string[]): [number, number] => { const r = rig('rune', { talents: t }), m = r.dummy('beetle', 30, 1000); m.e.shield = 1e5; r.cast('c', 0, 0); r.run(0.3); const sh = m.e.shield; m.e.shield = 0; m.e.hp = 500; r.run(0.1); m.e.hp = 900; r.run(0.1); return [sh, m.e.hp]; }; expect(sore([])[0]).toBeGreaterThan(9e4); expect(sore([])[1]).toBeCloseTo(900, 0); expect(sore(['rune16a'])[0]).toBe(0); expect(sore(['rune16a'])[1]).toBeLessThanOrEqual(500);
    const wait = (t: string[]): number[] => { const r = rig('rune', { talents: t, n: 2, z: 1 }), [h, o] = r.s.heroes; h.aCd = o.aCd = o.cCd = 8; r.cast('c', 0, 0); return [h.aCd, o.aCd, o.cCd, h.cCd]; }; const w0 = wait([]), w1 = wait(['rune16b']); for (let i = 0; i < 3; i++) expect(w1[i] / w0[i]).toBeCloseTo(0.75, 1); expect(w1[3], 'not his own').toBeCloseTo(w0[3], 5);
    const foot = (t: string[]): number => { const r = rig('rune', { talents: t, z: 6 }); r.input[0] = { ...idle, atk: 0, aim: Math.PI, dist: 5 }; for (const s of [29, 30, 31]) r.dummy('beetle', s, 1e5); const far = r.dummy('pillbug', 4, 1e6); r.cast('r', 0, 0); r.run(6, () => quiet(r)); return lost(far) / HEROES.rune.dmg; }; expect(foot([])).toBe(0); expect(foot(['rune20a'])).toBeGreaterThan(8);
    const wasp = rig('rune', { talents: ['rune20b'], z: 6 }), seat = wasp.tower(1, 'watch'); seated(wasp, seat); wasp.dummy('beetle', 30).e.z = 2; wasp.cast('r', 0, 0); wasp.run(1.5, () => quiet(wasp)); going(wasp, 'hornet', 20); expect(stuck(wasp, seat, 12), 'nothing can jam it, hornets neither').toBe(0);
    const ded = (t: string[]): [string, string] => { const r = rig('rune', { talents: t, z: 6 }), q = r.tower(1, 'watch'); r.dummy('beetle', 30).e.z = 2; quiet(r); jamTower(r.sim.w, q, 60, 'web'); r.cast('r', 0, 0); r.run(5, () => quiet(r)); const was = q.t.jam; if (!was) jamTower(r.sim.w, q, 60, 'web'); return [was, q.t.jam]; }; expect(ded([])).toEqual(['web', 'web']); expect(ded(['rune20b'])).toEqual(['', '']);
  });
});

describe('the dash and its three talents', () => {
  it('a third further; two in store; open hands', () => {
    expect(dashOf('linnea', ['dash12a']).dist / dashOf('linnea', []).dist).toBeCloseTo(4 / 3, 1); const two = dashOf('rune', ['dash12b']), one = dashOf('rune', []); expect([one.n, two.n]).toEqual([1, 2]); expect(two.cd / one.cd).toBeCloseTo(1.2, 5);
    const go = (t: string[]): number => { const r = rig('linnea', { talents: t, x: -12, z: 12 }), h = r.s.heroes[0]; r.input[0].mx = 1; const x = h.x; r.cmd({ t: 'dash' }); r.input[0].mx = 0; r.run(0.4); return h.x - x; }; expect(go(['dash12a']) / go([])).toBeGreaterThan(1.2);
    const r = rig('linnea', { talents: ['dash12b'], x: -12, z: 12 }); r.run(0.1); r.input[0].mx = 1; let n = 0; for (let i = 0; i < 20; i++) n += of(r.cmd({ t: 'dash' }), 'dash').length; expect(n).toBe(2);
    const o = rig('linnea', { talents: ['dash12c'] }), t = o.tower(1, 'watch'), w = o.sim.w; jamTower(w, t, 60, 'web'); w.pickup('coin', 3, 6, 2, 0); dashed(w, w.heroes[0], 'end'); expect(t.t.jam).toBe(''); expect(o.s.pickups.every((p) => p.to === 0)).toBe(true);
    const q = rig('linnea', { talents: ['dash12c'], x: 2, z: 5 }), u = q.tower(1, 'watch'); seated(q, u); dashed(q.sim.w, q.sim.w.heroes[0], 'end'); expect(stuck(q, u, 4), 'whoever sat on it is gone').toBe(0);
  });
});

describe('the cards of round three that held a form', () => {
  it('still do, in a run that was saved with them', () => { const r = rig('rune'); r.s.heroes[0].charms.push('ellipsis'); r.cast('b', 0, 0); r.run(1.3); expect(r.s.zones.length).toBe(3); const s = rig('saga', { x: -3, z: 0 }); s.s.heroes[0].charms.push('goldwire'); s.cast('a', 2, 0); s.run(2); expect(s.s.zones.length).toBe(1); const l = rig('linnea', { z: 20 }); l.s.heroes[0].charms.push('herd'); l.cast('r', 0, 0); expect(l.s.soldiers.length).toBe(3); });
});

describe('bots and chance', () => {
  it('the same seed gives the same fight, tick by tick', () => {
    const run = (): string => { let out = ''; for (const who of OLD) { const r = rig(who, { rank: 3, form: 1, armed: true, n: 2, talents: Object.keys(TALENTS).filter((t) => t.startsWith(who) && t.endsWith('a')) }), g = new Rng(3); for (let i = 0; i < 12; i++) going(r, g.pick(['beetle', 'moth', 'ant', 'pillbug'] as EnemyId[]), 10 + i * 1.5, 300); for (let i = 0; i < 20; i++) { r.cmd({ t: 'cast', slot: SLOTS[i % 4], x: g.range(-5, 5), z: g.range(-2, 2) }, i % 2); r.run(0.5); } out += JSON.stringify([r.s.enemies.map((e) => [e.id, e.hp, e.s, e.x, e.z]), r.s.gold, r.s.heroes.map((h) => [h.x, h.z, h.rCharge])]); } return out; }; expect(run()).toBe(run());
  });
  it('bots know when it is worth it', () => {
    const ask = (r: Rig, slot: AbilitySlot): boolean => { r.run(0.1); const h = r.s.heroes[0], at = autoAim(foesOf(r.s, r.sim.def, 0), towersOf(r.s), groundOf(r.sim.def, []), h, slot); return !!HERO_SIM[h.hero].bot?.[slot]?.(r.s, h, at, r.sim.def); };
    const line = (n: number, t: boolean): boolean => { const r = rig('rune', { x: 2, z: 3 }); if (t) r.tower(5, 'watch'); for (let i = 0; i < n; i++) r.dummy('beetle', 31 - i * 0.8); return ask(r, 'a'); }; expect([line(3, true), line(1, true), line(3, false)]).toEqual([true, false, false]);
    const strike = (s: number, n: number): boolean => { const r = rig('rune', { x: s - 30, z: 3 }); for (let i = 0; i < n; i++) r.dummy('beetle', s + i * 0.6); return ask(r, 'c'); }; expect([strike(44, 3), strike(44, 1), strike(20, 3), strike(55, 1)]).toEqual([true, false, false, true]);
    const up = (t: EnemyId, n: number): boolean => { const r = rig('saga', { z: 2 }); for (let i = 0; i < n; i++) r.dummy(t, 29.5 + i * 0.5); return ask(r, 'b'); }; expect([up('beetle', 4), up('beetle', 1), up('moth', 1)]).toEqual([true, false, true]);
    const back = (what: '' | 'jam' | 'shots'): boolean => { const r = rig('saga', { z: 3 }), t = r.tower(1, 'musicbox'); if (what === 'jam') jamTower(r.sim.w, t, 9, 'web'); if (what === 'shots') for (let i = 0; i < 2; i++) thrown(r, 4, 4, -4, 4); return ask(r, 'c'); }; expect([back(''), back('jam'), back('shots')]).toEqual([false, true, true]);
    const mark = (t: EnemyId, hp: number): boolean => { const r = rig('linnea'); r.dummy(t, 30, hp); return ask(r, 'c'); }; expect([mark('beetle', 30), mark('beetle', 400), mark('mouse', 100)]).toEqual([false, true, true]);
  });
  it('every one of them has rules for all four slots', () => { for (const who of OLD) for (const s of SLOTS) expect(HERO_SIM[who].cast[s], `${who} ${s}`).toBeTruthy(); });
});
