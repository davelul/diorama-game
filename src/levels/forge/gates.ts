/** Where they come from: the old mine in the west wall, a slag furnace somebody let go cold, and two of the bellows' cowls. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { ground } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, looks: [
  { rock: '#55608f', stone: '#8a94bc', wood: '#a8693c', metal: '#7f8bb0', accent: '#2fae98', top: 'none', bulk: [1.6, 1.9], signAt: [0.1, 0, 0.6], seed: 5 },
  { rock: '#4a5280', stone: '#8a94bc', metal: '#4d6a86', accent: '#2fae98', top: 'none', signAt: [0.1, 0, 0.4], seed: 7 },
  { stone: '#3fae98', accent: '#ff8a3c', metal: '#d8a24c', stand: false, signAt: [1.6, 0.6, 0.1] },
  { stone: '#3fae98', accent: '#ff8a3c', metal: '#d8a24c', signAt: [-1.7, 0.3, 0.1] },
] });
