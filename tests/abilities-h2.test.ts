/** Tinn, Flint, Naal and Tora with all four abilities: every rank, every form, every talent does what its text says (heroes.md 3.4 to 3.7, 4.5 to 4.8, 11). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ENEMIES } from '@/content/enemies';
import { ABILITIES, abilityOf, abilityText, HEROES, TALENTS, type AbilityDef } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import { TOWERS } from '@/content/towers';
import { capture, readCheckpoint, revive } from '@/net/revive';
import { autoAim } from '@/sim/aim';
import { maxCharges } from '@/sim/cast';
import { foesOf, groundOf, towersOf, within } from '@/sim/foes';
import { HERO_SIM } from '@/sim/heroes';
import { layersOf } from '@/sim/heroes/flint';
import { notYet, sew } from '@/sim/heroes/naal';
import { steel } from '@/sim/heroes/tora';
import { chosen, hits, landing, landing2, type Spread } from '@/sim/landing';
import { lift, taken } from '@/sim/states';
import { jamTower } from '@/sim/towers/core';
import { EF, elCode, HF, SLOTS, type AbilitySlot, type Branch, type EnemyId, type Form, type HeroId, type SimEvent, type TowerId } from '@/sim/types';
import type { Mob, TowerX, World } from '@/sim/world';
import { finite, flat, idle, player, Rig, setup } from './sim-util';

const FOUR: HeroId[] = ['tinn', 'flint', 'naal', 'tora'], BOSSES = (Object.keys(ENEMIES) as EnemyId[]).filter((t) => ENEMIES[t].boss);
interface How { x?: number; z?: number; rank?: number; form?: Form | string; talents?: string[]; n?: number; armed?: boolean; mates?: HeroId[] }
const form = (id: string): Form => { for (const a of Object.values(ABILITIES)) { const i = a.forms.findIndex((f) => f.id === id); if (i >= 0) return (i + 1) as Form; } throw new Error(id); };
/** All four learnt, ready, and a weapon that keeps quiet unless it is asked for. */
function rig(who: HeroId, o: How = {}): Rig {
  const { x = 0, z = 5, rank = 2, talents = [], n = 1, armed = false, mates = [] } = o, fo = typeof o.form === 'string' ? form(o.form) : o.form ?? 0, all = [...Array.from({ length: n }, () => who), ...mates], r = new Rig(flat(), { players: all.map((hero, i) => player({ playerId: `p${i}`, hero, talents: i < n ? talents : [] })) });
  for (const q of r.sim.w.heroes) { const h = q.h; h.x = h.px = x; h.z = h.pz = z; h.rCharge = 1; for (const s of SLOTS) { h[`${s}R`] = rank; h[`${s}F`] = h.id < n ? fo : 0; if (s !== 'r') h[`${s}N`] = maxCharges(q, s) > 1 ? maxCharges(q, s) : 0; } if (!armed) q.cd = 1e9; }
  r.sim.w.extraLeft = 99; const cast = r.cast.bind(r); r.cast = (s, px, pz) => { r.sim.w.rebuild(); return cast(s, px, pz); }; return r;   // whoever has just been put there is found as well
}
const quiet = (r: Rig): void => { for (const q of r.sim.w.heroes) q.cd = 1e9; };
/** so many seconds without a single shot of theirs */
const hush = (r: Rig, sec: number, each?: () => void): SimEvent[] => r.run(sec, () => { quiet(r); each?.(); });
const lost = (m: Mob): number => m.e.maxHp - m.e.hp, sum = (l: Mob[]): number => l.reduce((a, m) => a + lost(m), 0);
const events = <E extends SimEvent['e']>(ev: SimEvent[], e: E): Extract<SimEvent, { e: E }>[] => ev.filter((q) => q.e === e) as never;
const going = (r: Rig, t: EnemyId, s: number, hp = 1e6): Mob => { const m = r.spawn(t, s); m.e.hp = m.e.maxHp = hp; m.ab = m.ab2 = 1e9; return m; };
/** the same one, and nothing it wears makes a number crooked */
const bare = (r: Rig, t: EnemyId, s: number, hp = 1e6): Mob => { const m = r.dummy(t, s, hp); m.armour = 0; m.e.shield = m.e.maxShield = 0; return m; };
const B = (r: Rig): number => HEROES[r.s.heroes[0].hero].dmg;
const put = (r: Rig, x: number, z: number, i = 0): void => { const h = r.s.heroes[i]; h.x = h.px = x; h.z = h.pz = z; };
const hand = (r: Rig, x: number, z: number, atk: 0 | 1 | 2 = 2): void => { const h = r.s.heroes[0]; r.input[0] = { ...idle, atk, aim: Math.atan2(x - h.x, z - h.z), dist: Math.hypot(x - h.x, z - h.z) }; };
const n = (id: keyof typeof ABILITIES, k: string, rank = 2): number => ABILITIES[id].n[k][rank - 1];
const tower = (r: Rig, t: number): TowerX => r.sim.towerAt(t)!;

describe('what is written about them', () => {
  it('has a number for every gap, at every rank, in both languages', () => {
    for (const who of FOUR) for (const s of SLOTS) { const a = abilityOf(who, s); for (const rank of [1, 2, 3, 4]) { const t = abilityText(a, rank); expect(`${t.en} ${t.no}`, a.id).not.toMatch(/[{}]|NaN|undefined|!/); } for (const f of a.forms) expect(`${f.name.en} ${f.name.no} ${f.desc.en} ${f.desc.no}`, f.id).not.toMatch(/[{}]|NaN|undefined|!|\u2014|\u2013/); }
    for (const [id, t] of Object.entries(TALENTS)) if (/^(tinn|flint|naal|tora)/.test(id)) { expect(`${t.name.en} ${t.name.no} ${t.desc.en} ${t.desc.no}`, id).not.toMatch(/[{}]|NaN|undefined|!|\u2014|\u2013/); expect(t.desc.no.length, id).toBeGreaterThan(10); }
  });
  it('the percent in a text is the number the rules use', () => { for (const who of FOUR) for (const s of SLOTS) { const a: AbilityDef = abilityOf(who, s); for (const [k, of] of [['pct', 'rate'], ['pct', 'haste'], ['pctRate', 'rate'], ['pctFar', 'far']]) if (a.n[k] && a.n[of] && a.n[of][0] < 1) for (let i = 0; i < 4; i++) expect(a.n[k][i], `${a.id} ${k}`).toBe(Math.round(a.n[of][i] * 100)); } });
  it('gets better with every rank: sooner back, never weaker', () => { for (const who of FOUR) for (const s of SLOTS) { const a: AbilityDef = abilityOf(who, s); for (let i = 1; i < 4; i++) { expect(a.cd[i], a.id).toBeLessThanOrEqual(a.cd[i - 1]); for (const k in a.n) expect(a.n[k][i], `${a.id} ${k}`).toBeGreaterThanOrEqual(a.n[k][i - 1]); } } });
  it('all of them can be chosen, and have rules for every slot, every level and no form twice', () => { for (const who of FOUR) { expect(HEROES[who].soon, who).toBeFalsy(); for (const s of SLOTS) expect(HERO_SIM[who].cast[s], `${who} ${s}`).toBeTruthy(); for (const l of [4, 8, 16, 20]) for (const k of 'ab') expect(TALENTS[`${who}${l}${k}`], `${who}${l}${k}`).toBeTruthy(); } });
});

describe('every rank hits harder than the one before', () => {
  it('with everybody standing still', () => {
    const worth: [HeroId, AbilitySlot, number, number][] = [['tinn', 'a', 0, 0], ['tinn', 'b', 0, 0], ['flint', 'a', 0, 0], ['flint', 'b', 0, -3], ['flint', 'c', 0, 0], ['flint', 'r', 0, 0], ['naal', 'a', 0, 0], ['naal', 'b', 0, 0], ['tora', 'a', 0, 0], ['tora', 'c', 0, 0], ['tora', 'r', 0, 0]];
    for (const [who, s, x, z] of worth) { const got: number[] = []; for (const rank of [1, 2, 3, 4]) { const r = rig(who, { rank, z: who === 'flint' ? 3 : 5 }), l = [29, 30, 31].map((q) => bare(r, s === 'b' && who === 'tinn' ? 'moth' : 'beetle', q)); if (who === 'flint' && s === 'a') for (const m of l) r.sim.w.burn(m, 0.001, 99, 100); r.cast(s, x, z); hush(r, 12); got.push(sum(l)); finite(r.s); } for (let i = 1; i < 4; i++) expect(got[i], `${who} ${s} ${got.map(Math.round).join(' ')}`).toBeGreaterThan(got[i - 1] * 1.05); }
  });
});

describe('what was drawn is what is hit', () => {
  it('twenty places each, on foot and in the air', { timeout: 60000 }, () => {
    const g = new Rng(5), list: [HeroId, AbilitySlot, number][] = [['tinn', 'a', 0.25], ['tinn', 'b', 0.4], ['flint', 'b', 0.5], ['flint', 'r', 0.05], ['naal', 'a', 0.3], ['naal', 'b', 0.05], ['tora', 'a', 0.4], ['tora', 'r', 0.65]];
    for (const [who, s, wait] of list) for (const fo of [0, 1, 2] as Form[]) for (let i = 0; i < 20; i++) {
      const r = rig(who, { form: fo, x: g.range(-4, 4), z: g.range(2, 6) }), h = r.s.heroes[0], l = Array.from({ length: 7 }, () => r.dummy(g.pick(['beetle', 'pillbug', 'moth', 'ant'] as EnemyId[]), g.range(24, 36))); hush(r, 2); for (const m of l) m.e.hp = m.e.maxHp;
      const p = { x: h.x + g.range(-6, 6), z: g.range(-3, 3) }, id = abilityOf(who, s).id, S = shapeOf(id, fo, 2), O = id === 'greathammer' ? shapeOf(id, 0, 2) : S, L = landing(groundOf(r.sim.def, []), h, s, fo, 2, p, null), two = s === 'b' && who === 'tinn' || id === 'greathammer';
      const seen = (l2: typeof L, q: Spread & { most?: number }): number[] => chosen(l2, q, foesOf(r.s, r.sim.def, 0).filter((f) => hits(l2, q, f.x, f.z, f.r, f.air, f.low, f.id, f.path)), (f) => f).map((f) => f.id);
      // both circles; whoever flies is not hit by the one on the ground
      const all = (): number[] => [...new Set([...seen(L, S), ...(two ? seen(landing2(L, O)!, O.also!).filter((q) => who === 'tora' || !r.sim.w.byId.get(q)!.air) : [])])]; expect(within(r.sim.w, L, S).map((m) => m.e.id).sort((a, b) => a - b), `${id} ${fo} ${i}`).toEqual(seen(L, S).sort((a, b) => a - b));
      let drawn = all(), met: number[] = []; const edge = new Set<number>(), at = s === 'b' && who === 'flint' ? L : p;   // who shuffles over the edge before it strikes may be hit or not
      const look = (): void => { met = [...new Set([...met, ...l.filter((m) => lost(m) > 0).map((m) => m.e.id)])]; if (!met.length) { const q = all(); for (const m of l) if (q.includes(m.e.id) !== drawn.includes(m.e.id)) edge.add(m.e.id); } }; r.cast(s, at.x, at.z); look(); hush(r, wait, look); const tidy = (q: number[]): number[] => q.filter((k) => !edge.has(k)).sort((a, b) => a - b); drawn = tidy(drawn); met = tidy(met); expect(edge.size).toBeLessThan(3);
      // the trail he leaves, the one who lands on others, the bonfire's own embers, the wire from the hammer to her, the cloud that follows reach a little further than the blow
      if (who === 'flint' || fo === 1 && id === 'anchorbolt' || fo === 2 && (id === 'calledhome' || id === 'greathammer')) { for (const d of drawn) expect(met, `${id} ${fo} ${i}`).toContain(d); } else expect(met, `${id} ${fo} ${i}`).toEqual(drawn);
    }
  });
});

