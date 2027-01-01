/** The towers' own rules, one file each. Nobody edits this list; it is read while playing, never while the modules load. */
import type { ProjectileKind, SoldierKind, TowerId, ZoneKind } from '../types';
import type { ShotSim } from '../shots';
import type { SoldierSim } from '../soldiers';
import type { Mob, TowerX, World } from '../world';
import type { ZoneSim } from '../zones';
import type { Bench } from './core';
import { sim as brazier } from './brazier';
import { sim as falcon } from './falcon';
import { sim as globe } from './globe';
import { sim as hex } from './hex';
import { sim as lavender } from './lavender';
import { sim as lens } from './lens';
import { sim as leyden } from './leyden';
import { sim as moneybox } from './moneybox';
import { sim as moonwell } from './moonwell';
import { sim as mortar } from './mortar';
import { sim as musicbox } from './musicbox';
import { sim as orrery } from './orrery';
import { sim as pins } from './pins';
import { sim as pixie } from './pixie';
import { sim as portal } from './portal';
import { sim as pylon } from './pylon';
import { sim as roost } from './roost';
import { sim as runes } from './runes';
import { sim as souls } from './souls';
import { sim as thimble } from './thimble';
import { sim as titan } from './titan';
import { sim as toybox } from './toybox';
import { sim as watch } from './watch';
import { sim as wind } from './wind';

export interface Goal { x: number; z: number; x2: number; z2: number; r: number; m?: Mob }
/** The great moment of an awakened tower. wake.ts keeps the clock, asks ready() every third step, sends `wake`, and calls go() when the wind-up is over. */
export interface ActSim { /** seconds of wind-up */ warn: number; ready(w: World, x: TowerX, b: Bench): Goal | null; go(w: World, x: TowerX, b: Bench, g: Goal): void; /** the signature of step four, right after go() */ sig?(w: World, x: TowerX, b: Bench, g: Goal): void }
export interface TowerSim {
  /** each step while it works. Pace, range and jams are seen to already */ step(w: World, x: TowerX, b: Bench): void;
  /** before everybody's step: what it gives to towers and Wardens near it */ aid?(w: World, x: TowerX): void;
  /** each step while it is stuck */ stuck?(w: World, x: TowerX): void;
  /** built, raised, another way: everything of its own starts anew */ fresh?(w: World, x: TowerX): void;
  gone?(w: World, x: TowerX): void;
  /** the wave is over */ calm?(w: World, x: TowerX): void;
  /** somebody has fallen within its range */ kill?(w: World, x: TowerX, m: Mob, by: number): void;
  act?: ActSim | { a: ActSim; b: ActSim };
  zones?: Partial<Record<ZoneKind, ZoneSim>>; soldiers?: Partial<Record<SoldierKind, SoldierSim>>; shots?: Partial<Record<ProjectileKind, ShotSim>>;
}
export const TOWER_SIM: Record<TowerId, TowerSim> = { watch, thimble, globe, lens, leyden, lavender, toybox, musicbox, moneybox, pins, falcon, roost, brazier, wind, titan, runes, orrery, moonwell, souls, portal, pixie, pylon, hex, mortar };
export { makeTower, refresh, restat, fresh, removeTower, jamTower, releaseTower, damageBarricade, chain, near, coverOf, updateTowers, type Bench } from './core';
