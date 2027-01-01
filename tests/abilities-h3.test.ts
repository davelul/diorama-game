/** Embla with Glo, Ylva with Grim and Ravn with his copies: every rank, every form, every talent does what its text says (heroes.md 3.8 to 3.10, 4, 11), and where a companion goes is the same on both sides of the line. */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ENEMIES } from '@/content/enemies';
import { ABILITIES, abilityOf, abilityText, HEROES, TALENTS, type AbilityDef } from '@/content/heroes';
import { GRIM } from '@/content/heroes/ylva';
import { shapeOf } from '@/content/shapes';
import { BitReader, BitWriter } from '@/net/bits';
import { buildFrame, diffState, entity, frameToState, newLives, readFrame, writeFrame } from '@/net/codec';
import { quantInput } from '@/net/protocol';
import { HEROES as HERO_TABLE, pack, TABLES } from '@/net/schema';
import { maxCharges } from '@/sim/cast';
import { mark } from '@/sim/elements';
import { foesOf, groundOf, within } from '@/sim/foes';
import { HERO_SIM } from '@/sim/heroes';
import { chosen, hits, landing } from '@/sim/landing';
import { startDash, stepHeroMotion } from '@/sim/move';
import { PET, petStep } from '@/sim/pets';
import { jamTower } from '@/sim/towers/core';
import { EF, elCode, HF, SLOTS, TICK, type AbilitySlot, type EnemyId, type Form, type Hero, type HeroId, type MoveInput, type SimEvent } from '@/sim/types';
import type { HeroX, Mob, TowerX } from '@/sim/world';
import { finite, flat, idle, player, Rig } from './sim-util';

const NEW: HeroId[] = ['embla', 'ylva', 'ravn'], BOSSES = (Object.keys(ENEMIES) as EnemyId[]).filter((t) => ENEMIES[t].boss);
interface How { x?: number; z?: number; rank?: number; form?: Form; talents?: string[]; charms?: string[]; n?: number; armed?: boolean }
/** All four learnt, ready, and a weapon that keeps quiet unless it is asked for. */
function rig(who: HeroId, o: How = {}): Rig {
  const { x = 0, z = 5, rank = 2, form = 0, talents = [], charms = [], n = 1, armed = false } = o, r = new Rig(flat(), { players: Array.from({ length: n }, (_, i) => player({ playerId: `p${i}`, hero: who, talents })) });
  for (const q of r.sim.w.heroes) { const h = q.h; h.x = h.px = h.petX = x; h.z = h.pz = h.petZ = z; h.rCharge = 1; h.charms.push(...charms); for (const s of SLOTS) { h[`${s}R`] = rank; h[`${s}F`] = form; if (s !== 'r') h[`${s}N`] = maxCharges(q, s) > 1 ? maxCharges(q, s) : 0; } if (!armed) q.cd = 1e9; q.m.crit = 0; } return r;
}
const quiet = (r: Rig): void => { for (const q of r.sim.w.heroes) q.cd = 1e9; };
const lost = (m: Mob): number => m.e.maxHp - m.e.hp, sum = (l: Mob[]): number => l.reduce((a, m) => a + lost(m), 0);
const of = <E extends SimEvent['e']>(ev: SimEvent[], e: E): Extract<SimEvent, { e: E }>[] => ev.filter((q) => q.e === e) as never;
const going = (r: Rig, t: EnemyId, s: number, hp = 1e6): Mob => { const m = r.spawn(t, s); m.e.hp = m.e.maxHp = hp; m.armour = 0; return m; };
const still = (r: Rig, t: EnemyId, s: number, hp = 1e6): Mob => { const m = r.dummy(t, s, hp); m.armour = 0; return m; };
const B = (r: Rig): number => HEROES[r.s.heroes[0].hero].dmg, me = (r: Rig): Hero => r.s.heroes[0], X = (r: Rig): HeroX => r.sim.w.heroes[0];
const form = (id: string): Form => { for (const a of Object.values(ABILITIES)) { const i = a.forms.findIndex((f) => f.id === id); if (i >= 0) return (i + 1) as Form; } throw new Error(id); };
/** the hand points at this spot, and presses or does not */
const hand = (r: Rig, x: number, z: number, atk: MoveInput['atk'] = 1): void => { for (const h of r.s.heroes) r.input[h.id] = { ...idle, atk, aim: Math.atan2(x - h.x, z - h.z), dist: Math.hypot(x - h.x, z - h.z) }; };
/** a tower that is there for its element and does nothing else */
const lends = (r: Rig, plot: number): TowerX => { const t = r.tower(plot, 'globe'); jamTower(r.sim.w, t, 600, 'web'); return t; };
/** so many blows of this kind it takes */
const blows = (ev: SimEvent[], m: Mob, src: string): number[] => of(ev, 'hit').filter((e) => e.id === m.e.id && e.src === src).map((e) => e.dmg);
const FROST = elCode('frost'), FIRE = elCode('fire'), STORM = elCode('storm'), WILD = elCode('wild');

describe('what is written about them', () => {
  it('has a number for every gap, at every rank, in both languages', () => {
    for (const who of NEW) { expect(HEROES[who].soon, who).toBeFalsy(); for (const s of SLOTS) { const a = abilityOf(who, s); for (const rank of [1, 2, 3, 4]) { const t = abilityText(a, rank); expect(`${t.en} ${t.no}`, a.id).not.toMatch(/[{}]|NaN|undefined|!|\u2014|\u2013/); } expect(a.forms.length).toBe(2); for (const f of a.forms) expect(`${f.name.en} ${f.name.no} ${f.desc.en} ${f.desc.no}`, f.id).not.toMatch(/[{}]|NaN|undefined|!|\u2014|\u2013/); } }
    let n = 0; for (const [id, t] of Object.entries(TALENTS)) if (/^(embla|ylva|ravn)/.test(id)) { n++; expect(`${t.name.en} ${t.name.no} ${t.desc.en} ${t.desc.no}`, id).not.toMatch(/[{}]|NaN|undefined|!|\u2014|\u2013/); } expect(n).toBe(24);
  });
  it('gets better with every rank: sooner back, never weaker', () => { for (const who of NEW) for (const s of SLOTS) { const a: AbilityDef = abilityOf(who, s); for (let i = 1; i < 4; i++) { expect(a.cd[i], a.id).toBeLessThanOrEqual(a.cd[i - 1]); for (const k in a.n) expect(a.n[k][i], `${a.id} ${k}`).toBeGreaterThanOrEqual(a.n[k][i - 1]); } } });
});

describe('every rank hits harder than the one before', () => {
  it('with everybody standing still', () => {
    for (const [who, s, z, sec] of [['embla', 'a', 5, 3], ['embla', 'b', 5, 3], ['embla', 'r', 3, 20], ['ylva', 'a', 5, 2], ['ylva', 'b', 5, 6], ['ylva', 'r', 5, 9], ['ravn', 'b', 5, 2], ['ravn', 'r', 5, 12]] as [HeroId, AbilitySlot, number, number][]) {
      const got: number[] = []; for (const rank of [1, 2, 3, 4]) { const weapon = who === 'ravn' && s === 'r', r = rig(who, { rank, z, armed: weapon }), l = [29, 30, 31].map((q) => still(r, 'beetle', q)); hand(r, 0, 0, weapon ? 2 : 1); r.cast(s, 0, 0); r.run(sec, () => { if (!weapon) quiet(r); }); got.push(sum(l)); finite(r.s); } for (let i = 1; i < 4; i++) expect(got[i], `${who} ${s} ${got.map(Math.round).join(' ')}`).toBeGreaterThan(got[i - 1] * 1.05);
    }
  });
});

