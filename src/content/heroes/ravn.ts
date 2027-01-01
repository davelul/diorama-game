import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'ravn', name: l('Ravn', 'Ravn'), role: l('Shadow', 'Skygge'), title: l('Nobody', 'Ingen'),
  desc: l('', ''),
  bow: { name: l('', ''), desc: l('', '') },
  speed: 6.7, range: 7, dmg: 4.2, period: 0.54, arrow: 'knife', arrowSpeed: 28, crit: 0.1, critMul: 2.2, pierce: 0, bounce: 0, bounceMul: 0, ap: 2, burn: 0, burnT: 0, knock: 0,
  element: '', melee: false, steady: false, air: true, behind: 1.5, dash: { dist: 5.4, over: true }, echo: 'a', soon: true,
  abilities: ['shadowstep', 'tradeplaces', 'blackout', 'fourofhim'],
  unlock: { kind: 'unhurt', n: 1, stars: 20 },
  ratings: { power: 5, reach: 2, crowd: 2, control: 4, support: 1 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'shadowstep', hero: 'ravn', slot: 'a', name: l('Shadow Step', 'Skyggesteg'), element: '', cd: [8.5, 8, 7.5, 6.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'rightthrough', name: l('Right Through', 'Tvers gjennom'), desc: l('', ''), v: {} }, { id: 'twoofhim', name: l('Two of Him', 'To av ham'), desc: l('', ''), v: {} }] },
  { id: 'tradeplaces', hero: 'ravn', slot: 'b', name: l('Trade Places', 'Bytt plass'), element: '', cd: [15, 14, 13, 11], n: {},
    desc: l('', ''),
    forms: [{ id: 'fairtrade', name: l('Fair Trade', 'Rettferdig bytte'), desc: l('', ''), v: {} }, { id: 'whichway', name: l('Which Way Was It', 'Hvilken vei var det'), desc: l('', ''), v: {} }] },
  { id: 'blackout', hero: 'ravn', slot: 'c', name: l('Blackout', 'Mørklegg'), element: '', cd: [18, 17, 16, 14], n: {}, lasts: 'dur',
    desc: l('', ''),
    forms: [{ id: 'newmoon', name: l('New Moon', 'Nymåne'), desc: l('', ''), v: {} }, { id: 'lightfingers', name: l('Light Fingers', 'Lange fingre'), desc: l('', ''), v: {} }] },
  { id: 'fourofhim', hero: 'ravn', slot: 'r', name: l('Four of Him', 'Fire av ham'), element: '', cd: [72, 72, 72, 72], n: {},
    desc: l('', ''),
    forms: [{ id: 'longnight', name: l('Long Night', 'Lang natt'), desc: l('', ''), v: {} }, { id: 'outonwings', name: l('Out on Wings', 'Ut på vinger'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'ravn4a', level: 4, name: l('Full Hand', 'Full hånd'), desc: l('', ''), v: {} },
  { id: 'ravn4b', level: 4, name: l('Only Backs', 'Bare rygger'), desc: l('', ''), v: {} },
  { id: 'ravn8a', level: 8, name: l('Back So Soon', 'Alt tilbake'), desc: l('', ''), v: {} },
  { id: 'ravn8b', level: 8, name: l('Patient Copy', 'Tålmodig kopi'), desc: l('', ''), v: {} },
  { id: 'ravn16a', level: 16, name: l('Pickpocket', 'Lommetyv'), desc: l('', ''), v: {} },
  { id: 'ravn16b', level: 16, name: l('Lies in Wait', 'Ligger på lur'), desc: l('', ''), v: {} },
  { id: 'ravn20a', level: 20, name: l('Solid Shadows', 'Solide skygger'), desc: l('', ''), v: {} },
  { id: 'ravn20b', level: 20, name: l('One Too Many', 'Én for mye'), desc: l('', ''), v: {} },
];
