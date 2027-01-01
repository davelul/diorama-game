/** The 16 talismans of the Night Horde, five levels each. `stats` works the whole level in, not one step at a time. Each is the key to at least one evolution (weapons.ts). */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import type { PassiveId } from '../types';
import type { PassiveDef } from './shapes';

type Pair = [en: string, no: string];
const P = (id: PassiveId, name: Pair, desc: Pair, levels: [Pair, Pair, Pair, Pair, Pair], stats: PassiveDef['stats'], more: Partial<PassiveDef> = {}): PassiveDef => ({ id, name: l(...name), desc: l(...desc), levels: levels.map((s): L => l(...s)), weight: 1, rarity: 0, stats, ...more });
/** n steps of `a`, and `last` for the fifth */
const up = (n: number, a: number, last = a): number => Math.min(4, n) * a + (n >= 5 ? last : 0);

export const PASSIVES: Record<PassiveId, PassiveDef> = {
  whetstone: P('whetstone', ['Whetstone', 'Brynet'], ['Sharper everything: more damage.', 'Kvassere alt mulig: mer skade.'],
    [['10 % more damage', '10 % mer skade'], ['10 % more damage', '10 % mer skade'], ['10 % more damage, shots pass through one more', '10 % mer skade, skudd går gjennom ett til'], ['10 % more damage', '10 % mer skade'], ['20 % more damage', '20 % mer skade']],
    (s, n) => { s.might += up(n, 0.1, 0.2); if (n >= 3) s.pierce += 1; }),
  clockwork: P('clockwork', ['Sky Clock', 'Himmeluret'], ['Every weapon ticks a little faster.', 'Alle våpen tikker litt raskere.'],
    [['Weapons 8 % faster', 'Våpen 8 % raskere'], ['Weapons 8 % faster', 'Våpen 8 % raskere'], ['8 % faster, great ability charges 20 % faster', '8 % raskere, den store evnen lades 20 % raskere'], ['Weapons 8 % faster', 'Våpen 8 % raskere'], ['Weapons 13 % faster', 'Våpen 13 % raskere']],
    (s, n) => { s.haste += up(n, 0.08, 0.13); if (n >= 3) s.ult += 0.2; }),
  magnifier: P('magnifier', ['Seeing Stone', 'Synssteinen'], ['Everything round gets rounder: larger circles, fires, blasts.', 'Alt rundt blir rundere: større ringer, bål og smell.'],
    [['Areas 10 % larger', 'Områder 10 % større'], ['Areas 10 % larger', 'Områder 10 % større'], ['Areas 10 % larger', 'Områder 10 % større'], ['Areas 10 % larger', 'Områder 10 % større'], ['Areas 15 % larger', 'Områder 15 % større']],
    (s, n) => { s.area += up(n, 0.1, 0.15); }),
  spool: P('spool', ['Twin Rune', 'Tvillingrunen'], ['One more of everything, if you have the patience.', 'Én til av alt, hvis du har tålmodighet.'],
    [['Weapons 6 % faster', 'Våpen 6 % raskere'], ['One more of everything', 'Én til av alt'], ['8 % more damage', '8 % mer skade'], ['Weapons 6 % faster', 'Våpen 6 % raskere'], ['One more of everything', 'Én til av alt']],
    (s, n) => { s.amount += n >= 5 ? 2 : n >= 2 ? 1 : 0; s.haste += n >= 4 ? 0.12 : 0.06; if (n >= 3) s.might += 0.08; }, { rarity: 1, weight: 0.8 }),
  bellows: P('bellows', ['Bag of Winds', 'Vindsekken'], ['A push for things that fly, air for things that burn.', 'Fart til det som flyr, luft til det som brenner.'],
    [['Shots fly 15 % faster, 6 % more damage', 'Skudd flyr 15 % raskere, 6 % mer skade'], ['Shots 15 % faster, 6 % more damage', 'Skudd 15 % raskere, 6 % mer skade'], ['The same again, fire and poison 40 % stronger, 30 % more shove', 'Det samme igjen, ild og gift 40 % sterkere, dytter 30 % hardere'], ['Shots 15 % faster, 6 % more damage', 'Skudd 15 % raskere, 6 % mer skade'], ['Shots 20 % faster, 11 % more damage', 'Skudd 20 % raskere, 11 % mer skade']],
    (s, n) => { s.reach += up(n, 0.15, 0.2); s.might += up(n, 0.06, 0.11); if (n >= 3) { s.ails += 0.4; s.knock += 0.3; } }),
  candle: P('candle', ['Everburning Candle', 'Evighetslyset'], ['What you leave behind lasts longer, and you get more done.', 'Det du etterlater deg, varer lenger, og du rekker mer.'],
    [['Things last 15 % longer, weapons 4 % faster', 'Ting varer 15 % lenger, våpen 4 % raskere'], ['Things last 15 % longer, weapons 4 % faster', 'Ting varer 15 % lenger, våpen 4 % raskere'], ['The same again, fire and poison 40 % stronger', 'Det samme igjen, ild og gift 40 % sterkere'], ['Things last 15 % longer, weapons 4 % faster', 'Ting varer 15 % lenger, våpen 4 % raskere'], ['Things last 20 % longer, weapons 9 % faster', 'Ting varer 20 % lenger, våpen 9 % raskere']],
    (s, n) => { s.lasting += up(n, 0.15, 0.2); s.haste += up(n, 0.04, 0.09); if (n >= 3) s.ails += 0.4; }),
  slippers: P('slippers', ['Seven-League Boots', 'Sjumilsstøvlene'], ['Quicker on your feet, and quieter. They fit everybody.', 'Raskere til beins, og stillere. De passer alle.'],
    [['Walk 7 % faster', 'Går 7 % raskere'], ['Walk 7 % faster', 'Går 7 % raskere'], ['Dash again a fifth sooner', 'Kan bykse igjen en femdel før'], ['Walk 7 % faster', 'Går 7 % raskere'], ['Walk 9 % faster, dash again a fifth sooner', 'Går 9 % raskere, bykser igjen en femdel før']],
    (s, n) => { s.speed += [0, 0.07, 0.14, 0.14, 0.21, 0.3][n]; s.dash *= n >= 5 ? 0.6 : n >= 3 ? 0.8 : 1; }),
  patch: P('patch', ['Troll Heart', 'Trollhjertet'], ['More health. The troll keeps it elsewhere anyway.', 'Mer helse. Trollet har det uansett et annet sted.'],
    [['20 more health', '20 mer helse'], ['20 more health', '20 mer helse'], ['20 more health and a point of armour', '20 mer helse og ett poeng rustning'], ['20 more health', '20 mer helse'], ['40 more health', '40 mer helse']],
    (s, n) => { if (n >= 3) s.armour += 1; }, { hp: (n) => up(n, 20, 40) }),
  honey: P('honey', ['Mead Horn', 'Mjødhornet'], ['Mends you slowly, all night long.', 'Lapper deg sakte, hele natta.'],
    [['Mends 0.3 a second', 'Lapper 0,3 i sekundet'], ['Mends 0.6 a second', 'Lapper 0,6 i sekundet'], ['Mends 0.9 a second, all healing a quarter better', 'Lapper 0,9 i sekundet, all lapping er en firedel bedre'], ['Mends 1.3 a second', 'Lapper 1,3 i sekundet'], ['Mends 2 a second', 'Lapper 2 i sekundet']],
    (s, n) => { s.regen += [0, 0.3, 0.6, 0.9, 1.3, 2][n]; if (n >= 3) s.mending += 0.25; }),
  thimble: P('thimble', ['Dwarf Helm', 'Dvergehjelmen'], ['Armour. Made for somebody shorter.', 'Rustning. Laget til en kortere en.'],
    [['Every blow is felt 1 less', 'Hvert slag kjennes 1 mindre'], ['Every blow is felt 2 less', 'Hvert slag kjennes 2 mindre'], ['Every blow is felt 3 less', 'Hvert slag kjennes 3 mindre'], ['Every blow is felt 4 less', 'Hvert slag kjennes 4 mindre'], ['Every blow is felt 6 less', 'Hvert slag kjennes 6 mindre']],
    (s, n) => { s.armour += up(n, 1, 2); }),
  horseshoe: P('horseshoe', ['Horseshoe', 'Hesteskoen'], ['Glimmers come to you from further away.', 'Glimt kommer til deg fra lenger unna.'],
    [['Fetches glimmers from 40 % further', 'Henter glimt fra 40 % lenger unna'], ['Fetches from 40 % further', 'Henter fra 40 % lenger unna'], ['From 40 % further, a tenth more gold', 'Fra 40 % lenger unna, en tidel mer gull'], ['Fetches from 40 % further', 'Henter fra 40 % lenger unna'], ['From 80 % further, a tenth more gold', 'Fra 80 % lenger unna, en tidel mer gull']],
    (s, n) => { s.magnet *= 1 + up(n, 0.4, 0.8); s.greed += n >= 5 ? 0.2 : n >= 3 ? 0.1 : 0; }),
  clover: P('clover', ['Clover', 'Firkløveret'], ['Luck: better cards, better finds, more telling hits.', 'Flaks: bedre kort, bedre funn, flere kritiske treff.'],
    [['12 % more luck, 2 % more telling hits', '12 % mer flaks, 2 % flere kritiske treff'], ['12 % more luck, 2 % more telling hits', '12 % mer flaks, 2 % flere kritiske treff'], ['12 % more luck, 2 % more telling hits', '12 % mer flaks, 2 % flere kritiske treff'], ['12 % more luck, 2 % more telling hits', '12 % mer flaks, 2 % flere kritiske treff'], ['20 % more luck, 4 % more telling hits', '20 % mer flaks, 4 % flere kritiske treff']],
    (s, n) => { s.luck += up(n, 0.12, 0.2); s.crit += up(n, 0.02, 0.04); }, { rarity: 1, weight: 0.8 }),
  ledger: P('ledger', ["Dwarf's Purse", 'Dvergepungen'], ['Everything is worth more when a dwarf keeps count.', 'Alt er verdt mer når en dverg holder regnskap.'],
    [['15 % more gold', '15 % mer gull'], ['15 % more gold', '15 % mer gull'], ['15 % more gold, glimmers count 5 % more', '15 % mer gull, glimt teller 5 % mer'], ['15 % more gold', '15 % mer gull'], ['30 % more gold, glimmers count 5 % more', '30 % mer gull, glimt teller 5 % mer']],
    (s, n) => { s.greed += up(n, 0.15, 0.3); s.growth += n >= 5 ? 0.1 : n >= 3 ? 0.05 : 0; }, { weight: 0.8 }),
  primer: P('primer', ['Rune Book', 'Runeboka'], ['Glimmers count for more. You learn faster.', 'Glimt teller mer. Du lærer raskere.'],
    [['Glimmers count 7 % more', 'Glimt teller 7 % mer'], ['Glimmers count 7 % more', 'Glimt teller 7 % mer'], ['Glimmers count 7 % more', 'Glimt teller 7 % mer'], ['Glimmers count 7 % more', 'Glimt teller 7 % mer'], ['Glimmers count 12 % more', 'Glimt teller 12 % mer']],
    (s, n) => { s.growth += up(n, 0.07, 0.12); }, { rarity: 1, weight: 0.8 }),
  mirror: P('mirror', ['Mirror Shard', 'Speilskåret'], ['Better odds of a telling hit, and it tells more.', 'Større sjanse for et kritisk treff, og det sier mer.'],
    [['6 % more telling hits', '6 % flere kritiske treff'], ['6 % more telling hits', '6 % flere kritiske treff'], ['6 % more, and they do an eighth more', '6 % flere, og de gjør en åttedel mer'], ['6 % more telling hits', '6 % flere kritiske treff'], ['6 % more, and they do an eighth more', '6 % flere, og de gjør en åttedel mer']],
    (s, n) => { s.crit += up(n, 0.06); s.critMul += n >= 5 ? 0.5 : n >= 3 ? 0.25 : 0; }, { rarity: 1, weight: 0.9 }),
  coat: P('coat', ['Goblin Drum', 'Goblintromma'], ['More monsters, and more of everything they carry. For the confident.', 'Flere monstre, og mer av alt de bærer på. For de trygge.'],
    [['10 % more monsters, glimmers, gold and luck', '10 % flere monstre, glimt, gull og flaks'], ['10 % more of the lot', '10 % mer av hele greia'], ['10 % more of the lot, and 5 % more damage', '10 % mer av hele greia, og 5 % mer skade'], ['10 % more of the lot', '10 % mer av hele greia'], ['10 % more of the lot, and 10 % more damage', '10 % mer av hele greia, og 10 % mer skade']],
    (s, n) => { s.curse += 0.1 * n; s.growth += 0.1 * n; s.greed += 0.1 * n; s.luck += 0.1 * n; s.might += n >= 5 ? 0.15 : n >= 3 ? 0.05 : 0; }, { rarity: 2, weight: 0.6 }),
};