describe('the rules nobody may break', () => {
  it('no ability, rank, form or talent brings anybody nearer the Hearth', { timeout: 110000 }, () => {
    const g = new Rng(11), kinds: EnemyId[] = ['beetle', 'silverfish', 'pillbug', 'ant', 'moth', 'hawkmoth', 'centipede', 'stag', 'knight', 'mouse', 'hornet', 'earwig']; let met = 0;
    for (let i = 0; i < 200; i++) {
      const who = g.pick(FOUR), s = g.pick(SLOTS), fo = g.int(0, 2) as Form, rank = g.int(1, 4), id = abilityOf(who, s).id, talents = Object.keys(TALENTS).filter((t) => t.startsWith(who) && g.next() < 0.5), type = g.pick(kinds), s0 = 22 + g.next() * 10, dx = g.range(-3, 3), z = g.range(-4, 4), ax = g.range(-1.5, 1.5), more: AbilitySlot = s === 'a' ? 'b' : 'a';
      const run = (on: boolean): number[] => { const r = rig(who, { x: s0 - 28 + dx, z, rank, form: fo, talents }), m = going(r, type, s0), out: number[] = []; hush(r, 0.7); if (on) { r.cast(s, m.e.x + ax, m.e.z); r.cast(more, m.e.x + ax, m.e.z); } else r.run(2 / 30); for (let t = 0; t < 12; t++) { hush(r, 0.5); if (on && t === 3 && r.s.heroes[0].again) r.cast('a'); out.push(m.mode === 'road' ? m.e.s : -99); } if (on && (lost(m) > 0 || m.e.held)) met++; finite(r.s); return out; };
      const a = run(true), b = run(false); a.forEach((q, t) => { if (b[t] > 0) expect(q - b[t], `${i} ${id} form ${fo} rank ${rank} ${type} after ${t / 2 + 0.5} s, ${talents.join(' ')}`).toBeLessThan(0.35); });
    }
    expect(met, 'and most of them were hit').toBeGreaterThan(120);
  });
  it('bosses are never held, lifted, lured or frozen still by any of them', { timeout: 60000 }, () => {
    for (const who of FOUR) for (const s of SLOTS) for (const fo of [0, 1, 2] as Form[]) for (const t of BOSSES) {
      const r = rig(who, { rank: 4, form: fo, z: 2.5 }), m = going(r, t, 29); m.ccN = 0; r.run(0.2); r.cast(s, m.e.x, m.e.z); let bad = ''; hush(r, 5, () => { if (m.e.held === 1 || m.e.held === 2 || m.e.held === 4) bad = `held ${m.e.held}`; if (m.e.flags & EF.FROZEN) bad = 'frozen'; }); expect(bad, `${abilityOf(who, s).id} ${fo} ${t}`).toBe('');
    }
  });
  it('what stands for a while is up for three quarters of the time at most, whatever shortens the wait', { timeout: 60000 }, () => {
    const up: [HeroId, AbilitySlot, string[], (r: Rig) => boolean][] = [['tinn', 'c', [], (r) => r.s.zones.some((z) => z.kind === 'signal')], ['naal', 'b', [], (r) => r.s.enemies.some((e) => e.flags & EF.STITCHED)], ['naal', 'c', ['naal16b'], (r) => !!(r.s.heroes[0].flags & HF.TIED)], ['tora', 'b', [], (r) => { const t = tower(r, 1).temper; return !!t && t.t > r.sim.w.time; }], ['tora', 'c', [], (r) => r.s.zones.some((z) => z.kind === 'rod')]];
    for (const [who, s, talents, is] of up) for (const fo of [0, 1, 2] as Form[]) for (const rank of [1, 4]) {
      const r = rig(who, { rank, form: fo, talents, z: 1 }), x = r.sim.w.heroes[0], t = r.tower(1, 'watch'); Object.assign(x.m, { q: 0.3 }); if (who === 'naal' && s === 'b') { bare(r, 'mouse', 30); bare(r, 'mouse', 32); } let k = 0; for (let i = 0; i < 90 * 30; i++) { if (x.h[`${s}Cd` as 'aCd'] <= 0) r.cast(s, t.t.x, t.t.z); else r.run(1 / 30); quiet(r); if (is(r)) k++; } expect(k / 2700, `${abilityOf(who, s).id} form ${fo} rank ${rank}`).toBeLessThan(0.78); expect(k / 2700, `${abilityOf(who, s).id} form ${fo} rank ${rank}`).toBeGreaterThan(0.25);
    }
  });
  it('the same seed gives the same fight, tick by tick', () => {
    const run = (): string => { let out = ''; for (const who of FOUR) for (const k of ['a', 'b']) { const r = rig(who, { rank: 4, form: k === 'a' ? 1 : 2, armed: true, n: 2, talents: Object.keys(TALENTS).filter((t) => t.startsWith(who) && t.endsWith(k)) }), g = new Rng(3); r.tower(1, 'watch'); r.tower(5, 'globe'); for (let i = 0; i < 12; i++) r.spawn(g.pick(['beetle', 'moth', 'ant', 'hornet'] as EnemyId[]), 10 + i * 1.5, { hp: 5 }); for (let i = 0; i < 16; i++) { r.cmd({ t: 'cast', slot: SLOTS[i % 4], x: g.range(-5, 5), z: g.range(-2, 2) }, i % 2); r.run(0.5); } finite(r.s); out += JSON.stringify([r.s.enemies.map((e) => [e.id, e.hp, e.s, e.x, e.z]), r.s.gold, r.s.heroes.map((h) => [h.x, h.z, h.rCharge, h.damage])]); } return out; }; expect(run()).toBe(run());
  });
  it('one who leaves in the middle of it leaves nothing behind that goes on for ever', () => {
    for (const who of FOUR) for (const fo of [0, 1, 2] as Form[]) { const r = rig(who, { form: fo, rank: 4, armed: true, mates: ['linnea'], z: 3, talents: Object.keys(TALENTS).filter((t) => t.startsWith(who) && t.endsWith('a')) }), t = r.tower(1, 'watch'), m = r.dummy('beetle', 30); r.dummy('moth', 31); for (const s of SLOTS) r.cast(s, s === 'b' && who === 'tora' || s === 'c' && who === 'naal' ? t.t.x : 0, s === 'b' && who === 'tora' || s === 'c' && who === 'naal' ? t.t.z : 0); r.run(1); r.sim.removePlayer(0); r.run(20); finite(r.s); expect(r.s.zones.filter((z) => z.owner === 0), `${who} ${fo}`).toEqual([]); expect(r.s.projectiles.filter((p) => p.owner === 0), `${who} ${fo}`).toEqual([]); expect(r.sim.w.heroes[1]?.mul ?? 1, 'nobody keeps what he gave').toBe(1); expect(r.s.soldiers.filter((q) => q.kind === 'guard').length).toBe(0); expect(m.dead).toBe(false); }
  });
});

