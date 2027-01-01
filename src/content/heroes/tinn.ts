import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'tinn', name: l('Tinn', 'Tinn'), role: l('Captain', 'Kaptein'), title: l('Major', 'Major'),
  desc: l('Slow to load. Goes straight through a queue. Disapproves of queues.', 'Treg å lade. Går tvers gjennom en kø. Har lite til overs for køer.'),
  bow: { name: l('Crossbow', 'Armbrøst'), desc: l('Heavy bolts that pass through up to four pests in a line and care little for armour.', 'Tunge bolter som går gjennom opptil fire skadedyr på rad, og som bryr seg lite om panser.') },
  speed: 5.5, range: 10, dmg: 20.8, period: 1.28, arrow: 'bolt', arrowSpeed: 34, crit: 0.05, critMul: 2, pierce: 3, bounce: 0, bounceMul: 0, ap: 6, burn: 0, burnT: 0, knock: 0.35,
  element: '', melee: false, steady: true, air: true, echo: 'a',
  abilities: ['punchbolt', 'anchorbolt', 'onmymark', 'holdline'],
  unlock: { kind: 'stars', n: 4 },
  ratings: { power: 4, reach: 3, crowd: 4, control: 5, support: 2 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'punchbolt', hero: 'tinn', slot: 'a', name: l('Punch Bolt', 'Dundrebolt'), element: 'near', cd: same(9), n: { mul: same(3.2), knock: same(4.5) },
    desc: l('One enormous bolt through everything in a line. What survives is moved back a good way.', 'Én diger bolt gjennom alt på rekke. Det som overlever, blir flyttet et godt stykke tilbake.'),
    forms: [{ id: 'doubleload', name: l('Double Load', 'Dobbel ladning'), desc: l('', ''), v: {} }, { id: 'naileddown', name: l('Nailed Down', 'Naglet fast'), desc: l('', ''), v: {} }] },
  { id: 'anchorbolt', hero: 'tinn', slot: 'b', name: l('Anchor Bolt', 'Ankerbolt'), element: '', cd: [13, 12, 11, 9.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'longchain', name: l('Long Chain', 'Lang kjetting'), desc: l('', ''), v: {} }, { id: 'clipped', name: l('Clipped Wings', 'Stekkede vinger'), desc: l('', ''), v: {} }] },
  { id: 'onmymark', hero: 'tinn', slot: 'c', name: l('On My Mark', 'På mitt signal'), element: '', cd: [18, 17, 16, 14], n: {}, lasts: 'dur',
    desc: l('', ''),
    forms: [{ id: 'allatonce', name: l('All at Once', 'Alle på én gang'), desc: l('', ''), v: {} }, { id: 'standingorder', name: l('Standing Order', 'Stående ordre'), desc: l('', ''), v: {} }] },
  { id: 'holdline', hero: 'tinn', slot: 'r', name: l('Hold the Line', 'Hold linja'), element: '', cd: same(75), n: { guards: same(4), dur: same(14), guardHp: same(260), guardDmg: same(16) },
    desc: l('Four tin guards block the road for {dur} seconds, and everything that stands guard is mended.', 'Fire tinnvakter sperrer veien i {dur} sekunder, og alt som står vakt, blir reparert.'),
    forms: [{ id: 'reserves', name: l('The Reserves', 'Reservene'), desc: l('', ''), v: {} }, { id: 'powderkegs', name: l('Powder Kegs', 'Kruttønner'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'tinn4a', level: 4, name: l('Kneel', 'På kne'), desc: l('', ''), v: {} },
  { id: 'tinn4b', level: 4, name: l('Lighter Stock', 'Lettere kolbe'), desc: l('', ''), v: {} },
  { id: 'tinn8a', level: 8, name: l('Recoil', 'Rekyl'), desc: l('', ''), v: {} },
  { id: 'tinn8b', level: 8, name: l('Traffic Jam', 'Kø'), desc: l('', ''), v: {} },
  { id: 'tinn16a', level: 16, name: l('Clear Orders', 'Klare ordre'), desc: l('', ''), v: {} },
  { id: 'tinn16b', level: 16, name: l('Heavy Chain', 'Tung kjetting'), desc: l('', ''), v: {} },
  { id: 'tinn20a', level: 20, name: l('One Stays', 'Én blir igjen'), desc: l('', ''), v: {} },
  { id: 'tinn20b', level: 20, name: l('Good Neighbours', 'Gode naboer'), desc: l('', ''), v: {} },
];
