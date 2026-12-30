/** Registry of the arenas; lazy, so a broken one never takes the game down. */
import type { ArtBuilder, StageDef } from './types';
import type { StageId } from '../types';
const defs = import.meta.glob<{ stage: StageDef }>('./*/def.ts'), arts = import.meta.glob<{ buildArt: ArtBuilder }>('./*/art.ts');
export const hasStage = (id: StageId): boolean => `./${id}/def.ts` in defs && `./${id}/art.ts` in arts;
export async function loadStage(id: StageId): Promise<StageDef> { const f = defs[`./${id}/def.ts`]; if (!f) throw new Error(`No arena ${id}`); return (await f()).stage; }
export async function loadStageArt(id: StageId): Promise<ArtBuilder> { const f = arts[`./${id}/art.ts`]; if (!f) throw new Error(`No art for arena ${id}`); return (await f()).buildArt; }
export type { StageDef } from './types';