describe('Tinn', () => {
  it('a bolt is harder for every one it goes through, up to the fourth', () => {
    const r = rig('tinn', { x: -6, z: 0, armed: true }), l = [26, 27.2, 28.4, 29.6, 30.8].map((s) => bare(r, 'silverfish', s)); r.sim.w.heroes[0].m.crit = 0; hand(r, 10, 0); r.run(0.7); const d = l.map(lost); expect(d[0]).toBeGreaterThan(15); for (let i = 1; i < 4; i++) expect(d[i] / d[0]).toBeCloseTo(1 + 0.1 * i, 2); expect(d[4], 'four, and no more').toBe(0);
  });
  it('goes through armour where there is frost in it', () => { const go = (cold: boolean): number => { const r = rig('tinn', { armed: true }), m = r.dummy('beetle', 30), w = r.sim.w; m.armour = 18; w.heroes[0].m.crit = 0; if (cold) { m.e.mark = elCode('frost'); m.markT = 99; m.markBy = -1; } hand(r, 0, 0); r.run(0.5); return lost(m); }; expect(go(true)).toBeGreaterThan(go(false) + 10); });
  it('Punch Bolt: everybody in the row, and back they go, a boss only a little', () => {
    const r = rig('tinn', { x: -8, z: 0 }), l = [26, 30, 34].map((s) => going(r, 'beetle', s)), s0 = l.map((m) => m.e.s); r.cast('a', 5, 0); hush(r, 1); l.forEach((m, i) => { expect(lost(m)).toBeGreaterThan(0); expect(m.e.s).toBeLessThan(s0[i] - 1.5); }); const q = rig('tinn', { x: -8, z: 0 }), b = going(q, 'mouse', 30), b0 = b.e.s; q.cast('a', 5, 0); hush(q, 0.5); expect(b.e.s).toBeGreaterThan(b0 - 1.6);
  });
  it('Double Load fires again; Nailed Down stuns and cracks instead of pushing', () => {
    const go = (f: Form | string): [number, number, boolean, number] => { const r = rig('tinn', { x: -8, z: 0, form: f }), m = going(r, 'beetle', 30), s0 = m.e.s; r.cast('a', 5, 0); hush(r, 0.3); const st = m.stunT > r.sim.w.time + 0.8; hush(r, 0.6); return [lost(m), m.e.s - s0, st, m.brittle]; }; const p = go(0), d = go('doubleload'), k = go('naileddown'); expect(d[0] / p[0]).toBeGreaterThan(1.6); expect(p[2]).toBe(false); expect(k[2]).toBe(true); expect(k[3]).toBeCloseTo(0.4); expect(k[1]).toBeGreaterThan(-0.1); expect(p[1]).toBeLessThan(-1);
  });
  it('Anchor Bolt: a tower that only reaches the ground can shoot what he hauls down', () => {
    const go = (on: boolean): number => { const r = rig('tinn', { rank: 4 }); r.tower(1, 'thimble'); const m = bare(r, 'moth', 29); if (on) r.cast('b', m.e.x, m.e.z); hush(r, 0.4); const was = lost(m); hush(r, 4); return lost(m) - was; }; expect(go(false)).toBe(0); expect(go(true)).toBeGreaterThan(20);
  });
  it('Anchor Bolt: walkers near the middle are slowed, flyers walk for as long as it says, a boss for two seconds', () => {
    const down = (t: EnemyId, f: Form | string = 0): number => { const r = rig('tinn', { rank: 2, form: f }), m = going(r, t, 30); m.base = 0; r.cast('b', m.e.x, m.e.z); let k = 0; hush(r, 9, () => { if (!r.sim.w.isAir(m)) k++; }); return k / 30; }; expect(down('moth')).toBeGreaterThan(3.2); expect(down('moth')).toBeLessThan(4.6); expect(down('wyvern')).toBeGreaterThan(down('moth') * 0.5); const boss = BOSSES.find((t) => ENEMIES[t].alt > 0)!; expect(down(boss)).toBeLessThan(3.2); expect(down('moth', 'clipped'), 'for good').toBeGreaterThan(8);
    const r = rig('tinn'), m = going(r, 'beetle', 30); r.cast('b', 0, 0); hush(r, 0.5); expect(m.slow).toBeCloseTo(0.6); expect(lost(m)).toBeGreaterThan(0);
  });
  it('Anchor Bolt: somebody on foot who hangs in the air is in the claw, and not hit from below as well', () => { const r = rig('tinn', { rank: 1 }), m = bare(r, 'beetle', 30); lift(r.sim.w, m, 2, 0, 0); hush(r, 0.3); r.cast('b', m.e.x, m.e.z); hush(r, 0.6); expect(m.e.held).toBe(2); expect(lost(m) / B(r)).toBeCloseTo(n('anchorbolt', 'mul', 1), 2); });
  it('Clipped Wings: thrown up by somebody else it comes down again, and stays there', () => {
    const go = (f: Form | string): boolean => { const r = rig('tinn', { form: f }), m = r.dummy('moth', 30); r.cast('b', m.e.x, m.e.z); hush(r, 1); expect(r.sim.w.isAir(m)).toBe(false); expect(lift(r.sim.w, m, 1, 0, 0)).toBe(true); let up = false; hush(r, 0.5, () => { if (m.e.held === 2) up = true; }); expect(up).toBe(true); hush(r, 6); return r.sim.w.isAir(m); }; expect([go(0), go('clipped')]).toEqual([true, false]);
  });
  it('Long Chain reaches wider and drops them on those below', () => { const go = (f: Form | string): number => { const r = rig('tinn', { form: f }), a = r.dummy('moth', 30), b = bare(r, 'beetle', 31.6); r.cast('b', a.e.x - 1, a.e.z); hush(r, 1); return lost(b); }; expect(go(0)).toBe(0); expect(go('longchain')).toBeGreaterThan(20); });
  it('On My Mark: towers shoot there first, faster and further, and mute ones close by are quicker', () => {
    const r = rig('tinn'), t = r.tower(1, 'watch'), near = bare(r, 'beetle', 28), far = bare(r, 'beetle', 33), b = r.tower(5, 'musicbox'); hush(r, 1); r.cast('c', 3, 0); hush(r, 1); const n0 = lost(near), f0 = lost(far), rate = t.rate, reach = t.t.range / t.range; hush(r, 2.5); expect(lost(far) - f0).toBeGreaterThan(10); expect(lost(near) - n0, 'not at the other').toBeLessThan(1); expect(rate).toBeGreaterThan(1.19); expect(reach).toBeCloseTo(1 + n('onmymark', 'far'), 1); expect(b.signal!.rate).toBeCloseTo(1.2); hush(r, 5); expect(t.t.range / t.range).toBeCloseTo(1, 2);
  });
  it('On My Mark: a lantern can point as well: its lights go there first, as much sooner as those of anybody else', () => { const r = rig('tinn', { rank: 4 }), t = r.tower(1, 'souls'), first = bare(r, 'beetle', 33), there = bare(r, 'beetle', 26); t.store = 20; hush(r, 1.5); expect([lost(first) > 0, lost(there)]).toEqual([true, 0]); r.cast('c', -5.5, 0); hush(r, 1); const was = [lost(first), lost(there)]; hush(r, 3); expect(lost(first)).toBe(was[0]); expect(lost(there)).toBeGreaterThan(was[1] + 20); expect(t.rate).toBeCloseTo(1 + n('onmymark', 'rate', 4), 5); });
  it('an orrery is quicker and no more: its ring stays on the road, under a light and on a thread', () => {
    const go = (who: HeroId, on: boolean): [number, number, TowerX] => { const r = rig(who, { rank: 4, z: -3 }), t = r.tower(1, 'orrery'), m = bare(r, 'beetle', 33); hush(r, 0.5); const at = t.t.range; if (on) r.cast('c', who === 'naal' ? t.t.x : 3, who === 'naal' ? t.t.z : 0); hush(r, 0.6); const was = lost(m); expect(t.t.range, who).toBe(at); hush(r, 4); return [lost(m) - was, t.rate, t]; };
    const a = go('tinn', true), b = go('tinn', false); expect(a[1]).toBeGreaterThan(1.3); expect(a[0]).toBeGreaterThan(b[0] * 1.1); const c = go('naal', true), d = go('naal', false); expect(c[0]).toBeGreaterThanOrEqual(d[0]); expect(c[2].line!.far).toBe(0); jamTower(rig('naal').sim.w, c[2], 9, 'web'); expect(c[2].t.disabledT, 'and nothing jams it').toBe(0);
  });
  it('All at Once: every tower that can shoot gives something, at every step, and a beam or a cloud no more than half a second of it', { timeout: 60000 }, () => {
    const mute = ['lavender', 'musicbox', 'moneybox', 'pins', 'brazier', 'runes', 'portal', 'moonwell', 'pylon'], kinds = (Object.keys(TOWERS) as TowerId[]).filter((t) => !mute.includes(t)); expect(kinds.length).toBe(15);
    for (const type of kinds) for (const [level, branch] of [[1, ''], [4, 'a'], [4, 'b']] as [number, Branch][]) {
      const go = (f: Form | string): [number, number] => {
        const r = rig('tinn', { form: f, z: -6 }), t = r.tower(1, type, level, branch), l = [...[21, 23, 25, 27, 28.5, 30, 31.5, 33, 35, 37, 39].map((s) => bare(r, 'beetle', s)), bare(r, 'moth', 29), bare(r, 'moth', 32), bare(r, 'stag', 31)]; const sends = type === 'toybox' || type === 'souls' && branch === 'a'; /* somebody has to be out there first */ t.store = Math.min(30, t.st.cap ?? 0); hush(r, 3, () => { if (!sends) t.cd = 1e9; }); const still = (): void => { t.cd = 1e9; for (const s of t.soldiers) s.cd = 1e9; }; still(); t.temper = { n: 50, t: 1e9, mul: 1, form: '', by: 0 }; r.cast('c', 1, 0); const was = sum(l); hush(r, 3, still); return [sum(l) - was, t.temper.n];
      };
      const plain = go(0), free = go('allatonce'), got = free[0] - plain[0], what = `${type} ${level}${branch}: ${Math.round(got)} on top of ${Math.round(plain[0])}`; expect(got, what).toBeGreaterThan(0); if (type === 'lens' || type === 'globe' && branch !== 'a') { expect(got, what).toBeLessThan(plain[0] * 0.5); expect(free[1], `${what}, and no blow of Temper`).toBe(plain[1]); } else expect(free[1], `${what}, a blow of Temper`).toBeLessThan(plain[1]);
    }
  });
  it('All at Once: whoever a tower has sent out strikes once, at 130 %', () => {
    for (const [type, level, branch] of [['toybox', 1, ''], ['toybox', 4, 'a'], ['souls', 4, 'a']] as [TowerId, number, Branch][]) {
      const r = rig('tinn', { form: 'allatonce', z: -6 }), t = r.tower(1, type, level, branch), m = r.dummy('beetle', 30), hit = (ev: SimEvent[]): number[] => events(ev, 'hit').filter((q) => q.src === 'melee').map((q) => q.dmg); m.armour = 0; t.store = 30; const plain = hit(hush(r, 2.5, () => { if (t.soldiers.length) t.store = 0; m.grip = 0; })), rest = (): void => { t.store = 0; m.grip = 0; for (const s of t.soldiers) s.cd = 1e9; }; rest(); const free = [...hit(r.cast('c', 0, 0)), ...hit(hush(r, 1, rest))], men = t.soldiers.length;
      expect(free.length, type).toBeGreaterThan(0); expect(free.length, 'once each').toBeLessThanOrEqual(men); for (const d of free) expect(d / plain[0], `${type} ${branch}`).toBeCloseTo(1.3, 1);
    }
  });
  it('All at Once: also those who only reach it because of the light', () => { const go = (f: Form | string): number => { const r = rig('tinn', { form: f, rank: 4, x: -4, z: -5 }), t = r.tower(0, 'watch'), far = Math.sqrt((t.range * 1.15) ** 2 - 16), m = bare(r, 'beetle', 20 + far); r.cast('c', -10 + far, 0); hush(r, 1.5, () => { t.cd = 1e9; }); return lost(m); }; expect(go(0)).toBe(0); expect(go('allatonce')).toBeGreaterThan(5); });
  it('One Stays: two on the island, however many of him there are', () => { const r = rig('tinn', { n: 3, talents: ['tinn20a'] }); for (let k = 0; k < 2; k++) { for (let i = 0; i < 3; i++) { r.s.heroes[i].rCharge = 1; r.cmd({ t: 'cast', slot: 'r', x: i * 2 - 2, z: 0 }, i); hush(r, 0.5); } expect(r.s.soldiers.length).toBeGreaterThan(8); hush(r, 16); } expect(r.s.soldiers.length).toBe(2); });
  it('All at Once is a shot for free; Standing Order walks after the strongest', () => {
    const shots = (f: Form | string): number => { const r = rig('tinn', { form: f }), t = r.tower(1, 'mortar'); r.dummy('beetle', 33); hush(r, 1.5, () => { t.cd = 9; }); r.cast('c', 3, 0); return events(hush(r, 0.5, () => { t.cd = 9; }), 'shot').length; }; expect(shots(0)).toBe(0); expect(shots('allatonce')).toBe(1);
    const r = rig('tinn', { form: 'standingorder' }), m = going(r, 'stag', 28); m.base = 2; r.cast('c', m.e.x + 1, 0); hush(r, 4); const z = r.s.zones.find((q) => q.kind === 'signal')!; expect(Math.hypot(z.x - m.e.x, z.z - m.e.z)).toBeLessThan(0.6); hush(r, 3); expect(r.s.zones.length, 'and burns longer').toBe(1);
  });
  it('Hold the Line: nobody gets past, and everything that stands guard is mended', () => {
    const r = rig('tinn', { rank: 1 }), p = r.tower(3, 'pins'); p.t.hp = 1; r.cast('r', -4, 0); const m = going(r, 'beetle', 20); hush(r, 5); expect(r.s.soldiers.filter((q) => q.kind === 'guard').length).toBe(3); expect(m.e.x, 'held for as long as anybody lets itself be held').toBeLessThan(-6); expect(p.t.hp).toBe(p.t.maxHp);
    const many = (rank: number, f: Form | string): number => { const q = rig('tinn', { rank, form: f }); q.cast('r', 0, 0); hush(q, 1); return q.s.soldiers.length; }; expect([many(1, 0), many(2, 0), many(4, 0), many(3, 'reserves'), many(4, 'reserves')]).toEqual([3, 4, 5, 6, 7]);
  });
  it('Powder Kegs: they go off with a bang', () => { const go = (f: Form | string): number => { const r = rig('tinn', { form: f }), m = bare(r, 'moth', 31); r.cast('r', 0, 0); hush(r, 0.5); for (const s of r.sim.w.soldiers) s.dmg = 0; const was = lost(m); hush(r, 15); return lost(m) - was; }; expect(go(0)).toBe(0); expect(go('powderkegs')).toBeGreaterThan(30); });
  it('talents', () => {
    const row = (t: string[], still: number): number => { const r = rig('tinn', { x: -6, z: 0, armed: true, talents: t }), l = Array.from({ length: 7 }, (_, i) => bare(r, 'silverfish', 26 + i * 0.9)); quiet(r); r.run(still, () => quiet(r)); r.sim.w.heroes[0].cd = 0; hand(r, 10, 0); r.run(0.6); return l.filter((m) => lost(m) > 0).length; }; expect([row([], 1.5), row(['tinn4a'], 1.5), row(['tinn4b'], 1.5)]).toEqual([4, 7, 3]);
    const shots = (t: string[]): number => { const r = rig('tinn', { armed: true, talents: t }); r.dummy('beetle', 30); return events(r.run(20), 'shot').length; }; expect(shots(['tinn4b']) / shots([])).toBeCloseTo(1 / 0.85, 1);
    const kick = rig('tinn', { talents: ['tinn8a'] }), h = kick.s.heroes[0]; h.dashCd = 2; kick.cast('a', 0, 0); expect(h.dashCd).toBe(0); hush(kick, 0.4); expect(h.z).toBeGreaterThan(7.5);
    const jam = (t: string[]): number => { const r = rig('tinn', { x: -8, z: 0, talents: t }), a = going(r, 'beetle', 30), b = going(r, 'beetle', 25.2); put(r, -2, 0); r.cast('a', 5, 0); hush(r, 0.45); return Math.max(a.stunT, b.stunT) - r.sim.w.time; }; expect(jam([])).toBeLessThan(0.05); expect(jam(['tinn8b'])).toBeGreaterThan(0.2);
    const clear = (t: string[]): number => { const r = rig('tinn', { mates: ['linnea'], talents: t, armed: true }), m = bare(r, 'beetle', 30); r.sim.w.heroes[1].m.crit = 0; r.sim.w.heroes[0].cd = 1e9; r.cast('c', 0, 0); r.run(4, () => { r.sim.w.heroes[0].cd = 1e9; }); const d = lost(m); r.run(4, () => { r.sim.w.heroes[0].cd = 1e9; }); expect(r.sim.w.heroes[1].mul, 'taken back').toBeCloseTo(1, 10); return d; }; expect(clear(['tinn16a']) / clear([])).toBeCloseTo(1.15, 1);
    const heavy = (t: string[]): number => { const r = rig('tinn', { talents: t }), m = r.dummy('moth', 30); r.cast('b', m.e.x, m.e.z); hush(r, 0.6); return taken(r.sim.w, m); }; expect([heavy([]), heavy(['tinn16b'])]).toEqual([1, 1.25]);
    const stays = rig('tinn', { rank: 2, talents: ['tinn20a'] }); for (let i = 0; i < 4; i++) { stays.s.heroes[0].rCharge = 1; stays.cast('r', 0, 0); hush(stays, 15); } expect(stays.s.soldiers.length, 'two at most').toBe(2);
    const safe = (t: string[]): number => { const r = rig('tinn', { talents: t }), q = r.tower(1, 'watch'); r.cast('r', 0, 0); hush(r, 1); jamTower(r.sim.w, q, 5, 'web'); return q.t.disabledT; }; expect(safe([])).toBeGreaterThan(4); expect(safe(['tinn20b'])).toBe(0);
  });
});

