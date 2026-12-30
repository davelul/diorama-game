/** Where they come from: a scallop the size of a garage under the west reef, the brass intake of the filter, the hole in VASA II and the filter's own blower. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { height } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground: height, own: [2], looks: [
  { rock: '#cf9aa8', stone: '#ffd9c2', accent: '#ff7a68', top: 'none', bulk: [1.5, 1.5], signAt: [0.3, 0, 0.7], seed: 4 },
  { metal: '#d9a444', rock: '#b79ac2', accent: '#ff6a5c', signAt: [0.2, 0, 0.6], seed: 6 },
  { accent: '#ffcf6a', tone: '#1f6a78', signAt: [1.6, -0.2, 0.4] },
  { metal: '#d9a444', accent: '#ff6a5c', signAt: [0.4, 0, 0.3] },
] });
