/** Whom the hand means. Assist for the weapon, settling on a monster, a tower or a friend for an ability, and the place the game chooses when nobody has pointed. Knows only what it is handed, so the night uses it too. */
import { abilityOf } from '@/content/heroes';
import { shapeOf, type ShapeSpec } from '@/content/shapes';
import { hits, landing, standOf, turned, type Aim, type Ground, type Landing, type Mark } from './landing';
import type { AbilitySlot, Form, Hero } from './types';

/** A monster as an eye sees it, each where it will be when the thing bites. */
export interface AimFoe extends Aim {
  id: number; /** middle of the body */ y: number; r: number; air: boolean; low: boolean; hidden: boolean; hunted: boolean;
  /** the way its door faces, NaN = none */ guard: number; path: number; /** units of road to the Hearth */ left: number; hp: number;
  /** boss 5, thief with loot 3, crowned 2, healer 1.5, else 1 */ worth: number;
}
export interface AimTower extends Aim { id: number; jammed: boolean; /** damage done so far */ dmg: number }
export interface AimFriend extends Aim { slot: number }

const DEG = Math.PI / 180;
/** Half of the cone in which a shot bends to somebody, in degrees: by what one holds in the hand. */
const CONE = { off: [0, 0, 0], light: [5, 9, 12], strong: [9, 15, 20] } as const;
const BLADE = [25, 30, 35] as const;
/** The number for assist(), in radians. narrow: a long thrust, whose skill is the tip. */
export function coneOf(help: keyof typeof CONE, hand: 'mouse' | 'pad' | 'touch', melee: boolean, narrow = false): number { const i = hand === 'mouse' ? 0 : hand === 'pad' ? 1 : 2, c = CONE[help][i]; return help === 'off' ? 0 : Math.max(c, melee ? (narrow ? 12 : BLADE[i]) : 0) * DEG; }
/** So much wider than its body is somebody the aim touches. The host asks the same lane (heroes/basic.ts). */
export const LANE = 0.35;

/** The pointer covers whoever its line of sight passes so near. */
const UNDER = 0.25;
/**
 * The weapon's target near the line of the hand; 0 = nobody. `cone` in radians, 0 = only whom the aim touches. `ray`: where the pointer is at that height of the world, null = there is none (pad, finger).
 * Whoever points at a monster points at its body, and the higher that is, the further behind it lies the ground one sees there: so everybody is measured against the line of sight at the height of their own middle. It is a straight line, two points of it are enough for all.
 */