describe('Embla and Glo', () => {
  it('Glo flies to where the hand points, no further than its leash, and bites what is near itself and not near her', () => {
    const r = rig('embla', { armed: true, z: 6 }), m = still(r, 'beetle', 36), by = still(r, 'beetle', 29); hand(r, 6, 0, 2); const t0 = r.s.time; let at = 0; r.run(3, () => { if (!at && lost(m) > 0) at = r.s.time - t0; }); expect(at, 'it had to fly there first').toBeGreaterThan(0.35); expect(at).toBeLessThan(1); expect(lost(by), 'who stands nearer to her is left alone').toBe(0); expect(Math.hypot(me(r).petX - 6, me(r).petZ)).toBeLessThan(0.1); expect(me(r).petS).toBe(PET.attacks);
    hand(r, 30, 6, 2); r.run(3); expect(Math.hypot(me(r).petX - me(r).x, me(r).petZ - me(r).z)).toBeCloseTo(me(r).range, 1); hand(r, 6, 0, 1); r.run(1.5); expect([me(r).petX, me(r).petZ, me(r).petS]).toEqual([me(r).x, me(r).z, PET.home]);
  });
  it('bites twice a second, and only bites count as attacks', () => { const r = rig('embla', { armed: true, z: 4 }), m = still(r, 'beetle', 30); hand(r, 0, 0, 2); r.run(1); const a = X(r).attacks, ev = r.run(4); expect(X(r).attacks - a).toBe(8); expect(blows(ev, m, 'bite').length).toBe(8); });
  it('by itself it goes after the one she has chosen, and comes home when there is nobody', () => { const r = rig('embla', { armed: true, z: 5 }), m = still(r, 'beetle', 33, 400); r.run(2); expect(lost(m)).toBeGreaterThan(20); expect(Math.hypot(me(r).petX - m.e.x, me(r).petZ - m.e.z)).toBeLessThan(0.2); m.dead = true; m.e.hp = 0; r.run(1.5); expect(me(r).petS).toBe(0); expect(me(r).petX).toBe(me(r).x); });
  it('what it has swallowed is what it bites with: burning, frost, one more, no healing', () => {
    const go = (plot: number | null, hurt = false): { r: Rig; m: Mob; n: Mob } => { const r = rig('embla', { armed: true, z: 4, x: 0 }); void plot; const m = still(r, 'beetle', 30), n = still(r, 'beetle', 32.4); if (hurt) m.e.hp -= 1e5; return { r, m, n }; };
    for (const el of [0, FROST, STORM, WILD]) {
      const { r, m, n } = go(null), M = X(r); hand(r, 0, 0, 1); quiet(r); if (el) { mark(r.sim.w, m, el, -1, null); r.cast('c', 0, 0); r.run(0.7); quiet(r); expect(me(r).petEl).toBe(el); m.markT = -1; m.e.mark = 0; } M.cd = 0; const h0 = lost(n); hand(r, 0, 0, 2); r.run(1.6);
      expect(m.burnT > r.s.time, `burns with ${el}`).toBe(!el); expect(!!(m.e.flags & EF.SLOWED), `slow with ${el}`).toBe(el === FROST); expect(lost(n) - h0 > 1, `goes on with ${el}`).toBe(el === STORM); expect(m.e.mark).toBe(el || FIRE);
      if (el === WILD) { const hp = (m.e.hp -= 1000); r.run(0.1); m.e.hp += 500; r.run(0.1); expect(m.e.hp).toBeLessThanOrEqual(hp); }
    }
  });
  it('Fetch: up, back along the road, and down; a boss only bleeds', () => {
    const r = rig('embla'), m = going(r, 'beetle', 32), s0 = m.e.s; r.cast('a', m.e.x, 0); let air = 0, high = false; r.run(2.5, () => { quiet(r); if (m.e.held === 2) { air++; high ||= m.e.alt > 1.5; } }); expect(high).toBe(true); expect(air / 30).toBeGreaterThan(0.45); expect(air / 30).toBeLessThan(0.95); const n = abilityOf('embla', 'a').n; expect(lost(m)).toBeGreaterThan(B(r) * (n.bite[1] + n.drop[1]) * 0.9); expect(s0 - m.e.s).toBeGreaterThan(n.back[1] - 1.5 * m.base - 1); expect(me(r).petS).toBeLessThan(2);
    const far = (t: EnemyId, o: { elite?: boolean } = {}): number => { const q = rig('embla'), e = q.spawn(t, 30, o); e.e.hp = e.e.maxHp = 1e6; e.base = 0; e.ab = e.ab2 = 1e9; q.cast('a', e.e.x, 0); q.run(2, () => quiet(q)); return 30 - e.e.s; }; expect(far('beetle')).toBeCloseTo(n.back[1], 0); expect(far('beetle', { elite: true }) / far('beetle')).toBeCloseTo(0.6, 1); expect(far('stag'), 'a heavy one').toBeCloseTo(n.back[1] * 0.45, 0);
    const b = rig('embla'), e = b.dummy('mouse', 30); e.armour = 0; b.cast('a', 0, 0); b.run(1.5, () => quiet(b)); expect(e.e.held).toBe(0); expect(e.e.s).toBe(30); expect(lost(e)).toBeGreaterThan(B(b) * n.bite[1] * 1.9);
  });
  it('Both Claws takes one more; From High Up hurts and stuns whoever is under it', () => {
    const r = rig('embla', { form: form('bothclaws') }), l = [30, 31.5, 34].map((s) => still(r, 'beetle', s)); r.cast('a', 0, 0); r.run(2, () => quiet(r)); expect(l.map((m) => m.e.s < 29)).toEqual([true, true, false]);
    const q = rig('embla', { form: form('fromhighup') }), p = still(q, 'beetle', 30), under = still(q, 'beetle', 30 - abilityOf('embla', 'a').n.back[1] * 0.75 + 1); let stun = false; q.cast('a', 0, 0); q.run(2, () => { quiet(q); stun ||= !!(under.e.flags & EF.STUNNED); }); expect(30 - p.e.s).toBeCloseTo(abilityOf('embla', 'a').n.back[1] * 0.75, 0); expect(stun).toBe(true); expect(lost(under)).toBeGreaterThan(B(q) * 2.5);
  });
  it('Not There, There: pressed again it drops where the hand points, and never further on than where it was taken', () => {
    const go = (x: number): number => { const r = rig('embla', { talents: ['embla8a'] }), m = still(r, 'beetle', 30); hand(r, 0, 0); r.cast('a', 0, 0); r.run(0.45, () => quiet(r)); expect(me(r).again).toBe(1); const ev = r.cast('a', x, 0.5); expect(of(ev, 'cast')[0].again).toBe(true); r.run(2, () => quiet(r)); expect(me(r).again).toBe(0); return m.e.s - 30; }; const back = abilityOf('embla', 'a').n.back[1]; expect(go(-3)).toBeCloseTo(-3, 0); expect(go(-10.5)).toBeLessThan(-back + 0.5); expect(go(8)).toBeLessThanOrEqual(0.01);
  });
  it('Snack: a mark on the prey is swallowed on the way, without touching the rest of Swallow', () => { const r = rig('embla', { talents: ['embla8b'] }), m = still(r, 'beetle', 30); mark(r.sim.w, m, STORM, -1, null); r.cast('a', 0, 0); r.run(1, () => quiet(r)); expect(me(r).petEl).toBe(STORM); expect(me(r).cCd).toBe(0); r.run(6, () => quiet(r)); expect(me(r).petEl).toBe(0); });
  it('Long Breath sweeps from one side to the other and meets everybody once; Deep Lungs comes back, half as hard', () => {
    for (const deep of [false, true]) { const r = rig('embla', { talents: deep ? ['embla16a'] : [], z: 4 }), l = [27.3, 30, 32.7].map((s) => still(r, 'silverfish', s)), at = [0, 0, 0]; hand(r, 0, 0); r.cast('b', 0, 0); const ev = r.run(2.5, () => { quiet(r); l.forEach((m, i) => { if (!at[i] && lost(m) > 0) at[i] = r.s.time; }); }); const n = l.map((m) => blows(ev, m, 'fire').filter((d) => d > B(r)).length); expect(n).toEqual(deep ? [2, 2, 2] : [1, 1, 1]); expect(at[0]).not.toBe(at[1]); expect(Math.sign(at[1] - at[0])).toBe(Math.sign(at[2] - at[1])); const d = blows(ev, l[1], 'fire').filter((v) => v > B(r)); expect(d[0]).toBeCloseTo(B(r) * abilityOf('embla', 'b').n.mul[1], 0); if (deep) expect(d[1] / d[0]).toBeCloseTo(0.5, 1); }
  });
  it('Scorched Ground keeps the taste for four seconds; Headwind blows back, flyers twice as far', () => {
    for (const [el, kind] of [[0, 'fire'], [FROST, 'frost'], [STORM, 'static'], [WILD, 'thicket']] as const) { const r = rig('embla', { form: form('scorched'), z: 4 }); r.run(0.1); const bait = still(r, 'beetle', 30); if (el) { mark(r.sim.w, bait, el, -1, null); r.cast('c', 0, 0); r.run(0.7, () => quiet(r)); } bait.dead = true; bait.e.hp = 0; r.run(0.1); r.cast('b', 0, 0); r.run(1, () => quiet(r)); expect(r.s.zones.map((z) => z.kind), `${el}`).toEqual([kind, kind, kind]); const z = r.s.zones[1], m = still(r, 'beetle', z.x + 30), h0 = lost(m); m.e.z = z.z; m.e.lane = m.laneT = z.z; let slow = false; r.run(2, () => { slow ||= !!(m.e.flags & EF.SLOWED); }); if (el === 0 || el === STORM) expect(lost(m) - h0, kind).toBeGreaterThan(B(r) * 0.6); else expect(slow, kind).toBe(true); r.run(2.5); expect(r.s.zones.length).toBe(0); }
    const go = (t: EnemyId): number => { const r = rig('embla', { form: form('headwind'), z: 4 }), m = still(r, t, 30); r.cast('b', 0, 0); r.run(1.5, () => quiet(r)); return 30 - m.e.s; }; expect(go('beetle')).toBeCloseTo(2.2, 1); expect(go('moth')).toBeCloseTo(4.4, 1); expect(go('mouse')).toBeLessThan(1.3);
  });
  it('Swallow takes the nearest thing that has an element: a tower, a mark, what lies there; and it coughs when there is nothing', () => {
    const r = rig('embla', { x: 0, z: 6 }); lends(r, 1); r.cast('c', 0, 4); r.run(0.5, () => quiet(r)); expect(me(r).petEl).toBe(FROST); let t = 0; r.run(20, () => { quiet(r); if (me(r).petEl) t++; }); expect(t / 30 + 0.2).toBeCloseTo(abilityOf('embla', 'c').n.dur[1], 0);
    const q = rig('embla', { x: 0, z: 6 }), m = still(q, 'beetle', 30); mark(q.sim.w, m, WILD, -1, null); q.cast('c', 0, 0); q.run(0.5, () => quiet(q)); expect(me(q).petEl).toBe(WILD); expect(m.e.mark).toBe(0); expect(lost(m)).toBeGreaterThan(B(q));
    const z = rig('embla', { x: 0, z: 6 }); z.sim.w.addZone('thicket', 3, 5, 2, 9, 0); z.cast('c', 3, 5); z.run(0.5); expect(me(z).petEl).toBe(WILD); const e = rig('embla'), got: number[] = []; for (let i = 0; i < 5; i++) { me(e).cCd = 0; e.cast('c', -12, 9); e.run(0.5, () => quiet(e)); got.push(me(e).petEl); } expect(got).toEqual([FIRE, FROST, STORM, WILD, FIRE]);
  });
  it('a tower that is stuck is free again once its tar has gone down', () => { const r = rig('embla', { x: 0, z: 6 }), t = lends(r, 1), n = me(r).freed; expect(t.t.jam).toBe('web'); r.cast('c', 0, 4); r.run(0.5, () => quiet(r)); expect(t.t.jam).toBe(''); expect(t.t.disabledT).toBe(0); expect(me(r).freed).toBe(n + 1); });
  it('Two Flavours bites in turns; Excuse Me is a burst of what it was; Good Appetite keeps the taste', () => {
    const r = rig('embla', { form: form('twoflavours'), z: 4, armed: true }), m = still(r, 'beetle', 30); hand(r, 0, 0); mark(r.sim.w, m, WILD, -1, null); r.cast('c', 0, 0); r.run(0.7, () => quiet(r)); X(r).cd = 0; hand(r, 0, 0, 2); const els = new Set<number>(); let burnt = false; r.run(3, () => { els.add(m.e.mark); burnt ||= m.burnT > r.s.time; }); expect(burnt).toBe(true); expect(els.has(WILD)).toBe(true); expect(r.s.stats.reactions).toBeGreaterThan(0);
    const q = rig('embla', { form: form('pardon'), x: 0, z: 6 }); lends(q, 1); const a = still(q, 'pillbug', 30), b = still(q, 'pillbug', 36); q.cast('c', 0, 2); q.run(1, () => quiet(q)); expect(lost(a)).toBeGreaterThan(B(q) * 3.3); expect(a.e.mark).toBe(FROST); expect(lost(b)).toBe(0);
    const dur = (t: string[]): number => { const e = rig('embla', { form: form('twoflavours'), z: 4, armed: true, talents: t }), o = still(e, 'beetle', 30); hand(e, 0, 0); mark(e.sim.w, o, WILD, -1, null); e.cast('c', 0, 0); e.run(0.7, () => quiet(e)); X(e).cd = 0; hand(e, 0, 0, 2); let n = 0; e.run(30, () => { if (me(e).petEl) n++; }); return n / 30; }; const plain = dur([]), more = dur(['embla16b']); expect(more).toBeGreaterThan(plain + 0.9); expect(more).toBeLessThan(plain + 4.1);
  });
  it('Longer Lead and Stay', () => {
    const r = rig('embla', { talents: ['embla4a'], armed: true, z: 0, x: -12 }); r.run(0.1); expect(me(r).range / rig('embla').s.heroes[0].range).toBeCloseTo(12 / 8.5, 2); const m = still(r, 'beetle', 29.5); hand(r, -0.5, 0, 2); r.run(3); expect(lost(m)).toBeGreaterThan(0);
    const q = rig('embla', { talents: ['embla4b'], armed: true, z: 6 }); hand(q, 4, 0, 2); r.run(0.1); q.run(1.2); hand(q, 4, 0, 1); q.run(0.2); const e = still(q, 'beetle', 34); q.run(3); expect(me(q).petS).toBe(PET.holds); expect(lost(e), 'bites whoever comes by').toBeGreaterThan(B(q) * 2); q.run(3.5); expect(me(q).petS).toBe(0); expect(me(q).petX).toBe(me(q).x);
  });
});

