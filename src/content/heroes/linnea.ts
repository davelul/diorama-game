import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'linnea', name: l('Linnea', 'Linnea'), role: l('Archer', 'Skytter'), title: l('The Long Sight', 'Den langsynte'),
  desc: l('Dependable at any distance. Has never once mentioned her splinters.', 'Til å stole på, på alle avstander. Har aldri nevnt flisene sine med et ord.'),
  bow: { name: l('Longbow', 'Langbue'), desc: l('Quick, far-reaching arrows. One in six lands particularly well.', 'Raske piler med lang rekkevidde. Hver sjette sitter ekstra godt.') },
  speed: 6.1, range: 11, dmg: 13.7, period: 0.6, arrow: 'arrow', arrowSpeed: 30, crit: 0.16, critMul: 2.2, pierce: 0, bounce: 0, bounceMul: 0, ap: 2, burn: 0, burnT: 0, knock: 0,
  element: '', melee: false, steady: true, air: true, echo: 'b',
  abilities: ['rootarrow', 'arrowrain', 'huntmark', 'hunt'],
  unlock: { kind: 'start' },
  ratings: { power: 4, reach: 5, crowd: 2, control: 2, support: 1 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'rootarrow', hero: 'linnea', slot: 'a', name: l('Root Arrow', 'Rotpil'), element: 'wild', cd: [8, 7.5, 7, 6], n: {},
    desc: l('', ''),
    forms: [{ id: 'thicket', name: l('Thicket', 'Kratt'), desc: l('', ''), v: {} }, { id: 'threeshoots', name: l('Three Shoots', 'Tre skudd'), desc: l('', ''), v: {} }] },
  { id: 'arrowrain', hero: 'linnea', slot: 'b', name: l('Arrow Rain', 'Pileregn'), element: 'wild', cd: same(10), n: { r: same(3.4), dur: same(2.6), tick: same(0.26), mul: same(0.62), slow: same(0.7) },
    desc: l('Arrows fall on one spot for {dur} seconds. Pests below slow down.', 'Det regner piler på ett sted i {dur} sekunder. Skadedyr under sakker farten.'),
    forms: [{ id: 'cloudburst', name: l('Cloudburst', 'Skybrudd'), desc: l('', ''), v: {} }, { id: 'followingrain', name: l('Following Rain', 'Regn på hælene'), desc: l('', ''), v: {} }] },
  { id: 'huntmark', hero: 'linnea', slot: 'c', name: l("Hunter's Mark", 'Jaktmerket'), element: '', cd: [15, 14, 13.5, 13], n: {}, lasts: 'dur',
    desc: l('', ''),
    forms: [{ id: 'moregame', name: l('More Game', 'Flere på kornet'), desc: l('', ''), v: {} }, { id: 'nowayback', name: l('No Way Back', 'Ingen vei tilbake'), desc: l('', ''), v: {} }] },
  { id: 'hunt', hero: 'linnea', slot: 'r', name: l('The Wild Hunt', 'Oskoreia'), element: 'wild', cd: same(70), n: { mul: same(11), speed: same(15), stun: same(0.9) },
    desc: l('A carved stag gallops the length of the road, from the Lamp and outward. Pests are advised to move. They will not be in time.', 'En utskåret hjort galopperer langs hele veien, fra Lampen og utover. Skadedyr bør flytte seg. De rekker det ikke.'),
    forms: [{ id: 'herd', name: l('The Whole Herd', 'Hele flokken'), desc: l('', ''), v: {} }, { id: 'frostriders', name: l('Rime Riders', 'Rimryttere'), desc: l('', ''), v: {}, element: 'frost' }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'linnea4a', level: 4, name: l('Deep Breath', 'Dypt pust'), desc: l('', ''), v: {} },
  { id: 'linnea4b', level: 4, name: l('Light on Her Feet', 'Lett på foten'), desc: l('', ''), v: {} },
  { id: 'linnea8a', level: 8, name: l('Two Clouds', 'To skyer'), desc: l('', ''), v: {} },
  { id: 'linnea8b', level: 8, name: l('Deep Roots', 'Dype røtter'), desc: l('', ''), v: {} },
  { id: 'linnea16a', level: 16, name: l('Old Grudge', 'Gammelt nag'), desc: l('', ''), v: {} },
  { id: 'linnea16b', level: 16, name: l('Bounty', 'Skuddpremie'), desc: l('', ''), v: {} },
  { id: 'linnea20a', level: 20, name: l('There and Back', 'Tur og retur'), desc: l('', ''), v: {} },
  { id: 'linnea20b', level: 20, name: l('Riderless', 'Uten rytter'), desc: l('', ''), v: {} },
];
