/** Public entry of the figure workshop. */
import type * as THREE from 'three';
import type { HeroId } from '@/sim/types';
import type { HeroSpec } from './figure';
import { makeDisplay, type HeroDisplay } from './display';
import { linnea } from './linnea';
import { tinn } from './tinn';
import { flint } from './flint';
import { naal } from './naal';
export { HeroFigure, idleInput, type FigInput, type HeroSpec } from './figure';
export { BASE_H, type DisplayPose, type HeroDisplay } from './display';
/** Hero.color 0–3 */
export const PLAYER_COLORS = ['#c23a26', '#17807e', '#d0901c', '#7a4aa8'];
export const heroes: Record<HeroId, HeroSpec> = { linnea, tinn, flint, naal };
/**
 * A hero on a round wooden base with an engraved brass tag, ~1.9 units tall, facing +Z.
 * `color` = player colour index 0–3 or any CSS colour. Call `update(dt, pose)` every frame; 'q', 'r' and 'cheer' replay with a pause in between.
 */
export const buildHeroFigure = (hero: HeroId, color: number | THREE.ColorRepresentation = 0): HeroDisplay => makeDisplay(heroes[hero], typeof color === 'number' && color < 4 ? PLAYER_COLORS[color] : color);
