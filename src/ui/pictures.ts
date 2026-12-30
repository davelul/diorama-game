/** Painted portraits, when somebody has delivered them; otherwise the ink drawings. One place, so screens never have to ask. */
import type { EnemyId, HeroId } from '@/sim/types';
import { heroIcon } from './icons';
import { pestArt } from './pests-art';

export type HeroPic = 'face' | 'cutin';
const HERO: Partial<Record<`${HeroId}:${HeroPic}`, string>> = {}, PEST: Partial<Record<EnemyId, string>> = {};
/** Other modules hand their pictures in here (URL or data URI). */
export const setHeroPic = (id: HeroId, kind: HeroPic, url: string): void => { HERO[`${id}:${kind}`] = url; };
export const setPestPic = (id: EnemyId, url: string): void => { PEST[id] = url; };
const img = (url: string, cls: string): string => `<img class="${cls}" src="${url}" alt="" draggable="false">`;
export const heroPic = (id: HeroId, kind: HeroPic = 'face'): string => { const u = HERO[`${id}:${kind}`]; return u ? img(u, `pic pic-${kind}`) : heroIcon(id, 'big'); };
export const pestPic = (id: EnemyId): string => { const u = PEST[id]; return u ? img(u, 'pic pic-pest') : pestArt(id); };
