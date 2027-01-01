import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'tora', name: l('Tora', 'Tora'), role: l('Thunder smith', 'Tordensmed'), title: l('Master Smith', 'Mestersmed'),
  desc: l('', ''),
  bow: { name: l('', ''), desc: l('', '') },
  speed: 5.6, range: 9, dmg: 9.5, period: 0.7, arrow: 'hammer', arrowSpeed: 20, crit: 0.05, critMul: 2, pierce: 5, bounce: 0, bounceMul: 0, ap: 3, burn: 0, burnT: 0, knock: 0.3,
  element: 'storm', melee: false, steady: true, air: true, home: 24, echo: 'a', soon: true,
  abilities: ['calledhome', 'temper', 'rod', 'greathammer'],
  unlock: { kind: 'stars', n: 4 },
  ratings: { power: 4, reach: 3, crowd: 4, control: 2, support: 5 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'calledhome', hero: 'tora', slot: 'a', name: l('Called Home', 'Kalt hjem'), element: 'storm', cd: [9, 8.5, 8, 7], n: {},
    desc: l('', ''),
    forms: [{ id: 'thelongway', name: l('Calls on the Way', 'Småvisitter'), desc: l('', ''), v: {} }, { id: 'livewire', name: l('Live Wire', 'Strømførende'), desc: l('', ''), v: {} }] },
  { id: 'temper', hero: 'tora', slot: 'b', name: l('Temper', 'Smi'), element: 'storm', cd: [14, 13, 12, 10.5], n: {}, lasts: 'dur',
    desc: l('', ''),
    forms: [{ id: 'overload', name: l('Overload', 'Overlading'), desc: l('', ''), v: {} }, { id: 'twoontheanvil', name: l('Two on the Anvil', 'To på ambolten'), desc: l('', ''), v: {} }] },
  { id: 'rod', hero: 'tora', slot: 'c', name: l('Lightning Rod', 'Lynavleder'), element: 'storm', cd: [18, 17, 16, 14], n: {}, lasts: 'dur',
    desc: l('', ''),
    forms: [{ id: 'weathervane', name: l('Weather Vane', 'Værhane'), desc: l('', ''), v: {} }, { id: 'betweentwo', name: l('Between Two', 'Mellom to'), desc: l('', ''), v: {} }] },
  { id: 'greathammer', hero: 'tora', slot: 'r', name: l('The Great Hammer', 'Storhammeren'), element: 'storm', cd: [72, 72, 72, 72], n: {},
    desc: l('', ''),
    forms: [{ id: 'aftershocks', name: l('Aftershocks', 'Etterskjelv'), desc: l('', ''), v: {} }, { id: 'thunderhead', name: l('Thunderhead', 'Tordensky'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'tora4a', level: 4, name: l('Halfway', 'På halvveien'), desc: l('', ''), v: {} },
  { id: 'tora4b', level: 4, name: l('Longer Shaft', 'Lengre skaft'), desc: l('', ''), v: {} },
  { id: 'tora8a', level: 8, name: l('Patience', 'Tålmodighet'), desc: l('', ''), v: {} },
  { id: 'tora8b', level: 8, name: l('Earthed', 'Jordet'), desc: l('', ''), v: {} },
  { id: 'tora16a', level: 16, name: l('Good Steel', 'Godt stål'), desc: l('', ''), v: {} },
  { id: 'tora16b', level: 16, name: l('Draws It In', 'Trekker det til seg'), desc: l('', ''), v: {} },
  { id: 'tora20a', level: 20, name: l('Heard on the Next Island', 'Hørt på naboøya'), desc: l('', ''), v: {} },
  { id: 'tora20b', level: 20, name: l('Anvil', 'Ambolt'), desc: l('', ''), v: {} },
];
