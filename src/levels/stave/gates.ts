/** Where they come from: a den under the old stump in the knoll, the hollow giant that fell before the church was built, the dead giant with a knothole, and a nest that has grown out of the stabbur's loft. Positions are in land.ts and def.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { ground } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, looks: [
  { rock: '#6f665c', wood: '#5d4330', leaf: '#4c7340', accent: '#d63a2a', top: 'moss', seed: 4 },
  { rock: '#87908a', wood: '#5a4434', leaf: '#4c7340', accent: '#e8892f', top: 'moss', sign: -1, seed: 6 },
  { wood: '#5a4738', leaf: '#5f8f4a', accent: '#e8892f', top: 'moss', seed: 9 },
  { stand: false, accent: '#d63a2a', sign: 0, seed: 7 },
], own: [2, 3] });
