import type * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelArt, LevelDef } from '@/levels/types';
import type { GameState, SimEvent } from '@/sim/types';
import type { Vfx } from './vfx';

/** Everything a view system may need. One instance lives for the duration of a run. */
export interface ViewCtx {
  engine: Engine;
  def: LevelDef;
  art: LevelArt;
  /** ground height (def.height) */
  y(x: number, z: number): number;
  state: GameState;
  /** interpolation between previous and current sim tick, 0..1 */
  alpha: number;
  /** sim time interpolated: use for hitT/shotT/builtT ages */
  now: number;
  dt: number;
  localSlots: number[];
  vfx: Vfx;
}
export interface ViewSystem {
  update(ctx: ViewCtx): void;
  onEvent?(e: SimEvent, ctx: ViewCtx): void;
  /** Called once behind the loading screen. Return (unparented) objects wearing materials that otherwise first appear during play; they are drawn once, off stage, and handed back. Hidden or empty things already in the scene need nothing. */
  warm?(): THREE.Object3D[];
  dispose?(): void;
}
