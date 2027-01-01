/** Turns charms, perks and mutators into plain numbers. Recomputed only when something is picked. */
import { CHARMS, charmCount } from '@/content/charms';
import { DASH, HEROES, HERO_COMMON, STEADY } from '@/content/heroes';
import { PERKS } from '@/content/workbench';
import type { HeroId } from './types';

export interface HeroMods {
  speed: number; range: number; dmg: number; rate: number; crit: number; critMul: number; ap: number;
  night: number; first: number; collectPer: number; collectCap: number; lampRate: number; lampR: number; /** and further, by the Lamp */ lampFar: number;
  steadyT: number; steadyRate: number; steadyPierce: number; steadyDmg: number; restless: number; afterDash: number; afterDashT: number;
  split: number; splitMul: number; bounce: number; bounceMul: number; pierce: number; splash: number; splashR: number;
  chill: number; chillT: number; burn: number; burnT: number; freeze: number; freezeIcd: number; execute: number;
  volleyEvery: number; volleyN: number; volleyMul: number; fullDraw: number; fullDrawMul: number; crane: number; cranePeriod: number; craneMul: number; craneRange: number;
  socks: number; socksN: number; socksMul: number; pennies: number; penniesR: number;
  pickup: number; coin: number; q: number; ult: number; dash: number; lavender: number; lavenderR: number; lavenderT: number;
  baton: number; batonR: number; foreman: number; foremanR: number; key: number; keyR: number; keyT: number; echo: number; echoDelay: number;
  /** Saga: her third stroke, extra; and more than 0 when it goes all the way round: how much harder it hits then */ chop: number; turn: number; /** Rune: how much more the ink splashes */ ink: number;
  /** charge of the great ability per drop of oil */ oil: number;
  /** new forms of the abilities: charm ids, or '' */ qe: string; re: string;
  /** Watchtowers aim along: extra damage */ spotter: number;
  /** × the rest of a alone, extra charges on a, how full the great ability can be (1 or 2), extra points at the start, × the time between great moments of towers */ a: number; charges: number; rMax: number; points: number; act: number;
  /** how much faster than others this hero shakes towers free */ free: number; startCharge: number; options: number; freeRerolls: number; luck: number;
}
const v = (id: string): Record<string, number> => CHARMS[id].v;
const pv = (id: string): Record<string, number> => PERKS[id].v;
export function heroMods(hero: HeroId, charms: readonly string[], perks: readonly string[]): HeroMods {
  const d = HEROES[hero], n = (id: string): number => charmCount(charms, id), has = (id: string): boolean => perks.includes(id);
  const stack = (id: string, k: string): number => n(id) * v(id)[k];
  const less = (id: string, k: string): number => Math.pow(1 - v(id)[k], n(id));   // diminishing reductions
  const evo = (k: 'q' | 'r'): string => charms.find((id) => CHARMS[id]?.evo === k) ?? '';
  return {
    speed: d.speed * (1 + stack('feltsoles', 'speed') + (has('soles') ? pv('soles').speed : 0)),
    range: d.range * (1 + stack('longgrain', 'range')), dmg: 1 + stack('brasstip', 'dmg') + stack('whetstone', 'dmg') + stack('longgrain', 'dmg') + (has('yew1') ? pv('yew1').dmg : 0) + (has('yew2') ? pv('yew2').dmg : 0),
    rate: stack('waxstring', 'rate') + (has('bowyer') ? pv('bowyer').rate : 0), crit: d.crit + stack('sharpeye', 'crit') + stack('snowbead', 'crit'), critMul: d.critMul, ap: d.ap + stack('whetstone', 'ap'),
    night: stack('nightcap', 'dmg'), first: stack('firstimpression', 'dmg'), collectPer: v('collector').per / Math.max(1, n('collector')), collectCap: stack('collector', 'cap'),
    lampRate: stack('lampkeeper', 'rate'), lampR: v('lampkeeper').r, lampFar: stack('lampkeeper', 'far'),
    steadyT: STEADY.t - (has('metronome') ? pv('metronome').t : 0), steadyRate: n('restless') || hero === 'saga' ? 0 : STEADY.rate + (has('metronome') ? pv('metronome').rate : 0), steadyPierce: stack('steadyhand', 'pierce'), steadyDmg: stack('steadyhand', 'dmg'),
    restless: stack('restless', 'rate'), afterDash: stack('afterdash', 'rate'), afterDashT: v('afterdash').dur,
    split: n('splitquill'), splitMul: v('splitquill').mul, bounce: d.bounce + n('ricochet'), bounceMul: d.bounce ? Math.max(d.bounceMul, v('ricochet').mul) : v('ricochet').mul, pierce: d.pierce, splash: (d.splash ?? 0) + stack('bigbuttons', 'mul'), splashR: d.splashR ? d.splashR + (n('bigbuttons') ? 0.4 : 0) : v('bigbuttons').r,
    chill: n('coldthread') ? less('coldthread', 'slow') : 1, chillT: v('coldthread').dur, burn: d.burn + stack('sulphurtip', 'burn'), burnT: Math.max(d.burnT, v('sulphurtip').dur),
    freeze: n('snowbead') ? v('snowbead').dur : 0, freezeIcd: v('snowbead').icd, execute: stack('pinningneedle', 'hp'),
    volleyEvery: n('sparehands') ? v('sparehands').every - (n('sparehands') - 1) : 0, volleyN: v('sparehands').n, volleyMul: v('sparehands').mul, fullDraw: n('fulldraw') ? v('fulldraw').t : 0, fullDrawMul: v('fulldraw').mul,
    crane: n('papercrane'), cranePeriod: v('papercrane').period, craneMul: v('papercrane').mul, craneRange: v('papercrane').range,
    socks: n('woolsocks') ? v('woolsocks').dist / n('woolsocks') : 0, socksN: v('woolsocks').n, socksMul: v('woolsocks').mul,
    pennies: stack('hotpennies', 'mul'), penniesR: v('hotpennies').r,
    pickup: HERO_COMMON.pickup * (1 + stack('deeppockets', 'pickup') + (has('magnet') ? pv('magnet').pickup : 0)), coin: stack('deeppockets', 'coin'), q: less('quickfingers', 'q'), ult: 1 + stack('pocketwatch', 'ult'),
    dash: DASH.cd * less('feltsoles', 'dash') * (has('tumble') ? 1 - pv('tumble').dash : 1), lavender: stack('lavendersachet', 'mul'), lavenderR: v('lavendersachet').r, lavenderT: v('lavendersachet').dur,
    baton: stack('baton', 'rate'), batonR: v('baton').r, foreman: has('foreman') ? pv('foreman').rate : 0, foremanR: pv('foreman').r, key: stack('masterkey', 'rate'), keyR: v('masterkey').r, keyT: v('masterkey').dur, echo: stack('echo', 'mul'), echoDelay: v('echo').delay,
    chop: stack('waltz', 'dmg') + (hero === 'saga' && has('metronome') ? pv('metronome').chop : 0), turn: stack('fullturn', 'dmg'), ink: stack('indelible', 'mul'),
    oil: stack('oilcan', 'charge'), qe: evo('q'), re: evo('r'), spotter: stack('spotter', 'dmg'), a: 1, charges: 0, rMax: 1, points: 0, act: 1,
    free: 1 + (has('loosen') ? pv('loosen').free * 1.5 : 0), startCharge: has('warmup') ? pv('warmup').charge : 0, options: 3 + (has('fourth') ? pv('fourth').n : 0), freeRerolls: has('reroll') ? pv('reroll').n : 0, luck: has('luck') ? pv('luck').luck : 0,
  };
}
export interface TeamMods {
  build: number; upgrade: number; sell: number; barrier: number; /** barricades mend, share per second */ mend: number; lampHp: number; lampHeal: number; towerRate: number; gold: number; early: number;
  /** pay per pest; share that is banked at once; extra for a clean wave (and nothing for others); lucky large coins: odds and value; oil odds */ bounty: number; atOnce: number; stakes: number; gild: number; gildValue: number; oilOdds: number; oilAlways: boolean;
  /** the Lamp's steps: price, health they add, reach, burn and dazzle of the light, extra damage pests in it take */ lampCost: number; lampSteps: number; lampLight: number; lampBurn: number; lampDazzle: number; lampExpose: number;
  /** partnerships, 0 = not made */ perfume: number; perfumeR: number; perfumeIcd: number; perfumeSplash: number; thermal: number; fuse: number; parade: number; paradeLess: number; toll: number; tollR: number;
  /** how long towers stay jammed */ jam: number;
  /** what cards and stars change about the reactions */ react: ReactMods; /** on top of the multiplier for weak */ weak: number; /** extra damage of towers while the Hearth is low */ lasthope: number;
}
/** Steam: radius and share for the others. Blast: × radius and damage. Wildfire: more bodies, × time. Cracked armour: ×. Ice roots: longer, and so near the next is held too. Seeds: more of them, and do they mark. chain: links of the chain reaction. coins: for each reaction. */
export interface ReactMods { steamR: number; steamMul: number; blastR: number; blastDmg: number; fireN: number; fireT: number; crackMul: number; holdT: number; holdNext: number; seedN: number; seedMark: boolean; chain: number; coins: number }
export const NO_REACT: Readonly<ReactMods> = { steamR: 0, steamMul: 0, blastR: 1, blastDmg: 1, fireN: 0, fireT: 1, crackMul: 1, holdT: 0, holdNext: 0, seedN: 0, seedMark: false, chain: 0, coins: 0 };
/** Effects shared by the whole team: perks count once, charms add up over players, partnerships count once. */
export function teamMods(heroes: readonly { charms: readonly string[]; perks: readonly string[] }[]): TeamMods {
  const any = (id: string): boolean => heroes.some((h) => h.perks.includes(id)), sum = (id: string): number => heroes.reduce((a, h) => a + charmCount(h.charms, id), 0), on = (id: string, k: string): number => (sum(id) ? v(id)[k] : 0);
  const cost = Math.pow(1 - v('thrift').cost, Math.min(4, sum('thrift')));
  return {
    build: cost, upgrade: cost * (any('discount') ? 1 - pv('discount').cost : 1), sell: any('receipts') ? 1 : 0.75, barrier: 1 + Math.min(4, sum('sewingkit')) * v('sewingkit').hp + (any('longerpins') ? pv('longerpins').hp : 0), mend: Math.min(4, sum('sewingkit')) * v('sewingkit').mend,
    lampHp: any('wick1') ? pv('wick1').hp : 0, lampHeal: (any('wick2') ? pv('wick2').heal : 0) + Math.min(2, sum('lampkeeper')) * v('lampkeeper').heal,
    towerRate: on('grandfatherclock', 'rate'), gold: (any('purse1') ? pv('purse1').gold : 0) + (any('purse2') ? pv('purse2').gold : 0), early: any('earlybird') ? 1 + pv('earlybird').more : 1,
    bounty: (1 + on('openpurse', 'more')) * Math.pow(1 - v('advance').less, Math.min(4, sum('advance'))), atOnce: sum('openpurse') ? 0 : 1, stakes: on('stakes', 'win'), gild: sum('gilder') ? Math.min(3, sum('gilder')) / v('gilder').odds : 0, gildValue: v('gilder').value, oilOdds: sum('oilcan') ? v('oilcan').odds : 1, oilAlways: sum('oilcan') > 0,
    lampCost: cost * (any('lampdeal') ? 1 - pv('lampdeal').cost : 1), lampSteps: 1, lampLight: 1 + on('readinglight', 'r'), lampBurn: 1, lampDazzle: 1, lampExpose: on('readinglight', 'dmg'),
    perfume: on('perfume', 'dmg'), perfumeR: v('perfume').r, perfumeIcd: v('perfume').icd, perfumeSplash: v('perfume').splash, thermal: on('thermal', 'dmg'), fuse: on('fuse', 'dmg'), parade: on('parade', 'dmg'), paradeLess: on('parade', 'less'), toll: on('tollbar', 'more'), tollR: v('tollbar').r, jam: 1, react: { ...NO_REACT }, weak: 0, lasthope: 0,
  };
}
