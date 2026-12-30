import type { TowerId } from '@/sim/types';
import type { Build } from '../rig';
import { watch } from './watch';
import { thimble } from './thimble';
import { globe } from './globe';
import { lens } from './lens';
import { leyden } from './leyden';
export const MODELS: Record<TowerId, Build> = { watch, thimble, globe, lens, leyden, lavender: watch, toybox: watch, musicbox: watch, moneybox: watch, pins: watch };
