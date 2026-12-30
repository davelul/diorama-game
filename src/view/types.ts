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
  dispose?(): void;
}
