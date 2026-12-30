/** Fluids module public entry. See docs/kit-water.md. */
import type { Engine } from '../engine';
import { Lava, type LavaOptions } from './lava';
import { Stream, type StreamOptions } from './stream';
import { Water, type WaterOptions } from './water';
import { Waterfall, type WaterfallOptions } from './waterfall';
export { Water, Waterfall, Stream, Lava };
export { Motes } from './motes';
export type { MoteKind, MoteOptions } from './motes';
export type { WaterOptions, Obstacle, Source, EdgeName } from './water';
export type { WaterfallOptions, StreamOptions, LavaOptions };
export type { PathPoint } from './ribbon';
export { WATER_PRESETS } from './presets';
export { Floater, spring, turn } from './float';
export type { FloatOptions, Floats } from './float';
export { setPaint, type Paint } from './shading';
export type { WaterKind, WaterLook, SwellOptions } from './presets';
/** Simulated body of water cut to the slab: sea, lake, pond, canal, lagoon, fjord, murky. */
export function createWater(engine: Engine, opts: WaterOptions): Water { return new Water(engine, opts); }
/** Falling sheet from a lip to a level below (or `kind: 'lava'`). */
export function createWaterfall(engine: Engine, opts: WaterfallOptions): Waterfall { return new Waterfall(engine, opts); }
/** River along a path, with rapids, wakes and foam round rocks. Not simulated. */
export function createStream(engine: Engine, opts: StreamOptions): Stream { return new Stream(engine, opts); }
/** Lava river (`path`) or lava lake (`bounds` + `y`). */
export function createLava(engine: Engine, opts: LavaOptions): Lava { return new Lava(engine, opts); }
