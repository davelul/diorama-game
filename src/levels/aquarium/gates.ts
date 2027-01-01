/** The four mouths (models: maws.ts and the hole in wreck.ts). From kit/gates come only the dark inside, the eyes in it and the signs. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { height } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground: height, own: [0, 1, 2, 3], all: { top: 'none', wood: '#b98a9c', metal: '#e9b64e', accent: '#ff6a7a' }, looks: [
  { tone: '#5a2f8a', dark: '#1c1046', glow: '#c07aff', signAt: [0.9, 0, 0.9] },
  { tone: '#3a4a86', dark: '#120f3c', glow: '#58e6ff', signAt: [0.7, 0, 0.9] },
  { tone: '#3f3a86', dark: '#140f3c', glow: '#7af0ff', signAt: [1.6, -0.2, 0.4] },
  { tone: '#8a2f6a', dark: '#2a0f44', glow: '#ff9ad8', signAt: [0.4, 0, 0.3] },
] });
