import { HERO_IDS, type HeroId } from '@/sim/types';

/** A row for every Warden, drawn or not: who has none yet gets `other`, so that nobody has to ask first. */
export const rows = <T>(known: Partial<Record<HeroId, T>>, other: T): Record<HeroId, T> => Object.fromEntries(HERO_IDS.map((id) => [id, known[id] ?? other])) as Record<HeroId, T>;
