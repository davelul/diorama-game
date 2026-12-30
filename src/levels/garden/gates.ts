/** Where they come from: the moon gate (its own model, only painted dark), the culvert under the garden wall, a festival lantern something has eaten its way out of, and the hollow plum tree behind the tea house. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateSet } from '@/kit/gates';
import { ground } from './land';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, own: [0], all: { rock: '#9aa3a8', stone: '#cfd2cc', accent: '#d8402c', leaf: '#6fa04c', top: 'moss', tone: '#4c4c86', dark: '#1b184a' }, looks: [
  { sign: 1, seed: 3, tube: { z1: -1.9, taper: 0.6, bend: [0, -0.35] } },   // longer, and it shows over the roof of the wall
  { bulk: [1.0, 1.05], sign: -1, seed: 5 },
  { accent: '#d8402c', wood: '#a8332a', sign: 0, seed: 2 },
  { wood: '#7a5a5e', leaf: '#ef9ab6', accent: '#e8a33a', sign: 0, seed: 7 },
] });
