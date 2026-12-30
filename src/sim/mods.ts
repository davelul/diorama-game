/** Turns charms, perks and mutators into plain numbers. Recomputed only when something is picked. */
import { CHARMS, charmCount } from '@/content/charms';
import { DASH, HEROES, HERO_COMMON, STEADY } from '@/content/heroes';
import { PERKS } from '@/content/workbench';
import type { HeroId } from './types';

export interface HeroMods {
  hp: number; regen: number; speed: number; taken: number; range: number; dmg: number; rate: number; crit: number; critMul: number; ap: number;
  night: number; first: number; collectPer: number; collectCap: number; lampRate: number; lampR: number;
  steadyT: number; steadyRate: number; steadyPierce: number; steadyDmg: number; restless: number; afterDash: number; afterDashT: number;
  split: number; splitMul: number; bounce: number; bounceMul: number; pierce: number; splash: number; splashR: number;
  chill: number; chillT: number; burn: number; burnT: number; freeze: number; freezeIcd: number; execute: number;
  volleyEvery: number; volleyN: number; volleyMul: number; fullDraw: number; fullDrawMul: number; crane: number; cranePeriod: number; craneMul: number; craneRange: number;
  socks: number; socksN: number; socksMul: number; thorns: number; pennies: number; penniesR: number; gild: number; gildValue: number;
  pickup: number; coin: number; q: number; ult: number; dash: number; lavender: number; lavenderR: number; lavenderT: number;
  baton: number; batonR: number; key: number; keyR: number; keyT: number; echo: number; echoDelay: number; encore: number; lastMatch: number; lastMatchR: number; lastMatchHp: number;
  revive: number; startCharge: number; options: number; freeRerolls: number; luck: number;
}
const v = (id: string): Record<string, number> => CHARMS[id].v;
const pv = (id: string): Record<string, number> => PERKS[id].v;
export function heroMods(hero: HeroId, charms: readonly string[], perks: readonly string[]): HeroMods {
  const d = HEROES[hero], n = (id: string): number => charmCount(charms, id), has = (id: string): boolean => perks.includes(id);
  const stack = (id: string, k: string): number => n(id) * v(id)[k];
  const less = (id: string, k: string): number => Math.pow(1 - v(id)[k], n(id));   // diminishing reductions
  return {
    hp: d.hp + stack('hardwood', 'hp') + stack('thorncoat', 'hp') + (has('varnish1') ? pv('varnish1').hp : 0), regen: HERO_COMMON.regen + stack('hardwood', 'regen'),
    speed: d.speed * (1 + stack('feltsoles', 'speed') + stack('springheel', 'speed') + (has('soles') ? pv('soles').speed : 0)), taken: less('thimblehelm', 'taken'),
    range: d.range * (1 + stack('longgrain', 'range')), dmg: 1 + stack('brasstip', 'dmg') + stack('whetstone', 'dmg') + (has('yew1') ? pv('yew1').dmg : 0) + (has('yew2') ? pv('yew2').dmg : 0),
    rate: stack('waxstring', 'rate'), crit: d.crit + stack('sharpeye', 'crit') + stack('snowbead', 'crit'), critMul: d.critMul, ap: d.ap + stack('whetstone', 'ap'),
    night: stack('nightcap', 'dmg'), first: stack('firstimpression', 'dmg'), collectPer: v('collector').per / Math.max(1, n('collector')), collectCap: stack('collector', 'cap'),
    lampRate: stack('lampkeeper', 'rate'), lampR: v('lampkeeper').r,
    steadyT: STEADY.t - (has('metronome') ? pv('metronome').t : 0), steadyRate: n('restless') ? 0 : STEADY.rate + (has('metronome') ? pv('metronome').rate : 0), steadyPierce: stack('steadyhand', 'pierce'), steadyDmg: stack('steadyhand', 'dmg'),
    restless: stack('restless', 'rate'), afterDash: stack('afterdash', 'rate'), afterDashT: v('afterdash').dur,
    split: n('splitquill'), splitMul: v('splitquill').mul, bounce: d.bounce + n('ricochet'), bounceMul: d.bounce ? Math.max(d.bounceMul, v('ricochet').mul) : v('ricochet').mul, pierce: d.pierce, splash: stack('bigbuttons', 'mul'), splashR: v('bigbuttons').r * (n('bigbuttons') > 1 ? 1.25 : 1),
    chill: n('coldthread') ? less('coldthread', 'slow') : 1, chillT: v('coldthread').dur, burn: d.burn + stack('sulphurtip', 'burn'), burnT: Math.max(d.burnT, v('sulphurtip').dur),
    freeze: n('snowbead') ? v('snowbead').dur : 0, freezeIcd: v('snowbead').icd, execute: stack('pinningneedle', 'hp'),
    volleyEvery: n('sparehands') ? v('sparehands').every - (n('sparehands') - 1) : 0, volleyN: v('sparehands').n, volleyMul: v('sparehands').mul, fullDraw: n('fulldraw') ? v('fulldraw').t : 0, fullDrawMul: v('fulldraw').mul,
    crane: n('papercrane'), cranePeriod: v('papercrane').period, craneMul: v('papercrane').mul, craneRange: v('papercrane').range,
    socks: n('woolsocks') ? v('woolsocks').dist / n('woolsocks') : 0, socksN: v('woolsocks').n, socksMul: v('woolsocks').mul, thorns: stack('thorncoat', 'dmg'),
    pennies: stack('hotpennies', 'mul'), penniesR: v('hotpennies').r, gild: n('gilder') ? 1 / v('gilder').odds : 0, gildValue: v('gilder').value,
    pickup: HERO_COMMON.pickup * (1 + stack('deeppockets', 'pickup') + (has('magnet') ? pv('magnet').pickup : 0)), coin: stack('deeppockets', 'coin'), q: less('quickfingers', 'q'), ult: 1 + stack('pocketwatch', 'ult'),
    dash: DASH.cd * less('springheel', 'dash') * (has('tumble') ? 1 - pv('tumble').dash : 1), lavender: stack('lavendersachet', 'mul'), lavenderR: v('lavendersachet').r, lavenderT: v('lavendersachet').dur,
    baton: stack('baton', 'rate'), batonR: v('baton').r, key: stack('masterkey', 'rate'), keyR: v('masterkey').r, keyT: v('masterkey').dur, echo: stack('echo', 'mul'), echoDelay: v('echo').delay, encore: stack('encore', 'left'),
    lastMatch: n('lastmatch') ? v('lastmatch').mul : 0, lastMatchR: v('lastmatch').r, lastMatchHp: v('lastmatch').hp,
    revive: has('glue') ? pv('glue').mul : 1, startCharge: has('warmup') ? pv('warmup').charge : 0, options: 3 + (has('fourth') ? pv('fourth').n : 0), freeRerolls: has('reroll') ? pv('reroll').n : 0, luck: has('luck') ? pv('luck').luck : 0,
  };
}
export interface TeamMods { build: number; upgrade: number; sell: number; barrier: number; lampHp: number; lampHeal: number; towerRate: number; gold: number }
/** Effects shared by the whole team: perks count once, charms add up over players. */
export function teamMods(heroes: readonly { charms: readonly string[]; perks: readonly string[] }[]): TeamMods {
  const any = (id: string): boolean => heroes.some((h) => h.perks.includes(id)); const sum = (id: string): number => heroes.reduce((a, h) => a + charmCount(h.charms, id), 0);
  const cost = Math.pow(1 - v('thrift').cost, Math.min(4, sum('thrift')));
  return {
    build: cost, upgrade: cost * (any('discount') ? 1 - pv('discount').cost : 1), sell: any('receipts') ? 1 : 0.75, barrier: 1 + Math.min(4, sum('sewingkit')) * v('sewingkit').hp + (any('longerpins') ? pv('longerpins').hp : 0),
    lampHp: any('wick1') ? pv('wick1').hp : 0, lampHeal: (any('wick2') ? pv('wick2').heal : 0) + Math.min(2, sum('lampkeeper')) * v('lampkeeper').heal,
    towerRate: Math.min(2, sum('grandfatherclock')) * v('grandfatherclock').rate, gold: (any('purse1') ? pv('purse1').gold : 0) + (any('purse2') ? pv('purse2').gold : 0),
  };
}
