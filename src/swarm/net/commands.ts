/** What a guest may ask for. Nothing from a peer reaches the rules before it has passed through here. */
import type { Dict } from '@/net/protocol';
import { int } from '@/net/protocol';
import type { SwarmCommand } from '../types';

/** These move the figure, so they have to run in the very tick of their input, or the predicted place drifts. */
export const isBoundCommand = (c: SwarmCommand): boolean => c.t === 'dash' || c.t === 'ult';
/** A clean copy, or null for anything a guest has no business sending: 'speed', 'stay' and 'cheat' belong to the host. */
export function cleanSwarmCommand(v: unknown): SwarmCommand | null {
  if (typeof v !== 'object' || v === null) return null; const c = v as Dict, seq = int(c.seq, 0, 1e9, -1), i = int(c.i, 0, 15, -1);
  switch (c.t) {
    case 'dash': case 'ult': case 'use': return { t: c.t };
    case 'pick': case 'banish': case 'buy': return seq >= 0 && i >= 0 ? { t: c.t, seq, i } : null;
    case 'reroll': case 'skip': case 'close': return seq >= 0 ? { t: c.t, seq } : null;
    case 'ping': return typeof c.x === 'number' && typeof c.z === 'number' && Math.abs(c.x) <= 128 && Math.abs(c.z) <= 128 ? { t: 'ping', x: c.x, z: c.z, kind: int(c.kind, 0, 9, 0) } : null;
    default: return null;
  }
}
