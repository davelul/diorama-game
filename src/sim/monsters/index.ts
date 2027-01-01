/** The new monsters' rules, one file each. Nobody edits the list beside adding a line; it is read while playing, never while the modules load. The nineteen of round three stay in enemies.ts and bosses.ts. */
import type { EnemyId, ProjectileKind, SoldierKind, ZoneKind } from '../types';
import type { ShotSim } from '../shots';
import type { SoldierSim } from '../soldiers';
import type { Mob, World } from '../world';
import type { ZoneSim } from '../zones';
import { sim as balloon } from './balloon';
import { sim as bats } from './bats';
import { sim as dragon } from './dragon';
import { sim as knight } from './knight';
import { sim as sapper } from './sapper';
import { sim as shade } from './shade';
import { sim as wyvern } from './wyvern';

export interface MonsterSim {
  born?(w: World, m: Mob): void;
  /** the speed to walk at */ think(w: World, m: Mob, speed: number, mul: number): number;
  felled?(w: World, m: Mob, by: number): void;
  /** every tick, also while it is stunned */ step?(w: World, m: Mob): void;
  /** how high it wants to be; null = like all the others. out: stunned, frozen or asleep */ alt?(w: World, m: Mob, out: boolean): number | null;
  zones?: Partial<Record<ZoneKind, ZoneSim>>; soldiers?: Partial<Record<SoldierKind, SoldierSim>>; shots?: Partial<Record<ProjectileKind, ShotSim>>;
}
/** Looked up one by one while playing: whichever of these files is loaded first, all of them are there by then. */
export const MONSTER_SIM: Partial<Record<EnemyId, MonsterSim>> = { get bats() { return bats; }, get balloon() { return balloon; }, get wyvern() { return wyvern; }, get knight() { return knight; }, get shade() { return shade; }, get sapper() { return sapper; }, get dragon() { return dragon; } };
export { doorMul, guarding } from './knight';
export { hidden } from './shade';
