/** Registry. Levels are lazy so a broken one never takes the game down. */
import type { LevelId } from '@/sim/types';
import type { ArtBuilder, LevelDef } from './types';
import { completeGates } from '@/kit/gates/plan';

const defs = import.meta.glob<{ def: LevelDef }>('./*/def.ts');
const arts = import.meta.glob<{ buildArt: ArtBuilder }>('./*/art.ts');
export const LEVEL_ORDER: LevelId[] = ['cove', 'mill', 'stave', 'aurora', 'garden', 'temple', 'oasis', 'raincity', 'forge', 'aquarium', 'clouds', 'workshop'];
export const hasLevel = (id: LevelId): boolean => `./${id}/def.ts` in defs;
export async function loadDef(id: LevelId): Promise<LevelDef> { const f = defs[`./${id}/def.ts`]; if (!f) throw new Error(`No level ${id}`); return completeGates((await f()).def); }
export async function loadArt(id: LevelId): Promise<ArtBuilder> { const f = arts[`./${id}/art.ts`]; if (!f) throw new Error(`No art ${id}`); return (await f()).buildArt; }
