/** Marks and the six reactions (towers.md 1, 10.2). What a reaction is worth is in the table of sim/elements.ts; here is who may set one off, when, and what it must never do. */
import { describe, expect, it } from 'vitest';
import { elementMul, mark, MARK, order, REACT, REACTIONS, renew, spend, touch } from '@/sim/elements';
import { EF, ELEMENTS, type EnemyId, type SimEvent } from '@/sim/types';
import type { Mob, World } from '@/sim/world';
import { removeTower } from '@/sim/towers';
import { Rig } from './sim-util';

const code = (e: string): number => (ELEMENTS as readonly string[]).indexOf(e), [FIRE, FROST, STORM, WILD] = ['fire', 'frost', 'storm', 'wild'].map(code);
const rig = (): Rig => new Rig().noHero(), lost = (m: Mob): number => m.e.maxHp - m.e.hp;
/** A blow so small that it only leaves its mark. by -1: nobody's, and so no clock of its own. Whoever has just been put there is found by others from now on. */
const hit = (r: Rig, m: Mob, el: number, by = -1): void => { r.sim.w.rebuild(); r.sim.w.with({ el, great: null, jump: null }, () => r.sim.w.damage(m, 1e-4, 'arrow', by)); };
const reacts = (ev: SimEvent[]): (SimEvent & { e: 'react' })[] => ev.filter((e): e is SimEvent & { e: 'react' } => e.e === 'react');
const made = (r: Rig): number => r.s.stats.reactions;
/** somebody no element of these two means anything to */
const plain = (a: number, b: number): EnemyId => (a === FIRE || b === FIRE ? (a === STORM || b === STORM ? 'hawkmoth' : 'pillbug') : 'beetle');
/** a monster that stands in the middle of the road with a mark on it */
const marked = (r: Rig, el: number, s = 30, type: EnemyId = 'beetle'): Mob => { const m = r.dummy(type, s); hit(r, m, el); expect(m.e.mark).toBe(el); return m; };

describe('marks', () => {
  it('a hit with an element leaves one, a hit without leaves none, and nothing that only gnaws does', () => {
    const r = rig(), m = r.dummy('ant', 30), w = r.sim.w; w.damage(m, 5, 'arrow', -1); expect(m.e.mark).toBe(0); w.with({ el: FIRE, great: null, jump: null }, () => { w.burn(m, 5, 2, -1); w.damage(m, 5, 'fire', -1, 0, false, true); }); r.run(1); expect(lost(m)).toBeGreaterThan(5); expect(m.e.mark).toBe(0);
    w.with({ el: FIRE, great: null, jump: null }, () => touch(w, m, -1)); expect(m.e.mark).toBe(FIRE);   // and says so itself when it should
  });
  it('lasts four seconds, longer on the weak and shorter on the tough, and every further hit begins it anew', () => {
    const life = (type: EnemyId, el: number): number => { const r = rig(), m = marked(r, el, 30, type); let n = 0; while (m.e.mark && n < 300) { r.run(1 / 30); n++; } return n / 30; };
    expect(life('beetle', STORM)).toBeCloseTo(MARK.dur, 0.9); expect(life('beetle', FIRE)).toBeCloseTo(MARK.dur * MARK.weak, 0.9); expect(life('beetle', FROST)).toBeCloseTo(MARK.dur * MARK.tough, 0.9);
    const r = rig(), m = marked(r, STORM); for (let i = 0; i < 3; i++) { r.run(3); hit(r, m, STORM); } expect(m.e.mark).toBe(STORM); expect(made(r)).toBe(0);
  });
  it('once it has run out, another element starts from the beginning', () => { const r = rig(), m = marked(r, STORM); r.run(MARK.dur + 0.1); hit(r, m, WILD); r.run(0.2); expect(made(r)).toBe(0); expect(m.e.mark).toBe(WILD); });
  it('can be taken away without anything happening, and without the pause', () => { const r = rig(), m = marked(r, STORM); expect(spend(m)).toBe(true); expect(spend(m)).toBe(false); hit(r, m, WILD); expect(m.e.mark).toBe(WILD); hit(r, m, FROST); r.run(0.1); expect(made(r)).toBe(1); });
  it('weak and tough count for bosses too, only less', () => { const r = rig(), b = r.dummy('beetle', 30), t = r.dummy('mouse', 20), w = r.sim.w, k = (m: Mob, el: number): number => elementMul(w, m, el); expect(k(b, 0)).toBe(1); expect(k(b, STORM)).toBe(1); expect(k(b, FIRE)).toBeGreaterThan(k(t, FIRE)); expect(k(t, FIRE)).toBeGreaterThan(1); expect(k(b, FROST)).toBeLessThan(k(t, WILD)); expect(k(t, WILD)).toBeLessThan(1); w.team.weak = 0.2; expect(k(b, FIRE) + k(t, FIRE)).toBeCloseTo(1.3 + 1.2 + 0.4, 5); expect(k(b, FROST)).toBe(0.7); });
});

