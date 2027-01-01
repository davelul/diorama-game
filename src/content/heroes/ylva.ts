import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'ylva', name: l('Ylva', 'Ylva'), role: l('Spear and wolf', 'Spyd og ulv'), title: l('One of the Pack', 'En av flokken'),
  desc: l('', ''),
  bow: { name: l('', ''), desc: l('', '') },
  speed: 6.5, range: 4.6, dmg: 13.5, period: 0.62, arrow: 'shard', arrowSpeed: 26, crit: 0.06, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 5, burn: 0, burnT: 0, knock: 0,
  element: 'frost', melee: true, steady: false, air: true, tip: 1.5, dash: { cd: 1.9 }, echo: 'a', soon: true,
  abilities: ['leap', 'seize', 'howl', 'fimbul'],
  unlock: { kind: 'flyers', n: 100 },
  ratings: { power: 4, reach: 2, crowd: 3, control: 5, support: 2 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'leap', hero: 'ylva', slot: 'a', name: l('Leap', 'Sprang'), element: 'frost', cd: [8.5, 8, 7.5, 6.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'fromonetothenext', name: l('From One to the Next', 'Fra den ene til den neste'), desc: l('', ''), v: {} }, { id: 'icecrown', name: l('Ring of Ice', 'Isring'), desc: l('', ''), v: {} }] },
  { id: 'seize', hero: 'ylva', slot: 'b', name: l('Hold It', 'Hold den'), element: '', cd: [13, 12, 11, 9.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'shakeit', name: l('Shake', 'Rist'), desc: l('', ''), v: {} }, { id: 'draghome', name: l('Drag', 'Dra'), desc: l('', ''), v: {} }] },
  { id: 'howl', hero: 'ylva', slot: 'c', name: l('Howl', 'Hyl'), element: '', cd: [19, 18, 17, 15], n: {},
    desc: l('', ''),
    forms: [{ id: 'backsturned', name: l('Backs Turned', 'Ryggen til'), desc: l('', ''), v: {} }, { id: 'answered', name: l('Answered', 'Svar fra fjellet'), desc: l('', ''), v: {} }] },
  { id: 'fimbul', hero: 'ylva', slot: 'r', name: l('Fimbulwinter', 'Fimbulvinter'), element: 'frost', cd: [74, 74, 74, 74], n: {},
    desc: l('', ''),
    forms: [{ id: 'thepack', name: l('The Pack', 'Ulveflokken'), desc: l('', ''), v: {} }, { id: 'longwinter', name: l('Long Winter', 'Lang vinter'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'ylva4a', level: 4, name: l('Longer Tip', 'Lengre odd'), desc: l('', ''), v: {} },
  { id: 'ylva4b', level: 4, name: l('Third Time', 'Tredje gang'), desc: l('', ''), v: {} },
  { id: 'ylva8a', level: 8, name: l('Run-Up', 'Tilløp'), desc: l('', ''), v: {} },
  { id: 'ylva8b', level: 8, name: l('Soft Paws', 'Myke poter'), desc: l('', ''), v: {} },
  { id: 'ylva16a', level: 16, name: l('Good Boy', 'Flink gutt'), desc: l('', ''), v: {} },
  { id: 'ylva16b', level: 16, name: l('Wakes the Dead', 'Vekker de døde'), desc: l('', ''), v: {} },
  { id: 'ylva20a', level: 20, name: l('Home Ground', 'Hjemmebane'), desc: l('', ''), v: {} },
  { id: 'ylva20b', level: 20, name: l('Hard Frost', 'Hard frost'), desc: l('', ''), v: {} },
];