describe('Off the Ground', () => {
  const up = (o: How = {}): Rig => { const r = rig('embla', { z: 4, ...o }); hand(r, 0, 0); r.cast('r', 0, 0); return r; };
  it('rides for as long as it says, over everything, and breathes where the hand points', () => {
    for (const rank of [1, 4]) { const r = up({ rank }), m = still(r, 'silverfish', 30), by = still(r, 'silverfish', 40); let n = 0; r.run(15, () => { if (me(r).petS === PET.ridden) { n++; expect(me(r).flags & HF.RIDING).toBeTruthy(); } }); const a = abilityOf('embla', 'r').n; expect(n / 30, `rank ${rank}`).toBeCloseTo(a.dur[rank - 1], 0); expect(lost(m) / B(r)).toBeGreaterThan(a.mul[rank - 1] * (a.dur[rank - 1] / 0.25 - 2)); expect(lost(by)).toBe(0); expect(me(r).petS).toBe(0); expect(me(r).flags & HF.RIDING).toBe(0); }
  });
  it('neither builds nor shoots from the saddle, and picks up the coins under it', () => { const r = up({ armed: true }), w = r.sim.w; X(r).cd = 0; for (let i = 0; i < 4; i++) w.pickup('coin', 3.5, 4, 2, 0); const g = r.s.gold; const a = X(r).attacks; r.input[0].pour = true; r.run(1.5); expect(r.s.gold).toBeGreaterThan(g + 7); expect(X(r).attacks).toBe(a); expect(me(r).flags & HF.POURING).toBe(0); });
  it('down early gives some of it back, a fifth for every two seconds and two fifths at most', () => { const back = (sec: number): number => { const r = up({ rank: 2 }); r.run(sec); expect(me(r).petS).toBe(5); const c = me(r).rCharge; r.cast('r', 0, 0); return me(r).rCharge - c; }; const dur = abilityOf('embla', 'r').n.dur[1]; expect(back(0.5)).toBeCloseTo(0.4, 1); expect(back(dur - 2.5)).toBeCloseTo(0.2, 1); expect(back(dur - 1)).toBeCloseTo(0, 1); });
  it('Wingbeats at both ends; Her Mother Is Watching once, where she comes down', () => {
    const r = up({ form: form('wingbeats'), z: 2 }), m = still(r, 'silverfish', 30), f = still(r, 'moth', 31); m.e.hp = m.e.maxHp = 1e6; r.sim.step(r.input, []); const q = rig('embla', { form: form('wingbeats'), z: 2 }), a = still(q, 'silverfish', 31), b = still(q, 'moth', 31); void m; void f; hand(q, 0, 20); q.run(0.1); q.cast('r', 0, 0); q.run(0.6); expect(31 - a.e.s).toBeCloseTo(3, 0); expect(31 - b.e.s).toBeCloseTo(5, 0); expect(lost(a)).toBeCloseTo(B(q) * 3, 0); q.run(14); expect(lost(a), 'and once more').toBeGreaterThan(B(q) * 5.9); expect(31 - a.e.s).toBeGreaterThan(5);
    const e = up({ form: form('motheriswatching'), z: 2, x: 0 }); hand(e, 0, 20); const l = [20, 30, 40].map((s) => still(e, 'silverfish', s)), out = still(e, 'silverfish', 45); e.run(1); expect(sum(l)).toBe(0); e.cast('r', 0, 0); e.run(1.5); for (const o of l) { expect(lost(o)).toBeGreaterThan(B(e) * 8.9); expect(lost(o), 'and it burns').toBeLessThan(B(e) * 9.5); } expect(lost(out)).toBe(0);
  });
  it('Passengers are quicker as long as it lasts and not a moment longer', () => {
    const r = rig('embla', { n: 3, talents: ['embla20a'] }), [a, b, c] = r.sim.w.heroes; b.h.x = b.h.px = 3; c.h.x = c.h.px = 12; for (const h of [b, c]) { h.cd = 0; } r.run(0.2); const v = [a, b, c].map((x) => [x.h.speed, x.h.shotPeriod]); r.cast('r', 0, 5); r.run(1); expect(b.h.speed / v[1][0]).toBeCloseTo(1.25, 1); expect(v[1][1] / b.h.shotPeriod).toBeCloseTo(1.2, 1); expect(c.h.speed).toBe(v[2][0]); expect(c.h.shotPeriod).toBe(v[2][1]); r.run(15); expect([a, b, c].map((x) => [x.h.speed, x.h.shotPeriod])).toEqual(v);
    const q = rig('embla', { n: 2, talents: ['embla20a'] }), s0 = q.s.heroes[1].speed; q.cast('r', 0, 5); q.run(1); q.sim.removePlayer(0); q.run(0.2); expect(q.s.heroes[1].speed, 'she has left the game').toBe(s0);
  });
  it('Window Seat pays twice, and up to twenty five', () => { const got = (t: string[]): number => { const r = up({ talents: t }), g = r.s.goldEarned; r.sim.w.extraLeft = 200; for (let i = 0; i < 10; i++) r.sim.w.pickup('bigcoin', 2, 4, 5, 0); r.run(3); return r.s.goldEarned - g; }; const a = got([]), b = got(['embla20b']); expect(a).toBeGreaterThanOrEqual(50); expect(b - a).toBe(25); });
});

