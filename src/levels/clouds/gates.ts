/** Where they come from: a rift between two leaning stones (rift.ts), a den the hanging roots lead up to, and two clouds with a hole in them. Positions are in land.ts. */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { placeGates, type GateLook, type GateSet } from '@/kit/gates';
import { ground, paths } from './land';
import { riftTube } from './rift';

export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, own: [0], looks: [
  { wood: '#c98f58', accent: '#ff6f52', metal: '#d8a850', tone: '#6f4fd8', dark: '#2a1468', glow: '#b89aff', signAt: [0.5, 0, 0.5], seed: 3, tube: { hole: riftTube(paths[0].gate!.w!, paths[0].gate!.h!), z0: 0.3, z1: -2.9, taper: 0.62 } as GateLook['tube'] },
  { rock: '#c9a08c', wood: '#a5714a', leaf: '#7fc05a', top: 'grass', accent: '#ff6f52', sign: -1, seed: 5 },
  { rock: '#e2dcf6', signAt: [-4.6, 1.4, 0], seed: 2 },
  { rock: '#f6dfe2', signAt: [4.6, 1.4, 0], seed: 7 },
] });
