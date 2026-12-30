/** Where they come from: the ice cave under the mountain at the end of the village street, the cleft in the glacier, the ship's cowl and the dormer of the lodge. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { surface } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground: surface, all: { rock: '#a4d2ea', stone: '#d3ecf6', dark: '#122a5c', tone: '#4a86b8', glow: '#6fe0d0' }, looks: [
  { rock: '#b9d6ee', bulk: [1.5, 1.45], sign: -1, seed: 4 },
  { rock: '#8fcbe6', bulk: [1.5, 1.7], sign: -1, seed: 9 },
  { metal: '#d9a441', accent: '#d8364a', sign: 1 },
  { wood: '#7d5a3a', accent: '#c8372b', stone: '#ece6d8', stand: 'roof', sign: 1 },
] });
