/** Where they come from: the old cattle culvert in the birch hill, a den in the bank beyond the brook, the hollow willow and the hayloft. Positions are in land.ts and def.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { ground } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, looks: [
  { rock: '#a4917a', stone: '#d8cbb0', leaf: '#7d8f45', top: 'grass', seed: 2 },
  { rock: '#a98a62', wood: '#8a6442', leaf: '#788a42', accent: '#d6452c', top: 'moss', sign: -1, seed: 5 },
  { wood: '#8b7458', leaf: '#a9bf58', accent: '#e8a23a', top: 'moss', seed: 8 },
  { accent: '#e9b64e', stone: '#e2b36a', wood: '#7a4e3a', tone: '#4a3a5a', stand: 'roof', signAt: [1.75, 1.5, -0.1], seed: 3 },
], own: [2] });
