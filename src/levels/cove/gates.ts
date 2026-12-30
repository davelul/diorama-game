/** Where they come from: an old road tunnel under the mountain, the wreck out on the skerry and the dormer of the middle cabin. Positions are in def.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { ground } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, greens: ['#7fa35c', '#5c8650'], looks: [
  { rock: '#9aa3a6', stone: '#c2c7c0', top: 'grass', bulk: [1.4, 1.7], signAt: [-0.1, 0, 0.7], seed: 3 },
  { wood: '#8a745c', accent: '#d8482f', signAt: [1.6, 1.0, 0.3] },
  { accent: '#2e6a5e', stone: '#e9a62c', tone: '#3f4670', stand: 'roof', signAt: [1.85, 1.7, -0.1] },
] });
