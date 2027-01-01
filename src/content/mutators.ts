/** House rules for the Island of the day and the Island of the week: two at a time (docs/round4/growth.md 12). */
import type { L } from '@/core/i18n';
import { TOWER_IDS, type HeroId, type LevelId, type PlayerSetup } from '@/sim/types';
import { Rng, hashStr } from '@/core/rng';
import { dailyHand } from './hand';
import { heroesBuilt } from './heroes';
import { fill, l } from './text';
import { TOWERS } from './towers';

export interface MutatorMods {
  hp: number; count: number; speed: number; armour: number; bounty: number; scale: number;
  heroDmg: number; heroSpeed: number; heroRate: number; towerDmg: number; towerCost: number;
  /** every tower makes the next this much dearer */ inflation: number;
  lampHp: number; draftEvery: number; /** the day starts here */ dayStart: number;
  /** extra share of flyers */ moths: number; /** extra share of thieves */ thieves: number; elite: number; sell: number; buildTime: number;
  /** on what reactions do */ react: number; /** on how long a mark stays */ markT: number; /** on the rest of a, b and c; the great ability charges as always */ cd: number;
}
export const NO_MODS: MutatorMods = { hp: 1, count: 1, speed: 1, armour: 0, bounty: 1, scale: 1, heroDmg: 1, heroSpeed: 1, heroRate: 1, towerDmg: 1, towerCost: 1, inflation: 0, lampHp: 1, draftEvery: 0, dayStart: 0, moths: 0, thieves: 0, elite: 0, sell: 0, buildTime: 1, react: 1, markT: 1, cd: 1 };
export interface MutatorDef { id: string; name: L; desc: L; /** makes it harder (1), easier (-1) or just odd (0) */ mood: -1 | 0 | 1; m: Partial<MutatorMods>; not?: string[] }
const sun = TOWERS.lens.name;
const LIST: MutatorDef[] = [
  { id: 'haste', name: l('Late for Supper', 'Sent ute til kvelds'), desc: l('Monsters are a third faster and a fifth weaker.', 'Monstrene er en tredel raskere og en femdel svakere.'), mood: 1, m: { speed: 1.32, hp: 0.8 } },
  { id: 'thickshell', name: l('Stolen Armour', 'Stjålne rustninger'), desc: l('Every monster has a little extra armour. Coins are worth more.', 'Alle monstre har litt ekstra panser. Myntene er mer verdt.'), mood: 1, m: { armour: 4, bounty: 1.15 } },
  { id: 'longnight', name: l('The Long Night', 'Den lange natta'), desc: fill(l('It is already dark. {lens} gives little, but monsters pay better.', 'Det er allerede mørkt. {lens} gir lite, men monstrene betaler bedre.'), { lens: sun }), mood: 0, m: { dayStart: 0.66, bounty: 1.2 } },
  { id: 'cheapbrass', name: l('Masons in a Good Mood', 'Murere i godt humør'), desc: l('Towers cost a fifth less. Nobody wants them back.', 'Tårn koster en femdel mindre. Ingen vil ha dem tilbake.'), mood: -1, m: { towerCost: 0.8, sell: -0.45 } },
  { id: 'openwindow', name: l('Good Flying Weather', 'Flyvær'), desc: l('Every wave has something in the air.', 'Hver bølge har noe i lufta.'), mood: 1, m: { moths: 0.3 } },
  { id: 'lightfingers', name: l("Thieves' Night", 'Tyvenatt'), desc: l('Every wave brings thieves. Coins are worth more, for as long as you have them.', 'Hver bølge har med seg tyver. Myntene er mer verdt, så lenge du har dem.'), mood: 1, m: { thieves: 0.22, bounty: 1.2 } },
  { id: 'thinglass', name: l('Thin Flame', 'Tynn flamme'), desc: l('The Hearth has half its health. Coins are worth more.', 'Stjerneilden har halv helse. Myntene er mer verdt.'), mood: 1, m: { lampHp: 0.5, bounty: 1.25 } },
  { id: 'magnifier', name: l('Giants', 'Kjemper'), desc: l('Half as many monsters, all of them far too large.', 'Halvparten så mange monstre, og alle er altfor store.'), mood: 0, m: { count: 0.52, hp: 2, scale: 1.35, bounty: 1.95, speed: 0.92 }, not: ['fullhouse'] },
  { id: 'fullhouse', name: l('The Whole Family', 'Hele slekta'), desc: l('Far more monsters, each of them rather frail.', 'Langt flere monstre, alle nokså skrøpelige.'), mood: 0, m: { count: 1.75, hp: 0.6, bounty: 0.6, scale: 0.88 }, not: ['magnifier'] },
  { id: 'generous', name: l('Generous Stars', 'Rause stjerner'), desc: l('A blessing after every wave.', 'En velsignelse etter hver bølge.'), mood: -1, m: { draftEvery: 1 } },
  { id: 'inflation', name: l('Short of Stone', 'Lite stein'), desc: l('Every tower makes the next one dearer. Coins are worth a good deal more.', 'Hvert tårn gjør det neste dyrere. Myntene er mye mer verdt.'), mood: 0, m: { inflation: 0.05, bounty: 1.35 } },
  { id: 'waxedfloor', name: l('Light Air', 'Lett luft'), desc: l('Everybody moves faster. You most of all.', 'Alle beveger seg raskere. Du mest av alle.'), mood: 0, m: { heroSpeed: 1.28, speed: 1.12 } },
  { id: 'dampstrings', name: l('Heavy Arms', 'Tunge armer'), desc: l('Wardens are a third weaker, towers a fifth stronger.', 'Vokterne er en tredel svakere, tårnene en femdel sterkere.'), mood: 0, m: { heroDmg: 0.67, towerDmg: 1.2 }, not: ['solo'] },
  { id: 'solo', name: l("The Wardens' Day", 'Vokternes dag'), desc: l('Wardens are half again as strong, towers a quarter weaker.', 'Vokterne er halvannen gang så sterke, tårnene en firedel svakere.'), mood: 0, m: { heroDmg: 1.55, towerDmg: 0.75 }, not: ['dampstrings'] },
  { id: 'fineyear', name: l('Year of Crowns', 'Kroneår'), desc: l('Crowned monsters everywhere. Somebody has been generous with the gold.', 'Kronede monstre overalt. Noen har vært rause med gullet.'), mood: 1, m: { elite: 0.3 } },
  { id: 'nobreaks', name: l('No Time for Tea', 'Ikke tid til te'), desc: l('Half as long between waves.', 'Halvparten så lang tid mellom bølgene.'), mood: 1, m: { buildTime: 0.5 } },
  { id: 'chargedair', name: l('Charged Air', 'Ladet luft'), desc: l('Reactions hit twice as hard, and marks last twice as long.', 'Reaksjoner slår dobbelt så hardt, og merker varer dobbelt så lenge.'), mood: 0, m: { react: 2, markT: 2 } },
  { id: 'quickwits', name: l('Well Rested', 'Uthvilt'), desc: l('Your quick abilities are ready in half the time. Monsters have slept well too, and have more health.', 'De raske evnene dine er klare på halve tida. Monstrene har også sovet godt, og har mer helse.'), mood: 0, m: { cd: 0.5, hp: 1.18 } },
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
/** The Island of the day for a date string such as '2026-12-30' (the caller supplies the date). Same for everyone. */
export function dailySpecimen(date: string, levels: readonly LevelId[]): { levelId: LevelId; seed: number; mutators: [string, string] } {
  const seed = hashStr(`vitrine-${date}`), r = new Rng(seed); const levelId = r.pick(levels); const a = r.pick(LIST);
  const rest = LIST.filter((m) => m.id !== a.id && !a.not?.includes(m.id) && !(m.mood === 1 && a.mood === 1)); return { levelId, seed, mutators: [a.id, r.pick(rest).id] };
}
/** The same player on the island of the day: the hand of the day, and exactly one step in all of it. An awakening is possible for a beginner too, nobody has ways or signatures, and the scores can be compared. */
export const daySeat = (p: PlayerSetup, date: string): PlayerSetup => ({ ...p, hand: dailyHand(date), craft: '1'.repeat(TOWER_IDS.length) });

// ---------- the week ----------
/** Days since 1970-01-01 of a date in the calendar, and the year a day lies in. Weeks are counted, never asked of a clock. */
const dayOf = (y: number, m: number, d: number): number => { const Y = m <= 2 ? y - 1 : y, era = Math.floor(Y / 400), yoe = Y - era * 400, doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1; return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468; };
const yearOf = (day: number): number => { let y = 1970 + Math.floor(day / 365.2425); while (dayOf(y, 1, 1) > day) y--; while (dayOf(y + 1, 1, 1) <= day) y++; return y; };
/** Monday = 0 */
const weekday = (day: number): number => (((day + 3) % 7) + 7) % 7;
const parse = (date: string): number => { const [y, m, d] = date.split('-').map(Number); return dayOf(y, m, d); };
/** the week (ISO 8601) a Thursday lies in */
const keyOf = (thursday: number): string => { const y = yearOf(thursday); return `${y}-W${String(Math.floor((thursday - dayOf(y, 1, 1)) / 7) + 1).padStart(2, '0')}`; };
const thursdayOf = (week: string): number => { const jan4 = dayOf(Number(week.slice(0, 4)), 1, 4); return jan4 - weekday(jan4) + 3 + 7 * (Number(week.slice(6)) - 1); };
/** `2026-12-30` → `2026-W53`. A week begins on Monday and belongs to the year its Thursday is in. */
export const weekOf = (date: string): string => { const d = parse(date); return keyOf(d - weekday(d) + 3); };
/** The Warden who is lent to everybody on the island of the day, open or not (heroes.md 1.3): they take turns. */
export const heroOfDay = (date: string): HeroId => { const all = heroesBuilt(); return all[parse(date) % all.length]; };
/** Days until the next one, 7 on a Monday and 1 on a Sunday. */
export const weekLeft = (date: string): number => 7 - weekday(parse(date));
/** Two rules that are no fun together, or take each other away. */
const NEVER: readonly (readonly [string, string])[] = [['dampstrings', 'solo'], ['haste', 'waxedfloor'], ['cheapbrass', 'inflation'], ['magnifier', 'fullhouse'], ['magnifier', 'fineyear'], ['thinglass', 'nobreaks']];
const clash = (a: string, b: string): boolean => NEVER.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const ofWeek = (week: string): Rng => new Rng(hashStr(`week:${week}`));
/** The Island of the week for a key such as `2027-W01`: one of these islands, never the one of the week before or after, and two rules at once. Same for everyone. Every second week draws freely; those between leave out what their neighbours have. */
export function weekSpecimen(week: string, levels: readonly LevelId[]): { levelId: LevelId; seed: number; mutators: [string, string] } {
  const t = thursdayOf(week), r = ofWeek(week), odd = Math.abs(Math.floor(t / 7)) % 2 === 1, free = (k: string): LevelId => ofWeek(k).pick(levels), near = odd ? [free(keyOf(t - 7)), free(keyOf(t + 7))] : [], open = levels.filter((id) => !near.includes(id));
  const levelId = r.pick(open.length ? open : levels), a = r.pick(LIST).id, b = r.pick(LIST.filter((m) => m.id !== a && !clash(a, m.id))).id; return { levelId, seed: hashStr(`week:${week}`), mutators: [a, b] };
}
