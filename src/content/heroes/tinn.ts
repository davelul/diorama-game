import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { form, talent } from './dash12';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'tinn', name: l('Tinn', 'Tinn'), role: l('Captain', 'Kaptein'), title: l('Major', 'Major'),
  desc: l('The youngest captain the sky guard has had. Irons his own uniform. Limps, and would rather you did not ask.', 'Den yngste kapteinen himmelvakta har hatt. Stryker uniformen selv. Halter, og vil helst slippe spørsmål om det.'),
  bow: { name: l('Crossbow', 'Armbrøst'), desc: l('Heavy bolts that go through up to four in a row, harder for every one. Armour is no great obstacle.', 'Tunge bolter som går gjennom opptil fire på rad, og hardere for hver av dem. Panser er ikke til stort hinder.') },
  speed: 5.5, range: 10, dmg: 19.5, period: 1.28, arrow: 'bolt', arrowSpeed: 34, crit: 0.05, critMul: 2, pierce: 3, bounce: 0, bounceMul: 0, ap: 6, burn: 0, burnT: 0, knock: 0.35,
  element: '', melee: false, steady: true, air: true, echo: 'a',
  abilities: ['punchbolt', 'anchorbolt', 'onmymark', 'holdline'],
  unlock: { kind: 'stars', n: 10 },
  ratings: { power: 4, reach: 3, crowd: 4, control: 4, support: 5 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'punchbolt', hero: 'tinn', slot: 'a', name: l('Punch Bolt', 'Dundrebolt'), element: 'near', cd: [10, 9, 8.5, 7.5], n: { mul: [2.5, 3.2, 3.6, 4.6], back: [3.6, 4.5, 5, 6], ap: same(12) },
    desc: l('One enormous bolt through everything in a row. What survives is moved back a good way.', 'Én diger bolt gjennom alt på rekke. Det som overlever, blir flyttet et godt stykke tilbake.'),
    forms: [
      form('doubleload', l('Double Load', 'Dobbel ladning'), l('A second bolt follows the first, {mul%} as strong.', 'En bolt til følger etter den første, {mul%} så sterk.'), { mul: 0.75, delay: 0.35 }),
      form('naileddown', l('Nailed Down', 'Naglet fast'), l('Stuns for {stun} seconds instead of pushing, and the armour cracks: {brittle%} more damage for {brittleT} seconds.', 'Lammer i {stun} sekunder i stedet for å dytte, og panseret slår sprekker: {brittle%} mer skade i {brittleT} sekunder.'), { stun: 1.6, brittle: 0.4, brittleT: 6 })] },
  { id: 'anchorbolt', hero: 'tinn', slot: 'b', name: l('Anchor Bolt', 'Ankerbolt'), element: '', cd: [13, 12, 11, 9.5], n: { mul: [1.6, 2, 2.4, 3.1], down: [3, 3.5, 4, 5], /* whoever walks there: of weapon damage, of their pace, seconds */ walk: same(1.2), slow: same(0.6), slowT: same(1.5), /* bosses: seconds down at most, and what they lose afterwards */ boss: same(2), lame: same(0.15), lameT: same(6) },
    desc: l('A bolt on a chain, straight up. Flyers it catches are hauled down and have to go on foot for {down} seconds.', 'En bolt med kjetting, rett til værs. Flygende den får tak i, blir halt ned og må gå til fots i {down} sekunder.'),
    forms: [
      form('longchain', l('Long Chain', 'Lang kjetting'), l('The chain reaches {r%} wider, and whoever is hauled down lands on those below.', 'Kjettingen når {r%} bredere, og de som blir halt ned, lander på dem under.'), { r: 0.35, mul: 1.6, land: 1.5 }),
      form('clipped', l('Clipped Wings', 'Stekkede vinger'), l('Small flyers never get up again. The large ones need twice as long.', 'Små flygende kommer seg aldri opp igjen. De store bruker dobbelt så lang tid.'), { small: 4, down: 2, boss: 3 })] },
  { id: 'onmymark', hero: 'tinn', slot: 'c', name: l('On My Mark', 'På mitt signal'), element: '', cd: [18, 17, 16, 14], n: { far: [0.15, 0.2, 0.25, 0.3], rate: [0.15, 0.2, 0.24, 0.32], /* the same, for the text */ pct: [15, 20, 24, 32], dur: [5, 5.5, 6, 7.5], /* the ones that never shoot: so much quicker if they stand so near */ quick: same(0.2), near: same(6) }, lasts: 'dur',
    desc: l('A signal light. All towers that can reach it shoot there first, {pct} % faster and a little further, for {dur} seconds.', 'Et signallys. Alle tårn som når dit, skyter der først, {pct} % raskere og litt lenger, i {dur} sekunder.'),
    forms: [
      form('allatonce', l('All at Once', 'Alle på én gang'), l('The moment the signal lands, every one of those towers fires a shot for free.', 'Idet signalet lander, skyter hvert av tårnene ett skudd gratis.'), { mul: 1.3 }),
      form('standingorder', l('Standing Order', 'Stående ordre'), l('The signal burns {dur%} longer and follows the strongest monster inside it.', 'Signalet brenner {dur%} lenger og følger det sterkeste monsteret i ringen.'), { dur: 0.5, speed: 4 })] },
  { id: 'holdline', hero: 'tinn', slot: 'r', name: l('Hold the Line', 'Hold linja'), element: '', cd: same(75), n: { n: [3, 4, 4, 5], hp: [200, 260, 300, 380], dmg: same(16), dur: same(14) },
    desc: l('{n} of the sky guard block the road where you point for {dur} seconds. Everything that stands guard is mended.', '{n} fra himmelvakta sperrer veien der du peker i {dur} sekunder. Alt som står vakt, blir reparert.'),
    forms: [
      form('reserves', l('The Reserves', 'Reservene'), l('{n} guards, and they stay {dur%} longer.', '{n} vakter, og de blir {dur%} lenger.'), { n: 6, /* at rank 4 */ n4: 7, dur: 0.25 }),
      form('powderkegs', l('Powder Kegs', 'Kruttønner'), l('Every guard that falls or goes off duty does so with a bang, {r} steps wide.', 'Hver vakt som faller eller går av vakt, gjør det med et smell, {r} skritt bredt.'), { r: 3.2, mul: 2.2 })] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  talent('tinn4a', 4, l('Kneel', 'På kne'), l('If he stands still for a second, bolts go through everybody in the row.', 'Står han stille i ett sekund, går boltene gjennom alle på rekka.'), { still: 1 }),
  talent('tinn4b', 4, l('Lighter Stock', 'Lettere kolbe'), l('Loads faster, but bolts go through one fewer.', 'Lader raskere, men boltene går gjennom én færre.'), { period: 0.85, pierce: 1 }),
  talent('tinn8a', 8, l('Recoil', 'Rekyl'), l('Punch Bolt throws him backwards too, and he can dash again at once.', 'Dundrebolt kaster ham bakover også, og han kan bykse igjen med en gang.'), { d: 3.5 }),
  talent('tinn8b', 8, l('Traffic Jam', 'Kø'), l('Monsters that are pushed into others stun them, and themselves.', 'Monstre som blir dyttet inn i andre, lammer dem, og seg selv.'), { stun: 0.6 }),
  talent('tinn16a', 16, l('Clear Orders', 'Klare ordre'), l('Other Wardens also hit harder inside the signal.', 'Andre voktere treffer også hardere i ringen til signalet.'), { dmg: 0.15 }),
  talent('tinn16b', 16, l('Heavy Chain', 'Tung kjetting'), l('Flyers that are hauled down take a quarter more while they walk.', 'Flygende som er halt ned, tar en firedel mer skade mens de går.'), { k: 0.25 }),
  talent('tinn20a', 20, l('One Stays', 'Én blir igjen'), l('When the guards go home, one of them stays until he falls.', 'Når vaktene går hjem, blir én av dem til han faller.'), { most: 2 }),
  talent('tinn20b', 20, l('Good Neighbours', 'Gode naboer'), l('Towers near the guards cannot be jammed.', 'Tårn i nærheten av vaktene kan ikke settes fast.'), { r: 6 }),
];
