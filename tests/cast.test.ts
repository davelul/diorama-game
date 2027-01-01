import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ABILITIES, abilityOf, heroesBuilt, TALENTS } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import { castCommand, hurry, maxCharges, ready, refund, restOf, startCd, tickCasts, window, type Cast } from '@/sim/cast';
import { groundOf } from '@/sim/foes';
import { HERO_SIM } from '@/sim/heroes';
import { landing, middle } from '@/sim/landing';
import { EF, HERO_IDS, SLOTS, TICK, type AbilitySlot, type Form, type HeroId, type MoveInput, type SimEvent } from '@/sim/types';
import { flat, idle, Rig } from './sim-util';

/** `seen` keeps what every ability was told, whoever has written it. Those nobody has written the rules of yet still have a place, a rest and a gesture: here they do nothing else. */
const seen: Cast[] = []; let undo: (() => void)[] = [];
beforeAll(() => { for (const h of HERO_IDS) { const S = HERO_SIM[h]; for (const s of SLOTS) { const was = S.cast[s]; S.cast[s] = (w, x, c) => { seen.push(c); was?.(w, x, c); }; undo.push(() => { if (was) S.cast[s] = was; else delete S.cast[s]; }); } if (!S.again) { S.again = (_w, _x, c) => { seen.push(c); }; undo.push(() => { delete S.again; }); } } });
afterAll(() => { for (const f of undo) f(); undo = []; });
const HAND: MoveInput = { ...idle, atk: 1, aim: 0, dist: 6 };
const rig = (who: HeroId, x = 0, z = 6, form: Form = 0, rank = 2): Rig => { const R = new Rig(flat(), { hero: who }), h = R.s.heroes[0]; Object.assign(h, { x, z, px: x, pz: z, petX: x, petZ: z, rCharge: 1 }); for (const s of SLOTS) { h[`${s}R`] = rank; h[`${s}F`] = form; if (s !== 'r') { h[`${s}Cd`] = 0; h[`${s}N`] = maxCharges(R.sim.w.heroes[0], s) > 1 ? maxCharges(R.sim.w.heroes[0], s) : 0; } } R.input[0] = HAND; return R; };
const slotOf = (id: string): { who: HeroId; slot: AbilitySlot } => { for (const who of HERO_IDS) for (const slot of SLOTS) if (abilityOf(who, slot).id === id) return { who, slot }; throw new Error(id); };
const casts = (ev: SimEvent[]): (SimEvent & { e: 'cast' })[] => ev.filter((e): e is SimEvent & { e: 'cast' } => e.e === 'cast'), why = (ev: SimEvent[]): string => { const e = ev.find((q) => q.e === 'denied'); return e?.e === 'denied' ? e.why : ''; };