describe('Ylva and Grim', () => {
  it('the thrust goes through everybody on the line, and the tip hits hardest', () => {
    const r = rig('ylva', { z: 0, x: 0, armed: true }), [near, tip, far] = [32, 34, 36.5].map((s) => still(r, 'stag', s)); far.r = near.r = tip.r = 0.3; const side = still(r, 'stag', 32); side.r = 0.3; side.e.lane = side.laneT = 1.2; hand(r, 10, 0, 2); r.run(0.1); const ev = r.run(0.5); const a = blows(ev, near, 'spear'), b = blows(ev, tip, 'spear'); expect(a.length).toBeGreaterThan(0); expect(b[0] / a[0]).toBeCloseTo(1.5, 1); expect(of(ev, 'hit').find((e) => e.id === tip.e.id)!.crit).toBe(true); expect(lost(far)).toBe(0); expect(lost(side)).toBe(0);
    const q = rig('ylva', { z: 0, armed: true, talents: ['ylva4a'] }), m = still(q, 'stag', 32.8); m.r = 0.3; hand(q, 10, 0, 2); const e2 = q.run(0.6); expect(of(e2, 'hit').find((e) => e.id === m.e.id && e.src === 'spear')!.crit).toBe(true);
  });
  it('Third Time: every third one goes half as far again', () => { const go = (t: string[]): number => { const r = rig('ylva', { z: 0, armed: true, talents: t }), m = still(r, 'stag', 36.3); m.r = 0.3; hand(r, 10, 0, 2); const ev = r.run(0.62 * 9 + 0.2); return blows(ev, m, 'spear').length; }; expect(go([])).toBe(0); expect(go(['ylva4b'])).toBe(3); });
  it('Grim bites the one she last hit, slows it, marks nobody and stays near her', () => {
    const r = rig('ylva', { z: 3, armed: true }), m = still(r, 'stag', 30); hand(r, 0, 0, 2); let bites = 0, slow = false; const ev = r.run(4, () => { slow ||= !!(m.e.flags & EF.SLOWED); }); bites = blows(ev, m, 'bite').length; expect(bites).toBeGreaterThan(3); expect(bites).toBeLessThan(7); expect(slow).toBe(true); expect(blows(ev, m, 'bite')[0]).toBeCloseTo(B(r) * GRIM.mul, 0); expect(me(r).petS).toBe(PET.attacks);
    hand(r, 0, 0, 1); quiet(r); me(r).z = 12; r.run(2); expect(me(r).petS).toBe(0); expect(Math.hypot(me(r).petX - me(r).x, me(r).petZ - me(r).z)).toBeLessThan(1.2);
  });
  it('Pack Hunt: both teeth and spear pay more while both are on it', () => { const go = (k: number): number => { const r = rig('ylva', { z: 3, armed: true }), m = still(r, 'stag', 30); X(r).m.packhunt = k; X(r).m.packhuntT = 2; hand(r, 0, 0, 2); r.run(6); return lost(m); }; const a = go(0), b = go(0.3); expect(b / a).toBeGreaterThan(1.2); expect(b / a).toBeLessThan(1.31); });
  it('Leap lands there, and what flies lies on the ground for a while, where a sword without reach finds it', () => {
    const r = rig('ylva', { z: 5 }), m = still(r, 'moth', 30), g = still(r, 'stag', 29); r.cast('a', m.e.x, m.e.z); expect(lost(m)).toBe(0); r.run(0.6, () => quiet(r)); expect(Math.hypot(me(r).x - m.e.x, me(r).z - m.e.z)).toBeLessThan(0.6); expect(m.e.held).toBe(3); const n = abilityOf('ylva', 'a').n; expect(lost(g)).toBeCloseTo(B(r) * n.mul[1], 0); expect(lost(m) / lost(g)).toBeGreaterThan(1.3); r.run(0.5, () => quiet(r)); expect(r.sim.w.isAir(m)).toBe(false); const v = lost(m); r.sim.w.blast(m.e.x, m.e.z, 1, 50, 'blade', 0, { ground: true }); expect(lost(m)).toBeGreaterThan(v); r.run(n.down[1], () => quiet(r)); expect(m.e.held).toBe(0); expect(r.sim.w.isAir(m)).toBe(true);
    const b = rig('ylva', { rank: 4 }), e = b.dummy('balloon', 30); b.cast('a', 0, 0); let down = 0; b.run(5, () => { if (e.e.held === 3) down++; }); if (ENEMIES.balloon.boss) expect(down / 30).toBeLessThan(2.1);
  });
  it('From One to the Next: three more at once if she fells something, and then she has to rest', () => {
    const go = (fo: Form, hp: number): number => { const r = rig('ylva', { form: fo }); let n = 0; for (let i = 0; i < 8; i++) { const m = still(r, 'beetle', 30 + (i % 2)); m.e.hp = m.e.maxHp = hp; m.e.shield = 0; const ev = r.cast('a', m.e.x, 0); if (of(ev, 'cast').length) n++; r.run(0.5, () => quiet(r)); m.dead = true; m.e.hp = 0; r.run(0.1); } return n; }; expect(go(form('fromonetothenext'), 5)).toBe(4); expect(go(form('fromonetothenext'), 1e6)).toBe(1); expect(go(0, 5)).toBe(1);
    const r = rig('ylva', { form: form('fromonetothenext') }); for (let i = 0; i < 4; i++) { still(r, 'beetle', 30, 5); r.cast('a', 0, 0); r.run(0.5, () => quiet(r)); } expect(me(r).aCd).toBeGreaterThan(4); r.run(me(r).aCd + 0.1, () => quiet(r)); still(r, 'beetle', 30, 5); r.cast('a', 0, 0); r.run(0.5, () => quiet(r)); expect(me(r).aCd, 'a new row').toBe(0);
  });
  it('Ring of Ice holds those further out, and only the ice hurts them', () => { const r = rig('ylva', { form: form('icecrown') }), a = still(r, 'pillbug', 30), b = still(r, 'pillbug', 27.4), c = still(r, 'pillbug', 24); r.cast('a', 0, 0); r.run(0.45, () => quiet(r)); expect([a, b, c].map((m) => m.e.held)).toEqual([1, 1, 0]); expect(lost(b)).toBeCloseTo(B(r) * 1.2, 0); expect(lost(a)).toBeCloseTo(B(r) * (1.2 + abilityOf('ylva', 'a').n.mul[1]), 0); r.run(1.1); expect(a.e.held).toBe(0); });
  it('Run-Up and Soft Paws', () => {
    const go = (t: string[], dash: boolean, wait = 0.2): Mob => { const r = rig('ylva', { talents: t, z: 7 }), m = still(r, 'pillbug', 32); hand(r, 2, 0); r.input[0].mx = 1; if (dash) { r.cmd({ t: 'dash' }); r.input[0].mx = 0; r.run(0.3 + wait); } r.cast('a', 2, 0); r.run(0.6, () => quiet(r)); return m; }, plain = lost(go([], true)); expect(lost(go(['ylva8a'], true)) / plain).toBeCloseTo(1.35, 1); expect(lost(go(['ylva8a'], false)) / plain).toBeCloseTo(1, 2); expect(lost(go(['ylva8a'], true, 1)) / plain).toBeCloseTo(1, 2); const p = go(['ylva8b'], false); expect(lost(p) - plain).toBeCloseTo(HEROES.ylva.dmg * 0.9, 0); expect(p.e.flags & EF.SLOWED).toBeTruthy();
  });
  it('Hold It: Grim runs there and holds it, and it goes on afterwards', () => {
    const r = rig('ylva', { z: 6 }), m = going(r, 'beetle', 27), free = going(r, 'beetle', 20); r.cast('b', m.e.x, 0); let held = 0, s = 0; r.run(6, () => { quiet(r); if (m.e.held === 5) { if (!held) s = m.e.s; held++; expect(m.e.s).toBeCloseTo(s, 1); expect(me(r).petS).toBe(PET.carries); } }); const n = abilityOf('ylva', 'b').n; expect(held / 30).toBeCloseTo(n.hold[1], 0); expect(lost(m) / B(r)).toBeCloseTo(n.mul[1] * Math.floor(n.hold[1] / 0.5 + 1), 0); expect(m.e.held).toBe(0); expect(m.e.s).toBeGreaterThan(s + 2); expect(free.e.held).toBe(0); expect(me(r).petS).toBe(0);
    const f = rig('ylva', { z: 6 }), a = going(f, 'moth', 29); f.cast('b', a.e.x, 0); let low = 0; f.run(5, () => { if (a.e.held === 3 && !f.sim.w.isAir(a)) low++; }); expect(low / 30).toBeGreaterThan(1.2); const b = rig('ylva', { z: 6 }), e = going(b, 'mouse', 29); b.cast('b', e.e.x, 0); const s0 = e.e.s; b.run(2, () => expect(e.e.held).toBe(0)); expect(e.e.s).toBeGreaterThan(s0); expect(lost(e)).toBeGreaterThan(0); const g = rig('ylva', { z: 6 }), el = g.spawn('beetle', 29, { elite: true }); el.e.hp = el.e.maxHp = 1e6; g.cast('b', el.e.x, 0); let n2 = 0; g.run(5, () => { if (el.e.held === 5) n2++; }); expect(n2 / held).toBeCloseTo(0.6, 1);
  });
  it('Shake finishes the small ones one after the other; Drag pulls it back; Good Boy', () => {
    const r = rig('ylva', { form: form('shakeit') }), l = [28, 29, 30, 31, 32, 33].map((s) => still(r, 'beetle', s, 500)), big = rig('ylva', { form: form('shakeit') }), el = still(big, 'stag', 30); r.cast('b', 0, 0); r.run(5, () => quiet(r)); const n = l.filter((m) => m.dead).length; expect(n).toBeGreaterThan(2); expect(n).toBeLessThanOrEqual(6); big.cast('b', 0, 0); big.run(4, () => quiet(big)); expect(el.dead).toBe(false); expect(lost(el)).toBeGreaterThan(B(big) * 1.5);
    const go = (t: EnemyId): number => { const q = rig('ylva', { form: form('draghome'), z: 6 }), m = still(q, t, 30); q.cast('b', 0, 0); q.run(5, () => quiet(q)); return 30 - m.e.s; }; expect(go('beetle')).toBeCloseTo(2.6 * abilityOf('ylva', 'b').n.hold[1], 0); expect(go('stag')).toBeGreaterThan(0.5); expect(go('stag')).toBeLessThan(2.6); expect(go('mouse')).toBe(0);
    const cd = (t: string[]): number => { const q = rig('ylva', { talents: t }), m = still(q, 'beetle', 30, 10); void m; q.cast('b', 0, 0); q.run(1.5, () => quiet(q)); return me(q).bCd; }; expect(cd([]) - cd(['ylva16a'])).toBeCloseTo(abilityOf('ylva', 'b').cd[1] / 2, 0);
  });
  it('Howl turns everybody round, slows them afterwards, and a thief drops what it has', () => {
    const r = rig('ylva', { z: 3 }), m = going(r, 'beetle', 30), far = going(r, 'beetle', 20), bats = going(r, 'bats', 31); r.run(0.1); const s = m.e.s; r.cast('c'); const fear = abilityOf('ylva', 'c').n.fear[1]; r.run(fear - 0.1, () => quiet(r)); expect(m.e.s).toBeLessThan(s - 1.5); expect(far.e.s).toBeGreaterThan(20.5); r.run(0.3, () => quiet(r)); expect(m.confT).toBeLessThan(r.s.time); expect(m.e.flags & EF.SLOWED).toBeTruthy(); expect(bats.confT, 'the flock for twice as long').toBeGreaterThan(r.s.time + 0.5);
    const q = rig('ylva', { z: 3 }), e = going(q, 'mouse', 30); q.run(0.1); q.cast('c'); q.run(0.1); expect(e.confT).toBeLessThanOrEqual(q.s.time); expect(e.e.speed).toBeCloseTo(e.base * 0.7, 1);
    const g = rig('ylva', { z: 3 }), th = going(g, 'earwig', 30); th.bag = 12; th.mode = 'flee'; g.run(1 / 30); th.bag = 12; const n = g.s.pickups.length; g.cast('c'); expect(th.bag).toBe(0); expect(g.s.pickups.length).toBeGreaterThan(n);
  });
  it('Backs Turned, Answered and Wakes the Dead', () => {
    const r = rig('ylva', { z: 3, form: form('backsturned') }), m = going(r, 'pillbug', 30), w = r.sim.w; const blow = (): number => { const v = m.e.hp; w.damage(m, 50, 'bolt', -1, 99); return v - m.e.hp; }, a = (r.run(0.1), blow()); r.cast('c'); r.run(0.1); expect(blow() / a).toBeCloseTo(1.35, 2); r.run(3, () => quiet(r)); expect(blow() / a).toBeCloseTo(1, 2);
    const q = rig('ylva', { n: 3, form: form('answered') }); q.s.heroes[1].x = 12; q.s.heroes[2].x = -17; q.run(0.1); const p = q.s.heroes.map((h) => h.shotPeriod); q.cast('c'); q.run(0.2); const f = q.s.heroes.map((h, i) => p[i] / h.shotPeriod); expect(f[0]).toBeCloseTo(1.25, 1); expect(f[1]).toBeCloseTo(1.25, 1); expect(f[2]).toBe(1); q.run(6.1); expect(q.s.heroes.map((h) => h.shotPeriod)).toEqual(p);
    const g = rig('ylva', { n: 2, talents: ['ylva16b'] }), t = lends(g, 1); g.s.heroes[1].dashCd = 2; g.s.heroes[1].x = 2; g.cast('c'); expect(t.t.disabledT).toBe(0); expect(g.s.heroes[1].dashCd).toBe(0);
  });
  it('Fimbulwinter freezes, snows ten times and breaks; a boss only walks slower; fires go out with a hiss', () => {
    const r = rig('ylva', { z: 6 }), m = still(r, 'pillbug', 30), b = going(r, 'mouse', 31), out = going(r, 'pillbug', 20), w = r.sim.w; w.addZone('fire', 0, 0, 1.5, 20, 0, { dps: 0 }); r.run(0.05); r.cast('r', 0, 0); r.run(0.5, () => quiet(r)); expect(m.e.flags & EF.FROZEN).toBeTruthy(); expect(b.e.flags & EF.FROZEN).toBe(0); expect(b.e.speed).toBeCloseTo(b.base * 0.5, 1); expect(out.e.flags & EF.FROZEN).toBe(0); expect(r.s.zones.map((z) => z.kind)).toEqual(['winter']); const ev = r.run(6, () => quiet(r)), n = abilityOf('ylva', 'r').n, d = blows(ev, m, 'frost'); expect(of(ev, 'hit').some((e) => e.src === 'react') || r.s.stats.reactDmg > 0, 'steam').toBe(true); expect(lost(m) / B(r)).toBeGreaterThan(n.mul[1] * 9 + n.end[1]); expect(Math.max(...d) / B(r)).toBeCloseTo(n.end[1], 0); expect(of(ev, 'burst').some((e) => e.kind === 'icebreak')).toBe(true);
  });
  it('The Pack goes for the one who has come furthest; Long Winter stays; Home Ground and Hard Frost', () => {
    const r = rig('ylva', { z: 6, form: form('thepack') }), a = still(r, 'pillbug', 30), b = still(r, 'pillbug', 34); r.cast('r', 0, 0); r.run(0.5, () => quiet(r)); expect(r.s.soldiers.map((s) => s.kind)).toEqual(['icewolf', 'icewolf', 'icewolf', 'icewolf']); const ev = r.run(7.6, () => quiet(r)); expect(blows(ev, b, 'bite').length).toBeGreaterThan(30); expect(blows(ev, a, 'bite').length).toBe(0); r.run(0.5); expect(r.s.soldiers.length).toBe(0);
    const q = rig('ylva', { z: 6, form: form('longwinter') }); q.cast('r', 0, 0); q.run(6, () => quiet(q)); const m = going(q, 'pillbug', 27); q.run(0.5); expect(q.s.zones.map((z) => z.kind)).toEqual(['ice']); expect(m.e.speed / m.base).toBeLessThan(0.72); q.run(2); expect(m.e.mark).toBe(FROST); q.run(2.2); expect(q.s.zones.length).toBe(0);
    const h = rig('ylva', { z: 3, n: 2, talents: ['ylva20a'] }); h.s.heroes[1].z = 14; h.run(0.1); const v = h.s.heroes.map((o) => o.speed); h.cast('r', 0, 0); h.run(1); expect(h.s.heroes[0].speed / v[0]).toBeCloseTo(1.25, 1); expect(h.s.heroes[1].speed).toBe(v[1]); h.run(6); expect(h.s.heroes.map((o) => o.speed)).toEqual(v);
    const go = (t: string[], ice: boolean): number => { const g = rig('ylva', { z: 6, talents: t }), x = still(g, 'pillbug', 30, 1e6), y = still(g, 'pillbug', 31); if (ice) { g.cast('r', 0, 0); g.run(0.5, () => quiet(g)); } const l = lost(y); g.sim.w.damage(x, 1e7, 'bolt', -1, 99); g.run(0.1); return lost(y) - l; }; expect(go(['ylva20b'], true)).toBeGreaterThan(B(r) * 1.5); expect(go([], true)).toBeLessThan(B(r)); expect(go(['ylva20b'], false)).toBe(0);
  });
});

