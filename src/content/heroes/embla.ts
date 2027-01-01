import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'embla', name: l('Embla', 'Embla'), role: l('Dragon tamer', 'Dragetemmer'), title: l("Somebody's Mother", 'Moren til noen'),
  desc: l('', ''),
  bow: { name: l('', ''), desc: l('', '') },
  speed: 5.9, range: 8.5, dmg: 12, period: 0.5, arrow: 'spark', arrowSpeed: 20, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 1, burn: 3, burnT: 2, knock: 0, splash: 0.4, splashR: 1.1,
  element: 'fire', melee: false, steady: false, air: true, echo: 'a', soon: true,
  abilities: ['fetch', 'breath', 'swallow', 'ride'],
  unlock: { kind: 'dust', n: 350 },
  ratings: { power: 4, reach: 4, crowd: 3, control: 4, support: 2 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'fetch', hero: 'embla', slot: 'a', name: l('Fetch', 'Hent'), element: '', cd: [9.5, 9, 8.5, 7.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'bothclaws', name: l('Both Claws', 'Begge klør'), desc: l('', ''), v: {} }, { id: 'fromhighup', name: l('From High Up', 'Høyt oppefra'), desc: l('', ''), v: {} }] },
  { id: 'breath', hero: 'embla', slot: 'b', name: l('Long Breath', 'Langt pust'), element: '', cd: [11, 10, 9.5, 8.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'scorched', name: l('Scorched Ground', 'Svidd jord'), desc: l('', ''), v: {} }, { id: 'headwind', name: l('Headwind', 'Motvind'), desc: l('', ''), v: {} }] },
  { id: 'swallow', hero: 'embla', slot: 'c', name: l('Swallow', 'Svelg'), element: '', cd: [20, 20, 19.5, 19], n: {}, lasts: 'dur',
    desc: l('', ''),
    forms: [{ id: 'twoflavours', name: l('Two Flavours', 'To smaker'), desc: l('', ''), v: {} }, { id: 'pardon', name: l('Pardon', 'Unnskyld'), desc: l('', ''), v: {} }] },
  { id: 'ride', hero: 'embla', slot: 'r', name: l('Off the Ground', 'Til værs'), element: '', cd: [70, 70, 70, 70], n: {},
    desc: l('', ''),
    forms: [{ id: 'wingbeats', name: l('Wingbeats', 'Vingeslag'), desc: l('', ''), v: {} }, { id: 'motheriswatching', name: l('Mother Is Watching', 'Mor følger med'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'embla4a', level: 4, name: l('Long Leash', 'Langt bånd'), desc: l('', ''), v: {} },
  { id: 'embla4b', level: 4, name: l('Stay', 'Bli'), desc: l('', ''), v: {} },
  { id: 'embla8a', level: 8, name: l('Not There, There', 'Ikke der, der'), desc: l('', ''), v: {} },
  { id: 'embla8b', level: 8, name: l('Snack', 'Matbit'), desc: l('', ''), v: {} },
  { id: 'embla16a', level: 16, name: l('Deep Lungs', 'Dype lunger'), desc: l('', ''), v: {} },
  { id: 'embla16b', level: 16, name: l('Good Appetite', 'God appetitt'), desc: l('', ''), v: {} },
  { id: 'embla20a', level: 20, name: l('Passengers', 'Passasjerer'), desc: l('', ''), v: {} },
  { id: 'embla20b', level: 20, name: l('Window Seat', 'Vindusplass'), desc: l('', ''), v: {} },
];
