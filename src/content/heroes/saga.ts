import type { AbilityDef, HeroDef, TalentDef } from './def';
import { same } from './def';
import { CHARMS } from '../charms';
import { l } from '../text';

export const hero: HeroDef = {
  id: 'saga', name: l('Saga', 'Saga'), role: l('Blade', 'Sverd'), title: l('The Mended', 'Den lappede'),
  desc: l('Has been broken before. Did not care for it.', 'Har vært knust før. Likte det ikke.'),
  bow: { name: l('Letter Opener', 'Brevåpneren'), desc: l('A brass blade that sweeps everything in front of her: left, right, and a third stroke from above that stuns and pushes. She jumps for whatever flies.', 'Et messingblad som feier alt foran henne: venstre, høyre, og et tredje slag ovenfra som lammer og dytter. Det som flyr, hopper hun etter.') },
  speed: 6.6, range: 3.4, dmg: 9.7, period: 0.5, arrow: 'shard', arrowSpeed: 26, crit: 0.08, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 4, burn: 0, burnT: 0, knock: 0,
  element: '', melee: true, steady: false, air: false, echo: 'a',
  abilities: ['goldseam', 'risingcut', 'answer', 'shards'],
  unlock: { kind: 'start' },
  ratings: { power: 5, reach: 1, crowd: 5, control: 3, support: 1 },
};

export const abilities: readonly [AbilityDef, AbilityDef, AbilityDef, AbilityDef] = [
  { id: 'goldseam', hero: 'saga', slot: 'a', name: l('Gold Seam', 'Gullsøm'), element: 'near', cd: same(8), n: { /* on the way through */ cut: same(1), mul: same(2.6), /* the seam hangs for so long, then bursts */ dur: same(0.7) },
    desc: l('Darts straight through a line of pests. A seam of gold stays in the air behind her, and bursts a moment later.', 'Farer tvers gjennom en rekke skadedyr. En søm av gull blir hengende i lufta bak henne og sprenges et øyeblikk etter.'),
    forms: [{ id: 'goldwire', name: l('Gold Wire', 'Gulltråd'), desc: l('', ''), v: {} }, { id: 'goodasnew', name: l('Good as New', 'God som ny'), desc: l('', ''), v: {} }] },
  { id: 'risingcut', hero: 'saga', slot: 'b', name: l('Skyward Cut', 'Himmelhugg'), element: '', cd: [11, 10, 9.5, 8.5], n: {},
    desc: l('', ''),
    forms: [{ id: 'oncemore', name: l('Once More', 'En gang til'), desc: l('', ''), v: {} }, { id: 'hardground', name: l('Hard Ground', 'Hard bakke'), desc: l('', ''), v: {} }] },
  { id: 'answer', hero: 'saga', slot: 'c', name: l('Answer in Kind', 'Svar på tiltale'), element: '', cd: [16, 15, 14, 12], n: {},
    desc: l('', ''),
    forms: [{ id: 'mirrorsteel', name: l('Mirror Steel', 'Speilstål'), desc: l('', ''), v: {} }, { id: 'inherlee', name: l('In Her Lee', 'I ly av henne'), desc: l('', ''), v: {} }] },
  { id: 'shards', hero: 'saga', slot: 'r', name: l('Shards', 'Skår'), element: '', cd: same(70), n: { dur: same(3.2), tick: same(0.2), mul: same(0.36), slow: same(0.7), speed: same(0.15), end: same(5), endR: same(5), stun: same(0.8), knock: same(1.6) },
    desc: l('Goes to pieces for {dur} seconds and sweeps the road around her with them. Then she is mended, with a blow of gold.', 'Går i knas i {dur} sekunder og feier veien rundt seg med bitene. Så blir hun hel igjen, med et smell av gull.'),
    forms: [{ id: 'dinnerservice', name: l('More Pieces', 'Flere biter'), desc: l('', ''), v: {} }, { id: 'strongermended', name: l('Strongest at the Joins', 'Sterkest i skjøtene'), desc: l('', ''), v: {} }] },
];

/** Two at 4, 8, 16 and 20; the three at 12 are everybody's (dash12.ts). */
export const talents: readonly TalentDef[] = [
  { id: 'saga4a', level: 4, name: l('Fourth Beat', 'Fjerde slag'), desc: l('', ''), v: {} },
  { id: 'saga4b', level: 4, name: l('Long Arm', 'Lang arm'), desc: l('', ''), v: {} },
  { id: 'saga8a', level: 8, name: l('Turn Around', 'Snu'), desc: l('', ''), v: {} },
  { id: 'saga8b', level: 8, name: l('Gold Road', 'Gullvei'), desc: l('', ''), v: {} },
  { id: 'saga16a', level: 16, name: l('With Interest', 'Rentes rente'), desc: l('', ''), v: {} },
  { id: 'saga16b', level: 16, name: l('Caught in the Air', 'Tatt i lufta'), desc: l('', ''), v: {} },
  { id: 'saga20a', level: 20, name: l('Undertow', 'Understrøm'), desc: l('', ''), v: {} },
  { id: 'saga20b', level: 20, name: l('Whole Again', 'Hel igjen'), desc: l('', ''), v: {} },
];

/** Saga's chain. arc = half angle; the third stroke: damage, reach, stun and push, and how much longer it takes; lapse = seconds without a stroke before the chain begins again; shard = a splinter's share */
export const SWING = { arc: 1.31, chopArc: 0.79, chop: 1.8, chopReach: 1.12, stun: 0.38, knock: 1, rest: 1.5, lapse: 1.4, shard: 0.7 } as const;
/** Seconds from the start of a stroke (event `swing`) until it lands, by step; step 0 does not exist. */
export const SWING_HIT = [0, 0.09, 0.09, 0.17] as const;
/** Shards: how far the whirl of porcelain reaches while HF.SHARDS is set. */
export const SHARDS_R = 3.6;
/** The same with the charm that makes her a full dinner service. */
export const shardsReach = (charms: readonly string[]): number => SHARDS_R * (charms.includes('dinnerservice') ? 1 + CHARMS.dinnerservice.v.r : 1);