describe('Ravn and the others of him', () => {
  const three = (r: Rig): number => B(r) * 3;
  /** whoever walks toward the Hearth is hit from behind by one who stands on the gate side */
  const throws = (r: Rig, m: Mob, n = 1): number[] => { X(r).cd = 0; const a = X(r).attacks + n, out: SimEvent[] = []; for (let i = 0; i < 300 && X(r).attacks < a; i++) out.push(...r.run(1 / 30)); quiet(r); out.push(...r.run(0.6)); return blows(out, m, 'knife'); };
  it('three knives, and from behind they count for half as much again', () => {
    for (const [x, k] of [[-3, 1.5], [3, 1], [0, 1.5]] as const) { const r = rig('ravn', { x, z: x ? 0.3 : 3, armed: true }), m = going(r, 'stag', 30); m.base = 0.01; if (!x) m.e.dir = Math.PI; r.run(0.1); hand(r, 0, 0, 2); if (!x) { m.base = 0; m.e.dir = Math.PI; } const d = throws(r, m); expect(d.length, `${x}`).toBe(3); if (x) for (const v of d) expect(v).toBeCloseTo(B(r) * k, 1); }
    const go = (t: string[], x: number): number => { const r = rig('ravn', { x, z: 0.3, armed: true, talents: t }), m = going(r, 'stag', 30); m.base = 0.01; r.run(0.1); hand(r, 0, 0, 2); return throws(r, m)[0] / B(r); }; expect(go(['ravn4b'], -3)).toBeCloseTo(1.75, 1); expect(go(['ravn4b'], 3)).toBeCloseTo(0.9, 1);
    const r = rig('ravn', { x: -3, z: 0.3, armed: true, talents: ['ravn4a'] }), m = going(r, 'stag', 30); m.base = 0.01; r.run(0.1); hand(r, 0, 0, 2); expect(throws(r, m, 3).length).toBe(11);
  });
  it('the card of his: a kill from behind gives the dash back, one from the front does not', () => { const go = (x: number): number => { const r = rig('ravn', { x, z: 0.3, armed: true }), m = going(r, 'stag', 30, 5); m.base = 0.01; X(r).m.behind = 0.25; quiet(r); r.run(0.1); hand(r, 0, 0, 2); me(r).dashCd = 5; X(r).cd = 0; r.run(1); expect(m.dead).toBe(true); return me(r).dashCd; }; expect(go(-3)).toBe(0); expect(go(3)).toBeGreaterThan(3); });
  it('Shadow Step: he is there at once, his copy goes on throwing, and the first throw is from behind', () => {
    const r = rig('ravn', { x: 6, z: 3, armed: true }), m = going(r, 'stag', 30); m.base = 0.01; r.run(0.1); quiet(r); hand(r, 3, 0); r.cast('a', 3, 1); r.run(1 / 30); expect(Math.hypot(me(r).x - 3, me(r).z - 1)).toBeLessThan(0.1); expect(r.s.soldiers.map((s) => [s.kind, s.x, s.z])).toEqual([['copy', 6, 3]]); hand(r, 0, 0, 2); X(r).cd = 0; const ev = r.run(0.1); quiet(r); ev.push(...r.run(0.5)); const d = blows(ev, m, 'knife'); expect(Math.max(...d)).toBeCloseTo(B(r) * 1.5 * 2.2, 0); const n = abilityOf('ravn', 'a').n, e2 = r.run(n.dur[1] - 0.9, () => quiet(r)), c = blows(e2, m, 'knife'); expect(c.length).toBeGreaterThan(9); expect(Math.max(...c), 'from in front').toBeCloseTo(B(r) * n.copy[1], 1); r.run(0.5); expect(r.s.soldiers.length).toBe(0); expect(me(r).again).toBe(0);
  });
  it('pressed again he is back where the copy stands, and it is gone; nobody can hurt it or is stopped by it', () => {
    const r = rig('ravn', { x: 0, z: 0.4 }), m = going(r, 'beetle', 27); r.cast('a', 0, 5); r.run(1.2, () => quiet(r)); const s = r.s.soldiers[0]; expect(s.hp).toBe(s.maxHp); expect(m.held).toBe(null); expect(m.e.s).toBeGreaterThan(28); expect(me(r).again).toBe(1); r.cast('a', 9, 9); r.run(0.1); expect(Math.hypot(me(r).x, me(r).z - 0.4)).toBeLessThan(1e-6); expect(r.s.soldiers.length).toBe(0); expect(me(r).again).toBe(0); expect(me(r).aCd).toBeGreaterThan(5);
  });
  it('a copy beside a tower throws what the tower has', () => { const r = rig('ravn', { x: 0, z: 2.5 }); lends(r, 1); const m = still(r, 'stag', 30); r.cast('a', 5, 5); r.run(1.5, () => quiet(r)); expect(m.e.mark).toBe(FROST); const q = rig('ravn', { x: -6, z: 2.5 }); lends(q, 2); const o = still(q, 'stag', 24); q.cast('a', -9, 8); q.run(1.5, () => quiet(q)); expect(lost(o)).toBeGreaterThan(0); expect(o.e.mark).toBe(0); });
  it('Right Through cuts on the way out and on the way back', () => { const r = rig('ravn', { z: 4, form: form('rightthrough') }), m = still(r, 'stag', 30), by = still(r, 'stag', 34); r.run(0.1); r.cast('a', 0, -2.5); r.run(0.1); expect(lost(m)).toBeCloseTo(three(r) * 2.2 * 1.5, 0); X(r); r.s.soldiers[0].ttl = 9; r.cast('a', 0, 0); r.run(0.1); expect(lost(m)).toBeGreaterThan(three(r) * 4.4 * 1.5 - 1); expect(lost(by)).toBe(0); });
  it('Two of Him: twice before it rests, every copy stays, and never more than three', () => {
    const r = rig('ravn', { z: 5, form: form('twoofhim'), rank: 4 }); expect(me(r).aN).toBe(2); r.cast('a', 3, 5); r.run(0.1); expect(me(r).again).toBe(0); r.cast('a', 3, 8); r.run(0.1); expect(r.s.soldiers.map((s) => [s.x, s.z])).toEqual([[0, 5], [3, 5]]); expect(me(r).again).toBe(1); r.cast('a', 0, 0); r.run(0.1); expect(Math.hypot(me(r).x - 3, me(r).z - 5)).toBeLessThan(1e-6); expect(r.s.soldiers.length, 'and stays').toBe(2); for (let i = 0; i < 3; i++) { me(r).aN = 1; me(r).again = 0; r.cast('a', i * 3 - 6, 8); r.run(0.1); } expect(r.s.soldiers.length).toBe(3);
    const b = rig('ravn'); expect(me(b).aN).toBe(0); b.cast('a', 3, 5); b.run(4, () => quiet(b)); const ev = b.cast('a', 0, 5); expect(of(ev, 'denied').length).toBe(1);
  });
  it('Back So Soon and Patient Copy', () => {
    const r = rig('ravn', { z: 1.5, talents: ['ravn8a'] }), m = still(r, 'stag', 30); r.run(0.1); r.cast('a', 0, 7); r.run(0.2); const v = lost(m); r.cast('a', 0, 0); r.run(0.1); expect(lost(m) - v).toBeGreaterThan(three(r) * 1.6 * 1.5 - 1); const stay = (t: string[]): number => { const q = rig('ravn', { talents: t }); q.cast('a', 3, 5); let n = 0; q.run(12, () => { if (q.s.soldiers.length) n++; }); return n / 30; }; expect(stay(['ravn8b'])).toBeCloseTo(stay([]) * 2, 1);
  });
  it('Trade Places: he is where it was, and it is a long way back; neighbours come, heavy ones come alone', () => {
    const n = abilityOf('ravn', 'b').n, r = rig('ravn', { x: -10, z: 1 }), m = still(r, 'beetle', 32), k = still(r, 'beetle', 33), far = still(r, 'beetle', 36); me(r).x = me(r).px = -9; r.cast('b', 2, 0); r.run(1, () => quiet(r)); expect(Math.hypot(me(r).x - 2, me(r).z)).toBeLessThan(0.8); expect(32 - m.e.s).toBeCloseTo(n.back[1], 0); expect(33 - k.e.s).toBeCloseTo(n.back[1], 0); expect(far.e.s).toBe(36); expect(lost(m)).toBeCloseTo(three(r) * n.mul[1], 0);
    const q = rig('ravn', { x: 6, z: 1 }), a = still(q, 'beetle', 32); q.cast('b', 2, 0); q.run(1, () => quiet(q)); expect(a.e.s, 'never nearer the Hearth').toBe(32); expect(Math.hypot(me(q).x - 2, me(q).z)).toBeLessThan(0.8); const b = rig('ravn', { x: -8, z: 1 }), e = still(b, 'mouse', 33), o = still(b, 'beetle', 33.5); b.cast('b', 3, 0); b.run(1.5, () => quiet(b)); expect(33 - e.e.s).toBeCloseTo(3, 1); expect(o.e.s).toBe(33.5); expect(Math.hypot(me(b).x - 3, me(b).z)).toBeLessThan(0.9);
    const near = rig('ravn', { x: -3, z: 1 }), c = still(near, 'beetle', 32); near.cast('b', 2, 0); near.run(1, () => quiet(near)); expect(c.e.s, 'to where he stood').toBeCloseTo(27, 0); const f = rig('ravn', { x: -8, z: 1 }), fl = still(f, 'moth', 32); f.cast('b', 2, 0); f.run(1, () => quiet(f)); expect(32 - fl.e.s).toBeGreaterThan(9); expect(f.sim.w.isAir(fl)).toBe(true);
  });
  it('Fair Trade, Which Way Was It and Pickpocket', () => {
    const n = abilityOf('ravn', 'b').n, r = rig('ravn', { x: -9, z: 1, form: form('fairtrade'), talents: ['ravn16a'] }), l = [30, 30.6, 31.2, 31.8, 32.4].map((s) => still(r, 'beetle', s)); r.sim.w.extraLeft = 100; r.cast('b', 1.2, 0); r.run(1, () => quiet(r)); for (const [i, m] of l.entries()) expect(30 + i * 0.6 - m.e.s).toBeCloseTo(n.back[1] * 0.6, 0); expect(100 - r.sim.w.extraLeft).toBe(10);
    const q = rig('ravn', { x: -9, z: 1, form: form('whichway') }), m = going(q, 'beetle', 31); q.cast('b', m.e.x, 0); q.run(0.8, () => quiet(q)); const s = m.e.s; q.run(1.2, () => quiet(q)); expect(m.e.s).toBeLessThan(s - 1); q.run(1.5, () => quiet(q)); expect(m.confT).toBeLessThan(q.s.time);
  });
  it('Blackout: blind, slow, hit harder by everybody, and he is behind them whatever way they look', () => {
    const r = rig('ravn', { x: 3, z: 0.4, armed: true }), m = going(r, 'stag', 30), out = going(r, 'stag', 20), w = r.sim.w; m.base = out.base = 0.01; r.run(0.1); quiet(r); const blow = (): number => { const v = m.e.hp; w.damage(m, 50, 'bolt', -1, 99); return v - m.e.hp; }, a = blow(), n = abilityOf('ravn', 'c').n; r.cast('c', 0, 0); r.run(0.4, () => quiet(r)); expect(m.e.flags & EF.BLINDED).toBeTruthy(); expect(out.e.flags & EF.BLINDED).toBe(0); expect(blow() / a).toBeCloseTo(1 + n.k[1], 2); hand(r, 0, 0, 2); const d = throws(r, m); expect(d[0]).toBeCloseTo(B(r) * 1.5 * (1 + n.k[1]), 1); r.run(n.dur[1] + 0.2, () => quiet(r)); expect(m.e.flags & EF.BLINDED).toBe(0); expect(blow() / a).toBeCloseTo(1, 2);
  });
  it('New Moon keeps what flies in there; Light Fingers pay half as much again, thirty at most; Lies in Wait waits', () => {
    const r = rig('ravn', { z: 5, form: form('newmoon') }), m = going(r, 'moth', 29); r.run(0.1); r.cast('c', 0, 0); r.run(0.4, () => quiet(r)); const z = r.s.zones[0]; expect(z.r).toBeCloseTo(shapeOf('blackout', 0, 2).r * 1.3, 2); let out = 0; r.run(3.5, () => { quiet(r); if (Math.hypot(m.e.x - z.x, m.e.z - z.z) > z.r + m.r) out++; }); expect(out).toBe(0);
    const q = rig('ravn', { z: 5, form: form('lightfingers') }), w = q.sim.w; w.extraLeft = 200; q.run(0.1); const l = Array.from({ length: 30 }, () => still(q, 'pillbug', 30)), b = l[0].bounty; q.cast('c', 0, 0); q.run(0.4, () => quiet(q)); w.damage(l[0], 1e8, 'bolt', -1, 99); w.damage(l[1], 1e8, 'bolt', -1, 99); expect(200 - w.extraLeft).toBe(Math.floor(b)); for (const o of l.slice(2)) w.damage(o, 1e8, 'bolt', -1, 99); expect(200 - w.extraLeft).toBe(30);
    const g = rig('ravn', { z: 5, talents: ['ravn16b'] }), dur = abilityOf('ravn', 'c').n.dur[1]; g.cast('c', 0, 0); g.run(dur + 3); expect(g.s.zones.length).toBe(1); going(g, 'pillbug', 30); g.run(dur - 0.3); expect(g.s.zones.length).toBe(1); g.run(0.6); expect(g.s.zones.length).toBe(0); for (const x of [-8, 0, 8]) { me(g).cCd = 0; me(g).x = x; g.cast('c', x, 8); g.run(0.5); } expect(g.s.zones.map((o) => o.x)).toEqual([0, 8]); g.run(15 + dur + 1); expect(g.s.zones.length, 'and not for ever').toBe(0);
  });
  it('Four of Him: three more who do as he does, every knife from behind, and then there is one again', () => {
    const go = (o: How, on: boolean): { d: number[]; n: number; r: Rig; m: Mob } => { const r = rig('ravn', { x: 4, z: 0.4, armed: true, ...o }), m = going(r, 'stag', 30); m.base = 0.01; r.run(0.1); quiet(r); hand(r, 0, 0, 2); if (on) r.cast('r', 0, 0); const n = r.s.soldiers.length; return { d: throws(r, m), n, r, m }; }; const a = go({}, false), b = go({}, true), k = abilityOf('ravn', 'r').n.mul[1]; expect([a.n, b.n]).toEqual([0, 3]); expect(a.d.length).toBe(3); expect(b.d.length).toBe(12); expect(Math.max(...b.d)).toBeCloseTo(a.d[0] * 1.5, 1); expect(Math.min(...b.d)).toBeCloseTo(a.d[0] * 1.5 * k, 1); expect(me(b.r).flags & HF.FOUR).toBeTruthy(); me(b.r).x = 9; b.r.run(0.1); for (const s of b.r.s.soldiers) expect(Math.hypot(s.x - me(b.r).x, s.z - me(b.r).z)).toBeCloseTo(2.2, 3); b.r.run(8, () => quiet(b.r)); expect(b.r.s.soldiers.length).toBe(0); expect(me(b.r).flags & HF.FOUR).toBe(0);
    const five = go({ talents: ['ravn20b'] }, true); expect(five.n).toBe(4); expect(Math.min(...five.d)).toBeCloseTo(a.d[0] * 1.5 * k * 0.85, 1);
  });
  it('Long Night lasts longer for everybody they fell, six seconds at most; Out on Wings finds somebody', () => {
    const last = (kills: number): number => { const r = rig('ravn', { form: form('longnight') }); r.run(0.1); r.cast('r', 0, 0); let n = 0; for (let i = 0; i < 25 * 30; i++) { if (i < kills) r.sim.w.damage(still(r, 'beetle', 5, 5), 50, 'knife', 0, 99); r.run(1 / 30); if (r.s.soldiers.length) n++; } return n / 30; }; const a = last(0); expect(last(5) - a).toBeCloseTo(2, 0); expect(last(40) - a).toBeCloseTo(6, 0);
    const r = rig('ravn', { form: form('outonwings'), z: 4 }), l = [26, 30, 34].map((s) => still(r, 'stag', s)), fl = still(r, 'moth', 30), off = still(r, 'stag', 50); r.cast('r', 0, 0); r.run(abilityOf('ravn', 'r').n.dur[1] - 0.1, () => quiet(r)); expect(sum(l)).toBe(0); const ev = r.run(3.5, () => quiet(r)); expect(of(ev, 'hit').filter((e) => e.src === 'shadow').length).toBe(12); for (const m of [...l, fl]) expect(lost(m) / three(r)).toBeGreaterThan(1.4); expect(lost(off)).toBe(0); expect(r.s.projectiles.length).toBe(0);
  });
  it('Solid Shadows stop whoever walks, until they are worn down', () => { const r = rig('ravn', { z: 0.3, talents: ['ravn20a'], rank: 4 }), m = going(r, 'beetle', 27); r.cast('a', 0, 6); r.run(3, () => quiet(r)); expect(m.held).toBe(r.sim.w.soldiers[0]?.s); expect(m.e.s).toBeLessThan(30.5); expect(r.s.soldiers[0].hp).toBeLessThan(180); expect(r.s.soldiers[0].maxHp).toBe(180); const s = m.e.s; r.run(3, () => quiet(r)); expect(m.e.s).toBeGreaterThan(s + 2); });
});

