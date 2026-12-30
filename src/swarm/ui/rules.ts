/** What the menus ask of the tables of `core`, in one place: errands with their progress, what is open, the night of the day; and the words of the arenas, read once. */
import type { L } from '@/core/i18n';
import { ERRANDS, ERRANDS_BY, ERRAND_GROUPS, progress, type ErrandDef } from '../content/errands';
import { nightOpen } from '../content/nights';
import type { NightReport, SwarmProfile } from '../content/profile';
import { openStages } from '../content/unlocks';
import { STAGE_IDS, type StageId } from '../types';
import { hasStage, loadStage, type StageDef } from '../stages';
export { daily, today, type Daily } from '../content/daily';
export { STAGE_NAMES, how, openFigures, openPassives, openRelics, openStages, openWeapons } from '../content/unlocks';
export { claim } from '../content/settle';
export { ERRANDS, ERRAND_GROUPS, progress, type ErrandDef };

export type GiftKind = 'weapon' | 'passive' | 'relic' | 'figure' | 'stage' | 'night' | 'trait' | 'gold';
export const errand = (id: string): ErrandDef | null => ERRANDS_BY[id] ?? null;
export const isDone = (p: SwarmProfile, id: string): boolean => p.done.includes(id);
/** the errand that gives this */ export const errandFor = (kind: GiftKind, id: string): ErrandDef | null => ERRANDS.find((e) => e.gives.some((g) => g.kind === kind && g.id === id)) ?? null;
/** Where one goes after this night was won: the next one here; after the last one the arena that has just opened, or else the nearest that still has nights left. Null when everything is won. */
export function nextNight(p: SwarmProfile, r: Pick<NightReport, 'stage' | 'night' | 'unlocked'>): { stage: StageId; night: number } | null {
  if (r.night < nightOpen(p, r.stage)) return { stage: r.stage, night: r.night + 1 }; const left = (id: StageId): boolean => hasStage(id) && openStages(p).includes(id) && (p.nights[id] ?? 0) < 10, i = STAGE_IDS.indexOf(r.stage), fresh = r.unlocked.filter((u) => u.kind === 'stage').map((u) => u.id as StageId);
  const to = [...fresh, ...STAGE_IDS.slice(i + 1), ...STAGE_IDS.slice(0, i)].find(left); return to ? { stage: to, night: nightOpen(p, to) } : null;
}
/** counted in seconds: written as minutes */ export const inTime = (e: ErrandDef): boolean => e.how === 'best' && e.goal >= 120 && e.goal % 30 === 0 && /minut/i.test(e.desc.no);

/** null = nobody has built it yet */
const defs = new Map<StageId, StageDef>(); let reading: Promise<void> | null = null; export const stageDef = (id: StageId): StageDef | null => defs.get(id) ?? null;
export const readStages = (): Promise<void> => (reading ??= Promise.all(STAGE_IDS.map(async (id) => { try { defs.set(id, await loadStage(id)); } catch { /* not built yet */ } })).then(() => undefined));
export type { L };
