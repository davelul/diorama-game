/** Charms: small things tied to a weapon. Drafted 1 of 3. `v` holds the numbers used by both the sim (sim/mods.ts) and the description.
 *  Reviewed one by one in docs/UPGRADES.md. */
import type { L } from '@/core/i18n';
import type { GameState, HeroId, TowerId } from '@/sim/types';
import { fill, l, nth, num } from './text';

/** 0 paper label, 1 brass label, 2 enamel label */
export type Rarity = 0 | 1 | 2;
export type CharmTag = 'bow' | 'body' | 'tower' | 'coin' | 'ability' | 'fire' | 'frost' | 'spark' | 'smoke' | 'dash' | 'steady' | 'lamp';
/** what kind of choice it is, for the label on the card: a plain improvement, a way of shooting, a partnership between towers, help for towers, money, the Lamp, a new form of an ability */
export type CharmKind = 'plain' | 'style' | 'partner' | 'tower' | 'coin' | 'lamp' | 'evolution';
export interface CharmDef {
  id: string; name: L; desc: L; rarity: Rarity; kind: CharmKind;
  /** how many times it can be picked */ max: number;
  tags: CharmTag[];
  /** only offered to these figures */ heroes?: HeroId[];
  /** offered less/more often to these figures */ bias?: Partial<Record<HeroId, number>>;
  /** partnerships and tower charms: offered when one of these stands and the others can be built */ towers?: TowerId[];
  /** new form of this ability; a figure takes one per ability */ evo?: 'q' | 'r';
  /** never offered together with these */ not?: string[];
  /** once per team: a second one would do nothing */ team?: true;
  /** other conditions, see `charmFits` */ needs?: 'soldiers' | 'light' | 'fire' | 'early';
  /** suggested pictogram */ icon: string;
  v: Record<string, number>;
}
export const RARITY_NAME: Record<Rarity, L> = { 0: l('Common', 'Vanlig'), 1: l('Uncommon', 'Uvanlig'), 2: l('Rare', 'Sjelden') };
export const KIND_NAME: Record<CharmKind, L> = { plain: l('Improvement', 'Forbedring'), style: l('Way of fighting', 'Kampstil'), partner: l('Partnership', 'Samarbeid'), tower: l('Towers', 'Tårn'), coin: l('Money', 'Penger'), lamp: l('The Lamp', 'Lampen'), evolution: l('Ability', 'Evne') };
/** Placeholders: `{x}` prints v.x, `{x%}` prints it as a percentage, `{x#}` as 3rd / 3. */
const C = (id: string, kind: CharmKind, rarity: Rarity, max: number, icon: string, tags: CharmTag[], name: L, desc: L, v: Record<string, number>, extra: Partial<CharmDef> = {}): CharmDef => {
  const vars: Record<string, L> = {}; for (const k in v) vars[k] = num(v[k]);
  const p = (s: string, g: 'en' | 'no'): string => s.replace(/\{(\w+)%\}/g, (_, k: string) => `${Math.round(Math.abs(v[k]) * 100)} %`).replace(/\{(\w+)#\}/g, (_, k: string) => nth(v[k])[g]);
  return { id, name, kind, rarity, max, tags, icon, v, desc: fill({ en: p(desc.en, 'en'), no: p(desc.no, 'no') }, vars), ...extra };
};
const E = (id: string, hero: HeroId, evo: 'q' | 'r', other: string, icon: string, name: L, desc: L, v: Record<string, number>): CharmDef => C(id, 'evolution', evo === 'q' ? 1 : 2, 1, icon, ['ability'], name, desc, v, { heroes: [hero], evo, not: [other] });
/** those whose weapon sends something off (Saga only gets splinters, from charms that give more shots) */
const SHOOT: HeroId[] = ['linnea', 'rune', 'tinn', 'flint', 'naal'];
const LIST: CharmDef[] = [
  // ---- common: paper labels ----
  C('waxstring', 'plain', 0, 4, 'string', ['bow'], l('Waxed String', 'Vokset streng'), l('Attack {rate%} faster.', 'Angriper {rate%} raskere.'), { rate: 0.34 }),
  C('brasstip', 'plain', 0, 4, 'arrowhead', ['bow'], l('Brass Tips', 'Messingspisser'), l('Your weapon does {dmg%} more damage.', 'Våpenet ditt gjør {dmg%} mer skade.'), { dmg: 0.16 }),
  C('longgrain', 'plain', 0, 2, 'grain', ['bow'], l('Long Grain', 'Lange årer'), l('{range%} longer reach, and {dmg%} more damage with your weapon.', '{range%} lengre rekkevidde og {dmg%} mer skade med våpenet ditt.'), { range: 0.15, dmg: 0.1 }),
  C('sharpeye', 'plain', 0, 3, 'eye', ['bow'], l('Sharp Eye', 'Skarpt øye'), l('{crit%} better odds of a telling hit, which counts double.', '{crit%} større sjanse for et kritisk treff, som teller dobbelt.'), { crit: 0.24 }, { bias: { flint: 0.4 } }),
  C('feltsoles', 'plain', 0, 2, 'shoe', ['body', 'dash'], l('Felt Soles', 'Filtsåler'), l('Walk {speed%} faster and dash again {dash%} sooner. Quietly.', 'Går {speed%} raskere og kan rulle igjen {dash%} tidligere. Stille.'), { speed: 0.12, dash: 0.2 }),
  C('deeppockets', 'coin', 0, 2, 'pocket', ['coin'], l('Deep Pockets', 'Dype lommer'), l('Coins come from {pickup%} further away, and those you pick up are worth {coin%} more.', 'Mynter kommer fra {pickup%} lenger unna, og de du plukker opp, er verdt {coin%} mer.'), { pickup: 0.45, coin: 0.1 }),
  C('whetstone', 'plain', 0, 2, 'whetstone', ['bow'], l('Whetstone', 'Bryne'), l('Your weapon ignores {ap} points of armour and does {dmg%} more damage.', 'Våpenet ditt ignorerer {ap} poeng panser og gjør {dmg%} mer skade.'), { ap: 5, dmg: 0.08 }, { heroes: ['linnea', 'saga', 'tinn', 'flint', 'naal'], bias: { tinn: 0.4 } }),
  C('quickfingers', 'plain', 0, 2, 'hand', ['ability'], l('Quick Fingers', 'Kvikke fingre'), l('The first ability is ready {q%} sooner.', 'Første evne er klar {q%} raskere.'), { q: 0.22 }),
  C('coldthread', 'style', 0, 2, 'snowflake', ['bow', 'frost'], l('Cold Thread', 'Kald tråd'), l('Your hits slow pests by {slow%} for {dur} seconds.', 'Treffene dine bremser skadedyr med {slow%} i {dur} sekunder.'), { slow: 0.24, dur: 1.6 }),
  C('sulphurtip', 'style', 0, 2, 'match', ['bow', 'fire'], l('Sulphur Tips', 'Svovelspisser'), l('Your hits leave a burn of {burn} damage per second. It stacks three times.', 'Treffene dine gir en brann på {burn} skade i sekundet. Den kan bygges opp i tre lag.'), { burn: 1.8, dur: 3 }, { bias: { flint: 1.5 } }),
  C('pocketwatch', 'plain', 0, 2, 'watch', ['ability'], l('Pocket Watch', 'Lommeur'), l('The great ability charges {ult%} faster.', 'Den store evnen lades {ult%} raskere.'), { ult: 0.45 }),
  C('nightcap', 'plain', 0, 2, 'moon', ['bow'], l('Nightcap', 'Nattlue'), l('{dmg%} more damage with your weapon from dusk until dawn.', '{dmg%} mer skade med våpenet ditt fra skumring til daggry.'), { dmg: 0.26 }),
  C('thrift', 'coin', 0, 2, 'button', ['coin', 'tower'], l('Thrift', 'Nøysomhet'), l('Towers and the Lamp cost the whole team {cost%} less.', 'Tårn og Lampe koster hele laget {cost%} mindre.'), { cost: 0.06 }),
  C('sewingkit', 'tower', 0, 2, 'needle', ['tower'], l('Sewing Kit', 'Syskrin'), l('Barricades and soldiers have {hp%} more health. Barricades mend by {mend%} a second.', 'Sperringer og soldater har {hp%} mer helse. Sperringer lappes med {mend%} i sekundet.'), { hp: 0.35, mend: 0.02 }, { needs: 'soldiers' }),
  // ---- uncommon: brass labels ----
  C('splitquill', 'style', 1, 2, 'feather', ['bow'], l('Split Quill', 'Delt fjær'), l('Every attack sends one more shot at another pest, for {mul%} damage.', 'Hvert angrep sender ett skudd til mot et annet skadedyr, med {mul%} skade.'), { mul: 0.42 }),
  C('ricochet', 'style', 1, 2, 'bounce', ['bow'], l('Ricochet Button', 'Sprettknapp'), l('Shots bounce on to one more pest for {mul%} damage.', 'Skudd spretter videre til ett skadedyr til med {mul%} skade.'), { mul: 0.75 }, { heroes: ['linnea', 'rune', 'flint'] }),
  C('lavendersachet', 'style', 1, 1, 'lavender', ['dash', 'smoke'], l('Lavender Sachet', 'Lavendelpose'), l('Dashing leaves lavender smoke behind for {dur} seconds. It goes through armour.', 'Rulling etterlater lavendelrøyk i {dur} sekunder. Den går gjennom panser.'), { mul: 1.6, dur: 4, r: 2.5 }),
  C('steadyhand', 'style', 1, 2, 'pin', ['steady', 'bow'], l('Steady Hand', 'Stø hånd'), l('While you stand still, shots pass through one more pest and hit {dmg%} harder.', 'Når du står stille, går skudd gjennom ett skadedyr til og treffer {dmg%} hardere.'), { pierce: 1, dmg: 0.28 }, { not: ['restless'], heroes: SHOOT }),
  C('restless', 'style', 1, 1, 'metronome', ['bow', 'dash'], l('Restless', 'Rastløs'), l('Attack {rate%} faster while walking. Standing still no longer helps.', 'Angriper {rate%} raskere mens du går. Å stå stille hjelper ikke lenger.'), { rate: 0.7 }, { not: ['steadyhand', 'fulldraw'], heroes: SHOOT }),
  C('waltz', 'style', 1, 2, 'metronome', ['bow'], l('Waltz Time', 'Valsetakt'), l('Every third stroke hits {dmg%} harder and stuns {dmg%} longer. One, two, three.', 'Hvert tredje slag treffer {dmg%} hardere og lammer {dmg%} lenger. En, to, tre.'), { dmg: 0.45 }, { heroes: ['saga'] }),
  C('fullturn', 'style', 1, 1, 'wind', ['bow'], l('Full Turn', 'Hel omdreining'), l('Every third stroke goes all the way round, and hits {dmg%} harder.', 'Hvert tredje slag går hele veien rundt og slår {dmg%} hardere.'), { dmg: 0.25 }, { heroes: ['saga'] }),
  C('indelible', 'style', 1, 2, 'stamp', ['bow'], l('Indelible', 'Vannfast'), l('When an inked pest falls, the ink splashes {mul%} harder and {r%} further.', 'Når et skadedyr med blekk på seg faller, spruter blekket {mul%} hardere og {r%} lenger.'), { mul: 1, r: 0.35 }, { heroes: ['rune'] }),
  C('firstimpression', 'style', 1, 2, 'stamp', ['bow'], l('First Impression', 'Førsteinntrykk'), l('Your first hit on each pest does three times the damage.', 'Ditt første treff på hvert skadedyr gjør tre ganger så stor skade.'), { dmg: 2 }, { bias: { tinn: 2, flint: 0.3 } }),
  C('afterdash', 'style', 1, 1, 'wind', ['dash', 'bow'], l('Second Wind', 'Ny giv'), l('After a dash, attack {rate%} faster for {dur} seconds. Every pest you fell meanwhile starts them over.', 'Etter en rulling angriper du {rate%} raskere i {dur} sekunder. Hvert skadedyr du feller imens, starter dem på nytt.'), { rate: 0.9, dur: 3 }),
  C('woolsocks', 'style', 1, 2, 'sock', ['spark', 'body'], l('Woollen Socks', 'Ullsokker'), l('Walking charges you up. Every {dist} steps, your next hit throws lightning at {n} pests.', 'Du lades opp når du går. For hvert {dist#} skritt kaster neste treff lyn på {n} skadedyr.'), { dist: 9, n: 4, mul: 1.6 }),
  C('pinningneedle', 'style', 1, 1, 'pinned', ['bow'], l('Pinning Needle', 'Preparernål'), l('Your hits pin pests below a third of their health at once, and each one pinned pays a coin more. Those within {r} steps stop to look for {stare} seconds. Fine specimens below a sixth, bosses never.', 'Skadedyr med under en tredel av helsa igjen nåles fast av treffene dine med en gang, og hver av dem betaler én mynt mer. De som er innen {r} skritt, stopper og ser på i {stare} sekunder. Praktfulle eksemplarer under en sjettedel, sjefer aldri.'), { hp: 0.334, coin: 1, r: 2.5, stare: 0.9 }, { bias: { flint: 0.4 } }),
  C('collector', 'coin', 1, 2, 'cabinet', ['coin', 'bow'], l('Collector', 'Samler'), l('1 % more damage with your weapon for every {per} coins the team has not spent, up to {cap%}.', '1 % mer skade med våpenet ditt for hver {per#} mynt laget ikke har brukt, opptil {cap%}.'), { per: 8, cap: 0.3 }),
  C('hotpennies', 'coin', 1, 2, 'coin', ['coin', 'fire'], l('Hot Pennies', 'Glohete skillinger'), l('Every coin you pick up flings sparks at the {n} nearest pests. The better your weapon, the hotter the sparks.', 'Hver mynt du plukker opp, kaster gnister på de {n} nærmeste skadedyrene. Jo bedre våpen, jo hetere gnister.'), { mul: 1.8, n: 3, r: 10 }),
  C('advance', 'coin', 1, 1, 'purse', ['coin'], l('An Advance', 'Forskudd'), l('{gold} coins now. Every pest pays {less%} less for the rest of the evening.', '{gold} mynter nå. Alle skadedyr betaler {less%} mindre resten av kvelden.'), { gold: 160, less: 0.12 }, { needs: 'early' }),
  C('openpurse', 'coin', 1, 1, 'coins', ['coin'], l('Open Purse', 'Åpen pung'), l('Pests pay {more%} more, but nothing goes straight into the purse: all of it falls to the ground.', 'Skadedyr betaler {more%} mer, men ingenting går rett i pungen: Alt faller på bakken.'), { more: 0.25 }, { team: true }),
  C('stakes', 'coin', 1, 1, 'dice', ['coin', 'lamp'], l('High Stakes', 'Høy innsats'), l('A wave without a scratch on the Lamp pays {win} more coins. Any other wave pays no bonus at all.', 'En bølge uten en ripe på Lampen gir {win} mynter ekstra. Alle andre bølger gir ingen bonus i det hele tatt.'), { win: 30 }, { team: true }),
  // partnerships: both towers have to stand
  C('perfume', 'partner', 1, 1, 'lavender', ['spark', 'smoke', 'tower'], l('Volatile Perfume', 'Flyktig parfyme'), l('Lightning sets lavender smoke off: a pest struck while poisoned takes {dmg%} more, and everything within {r} steps gets an eighth of it. At most every {icd} seconds each.', 'Lyn antenner lavendelrøyk: Et forgiftet skadedyr som treffes, tar {dmg%} mer skade, og alt innen {r} skritt får en åttendel. Høyst hvert {icd#} sekund for hvert av dem.'), { dmg: 0.25, r: 2.4, icd: 5, splash: 0.125 }, { towers: ['leyden', 'lavender'] }),
  C('thermal', 'partner', 1, 1, 'snowflake', ['frost', 'tower'], l('Sudden Thaw', 'Brått mildvær'), l('Burning Glasses do {dmg%} more to pests a Snow Globe has chilled, and their armour no longer helps.', 'Brennglass gjør {dmg%} mer skade på skadedyr en snøkule har kjølt ned, og panseret hjelper dem ikke.'), { dmg: 0.6 }, { towers: ['globe', 'lens'] }),
  C('fuse', 'partner', 1, 1, 'match', ['fire', 'tower'], l('Short Fuse', 'Kort lunte'), l('Thimble Mortars do {dmg%} more to pests that are on fire.', 'Fingerbølmortere gjør {dmg%} mer skade på skadedyr som brenner.'), { dmg: 0.8 }, { towers: ['thimble'], needs: 'fire' }),
  C('parade', 'partner', 1, 1, 'baton', ['tower'], l('Parade Step', 'Paradeskritt'), l('Soldiers whose Toy Box can hear a Music Box hit {dmg%} harder and take {less%} less damage.', 'Soldater fra en lekekiste som hører en spilledåse, slår {dmg%} hardere og tar {less%} mindre skade.'), { dmg: 0.3, less: 0.25 }, { towers: ['toybox', 'musicbox'] }),
  C('tollbar', 'partner', 1, 1, 'receipt', ['coin', 'tower'], l('Toll Bar', 'Bomstasjon'), l('Pests felled within {r} steps of a barricade pay {more%} more.', 'Skadedyr som felles innen {r} skritt fra en sperring, betaler {more%} mer.'), { r: 6, more: 0.5 }, { towers: ['pins'] }),
  C('spotter', 'partner', 1, 1, 'eye', ['tower', 'bow'], l('Pointer', 'Pekestokk'), l('Watchtowers aim at whatever you aim at, if they can reach it, and hit it {dmg%} harder.', 'Utkikkstårn sikter på det du sikter på, hvis de når det, og treffer det {dmg%} hardere.'), { dmg: 0.5 }, { towers: ['watch'] }),
  // towers and the Lamp
  C('baton', 'tower', 1, 2, 'baton', ['tower'], l("Conductor's Baton", 'Taktstokk'), l('Towers within {r} steps of you work {rate%} faster.', 'Tårn innen {r} skritt fra deg jobber {rate%} raskere.'), { r: 8, rate: 0.36 }),
  C('masterkey', 'tower', 1, 1, 'key', ['tower', 'ability'], l('Master Key', 'Hovednøkkel'), l('Your first ability frees towers within {r} steps and makes them work {rate%} faster for {dur} seconds.', 'Første evne løsner tårn innen {r} skritt og får dem til å jobbe {rate%} raskere i {dur} sekunder.'), { r: 9, rate: 0.6, dur: 6 }),
  C('lampkeeper', 'lamp', 1, 1, 'lamp', ['lamp', 'bow'], l('Lampkeeper', 'Lampepasser'), l('Within {r} steps of the Lamp you attack {rate%} faster and reach {far%} further. It mends by {heal} after every wave.', 'Innen {r} skritt fra Lampen angriper du {rate%} raskere og når {far%} lenger. Den lappes med {heal} etter hver bølge.'), { rate: 0.55, far: 0.3, r: 11, heal: 3 }),
  C('readinglight', 'lamp', 1, 1, 'glass', ['lamp', 'tower'], l('Reading Light', 'Leselys'), l("Pests in the Lamp's light take {dmg%} more damage from everything, and it reaches {r%} further.", 'Skadedyr i Lampens lys tar {dmg%} mer skade av alt, og lyset når {r%} lenger.'), { dmg: 0.1, r: 0.1 }, { needs: 'light', team: true }),
  C('oilcan', 'lamp', 0, 1, 'oil', ['lamp', 'ability'], l('Oil Can', 'Oljekanne'), l('Lamp oil turns up twice as often, also when nothing needs mending. Each drop charges the great ability by {charge%}.', 'Lampeolje dukker opp dobbelt så ofte, også når ingenting trenger å lappes. Hver dråpe lader den store evnen med {charge%}.'), { odds: 2, charge: 0.06 }, { team: true }),
  // ---- rare: enamel labels ----
  C('sparehands', 'style', 2, 2, 'hands', ['bow'], l('Spare Pair of Hands', 'Et ekstra par hender'), l('Every {every#} attack is a volley of {n}. A second pair makes it one sooner.', 'Hvert {every#} angrep er en salve på {n}. Et par til gjør at den kommer ett angrep tidligere.'), { every: 3, n: 4, mul: 0.5 }),
  C('snowbead', 'style', 2, 1, 'bead', ['frost', 'bow'], l('Snow Bead', 'Snøperle'), l('Telling hits freeze a pest for {dur} s, at most every {icd} s each. {crit%} better odds of one.', 'Kritiske treff fryser et skadedyr i {dur} s, høyst hvert {icd#} sekund. {crit%} større sjanse for et.'), { dur: 1.5, crit: 0.24, icd: 4 }),
  C('fulldraw', 'style', 2, 1, 'bow', ['steady', 'bow'], l('Full Draw', 'Fullt drag'), l('Stand still for {t} seconds and the next shot does {mul} times the damage, through everything.', 'Stå stille i {t} sekunder, så gjør neste skudd {mul} ganger skaden, tvers gjennom alt.'), { t: 1.8, mul: 3 }, { not: ['restless'], heroes: SHOOT }),
  C('papercrane', 'style', 2, 2, 'crane', ['bow'], l('Paper Crane', 'Papirtrane'), l('A folded crane fights along with you, as hard as you do, at pests you are not looking at.', 'En brettet trane slåss sammen med deg, like hardt som deg, på skadedyr du ikke ser på.'), { period: 0.8, mul: 1, range: 12 }),
  C('bigbuttons', 'style', 2, 2, 'button', ['bow'], l('Big Buttons', 'Store knapper'), l('Shots burst on impact, for {mul%} damage to everything within {r} steps.', 'Skudd sprenges når de treffer, med {mul%} skade på alt innen {r} skritt.'), { mul: 0.45, r: 1.9 }, { bias: { flint: 0.4 }, heroes: SHOOT }),
  C('echo', 'plain', 2, 1, 'echo', ['ability'], l('Echo', 'Ekko'), l('Your first ability happens again a moment later, {mul%} as strong.', 'Første evne skjer én gang til et øyeblikk senere, {mul%} så sterk.'), { mul: 0.7, delay: 0.9 }),
  C('gilder', 'coin', 2, 1, 'gold', ['coin'], l('Gilder', 'Forgyller'), l('One pest in {odds} drops a large coin worth {value}, whoever fells it.', 'Ett av {odds} skadedyr slipper en stor mynt verdt {value}, uansett hvem som feller det.'), { odds: 12, value: 10 }),
  C('grandfatherclock', 'tower', 2, 1, 'clock', ['tower'], l('Grandfather Clock', 'Bestefarsklokke'), l('Every tower works {rate%} faster, always. One of these per household.', 'Alle tårn jobber {rate%} raskere, alltid. Én slik per husstand.'), { rate: 0.24 }, { team: true }),
  // ---- new forms of the abilities: two for each, take one ----
  E('cloudburst', 'linnea', 'q', 'followingrain', 'arrowhead', l('Cloudburst', 'Skybrudd'), l('Arrow Rain: lasts {dur%} longer and covers a wider spot.', 'Pileregn: varer {dur%} lenger og dekker et større sted.'), { dur: 0.4, r: 1.2 }),
  E('followingrain', 'linnea', 'q', 'cloudburst', 'crane', l('Following Rain', 'Regn på hælene'), l('Arrow Rain: moves along with the pests under it, and does {dmg%} more damage.', 'Pileregn: flytter seg sammen med skadedyrene under, og gjør {dmg%} mer skade.'), { speed: 4.5, dmg: 0.45 }),
  E('herd', 'linnea', 'r', 'frostriders', 'figures', l('The Whole Herd', 'Hele flokken'), l('The Wild Hunt: three stags, spread over the roads, each {mul%} as strong.', 'Oskoreia: tre hjorter, fordelt på veiene, hver {mul%} så sterk.'), { n: 3, mul: 0.5 }),
  E('frostriders', 'linnea', 'r', 'herd', 'snowflake', l('Rime Riders', 'Rimryttere'), l('The Wild Hunt: whatever survives is frozen for {dur} seconds and takes {brittle%} more damage for {brittleT} seconds.', 'Oskoreia: Det som overlever, fryser i {dur} sekunder og tar {brittle%} mer skade i {brittleT} sekunder.'), { dur: 3, brittle: 0.6, brittleT: 8 }),
  E('goldwire', 'saga', 'q', 'goodasnew', 'string', l('Gold Wire', 'Gulltråd'), l('Gold Seam: hangs in the air for {dur} seconds before it bursts, and cuts whoever crosses it.', 'Gullsøm: blir hengende i {dur} sekunder før den sprenges, og kutter alle som krysser den.'), { dur: 5, mul: 0.7, slow: 0.75 }),
  E('goodasnew', 'saga', 'q', 'goldwire', 'gold', l('Good as New', 'God som ny'), l('Gold Seam: every pest she darts through makes it ready {s} seconds sooner, {n} pests at most.', 'Gullsøm: Hvert skadedyr hun farer gjennom, gjør den klar {s} sekunder tidligere, høyst {n} skadedyr.'), { s: 0.9, n: 5 }),
  E('dinnerservice', 'saga', 'r', 'strongermended', 'button', l('The Whole Service', 'Hele serviset'), l('Shards: reach {r%} further, whirl {dur%} longer and cut {dmg%} deeper. There were more plates.', 'Skår: når {r%} lenger, virvler {dur%} lenger og kutter {dmg%} dypere. Det var flere tallerkener.'), { r: 0.35, dur: 0.6, dmg: 1.4 }),
  E('strongermended', 'saga', 'r', 'dinnerservice', 'star', l('Stronger at the Joins', 'Sterkest i skjøtene'), l('Shards: once she is whole again, Saga strikes {rate%} faster for {dur} seconds.', 'Skår: Når hun er hel igjen, slår Saga {rate%} raskere i {dur} sekunder.'), { rate: 0.8, dur: 14 }),
  E('ellipsis', 'rune', 'q', 'exclamation', 'bead', l('Ellipsis', 'Tre prikker'), l('Full Stop: {n} smaller ones along the road, half a second apart.', 'Punktum: {n} mindre etter hverandre langs veien, med et halvt sekund imellom.'), { n: 3, gap: 4, delay: 0.5, mul: 0.8, r: 0.85 }),
  E('exclamation', 'rune', 'q', 'ellipsis', 'pin', l('Exclamation Mark', 'Utropstegn'), l('Full Stop: closes with {dmg%} more damage, and stuns for {stun} seconds.', 'Punktum: lukker seg med {dmg%} mer skade og lammer i {stun} sekunder.'), { dmg: 0.4, stun: 0.9 }),
  E('epilogue', 'rune', 'r', 'errata', 'feather', l('Epilogue', 'Etterord'), l('The Last Chapter: every sign leaves a pool of ink on the road for {dur} seconds. Pests in it are {slow%} slower.', 'Siste kapittel: Hvert tegn etterlater en blekkdam på veien i {dur} sekunder. Skadedyr i den går {slow%} saktere.'), { dur: 6, slow: 0.35, mul: 0.5 }),
  E('errata', 'rune', 'r', 'epilogue', 'receipt', l('Errata', 'Trykkfeil'), l('The Last Chapter: signs hit {dmg%} harder, and one that fells something is written once more, up to {n} times.', 'Siste kapittel: Tegnene slår {dmg%} hardere, og et som feller noe, skrives én gang til, opptil {n} ganger.'), { n: 8, dmg: 0.35 }),
  E('doubleload', 'tinn', 'q', 'naileddown', 'arrowhead', l('Double Load', 'Dobbel ladning'), l('Punch Bolt: a second bolt follows the first, {mul%} as strong.', 'Dundrebolt: En bolt til følger etter den første, {mul%} så sterk.'), { mul: 0.75, delay: 0.35 }),
  E('naileddown', 'tinn', 'q', 'doubleload', 'pinned', l('Nailed Down', 'Naglet fast'), l('Punch Bolt: stuns for {stun} seconds instead of pushing, and leaves shells cracked: {brittle%} more damage for {brittleT} seconds.', 'Dundrebolt: lammer i {stun} sekunder i stedet for å dytte, og skallet slår sprekker: {brittle%} mer skade i {brittleT} sekunder.'), { stun: 1.6, brittle: 0.4, brittleT: 6 }),
  E('reserves', 'tinn', 'r', 'powderkegs', 'figures', l('The Reserves', 'Reservene'), l('Hold the Line: {n} guards instead of four, and they stay {dur%} longer.', 'Hold linja: {n} vakter i stedet for fire, og de blir {dur%} lenger.'), { n: 6, dur: 0.25 }),
  E('powderkegs', 'tinn', 'r', 'reserves', 'match', l('Powder Kegs', 'Kruttønner'), l('Hold the Line: every guard that falls or goes off duty does so with a bang, {r} steps wide.', 'Hold linja: Hver vakt som faller eller går av vakt, gjør det med et smell, {r} skritt bredt.'), { r: 3.2, mul: 2.2 }),
  E('twostrokes', 'flint', 'q', 'slowburn', 'match', l('Two Strokes', 'To drag'), l('Strike: may be done twice before it has to rest.', 'Fyr løs: kan gjøres to ganger før den må hvile.'), { gap: 0.6, longer: 1.35 }),
  E('slowburn', 'flint', 'q', 'twostrokes', 'candle', l('Slow Burn', 'Ulmebrann'), l('Strike: the trail burns {dur%} longer, and pests in it are {slow%} slower.', 'Fyr løs: Sporet brenner {dur%} lenger, og skadedyr i det går {slow%} saktere.'), { dur: 0.6, slow: 0.3 }),
  E('midsummer', 'flint', 'r', 'beacon', 'star', l('Midsummer Night', 'Sankthans'), l('Bonfire: pests that caught fire burst when they fall within {t} seconds, for damage {r} steps around.', 'Bål: Skadedyr som tok fyr, sprenges når de faller innen {t} sekunder, og skader alt innen {r} skritt.'), { t: 20, r: 3.4, mul: 26 }),
  E('beacon', 'flint', 'r', 'midsummer', 'lamp', l('Beacon', 'Vardebål'), l('Bonfire: is lit where you aim and stands for {dur} seconds. Towers within {r} steps work {rate%} faster meanwhile.', 'Bål: tennes der du sikter og står i {dur} sekunder. Tårn innen {r} skritt jobber {rate%} raskere så lenge.'), { dur: 10, r: 9, rate: 0.4 }),
  E('overlock', 'naal', 'q', 'drawstring', 'string', l('Overlock', 'Overlock'), l('Stitch: up to {n} pests, and {share%} of what hurts one hurts them all.', 'Sy sammen: opptil {n} skadedyr, og {share%} av det som skader én, skader alle.'), { n: 8, share: 0.48 }),
  E('drawstring', 'naal', 'q', 'overlock', 'needle', l('Drawstring', 'Snøring'), l('Stitch: up to {n} pests. Pulls the first ones back to the middle of the flock and holds them all there for {stun} seconds.', 'Sy sammen: opptil {n} skadedyr. Drar de forreste tilbake til midten av flokken og holder alle fast der i {stun} sekunder.'), { n: 8, max: 6, stun: 1.4 }),
  E('lining', 'naal', 'r', 'tailorsrush', 'sock', l('Double Lining', 'Dobbelt fôr'), l('Patchwork: mends the Lamp by {heal} instead of {heal0} and shields it from {shield} damage.', 'Lappeteppe: lapper Lampen med {heal} i stedet for {heal0} og skjermer den mot {shield} skade.'), { heal: 11, heal0: 5, shield: 45 }),
  E('tailorsrush', 'naal', 'r', 'lining', 'metronome', l("Tailor's Rush", 'Skreddersøm'), l('Patchwork: figures and towers work {haste%} faster, for {dur} seconds.', 'Lappeteppe: Figurer og tårn jobber {haste%} raskere, i {dur} sekunder.'), { haste: 0.9, dur: 12 }),
];
export const CHARMS: Record<string, CharmDef> = Object.fromEntries(LIST.map((c) => [c.id, c]));
export const CHARM_IDS: string[] = LIST.map((c) => c.id);
export const charmCount = (charms: readonly string[], id: string): number => { let n = 0; for (const c of charms) if (c === id) n++; return n; };
/** Would this do something for this figure, with these towers, now? Only such charms are ever offered. */
export function charmFits(id: string, s: GameState, slot: number): boolean {
  const c = CHARMS[id], h = s.heroes[slot]; if (!c || !h) return false; const have = (t: TowerId): boolean => s.towers.some((q) => q.type === t), could = (t: TowerId): boolean => s.unlocked.includes(t);
  if (charmCount(h.charms, id) >= c.max || (c.heroes && !c.heroes.includes(h.hero)) || c.not?.some((n) => h.charms.includes(n))) return false;
  if (id === 'stakes' && s.mode !== 'endless' && s.wave >= s.waves) return false;   // pays when a wave is cleared: nothing after the last one
  if (c.evo && h.charms.some((o) => CHARMS[o]?.evo === c.evo)) return false;
  if ((c.kind === 'partner' || c.team) && s.heroes.some((o) => o.state !== 'gone' && o.charms.includes(id))) return false;   // once per team
  if (c.towers && !(c.towers.some(have) && c.towers.every((t) => have(t) || could(t)))) return false;
  switch (c.needs) {
    case 'soldiers': return have('toybox') || have('pins');
    case 'light': return s.lamp.level > 0;
    case 'fire': return h.hero === 'flint' || h.charms.includes('sulphurtip') || s.heroes.some((o) => o.state !== 'gone' && o.hero === 'flint');
    case 'early': return s.waves > 900 ? s.wave < 8 : s.wave <= s.waves * 0.4;
    default: return true;
  }
}
/** Draft odds per rarity by round; later drafts are kinder. `luck` from the workbench. */
export const rarityOdds = (round: number, luck = 0): [number, number, number] => { const rare = Math.min(0.3, 0.06 + round * 0.03) * (1 + luck), unc = Math.min(0.5, 0.3 + round * 0.04) * (1 + luck * 0.4); return [Math.max(0.1, 1 - rare - unc), unc, rare]; };
/** Drafts in which one of the cards is a new form of the first / the great ability, if there is one left to offer. */
export const EVO_ROUND = { q: 2, r: 4 };
/** Unique charms with their stack counts, rarest first — for the pause screen. */
export function charmStacks(charms: readonly string[]): { def: CharmDef; n: number }[] {
  const m = new Map<string, number>(); for (const c of charms) if (CHARMS[c]) m.set(c, (m.get(c) ?? 0) + 1);
  return [...m].map(([id, n]) => ({ def: CHARMS[id], n })).sort((a, b) => b.def.rarity - a.def.rarity || b.n - a.n);
}
