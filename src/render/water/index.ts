/** Fluids module public entry. See docs/kit-water.md. */
import type { Engine } from '../engine';
import { Water, type WaterOptions } from './water';
export { Water } from './water';
export type { WaterOptions, Obstacle, Source, EdgeName } from './water';
export { WATER_PRESETS } from './presets';
export type { WaterKind, WaterLook, SwellOptions } from './presets';
export function createWater(engine: Engine, opts: WaterOptions): Water { return new Water(engine, opts); }
