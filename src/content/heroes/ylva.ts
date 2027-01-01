import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'ylva', name: l('Ylva', 'Ylva'), role: l('Spear and wolf', 'Spyd og ulv'), title: l('One of the Pack', 'En av flokken'),
  desc: l('Comes from the northernmost island, where they have two words for warm, and both are complaints.', 'Kommer fra den nordligste øya. Der har de to ord for varme, og begge er klager.'),
  bow: { name: l('Ice Spear', 'Isspydet'), desc: l('A long thrust straight ahead, through everybody in the way. The very tip hits hardest. Grim the wolf bites along.', 'Et langt støt rett fram, gjennom alle som står i veien. Selve spissen treffer hardest. Ulven Grim biter med.') },
  speed: 6.5, range: 4.6, dmg: 13.5, period: 0.62, arrow: 'shard', arrowSpeed: 26, crit: 0.06, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 5, burn: 0, burnT: 0, knock: 0,
  element: 'frost', melee: true, steady: false, air: true, tip: 1.5, dash: { cd: 1.9 }, echo: 'c',
  abilities: ['leap', 'seize', 'howl', 'fimbul'],
  unlock: { kind: 'flyers', n: 100 },
  ratings: { power: 4, reach: 2, crowd: 3, control: 5, support: 2 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'leap', hero: 'ylva', slot: 'a', name: l('Leap', 'Sprang'), element: 'frost', cd: [8.5, 8, 7.5, 6.5], n: { mul: [1.8, 2.3, 2.7, 3.5], /* what flies: harder, and on the ground for so long; a boss never longer than */ air: same(1.4), down: [2.2, 2.8, 3.2, 4], boss: same(2) },
    desc: l('Leaps to where you point, spear first. What flies there comes down with her.', 'Hopper dit du peker, med spydet først. Det som flyr der, blir med henne ned.'),
    forms: [
      form('fromonetothenext', l('From One to the Next', 'Fra den ene til den neste'), l('If she fells something or brings a flyer down, she can leap again at once, up to {n} times in a row.', 'Feller hun noe eller tar ned noe som flyr, kan hun hoppe igjen med en gang, opptil {n} ganger på rad.'), { n: 3 }),
      form('icecrown', l('Ring of Ice', 'Isring'), l('Spears of ice shoot up where she lands, {r} steps wide, and hold them for {dur} seconds.', 'Der hun lander, skyter det opp spyd av is, {r} skritt bredt, og de holder alle fast i {dur} sekunder.'), { r: 3, mul: 1.2, dur: 0.9 })] },
  { id: 'seize', hero: 'ylva', slot: 'b', name: l('Hold It', 'Hold den'), element: '', cd: [13, 12, 11, 9.5], n: { hold: [1.8, 2.3, 2.8, 3.6], mul: [0.5, 0.6, 0.7, 0.9], tick: same(0.5), speed: same(14), /* elites and heavy ones: so much of the time; bosses: so much of their pace */ big: same(0.6), boss: same(0.75) },
    desc: l('Grim grabs one of them and keeps hold for {hold} seconds. Bosses just get bitten.', 'Grim får tak i én av dem og holder fast i {hold} sekunder. Sjefer blir bare bitt.'),
    forms: [
      form('shakeit', l('Shake', 'Rist'), l('Small ones are finished at once, and Grim goes on to the next until the time is up.', 'Små monstre er ferdige med én gang, og Grim går videre til neste til tida er ute.'), { cost: 1.5, r: 8 }),
      form('draghome', l('Drag', 'Dra'), l('Drags it back along the road as long as he has hold of it.', 'Drar den tilbake langs veien så lenge han har tak.'), { speed: 2.6, heavy: 1.3 })] },
  { id: 'howl', hero: 'ylva', slot: 'c', name: l('Howl', 'Hyl'), element: '', cd: [19, 18, 17, 15], n: { fear: [1.2, 1.5, 1.7, 2.2], slow: same(0.8), slowT: same(2), boss: same(0.7), bossT: same(2), /* a flock turns for so many times as long */ flock: same(2) },
    desc: l('Everybody nearby remembers what wolves are, and turns back for {fear} seconds.', 'Alle i nærheten kommer på hva ulver er, og snur i {fear} sekunder.'),
    forms: [
      form('backsturned', l('Backs Turned', 'Ryggen til'), l('Those who turn take {k%} more damage until they turn again.', 'De som snur, tar {k%} mer skade til de snur igjen.'), { k: 0.35 }),
      form('answered', l('Answered', 'Svar fra fjellet'), l('Somebody answers from far off. Wardens within {r} steps attack {rate%} faster for {dur} seconds.', 'Noen svarer langt borte. Voktere innen {r} skritt angriper {rate%} raskere i {dur} sekunder.'), { r: 14, rate: 0.25, dur: 6 })] },
  { id: 'fimbul', hero: 'ylva', slot: 'r', name: l('Fimbulwinter', 'Fimbulvinter'), element: 'frost', cd: same(74), n: { freeze: [1.7, 2.2, 2.5, 3.2], dur: same(5), tick: same(0.5), mul: [0.4, 0.5, 0.6, 0.75], end: [3, 4, 4.6, 6], boss: same(0.5), bossT: same(5) },
    desc: l('A whole winter over one place. Everything freezes, it snows for {dur} seconds, and then the ice breaks.', 'En hel vinter over ett sted. Alt fryser til, det snør i {dur} sekunder, og så sprekker isen.'),
    forms: [
      form('thepack', l('The Pack', 'Ulveflokken'), l('{n} wolves of ice come with the snow and bite for {dur} seconds.', '{n} ulver av is kommer med snøen og biter i {dur} sekunder.'), { n: 4, dur: 8, mul: 0.5, tick: 0.5, slow: 0.7, speed: 8 }),
      form('longwinter', l('Long Winter', 'Lang vinter'), l('The ground stays ice for {dur} seconds. Nobody gets anywhere on it.', 'Bakken er is i {dur} sekunder. Ingen kommer noen vei på den.'), { dur: 10, slow: 0.5, mark: 2 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  talent('ylva4a', 4, l('Longer Tip', 'Lengre odd'), l('More of the spear counts as the tip.', 'Mer av spydet teller som spiss.'), { tip: 2 }),
  talent('ylva4b', 4, l('Third Time', 'Tredje gang'), l('Every third thrust goes half as far again.', 'Hvert tredje støt går halvannen gang så langt.'), { every: 3, mul: 1.5 }),
  talent('ylva8a', 8, l('Run-Up', 'Tilløp'), l('A leap straight after a dash hits harder.', 'Et sprang rett etter et byks treffer hardere.'), { t: 0.8, mul: 1.35 }),
  talent('ylva8b', 8, l('Soft Paws', 'Myke poter'), l('Grim leaps along and bites what is left.', 'Grim hopper med og biter det som er igjen.'), { mul: 0.9, slow: 0.7, dur: 1.5, r: 1.9 }),
  talent('ylva16a', 16, l('Good Boy', 'Flink gutt'), l('If the prey falls while he holds it, he is ready again twice as fast.', 'Faller byttet mens han holder det, er han klar igjen dobbelt så fort.'), { back: 0.5 }),
  talent('ylva16b', 16, l('Wakes the Dead', 'Vekker de døde'), l('The howl also shakes towers loose and gives Wardens their dash back.', 'Hylet løsner også tårn og gir voktere bykset tilbake.'), {}),
  talent('ylva20a', 20, l('Home Ground', 'Hjemmebane'), l('Wardens walk and attack faster in the snow.', 'Voktere går og angriper raskere i snøen.'), { speed: 0.25, rate: 0.2 }),
  talent('ylva20b', 20, l('Hard Frost', 'Hard frost'), l('Those who fall while frozen shatter and take their neighbours along.', 'De som faller mens de er frosset, splintres og tar med seg naboene.'), { mul: 1.6, r: 1.6 }),
];

/** The thrust: half its width, how much of it is the tip, when it lands after the start of the stroke, and how long without one before the count begins again */
export const SPEAR = { width: 0.55, tip: 1.3, hit: 0.1, lapse: 2.5 } as const;
/** Grim: how far he goes from her, how often and how hard he bites, and how fast he runs there */
export const GRIM = { leash: 5, period: 0.8, mul: 0.36, slow: 0.9, slowT: 0.8, speed: 11 } as const;