export function assist(foes: readonly AimFoe[], hero: Aim, aim: number, ray: (y: number) => Aim | null, o: { cone: number; range: number; melee: boolean; last: number }): number {
  let id = 0, best = 1e9, ax = 0, az = 0, bx = 0, bz = 0; const wide = o.cone > 0 && o.melee ? Math.max(o.cone, 12 * DEG) : o.cone;
  const low = ray(0), sees = !!low; if (low) { ax = low.x; az = low.z; const up = ray(1); bx = up ? up.x - ax : 0; bz = up ? up.z - az : 0; } const slant = bx * bx + bz * bz + 1;
  for (const f of foes) {
    if (f.hidden) continue; const dx = f.x - hero.x, dz = f.z - hero.z, d = Math.sqrt(dx * dx + dz * dz); if (d - f.r > o.range + 1) continue; const qx = ax + bx * f.y, qz = az + bz * f.y, to = sees && (qx - hero.x) ** 2 + (qz - hero.z) ** 2 > 0.04 ? Math.atan2(qx - hero.x, qz - hero.z) : aim;
    const off = d > 1e-3 ? Math.abs(turned(Math.atan2(dx, dz) - to)) : 0, side = off < Math.PI / 2 ? d * Math.sin(off) : d, wx = f.x - qx, wz = f.z - qz, along = wx * bx + wz * bz; let v: number;
    // under the pointer: how near the line of sight passes its middle. Without one: how near the line from the hand does
    const under = sees ? wx * wx + wz * wz - along * along / slant <= (f.r + UNDER) ** 2 : side <= f.r + UNDER;
    if (wide <= 0) { if (side > f.r + LANE && !under) continue; v = under && sees ? d - 1e3 : d; }   // the one pointed at, then the nearest
    else { const lim = ((wide + (f.air ? 3 * DEG : 0)) * (f.hunted ? 2 : 1) + Math.atan((f.r + LANE) / Math.max(d, 1e-3))) * (f.id === o.last ? 1.25 : 1); if (off > lim && !(under && sees)) continue; v = off / lim + (0.35 * d) / o.range - (f.air ? 0.1 : 0) - (f.id === o.last ? 0.15 : 0) - (under ? 1 : 0); }
    if (v < best || v === best && f.id < id) { best = v; id = f.id; }
  } return id;
}
/** The monster, tower or friend an ability takes hold of. null = nobody there. `from`: standOf(), for what the companion does is reckoned from the companion. */
export function settle(S: ShapeSpec, from: { x: number; z: number; aim: number }, at: Aim, foes: readonly AimFoe[], towers: readonly AimTower[], friends: readonly AimFriend[]): Mark | null {
  const reach = (q: Aim, r: number): boolean => (q.x - from.x) ** 2 + (q.z - from.z) ** 2 <= r * r;
  if (S.shape === 'tower') {
    if (S.ally) { const f = nearest(friends, at, S.ally, (q) => reach(q, S.reach + 1)); if (f) return { id: -1 - f.slot, x: f.x, z: f.z }; }
    const t = nearest(towers, at, 3, (q) => reach(q, S.reach + 1)); return t ? { id: t.id, x: t.x, z: t.z } : null;
  }
  const mark = (f: AimFoe | null): Mark | null => (f ? { id: f.id, x: f.x, z: f.z } : null);
  if (S.shape === 'path') return S.snap ? mark(nearest(foes, at, S.snap, (f) => !f.hidden && (!S.snapAir || f.air) && reach(f, S.reach + (S.end ?? 0.5)))) : null;
  if (S.shape !== 'unit') return null; const ok = (f: AimFoe): boolean => !f.hidden && (f.air ? S.air : S.ground) && reach(f, S.reach + 0.5);
  const under = nearest(foes, at, 3, (f) => ok(f) && (f.x - at.x) ** 2 + (f.z - at.z) ** 2 <= f.r * f.r) ?? nearest(foes, at, S.snap ?? 1.8, ok); if (under) return mark(under);
  const far = (at.x - from.x) ** 2 + (at.z - from.z) ** 2 > 0.06, dir = far ? Math.atan2(at.x - from.x, at.z - from.z) : from.aim; let b: AimFoe | null = null, ba = 30 * DEG; for (const f of foes) { if (!ok(f)) continue; const a = Math.abs(turned(Math.atan2(f.x - from.x, f.z - from.z) - dir)); if (a < ba) { ba = a; b = f; } } return mark(b);
}
function nearest<T extends Aim>(list: readonly T[], at: Aim, r: number, ok: (t: T) => boolean): T | null { let b: T | null = null, bd = r * r; for (const q of list) { const d = (q.x - at.x) ** 2 + (q.z - at.z) ** 2; if (d <= bd && (d < bd || !b) && ok(q)) { bd = d; b = q; } } return b; }