describe('the rest of an ability', () => {
  it('never goes under its floor, and nothing that lasts stands for more than three quarters of the time, whatever shortens it', () => {
    const LASTS = Object.values(ABILITIES).filter((a) => a.lasts); expect(LASTS.map((a) => a.id).sort()).toEqual(['blackout', 'huntmark', 'lifeline', 'onmymark', 'rod', 'swallow', 'temper']); let worst = 0;
    const bare = LASTS.filter((a) => !a.n[a.lasts!]); for (const a of bare) (a.n as Record<string, readonly number[]>)[a.lasts!] = a.cd.map((c) => c * 0.55);   // its numbers are not written down yet: long ones, then
    for (const ab of LASTS) for (const form of [0, 1, 2] as Form[]) for (const rank of [1, 4]) {
      const { who, slot } = slotOf(ab.id), R = rig(who, 0, 6, form, rank), w = R.sim.w, x = w.heroes[0], h = x.h; for (const t in TALENTS) if (t.startsWith(who)) (x.talents as Set<string>).add(t); Object.assign(x.m, { q: 0.3, a: 0.3 }); (w.mut as { cd: number }).cd = 0.4; const extra = form ? ab.forms[form - 1].v[ab.lasts!] ?? 0 : 0, dur = ab.n[ab.lasts!][rank - 1] * (1 + extra); let on = 0, left = 0, n = 0;
      for (let t = 0; t < 120; t += TICK) { if (ready(x, slot) && maxCharges(x, slot) === 1) { startCd(w, x, slot); left = dur; n++; } hurry(x, slot, 0.5); tickCasts(w, x); if (left > 0) { on += TICK; left -= TICK; } } if (maxCharges(x, slot) > 1) continue;
      expect(n).toBeGreaterThan(1); expect(h[`${slot as 'a'}CdMax`]).toBeGreaterThanOrEqual(0.6 * ab.cd[rank - 1] - 1e-9); worst = Math.max(worst, on / 120); expect(on / 120, `${ab.id} form ${form} rank ${rank}`).toBeLessThan(0.77);
    } for (const a of bare) delete (a.n as Record<string, unknown>)[a.lasts!]; expect(worst).toBeGreaterThan(0.5);
  });
  it('a form that changes the rest changes it, and what its own card gives back goes under the floor', () => {
    const R = rig('linnea', 0, 6, 0, 1), x = R.sim.w.heroes[0], r = restOf(R.sim.w, x, 'b'); expect(r.rest).toBeCloseTo(abilityOf('linnea', 'b').cd[0] * x.m.q); startCd(R.sim.w, x, 'b'); hurry(x, 'b', 99); expect(x.h.bCd).toBeCloseTo(r.least); refund(x, 'b', 3); expect(x.h.bCd).toBeCloseTo(r.least - 3); hurry(x, 'b', 99); expect(x.h.bCd).toBeCloseTo(r.least - 3);
    const two = rig('linnea'), y = two.sim.w.heroes[0]; expect(maxCharges(y, 'b')).toBe(1); (y.talents as Set<string>).add('linnea8a'); const z = { ...y, talents: new Set(['linnea8a']) }; if (TALENTS.linnea8a?.v.bN) { expect(maxCharges(z, 'b')).toBe(2); expect(restOf(two.sim.w, z, 'b').rest).toBeCloseTo((restOf(two.sim.w, y, 'b').rest * 4) / 3); }
  });
  it('pressed a breath too early it goes off all the same, and the next rest is so much longer', () => {
    const R = rig('linnea'), w = R.sim.w, x = w.heroes[0], h = x.h, go = (): SimEvent[] => { const n = w.ev.length; castCommand(w, x, { t: 'cast', slot: 'b', x: 2, z: 1 }); return w.ev.slice(n); }, full = restOf(w, x, 'b').rest; h.bCd = 0.2; expect(why(go())).toBe('cooldown'); expect(h.bCd).toBe(0.2);
    h.bCd = 0.08; expect(casts(go()).length).toBe(1); expect(h.bCd).toBeCloseTo(full + 0.08); h.bCd = 0; go(); expect(h.bCd).toBeCloseTo(full); h.rCharge = 0.5; expect(why((castCommand(w, x, { t: 'cast', slot: 'r' }), w.ev.slice(-1)))).toBe('cooldown'); h.rCharge = 1 - 0.05 / abilityOf('linnea', 'r').cd[1]; castCommand(w, x, { t: 'cast', slot: 'r', x: 0, z: 0 }); expect(casts(w.ev).pop()!.slot).toBe('r'); expect(h.rCharge).toBeLessThan(0.1);
  });
  it('those that come in numbers are counted down one by one', () => {
    const R = rig('linnea'), x = R.sim.w.heroes[0]; x.m.charges = 1; expect(maxCharges(x, 'a')).toBe(2); x.h.aN = 2; R.cast('a', 0, 0); expect([x.h.aN, x.h.aCd > 0]).toEqual([1, true]); R.cast('a', 0, 0); expect(x.h.aN).toBe(0); expect(why(R.cast('a', 0, 0))).toBe('cooldown'); R.run(x.h.aCd + 0.1); expect(x.h.aN).toBe(1); expect(x.h.aCd).toBeGreaterThan(0);
  });
});

