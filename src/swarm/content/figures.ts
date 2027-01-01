/** The six figures as they are at night: health, pace, the weapon in their hands, what is special about them, and what practice teaches them. Names and portraits: src/content/heroes.ts. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import type { HeroId, HeroStats, WeaponId } from '../types';
import { perHero } from '@/content/standins';

export interface TraitDef { id: string; name: L; desc: L; /** level of mastery that teaches it */ at: 5 | 12; stats?(st: HeroStats): void; hp?: number }
export interface FigureDef {
  id: HeroId; weapon: WeaponId; hp: number; speed: number; /** what the figure is, whatever it wears */ trait: L; /** one is worn at a time: kit.trait 1 or 2, 0 = none */ traits: [TraitDef, TraitDef];
  ult: { name: L; desc: L }; /** plain differences from the others, at this level of the night */ stats(st: HeroStats, level: number): void;
}
export const FIGURES: Record<HeroId, FigureDef> = perHero<FigureDef>({
  linnea: { id: 'linnea', weapon: 'longbow', hp: 100, speed: 6.2, stats: (st, n) => { st.crit += Math.min(0.4, n * 0.01); },
    trait: l('One per cent more telling hits for every level of the night, up to forty.', 'Én prosent flere kritiske treff for hvert nivå natta gir, opptil førti.'),
    ult: { name: l('The Wild Hunt', 'Oskoreia'), desc: l('Carved stags cross the picture in a row. They do not swerve.', 'Utskårne hjorter krysser bildet på rekke. De svinger ikke unna.') },
    traits: [
      { id: 'linnea1', at: 5, name: l('Long Sight', 'Langsynt'), desc: l('Whatever is more than eight steps away takes 25 % more damage.', 'Alt som er mer enn åtte skritt unna, tar 25 % mer skade.') },
      { id: 'linnea2', at: 12, name: l('Light Feet', 'Lett på foten'), desc: l('Every dash is followed by two seconds in which all weapons work 50 % faster.', 'Hver rulle følges av to sekunder der alle våpen jobber 50 % raskere.') }] },
  saga: { id: 'saga', weapon: 'opener', hp: 120, speed: 6.2, stats: (st, n) => { st.armour += 1 + Math.floor(n / 6); },
    trait: l('More health than the others. One armour from the start, and one more for every six levels.', 'Mer helse enn de andre. Én rustning fra starten, og én til for hvert sjette nivå.'),
    ult: { name: l('Shards', 'Skår'), desc: l('Six seconds as whirling porcelain. Nothing can hurt what is already in pieces.', 'Seks sekunder som virvlende porselen. Det som alt er i biter, kan ingen skade.') },
    traits: [
      { id: 'saga1', at: 5, name: l('Mended With Gold', 'Lappet med gull'), desc: l('Every thirtieth pest she fells mends her by 4 health.', 'Hvert trettiende skadedyr hun feller, lapper henne med 4 helse.') },
      { id: 'saga2', at: 12, name: l('Fine Cracks', 'Fine sprekker'), desc: l('The less health she has left, the harder she hits: up to 50 % more damage.', 'Jo mindre helse hun har igjen, jo hardere slår hun: opptil 50 % mer skade.') }] },
  rune: { id: 'rune', weapon: 'quill', hp: 95, speed: 5.9, stats: (st, n) => { st.area += Math.min(0.4, n * 0.01); },
    trait: l('Everything he does reaches one per cent further for every level, up to forty.', 'Alt han gjør, rekker én prosent lenger for hvert nivå, opptil førti.'),
    ult: { name: l('The Last Chapter', 'Siste kapittel'), desc: l('Signs fall from the sky, one after another, where they stand thickest.', 'Tegn faller fra himmelen, ett etter ett, der de står tettest.') },
    traits: [
      { id: 'rune1', at: 5, name: l('Second Edition', 'Andre utgave'), desc: l('Two more chances every night to have the cards dealt again, and one to strike a card out.', 'To ekstra muligheter hver natt til å få kortene delt ut på nytt, og én til å stryke et kort.') },
      { id: 'rune2', at: 12, name: l('Footnotes', 'Fotnoter'), desc: l('Every twelfth pest he fells bursts, and takes its neighbours with it.', 'Hvert tolvte skadedyr han feller, sprekker og tar med seg naboene.') }] },
  flint: { id: 'flint', weapon: 'matches', hp: 112, speed: 6.6, stats: (st) => { st.ails += 0.15; },
    trait: l('What burns, spreads: when a burning pest falls, the nearest ones catch fire. All fire and poison work 15 % harder.', 'Det som brenner, sprer seg: Når et brennende skadedyr faller, tar de nærmeste fyr. All ild og gift virker 15 % hardere.'),
    ult: { name: l('Bonfire', 'Bål'), desc: l('A ring of fire that stays where he lit it.', 'En ring av ild som blir der han tente den.') },
    traits: [
      { id: 'flint1', at: 5, name: l('Short Fuse', 'Kort lunte'), desc: l('Burning pests take 20 % more damage from everything.', 'Brennende skadedyr tar 20 % mer skade av alt.') },
      { id: 'flint2', at: 12, name: l('Singed Heels', 'Svidde hæler'), desc: l('Leaves fire behind when he dashes.', 'Legger igjen ild når han ruller.') }] },
  naal: { id: 'naal', weapon: 'needle', hp: 108, speed: 6.1, stats: () => {},
    trait: l('Keepsakes count for a fifth more in her hands.', 'Tilbehør teller en femtedel mer hos henne.'),
    ult: { name: l('Patchwork', 'Lappeteppe'), desc: l('Mends and shields everybody.', 'Lapper og skjermer alle.') },
    traits: [
      { id: 'naal1', at: 5, name: l('Nothing Wasted', 'Ingenting går til spille'), desc: l('Begins the night with a keepsake of her choice.', 'Begynner natta med et tilbehør etter eget valg.') },
      { id: 'naal2', at: 12, name: l('Double Stitch', 'Dobbeltsøm'), desc: l('All mending counts for half as much again, and what is too much becomes a shield.', 'All lapping teller halvannen gang, og det som blir for mye, blir til skjold.') }] },
  tinn: { id: 'tinn', weapon: 'musket', hp: 116, speed: 5.7, stats: (st, n) => { st.amount += (n >= 20 ? 1 : 0) + (n >= 40 ? 1 : 0); },
    trait: l('One more of everything at level 20 and again at level 40. Slow to get there.', 'Én til av alt på nivå 20, og igjen på nivå 40. Treg med å komme dit.'),
    ult: { name: l('Hold the Line', 'Hold linja'), desc: l('Four guards stand around him, and nobody gets past.', 'Fire vakter står rundt ham, og ingen slipper forbi.') },
    traits: [
      { id: 'tinn1', at: 5, name: l('At Attention', 'Giv akt'), desc: l('Standing still for a second: 2 armour more, and 20 % more damage until he moves.', 'Står han stille i ett sekund: 2 rustning mer og 20 % mer skade til han flytter seg.') },
      { id: 'tinn2', at: 12, name: l('Old Soldier', 'Gammel soldat'), desc: l('The first blow every twelve seconds bounces off.', 'Det første slaget hvert tolvte sekund preller av.') }] },
});
export const WEAPON_OF = (h: HeroId): WeaponId => FIGURES[h].weapon;

// ------------------------------------------------------------------------------------------------ mastery: 20 levels
export const MASTERY_MAX = 20;
/** what it takes from level n to n + 1 */
export const masteryNeed = (n: number): number => (n >= MASTERY_MAX ? 0 : Math.round((90 + n * 45 + n * n * 7) / 10) * 10);
export function masteryOf(xp: number): { level: number; into: number; need: number } { let level = 1; while (level < MASTERY_MAX && xp >= masteryNeed(level)) xp -= masteryNeed(level++); return { level, into: level >= MASTERY_MAX ? 0 : Math.floor(xp), need: masteryNeed(level) }; }
/** small lasting gains, the same for everybody, so that nobody has to look them up; the big ones are the traits */
export const MASTERY_GAIN = { might: 0.01, hp: 1.5, /** every fifth level */ reroll: 1 };
export const masteryText = l('Every level: 1 % more damage and a little more health. Every fifth: one more chance to have the cards dealt again. Level 20: a gilded frame.', 'Hvert nivå: 1 % mer skade og litt mer helse. Hvert femte: én mulighet til å få kortene delt ut på nytt. Nivå 20: forgylt ramme.');