describe('what was drawn is what is hit', () => {
  it('fifty places each, on foot and in the air', { timeout: 60000 }, () => {
    const g = new Rng(5), list: [HeroId, AbilitySlot, number, Form[]][] = [['embla', 'b', 1.1, [0, 1, 2]], ['ylva', 'a', 0.4, [0, 1, 2]], ['ylva', 'r', 0.4, [0, 2]], ['ravn', 'c', 0.3, [0, 1, 2]], ['ylva', 'c', 0.05, [0, 1, 2]]];
    for (const [who, s, wait, forms] of list) for (const fo of forms) for (let i = 0; i < 50; i++) {
      const r = rig(who, { form: fo, x: g.range(-4, 4), z: g.range(2, 6) }), h = me(r), l = Array.from({ length: 7 }, () => r.dummy(g.pick(['beetle', 'pillbug', 'moth', 'ant'] as EnemyId[]), g.range(24, 36))); for (const m of l) m.cc = 1; hand(r, 0, 0); r.run(2); quiet(r); for (const m of l) m.e.hp = m.e.maxHp;
      const at = { x: h.x + g.range(-6, 6), z: g.range(-3, 3) }, id = abilityOf(who, s).id, S = shapeOf(id, fo, 2), F = foesOf(r.s, r.sim.def, 0), mark2 = S.shape === 'path' ? { id: 0, x: at.x, z: at.z } : null, L = landing(groundOf(r.sim.def, []), h, s, fo, 2, at, mark2), drawn = chosen(L, S, F.filter((f) => hits(L, S, f.x, f.z, f.r, f.air, f.low, f.id, f.path)), (f) => f).map((f) => f.id).sort((a, b) => a - b); expect(within(r.sim.w, L, S).map((m) => m.e.id).sort((a, b) => a - b), `${id} ${fo} ${i}`).toEqual(drawn);
      const go = S.shape === 'path' ? { x: L.x, z: L.z } : at, was = l.map((m) => [m.e.x, m.e.z]); r.cmd({ t: 'cast', slot: s, x: go.x, z: go.z }); r.run(wait, () => quiet(r)); const met = l.filter((m) => (id === 'blackout' ? m.e.flags & EF.BLINDED : id === 'howl' ? m.confT > r.s.time : lost(m) > 0)).map((m) => m.e.id).sort((a, b) => a - b); if (id === 'breath') { if (fo === 1) continue; /* the ground goes on burning */ for (const [k, m] of l.entries()) if (drawn.includes(m.e.id) !== met.includes(m.e.id)) expect(Math.hypot(m.e.x - was[k][0], m.e.z - was[k][1]), `${id} ${fo} ${i}: it takes most of a second, and one of them has moved`).toBeGreaterThan(0.05); continue; } expect(met, `${id} ${fo} ${i}`).toEqual(drawn);
    }
  });
  it('whoever was pointed out is the one that is taken', () => { for (const [who, s] of [['embla', 'a'], ['ylva', 'b'], ['ravn', 'b']] as [HeroId, AbilitySlot][]) for (const k of [0, 1, 2]) { const r = rig(who, { z: 4, x: -3, rank: 1 }), l = [29, 30.5, 32].map((q) => still(r, 'pillbug', q)); hand(r, 0, 0); r.run(0.1); r.cmd({ t: 'cast', slot: s, x: l[k].e.x, z: 0, id: l[k].e.id }); r.run(1.2, () => quiet(r)); expect(l.map((m) => lost(m) > 0), `${who} ${s} ${k}`).toEqual([0, 1, 2].map((i) => i === k)); } });
});

