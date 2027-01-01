import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ABILITIES, abilityOf } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import { def as cove } from '@/levels/cove/def';
import { def as forge } from '@/levels/forge/def';
import { def as raincity } from '@/levels/raincity/def';
import { LEVEL_ORDER, loadDef } from '@/levels';
import type { LevelDef } from '@/levels/types';
import { foesOf, groundOf, within } from '@/sim/foes';
import { again, chosen, copyAt, hits, landing, landing2, middle, type Landing } from '@/sim/landing';
import { canStand, canStop, castMove, inBounds, slide, stepHeroMotion, tickAgain } from '@/sim/move';
import { HERO_IDS, SLOTS, TICK, type AbilitySlot, type Form, type Hero, type HeroId } from '@/sim/types';
import { flat, idle, Rig } from './sim-util';

const FORMS: Form[] = [0, 1, 2], RANKS = [1, 2, 3, 4];
/** every row once, whether its Warden is built or not */
const ROWS = HERO_IDS.flatMap((hero) => SLOTS.map((slot) => ({ hero, slot, id: abilityOf(hero, slot).id })));
const blank = new Rig(flat()).s.heroes[0], hero = (o: Partial<Hero> & { hero: HeroId }): Hero => { const h = blank; return { ...h, dashD: 4.6, speed: 6, ...o, ...(o.petX === undefined && o.x !== undefined ? { petX: o.x, petZ: o.z } : {}) }; };
/** somewhere one can stand on this island */
function spot(def: LevelDef, r: Rng): { x: number; z: number } { const b = def.bounds, w = b.type === 'circle' ? b.r : b.hx, d = b.type === 'circle' ? b.r : b.hz; for (;;) { const x = r.range(-w, w), z = r.range(-d, d); if (canStop(def, x, z)) return { x, z }; } }
const same = (a: Landing, b: Landing): boolean => JSON.stringify(a) === JSON.stringify(b);

