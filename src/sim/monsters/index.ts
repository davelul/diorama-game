/** The new monsters' rules, one file each. Nobody edits the list beside adding a line; it is read while playing, never while the modules load. The nineteen of round three stay in enemies.ts and bosses.ts. */
import type { EnemyId, ProjectileKind, SoldierKind, ZoneKind } from '../types';
import type { ShotSim } from '../shots';
import type { SoldierSim } from '../soldiers';
import type { Mob, World } from '../world';
import type { ZoneSim } from '../zones';

export interface MonsterSim {
  born?(w: World, m: Mob): void;
  /** the speed to walk at */ think(w: World, m: Mob, speed: number, mul: number): number;
  felled?(w: World, m: Mob, by: number): void;
  /** every tick, also while it is stunned */ step?(w: World, m: Mob): void;
  zones?: Partial<Record<ZoneKind, ZoneSim>>; soldiers?: Partial<Record<SoldierKind, SoldierSim>>; shots?: Partial<Record<ProjectileKind, ShotSim>>;
}
export const MONSTER_SIM: Partial<Record<EnemyId, MonsterSim>> = {};

/** What a raised door lets through: 1 = all of it. The blow comes from World.origin if that is on, else from where `by` stands. Moves to monsters/knight.ts with the door. */
export function doorMul(_w: World, _m: Mob, _by: number): number { return 1; }
/** Does it hold its door up? */
export function guarding(_w: World, _m: Mob): boolean { return false; }
/** Can nobody see it? Moves to monsters/shade.ts. */
export function hidden(_w: World, _m: Mob): boolean { return false; }