describe('the rules nobody may break', () => {
  it('no ability, rank, form or talent brings anybody nearer the Hearth', { timeout: 110000 }, () => {
    const g = new Rng(13), kinds: EnemyId[] = ['beetle', 'silverfish', 'pillbug', 'ant', 'moth', 'hawkmoth', 'centipede', 'stag', 'knight', 'mouse', 'hornet']; let met = 0;
    for (let i = 0; i < 400; i++) {
      const who = g.pick(NEW), s = g.pick(SLOTS), fo = g.int(0, 2) as Form, rank = g.int(1, 4), id = abilityOf(who, s).id, talents = Object.keys(TALENTS).filter((t) => t.startsWith(who) && g.next() < 0.5), type = g.pick(kinds), s0 = 22 + g.next() * 10, dx = g.range(-7, 7), z = g.range(-4, 4), ax = g.range(-1.5, 1.5), more: AbilitySlot = s === 'a' ? 'b' : 'a', px = g.range(-6, 9);
      const run = (on: boolean): number[] => { const r = rig(who, { x: s0 - 28 + dx, z, rank, form: fo, talents }), m = going(r, type, s0), out: number[] = []; m.ab = m.ab2 = 1e9; hand(r, m.e.x, 0); r.run(0.7); if (on) { r.cast(s, m.e.x + ax, m.e.z); r.run(0.4, () => quiet(r)); r.cast(s === 'r' ? more : s, m.e.x + px, m.e.z); r.cast(more, m.e.x + ax, m.e.z); } else r.run(0.4 + 3 / 30); for (let t = 0; t < 12; t++) { r.run(0.5, () => quiet(r)); out.push(m.mode === 'road' && !m.dead ? m.e.s : -99); } if (on && (lost(m) > 0 || m.confT > 0 || m.blindT > 0)) met++; finite(r.s); return out; };
      const a = run(true), b = run(false); a.forEach((v, t) => { if (b[t] > 0) expect(v - b[t], `${i} ${id} form ${fo} rank ${rank} ${type} after ${t / 2 + 0.5} s, ${talents.join(' ')}`).toBeLessThan(0.3); });
    }
    expect(met, 'and most of them were hit').toBeGreaterThan(250);
  });
  it('bosses are never held, lifted or frozen still by any of them', { timeout: 60000 }, () => {
    for (const who of NEW) for (const s of SLOTS) for (const fo of [0, 1, 2] as Form[]) for (const t of BOSSES) {
      const r = rig(who, { rank: 4, form: fo, z: 2.5, talents: Object.keys(TALENTS).filter((q) => q.startsWith(who)) }), m = going(r, t, 29); m.ab = m.ab2 = 1e9; m.ccN = 0; r.run(0.2); r.cast(s, m.e.x, m.e.z); let bad = ''; r.run(6, () => { quiet(r); if (m.held || [1, 2, 4, 5].includes(m.e.held)) bad = `held ${m.e.held}`; if (m.e.flags & EF.FROZEN) bad = 'frozen'; }); expect(bad, `${abilityOf(who, s).id} ${fo} ${t}`).toBe('');
    }
  });
  it('four Ravns who trade as often as they can keep one golem for less than forty seconds, and nobody else keeps it for ever', { timeout: 60000 }, () => {
    const go = (who: HeroId, s: AbilitySlot, back: number, sec: number, n = 4, rest = 1): { t: number; s: number } => { const r = rig(who, { rank: 4, n, x: -14 }), m = going(r, 'stag', 20), t0 = r.s.time; for (const x of r.sim.w.heroes) x.m.q = rest; m.ab = m.ab2 = 1e9; let t = 0; while (t < sec && m.e.s < 56) { t = r.s.time - t0; r.run(1 / 30, () => quiet(r)); r.s.heroes.forEach((h) => { h.x = m.e.x - back; h.z = 1; h.petX = h.x; h.petZ = h.z; if (h[`${s as 'a'}Cd`] <= 0) r.cmd({ t: 'cast', slot: s, x: m.e.x, z: m.e.z, id: m.e.id }, h.id); }); } return { t, s: m.e.s }; }, plain = 36 / going(rig('ravn'), 'stag', 5).base;
    for (const rest of [1, 0.5]) for (const [n, back] of [[4, 8], [4, 12], [2, 11], [1, 12]]) { const q = go('ravn', 'b', back, 120, n, rest); expect(q.t - plain, 'they do reach it').toBeGreaterThan(8); expect(q.t - plain, `${n} of them, ${q.t.toFixed(1)} s in place of ${plain.toFixed(1)}`).toBeLessThan(40); } for (const [who, s, back] of [['ylva', 'b', 2], ['embla', 'a', 4]] as [HeroId, AbilitySlot, number][]) expect(go(who, s, back, 60).s, who).toBeGreaterThan(20 + 0.2 * 36 * (60 / plain));
  });
  it('nothing of hers is left behind when a Warden goes', () => {
    for (const who of NEW) for (const s of SLOTS) { const r = rig(who, { n: 2, z: 4, talents: Object.keys(TALENTS).filter((q) => q.startsWith(who)) }), m = going(r, 'pillbug', 30); r.run(0.1); r.cast(s, 0, 0); r.run(0.8, () => quiet(r)); r.sim.removePlayer(0); r.run(12, () => quiet(r)); expect(m.e.held, `${who} ${s}`).toBe(0); expect(r.s.soldiers.length, `${who} ${s}`).toBe(0); expect(r.s.zones.filter((z) => z.kind !== 'blackout').length, `${who} ${s}`).toBe(0); finite(r.s); }
  });
  it('the same keys make the same game', () => { const go = (): string => { const r = new Rig(flat(), { players: NEW.map((hero, i) => player({ playerId: `p${i}`, hero, talents: Object.keys(TALENTS).filter((q) => q.startsWith(hero)) })) }), g = new Rng(3); for (const x of r.sim.w.heroes) { const h = x.h; h.rCharge = 1; for (const s of SLOTS) { h[`${s}R`] = 3; h[`${s}F`] = 1; } h.x = h.px = x.h.id * 3 - 3; h.z = h.pz = 3; } for (let i = 0; i < 24; i++) going(r, g.pick(['beetle', 'moth', 'ant', 'silverfish', 'bats'] as EnemyId[]), g.range(5, 30), 300); for (let i = 0; i < 40; i++) { const k = i % 3; r.input[k] = { ...idle, atk: g.int(0, 3) as 0, aim: g.range(-3, 3), dist: g.range(1, 9), mx: g.range(-1, 1), mz: g.range(-1, 1) }; r.cmd({ t: 'cast', slot: g.pick(SLOTS), x: g.range(-8, 12), z: g.range(-3, 3) }, k); r.run(0.4); } finite(r.s); return JSON.stringify(r.s); }; expect(go()).toBe(go()); });
});

