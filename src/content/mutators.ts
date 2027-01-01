/** House rules for the Daily Specimen. Two per day. */
import type { L } from '@/core/i18n';
import type { LevelId } from '@/sim/types';
import { Rng, hashStr } from '@/core/rng';
import { l } from './text';

export interface MutatorMods {
  hp: number; count: number; speed: number; armour: number; bounty: number; scale: number;
  heroDmg: number; heroSpeed: number; heroRate: number; towerDmg: number; towerCost: number;
  /** every tower makes the next this much dearer */ inflation: number;
  lampHp: number; draftEvery: number; /** the day starts here */ dayStart: number;
  /** extra share of flyers */ moths: number; /** extra share of thieves */ thieves: number; elite: number; sell: number; buildTime: number;
  /** on what reactions do */ react: number; /** on how long a mark stays */ markT: number; /** on the rest of every ability */ cd: number;
}
export const NO_MODS: MutatorMods = { hp: 1, count: 1, speed: 1, armour: 0, bounty: 1, scale: 1, heroDmg: 1, heroSpeed: 1, heroRate: 1, towerDmg: 1, towerCost: 1, inflation: 0, lampHp: 1, draftEvery: 0, dayStart: 0, moths: 0, thieves: 0, elite: 0, sell: 0, buildTime: 1, react: 1, markT: 1, cd: 1 };
export interface MutatorDef { id: string; name: L; desc: L; /** makes it harder (1), easier (-1) or just odd (0) */ mood: -1 | 0 | 1; m: Partial<MutatorMods>; not?: string[] }
const LIST: MutatorDef[] = [
  { id: 'haste', name: l('Late for Dinner', 'Sent ute til middag'), desc: l('Pests are a third faster and a fifth weaker.', 'Skadedyrene er en tredel raskere og en femdel svakere.'), mood: 1, m: { speed: 1.32, hp: 0.8 } },
  { id: 'thickshell', name: l('Double Varnish', 'To strøk lakk'), desc: l('Every pest has a little extra armour. Coins are worth more.', 'Alle skadedyr har litt ekstra panser. Myntene er mer verdt.'), mood: 1, m: { armour: 4, bounty: 1.15 } },
  { id: 'longnight', name: l('The Long Night', 'Den lange natta'), desc: l('It is already dark. Burning Glasses sulk, pests pay better.', 'Det er allerede mørkt. Brennglassene furter, men skadedyrene betaler bedre.'), mood: 0, m: { dayStart: 0.66, bounty: 1.2 } },
  { id: 'cheapbrass', name: l('Brass Sale', 'Messingsalg'), desc: l('Towers cost a fifth less. Nobody wants them back.', 'Tårn koster en femdel mindre. Ingen vil ha dem tilbake.'), mood: -1, m: { towerCost: 0.8, sell: -0.45 } },
  { id: 'openwindow', name: l('Open Window', 'Åpent vindu'), desc: l('Somebody left it open. Every wave brings moths.', 'Noen har glemt å lukke det. Hver bølge har med seg møll.'), mood: 1, m: { moths: 0.3 } },
  { id: 'lightfingers', name: l('Light Fingers', 'Lange fingre'), desc: l('Every wave brings thieves. Coins are worth more, while you still have them.', 'Hver bølge har med seg tyver. Myntene er mer verdt, så lenge du har dem.'), mood: 1, m: { thieves: 0.22, bounty: 1.2 } },
  { id: 'thinglass', name: l('Thin Glass', 'Tynt glass'), desc: l('The Lamp has half its health. Coins are worth more.', 'Lampen har halv helse. Myntene er mer verdt.'), mood: 1, m: { lampHp: 0.5, bounty: 1.25 } },
  { id: 'magnifier', name: l('Magnifying Glass', 'Forstørrelsesglass'), desc: l('Half as many pests, all of them far too large.', 'Halvparten så mange skadedyr, og alle er altfor store.'), mood: 0, m: { count: 0.52, hp: 2, scale: 1.35, bounty: 1.95, speed: 0.92 }, not: ['fullhouse'] },
  { id: 'fullhouse', name: l('Full House', 'Fullt hus'), desc: l('Far more pests, each of them rather frail.', 'Langt flere skadedyr, alle nokså skrøpelige.'), mood: 0, m: { count: 1.75, hp: 0.6, bounty: 0.6, scale: 0.88 }, not: ['magnifier'] },
  { id: 'generous', name: l('Generous Drawer', 'Raus skuff'), desc: l('A charm after every second wave.', 'En amulett etter annenhver bølge.'), mood: -1, m: { draftEvery: 2 } },
  { id: 'inflation', name: l('Inflation', 'Inflasjon'), desc: l('Every tower makes the next one dearer. Coins are worth a good deal more.', 'Hvert tårn gjør det neste dyrere. Myntene er mye mer verdt.'), mood: 0, m: { inflation: 0.05, bounty: 1.35 } },
  { id: 'waxedfloor', name: l('Waxed Floor', 'Nybonet gulv'), desc: l('Everyone moves faster. You most of all.', 'Alle beveger seg raskere. Du mest av alle.'), mood: 0, m: { heroSpeed: 1.28, speed: 1.12 } },
  { id: 'dampstrings', name: l('Damp Strings', 'Fuktige strenger'), desc: l('Figures are a third weaker, towers a fifth stronger.', 'Figurene er en tredel svakere, tårnene en femdel sterkere.'), mood: 0, m: { heroDmg: 0.67, towerDmg: 1.2 }, not: ['solo'] },
  { id: 'solo', name: l('Leading Role', 'Hovedrollen'), desc: l('Figures are half again as strong, towers a quarter weaker.', 'Figurene er halvannen gang så sterke, tårnene en firedel svakere.'), mood: 0, m: { heroDmg: 1.55, towerDmg: 0.75 }, not: ['dampstrings'] },
  { id: 'fineyear', name: l('A Fine Year', 'Et godt år'), desc: l('Fine specimens everywhere. They are larger, tougher and worth pinning.', 'Praktfulle eksemplarer overalt. De er større, seigere og vel verdt en nål.'), mood: 1, m: { elite: 0.3 } },
  { id: 'nobreaks', name: l('No Coffee Break', 'Ingen kaffepause'), desc: l('Half as long between waves.', 'Halvparten så lang tid mellom bølgene.'), mood: 1, m: { buildTime: 0.5 } },
];
export const MUTATORS: Record<string, MutatorDef> = Object.fromEntries(LIST.map((m) => [m.id, m]));
export const MUTATOR_IDS = LIST.map((m) => m.id);
export function mutatorMods(ids: readonly string[]): MutatorMods {
  const o: MutatorMods = { ...NO_MODS };
  for (const id of ids) {
    const m = MUTATORS[id]?.m; if (!m) continue;
    for (const k of Object.keys(m) as (keyof MutatorMods)[]) { const v = m[k]!; if (k === 'armour' || k === 'inflation' || k === 'moths' || k === 'thieves' || k === 'elite' || k === 'sell') o[k] += v; else if (k === 'dayStart' || k === 'draftEvery') o[k] = v; else o[k] *= v; }
  }
  return o;
}
/** The Daily Specimen for a date string such as '2026-12-30' (the caller supplies the date). Same for everyone. */
export function dailySpecimen(date: string, levels: readonly LevelId[]): { levelId: LevelId; seed: number; mutators: [string, string] } {
  const seed = hashStr(`vitrine-${date}`), r = new Rng(seed); const levelId = r.pick(levels); const a = r.pick(LIST);
  const rest = LIST.filter((m) => m.id !== a.id && !a.not?.includes(m.id) && !(m.mood === 1 && a.mood === 1)); return { levelId, seed, mutators: [a.id, r.pick(rest).id] };
}