describe('where an ability lands', { timeout: 60000 }, () => {
  it('knows forty rows, and nothing in them shrinks with the rank', () => {
    expect(ROWS.length).toBe(40); expect(new Set(ROWS.map((r) => r.id))).toEqual(new Set(Object.keys(ABILITIES)));
    for (const { id } of ROWS) for (const f of FORMS) for (const k of [2, 3, 4]) { const a = shapeOf(id, f, k - 1), b = shapeOf(id, f, k); for (const q of ['reach', 'r', 'span', 'most', 'end', 'ang'] as const) expect((b[q] ?? 0) >= (a[q] ?? 0), `${id} form ${f} rank ${k} ${q}`).toBe(true); }
  });
  it('is within reach, on the island, and the same every time it is asked', () => {
    const r = new Rng(1), g = groundOf(cove, []); for (const { hero: who, slot, id } of ROWS) for (const form of FORMS) for (const rank of RANKS) {
      const S = shapeOf(id, form, rank); for (let i = 0; i < 200; i++) {
        if (S.shape === 'path' && i >= 40) break; const at = spot(cove, r), a = r.range(-3, 3), d = r.range(0, 20), h = hero0(who, at, r.range(-3, 3), { x: at.x + r.range(-2, 2), z: at.z + r.range(-2, 2) }), p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }, l = landing(g, h, slot, form, rank, p, null), c = middle(l), from = S.pet ? { x: h.petX, z: h.petZ } : at, far = Math.hypot(c.x - from.x, c.z - from.z), name = `${id} ${form} ${rank}`;
        for (const v of [l.x, l.z, l.x0, l.z0, l.dir, l.len, l.r, l.over, l.pd, l.pl, ...l.row]) if (!Number.isFinite(v)) throw new Error(`${name}: ${v}`);
        if (!same(l, landing(g, h, slot, form, rank, { ...p }, null))) throw new Error(`${name}: another place the second time`);
        if (S.shape === 'place' || S.shape === 'path') { const most = S.reach + (S.moves || S.over ? 2.5 : 0) + 1e-6; if (far > most) throw new Error(`${name}: ${far} of ${S.reach}`); if (!g.inside(l.x, l.z)) throw new Error(`${name}: off the edge`); if ((S.moves || S.over) && !g.stand(l.x, l.z) && Math.hypot(l.x - at.x, l.z - at.z) > 1e-6) throw new Error(`${name}: cannot stand there`); }
        if (S.shape === 'place' && !S.moves && d > (S.min ?? 0) && d <= S.reach && g.inside(p.x, p.z) && !S.pet) { if (Math.hypot(l.x - p.x, l.z - p.z) > 1e-6) throw new Error(`${name}: not where the hand points`); }
        if (S.shape === 'cross' && far > S.reach + 4 + 1e-6) throw new Error(`${name}: ${far}`); if (S.shape === 'place' && Math.abs(l.over - Math.max(0, Math.hypot(p.x - from.x, p.z - from.z) - S.reach)) > 1e-6) throw new Error(`${name}: says ${l.over} too far`);
      }
    }
  });
  it('a run, a leap or a step ends where it was drawn, to the last bit', () => {
    const WAYS: [HeroId, AbilitySlot][] = [['saga', 'a'], ['flint', 'b'], ['ylva', 'a'], ['ravn', 'a']], r = new Rng(7); let n = 0, walls = 0; for (const def of [cove, forge, raincity]) {
      const g = groundOf(def, []); for (let i = 0; i < 1000; i++) {
        const [who, slot] = WAYS[i % 4], at = spot(def, r), h = hero({ hero: who, ...at, aim: r.range(-3, 3) }), ab = abilityOf(who, slot), form = (i % 3) as Form, rank = 1 + (i % 4), a = r.range(-3.1, 3.1), d = r.range(0, 11), p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d };
        let l = landing(g, h, slot, form, rank, p, null); const drawn = { x: l.x, z: l.z }; if (ab.id !== 'shadowstep') { l = landing(g, h, slot, form, rank, null, { id: 0, x: Math.round(l.x * 64) / 64, z: Math.round(l.z * 64) / 64 }); const e = Math.hypot(l.x - drawn.x, l.z - drawn.z); if (e > 0.15) walls++; if (e > 2) throw new Error(`${def.id} ${ab.id} from ${at.x},${at.z}: comes down ${e} from where it was drawn`); }   // what goes over the line is the drawn end
        castMove(h, l, ab, rank, form); let k = 0; do stepHeroMotion(h, idle, def, TICK); while (h.dashT > 0 && ++k < 60); n++;
        if (shapeOf(ab.id, form, rank).moves ? Math.hypot(h.x - l.x, h.z - l.z) > 1e-9 : h.x !== l.x || h.z !== l.z) throw new Error(`${def.id} ${ab.id}: ends at ${h.x},${h.z} and not at ${l.x},${l.z}`); if (h.over || h.dashT) throw new Error('still in the air');
      }
    } expect(n).toBe(3000); expect(walls).toBeLessThan(25);   // along a wall the same end is not always found again
  });
  it('the second press leads back', () => {
    const g = groundOf(flat(), []), h = { ...hero({ hero: 'ravn', x: 5, z: 6 }), againX: -9, againZ: 8 }; let l = again(g, h, 'a', 0, 1, { x: 20, z: 20 }); expect([l.x, l.z]).toEqual([-9, 8]); expect(l.pl).toBeCloseTo(Math.hypot(14, 2));
    l = again(g, { ...h, hero: 'tora' }, 'a', 0, 1, null); expect([l.shape, l.x0, l.z0, l.x, l.z]).toEqual(['line', -9, 8, 5, 6]); expect(hits(l, shapeOf('calledhome', 0, 1), -2, 7, 0.4, false, false, 1, 0)).toBe(true); expect(hits(l, shapeOf('calledhome', 0, 1), -2, 10, 0.4, false, false, 1, 0)).toBe(false);
  });
});
describe('a ride over everything', { timeout: 60000 }, () => {
  const DIRS = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);
  it.each(LEVEL_ORDER)('%s: nobody rides out of the world, and however it ends she stands on the ground', async (id) => {
    const def = await loadDef(id), g = groundOf(def, []), ab = abilityOf('embla', 'r'), at = (h: Hero): string => `${h.x.toFixed(2)},${h.z.toFixed(2)}`; let far = 0, wet = 0;
    for (const a of DIRS) for (const end of ['press', 'time'] as const) {
      const go = { ...idle, atk: 1 as const, mx: Math.sin(a), mz: Math.cos(a) }, h = hero({ hero: 'embla', ...def.spawn }); castMove(h, landing(g, h, 'r', 0, 2, null, null), ab, 2, 0); h.again = 4; h.againT = 12; const where = (when: string): void => { if (!inBounds(def, h.x, h.z)) throw new Error(`${id} ${a.toFixed(2)} ${when}: out of the world at ${at(h)}`); };
      for (let k = 0; k < 359; k++) { stepHeroMotion(h, go, def, TICK); tickAgain(h); where('on the way'); } expect(h.petS).toBe(5); far = Math.max(far, Math.hypot(h.x - def.spawn.x, h.z - def.spawn.z)); if (!canStand(def, h.x, h.z)) wet++;
      const l = again(g, h, 'r', 0, 2, null); if (!g.stand(l.x, l.z)) throw new Error(`${id} ${a.toFixed(2)}: is set down at ${l.x},${l.z}, where nobody can stand`);
      if (end === 'press') castMove(h, l, ab, 2, 0, true); else { stepHeroMotion(h, { ...go, mx: 0, mz: 0 }, def, TICK); tickAgain(h); } expect(h.petS).toBe(0);   // the time is up, and nobody has pressed anything
      let k = 0; do stepHeroMotion(h, { ...go, mx: 0, mz: 0 }, def, TICK); while (h.dashT > 0 && ++k < 90); if (h.dashT > 0 || h.over || !canStand(def, h.x, h.z)) throw new Error(`${id} ${a.toFixed(2)} ${end}: in the air at ${at(h)}`); expect(Math.hypot(h.x - l.x, h.z - l.z), end).toBeLessThan(0.01);
      for (let i = 0; i < 150; i++) { stepHeroMotion(h, go, def, TICK); where('on foot'); if (!canStand(def, h.x, h.z)) throw new Error(`${id} ${a.toFixed(2)}: walks through the sky at ${at(h)}`); }
    }
    expect(far).toBeGreaterThan(15); if (id !== 'workshop') expect(wet, 'she has been where there is no ground').toBeGreaterThan(0);
  });
  it('the edge of the world is a wall one glides along, and whoever stands outside comes back in', () => {
    for (const def of [cove, forge, flat()]) { const h = hero({ hero: 'embla', ...def.spawn, petS: 5 }), go = { ...idle, atk: 1 as const, mx: Math.SQRT1_2, mz: Math.SQRT1_2 }; for (let k = 0; k < 400; k++) stepHeroMotion(h, { ...go, mx: 1, mz: 0 }, def, TICK); const z = h.z; for (let k = 0; k < 30; k++) stepHeroMotion(h, { ...go, mx: 0.8, mz: 0.6 }, def, TICK); expect(h.z - z, 'goes on along it').toBeGreaterThan(1.5); expect(inBounds(def, h.x, h.z)).toBe(true); }
    const o = { x: 40, z: 0 }; slide(flat(), o, 1, 0); expect(o.x).toBeLessThanOrEqual(40); slide(flat(), o, -1, 0); expect(o.x).toBeLessThan(39.5);
  });
});
/** cheap: no Rig for each of a hundred thousand */
const proto = hero({ hero: 'linnea' }); function hero0(who: HeroId, at: { x: number; z: number }, aim: number, pet: { x: number; z: number }): Hero { return Object.assign(proto, { hero: who, x: at.x, z: at.z, aim, petX: pet.x, petZ: pet.z }); }

