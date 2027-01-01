/** Whom the hand means. Assist for the weapon, settling on a monster, a tower or a friend for an ability, and the place the game chooses when nobody has pointed. Knows only what it is handed, so the night uses it too. */
import type { ShapeSpec } from '@/content/shapes';
import type { Aim, Ground, Mark } from './landing';
import type { AbilitySlot, Hero } from './types';

/** A monster as an eye sees it, each where it will be when the thing bites. */
export interface AimFoe extends Aim {
  id: number; /** middle of the body */ y: number; r: number; air: boolean; low: boolean; hidden: boolean; hunted: boolean;
  /** the way its door faces, NaN = none */ guard: number; path: number; /** units of road to the Hearth */ left: number; hp: number;
  /** boss 5, thief with loot 3, crowned 2, healer 1.5, else 1 */ worth: number;
}
export interface AimTower extends Aim { id: number; jammed: boolean; /** damage done so far */ dmg: number }
export interface AimFriend extends Aim { slot: number }

/** The weapon's target near the line of the hand; 0 = nobody. Comes with controls.md 6. */
export function assist(_foes: readonly AimFoe[], _hero: Aim, _aim: number, _ray: (y: number) => Aim | null, _o: { cone: number; range: number; melee: boolean; last: number }): number { return 0; }
/** The monster, tower or friend an ability takes hold of. null = nobody there. */
export function settle(S: ShapeSpec, from: { x: number; z: number; aim: number }, at: Aim, foes: readonly AimFoe[], towers: readonly AimTower[], friends: readonly AimFriend[]): Mark | null {
  if (S.shape === 'tower') {
    if (S.ally) { const f = nearest(friends, at, S.ally); if (f) return { id: -1 - f.slot, x: f.x, z: f.z }; }
    const t = nearest(towers.filter((q) => Math.hypot(q.x - from.x, q.z - from.z) < S.reach + 1), at, 3); return t ? { id: t.id, x: t.x, z: t.z } : null;
  }
  if (S.shape !== 'unit') return null; const f = nearest(foes.filter((q) => !q.hidden && Math.hypot(q.x - from.x, q.z - from.z) < S.reach + 0.5), at, S.snap ?? 1.8); return f ? { id: f.id, x: f.x, z: f.z } : null;
}
function nearest<T extends Aim>(list: readonly T[], at: Aim, r: number): T | null { let b: T | null = null, bd = r * r; for (const q of list) { const d = (q.x - at.x) ** 2 + (q.z - at.z) ** 2; if (d <= bd) { bd = d; b = q; } } return b; }
/** Where it goes when nobody has pointed: for now the densest crowd within twelve steps, whatever the ability, or straight ahead. */
export function autoAim(foes: readonly AimFoe[], _towers: readonly AimTower[], _g: Ground, h: Hero, _slot: AbilitySlot): { x: number; z: number; id: number; value: number } {
  const near = foes.filter((f) => !f.hidden && Math.hypot(f.x - h.x, f.z - h.z) < 12 + f.r); let b: AimFoe | null = null, bv = -1;
  for (const f of near) { let v = f.worth; for (const o of near) if (o !== f && (o.x - f.x) ** 2 + (o.z - f.z) ** 2 < 10) v += 1; if (f.id === h.targetId) v += 0.5; if (v > bv) { bv = v; b = f; } }
  return b ? { x: b.x, z: b.z, id: b.id, value: bv } : { x: h.x + Math.sin(h.dir) * 6, z: h.z + Math.cos(h.dir) * 6, id: 0, value: 0 };
}
