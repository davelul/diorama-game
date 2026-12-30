/** How charms belong together, in words: which of the ones you own a new one works with, and the colour of its card. */
import type { L } from '@/core/i18n';
import type { HeroId } from '@/sim/types';
import { CHARMS, type CharmDef, type CharmTag } from '@/content';
import { S } from './strings';

/** colours of cards: b sky · r coral · y yellow · g green · p violet · n wood · s steel */
const HUE: [CharmTag, string][] = [['fire', 'r'], ['frost', 'b'], ['spark', 'y'], ['smoke', 'p'], ['lamp', 'y'], ['coin', 'y'], ['tower', 'g'], ['ability', 'p'], ['dash', 'g'], ['steady', 's'], ['body', 'n'], ['bow', 'b']];
export const charmHue = (c: CharmDef): string => HUE.find(([k]) => c.tags.includes(k))?.[1] ?? 'b';
const SPECIAL: CharmTag[] = ['fire', 'frost', 'spark', 'smoke', 'dash', 'steady', 'ability', 'tower', 'coin', 'lamp'];
export function partners(id: string, own: readonly string[], _hero?: HeroId): { with: string; text: L }[] {
  const c = CHARMS[id]; if (!c) return []; const out: { with: string; text: L }[] = [];
  for (const o of new Set(own)) { const d = CHARMS[o]; if (!d || o === id) continue; const both = SPECIAL.find((k) => c.tags.includes(k) && d.tags.includes(k)); if (both) out.push({ with: o, text: { en: S.draft.pal.en.replace('{name}', d.name.en), no: S.draft.pal.no.replace('{name}', d.name.no) } }); }
  return out;
}
