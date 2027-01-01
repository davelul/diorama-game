/** Weight in the heavy hits, and the lean of the eye toward the hand: what they do and, above all, what they never do (docs/round4/controls.md, 13.1 and 14). */
import { beforeEach, describe, expect, it } from 'vitest';
import { Weight } from '@/game/weight';
import { EF, type GameState, type Hero, type SimEvent } from '@/sim/types';
import { pauseUi } from '@/view/boards';
import { leanBy, type LeanBy } from '@/view/camera';

const hero = (o: Partial<Hero> = {}): Hero => ({ id: 0, hero: 'saga', x: 0, z: 0, damage: 0, rCharge: 0.2, range: 3.3, shotT: -9, ...o }) as Hero;
const state = (h: Hero, enemies: { id: number; maxHp: number; flags?: number }[], time = 10): GameState => ({ time, heroes: [h], enemies: enemies.map((e) => ({ flags: 0, ...e })) }) as unknown as GameState;
const hit = (id: number, dmg: number, src = 'blade', x = 1, z = 1): SimEvent => ({ e: 'hit', id, x, y: 1, z, dmg, crit: false, src }) as SimEvent;
const die = (id: number, by: number, type = 'beetle'): SimEvent => ({ e: 'die', id, type, x: 1, y: 0, z: 1, dir: 0, scale: 1, by }) as SimEvent;
const cast = (slot: 'a' | 'r', t = 'goldseam'): SimEvent => ({ e: 'cast', by: 0, hero: 'saga', slot, rank: 2, form: 0, x: 0, z: 0, tx: 1, tz: 1, dir: 0, again: false, t }) as unknown as SimEvent;

describe('weight', () => {
  let now = 100, on = true; const kicks: number[] = [], knocks: number[] = []; let W: Weight;
  beforeEach(() => { now = 100; on = true; kicks.length = knocks.length = 0; W = new Weight({ now: () => now, on: () => on, kick: (k) => kicks.push(k), rumble: (k) => knocks.push(k) }); W.clear(); });
  const long = (): number => Math.round((pauseUi.until - now) * 1000);
  it('an ordinary stroke weighs nothing, the third one does', () => {
    const h = hero(), s = state(h, [{ id: 7, maxHp: 40 }]); W.day([], s, 0); W.day([hit(7, 9)], s, 0); expect(pauseUi.until).toBe(0);
    W.day([{ e: 'swing', by: 0, step: 3, x: 0, z: 0, dir: 0, reach: 3, arc: 1, dur: 0.4, up: false }, hit(7, 20)], s, 0); expect(long()).toBe(45); expect([...pauseUi.ids]).toEqual([7]); expect(pauseUi.hero).toBe(true); expect(kicks).toEqual([0.35]);
    now += 0.05; W.rest(); expect(pauseUi.until).toBe(0); expect(pauseUi.ids.size).toBe(0);
  });
  it("somebody else's stroke, or a tower that fells an elite, is none of ours", () => {
    const s = state(hero(), [{ id: 7, maxHp: 400, flags: EF.ELITE }]); W.day([], s, 0); W.day([{ e: 'swing', by: 1, step: 3, x: 0, z: 0, dir: 0, reach: 3, arc: 1, dur: 0.4, up: false }, hit(7, 20), die(7, 104)], s, 0); expect(pauseUi.until).toBe(0);
  });
  it('a crowned one by the own hand, and a boss by anybody', () => {
    const s = state(hero(), [{ id: 7, maxHp: 400, flags: EF.ELITE }]); W.day([], s, 0); W.day([die(7, 0)], state(hero(), []), 0); expect(long()).toBe(70);
    now += 1; W.day([die(9, 104, 'spider')], s, 0); expect(long()).toBe(110); expect(kicks).toEqual([0.5, 1]);
  });
  it('the great one counts once, the first time it bites, and only if the own hand has done damage', () => {
    const h = hero(), s = state(h, [{ id: 7, maxHp: 400 }]); W.day([cast('r')], s, 0); W.day([hit(7, 20, 'arrow')], s, 0); expect(pauseUi.until).toBe(0);
    h.damage = 30; W.day([hit(7, 20, 'blast')], s, 0); expect(long()).toBe(80); now += 1; h.damage = 60; W.day([hit(7, 20, 'blast')], s, 0); expect(pauseUi.until).toBeLessThan(now);
  });
  it('one per quarter of a second, the heavier wins, and never more than .3 s in two', () => {
    const E = [{ id: 7, maxHp: 400, flags: EF.ELITE }], s = state(hero(), E); let sum = 0; W.day([], s, 0);
    for (let i = 0; i < 12; i++) { W.day([], s, 0); W.day([die(7, 0)], s, 0); const d = pauseUi.until - now; if (d > 0) sum += d; now += 0.15; W.rest(); } expect(sum).toBeLessThanOrEqual(0.3 + 1e-9);
    now += 5; W.day([], s, 0); W.day([die(7, 0)], s, 0); expect(long()).toBe(70); now += 0.02; W.day([die(8, 104, 'spider')], s, 0); expect(long()).toBe(110);
  });
  it('switched off nothing stands still, and the pad still knocks', () => { on = false; W.day([die(8, 104, 'spider')], state(hero(), []), 0); expect(pauseUi.until).toBe(0); expect(kicks).toEqual([]); expect(knocks).toEqual([1]); });
  it('a charged great one knocks once', () => { const h = hero({ rCharge: 0.98 }), s = state(h, []); W.day([], s, 0); h.rCharge = 1; W.day([], s, 0); W.day([], s, 0); expect(knocks).toEqual([0.25]); expect(pauseUi.until).toBe(0); });
});

describe('the eye leans toward the hand', () => {
  const L = (o: Partial<LeanBy>): { x: number; z: number } => { const r = leanBy({ device: 'kbm', sx: 0, sy: 0, aim: 0, pushed: false, reach: 0, yaw: 0, k: 1, ...o }); return { x: +r.x.toFixed(3) + 0, z: +r.z.toFixed(3) + 0 }; };
  it('not at all near the middle, and all the way at the edge', () => { expect(L({ sx: 0.14, sy: -0.1 })).toEqual({ x: 0, z: 0 }); expect(L({ sx: 1 })).toEqual({ x: 2.2, z: 0 }); expect(L({ sy: -1 })).toEqual({ x: 0, z: -1.6 }); });
  it('turns with the camera', () => { const a = L({ sx: 1, yaw: 90 }); expect(a.x).toBeCloseTo(0, 3); expect(a.z).toBeCloseTo(-2.2, 3); });
  it('a far ability takes it further, between the waves half, never on glass or with a page up', () => { expect(L({ sx: 1, reach: 12 }).x).toBeCloseTo(2.97, 2); expect(L({ sx: 1, k: 0.5 }).x).toBeCloseTo(1.1, 3); expect(L({ sx: 1, k: 0 })).toEqual({ x: 0, z: 0 }); expect(L({ sx: 1, device: 'touch' })).toEqual({ x: 0, z: 0 }); });
  it('a pad: along the aim while the stick is pushed', () => { expect(L({ device: 'pad', aim: Math.PI / 2 })).toEqual({ x: 0, z: 0 }); expect(L({ device: 'pad', aim: Math.PI / 2, pushed: true })).toEqual({ x: 1.8, z: 0 }); });
});
