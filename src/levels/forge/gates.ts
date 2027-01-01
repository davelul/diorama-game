/** Where they come from: the old mine in the west wall, a furnace somebody let go cold, and two throats of bronze the mountain breathes through. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { ground } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, looks: [
  { rock: '#5f5985', stone: '#928cb8', wood: '#a8693c', metal: '#8a84aa', accent: '#2fae98', top: 'none', bulk: [1.6, 1.9], signAt: [0.1, 0, 0.6], seed: 5 },
  { rock: '#544e7b', stone: '#928cb8', metal: '#5a5a86', accent: '#2fae98', top: 'none', signAt: [0.1, 0, 0.4], seed: 7 },
  { stone: '#3fae98', accent: '#ff8a3c', metal: '#d8a24c', stand: false, signAt: [1.6, 0.6, 0.1] },
  { stone: '#3fae98', accent: '#ff8a3c', metal: '#d8a24c', signAt: [-1.7, 0.3, 0.1] },
] });
