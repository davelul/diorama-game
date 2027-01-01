/** What tells of the sky: the badges wing and ground, the horn. Empty until they are drawn. */
import type { Tower } from '@/sim/types';

export const art = {} as const;
export const tint: Record<string, string> = {};
/** Wing or ground: what this tower reaches. Used by the ring, the hand, the map, the books and the room alike, so that it looks the same everywhere. '' = nothing to show. */
export const airBadge = (_tower: Pick<Tower, 'type' | 'branch' | 'level'>): string => '';
