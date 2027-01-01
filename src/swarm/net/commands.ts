/** What a guest may ask for. Nothing from a peer reaches the rules before it has passed through here. */
import type { Dict } from '@/net/protocol';
import { int } from '@/net/protocol';
import type { SwarmCommand } from '../types';

/** nothing at night lies further out than this */ const FAR = 128, side = (v: number): number => Math.max(-FAR, Math.min(FAR, v));
/** These move the figure, so they have to run in the very tick of their input, or the predicted place drifts. */
export const isBoundCommand = (c: SwarmCommand): boolean => c.t === 'dash' || c.t === 'ult' || c.t === 'cast';
/** A clean copy, or null for anything a guest has no business sending: 'speed', 'stay' and 'cheat' belong to the host. */
export function cleanSwarmCommand(v: unknown): SwarmCommand | null {
  if (typeof v !== 'object' || v === null) return null; const c = v as Dict, seq = int(c.seq, 0, 1e9, -1), i = int(c.i, 0, 15, -1);
  switch (c.t) {
    case 'dash': case 'ult': case 'use': return { t: c.t };
    // a point outside is pulled in, not dropped: no point means "choose for me", and the player has chosen
    case 'cast': { if (c.slot !== 'a' && c.slot !== 'r') return null; const id = int(c.id, 1, 2 ** 30, 0); return { t: 'cast', slot: c.slot, ...(Number.isFinite(c.x) && Number.isFinite(c.z) ? { x: side(c.x as number), z: side(c.z as number) } : {}), ...(id ? { id } : {}) }; }
    case 'pick': case 'banish': case 'buy': return seq >= 0 && i >= 0 ? { t: c.t, seq, i } : null;
    case 'reroll': case 'skip': case 'close': return seq >= 0 ? { t: c.t, seq } : null;
    case 'ping': return typeof c.x === 'number' && typeof c.z === 'number' && Math.abs(c.x) <= 128 && Math.abs(c.z) <= 128 ? { t: 'ping', x: c.x, z: c.z, kind: int(c.kind, 0, 9, 0) } : null;
    default: return null;
  }
}
