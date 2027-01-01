/** Boons: small lights for the rest of the night, chosen at a beacon. Plain on purpose: they feed what one is already doing. What goes beyond numbers stands in sim/arms/bends.ts. */
import { l } from '@/content/text';
import type { BoonDef } from './shapes';

type Pair = [en: string, no: string];
const B = (id: string, name: Pair, desc: Pair, more: Partial<BoonDef>): BoonDef => ({ id, name: l(...name), desc: l(...desc), weight: 1, rarity: 0, stacks: true, ...more });
const LIST: BoonDef[] = [
  B('brightwick', ['Brighter Spark', 'Klarere gnist'], ['12 % more damage.', '12 % mer skade.'], { stats: (s, n) => { s.might += 0.12 * n; } }),
  B('warmhands', ['Warm Hands', 'Varme hender'], ['Weapons work 10 % faster.', 'Våpnene jobber 10 % raskere.'], { stats: (s, n) => { s.haste += 0.1 * n; } }),
  B('longshadow', ['Long Shadow', 'Lang skygge'], ['Areas are 12 % larger.', 'Områder er 12 % større.'], { stats: (s, n) => { s.area += 0.12 * n; } }),
  B('steadyflame', ['Steady Flame', 'Stø flamme'], ['Things last 15 % longer, fire and poison are 15 % stronger.', 'Ting varer 15 % lenger, ild og gift er 15 % sterkere.'], { weight: 0.8, stats: (s, n) => { s.lasting += 0.15 * n; s.ails += 0.15 * n; } }),
  B('lightstep', ['Light Step', 'Lett på tå'], ['Walk 8 % faster.', 'Går 8 % raskere.'], { stats: (s, n) => { s.speed += 0.08 * n; } }),
  B('goodsupper', ['A Good Supper', 'God kveldsmat'], ['25 more health, and you have it at once.', '25 mer helse, og du får den med en gang.'], { hp: 25 }),
  B('nightlight', ['Glow-Worm', 'Sankthansorm'], ['Mends 0.4 a second.', 'Lapper 0,4 i sekundet.'], { weight: 0.8, stats: (s, n) => { s.regen += 0.4 * n; } }),
  B('thickwool', ['Thick Wool', 'Tykk ull'], ['Every blow is felt 2 less.', 'Hvert slag kjennes 2 mindre.'], { weight: 0.8, stats: (s, n) => { s.armour += 2 * n; } }),
  B('mothlight', ['Firefly', 'Ildflue'], ['Glimmers come from half as far again.', 'Glimt kommer fra halvannen gang så langt unna.'], { weight: 0.8, stats: (s, n) => { s.magnet *= 1 + 0.5 * n; } }),
  B('goodomen', ['Good Omen', 'Godt varsel'], ['15 % more luck.', '15 % mer flaks.'], { weight: 0.8, stats: (s, n) => { s.luck += 0.15 * n; } }),
  B('keeneye', ['Keen Eye', 'Skarpt blikk'], ['8 % more telling hits.', '8 % flere kritiske treff.'], { stats: (s, n) => { s.crit += 0.08 * n; } }),
  B('oddcoin', ['Coin with a Hole', 'Mynt med hull i'], ['20 % more gold for the rest of the night.', '20 % mer gull resten av natta.'], { weight: 0.7, stats: (s, n) => { s.greed += 0.2 * n; } }),
  B('earlybird', ['Early Riser', 'Morgenfugl'], ['Glimmers count 10 % more.', 'Glimt teller 10 % mer.'], { weight: 0.8, stats: (s, n) => { s.growth += 0.1 * n; } }),
  B('secondwind', ['Second Wind', 'Ny giv'], ['For three seconds after a dash, weapons work 40 % faster.', 'I tre sekunder etter et byks jobber våpnene 40 % raskere.'], { rarity: 1, weight: 0.7, stacks: false }),
  B('sparespark', ['Spare Spark', 'Reservegnist'], ['One more of everything.', 'Én til av alt.'], { rarity: 3, weight: 0.25, stats: (s, n) => { s.amount += n; } }),
];
export const BOONS: Record<string, BoonDef> = Object.fromEntries(LIST.map((b) => [b.id, b]));
export const BOON_IDS: string[] = LIST.map((b) => b.id);