describe('the six', () => {
  it('each pair makes its own, and does the same whichever came first', () => {
    const one = (a: number, b: number): { k: number; all: number[]; n: number; to: number[] } => { const r = rig(), type = plain(a, b), m = marked(r, a, 30, type), by = [31.2, 32, 33, 35.5].map((s) => r.dummy('ant', s)); hit(r, m, b); r.run(5); const k = r.s.stats.react.findIndex((n) => n > 0); return { k, all: [...r.s.stats.react], n: made(r), to: [m, ...by].map((q) => Math.round(lost(q) * 10) / 10) }; };
    REACTIONS.forEach((R, k) => { const x = one(code(R.a), code(R.b)), y = one(code(R.b), code(R.a)); expect(x.k, R.id).toBe(k); expect(x.n).toBe(1); expect(y, R.id).toEqual(x); expect(x.to.reduce((a, q) => a + q, 0), R.id).toBeGreaterThan(4); });
  });
  it('comes a tick after the hit that made it, and takes the mark with it', () => { const r = rig(), m = marked(r, FIRE, 30, 'pillbug'); hit(r, m, FROST); expect(m.e.mark).toBe(0); expect(lost(m)).toBeLessThan(0.01); const ev = r.run(1 / 30); expect(reacts(ev)).toHaveLength(1); expect(reacts(ev)[0]).toMatchObject({ k: 0, id: m.e.id, n: 0 }); expect(lost(m)).toBeGreaterThan(10); expect(r.s.stats.reactKinds).toBe(1); expect(r.s.stats.reactDmg).toBeCloseTo(lost(m), 1); });
  it('whoever has just reacted takes no mark for six seconds, a boss for four', () => { for (const [type, lock] of [['ant', REACT.lock], ['hawkmoth', REACT.bossLock]] as const) { const r = rig(), m = marked(r, FIRE, 30, type); hit(r, m, WILD); r.run(lock - 0.1); hit(r, m, STORM); expect(m.e.mark, type).toBe(0); r.run(0.2); hit(r, m, STORM); expect(m.e.mark, type).toBe(STORM); } });
  it('grows with the health of the wave, and hits what is large harder, a boss only itself', () => {
    const of = (type: EnemyId, hp = 1): [number, number] => { const r = rig(); r.sim.w.hpMul = hp; const m = marked(r, FIRE, 30, type), o = r.dummy('ant', 31); m.armour = o.armour = 0; hit(r, m, STORM); r.run(0.1); return [lost(m), lost(o)]; };
    const a = of('ant'), b = of('stag'), c = of('mouse'), d = of('ant', 10); expect(b[0] / a[0]).toBeCloseTo(2, 1); expect(c[0] / a[0]).toBeCloseTo(3, 1); expect(b[1]).toBeCloseTo(a[1], 3); expect(c[1]).toBeCloseTo(a[1], 3); expect(d[1] / a[1]).toBeCloseTo(10 ** REACT.pow, 1);
  });
  it('leaves no marks behind, except for wildfire, and that only on those who wear none', () => {
    for (const R of REACTIONS) { const r = rig(), m = marked(r, code(R.a), 30, 'pillbug'), o = r.dummy('pillbug', 31), p = marked(r, STORM, 29, 'ant'); hit(r, m, code(R.b)); r.run(0.6); expect(o.e.mark, R.id).toBe(R.id === 'wildfire' ? FIRE : 0); expect(p.e.mark, R.id).toBe(STORM); expect(m.e.mark, R.id).toBe(0); expect(made(r), R.id).toBe(1); }
  });
  it('wildfire burns for as long as it says and no longer, also where two fires meet', () => {
    const r = rig(), m = marked(r, FIRE, 30, 'ant'), o = r.dummy('ant', 31), far = r.dummy('ant', 36); hit(r, m, WILD); r.run(0.5); expect(m.e.flags & EF.BURNING).toBeTruthy(); const early = lost(o); r.run(4); const one = lost(o); expect(one).toBeGreaterThan(early * 3); expect(one).toBeCloseTo(6, 0); expect(m.e.flags & EF.BURNING).toBe(0); r.run(2); expect(lost(o)).toBe(one); expect(lost(far)).toBe(0); expect(r.s.stats.reactDmg).toBeCloseTo(lost(m) + lost(o), 1);
    const q = rig(), a = marked(q, FIRE, 30, 'ant'), b = marked(q, FIRE, 31, 'ant'), c = q.dummy('ant', 30.5); hit(q, a, WILD); q.run(1); hit(q, b, WILD); q.run(6); expect(lost(c)).toBeCloseTo(12, 0);
  });
  it('a real fire on the same one goes on as if nothing had happened', () => { const burn = (wild: boolean): number => { const r = rig(), m = r.dummy('ant', 30); if (wild) { hit(r, m, FIRE); hit(r, m, WILD); } r.sim.w.burn(m, 20, 5, -1); r.run(7); return lost(m); }; expect(burn(true) - burn(false)).toBeCloseTo(6, 0); });
  it('shattered armour stays cracked for a while', () => { const r = rig(), w = r.sim.w, m = r.dummy('pillbug', 30), blow = (): number => { const h = m.e.hp; w.damage(m, 20, 'arrow', -1); return h - m.e.hp; }; const a = blow(); hit(r, m, FROST); hit(r, m, STORM); r.run(0.1); expect(blow()).toBeGreaterThan(a * 1.15); r.run(5.1); expect(blow()).toBeCloseTo(a, 1); });
  it('roots hold, but not the same one again at once', () => {
    const r = rig(), m = r.spawn('ant', 20, { hp: 1e5 }); m.base = 2; m.cc = 1; hit(r, m, FROST); hit(r, m, WILD); r.run(0.1); const a = m.e.s; r.run(1); expect(m.e.s - a).toBeLessThan(0.1); r.run(5.2); hit(r, m, FROST); hit(r, m, WILD); r.run(0.1); expect(made(r)).toBe(2); const b = m.e.s; r.run(1); expect(m.e.s - b).toBeGreaterThan(1);
  });
  it('seeds find whom they were sent to, however fast they run, and no more than one comes back to the first', () => {
    const r = rig(), m = marked(r, STORM, 30, 'ant'), fast = r.spawn('beetle', 27, { hp: 1e5 }); fast.base = 9; fast.e.maxHp = fast.e.hp; hit(r, m, WILD); r.run(1); expect(lost(fast)).toBeCloseTo(7, 0); expect(lost(m)).toBeCloseTo(7, 0); const q = rig(), x = marked(q, STORM, 30, 'ant'), l = [27, 28, 29, 31, 32].map((s) => q.dummy('ant', s)); hit(q, x, WILD); q.run(1); expect(l.filter((o) => lost(o) > 0)).toHaveLength(3); expect(lost(x)).toBeLessThan(0.1);
  });
  it('a blast throws nobody who is a boss, and reaches what flies', () => { const r = rig(), m = marked(r, FIRE, 30, 'ant'), b = r.dummy('mouse', 31), f = r.dummy('bats', 30); hit(r, m, STORM); const at = b.e.s; r.run(1); expect(b.e.s).toBeCloseTo(at, 5); expect(lost(f)).toBeGreaterThan(0); });
  it('nobody trips over somebody who dies of it', () => { for (const R of REACTIONS) { const r = rig(), l = [29, 30, 31, 32].map((s) => r.spawn('ant', s, { hp: 1 })); for (const m of l) { m.e.hp = m.e.maxHp = 2; hit(r, m, code(R.a)); } for (const m of l) hit(r, m, code(R.b)); r.run(4); expect(r.s.stats.reactions).toBe(4); expect(l.some((m) => m.dead), R.id).toBe(true); } });
});