describe('what goes over the line', () => {
  const T = TABLES[HERO_TABLE], wire = (h: Hero): Hero => entity(T, h.id, pack(T, h as unknown as Record<string, unknown>, undefined, true)) as unknown as Hero, ground = groundOf(flat(), []);
  it('Glo and Grim: whoever starts from what has arrived and goes the same steps again is at the same place, to the last bit', () => {
    for (const who of ['embla', 'ylva'] as HeroId[]) {
      const g = new Rng(17), h = me(rig(who)); let old: Hero[] = [], keys: MoveInput[] = [], away = 0, back = 0, asked = 0; h.speed = 5.37; h.range = who === 'embla' ? 6.283 : 3; let i: MoveInput = { ...idle, atk: 1 };
      for (let k = 0; k < 4000; k++) {
        if (k % 17 === 0) i = quantInput({ ...idle, atk: g.pick([0, 1, 1, 2, 2, 2, 3] as MoveInput['atk'][]), aim: g.range(-3.1, 3.1), dist: g.range(0.5, 12), mx: g.next() < 0.3 ? 0 : g.range(-1, 1), mz: g.range(-1, 1), hold: g.pick([0, 0, 0, 2] as const) });
        if (k % 400 === 0) h.petS = g.pick(who === 'embla' ? [0, 1, 2, 4, 5] : [0, 0, 3]); if (k % 400 === 90) h.petS = 0; if (k % 97 === 0) startDash(h, i);
        stepHeroMotion(h, i, flat(), TICK); petStep(h, i, TICK, ground); if (Math.hypot(h.petX - h.x, h.petZ - h.z) > 1.5) away++; else back++; old.push(wire(h)); keys.push(i);
        if (old.length > 9) { const q = old.shift()!; keys.shift(); if (!(q.dashT > 0) && !old.some((o) => o.dashT > 0) && old.every((o) => o.petS === q.petS)) { for (const e of keys) { stepHeroMotion(q, e, flat(), TICK); petStep(q, e, TICK, ground); } expect([q.petX, q.petZ, q.petDir], `${who} ${k}`).toEqual([h.petX, h.petZ, h.petDir]); asked++; } }
      } expect(asked).toBeGreaterThan(1500); expect(back).toBeGreaterThan(300); if (who === 'embla') expect(away).toBeGreaterThan(300); expect([h.petX, h.petZ, h.petDir].every(Number.isFinite)).toBe(true);
    }
  });
  it('petStep touches the companion and nothing else, and leaves those alone who have none', () => { for (const who of ['embla', 'ylva', 'ravn', 'linnea'] as HeroId[]) { const r = rig(who), h = me(r); h.petX = 3; h.petZ = 1; const was = JSON.parse(JSON.stringify(h)) as Record<string, unknown>; petStep(h, { ...idle, atk: 2, aim: 1, dist: 5 }, TICK, ground); const now = JSON.parse(JSON.stringify(h)) as Record<string, unknown>, other = Object.keys(now).filter((k) => JSON.stringify(now[k]) !== JSON.stringify(was[k])); if (who === 'embla' || who === 'ylva') { expect(other.length).toBeGreaterThan(0); expect(other.every((k) => ['petX', 'petZ', 'petDir'].includes(k)), `${other}`).toBe(true); } else expect(other).toEqual([]); } });
  it('the snow, the ice, the dark, the wolves, the copies and the bite arrive as what they are', () => {
    const seen = new Set<string>(); let seq = 0;
    const look = (r: Rig): void => { const w = new BitWriter(), f = buildFrame(r.s, ++seq, seq * 33, 0, null); writeFrame(w, null, f, newLives()); const q = frameToState(readFrame(new BitReader(w.finish()), null, f.seq, f.tick, f.ms, f.ev, newLives())); expect(diffState(r.s, q, true).slice(0, 5)).toEqual([]); for (const z of r.s.zones) { expect(q.zones.find((e) => e.id === z.id)?.kind).toBe(z.kind); seen.add(z.kind); } for (const o of r.s.soldiers) { expect(q.soldiers.find((e) => e.id === o.id)?.kind).toBe(o.kind); seen.add(o.kind); } for (const o of r.s.projectiles) { expect(q.projectiles.find((e) => e.id === o.id)?.kind).toBe(o.kind); seen.add(o.kind); } for (const e of r.s.enemies) { expect(q.enemies.find((o) => o.id === e.id)?.held).toBe(e.held); seen.add(`held ${e.held}`); } for (const h of r.s.heroes) { const o = q.heroes[h.id]; expect([o.petS, o.petEl, o.again]).toEqual([h.petS, h.petEl, h.again]); seen.add(`pet ${h.petS}`); } };
    for (const who of NEW) for (const s of SLOTS) for (const fo of [0, 1, 2] as Form[]) { const r = rig(who, { form: fo, z: 3, x: -2 }); lends(r, 1); for (const q of [29, 30, 31]) still(r, 'pillbug', q); r.run(0.1); r.cast(s, 2, 0); for (let i = 0; i < 90; i++) { if (i % 6 === 0) look(r); r.run(1 / 30, () => quiet(r)); } if (who === 'ravn' && s === 'r') { r.run(4); look(r); r.run(0.5); look(r); } }
    for (const k of ['blackout', 'winter', 'ice', 'copy', 'icewolf', 'held 5', 'held 2', 'pet 0', 'pet 2', 'pet 3', 'pet 4', 'pet 5']) expect([...seen], k).toContain(k);
  });
});

describe('how a bot uses them', () => {
  const asks = (r: Rig, who: HeroId, s: AbilitySlot, at: { x: number; z: number; id?: number }): boolean => HERO_SIM[who].bot![s]!(r.s, me(r), { id: 0, value: 1, ...at }, r.sim.def);
  it('Embla swallows what the towers round her have least of, and only on an empty stomach', () => { const r = rig('embla', { x: 0, z: 5 }), a = r.tower(1, 'globe'), at = { x: a.t.x, z: a.t.z }; r.run(0.1); expect(asks(r, 'embla', 'c', at)).toBe(true); me(r).petEl = FROST; expect(asks(r, 'embla', 'c', at)).toBe(false); });
  it('and takes off for seven, or for one that is large enough', () => { const r = rig('embla', { x: 0, z: 2 }); for (let i = 0; i < 6; i++) still(r, 'ant', 27 + i * 0.5); r.run(0.1); expect(asks(r, 'embla', 'r', { x: 0, z: 0 })).toBe(false); still(r, 'ant', 31); r.run(0.1); expect(asks(r, 'embla', 'r', { x: 0, z: 0 })).toBe(true); const b = rig('embla', { x: 0, z: 2 }); still(b, BOSSES[0], 29); b.run(0.1); expect(asks(b, 'embla', 'r', { x: 0, z: 0 })).toBe(true); });
  it('Ylva howls at four, once the first of them is past half of its way', () => { const go = (n: number, s: number): boolean => { const r = rig('ylva'), p = still(r, 'ant', s); for (let i = 1; i < n; i++) still(r, 'ant', s - i * 0.4); r.run(0.1); me(r).x = p.e.x; me(r).z = 2; return asks(r, 'ylva', 'c', { x: p.e.x, z: 0 }); }, half = going(rig('ylva'), 'ant', 1).path.length / 2; expect(go(3, half + 4)).toBe(false); expect(go(5, half + 4)).toBe(true); expect(go(5, half - 4)).toBe(false); });
  it('Ravn trades only when he stands further out, and puts out the light for many', () => { const r = rig('ravn'), L = r.sim.def.lamp, m = still(r, 'ant', going(r, 'ant', 1).path.length - 4); r.run(0.1); const at = { x: m.e.x, z: m.e.z, id: m.e.id }, d = Math.hypot(at.x - L.x, at.z - L.z); me(r).x = L.x - d - 10; me(r).z = L.z; expect(asks(r, 'ravn', 'b', at)).toBe(true); me(r).x = at.x; me(r).z = at.z + 1; expect(asks(r, 'ravn', 'b', at)).toBe(false); const q = rig('ravn', { z: 4 }); still(q, 'ant', 28); q.run(0.1); expect(asks(q, 'ravn', 'c', { x: 0, z: 0 })).toBe(false); still(q, BOSSES[0], 28.5); q.run(0.1); expect(asks(q, 'ravn', 'c', { x: 0, z: 0 })).toBe(true); });
});

describe('nothing that lasts is on all the time', () => {
  it('two minutes of casting each of them as soon as it is ready', { timeout: 60000 }, () => {
    for (const who of ['embla', 'ravn'] as HeroId[]) for (const fo of [0, 1, 2] as Form[]) for (const rank of [1, 4]) for (const all of [false, true]) {
      const a = abilityOf(who, 'c'), r = rig(who, { rank, form: fo, z: 5, talents: all ? Object.keys(TALENTS).filter((t) => t.startsWith(who)) : [] }), h = me(r); expect(a.lasts).toBe('dur'); X(r).m.q = 0.2; lends(r, 1); still(r, 'stag', 30); let on = 0, t = 0, casts = 0;
      while (t < 120) { t += TICK; r.run(1 / 30, () => quiet(r)); if (h.cCd <= 0) { r.cast('c', who === 'embla' ? r.s.towers[0].x : 0, who === 'embla' ? r.s.towers[0].z : 0); casts++; } if (who === 'embla' ? h.petEl > 0 : r.s.zones.some((z) => z.kind === 'blackout')) on++; }
      expect(casts, a.id).toBeGreaterThan(4); expect((on * TICK) / t, `${a.id} ${fo} ${rank} ${all ? 'with all talents' : ''}`).toBeLessThan(0.78); expect(on).toBeGreaterThan(0);
    }
    for (const s of ['a', 'b', 'r'] as AbilitySlot[]) for (const who of NEW) expect(abilityOf(who, s).lasts, 'one more to be measured').toBeUndefined();
  });
});
