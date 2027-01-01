/** The ten Wardens as they are at night: health, pace, the weapon in their hands, the one ability, what is special about them, and what practice teaches them. Names and portraits: src/content/heroes. Rules: sim/traits.ts, sim/casts.ts, sim/arms/ults.ts. */
import type { L } from '@/core/i18n';
import { ABILITIES } from '@/content/heroes';
import { l } from '@/content/text';
import type { AbilityId, HeroId, HeroStats, WeaponId } from '../types';

export interface TraitDef { id: string; name: L; desc: L; /** level of mastery that teaches it */ at: 5 | 12; stats?(st: HeroStats): void; hp?: number }
export interface FigureDef {
  id: HeroId; weapon: WeaponId; hp: number; speed: number; /** what the figure is, whatever it wears */ trait: L; /** one is worn at a time: kit.trait 1 or 2, 0 = none */ traits: [TraitDef, TraitDef];
  /** slot a. Its words: content/heroes; what it does here: `NIGHT_TEXT` in ui/abilities.ts */ ability: AbilityId;
  ult: { name: L; desc: L }; /** plain differences from the others, at this level of the night */ stats(st: HeroStats, level: number): void;
}
/** What the traits of the four who came last are reckoned with (sim/traits.ts). The words below are written with the same numbers, so that they cannot drift apart. */
export const TRAIT = {
  tora: { every: 7, reach: 12, beetles: 4, stun: 0.5 }, tora1: { beetles: 2, r: 2, rest: 0.6 }, tora2: { reach: 0.25, might: 1.1 },
  embla: { magnet: 1.5, helpers: 1.2 }, embla1: { dur: 6, bite: 1.5 }, embla2: { below: 1 / 3, shield: 30, rest: 45 },
  ylva: { each: 0.02, r: 3.2, max: 0.24 }, ylva1: { more: 1.2 }, ylva2: { every: 25 }, ravn: { each: 0.01, max: 0.28 }, ravn1: { dur: 1.6 }, ravn2: { times: 2 },
} as const;
const pct = (v: number): number => Math.round(v * 100);
export const FIGURES: Record<HeroId, FigureDef> = {
  linnea: { id: 'linnea', weapon: 'longbow', ability: 'rootarrow', hp: 100, speed: 6.2, stats: (st, n) => { st.crit += Math.min(0.26, Math.floor(n / 3) * 0.02); },
    trait: l('Two per cent more telling hits for every three levels of the night, up to twenty-six.', 'To prosent flere kritiske treff for hvert tredje nivå natta gir, opptil tjueseks.'),
    ult: { name: ABILITIES.hunt.name, desc: l('The ride goes straight through the picture. It does not swerve.', 'Ferden går tvers gjennom bildet. Den svinger ikke unna.') },
    traits: [
      { id: 'linnea1', at: 5, name: l('Long Sight', 'Langsynt'), desc: l('Whatever is more than eight steps away takes 25 % more damage.', 'Alt som er mer enn åtte skritt unna, tar 25 % mer skade.') },
      { id: 'linnea2', at: 12, name: l('Light Feet', 'Lette steg'), desc: l('Every dash is followed by two seconds in which all weapons work 50 % faster.', 'Hvert byks følges av to sekunder der alle våpen jobber 50 % raskere.') }] },
  saga: { id: 'saga', weapon: 'opener', ability: 'goldseam', hp: 114, speed: 6.2, stats: (st, n) => { st.armour += 1 + Math.floor(n / 8); },
    trait: l('More health than most. One armour from the start, and one more for every eighth level.', 'Mer helse enn de fleste. Én rustning fra starten, og én til for hvert åttende nivå.'),
    ult: { name: ABILITIES.shards.name, desc: l('For a few seconds she is a whirl of steel and gold. Nothing can hurt what is already in pieces.', 'I noen sekunder er hun en virvel av stål og gull. Det som alt er i biter, kan ingen skade.') },
    traits: [
      { id: 'saga1', at: 5, name: l('Mended With Gold', 'Lappet med gull'), desc: l('Every thirtieth monster she fells mends her by 4 health.', 'Hvert trettiende monster hun feller, lapper henne med 4 helse.') },
      { id: 'saga2', at: 12, name: l('Fine Cracks', 'Fine sprekker'), desc: l('The less health she has left, the harder she hits: up to 50 % more damage.', 'Jo mindre helse hun har igjen, jo hardere slår hun: opptil 50 % mer skade.') }] },
  rune: { id: 'rune', weapon: 'quill', ability: 'inkline', hp: 95, speed: 5.9, stats: (st, n) => { st.area += Math.min(0.4, n * 0.01); },
    trait: l('Everything he does reaches one per cent further for every level, up to forty.', 'Alt han gjør, rekker én prosent lenger for hvert nivå, opptil førti.'),
    ult: { name: ABILITIES.chapter.name, desc: l('Signs fall from the sky, one after another, where they stand thickest.', 'Tegn faller fra himmelen, ett etter ett, der de står tettest.') },
    traits: [
      { id: 'rune1', at: 5, name: l('Second Edition', 'Andre utgave'), desc: l('Two more chances every night to have the cards dealt again, and one to strike a card out.', 'To ekstra muligheter hver natt til å få kortene delt ut på nytt, og én til å stryke et kort.') },
      { id: 'rune2', at: 12, name: l('Footnotes', 'Fotnoter'), desc: l('Every twelfth monster he fells bursts, and takes its neighbours with it.', 'Hvert tolvte monster han feller, sprekker og tar med seg naboene.') }] },
  flint: { id: 'flint', weapon: 'matches', ability: 'flareup', hp: 112, speed: 6.6, stats: (st) => { st.ails += 0.25; },
    trait: l('What burns, spreads: when a burning monster falls, the nearest ones catch fire. All fire and poison work 25 % harder.', 'Det som brenner, sprer seg: Når et brennende monster faller, tar de nærmeste fyr. All ild og gift virker 25 % hardere.'),
    ult: { name: ABILITIES.bonfire.name, desc: l('A ring of fire that stays where he lit it.', 'En ring av ild som blir der han tente den.') },
    traits: [
      { id: 'flint1', at: 5, name: l('Short Fuse', 'Kort lunte'), desc: l('Burning monsters take 20 % more damage from everything.', 'Brennende monstre tar 20 % mer skade av alt.') },
      { id: 'flint2', at: 12, name: l('Hot Heels', 'Hete hæler'), desc: l('Leaves fire behind when he dashes.', 'Legger igjen ild når han bykser.') }] },
  naal: { id: 'naal', weapon: 'needle', ability: 'haulin', hp: 108, speed: 6.1, stats: () => {},
    trait: l('Talismans count for a fifth more in her hands.', 'Talismaner teller en femdel mer hos henne.'),
    ult: { name: ABILITIES.patchwork.name, desc: l('Morning comes early for a moment. Everybody is mended and shielded.', 'Det blir morgen et øyeblikk. Alle blir lappet og skjermet.') },
    traits: [
      { id: 'naal1', at: 5, name: l('Nothing Wasted', 'Ingenting går til spille'), desc: l('Begins the night with a talisman of her choice.', 'Begynner natta med en talisman etter eget valg.') },
      { id: 'naal2', at: 12, name: l('Double Stitch', 'Dobbeltsøm'), desc: l('All mending counts for half as much again, and what is too much becomes a shield.', 'All lapping teller halvannen gang, og det som blir for mye, blir til skjold.') }] },
  tinn: { id: 'tinn', weapon: 'musket', ability: 'punchbolt', hp: 116, speed: 5.7, stats: (st, n) => { st.amount += (n >= 20 ? 1 : 0) + (n >= 40 ? 1 : 0); },
    trait: l('One more of everything at level 20 and again at level 40. Slow to get there.', 'Én til av alt på nivå 20, og igjen på nivå 40. Treg med å komme dit.'),
    ult: { name: ABILITIES.holdline.name, desc: l('Four of the sky guard stand around him, and nobody gets past.', 'Fire fra himmelvakta stiller seg rundt ham, og ingen slipper forbi.') },
    traits: [
      { id: 'tinn1', at: 5, name: l('At Attention', 'Giv akt'), desc: l('Standing still for a second: 2 armour more, and 20 % more damage until he moves.', 'Står han stille i ett sekund: 2 rustning mer og 20 % mer skade til han flytter seg.') },
      { id: 'tinn2', at: 12, name: l('Sky Steel', 'Himmelstål'), desc: l('The first blow every twelve seconds bounces off.', 'Det første slaget hvert tolvte sekund preller av.') }] },
  tora: { id: 'tora', weapon: 'sledge', ability: 'calledhome', hp: 134, speed: 6, stats: (st, n) => { st.armour += 2 + Math.floor(n / 10); },
    trait: l(`Every ${TRAIT.tora.every} seconds lightning strikes the strongest one nearby, by itself. Her apron counts as armour.`, `Hvert ${TRAIT.tora.every}. sekund slår lynet ned i den sterkeste i nærheten, helt av seg selv. Forkleet hennes teller som rustning.`),
    ult: { name: ABILITIES.greathammer.name, desc: l('Falls where you point. Everything that flies comes down.', 'Faller der du peker. Alt som flyr, kommer ned.') },
    traits: [
      { id: 'tora1', at: 5, name: l('Thick Gloves', 'Tykke hansker'), desc: l('Whoever hits her gets a shock.', 'Den som slår henne, får støt.') },
      { id: 'tora2', at: 12, name: l('Good Arm', 'God arm'), desc: l('Everything that is thrown or shot flies a quarter further and hits a tenth harder.', 'Alt som blir kastet eller skutt, flyr en firedel lenger og treffer en tidel hardere.'), stats: (st) => { st.reach += TRAIT.tora2.reach; } }] },
  embla: { id: 'embla', weapon: 'glo', ability: 'fetch', hp: 116, speed: 6.3, stats: (st, n) => { st.armour += 1 + Math.floor(n / 12); st.magnet *= TRAIT.embla.magnet; },
    trait: l('Reaches for things from half as far again, and everything that fights for her is a fifth stronger.', 'Rekker etter ting halvannen gang så langt, og alt som slåss for henne, er en femdel sterkere.'),
    ult: { name: ABILITIES.ride.name, desc: l('Glo is very large for a while. Nothing reaches her up there.', 'Glo er svær en stund. Der oppe når ingenting henne.') },
    traits: [
      { id: 'embla1', at: 5, name: l('Two to Feed', 'To å mette'), desc: l(`Everything that mends her also makes Glo bite half as hard again for ${TRAIT.embla1.dur} seconds.`, `Alt som lapper henne, får også Glo til å bite halvannen gang så hardt i ${TRAIT.embla1.dur} sekunder.`) },
      { id: 'embla2', at: 12, name: l('Not Her', 'Ikke henne'), desc: l('When she is below a third of her health, Glo shields her.', 'Når hun har under en tredel av helsa igjen, skjermer Glo henne.') }] },
  ylva: { id: 'ylva', weapon: 'icespear', ability: 'leap', hp: 114, speed: 6.4, stats: (st) => { st.armour += 1; },
    trait: l(`Weapons ${pct(TRAIT.ylva.each)} % faster for every monster within ${TRAIT.ylva.r} steps, ${pct(TRAIT.ylva.max)} % at most.`, `Våpen ${pct(TRAIT.ylva.each)} % raskere for hvert monster innen ${String(TRAIT.ylva.r).replace('.', ',')} skritt, høyst ${pct(TRAIT.ylva.max)} %.`),
    ult: { name: ABILITIES.fimbul.name, desc: l('It snows where you point. Everything stands still, and then the ice breaks.', 'Det snør der du peker. Alt står stille, og så sprekker isen.') },
    traits: [
      { id: 'ylva1', at: 5, name: l('Cold Blood', 'Kaldt blod'), desc: l('Slowed and frozen monsters take a fifth more.', 'Monstre som er bremset eller frosset, tar en femdel mer skade.') },
      { id: 'ylva2', at: 12, name: l('Grim Finds Things', 'Grim finner ting'), desc: l(`Every ${TRAIT.ylva2.every} seconds the wolf brings something useful.`, `Hvert ${TRAIT.ylva2.every}. sekund kommer ulven med noe nyttig.`) }] },
  ravn: { id: 'ravn', weapon: 'ravenknives', ability: 'shadowstep', hp: 90, speed: 6.6, stats: () => {},
    trait: l(`One per cent chance for every level, up to ${pct(TRAIT.ravn.max)}, that a blow goes through him and out the other side.`, `Én prosent sjanse for hvert nivå, opptil ${pct(TRAIT.ravn.max)}, for at et slag går gjennom ham og ut på den andre siden.`),
    ult: { name: ABILITIES.fourofhim.name, desc: l('They cannot agree on whom to go for.', 'Monstrene blir ikke enige om hvem de skal gå løs på.') },
    traits: [
      { id: 'ravn1', at: 5, name: l('Out of the Dark', 'Ut av mørket'), desc: l(`For ${TRAIT.ravn1.dur} seconds after a dash everything he throws counts as from behind.`, `I ${String(TRAIT.ravn1.dur).replace('.', ',')} sekunder etter et byks teller alt han kaster, som bakfra.`) },
      { id: 'ravn2', at: 12, name: l('Empty Pockets', 'Tomme lommer'), desc: l('The big ones drop twice as much.', 'De store slipper dobbelt så mye.') }] },
};
export const WEAPON_OF = (h: HeroId): WeaponId => FIGURES[h].weapon;

// ------------------------------------------------------------------------------------------------ mastery: 20 levels
export const MASTERY_MAX = 20;
/** what it takes from level n to n + 1 */
export const masteryNeed = (n: number): number => (n >= MASTERY_MAX ? 0 : Math.round((90 + n * 45 + n * n * 7) / 10) * 10);
export function masteryOf(xp: number): { level: number; into: number; need: number } { let level = 1; while (level < MASTERY_MAX && xp >= masteryNeed(level)) xp -= masteryNeed(level++); return { level, into: level >= MASTERY_MAX ? 0 : Math.floor(xp), need: masteryNeed(level) }; }
/** small lasting gains, the same for everybody, so that nobody has to look them up; the big ones are the traits */
export const MASTERY_GAIN = { might: 0.01, hp: 1.5, /** every fifth level */ reroll: 1 };
export const masteryText = l('Every level: 1 % more damage and a little more health. Every fifth: one more chance to have the cards dealt again. Level 20: gold trim on the coat.', 'Hvert nivå: 1 % mer skade og litt mer helse. Hvert femte: én mulighet til å få kortene delt ut på nytt. Nivå 20: gullkant på frakken.');
