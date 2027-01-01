import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'flint', name: l('Flint', 'Flint'), role: l('Fire spirit', 'Ildånd'), title: l('Known to the Fire Brigade', 'Kjent av brannvesenet'),
  desc: l('His arrows keep working after they land. Not allowed near the archive.', 'Pilene hans jobber videre etter at de har truffet. Slipper ikke inn i arkivet.'),
  bow: { name: l('Tinder Bow', 'Fyrbue'), desc: l('Arrows that set pests alight. The fire stacks three times.', 'Piler som setter fyr på skadedyr. Ilden kan bygges opp i tre lag.') },
  speed: 6.5, range: 9.5, dmg: 9.5, period: 0.56, arrow: 'firearrow', arrowSpeed: 27, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 1, burn: 6.4, burnT: 3, knock: 0,
  element: 'fire', melee: false, steady: true, air: true, echo: 'b',
  abilities: ['flareup', 'strike', 'wisp', 'bonfire'],
  unlock: { kind: 'stars', n: 10 },
  ratings: { power: 5, reach: 2, crowd: 4, control: 2, support: 1 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'flareup', hero: 'flint', slot: 'a', name: l('Flare Up', 'Bluss opp'), element: 'fire', cd: [6.5, 6, 5.5, 4.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'passiton', name: l('Pass It On', 'Send videre'), desc: l('', ''), v: {} }, { id: 'whitehot', name: l('White Hot', 'Hvitglødende'), desc: l('', ''), v: {} }] },
  { id: 'strike', hero: 'flint', slot: 'b', name: l('Strike', 'Fyr løs'), element: 'fire', cd: same(7), n: { mul: same(2.2), fireR: same(1.35), fireDur: same(4), fireMul: same(0.95) },
    desc: l('Dash along the ground like a match along its box. The trail keeps burning.', 'Suser langs bakken som en fyrstikk langs esken. Sporet brenner videre.'),
    forms: [{ id: 'twostrokes', name: l('Two in a Row', 'To på rad'), desc: l('', ''), v: {} }, { id: 'slowburn', name: l('Slow Burn', 'Ulmebrann'), desc: l('', ''), v: {} }] },
  { id: 'wisp', hero: 'flint', slot: 'c', name: l("Will-o'-the-Wisp", 'Lyktemann'), element: 'fire', cd: [17, 16, 15, 13], n: {},
    desc: l('', ''),
    forms: [{ id: 'outforawalk', name: l('Out for a Walk', 'På tur'), desc: l('', ''), v: {} }, { id: 'badcompany', name: l('Bad Company', 'Dårlig selskap'), desc: l('', ''), v: {} }] },
  { id: 'bonfire', hero: 'flint', slot: 'r', name: l('Bonfire', 'Bål'), element: 'fire', cd: same(65), n: { r: same(7), mul: same(9), burnMul: same(1.4), fireR: same(3.2), fireDur: same(5) },
    desc: l('Everything around him catches fire at once. He says it was on purpose.', 'Alt rundt ham tar fyr på én gang. Han sier det var meningen.'),
    forms: [{ id: 'midsummer', name: l('Midsummer Night', 'Sankthans'), desc: l('', ''), v: {} }, { id: 'beacon', name: l('Beacon', 'Vardebål'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'flint4a', level: 4, name: l('Kindling', 'Opptenning'), desc: l('', ''), v: {} },
  { id: 'flint4b', level: 4, name: l('Draught', 'Trekk'), desc: l('', ''), v: {} },
  { id: 'flint8a', level: 8, name: l('Applause', 'Applaus'), desc: l('', ''), v: {} },
  { id: 'flint8b', level: 8, name: l('Hot Feet', 'Varme føtter'), desc: l('', ''), v: {} },
  { id: 'flint16a', level: 16, name: l('Family Friend', 'Venn av familien'), desc: l('', ''), v: {} },
  { id: 'flint16b', level: 16, name: l('Good Manners', 'God folkeskikk'), desc: l('', ''), v: {} },
  { id: 'flint20a', level: 20, name: l('It Was on Purpose', 'Det var meningen'), desc: l('', ''), v: {} },
  { id: 'flint20b', level: 20, name: l('Embers', 'Glør'), desc: l('', ''), v: {} },
];