/** so many on one spot, burning with three layers of his own: that is what a bonfire gives them */
function pyre(k: number, o: How = {}): { r: Rig; l: Mob[] } { const r = rig('flint', { z: 3, ...o }), l = Array.from({ length: k }, (_, i) => bare(r, 'silverfish', 29.4 + 1.2 * (i / k))); /* no friend of fire, and no foe */ r.cast('r', 0, 0); hush(r, 1 / 30); r.s.zones.length = r.sim.w.zones.length = 0; for (const m of l) m.e.hp = m.e.maxHp; return { r, l }; }
describe('Flint', () => {
  it('Flare Up: nobody takes the share of more than two others, and eight with three layers cost 77 B at rank 4, no more', () => {
    for (const k of [1, 2, 3, 8, 12]) { const { r, l } = pyre(k, { rank: 4 }); r.cast('a', l[0].e.x + 0.5, 0); const one = lost(l[0]) / B(r); hush(r, 1 / 30); const mul = n('flareup', 'mul', 4); for (const m of l) expect(lost(m) / B(r), `${k}`).toBeLessThanOrEqual(3 * mul * 2 + 0.01); if (k === 1) expect(one).toBeCloseTo(3 * mul, 1); if (k === 8) { expect(sum(l) / B(r)).toBeLessThanOrEqual(77); expect(sum(l) / B(r)).toBeGreaterThan(70); } expect(l.every((m) => m.burnT <= r.sim.w.time), 'the fire is used up').toBe(true); }
  });
  it('fire of a tower is one layer, however much there is; his own count on top of it', () => {
    const r = rig('flint', { armed: true }), w = r.sim.w, a = bare(r, 'beetle', 30), b = bare(r, 'beetle', 40); for (let i = 0; i < 3; i++) w.burn(b, 1, 5, 101); expect(layersOf(w, b, 0)).toBe(1); expect(layersOf(w, a, 0)).toBe(0); const seen: number[] = []; r.run(3, () => { const k = layersOf(w, a, 0); if (k !== seen[seen.length - 1]) seen.push(k); }); expect(seen).toEqual([0, 1, 2, 3]); w.burn(b, 1, 5, 101); expect(layersOf(w, b, 0)).toBe(1);
  });
  it('whoever does not burn catches one layer, and the next one sets it off', () => { const r = rig('flint'), m = bare(r, 'beetle', 30), w = r.sim.w; r.cast('a', 0, 0); expect(layersOf(w, m, 0)).toBe(1); expect(lost(m)).toBeLessThan(2); r.s.heroes[0].aCd = 0; r.cast('a', 0, 0); expect(lost(m)).toBeGreaterThan(B(r)); expect(layersOf(w, m, 0)).toBe(0); });
  it('Pass It On lights others, and not for the same blow; White Hot keeps the fire', () => {
    const go = (f: Form | string): { r: Rig; a: Mob; b: Mob } => { const r = rig('flint', { form: f }), a = bare(r, 'beetle', 30), b = bare(r, 'beetle', 33.2); r.sim.w.burn(a, 0, 9, 0); r.cast('a', -2, 0); return { r, a, b }; }; const p = go(0), k = go('whitehot'); expect(layersOf(p.r.sim.w, p.b, 0)).toBe(0); const near = rig('flint', { form: 'passiton' }), x = bare(near, 'beetle', 30), y = bare(near, 'beetle', 32.3); near.sim.w.burn(x, 0, 9, 0); near.cast('a', -3.2, 0); expect(layersOf(near.sim.w, y, 0)).toBe(2); expect(lost(y), 'only lit').toBeLessThan(1.5); expect(layersOf(k.r.sim.w, k.a, 0)).toBeGreaterThan(0); expect(lost(k.a) / lost(p.a)).toBeCloseTo(0.8, 1);
  });
  it('Strike runs through them once, leaves fire all the way, and takes along the one it was drawn to', () => {
    const r = rig('flint', { x: -3, z: 0 }), l = [28.5, 30, 31.5].map((s) => bare(r, 'beetle', s)); const ev = [...r.cast('b', 4, 0), ...hush(r, 0.4)], hit = events(ev, 'hit').filter((q) => q.src === 'fire' && q.dmg > 10); expect(hit.length).toBe(3); expect(r.s.zones.filter((z) => z.kind === 'fire').length).toBeGreaterThan(3); expect(r.s.heroes[0].x).toBeGreaterThan(3); expect(l.every((m) => m.burnT > r.sim.w.time)).toBe(true);
  });
  it('two of him on one island: each keeps count of his own, and Flare Up takes all of it', () => {
    const r = rig('flint', { n: 2, armed: true }), w = r.sim.w, [a, b] = w.heroes, m = bare(r, 'silverfish', 30), at = (k: number): number => layersOf(w, m, k); b.cd = 1e9; for (let i = 0; i < 90 && at(0) < 3; i++) { r.run(1 / 30); b.cd = 1e9; } expect([at(0), at(1)]).toEqual([3, 1]); a.cd = 1e9; b.cd = 0; r.run(0.1); a.cd = b.cd = 1e9; hush(r, 0.4); expect(m.burnBy).toBe(1); expect([at(0), at(1)], 'one arrow of the other').toEqual([3, 2]);
    const was = lost(m); r.cast('a', 0, 0); expect((lost(m) - was) / B(r)).toBeCloseTo(3 * n('flareup', 'mul'), 1); expect([at(0), at(1)]).toEqual([0, 0]);
  });
  it('Applause with every card there is: he still has to wait for it', () => {
    for (const f of [0, 'whitehot', 'passiton'] as const) { const r = rig('flint', { rank: 4, form: f, talents: ['flint8a'] }), h = r.s.heroes[0], x = r.sim.w.heroes[0], l = Array.from({ length: 15 }, (_, i) => bare(r, 'mouse', 29 + i * 0.1)); Object.assign(x.m, { q: 0.72, a: 0.88 }); let k = 0; for (let i = 0; i < 60 * 30; i++) { for (const m of l) r.sim.w.burn(m, 0.001, 5, 101); if (h.aCd <= 0) { r.cast('a', 0, 0); k++; } else r.run(1 / 30); quiet(r); } expect(k, `${f}: casts a minute`).toBeLessThan(33); expect(k).toBeGreaterThan(20); }
  });
  it('Hot Feet, two of him to and fro through each other: one run more for every rest, and no more', () => {
    const go = (talents: string[]): number => { const r = rig('flint', { n: 2, talents, rank: 4 }); put(r, -3, 0); put(r, 3, 0, 1); let k = 0; for (let i = 0; i < 40 * 30; i++) { const c = r.s.heroes.filter((h) => h.bCd <= 0 && h.dashT <= 0).map((h) => ({ slot: h.id, cmd: { t: 'cast' as const, slot: 'b' as const, x: h.x < 0 ? 4 : -4, z: 0 } })); k += c.length; r.sim.step(r.input, c); quiet(r); } return k; }; const plain = go([]), hot = go(['flint8b']); expect(hot).toBeGreaterThan(plain * 1.4); expect(hot).toBeLessThanOrEqual(plain * 2 + 2);
  });
  it('Two in a Row has two in store; Slow Burn burns longer and holds them up', () => {
    const r = rig('flint', { form: 'twostrokes' }), h = r.s.heroes[0]; expect(h.bN).toBe(2); r.cast('b', 0, 0); hush(r, 0.5); r.cast('b', 0, 5); expect(h.bN).toBe(0); expect(events(r.cast('b', 0, 0), 'denied').length).toBe(1);
    const s = rig('flint', { form: 'slowburn', x: -3, z: 0 }), m = bare(s, 'beetle', 30); s.cast('b', 4, 0); hush(s, 0.6); expect(m.slow).toBeCloseTo(0.7); expect(s.s.zones[0].dur).toBeCloseTo(4 * 1.6);
  });
  it("Will-o'-the-Wisp: they leave the road for it, and then it bursts", () => {
    const r = rig('flint', { rank: 4 }), l = ['beetle', 'moth', 'beetle'].map((t, i) => going(r, t as EnemyId, 29 + i)), boss = going(r, 'mouse', 31); r.cast('c', 0, 2.5); hush(r, 2); for (const m of l) { expect(m.lureT, m.d.id).toBeGreaterThan(r.sim.w.time); expect(Math.hypot(m.e.x, m.e.z - 2.5), m.d.id).toBeLessThan(2); } expect(boss.lureT).toBeLessThan(r.sim.w.time); expect(sum(l)).toBe(0); hush(r, 2.4); for (const m of l) expect(lost(m)).toBeGreaterThan(B(r) * 1.5); expect(r.s.zones.length).toBe(0); hush(r, 5); for (const m of l) expect(m.mode, 'and back to the road').toBe('road');
  });
  it('thieves and saboteurs come from further away, and with Family Friend from twice as far', () => {
    const go = (talents: string[], x: number): boolean => { const r = rig('flint', { rank: 2, talents, z: 8 }); r.tower(1, 'watch'); const m = going(r, 'hornet', 30 + x); hush(r, 0.1); m.mode = 'raid'; m.seat = tower(r, 1); r.cast('c', 0, 0); hush(r, 0.5); return m.lureT > r.sim.w.time; }; expect([go([], -5.5), go([], -10), go(['flint16a'], -10)]).toEqual([true, false, true]);
  });
  it('Out for a Walk takes them back along the road; Bad Company is louder', () => {
    const far = (f: Form | string): number => { const r = rig('flint', { form: f, rank: 4 }), m = going(r, 'beetle', 30); r.cast('c', 0, 0.5); hush(r, 3.9); return m.e.x; }; expect(far('outforawalk')).toBeLessThan(far(0) - 3);
    const loud = (f: Form | string): number => { const r = rig('flint', { form: f }), m = bare(r, 'mouse', 30); r.cast('c', 0, 0); hush(r, 3.1); return lost(m); }; expect(loud('badcompany') / loud(0)).toBeCloseTo(2.3, 0);
  });
  it('Bonfire: round him, and Beacon where he points, where towers hit harder and not faster', () => {
    const r = rig('flint', { form: 'beacon', rank: 2 }), t = r.tower(1, 'watch'), m = bare(r, 'beetle', 36); put(r, 0, 7); hush(r, 0.5); const rate = t.rate; r.cast('r', 6, 0); expect(lost(m)).toBeGreaterThan(B(r) * 8); hush(r, 1); expect(t.hard!.k).toBeCloseTo(0.4); expect(t.rate).toBe(rate); hush(r, 9.5); expect(t.hard!.t).toBeLessThan(r.sim.w.time);
    const s = rig('flint', { form: 'beacon', rank: 2, z: 7 }), far = s.tower(0, 'watch'); s.cast('r', 9, 0); hush(s, 1); expect(far.hard, 'too far off').toBeNull();
  });
  it('Midsummer Night: those who caught fire go up when they fall, whoever it was', () => { const go = (f: Form | string): number => { const r = rig('flint', { form: f, z: 2 }), a = bare(r, 'beetle', 30), b = bare(r, 'beetle', 32); r.cast('r'); hush(r, 7); const was = lost(b); r.sim.w.damage(a, 1e9, 'bolt', 101, 99); hush(r, 0.5); return lost(b) - was; }; expect(go(0)).toBeLessThan(1); expect(go('midsummer')).toBeGreaterThan(15 * HEROES.flint.dmg); });
  it('talents', () => {
    const first = (t: string[]): number => { const r = rig('flint', { armed: true, talents: t }), m = bare(r, 'beetle', 30); let k = 0; r.run(0.45, () => { k = Math.max(k, layersOf(r.sim.w, m, 0)); }); return k; }; expect([first([]), first(['flint4a'])]).toEqual([1, 2]);
    const runs = (t: string[], e: EnemyId): number => { const r = rig('flint', { armed: true, talents: t }), m = going(r, e, 28); m.armour = 0; r.run(0.5); return m.burn; }; expect(runs(['flint4b'], 'silverfish') / runs([], 'silverfish')).toBeCloseTo(1.3, 1); expect(runs(['flint4b'], 'larva')).toBeCloseTo(runs([], 'larva'), 5);
    const clap = (t: string[], k: number): number => { const { r } = pyre(k, { talents: t }); r.cast('a', 0.5, 0); return r.s.heroes[0].aCd; }; expect([1, 2, 3, 4, 12].map((k) => Math.round((clap([], k) - clap(['flint8a'], k)) * 100) / 100), 'three of them clap').toEqual([0.3, 0.6, 0.9, 0.9, 0.9]);
    const hot = (t: string[], owner: number): boolean => { const r = rig('flint', { x: -3, z: 0, talents: t, mates: ['tinn'] }); r.sim.w.addZone('fire', 0, 0, 1.5, 30, owner, { dps: 1 }); r.cast('b', 4, 0); hush(r, 0.4); return r.s.heroes[0].bCd === 0; }; expect([hot([], 101), hot(['flint8b'], 101), hot(['flint8b'], 1), hot(['flint8b'], 0)]).toEqual([false, true, true, false]);
    const often = rig('flint', { x: -3, z: 0, talents: ['flint8b'] }); often.sim.w.addZone('fire', 0, 0, 1.5, 300, 101, { dps: 1 }); let runs2 = 0; for (let i = 0; i < 20 * 30; i++) { const h = often.s.heroes[0]; if (h.bCd <= 0 && h.dashT <= 0) { often.cast('b', h.x < 0 ? 4 : -4, 0); runs2++; } else often.run(1 / 30); quiet(often); } expect(runs2, 'one fire, one extra run for every rest').toBeLessThan(2 * (20 / ABILITIES.strike.cd[1]) + 3);
    const thanks = (t: string[]): number => { const r = rig('flint', { talents: t }); for (let i = 0; i < 4; i++) going(r, 'beetle', 29 + i * 0.5); const g = r.s.gold; r.cast('c', 0, 0); let most = 0; hush(r, 6, () => { most = Math.max(most, r.s.gold - g + r.s.pickups.reduce((a, p) => a + p.value, 0)); }); return most; }; expect(thanks(['flint16b']) - thanks([])).toBeGreaterThanOrEqual(4);
    const meant = (t: string[]): number => { const r = rig('flint', { talents: t, z: 10 }), m = bare(r, 'silverfish', 40); r.sim.w.addZone('fire', 10, 0, 1, 30, 0, { dps: 0.001, src: 'fire' }); hush(r, 0.1); r.cast('r'); return lost(m) / B(r); }; expect(meant([])).toBeLessThan(0.1); expect(meant(['flint20a'])).toBeCloseTo(3, 0);
    const warm = (t: string[]): number => { const r = rig('flint', { talents: t, armed: true }); r.dummy('beetle', 30); r.cast('r'); return events(r.run(4.5), 'shot').length; }; expect(warm(['flint20b']) / warm([])).toBeGreaterThan(1.2);
  });
});

