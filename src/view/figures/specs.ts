import type { HeroId } from '@/sim/types';
import type { HeroSpec } from './figure';
import { linnea } from './linnea';
import { tinn } from './tinn';
import { flint } from './flint';
import { naal } from './naal';
export const heroes: Record<HeroId, HeroSpec> = { linnea, tinn, flint, naal, saga: linnea, rune: naal };