describe('what was drawn is what happens', () => {
  it('every ability of every Warden goes off at the place the preview shows', () => {
    for (const who of HERO_IDS) for (const slot of SLOTS) for (const form of [0, 1, 2] as Form[]) for (const at of [{ x: 3, z: 1 }, { x: 14, z: 12 }, { x: 0.1, z: 6 }]) {
      const ab = abilityOf(who, slot), S = shapeOf(ab.id, form, 2), R = rig(who, 0, 6, form), h = R.s.heroes[0]; if (S.shape === 'unit' || S.shape === 'tower') continue; R.sim.step([HAND], []); h.aim = 0; const p = landing(groundOf(R.sim.def, []), h, slot, form, 2, at, null), send = S.shape === 'path' ? { x: p.x, z: p.z } : at, e = casts(R.cast(slot, send.x, send.z))[0], m = middle(p); expect(e, ab.id).toBeTruthy(); expect(Math.hypot(e.tx - m.x, e.tz - m.z), `${ab.id} form ${form}`).toBeLessThan(S.shape === 'path' ? 0.12 : 1e-9);
      if (S.shape === 'path' || S.moves) { R.run(0.6); expect(Math.hypot(h.x - e.tx, h.z - e.tz), ab.id).toBeLessThan(1e-3); /* to the nearest step of the wire's grid */ } else expect([h.x, h.z], `${ab.id} stays`).toEqual([0, 6]);
    }
  });
  it('takes the one that was named if it is about where it was seen, and somebody else if it is not', () => {
    const R = rig('linnea', 0, 8), a = R.dummy('beetle', 30), b = R.dummy('pillbug', 33), h = R.s.heroes[0]; R.sim.step([HAND], []); const mark = (x: number, z: number, id?: number): SimEvent & { e: 'cast' } => { h.cCd = 0; const e = casts(R.cmd({ t: 'cast', slot: 'c', x, z, ...(id ? { id } : {}) }))[0]; return e; };
    expect(mark(3, 0, a.e.id).tx).toBeCloseTo(a.e.x); expect(mark(3, 0, b.e.id).tx).toBeCloseTo(b.e.x); expect(mark(3, 0, 9999).tx).toBeCloseTo(b.e.x); expect(mark(5.5, 0, a.e.id).tx).toBeCloseTo(b.e.x);   // more than four steps from where it stands
    a.e.flags |= EF.HIDDEN; expect(mark(0, 0).tx).toBeCloseTo(b.e.x); const lone = rig('linnea', 0, 8); expect(why(lone.cast('c', 0, 0))).toBe('target'); expect(lone.s.heroes[0].cCd).toBe(0);
  });
  it('a leap ends where it was drawn, however far its prey has walked on, and the prey is known to it', () => {
    const R = rig('ylva', 0, 7), m = R.dummy('moth', 31); R.sim.step([HAND], []); seen.length = 0; const e = casts(R.cmd({ t: 'cast', slot: 'a', x: -1.5, z: 1.5, id: m.e.id }))[0], h = R.s.heroes[0]; expect(Math.hypot(e.tx + 1.5, e.tz - 1.5)).toBeLessThan(0.05); const c = seen.pop(); expect(c?.mark?.mob).toBe(m); R.run(0.5); expect(Math.hypot(h.x + 1.5, h.z - 1.5)).toBeLessThan(0.05);
  });
  it('a second press takes no rest, asks for no target and leads back', () => {
    const R = rig('ravn', 0, 6), x = R.sim.w.heroes[0], h = x.h; window(x, 'a', 3, -8, 9); h.aCd = 5; const e = casts(R.cast('a', 20, 20))[0]; expect(e.again).toBe(true); expect([e.tx, e.tz]).toEqual([-8, 9]); R.run(0.1); expect(Math.hypot(h.x + 8, h.z - 9)).toBeLessThan(1e-6); expect(h.again).toBe(0); expect(h.aCd).toBeGreaterThan(4); expect(why(R.cast('a', 0, 0))).toBe('cooldown');
    window(x, 'a', 0.1, 0, 0); R.run(0.2); expect(h.again).toBe(0);
  });
  it('an echo comes in the same place and carries nobody', () => {
    const R = rig('saga', -6, 4), x = R.sim.w.heroes[0], h = x.h; x.m.echo = 0.7; x.m.echoDelay = 0.9; const e = casts(R.cast('a', -1, 4))[0]; R.run(0.5); const at = [h.x, h.z]; h.x -= 3; const ev = R.run(0.7), two = casts(ev); expect(two.length).toBe(1); expect([two[0].tx, two[0].tz]).toEqual([e.tx, e.tz]); expect(h.x).toBeCloseTo(at[0] - 3); expect(h.aCd).toBeGreaterThan(0);
  });
  it('without a point it goes where it is worth most; who never had a hand keeps the old way', () => {
    const at = (i: MoveInput): number => { const R = rig('linnea', 0, 8); for (const s of [22, 23, 24, 37]) R.dummy('beetle', s); R.input[0] = i; R.sim.step([i], []); return casts(R.cast('b'))[0].tx; }; expect(Math.abs(at(HAND) + 7)).toBeLessThan(1.6); expect(Math.abs(at(idle) + 7)).toBeLessThan(2);
  });
  it('what makes no sense is refused and costs nothing', () => {
    const R = rig(heroesBuilt()[0]), h = R.s.heroes[0]; h.bR = 0; expect(why(R.cast('b', 0, 0))).toBe('locked'); expect(casts(R.cast('a', NaN, 3)).length).toBe(1); expect(Number.isFinite(h.x + h.z)).toBe(true); h.state = 'gone'; expect(R.cast('r', 0, 0).some((e) => e.e === 'cast')).toBe(false);
  });
});
