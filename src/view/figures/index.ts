/** Public entry of the figure workshop. */
import type * as THREE from 'three';
import type { HeroId } from '@/sim/types';
import { PLAYER_COLORS } from '@/core/palette';
import { makeDisplay, type HeroDisplay } from './display';
import { heroes } from './specs';
export { HeroFigure, idleInput, type FigInput, type HeroSpec, type PerfName } from './figure';
export { PLAYER_COLORS } from '@/core/palette';
export { PLAYER_SHAPES } from './marker';
export { type Expression } from './face';
export { BASE_H, type DisplayPose, type HeroDisplay } from './display';
export { heroes };
/**
 * A hero on a round painted base, ~1.7 units tall, facing +Z.
 * `color` = player colour index 0–3 or any CSS colour. Call `update(dt, pose)` every frame; performances replay with a pause in between.
 */
export const buildHeroFigure = (hero: HeroId, color: number | THREE.ColorRepresentation = 0): HeroDisplay => makeDisplay(heroes[hero], typeof color === 'number' && color < 4 ? PLAYER_COLORS[color] : color);
