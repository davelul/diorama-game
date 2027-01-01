/** Level 12, the same three for everybody: what the dash is for. And how a form and a talent are written down: their numbers never grow, so they are put into the words once, while the tables load. */
import type { L } from '@/core/i18n';
import type { ElementId } from '@/sim/types';
import type { FormDef, TalentDef } from './def';
import { fill, l } from '../text';

/** {x} prints v.x, {x%} prints it as a percentage. */
function told(t: L, v: Readonly<Record<string, number>>): L { const p = (s: string): string => s.replace(/\{(\w+)%\}/g, (_, k: string) => `${Math.round(Math.abs(v[k]) * 100)} %`); return fill({ en: p(t.en), no: p(t.no) }, v); }
export const form = (id: string, name: L, desc: L, v: Readonly<Record<string, number>>, element?: ElementId): FormDef => ({ id, name, desc: told(desc, v), v, ...(element ? { element } : {}) });
export const talent = (id: string, level: TalentDef['level'], name: L, desc: L, v: Readonly<Record<string, number>>): TalentDef => ({ id, level, name, desc: told(desc, v), v });

export const dash12: readonly TalentDef[] = [
  talent('dash12a', 12, l('Long Stride', 'Lange steg'), l('Dashes go a third further.', 'Bykset går en tredel lenger.'), { dist: 1 / 3 }),
  talent('dash12b', 12, l('Two Breaths', 'To pust'), l('Two dashes in store, but each takes a fifth longer to come back.', 'To byks på lager, men hvert av dem bruker en femdel lenger tid på å komme tilbake.'), { n: 2, cd: 0.2 }),
  talent('dash12c', 12, l('Open Hands', 'Åpne hender'), l('A dash picks up every coin within {r} steps and shakes the nearest tower loose.', 'Et byks plukker opp alle mynter innen {r} skritt og løsner det nærmeste tårnet.'), { r: 4, tower: 3 }),
];
