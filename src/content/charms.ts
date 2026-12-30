/** Charms: small things tied to a bow. Drafted 1 of 3. `v` holds the numbers used by both sim/mods.ts and the description. */
import type { L } from '@/core/i18n';
import type { HeroId } from '@/sim/types';
import { fill, l, num } from './text';

/** 0 paper label, 1 brass label, 2 enamel label */
export type Rarity = 0 | 1 | 2;
export type CharmTag = 'bow' | 'body' | 'tower' | 'coin' | 'ability' | 'fire' | 'frost' | 'spark' | 'smoke' | 'dash' | 'steady' | 'lamp';
export interface CharmDef {
  id: string; name: L; desc: L; rarity: Rarity;
  /** how many times it can be picked */ max: number;
  tags: CharmTag[];
  /** only offered to these figures */ heroes?: HeroId[];
  /** offered less/more often to these figures */ bias?: Partial<Record<HeroId, number>>;
  /** suggested pictogram */ icon: string;
  v: Record<string, number>;
}
export const RARITY_NAME: Record<Rarity, L> = { 0: l('Common', 'Vanlig'), 1: l('Uncommon', 'Uvanlig'), 2: l('Rare', 'Sjelden') };
/** Placeholders: `{x}` prints v.x, `{x%}` prints it as a percentage. */
const C = (id: string, rarity: Rarity, max: number, icon: string, tags: CharmTag[], name: L, desc: L, v: Record<string, number>, extra: Partial<CharmDef> = {}): CharmDef => {
  const vars: Record<string, L> = {}; for (const k in v) vars[k] = num(v[k]);
  const p = (s: string): string => s.replace(/\{(\w+)%\}/g, (_, k: string) => `${Math.round(Math.abs(v[k]) * 100)} %`);
  return { id, name, rarity, max, tags, icon, v, desc: fill({ en: p(desc.en), no: p(desc.no) }, vars), ...extra };
};
const LIST: CharmDef[] = [
  // ---- common: paper labels ----
  C('waxstring', 0, 5, 'string', ['bow'], l('Waxed String', 'Vokset streng'), l('Shoots {rate%} faster.', 'Skyter {rate%} raskere.'), { rate: 0.13 }),
  C('brasstip', 0, 5, 'arrowhead', ['bow'], l('Brass Tips', 'Messingspisser'), l('{dmg%} more bow damage.', '{dmg%} mer skade med buen.'), { dmg: 0.17 }),
  C('longgrain', 0, 3, 'grain', ['bow'], l('Long Grain', 'Lange årer'), l('{range%} longer reach.', '{range%} lengre rekkevidde.'), { range: 0.13 }),
  C('feltsoles', 0, 3, 'shoe', ['body'], l('Felt Soles', 'Filtsåler'), l('Walk {speed%} faster. Quietly.', 'Går {speed%} raskere. Stille.'), { speed: 0.1 }),
  C('hardwood', 0, 4, 'log', ['body'], l('Hardwood', 'Hardved'), l('{hp} more health, and wounds close a little faster.', '{hp} mer helse, og sårene gror litt fortere.'), { hp: 30, regen: 1.2 }),
  C('sharpeye', 0, 4, 'eye', ['bow'], l('Sharp Eye', 'Skarpt øye'), l('{crit%} better odds of a telling hit.', '{crit%} større sjanse for et kritisk treff.'), { crit: 0.09 }),
  C('thimblehelm', 0, 3, 'thimble', ['body'], l('Thimble Helmet', 'Fingerbølhjelm'), l('Take {taken%} less damage.', 'Tar {taken%} mindre skade.'), { taken: 0.15 }),
  C('deeppockets', 0, 3, 'pocket', ['coin'], l('Deep Pockets', 'Dype lommer'), l('Coins come from {pickup%} further away and are worth {coin%} more.', 'Mynter kommer fra {pickup%} lenger unna og er verdt {coin%} mer.'), { pickup: 0.45, coin: 0.08 }),
  C('whetstone', 0, 2, 'whetstone', ['bow'], l('Whetstone', 'Bryne'), l('Shots ignore {ap} points of armour.', 'Skudd ignorerer {ap} poeng panser.'), { ap: 5, dmg: 0.06 }, { bias: { tinn: 0.4 } }),
  C('quickfingers', 0, 3, 'hand', ['ability'], l('Quick Fingers', 'Kvikke fingre'), l('The first ability is ready {q%} sooner.', 'Første evne er klar {q%} raskere.'), { q: 0.16 }),
  C('coldthread', 0, 2, 'snowflake', ['bow', 'frost'], l('Cold Thread', 'Kald tråd'), l('Shots slow pests by {slow%} for a moment.', 'Skudd bremser skadedyr med {slow%} en liten stund.'), { slow: 0.16, dur: 1.4 }),
  C('sulphurtip', 0, 3, 'match', ['bow', 'fire'], l('Sulphur Tips', 'Svovelspisser'), l('Shots leave a burn of {burn} damage per second.', 'Skudd gir en brann på {burn} skade i sekundet.'), { burn: 4, dur: 3 }, { bias: { flint: 1.6 } }),
  C('pocketwatch', 0, 3, 'watch', ['ability'], l('Pocket Watch', 'Lommeur'), l('The great ability charges {ult%} faster.', 'Den store evnen lades {ult%} raskere.'), { ult: 0.22 }),
  C('springheel', 0, 3, 'spring', ['dash'], l('Spring Heels', 'Fjærhæler'), l('Dash again {dash%} sooner.', 'Kan rulle igjen {dash%} raskere.'), { dash: 0.2, speed: 0.03 }),
  C('nightcap', 0, 2, 'moon', ['bow'], l('Nightcap', 'Nattlue'), l('{dmg%} more damage from dusk until dawn.', '{dmg%} mer skade fra skumring til daggry.'), { dmg: 0.28 }),
  C('thrift', 0, 2, 'button', ['coin', 'tower'], l('Thrift', 'Nøysomhet'), l('Towers cost the whole team {cost%} less.', 'Tårn koster hele laget {cost%} mindre.'), { cost: 0.06 }),
  C('sewingkit', 0, 2, 'needle', ['tower'], l('Sewing Kit', 'Syskrin'), l('Barricades and soldiers have {hp%} more health.', 'Sperringer og soldater har {hp%} mer helse.'), { hp: 0.35 }),
  // ---- uncommon: brass labels ----
  C('splitquill', 1, 2, 'feather', ['bow'], l('Split Quill', 'Delt fjær'), l('One more arrow per shot, for {mul%} damage.', 'Én pil til per skudd, med {mul%} skade.'), { mul: 0.55 }),
  C('ricochet', 1, 3, 'bounce', ['bow'], l('Ricochet Button', 'Sprettknapp'), l('Shots bounce on to one more pest for {mul%} damage.', 'Skudd spretter videre til ett skadedyr til med {mul%} skade.'), { mul: 0.65 }),
  C('lavendersachet', 1, 2, 'lavender', ['dash', 'smoke'], l('Lavender Sachet', 'Lavendelpose'), l('Dashing leaves a cloud of lavender smoke.', 'Rulling etterlater en sky av lavendelrøyk.'), { mul: 0.8, dur: 4, r: 2.4 }),
  C('steadyhand', 1, 2, 'pin', ['steady', 'bow'], l('Steady Hand', 'Stø hånd'), l('While standing still, shots pass through {pierce} more pests and hit {dmg%} harder.', 'Når du står stille, går skudd gjennom {pierce} skadedyr til og treffer {dmg%} hardere.'), { pierce: 2, dmg: 0.2 }),
  C('baton', 1, 3, 'baton', ['tower'], l("Conductor's Baton", 'Taktstokk'), l('Towers within {r} steps of you work {rate%} faster.', 'Tårn innen {r} skritt fra deg jobber {rate%} raskere.'), { r: 7, rate: 0.2 }),
  C('thorncoat', 1, 2, 'thorn', ['body'], l('Thorn Coat', 'Tornefrakk'), l('Pests that bite you take {dmg} damage and think again.', 'Skadedyr som biter deg, tar {dmg} skade og tenker seg om.'), { dmg: 40, hp: 15 }),
  C('hotpennies', 1, 2, 'coin', ['coin', 'fire'], l('Hot Pennies', 'Glohete skillinger'), l('Every coin you pick up flings a spark at the nearest pest for {mul%} damage.', 'Hver mynt du plukker opp, kaster en gnist på nærmeste skadedyr med {mul%} skade.'), { mul: 0.9, r: 9 }),
  C('firstimpression', 1, 2, 'stamp', ['bow'], l('First Impression', 'Førsteinntrykk'), l('{dmg%} more damage to pests that are still unhurt.', '{dmg%} mer skade på skadedyr som ennå er uskadd.'), { dmg: 0.75 }),
  C('collector', 1, 2, 'cabinet', ['coin', 'bow'], l('Collector', 'Samler'), l('1 % more bow damage for every {per} coins the team is holding, up to {cap%}.', '1 % mer skade for hver {per}. mynt laget har spart, opptil {cap%}.'), { per: 10, cap: 0.3 }),
  C('lampkeeper', 1, 1, 'lamp', ['lamp', 'bow'], l('Lampkeeper', 'Lampepasser'), l('Shoot {rate%} faster within {r} steps of the Lamp. It mends by {heal} after every wave.', 'Skyter {rate%} raskere innen {r} skritt fra Lampen. Den lappes med {heal} etter hver bølge.'), { rate: 0.35, r: 11, heal: 4 }),
  C('woolsocks', 1, 2, 'sock', ['spark', 'body'], l('Woollen Socks', 'Ullsokker'), l('Walking builds up a charge. Every {dist} steps, your next hit throws lightning at {n} pests.', 'Du lades opp når du går. Etter {dist} skritt kaster neste treff lyn på {n} skadedyr.'), { dist: 9, n: 4, mul: 1.6 }),
  C('pinningneedle', 1, 2, 'pinned', ['bow'], l('Pinning Needle', 'Preparernål'), l('Pests below {hp%} health are pinned at once. Not the very large ones.', 'Skadedyr under {hp%} helse nåles fast med en gang. Ikke de aller største.'), { hp: 0.13 }),
  C('restless', 1, 1, 'metronome', ['bow', 'dash'], l('Restless', 'Rastløs'), l('Shoot {rate%} faster while walking. Standing still no longer helps.', 'Skyter {rate%} raskere mens du går. Å stå stille hjelper ikke lenger.'), { rate: 0.45 }),
  C('afterdash', 1, 2, 'wind', ['dash', 'bow'], l('Second Wind', 'Ny giv'), l('After a dash, shoot {rate%} faster for {dur} seconds.', 'Etter en rulling skyter du {rate%} raskere i {dur} sekunder.'), { rate: 0.6, dur: 1.8 }),
  C('masterkey', 1, 1, 'key', ['tower', 'ability'], l('Master Key', 'Hovednøkkel'), l('Your first ability overwinds towers within {r} steps: {rate%} faster for {dur} seconds.', 'Første evne trekker opp tårn innen {r} skritt: {rate%} raskere i {dur} sekunder.'), { r: 10, rate: 0.6, dur: 5 }),
  // ---- rare: enamel labels ----
  C('lastmatch', 2, 1, 'match', ['body', 'fire'], l('Last Match', 'Siste fyrstikk'), l('Once per wave, falling over sets off an explosion and puts you back on your feet.', 'Én gang per bølge utløser et fall en eksplosjon, og du er på beina igjen.'), { r: 6, mul: 9, hp: 0.4 }),
  C('sparehands', 2, 2, 'hands', ['bow'], l('Spare Pair of Hands', 'Et ekstra par hender'), l('Every {every}th shot is a volley of {n}.', 'Hvert {every}. skudd er en salve på {n}.'), { every: 4, n: 5, mul: 0.7 }),
  C('snowbead', 2, 1, 'bead', ['frost', 'bow'], l('Snow Bead', 'Snøperle'), l('Telling hits freeze pests for {dur} seconds. {crit%} better odds of one.', 'Kritiske treff fryser skadedyr i {dur} sekunder. {crit%} større sjanse for et.'), { dur: 1, crit: 0.12, icd: 4 }),
  C('fulldraw', 2, 1, 'bow', ['steady', 'bow'], l('Full Draw', 'Fullt drag'), l('Stand still for {t} seconds and the next arrow does {mul} times the damage, through everything.', 'Stå stille i {t} sekunder, så gjør neste pil {mul} ganger skaden, tvers gjennom alt.'), { t: 1.6, mul: 5 }),
  C('papercrane', 2, 2, 'crane', ['bow'], l('Paper Crane', 'Papirtrane'), l('A folded crane shoots along with you, at pests you are not looking at.', 'En brettet trane skyter sammen med deg, på skadedyr du ikke ser på.'), { period: 0.8, mul: 0.75, range: 13 }),
  C('gilder', 2, 1, 'gold', ['coin'], l('Gilder', 'Forgyller'), l('One pest in {odds} you fell drops a large coin.', 'Ett av {odds} skadedyr du feller, slipper en stor mynt.'), { odds: 9, value: 9 }),
  C('echo', 2, 1, 'echo', ['ability'], l('Echo', 'Ekko'), l('Your first ability happens again, {mul%} as strong.', 'Første evne skjer én gang til, {mul%} så sterk.'), { mul: 0.6, delay: 0.9 }),
  C('encore', 2, 1, 'curtain', ['ability'], l('Encore', 'Ekstranummer'), l('After the great ability, {left%} of the charge is still there.', 'Etter den store evnen er {left%} av ladningen igjen.'), { left: 0.4 }),
  C('bigbuttons', 2, 2, 'button', ['bow'], l('Big Buttons', 'Store knapper'), l('Shots burst on impact, for {mul%} damage to everything close by.', 'Skudd sprenges når de treffer, med {mul%} skade på alt i nærheten.'), { mul: 0.4, r: 1.7 }),
  C('grandfatherclock', 2, 1, 'clock', ['tower'], l('Grandfather Clock', 'Bestefarsklokke'), l('Every tower works {rate%} faster, always. One of these per household.', 'Alle tårn jobber {rate%} raskere, alltid. Én slik per husstand.'), { rate: 0.15 }),
];
export const CHARMS: Record<string, CharmDef> = Object.fromEntries(LIST.map((c) => [c.id, c]));
export const CHARM_IDS: string[] = LIST.map((c) => c.id);
export const charmCount = (charms: readonly string[], id: string): number => { let n = 0; for (const c of charms) if (c === id) n++; return n; };
/** Draft odds per rarity by round; later drafts are kinder. `luck` from the workbench. */
export const rarityOdds = (round: number, luck = 0): [number, number, number] => { const rare = Math.min(0.3, 0.06 + round * 0.03) * (1 + luck), unc = Math.min(0.5, 0.28 + round * 0.04) * (1 + luck * 0.5); return [Math.max(0.1, 1 - rare - unc), unc, rare]; };
/** Unique charms with their stack counts, rarest first — for the pause screen. */
export function charmStacks(charms: readonly string[]): { def: CharmDef; n: number }[] {
  const m = new Map<string, number>(); for (const c of charms) if (CHARMS[c]) m.set(c, (m.get(c) ?? 0) + 1);
  return [...m].map(([id, n]) => ({ def: CHARMS[id], n })).sort((a, b) => b.def.rarity - a.def.rarity || b.n - a.n);
}
