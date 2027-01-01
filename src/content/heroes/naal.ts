import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'naal', name: l('Nål', 'Nål'), role: l('Light weaver', 'Lysvever'), title: l('She Who Mends', 'Hun som lapper'),
  desc: l('One needle, several pests. Nothing goes to waste in her drawer.', 'Én nål, flere skadedyr. I hennes skuff kastes ingenting.'),
  bow: { name: l('Needle Bow', 'Nålebue'), desc: l('The thread pulls each needle on to two more pests nearby.', 'Tråden drar hver nål videre til to skadedyr til i nærheten.') },
  speed: 6.1, range: 9.5, dmg: 8.8, period: 0.56, arrow: 'needle', arrowSpeed: 32, crit: 0.05, critMul: 2, pierce: 0, bounce: 2, bounceMul: 0.7, ap: 3, burn: 0, burnT: 0, knock: 0,
  element: '', melee: false, steady: true, air: true, echo: 'b',
  abilities: ['haulin', 'stitch', 'lifeline', 'patchwork'],
  unlock: { kind: 'stars', n: 18 },
  ratings: { power: 3, reach: 3, crowd: 4, control: 4, support: 5 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'haulin', hero: 'naal', slot: 'a', name: l('Haul In', 'Hal inn'), element: '', cd: [9, 8.5, 8, 7], n: {},
    desc: l('', ''),
    forms: [{ id: 'fullnet', name: l('Full Net', 'Full not'), desc: l('', ''), v: {} }, { id: 'tautthread', name: l('Taut Thread', 'Stram tråd'), desc: l('', ''), v: {} }] },
  { id: 'stitch', hero: 'naal', slot: 'b', name: l('Stitch', 'Sy sammen'), element: '', cd: same(11), n: { n: same(6), dur: same(5), share: same(0.45), slow: same(0.5), mul: same(1.1) },
    desc: l('Sews up to {n} pests together. They slow down, and what hurts one hurts them all.', 'Syr sammen opptil {n} skadedyr. De sakker farten, og det som skader én, skader alle.'),
    forms: [{ id: 'overlock', name: l('Tight Seam', 'Tett søm'), desc: l('', ''), v: {} }, { id: 'drawstring', name: l('Draw Tight', 'Snør igjen'), desc: l('', ''), v: {} }] },
  { id: 'lifeline', hero: 'naal', slot: 'c', name: l('Lifeline', 'Livline'), element: '', cd: [17, 16, 15, 13], n: {}, lasts: 'dur',
    desc: l('', ''),
    forms: [{ id: 'threecorners', name: l('Three Corners', 'Tre hjørner'), desc: l('', ''), v: {} }, { id: 'heartstring', name: l('Heartstring', 'Hjertestreng'), desc: l('', ''), v: {} }] },
  { id: 'patchwork', hero: 'naal', slot: 'r', name: l('Patchwork', 'Lappeteppe'), element: '', cd: same(70), n: { lampHeal: same(5), lampShield: same(20), dur: same(8), haste: same(0.4) },
    desc: l('Mends and shields the Lamp, shakes every tower free, and hurries figures and towers along for {dur} seconds.', 'Lapper og skjermer Lampen, løsner alle tårn og får figurer og tårn til å skynde seg i {dur} sekunder.'),
    forms: [{ id: 'lining', name: l('Double Thread', 'Dobbel tråd'), desc: l('', ''), v: {} }, { id: 'tailorsrush', name: l('Quick Hands', 'Raske hender'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'naal4a', level: 4, name: l('One More', 'Ett sting til'), desc: l('', ''), v: {} },
  { id: 'naal4b', level: 4, name: l('Full Circle', 'Rundt og tilbake'), desc: l('', ''), v: {} },
  { id: 'naal8a', level: 8, name: l('Both Hands', 'Med begge hender'), desc: l('', ''), v: {} },
  { id: 'naal8b', level: 8, name: l('Loose End', 'Løs ende'), desc: l('', ''), v: {} },
  { id: 'naal16a', level: 16, name: l('Long Line', 'Lang line'), desc: l('', ''), v: {} },
  { id: 'naal16b', level: 16, name: l('Safe Knot', 'Sikker knute'), desc: l('', ''), v: {} },
  { id: 'naal20a', level: 20, name: l('Everybody Home', 'Alle hjem'), desc: l('', ''), v: {} },
  { id: 'naal20b', level: 20, name: l('Not Yet', 'Ikke ennå'), desc: l('', ''), v: {} },
];
