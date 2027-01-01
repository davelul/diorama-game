/** The errand of the night / nattas ærend: the same arena, twists, vows and seed for everybody on that day. */
import { Rng } from '@/core/rng';
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import { heroesBuilt } from '@/content/heroes';
import { STAGE_IDS, type HeroId, type StageId } from '../types';
import { START_FIGURES } from './start';
import { VOWS, vowsOk } from './vows';

export interface Daily { date: string; stage: StageId; night: number; /** plays it with this one, whether it is open or not */ hero: HeroId; vows: string[]; seed: number; /** gold on top for the first try of the day */ gold: number; line: L }
const LINES: L[] = [l('One try is enough. You may have more.', 'Ett forsøk er nok. Du får flere.'), l('Everybody gets the same cards. Not everybody takes them.', 'Alle får de samme kortene. Ikke alle tar dem.'), l('It was somebody else’s job until this morning.', 'Det var en annens jobb fram til i dag tidlig.'), l('Please leave the arena as you found it.', 'Forlat arenaen slik du fant den.'), l('The magpie has seen the list already.', 'Skjæra har alt sett lista.')];
/** `date` as YYYY-MM-DD, in the player's own time */
export function daily(date: string): Daily {
  let k = 2166136261; for (let i = 0; i < date.length; i++) k = Math.imul(k ^ date.charCodeAt(i), 16777619); const r = new Rng(k >>> 0); r.next(); const stage = r.pick(STAGE_IDS), hero = r.next() < 0.6 ? r.pick(heroesBuilt()) : r.pick(START_FIGURES), night = r.pick([1, 2, 2, 3, 3, 4, 5]), ids = r.shuffle(VOWS.map((v) => v.id)), n = r.pick([1, 1, 2]), vows = vowsOk(ids.slice(0, n));
  return { date, stage, night, hero, vows, seed: Math.floor(r.next() * 0x7fffffff), gold: 150, line: r.pick(LINES) };
}
export const today = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
