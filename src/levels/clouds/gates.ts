/** Where they come from: a packing case left on the quay, a den the hanging roots lead up to, and two clouds with a hole in them. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { ground } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, looks: [
  { wood: '#c98f58', accent: '#ff6f52', metal: '#d8a850', signAt: [0.2, 0, 0.5], seed: 3 },
  { rock: '#c9a08c', wood: '#a5714a', leaf: '#7fc05a', top: 'grass', accent: '#ff6f52', sign: -1, seed: 5 },
  { rock: '#e2dcf6', signAt: [-4.6, 1.4, 0], seed: 2 },
  { rock: '#f6dfe2', signAt: [4.6, 1.4, 0], seed: 7 },
] });