describe('whose turn it is', () => {
  /** a tower that does nothing by itself, and its name */
  const owner = (r: Rig): number => { const x = r.tower(1, 'musicbox'); return 100 + x.t.id; };
  it('one tower sets off one in two and a half seconds; until then the old mark stays where it is', () => {
    const r = rig(), by = owner(r), l = Array.from({ length: 40 }, (_, i) => r.dummy('ant', 2 + i * 1.4)); let n = 0; const when: number[] = []; r.run(10, () => { for (const m of l) if (!m.e.mark && m.reactT < r.sim.w.time) hit(r, m, FIRE); const b = made(r); hit(r, l[n++ % 40], WILD, by); if (made(r) > b) when.push(r.s.time); });
    expect(when.length).toBeGreaterThanOrEqual(4); for (let i = 1; i < when.length; i++) expect(when[i] - when[i - 1]).toBeGreaterThanOrEqual(REACT.own - 0.04); const m = marked(r, FIRE, 58.5); hit(r, r.dummy('ant', 59), WILD, by); r.sim.w.towerOf(by)!.reactT = r.sim.w.time + 1; hit(r, m, WILD, by); expect(m.e.mark).toBe(FIRE); r.sim.w.towerOf(by)!.reactT = -1; hit(r, m, WILD, by); expect(m.e.mark).toBe(0);
  });
  it('a pylon beside it shortens that', () => { const r = rig(), by = owner(r), x = r.sim.w.towerOf(by)!; x.quick = 0.6; hit(r, marked(r, FIRE), WILD, by); expect(x.reactT - r.sim.w.time).toBeCloseTo(1, 5); });
  it('one great thing sets off twelve, however many stand there and however late it comes', () => {
    const r = rig(), w = r.sim.w, l = Array.from({ length: 30 }, (_, i) => marked(r, FROST, 5 + i * 1.5, 'ant')), by = owner(r), purse = { left: REACT.great }; w.with({ el: FIRE, great: purse, jump: null }, () => { for (const m of l.slice(0, 8)) w.damage(m, 1, 'bolt', by); w.after(0.5, () => { for (const m of l.slice(8)) w.damage(m, 1, 'bolt', by); }); }); r.run(1); expect(made(r)).toBe(REACT.great); expect(l.filter((m) => m.e.mark === FROST)).toHaveLength(30 - REACT.great); expect(w.towerOf(by)!.reactT).toBeLessThan(w.time);   // and its own clock has not been touched
  });
  it('what a tower that is gone has in the air still hits, but sets nothing off', () => { const r = rig(), by = owner(r), m = marked(r, FIRE); removeTower(r.sim.w, r.sim.w.towerOf(by)!); hit(r, m, WILD, by); expect(m.e.mark).toBe(FIRE); expect(made(r)).toBe(0); });
  it('an area hit spends it on the one with most health', () => {
    const r = rig(), by = owner(r), w = r.sim.w, a = marked(r, FROST, 29), b = r.dummy('beetle', 30), c = marked(r, FROST, 31), d = marked(r, FIRE, 32); a.e.hp = 50; c.e.hp = 900; const ids = (el: number): number[] => order(w, [a, b, c, d], el, by).map((m) => m.e.id), as = [a, b, c, d].map((m) => m.e.id); expect(ids(FIRE)).toEqual([c, a, b, d].map((m) => m.e.id)); expect(ids(0)).toEqual(as); expect(ids(-1)).toEqual(as); w.with({ great: { left: 3 } }, () => expect(ids(FIRE)).toEqual(as)); w.towerOf(by)!.reactT = w.time + 1; expect(ids(FIRE)).toEqual(as);
  });
  it('whoever is under the ground, or still in the dark of the gate, takes no mark', () => { const r = rig(), m = r.dummy('woodworm', 30); m.burrow = 1; mark(r.sim.w, m, FIRE, -1, null); expect(m.e.mark).toBe(0); const q = r.sim.w.spawn('beetle', 0, 0, { hp: 1, lane: 0 }); mark(r.sim.w, q, FIRE, -1, null); expect(q.e.mark).toBe(0); });
});