describe('who is in it', { timeout: 60000 }, () => {
  it('is the same for the eye and for the blow, all forms, sixty who stand still', () => {
    const r = new Rng(3), R = new Rig(flat()), w = R.sim.w; for (let i = 0; i < 60; i++) { const m = R.dummy((['beetle', 'moth', 'pillbug', 'hornet', 'centipede', 'ant'] as const)[i % 6], r.range(6, 54)); m.e.x += r.range(-1, 1); m.e.z += r.range(-7, 7); m.e.alt = m.base === 0 && m.h ? m.e.alt : 0; }
    R.sim.step([idle], []); for (const m of w.mobs) m.base = 0; const foes = foesOf(R.s, R.sim.def, 0), g = groundOf(R.sim.def, []), many: Record<string, number> = {}; expect(foes.length).toBeGreaterThan(50);
    for (const { hero: who, slot, id } of ROWS) for (const form of FORMS) for (const rank of [1, 4]) for (let i = 0; i < 12; i++) {
      const S = shapeOf(id, form, rank), h = hero0(who, { x: r.range(-20, 20), z: r.range(-8, 8) }, 0, { x: r.range(-20, 20), z: r.range(-6, 6) }), p = { x: h.x + r.range(-10, 10), z: h.z + r.range(-8, 8) }, near = foes.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b)), l = landing(g, h, slot, form, rank, p, S.shape === 'unit' ? near : null);
      for (const [q, T] of [[l, S], [landing2(l, S), S.also]] as const) { if (!q || !T) continue; const eye = chosen(q, T, foes.filter((f) => hits(q, T, f.x, f.z, f.r, f.air, f.low, f.id, f.path)), (f) => f).map((f) => f.id).sort(), blow = within(w, q, T).filter((m) => !m.segs).map((m) => m.e.id).sort(), long = new Set(w.mobs.filter((m) => m.segs).map((m) => m.e.id)); if (!T.most && T.first === undefined) expect(blow, `${id} ${form} ${rank}`).toEqual(eye.filter((e) => !long.has(e))); many[id] = (many[id] ?? 0) + blow.length; }
    }
    for (const id of ['rootarrow', 'arrowrain', 'goldseam', 'risingcut', 'inkline', 'punchbolt', 'anchorbolt', 'stitch', 'hunt', 'breath', 'seize']) expect(many[id], id).toBeGreaterThan(10); for (const id of ['patchwork', 'temper', 'ride']) expect(many[id] ?? 0, id).toBe(0);
  });
  it('takes the named one first, then the great, then the nearest; a fan has a first for every lane', () => {
    const g = groundOf(flat(), []), h = hero({ hero: 'linnea', x: 0, z: 10 }), of = (t: { id: number; x: number; z: number; worth: number }): typeof t => t, at = { x: 0, z: 0 }, f = (id: number, x: number, z: number, worth = 1): { id: number; x: number; z: number; worth: number } => ({ id, x, z, worth });
    const N = { ...h, hero: 'naal' as HeroId }, S = shapeOf('stitch', 0, 1), l = landing(g, N, 'b', 0, 1, at, null), list = [f(1, 4, 0), f(2, 1, 0), f(3, 0, 1), f(4, 2, 0), f(5, 3, 0), f(6, 0, 2), f(7, 4.5, 0, 5)]; expect(chosen(l, S, list, of).map((q) => q.id)).toEqual([7, 2, 3, 4, 6]);
    const T = shapeOf('rootarrow', 2, 3), m = landing(g, h, 'a', 2, 3, at, null); expect(m.n).toBe(3); const lanes = [0, 1, 2].map((i) => copyAt(m, T, i, { ...m, row: [] })), who = lanes.flatMap((q, i) => [0.4, 0.7].map((k, j) => f(10 * i + j, q.x0 + (q.x - q.x0) * k, q.z0 + (q.z - q.z0) * k))); expect(chosen(m, T, who, of).map((q) => q.id).sort((a, b) => a - b)).toEqual([0, 10, 20]);
  });
  it('a line over the road lies over the road, wherever the hand pointed beside it', () => {
    const g = groundOf(flat(), []), h = hero({ hero: 'rune', x: 0, z: 6 }), l = landing(g, h, 'a', 0, 1, { x: 3, z: 2 }, null); expect(middle(l).x).toBeCloseTo(3); expect(middle(l).z).toBeCloseTo(0); expect(Math.abs(l.x0 - l.x)).toBeLessThan(1e-6); expect(Math.abs(l.z0 - l.z)).toBeCloseTo(4);
    const d = landing(g, h, 'a', 1, 3, { x: 3, z: 2 }, null); expect(d.n).toBe(2); expect(d.row[3]).toBeCloseTo(3 - 3.2);   // the second one further out, where they come from
  });
});
