/** Public entry of the figure workshop. */
import type { HeroId } from '@/sim/types';
import type { HeroSpec } from './figure';
import { linnea } from './linnea';
import { tinn } from './tinn';
import { flint } from './flint';
import { naal } from './naal';
export { HeroFigure, idleInput, type FigInput, type HeroSpec } from './figure';
/** Hero.color 0–3 */
export const PLAYER_COLORS = ['#c23a26', '#17807e', '#d0901c', '#7a4aa8'];
export const heroes: Record<HeroId, HeroSpec> = { linnea, tinn, flint, naal };
