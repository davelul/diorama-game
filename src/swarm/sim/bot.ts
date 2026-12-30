/** Plays a night by itself: for balance, for pictures and as company in tests. STAND-IN; owned by `core`. */
import type { StageDef } from '../stages/types';
import type { SwarmCommand, SwarmState } from '../types';
export interface SwarmBot { slot: number; think(s: SwarmState, stage: StageDef): { move: { mx: number; mz: number }; commands: SwarmCommand[] } }
export function swarmBot(slot: number, seed: number): SwarmBot { return { slot, think: (s) => { const a = s.time * 0.4 + seed; return { move: { mx: Math.sin(a), mz: Math.cos(a) }, commands: [] }; } }; }
