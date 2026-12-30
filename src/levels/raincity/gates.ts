/** Where they come from: the storm drain at the foot of the old town wall, the cellar at the end of the wooden row, and two attics. Positions are in plan.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { height } from './plan';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground: height, looks: [
  { rock: '#7d8290', stone: '#aeb2b8', accent: '#d23a34', leaf: '#5f9a62', tone: '#2f6a78', dark: '#0c2238', glow: '#3fe0c8', signAt: [0.1, 0, 0.5], seed: 2 },
  { rock: '#8d8f98', stone: '#b9b8b4', accent: '#c4402f', wood: '#5a4238', glow: '#ff9d42', signAt: [0.2, 0, 0.2], seed: 4 },
  { stone: '#e2c27a', accent: '#c4402f', wood: '#5a4238', tone: '#46507a', stand: 'roof', signAt: [1.9, 1.5, -0.1] },
  { stone: '#e9dcc0', accent: '#2f6f6a', wood: '#5a4238', tone: '#46507a', stand: 'roof', signAt: [-1.9, 1.5, -0.1] },
] });