describe('what cards and stars make of them', () => {
  const C = (r: Rig): World['team']['react'] => r.sim.w.team.react;
  it('steam spreads to others and leaves their marks alone', () => { const r = rig(); C(r).steamR = 2.5; C(r).steamMul = 0.5; const m = marked(r, FIRE, 30, 'pillbug'), o = marked(r, WILD, 31.5, 'ant'), far = r.dummy('ant', 34); hit(r, m, FROST); r.run(0.1); expect(lost(o)).toBeCloseTo(10, 0); expect(o.e.mark).toBe(WILD); expect(lost(far)).toBe(0); });
  it('a chain goes on three times at the most, a moment later each time, and outside everybody’s clock', () => {
    const r = rig(); C(r).chain = 3; const l = Array.from({ length: 12 }, (_, i) => marked(r, FROST, 20 + i * 1.2, 'ant')), ev: SimEvent[] = []; hit(r, l[0], FIRE); for (let i = 0; i < 60; i++) ev.push(...r.sim.step(r.input, [])); const t = reacts(ev); expect(t.length).toBe(4); expect(made(r)).toBe(4);
    const q = rig(); C(q).chain = 3; const a = marked(q, FROST, 30, 'ant'), b = q.dummy('ant', 31); hit(q, a, FIRE); q.run(1); expect(made(q)).toBe(1); expect(b.e.mark).toBe(FIRE);   // nothing there to react with: it is only handed on
  });
  it('alchemy pays fourteen in a wave and not one more', () => { const r = rig(); C(r).coins = 3; r.sim.w.extraLeft = 25; let v = 0; for (let i = 0; i < 12; i++) { const m = marked(r, FIRE, 4 + i * 4, 'pillbug'); hit(r, m, FROST); r.run(1 / 30); } expect(made(r)).toBe(12); for (const p of r.s.pickups) v += p.value; expect(v).toBe(14); });
  it('perfume marks with wild, but seeds never come from seeds', () => { const r = rig(); C(r).seedMark = true as never; C(r).seedN = 2; const m = marked(r, STORM, 30, 'ant'), l = [28, 29, 31].map((s) => r.dummy('ant', s)), o = marked(r, STORM, 32, 'ant'); hit(r, m, WILD); r.run(1); expect(l.every((q) => q.e.mark === WILD)).toBe(true); expect(o.e.mark).toBe(STORM); expect(made(r)).toBe(1); });
  it('deeper roots hold the next one as well', () => { const r = rig(); C(r).holdNext = 2.5; const m = marked(r, FROST, 20, 'ant'), o = r.spawn('ant', 21, { hp: 1e5 }); o.base = 2; hit(r, m, WILD); r.run(0.1); const s = o.e.s; r.run(0.5); expect(o.e.s - s).toBeLessThan(0.1); r.run(1.5); expect(o.e.s - s).toBeGreaterThan(0.5); });
  it('a mark begun anew lasts its whole time again, and what it sets off is harder, once', () => { const r = rig(), m = marked(r, FIRE, 30, 'pillbug'); m.armour = 0; r.run(3.5); renew(m); r.run(3); expect(m.e.mark).toBe(FIRE); hit(r, m, FROST); r.run(0.1); const a = lost(m); r.run(6.2); hit(r, m, FIRE); hit(r, m, FROST); r.run(0.1); expect(a / (lost(m) - a)).toBeCloseTo(1.25, 2); renew(r.dummy('ant', 5)); });
});