/** so many places are tried */ const TRIES = 12;
const L: Landing = { shape: 'self', x0: 0, z0: 0, x: 0, z: 0, dir: 0, len: 0, r: 0, ang: 0, end: 0, over: 0, pd: 0, pl: 0, path: -1, id: 0, n: 1, row: [] };
/** While it only compares, a run goes straight: walls are asked when it is let go. */
const open = (o: Aim, dx: number, dz: number): void => { o.x += dx; o.z += dz; };
/** Where it goes when nobody has pointed, and what that is worth. Everybody in `foes` stands where it will be when it bites. Form and rank are the Warden's own. */
export function autoAim(foes: readonly AimFoe[], towers: readonly AimTower[], g: Ground, h: Hero, slot: AbilitySlot): { x: number; z: number; id: number; value: number } {
  const id = abilityOf(h.hero, slot).id, form = h[`${slot}F`] as Form, rank = h[`${slot}R`], S = shapeOf(id, form, rank), from = standOf(S, h), ahead = S.reach * 0.6, none = { x: from.x + Math.sin(h.aim) * ahead, z: from.z + Math.cos(h.aim) * ahead, id: 0, value: 0 };
  const far = (f: Aim): number => Math.sqrt((f.x - from.x) ** 2 + (f.z - from.z) ** 2), sum = (r: number, at: Aim): number => { let v = 0; for (const f of foes) if (!f.hidden && (f.x - at.x) ** 2 + (f.z - at.z) ** 2 <= (r + f.r) ** 2) v += f.worth; return v; };
  if (S.auto === 'self') { const n = nearest(foes, from, 12, (f) => !f.hidden); return { x: n ? n.x : none.x, z: n ? n.z : none.z, id: n ? n.id : 0, value: sum(S.r > 0 && (S.air || S.ground) ? S.r : Math.max(9, S.reach), from) }; }
  if (S.auto === 'tower') {
    let b: AimTower | null = null; for (const t of towers) if (far(t) <= S.reach + 1 && (!b || (t.jammed === b.jammed ? t.dmg > b.dmg || t.dmg === b.dmg && t.id < b.id : t.jammed))) b = t; return b ? { x: b.x, z: b.z, id: b.id, value: (b.jammed ? 4 : 0) + sum(8, b) * 0.5 } : none;
  }
  if (S.auto === 'away') { const n = nearest(foes, from, 30, (f) => !f.hidden); if (!n) return none; const a = far(n) > 1e-3 ? Math.atan2(from.x - n.x, from.z - n.z) : h.aim; return { x: from.x + Math.sin(a) * S.reach, z: from.z + Math.cos(a) * S.reach, id: 0, value: sum(3, from) }; }
  const all = S.shape === 'road', size = S.r + (S.end ?? 0), near = foes.filter((f) => !f.hidden && (all || far(f) <= S.reach + size + f.r + 1)); let list = near.filter((f) => all || far(f) <= S.reach + size), W: Parameters<typeof hits>[1] = S;
  if (S.auto === 'flyer') { const up = list.filter((f) => f.air); if (up.length) list = up; else if (!S.ground && S.also) W = S.also; } if (!list.length) return none;
  const left = (a: AimFoe, b: AimFoe): number => a.left - b.left || a.id - b.id; if (S.auto === 'first') list = [list.reduce((a, b) => (left(a, b) <= 0 ? a : b))]; else if (S.auto === 'strong') list = [list.reduce((a, b) => (b.hp > a.hp || b.hp === a.hp && b.id < a.id ? b : a))];
  else if (list.length > TRIES) { list.sort((a, b) => b.worth - a.worth || left(a, b)); let k = 0; while (k < TRIES / 2 && list[k].worth > 1) k++; const rest = list.slice(k), n = TRIES - k; list.length = k; for (let i = 0; i < n; i++) list.push(rest[Math.floor((i * rest.length) / n)]); }   // the great ones, and then somebody from every part of the road
  const G = list.length > 1 ? { ...g, slide: open } : g; let b = none, bv = -1e9;
  for (const c of list) { const l = landing(G, h, slot, form, rank, c, S.shape === 'unit' ? c : null, L), v = worth(l, S, W, near) - 0.02 * far(c); if (v > bv || v === bv && c.id < b.id) { bv = v; b = { x: c.x, z: c.z, id: c.id, value: Math.max(0, v) }; } } return b;
}
/** What is inside, added up; of a shape that takes only so many, only so many. */
function worth(l: Landing, S: ShapeSpec, W: Parameters<typeof hits>[1], foes: readonly AimFoe[]): number {
  let v = 0, n = 0; const count = W === S ? l : { ...l, r: W.r }; if (S.first !== undefined) { let f: AimFoe | null = null, bd = 1e9; for (const q of foes) if (hits(l, S, q.x, q.z, q.r, q.air, q.low, q.id, q.path)) { const d = (q.x - l.x0) ** 2 + (q.z - l.z0) ** 2; if (d < bd) { bd = d; f = q; } } if (!f) return 0; for (const q of foes) if (q === f) v += q.worth; else if (S.first > 0 && (q.x - f.x) ** 2 + (q.z - f.z) ** 2 <= (S.first + q.r) ** 2) v += q.worth * 0.5; return v; }
  for (const q of foes) if (hits(count, W, q.x, q.z, q.r, q.air, q.low, q.id, q.path)) { v += q.worth; n++; } return S.most && n > S.most ? (v * S.most) / n : v;
}