/** linked by her, and nothing else on them */
function seam(k: number, o: How = {}): { r: Rig; w: World; l: Mob[] } { const r = rig('naal', { rank: 3, ...o }), l = Array.from({ length: k }, (_, i) => bare(r, 'beetle', 28 + i * (4 / k))); r.cast('b', 0, 0); hush(r, 0.1); for (const m of l) m.e.hp = m.e.maxHp; return { r, w: r.sim.w, l }; }
/** World.damage hands a blow on a thread to naal.ts as soon as the joiner has put that line in */
const JOINED = /\bsew\(this/.test(readFileSync('src/sim/world.ts', 'utf8')), HEARS = /notYet\(/.test(readFileSync('src/sim/sim.ts', 'utf8')), STEELED = /steel\(/.test(readFileSync('src/sim/towers/core.ts', 'utf8')), SWINGS = /w\.blow\(/.test(readFileSync('src/sim/soldiers.ts', 'utf8'));
describe('Naal', () => {
  it('Haul In gives road back and never takes any: nearest to where she stands, heavy ones not all the way, bosses hardly', () => {
    const go = (t: EnemyId, x: number, o: How = {}): number => { const r = rig('naal', { x, z: 3, rank: 2, ...o }), m = going(r, t, 34); m.base = 0; hush(r, 0.1); const s0 = m.e.s; r.cast('a', m.e.x, m.e.z); hush(r, 1.2); expect(lost(m)).toBeGreaterThan(0); return s0 - m.e.s; };
    expect(go('beetle', -1)).toBeCloseTo(5, 0); expect(go('beetle', -5), 'no further than the thread pulls').toBeCloseTo(7, 0); expect(go('beetle', 8), 'not towards the Hearth').toBeCloseTo(0, 1); expect(go('moth', -1)).toBeCloseTo(5, 0); expect(go('stag', -5)).toBeCloseTo(7 * 0.6, 0); expect(go('stag', -5, { talents: ['naal8a'] })).toBeCloseTo(7, 0); expect(go('mouse', -5)).toBeLessThan(1.6);
  });
  it('takes the first one in the way, Full Net up to four; Taut Thread holds and makes it dear', () => {
    const go = (f: Form | string): Mob[] => { const r = rig('naal', { x: -6, z: 0, form: f }), l = [25, 26.5, 28, 29.5, 31].map((s) => bare(r, 'beetle', s)); r.cast('a', 5, 0); hush(r, 0.4); return l.filter((m) => lost(m) > 0); }; expect(go(0).length).toBe(1); expect(go('fullnet').length).toBe(4);
    const r = rig('naal', { form: 'tautthread' }), m = going(r, 'beetle', 32); r.cast('a', 2, 0); hush(r, 1); expect(m.rootT).toBeGreaterThan(r.sim.w.time + 0.5); expect(taken(r.sim.w, m)).toBeCloseTo(1.25); hush(r, 2); expect(taken(r.sim.w, m)).toBe(1);
  });
  it('one that hangs on a seam takes the others along, half as far', () => {
    const r = rig('naal', { x: -4, z: 3, rank: 2 }), l = [30, 31, 32].map((s) => { const m = going(r, 'beetle', s); m.base = 0; return m; }); r.cast('b', 1, 0); hush(r, 0.3); const s0 = l.map((m) => m.e.s); r.cast('a', 0, 0); hush(r, 1.2); const d = l.map((m, i) => s0[i] - m.e.s), most = Math.max(...d); expect(most).toBeGreaterThan(3); expect(d.filter((q) => Math.abs(q - most / 2) < 0.3).length).toBe(2);
  });
  it('a thief lets go of its errand and is on the road again', () => { const r = rig('naal', { x: -3, z: 3 }), t = r.tower(1, 'watch'), m = going(r, 'hornet', 28); for (let i = 0; i < 400 && t.t.jam !== 'sting'; i++) hush(r, 1 / 30); expect(t.t.jam).toBe('sting'); r.cast('a', m.e.x, m.e.z); hush(r, 1.5); expect(m.seat).toBeNull(); expect(t.t.jam).toBe(''); });
  it('Stitch: as many as it says, at every rank, and slower', () => { for (const rank of [1, 2, 3, 4]) for (const f of [0, 'overlock'] as const) { const r = rig('naal', { rank, form: f }); for (let i = 0; i < 14; i++) r.dummy('ant', 28.5 + i * 0.25); r.cast('b', 0, 0); hush(r, 0.1); expect(r.s.enemies.filter((e) => e.flags & EF.STITCHED).length, `${rank} ${f}`).toBe(f ? (rank > 3 ? 12 : 9) : n('stitch', 'n', rank)); expect(r.s.enemies.filter((e) => e.flags & EF.SLOWED).length).toBeGreaterThan(4); } });
  it.each([0, 'overlock'] as const)('what one of them loses the others feel in all, once (%s)', (f) => {
    const { w, l } = seam(f ? 12 : 7, { form: f, rank: f ? 4 : 3 }), share = f ? 1.8 : 1.35; expect(l[3].stitchK * (l.length - 1)).toBeCloseTo(share, 5); for (const m of l) { m.brittle = 0.4; m.brittleT = 99; } l[3].brittleT = -1; /* what makes the others take more is not counted twice */ if (!JOINED) { sew(w, l[3], 100, 'bolt', 101, false); } else w.damage(l[3], 100, 'bolt', 101, 99); const others = sum(l) - (JOINED ? 100 : 0); expect(others).toBeCloseTo(100 * share, 0); expect(others + 100).toBeLessThanOrEqual(280.5);
  });
  it('an area passes on only once, and a blow that takes the rest of somebody only what it took', () => {
    const { w, l, r } = seam(7); for (const m of l) sew(w, m, 50, 'blast', 102, false); expect(sum(l)).toBeCloseTo(50 * 1.35, 0); sew(w, l[2], 50, 'blast', 103, false); expect(sum(l), 'somebody else in the same moment').toBeCloseTo(100 * 1.35, 0); hush(r, 1 / 30); sew(w, l[2], 50, 'blast', 102, false); expect(sum(l), 'the next pulse').toBeCloseTo(150 * 1.35, 0);
  });
  it.runIf(JOINED)('through World.damage: an area of fifty on twelve of them', () => { const { w, l } = seam(12, { form: 'overlock', rank: 4 }); w.blast(0, 0, 9, 50, 'blast', 102, { flat: true, ap: 99 }); expect(sum(l)).toBeCloseTo(12 * 50 + 50 * 1.8, 0); });
  it('a mark on one is a mark on all of them, and they do not keep it alive among themselves', () => {
    const { r, w, l } = seam(5), fire = elCode('fire'); w.with({ el: fire, great: null, jump: null }, () => w.damage(l[2], 1, 'fire', -1)); hush(r, 0.1); expect(l.map((m) => m.e.mark)).toEqual(l.map(() => fire)); const until = Math.max(...l.map((m) => m.markT)); for (const m of l) m.stitchT = 1e9; hush(r, until - w.time + 0.3); expect(l.map((m) => m.e.mark)).toEqual(l.map(() => 0));
  });
  it('the share is for those who are left; with Loose End another one is sewn on', () => {
    for (const t of [[], ['naal8b']]) { const r = rig('naal', { rank: 1, talents: t }), l = Array.from({ length: 7 }, (_, i) => bare(r, 'ant', 29 + i * 0.3)); r.cast('b', 0, 0); hush(r, 0.1); const on = (): Mob[] => l.filter((m) => !m.dead && m.stitchT > r.sim.w.time); expect(on().length).toBe(5); r.sim.w.kill(on()[0], 101); expect(on().length).toBe(t.length ? 5 : 4); expect(on()[0].stitchK * (on().length - 1)).toBeCloseTo(1.2, 5); }
  });
  it('Draw Tight: the first ones come back to the middle, and nobody moves', () => { const r = rig('naal', { form: 'drawstring' }), l = [28, 30, 33].map((s) => going(r, 'beetle', s)); r.cast('b', 0.5, 0); hush(r, 1); expect(l[2].e.s).toBeLessThan(31.5); expect(l[0].e.s).toBeCloseTo(28, 0); for (const m of l) expect(m.stunT).toBeGreaterThan(r.sim.w.time); });
  it('Lifeline: the tower ignores armour, reaches further, cannot be jammed, and whoever crosses is cut', () => {
    const r = rig('naal', { z: -4 }), t = r.tower(1, 'watch'), m = r.dummy('beetle', 30), off = r.dummy('beetle', 35); jamTower(r.sim.w, t, 9, 'web'); const h = r.s.heroes[0]; r.cast('c', t.t.x, t.t.z); hush(r, 1, () => { off.e.hp = off.e.maxHp; }); expect(t.t.jam).toBe(''); expect(h.flags & HF.TIED).toBeTruthy(); expect(t.t.range / t.range).toBeCloseTo(1.2, 1); jamTower(r.sim.w, t, 9, 'web'); expect(t.t.disabledT).toBe(0); expect(events(r.ev, 'hit').filter((q) => q.id === m.e.id && q.src === 'needle').length).toBeGreaterThanOrEqual(2); expect(events(r.ev, 'hit').some((q) => q.id === off.e.id && q.src === 'needle')).toBe(false); hush(r, 8); expect(h.flags & HF.TIED).toBeFalsy(); expect(t.t.range / t.range).toBeCloseTo(1, 2);
  });
  it('goes slack when they are too far apart, and snaps after a while', () => {
    const go = (talents: string[], far: number, sec: number): boolean => { const r = rig('naal', { talents, z: 2, rank: 4 }), t = r.tower(1, 'watch'); r.cast('c', t.t.x, t.t.z); hush(r, 0.2); put(r, 0, t.t.z - far); hush(r, sec); put(r, 0, 2); hush(r, 0.1); return !!(r.s.heroes[0].flags & HF.TIED); }; expect([go([], 13, 1), go([], 13, 1.7), go([], 11, 3), go(['naal16a'], 17, 3)]).toEqual([true, false, true, true]);
    const safe = rig('naal', { talents: ['naal16b'], z: 2 }), t = safe.tower(1, 'watch'); safe.cast('c', t.t.x, t.t.z); hush(safe, 8.5); jamTower(safe.sim.w, t, 9, 'web'); expect(t.t.disabledT, 'nothing for ten seconds more').toBe(0); hush(safe, 10); jamTower(safe.sim.w, t, 9, 'web'); expect(t.t.disabledT).toBeGreaterThan(0);
  });
  it('to a friend: both are faster, and the line between them cuts', () => { const go = (on: boolean): [number, number] => { const r = rig('naal', { z: 3, armed: true, mates: ['linnea'] }); put(r, 1, -3, 1); const m = r.dummy('beetle', 30); if (on) r.cmd({ t: 'cast', slot: 'c', x: 1, z: -3, id: -2 }); const ev = r.run(6); void ev; expect(lost(m)).toBeGreaterThan(0); return [1 / r.s.heroes[1].shotPeriod, 1 / r.s.heroes[0].shotPeriod]; }; const a = go(true), b = go(false), k = n('lifeline', 'rate') * 0.6; expect(a[0] / b[0]).toBeGreaterThan(1 + k); expect(a[1] / b[1]).toBeGreaterThan(1 + k); });
  it('Three Corners ties the next tower too and slows whoever is inside; Heartstring gives health back, three at most', () => {
    const r = rig('naal', { form: 'threecorners', z: -5, x: 2 }), a = r.tower(1, 'watch'), b = r.tower(5, 'watch'), m = r.dummy('beetle', 32); r.cast('c', a.t.x, a.t.z); hush(r, 1); expect(a.line!.t).toBeGreaterThan(r.sim.w.time); expect(b.line!.t).toBeGreaterThan(r.sim.w.time); expect(m.slow).toBeCloseTo(0.7);
    const heal = (k: number): number => { const q = rig('naal', { form: 'heartstring', z: -4 }), t = q.tower(1, 'watch'); q.s.lampHp = 10; for (let i = 0; i < k; i++) q.dummy('ant', 30 + (i % 5) * 0.05); q.cast('c', t.t.x, t.t.z); hush(q, 2); return q.s.lampHp - 10; }; expect([heal(5), heal(13), heal(30)]).toEqual([0, 2, 3]);
  });
  it('Light over the Land: mended, shielded, free, Wardens faster and towers harder, not faster', () => {
    for (const [rank, f, heal, shield, k, dur] of [[2, 0, 5, 20, 0.4, 8], [4, 0, 8, 32, 0.58, 8], [3, 'lining', 11, 45, 0.45, 8], [4, 'lining', 13, 55, 0.58, 8], [3, 'tailorsrush', 6, 24, 0.9, 12]] as const) { const r = rig('naal', { rank, form: f }), t = r.tower(1, 'watch'), x = r.sim.w.heroes[0]; hush(r, 0.2); const rate = t.rate; jamTower(r.sim.w, t, 9, 'web'); r.s.lampHp = 20; r.cast('r'); expect(r.s.lampHp).toBeCloseTo(20 + heal); expect(r.s.lampShield).toBe(shield); hush(r, 0.1); expect(t.t.jam).toBe(''); expect(t.hard!.k).toBe(k); expect(t.rate).toBe(rate); expect(x.haste).toBe(k); hush(r, dur - 0.4); expect(t.hard!.t).toBeGreaterThan(r.sim.w.time); hush(r, 0.5); expect(t.hard!.t).toBeLessThanOrEqual(r.sim.w.time); }
  });
  it('talents', () => {
    const chain = (t: string[], k: number): number[] => { const r = rig('naal', { armed: true, talents: t }), l = Array.from({ length: k }, (_, i) => bare(r, 'beetle', 30 + i * 1.5)); r.sim.w.heroes[0].m.crit = 0; hand(r, 0, 0); r.run(0.1); r.input[0] = { ...r.input[0], atk: 1 }; r.run(1.2); return l.map((m) => Math.round((lost(m) / B(r)) * 100) / 100); }; expect(chain([], 5)).toEqual([1, 0.7, 0.49, 0, 0]); expect(chain(['naal4a'], 5)).toEqual([1, 0.64, 0.41, 0.26, 0]); expect(chain(['naal4b'], 5)).toEqual([1.5, 0.7, 0.49, 0, 0]); expect(chain(['naal4b'], 2), 'also when there are only two').toEqual([1.5, 0.7]); expect(chain(['naal4b'], 1)).toEqual([1]);
    const r = rig('naal', { talents: ['naal20a'], mates: ['linnea'] }), o = r.s.heroes[1], x = r.sim.w.heroes[1]; o.aCd = 9; x.least[0] = 0; r.cast('r'); expect(o.aCd).toBeCloseTo(6, 0);
    const knot = (t: string[], sec: number): number => { const q = rig('naal', { talents: t, mates: ['linnea'], z: 2 }); put(q, 1, 0, 1); q.cmd({ t: 'cast', slot: 'c', x: 1, z: 0, id: -2 }); hush(q, 8 + sec); return 1 / q.s.heroes[1].shotPeriod; }; const plain = knot([], 1); expect(knot(['naal16b'], 1) / plain, 'half as much for three seconds more').toBeGreaterThan(1.05); expect(knot(['naal16b'], 3.5)).toBeCloseTo(plain, 1);
  });
  it('Not Yet: once per island, and only if it is ready', () => {
    const r = rig('naal', { talents: ['naal20b'] }), w = r.sim.w, h = r.s.heroes[0]; h.rCharge = 0.5; r.s.lampHp = 0; expect(notYet(w)).toBe(false); h.rCharge = 1; expect(notYet(w)).toBe(true); expect(r.s.lampHp).toBeCloseTo(1 + 5); expect(r.s.lampShield).toBe(20); expect(h.rCharge).toBeLessThan(0.1); h.rCharge = 1; r.s.lampHp = 0; expect(notYet(w)).toBe(false); const plain = rig('naal'); plain.s.lampHp = 0; expect(notYet(plain.sim.w)).toBe(false);
  });
  it('Not Yet: once for all of her together, and a new host knows that it has been', () => {
    const r = rig('naal', { n: 4, talents: ['naal20b'] }), w = r.sim.w; let k = 0; for (let i = 0; i < 6; i++) { for (const h of r.s.heroes) h.rCharge = 1; r.s.lampHp = 0; if (notYet(w)) k++; } expect(k).toBe(1);
    const after = (happened: boolean): boolean => { const players = [player({ playerId: 'p0', hero: 'naal', talents: ['naal20b'] })], q = new Rig(flat(), { players }), h = q.s.heroes[0]; h.rR = 2; h.rCharge = 1; if (happened) { q.s.lampHp = 0; expect(notYet(q.sim.w)).toBe(true); } q.s.phase = 'build'; const c = readCheckpoint(JSON.parse(JSON.stringify(capture(q.sim, setup({ players }))))); expect(c).not.toBeNull(); const sim = revive(c!, flat()), x = sim.state.heroes[0]; expect(x.rR).toBe(2); x.rCharge = 1; sim.state.phase = 'wave'; sim.state.lampHp = 0; return notYet(sim.w); }; expect([after(false), after(true)]).toEqual([true, false]);
  });
  it('Light over the Land from two of her: the stronger counts, and the weaker goes on when it is over', () => {
    for (const weakLast of [true, false]) { const r = rig('naal', { n: 2, rank: 4 }), [a, b] = r.s.heroes, t = r.tower(1, 'watch'), x = r.sim.w.heroes[0], first = weakLast ? 0 : 1, now = (): number[] => [x.hasteT > r.sim.w.time ? x.haste : 0, t.hard && t.hard.t > r.sim.w.time ? t.hard.k : 0]; b.rR = 1; void a; r.cmd({ t: 'cast', slot: 'r' }, first); hush(r, 4); r.cmd({ t: 'cast', slot: 'r' }, 1 - first); hush(r, 0.2); expect(now()).toEqual([0.58, 0.58]); hush(r, 5); expect(now()).toEqual(weakLast ? [0.3, 0.3] : [0.58, 0.58]); hush(r, 4); expect(now()).toEqual([0, 0]); }
  });
  it.runIf(HEARS)('and the island is not lost', () => { const r = rig('naal', { talents: ['naal20b'] }); r.s.lampHp = 0; r.run(0.1); expect(r.s.phase).toBe('wave'); expect(r.s.lampHp).toBeGreaterThan(5); });
});

/** planted there, and everybody well again */
function planted(x: number, z: number, o: How = {}): Rig { const r = rig('tora', o); r.cast('a', x, z); hush(r, 0.5); return r; }
describe('Tora', () => {
  it('the hammer hits both ways, comes home to where she is, and nothing is thrown before she has it', () => {
    const r = rig('tora', { armed: true }), h = r.s.heroes[0], m = bare(r, 'beetle', 30); r.sim.w.heroes[0].m.crit = 0; let most = 0, hands = 0; const ev: SimEvent[] = []; for (let i = 0; i < 150; i++) { ev.push(...r.run(1 / 30)); const k = r.s.projectiles.length; most = Math.max(most, k); if (k > 0 && h.flags & HF.EMPTYHAND) hands++; } expect(most).toBe(1); expect(hands).toBeGreaterThan(40); const shots = events(ev, 'shot').length, hit = events(ev, 'hit').length; expect(hit).toBeGreaterThanOrEqual(shots * 2 - 2); expect(hit).toBeLessThanOrEqual(shots * 2); expect(5 / (shots - 1), 'and no faster than her arm').toBeGreaterThan(h.shotPeriod - 0.01); expect(5 / shots).toBeLessThan(1); expect(m.e.mark, 'storm').toBe(elCode('storm'));
  });
  it('goes as far as the hand says, and through those who stand on its way to her when she has moved', () => {
    const r = rig('tora', { armed: true, x: 0, z: 6 }), side = bare(r, 'beetle', 34), up = bare(r, 'moth', 30); r.sim.w.heroes[0].m.crit = 0; hand(r, 0, 0); r.run(0.1); r.input[0] = { ...r.input[0], atk: 1 }; r.run(0.1); put(r, 8, 0); expect(lost(side)).toBe(0); let far = 9; r.run(0.6, () => { for (const p of r.s.projectiles) far = Math.min(far, p.z); }); expect(far).toBeGreaterThan(-0.4); expect(far).toBeLessThan(0.5); expect(lost(side), 'on the way home').toBeGreaterThan(5); expect(lost(up), 'however high').toBeGreaterThan(5);
  });
  it('through five each way, each a little weaker', () => { const r = rig('tora', { armed: true, x: -5, z: 0 }), l = Array.from({ length: 7 }, (_, i) => bare(r, 'ant', 27 + i * 0.9)); r.sim.w.heroes[0].m.crit = 0; hand(r, 9, 0); r.run(0.2); r.input[0] = { ...r.input[0], atk: 1 }; r.run(0.22); const d = l.map((m) => lost(m) / B(r)); expect(d.filter((q) => q > 0).length).toBe(5); for (let i = 1; i < 5; i++) expect(d[i] / d[i - 1]).toBeCloseTo(0.88, 1); });
  it('a raised door sends it home; from behind it goes through', () => {
    const go = (x: number): number[] => { const r = rig('tora', { armed: true, x, z: 0 }), a = bare(r, 'knight', 30), b = bare(r, 'beetle', x > 0 ? 27.5 : 32.5); r.sim.w.heroes[0].m.crit = 0; hand(r, -x, 0); r.run(0.1); r.input[0] = { ...r.input[0], atk: 1 }; r.run(0.7); expect(r.s.projectiles.length, 'and she has it again').toBe(0); return [lost(a), lost(b)]; };
    const front = go(5), back = go(-5); expect(front[1]).toBe(0); expect(back[1]).toBeGreaterThan(B(rig('tora')) * 1.5); expect(back[0]).toBeGreaterThan(front[0]);
  });
  it('Called Home: lands, stays, comes when she calls, harder the further it has to go, and only then rests', () => {
    const go = (len: number): number => { const r = rig('tora', { z: 0, x: -len }), h = r.s.heroes[0], m = bare(r, 'beetle', 30); r.cast('a', 0, 0); hush(r, 0.5); expect(h.again).toBe(1); expect(h.flags & HF.EMPTYHAND).toBeTruthy(); expect(h.aCd).toBe(h.aCdMax); const d0 = lost(m); expect(d0 / B(r)).toBeCloseTo(n('calledhome', 'land'), 1); const cd = h.aCdMax; r.cast('a'); expect(h.again).toBe(0); hush(r, 0.5); expect(h.flags & HF.EMPTYHAND).toBeFalsy(); expect(h.aCd).toBeLessThan(cd); expect(h.aCd).toBeGreaterThan(cd - 0.6); return (lost(m) - d0) / B(r); }; expect(go(3)).toBeCloseTo(3 * 1.18, 1); expect(go(9)).toBeCloseTo(3 * 1.54, 1);
  });
  it('comes by itself when the time is out, and when the wave is', () => { const r = planted(0, 0), h = r.s.heroes[0], m = bare(r, 'beetle', 30); hush(r, 2.7); expect(h.again).toBe(1); expect(lost(m)).toBe(0); hush(r, 1.2); expect(lost(m)).toBeGreaterThan(20); expect(h.flags & HF.EMPTYHAND).toBeFalsy(); });
  it('walking through it picks it up, without hurting anybody', () => { const r = planted(0, 0), h = r.s.heroes[0], m = bare(r, 'moth', 30.5); put(r, 0.3, 0.3); hush(r, 0.1); expect(h.again).toBe(0); expect(h.flags & HF.EMPTYHAND).toBeFalsy(); expect(lost(m)).toBe(0); expect(h.aCd).toBeGreaterThan(7); const at = rig('tora', { z: 0.4 }); bare(at, 'beetle', 30); at.cast('a', 0, 0); hush(at, 1); expect(at.s.heroes[0].again, 'planted at her own feet it stays').toBe(1); });
  it('there is one hammer: while it stands there, sparks; and a throw that is under way turns into it', () => {
    const r = rig('tora', { armed: true }), m = bare(r, 'beetle', 30), h = r.s.heroes[0]; hand(r, 0, 0, 0); r.input[0] = { ...idle }; r.run(0.15); expect(r.s.projectiles.length).toBe(1); r.cast('a', 5, 0); const ev = r.run(2); expect(events(ev, 'shot').filter((q) => q.kind === 'hammer').length).toBe(0); const hit = events(ev, 'hit').filter((q) => q.id === m.e.id); expect(hit.length, 'every .45 s or a little faster').toBeGreaterThan(3); expect(hit.every((q) => q.src === 'spark')).toBe(true); expect(h.range).toBe(5); r.cast('a'); r.run(1); expect(h.range).toBe(9);
  });
  it('pressed in the air, pressed twice, with two in store: never two hammers, and no press counts as a throw', () => {
    const r = rig('tora'), h = r.s.heroes[0], x = r.sim.w.heroes[0], stands = (): number => r.s.zones.filter((z) => z.kind === 'hammer').length; x.m.charges = 1; h.aN = 2; h.rCharge = 0; const ev = [...r.cast('a', 0, 0)], t0 = r.sim.w.time; while (h.again !== 1) ev.push(...r.cast('a', 3, 0)); expect(stands()).toBe(1); ev.push(...r.cast('a')); while (!h.aN) ev.push(...r.cast('a', 3, 0));
    expect(events(ev, 'cast').map((e) => e.again)).toEqual([false, true]); expect(h.rCharge).toBeCloseTo(0.02 + (r.sim.w.time - t0) / 72, 2); expect(x.casts[0]).toBe(1); expect(h.aN, 'the other one is still there').toBe(1); r.cast('a', 2, 0); hush(r, 0.5); expect(stands()).toBe(1); expect(h.aN).toBe(0);
  });
  it('what fills up while the hammer is out is there when she has it again', () => {
    const go = (have: number, cd: number, sec: number): [number, boolean] => { const r = rig('tora', { talents: ['tora8a'] }), h = r.s.heroes[0], x = r.sim.w.heroes[0]; x.m.charges = 1; h.aN = have; r.cast('a', 0, 0); h.aCd = cd; hush(r, sec); expect(h.again).toBe(1); expect(h.aN).toBe(0); r.cast('a'); while (h.flags & HF.EMPTYHAND) hush(r, 1 / 30); return [h.aN, h.aCd > 0]; }; expect([go(2, 5, 2), go(1, 5, 2), go(2, 1, 2), go(1, 1, 2), go(1, 0.5, 9.8)]).toEqual([[1, true], [0, true], [2, false], [1, true], [2, false]]);
    const e = rig('tora'), h = e.s.heroes[0], x = e.sim.w.heroes[0]; Object.assign(x.m, { charges: 1, echo: 0.5, echoDelay: 0.6 }); h.aN = 2; e.cast('a', 0, 0); hush(e, 1); e.cast('a'); hush(e, 1); expect(h.aN, 'an echo has cost nothing and gives nothing back').toBe(1);
  });
  it('Calls on the Way: three who do not stand in it, at seven tenths; Live Wire: whoever crosses, as long as it is out', () => {
    const go = (f: Form | string): number[] => { const r = rig('tora', { form: f, x: -8, z: 0 }), l = [[26, 0], [28, 3], [27, 3], [29, -3], [25, 4], [26, 8]].map(([s, z]) => { const m = bare(r, 'ant', s); m.e.z = z; m.mode = 'return'; return m; }); const hold = (): void => l.forEach((m, i) => { m.e.z = [0, 3, 3, -3, 4, 8][i]; }); hush(r, 0.1, hold); r.cast('a', 1, 0); hush(r, 0.5, hold); for (const m of l) m.e.hp = m.e.maxHp; r.cast('a'); hush(r, 0.6, hold); return l.map((m) => Math.round(lost(m))); }; const a = go(0), b = go('thelongway'); expect(a.filter((q) => q > 0).length).toBe(1); expect(b.filter((q) => q > 0).length).toBe(4); expect(b[1] / b[0]).toBeCloseTo(0.7, 1); expect(b[5]).toBe(0);
    const r = planted(0, -4, { form: 'livewire', z: 5 }), m = r.dummy('beetle', 30), o = r.dummy('beetle', 33), ev = hush(r, 1.5); expect(events(ev, 'hit').filter((q) => q.id === m.e.id).length).toBeGreaterThanOrEqual(4); expect(m.slow).toBeCloseTo(0.7); expect(lost(o)).toBe(0);
  });
  it('Temper: twice as hard for so many blows, then as before; a new one starts over', () => {
    const r = rig('tora', { rank: 2 }), t = r.tower(1, 'watch'), m = bare(r, 'beetle', 30); jamTower(r.sim.w, t, 9, 'web'); r.cast('b', t.t.x, t.t.z); hush(r, 0.6); expect(t.t.jam).toBe(''); expect(t.temper!.n).toBe(8); const big = (): number => { const ev = hush(r, 1.2); return Math.max(0, ...events(ev, 'hit').filter((q) => q.id === m.e.id && q.src === 'arrow').map((q) => q.dmg)); }; const hard = big(); expect(t.temper!.n).toBeLessThan(8); hush(r, 6); const soft = big(); expect(hard / soft).toBeCloseTo(2, 0);
  });
  it.runIf(SWINGS)('a swing of a knight is a blow of his hall: tempered twice as hard, on a thread through any armour', () => {
    for (const [level, branch] of [[1, ''], [4, 'a']] as [number, Branch][]) {
      const go = (who: HeroId, on: boolean): [number, number] => { const r = rig(who, { rank: 4, z: -3 }), t = r.tower(1, 'toybox', level, branch), m = r.dummy('beetle', 30); m.armour = 80; hush(r, 4); if (on) r.cast(who === 'naal' ? 'c' : 'b', t.t.x, t.t.z); hush(r, 0.7); const ev = hush(r, 3); return [Math.max(...events(ev, 'hit').filter((q) => q.id === m.e.id && q.src === 'melee').map((q) => q.dmg)), t.temper?.n ?? -1]; };
      const a = go('tora', false), b = go('tora', true), c = go('naal', true); expect(b[0], `${level}`).toBeGreaterThan(a[0] * 1.9); expect(b[1]).toBeLessThan(n('temper', 'shots', 4) - 2); expect(c[0]).toBeGreaterThan(a[0] * 1.4);
    }
  });
  it('a bell never strikes: it only comes loose and stays so', () => { const r = rig('tora'), t = r.tower(1, 'musicbox'); jamTower(r.sim.w, t, 9, 'web'); r.cast('b', t.t.x, t.t.z); hush(r, 0.7); expect(t.temper).toBeNull(); jamTower(r.sim.w, t, 9, 'web'); expect(t.t.disabledT).toBe(0); hush(r, 6); jamTower(r.sim.w, t, 9, 'web'); expect(t.t.disabledT).toBeGreaterThan(0); });
  it('Overload lets go of five when the blows or the time are used up; Two on the Anvil takes the neighbour along', () => {
    for (const how of ['blows', 'time']) { const r = rig('tora', { form: 'overload' }), q = r.tower(5, 'watch'), l = Array.from({ length: 6 }, (_, i) => bare(r, 'ant', 29 + i * 0.5)); q.cd = 1e9; r.cast('b', q.t.x, q.t.z); hush(r, 0.6, () => { q.cd = 1e9; }); expect(q.temper).toBeTruthy(); const was = l.map(lost); if (how === 'blows') q.temper!.n = 0; const ev = hush(r, how === 'blows' ? 0.1 : 6, () => { q.cd = 1e9; }); expect(l.filter((m, i) => (lost(m) - was[i]) / B(r) > 2).length, how).toBe(5); expect(events(ev, 'burst').filter((e) => e.kind === 'overload').length).toBe(1); expect(q.temper).toBeNull(); }
    const r = rig('tora', { form: 'twoontheanvil' }), a = r.tower(1, 'watch'), b = r.tower(6, 'watch'), c = r.tower(2, 'watch'); r.cast('b', a.t.x, a.t.z); hush(r, 0.6); expect([!!a.temper, !!b.temper, !!c.temper]).toEqual([true, true, false]);
  });
  it('Good Steel: the lightning stays until the wave is over', () => { const r = rig('tora', { talents: ['tora16a'] }), t = r.tower(1, 'watch'), o = r.tower(5, 'watch'), w = r.sim.w; r.cast('b', t.t.x, t.t.z); hush(r, 9); expect(steel(w, t)).toBe(elCode('storm')); expect(steel(w, o)).toBe(0); r.s.wave++; expect(steel(w, t)).toBe(0); });
  it.runIf(STEELED)('and its blows mark, if it has no element of its own', () => { const r = rig('tora', { talents: ['tora16a'] }), t = r.tower(1, 'watch'), g = r.tower(5, 'globe'); r.cast('b', t.t.x, t.t.z); hush(r, 1); expect(t.el).toBe(elCode('storm')); expect(g.el).toBe(elCode('frost')); });
  it('Lightning Rod: one every .9 s, flyers first, and on to another if the first had a mark', () => {
    const r = rig('tora', { rank: 2 }), a = bare(r, 'moth', 31), b = bare(r, 'beetle', 31.5), far = bare(r, 'beetle', 37); r.cast('c', 0, 0); hush(r, 0.5); expect(lost(a) / B(r)).toBeCloseTo(1.3, 1); expect(lost(b)).toBe(0); hush(r, 1); expect(lost(b), 'the first wore lightning by now').toBeGreaterThan(5); hush(r, 7); expect(lost(far)).toBe(0); expect(r.s.zones.length).toBe(0);
  });
  it('whoever is on the way to a tower goes for the rod, stings it, and flies on', () => {
    const go = (on: boolean): [boolean, number, string] => { const r = rig('tora', { rank: 4, z: -4 }), t = r.tower(1, 'watch'), m = going(r, 'hornet', 23); let jam = false; if (on) r.cast('c', 0, -2); else r.run(1 / 30); hush(r, 0.4); const z = r.s.zones.find((q) => q.kind === 'rod'), dur = z?.dur ?? 0; hush(r, 5, () => { if (t.t.jam === 'sting') jam = true; }); return [jam, dur - (r.s.zones.find((q) => q.kind === 'rod')?.dur ?? dur), m.mode]; }; expect(go(false)[0]).toBe(true); const a = go(true); expect(a[0]).toBe(false); expect(a[1], 'the sting').toBeCloseTo(2, 5); expect(a[2], 'and on along the air').not.toBe('raid');
  });
  it('Draws It In: what is thrown at a tower nearby never arrives', () => { const go = (t: string[]): number => { const r = rig('tora', { talents: t, rank: 4, z: -4 }), q = r.tower(1, 'watch'), w = r.sim.w; r.cast('c', 0, 0); hush(r, 0.4); w.lob('spit', -1, 8, 1, 0, q.t.x, q.t.z, 0.8, 0, 0, 'smoke', { onLand: () => jamTower(w, q, 4, 'glue') }); hush(r, 1); return q.t.disabledT; }; expect(go([])).toBeGreaterThan(2); expect(go(['tora16b'])).toBe(0); });
  it('Weather Vane strikes when two elements meet; Between Two has two rods and lightning across the road', () => {
    const go = (f: Form | string): number => { const r = rig('tora', { form: f, rank: 1 }), w = r.sim.w, m = bare(r, 'mouse', 31); r.cast('c', 0, 0); hush(r, 0.5); let k = 0; for (let i = 0; i < 6; i++) { m.reactT = -1; m.e.mark = elCode('frost'); m.markT = 1e9; m.markBy = 101; w.with({ el: elCode('fire'), great: { left: 1 }, jump: null }, () => w.damage(m, 0.01, 'fire', 102)); k += events(hush(r, 0.5), 'chain').length; } return k; }; expect(go('weathervane')).toBeGreaterThanOrEqual(go(0) + 4);
    const r = rig('tora', { form: 'betweentwo', rank: 1 }), m = r.dummy('mouse', 30); r.cast('c', 0, 0); hush(r, 1); const z = r.s.zones.filter((q) => q.kind === 'rod'); expect(z.length).toBe(2); expect(Math.hypot(z[0].x - z[1].x, z[0].z - z[1].z)).toBeCloseTo(6, 1); expect(Math.abs(z[0].x - z[1].x), 'across it').toBeLessThan(0.5); expect(m.slow).toBeLessThan(0.8); expect(events(r.ev, 'hit').length).toBeGreaterThan(3);
  });
  it('The Great Hammer: a stunning blow in the middle, and everything that flies nearby walks', () => {
    const r = rig('tora', { rank: 2 }), a = bare(r, 'beetle', 30), b = bare(r, 'moth', 37), c = bare(r, 'beetle', 37), d = bare(r, 'moth', 45); r.cast('r', 0, 0); hush(r, 0.8); expect(lost(a) / B(r)).toBeCloseTo(9.5, 0); expect(a.stunT).toBeGreaterThan(r.sim.w.time + 0.5); expect(lost(b) / B(r)).toBeCloseTo(2.6, 0); expect(r.sim.w.isAir(b)).toBe(false); expect(lost(c)).toBe(0); expect(r.sim.w.isAir(d)).toBe(true); hush(r, 2.8); expect(r.sim.w.isAir(b)).toBe(false); hush(r, 2.5); expect(r.sim.w.isAir(b)).toBe(true);
  });
  it('Aftershocks jump three more times, on foot; Thunderhead strikes somebody else each time', () => {
    const r = rig('tora', { form: 'aftershocks' }), m = bare(r, 'beetle', 34.7), f = bare(r, 'moth', 34.7); r.cast('r', 0, 0); const ev = hush(r, 3.5); expect(events(ev, 'hit').filter((q) => q.id === m.e.id).length).toBe(3); expect(lost(m) / B(r)).toBeCloseTo(3 * 2.4, 0); expect(lost(f) / B(r), 'it walks by now, so they get it too').toBeCloseTo(2.6 + 3 * 2.4, 0);
    const t = rig('tora', { form: 'thunderhead' }), l = [26, 30, 34, 36].map((s) => bare(t, 'beetle', s)); t.cast('r', 0, 0); const hit = events(hush(t, 4), 'hit').filter((q) => q.src === 'spark'); const each = l.map((q) => hit.filter((e) => e.id === q.e.id).length); expect(Math.max(...each) - Math.min(...each)).toBeLessThanOrEqual(1); expect(each[0]).toBeGreaterThan(1);
  });
  it('talents', () => {
    const half = (t: string[], toward: number): number => { const r = rig('tora', { armed: true, talents: t, z: 4 }), m = bare(r, 'beetle', 30), x = r.sim.w.heroes[0]; x.m.crit = 0; r.run(5 / 30); r.input[0] = { ...idle, mz: toward }; for (let i = 0; i < 60 && r.s.projectiles.length; i++) r.run(1 / 30); r.input[0] = { ...idle }; const was = lost(m); for (let i = 0; i < 60 && lost(m) === was; i++) r.run(1 / 30); return (lost(m) - was) / B(r); }; expect(half([], -1)).toBeCloseTo(1, 1); expect(half(['tora4a'], -1)).toBeCloseTo(1.3, 1); expect(half(['tora4a'], 1), 'away from it').toBeCloseTo(1, 1);
    const long = rig('tora', { talents: ['tora4b'], armed: true }); long.run(0.1); expect(long.s.heroes[0].range).toBeCloseTo(11);
    const wait = (t: string[], sec: number): number => { const r = rig('tora', { z: 4, talents: t }), m = bare(r, 'beetle', 30), h = r.s.heroes[0]; r.cast('a', 0, 0); hush(r, 0.4); const was = lost(m); hush(r, sec); if (h.again) r.cast('a'); hush(r, 0.4); return (lost(m) - was) / B(r); }; expect(wait(['tora8a'], 2) / wait([], 2)).toBeCloseTo(1.06, 1); expect(wait(['tora8a'], 11) / wait([], 2)).toBeCloseTo(1.3, 1);
    const earth = (t: string[]): boolean => { const r = rig('tora', { z: 6, talents: t }), m = r.dummy('moth', 32); r.cast('a', 0, -3); hush(r, 0.5); r.cast('a'); hush(r, 0.4); return r.sim.w.isAir(m); }; expect([earth([]), earth(['tora8b'])]).toEqual([true, false]);
    const heard = (t: string[]): [boolean, number] => { const r = rig('tora', { talents: t }), m = r.dummy('moth', 15), q = r.dummy('moth', 30); r.cast('r', 2, 0); hush(r, 0.7); return [r.sim.w.isAir(m), q.downT - r.sim.w.time]; }; const h0 = heard([]), h1 = heard(['tora20a']); expect([h0[0], h1[0]]).toEqual([true, false]); expect(h1[1]).toBeLessThan(h0[1] * 0.65);
    const anvil = (t: string[]): number => { const r = rig('tora', { talents: t, rank: 4 }), q = r.tower(1, 'watch'); r.cast('r', 0, 3); hush(r, 0.7); return q.temper?.n ?? 0; }; expect([anvil([]), anvil(['tora20b'])]).toEqual([0, 8]);
  });
  it('cards: one more to the side, a fan, and harder on the way home', () => {
    const r = rig('tora', { armed: true }), x = r.sim.w.heroes[0]; r.dummy('beetle', 30); r.dummy('beetle', 34); Object.assign(x.m, { split: 1, splitMul: 0.5 }); r.run(0.1); expect(r.s.projectiles.length).toBe(2); const f = rig('tora', { armed: true }), y = f.sim.w.heroes[0]; f.dummy('beetle', 30); Object.assign(y.m, { volleyEvery: 1, volleyN: 3, volleyMul: 0.6 }); f.run(0.1); expect(f.s.projectiles.length).toBe(3); f.run(4); expect(f.s.projectiles.length).toBeLessThanOrEqual(3);
    const home = (k: number): number => { const q = rig('tora', { armed: true }), m = bare(q, 'beetle', 30), z = q.sim.w.heroes[0]; z.m.crit = 0; z.m.longway = k; q.run(0.1); q.input[0] = { ...idle, atk: 1, aim: Math.PI, dist: 5 }; q.run(1); return lost(m) / B(q); }; expect(home(0)).toBeCloseTo(2, 1); expect(home(0.25)).toBeCloseTo(2.25, 1);
  });
});

describe('bots', () => {
  const ask = (r: Rig, slot: AbilitySlot): boolean => { hush(r, 0.1); const h = r.s.heroes[0], at = autoAim(foesOf(r.s, r.sim.def, 0), towersOf(r.s), groundOf(r.sim.def, []), h, slot); return !!HERO_SIM[h.hero].bot?.[slot]?.(r.s, h, at, r.sim.def); };
  it('know when it is worth it', () => {
    const chain = (t: EnemyId, k: number): boolean => { const r = rig('tinn'); for (let i = 0; i < k; i++) r.dummy(t, 30 + i * 0.5); return ask(r, 'b'); }; expect([chain('moth', 1), chain('moth', 2), chain('wyvern', 1), chain('beetle', 5)]).toEqual([false, true, true, false]);
    const light = (k: number, t: number): boolean => { const r = rig('tinn'); for (const p of [1, 5, 6].slice(0, t)) r.tower(p, 'watch'); for (let i = 0; i < k; i++) r.dummy('beetle', 30 + i * 0.3); return ask(r, 'c'); }; expect([light(5, 3), light(2, 3), light(5, 2)]).toEqual([true, false, false]);
    const fire = (k: number): boolean => { const { r } = pyre(k); return ask(r, 'a'); }; expect([fire(1), fire(3)]).toEqual([false, true]); const light2 = (x: number, t: number): boolean => { const r = rig('flint', { x, z: 3 }); for (const p of [2, 5].slice(0, t)) r.tower(p, 'watch'); for (let i = 0; i < 5; i++) r.dummy('beetle', x + 30 + i * 0.3); return ask(r, 'c'); }; expect([light2(6, 2), light2(6, 0), light2(27, 2)]).toEqual([true, false, false]);
    const haul = (s: number): boolean => { const r = rig('naal', { z: 3 }); r.dummy('beetle', s); return ask(r, 'a'); }; expect([haul(36), haul(26)]).toEqual([true, false]); const line = (jam: boolean): boolean => { const r = rig('naal', { z: 0 }), t = r.tower(1, 'watch'); if (jam) jamTower(r.sim.w, t, 9, 'web'); return ask(r, 'c'); }; expect([line(true), line(false)]).toEqual([true, false]); const mend = (k: number): boolean => { const r = rig('naal'); r.s.lampHp = r.s.lampMaxHp * k; return ask(r, 'r'); }; expect([mend(1), mend(0.6)]).toEqual([false, true]);
    const smith = (foe: boolean): boolean => { const r = rig('tora'); r.tower(1, 'watch'); if (foe) r.dummy('beetle', 30); hush(r, 2); return ask(r, 'b'); }; expect([smith(true), smith(false)]).toEqual([true, false]); const great = (t: EnemyId, k: number): boolean => { const r = rig('tora'); for (let i = 0; i < k; i++) r.dummy(t, 29 + i * 0.2); return ask(r, 'r'); }; expect([great('mouse', 1), great('beetle', 3), great('ant', 9)]).toEqual([true, false, true]);
  });
});
