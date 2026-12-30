/** Errands / gjøremål: what there is to do, and what comes of it. Shown with their progress; `settle` counts after every night. Everything that is not there from the start comes from here, from the arenas or from practice. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import { HERO_IDS } from '@/sim/types';
import { STAGE_IDS, type EnemyId, type HeroId, type PassiveId, type RelicId, type StageId, type SwarmHero, type SwarmState, type WeaponId } from '../types';
import { masteryOf } from './figures';
import type { SwarmProfile } from './profile';

export type Gift = { kind: 'weapon'; id: WeaponId; n?: number } | { kind: 'passive'; id: PassiveId; n?: number } | { kind: 'relic'; id: RelicId; n?: number } | { kind: 'figure'; id: HeroId; n?: number } | { kind: 'stage'; id: StageId; n?: number } | { kind: 'gold'; id: 'gold'; n: number };
export type ErrandGroup = 'first' | 'pests' | 'things' | 'places' | 'figures' | 'proud';
/** one night, as an errand sees it */ export interface NightView { s: SwarmState; h: SwarmHero; won: boolean }
export interface ErrandDef {
  id: string; group: ErrandGroup; name: L; desc: L; goal: number; gives: Gift[]; /** shown with a dark name until it is done */ secret?: boolean;
  /** sum: added up over all nights · best: the best single night · have: read off the profile */ how: 'sum' | 'best' | 'have'; night?(n: NightView): number; have?(p: SwarmProfile): number;
}
export const ERRAND_GROUPS: { id: ErrandGroup; name: L }[] = [
  { id: 'first', name: l('The first evenings', 'De første kveldene') }, { id: 'pests', name: l('Pests', 'Skadedyr') }, { id: 'things', name: l('Things', 'Ting') }, { id: 'places', name: l('Places', 'Steder') }, { id: 'figures', name: l('Figures', 'Figurer') }, { id: 'proud', name: l('For the proud', 'For de stolte') },
];
type T = [string, string];
const w = (id: WeaponId): Gift => ({ kind: 'weapon', id }), p = (id: PassiveId): Gift => ({ kind: 'passive', id }), r = (id: RelicId): Gift => ({ kind: 'relic', id }), g = (n: number): Gift => ({ kind: 'gold', id: 'gold', n }), fig = (id: HeroId): Gift => ({ kind: 'figure', id }), st = (id: StageId): Gift => ({ kind: 'stage', id });
const D = (id: string, group: ErrandGroup, goal: number, how: ErrandDef['how'], name: T, desc: T, gives: Gift | Gift[], f: ((n: NightView) => number) | ((q: SwarmProfile) => number), secret?: boolean): ErrandDef => ({ id, group, goal, how, name: l(...name), desc: l(...desc), gives: Array.isArray(gives) ? gives : [gives], ...(how === 'have' ? { have: f as (q: SwarmProfile) => number } : { night: f as (n: NightView) => number }), ...(secret ? { secret } : {}) });
const F = (id: string, kind: EnemyId, goal: number, name: T, desc: T, gives: Gift): ErrandDef => D(id, 'pests', goal, 'sum', name, desc, gives, (n: NightView) => n.s.stats.byType[kind] ?? 0);
const dawns = (n: NightView): number => (n.won ? 1 : 0), steps = (q: SwarmProfile): number => Object.values(q.meta).reduce((a, b) => a + b, 0), nightOf = (q: SwarmProfile, id: StageId): number => q.nights[id] ?? 0, everywhere = (q: SwarmProfile, n: number): number => STAGE_IDS.filter((id) => nightOf(q, id) >= n).length;
const secret = (id: StageId, name: T, desc: T): ErrandDef => D(`secret-${id}`, 'places', 1, 'have', name, desc, g(250), (q: SwarmProfile) => (q.secrets.includes(id) ? 1 : 0), true);
const dawnWith = (id: HeroId, name: T, desc: T): ErrandDef => D(`dawn-${id}`, 'figures', 1, 'have', name, desc, g(200), (q: SwarmProfile) => q.heroes[id]?.dawns ?? 0);

export const ERRANDS: ErrandDef[] = [
  // ---------------------------------------------------------------------------- the first evenings: one almost every time
  D('three', 'first', 180, 'best', ['Three Minutes', 'Tre minutter'], ['Stay out for three minutes.', 'Hold ut i tre minutter.'], w('marbles'), (n: NightView) => n.s.time),
  D('fell1', 'first', 2500, 'sum', ['A Fair Few', 'En god del'], ['Fell 2500 pests, all nights together.', 'Fell 2500 skadedyr, alle netter til sammen.'], w('top'), (n: NightView) => n.s.stats.kills),
  D('jars', 'first', 25, 'sum', ['Breakages', 'Knust'], ['Break 25 of whatever stands about.', 'Knus 25 av det som står rundt omkring.'], p('clover'), (n: NightView) => n.s.stats.crates),
  D('box', 'first', 3, 'have', ['A Stitch in Time', 'Et sting i tide'], ['Take three steps in the sewing box.', 'Ta tre trinn i syskrinet.'], w('planes'), steps),
  D('five', 'first', 330, 'best', ['Past the First of Three', 'Forbi den første av tre'], ['Stay out for five and a half minutes. Somebody large arrives after five.', 'Hold ut i fem og et halvt minutt. Det kommer en stor en etter fem.'], p('bellows'), (n: NightView) => n.s.time),
  D('chests', 'first', 10, 'sum', ['Not Locked', 'Ikke låst'], ['Open ten chests. Fine specimens carry them.', 'Åpne ti kister. De praktfulle eksemplarene bærer dem.'], r('ribbon'), (n: NightView) => n.s.stats.chests),
  D('lamps', 'first', 5, 'sum', ['Good Light', 'Godt lys'], ['Five places used: stand in the circle of a lamp until it burns, or ask at one of the others.', 'Fem steder brukt: Stå i sirkelen til en lampe til den brenner, eller spør ved et av de andre.'], p('primer'), (n: NightView) => n.s.stats.shrines),
  D('boss1', 'first', 1, 'sum', ['Somebody Large', 'En stor en'], ['Fell a boss. Any boss.', 'Fell en sjef. Hvilken som helst.'], w('scissors'), (n: NightView) => n.s.stats.bosses),
  D('level20', 'first', 20, 'best', ['Quick Study', 'Lærenem'], ['Reach level 20 in one night.', 'Kom til nivå 20 på én natt.'], w('musicbox'), (n: NightView) => n.s.level),
  D('evolve1', 'first', 1, 'sum', ['Grown Up', 'Blitt voksen'], ['Evolve a weapon: level 8, and the thing it goes with.', 'Utvikle et våpen: nivå 8, og tingen det hører sammen med.'], w('leyden'), (n: NightView) => n.s.stats.evolved.length),
  D('purse', 'first', 1500, 'have', ['Small Change', 'Småpenger'], ['Carry home 1500 gold, all told.', 'Ta med hjem 1500 gull, alt i alt.'], p('ledger'), (q: SwarmProfile) => q.earned),
  D('six', 'first', 6, 'best', ['Both Hands Full', 'Begge hender fulle'], ['Carry six weapons at once.', 'Bær seks våpen på én gang.'], w('buttons'), (n: NightView) => n.h.weapons.length),
  D('worn', 'first', 2000, 'sum', ['Worn Through', 'Gjennomslitt'], ['Lose 2000 health, all nights together. This one tends to do itself.', 'Mist 2000 helse, alle netter til sammen. Dette pleier å ordne seg selv.'], p('coat'), (n: NightView) => n.h.taken),
  D('fell2', 'first', 25000, 'sum', ['Where There Is Smoke', 'Der det er røyk'], ['Fell 25 000 pests, all nights together.', 'Fell 25 000 skadedyr, alle netter til sammen.'], fig('flint'), (n: NightView) => n.s.stats.kills),
  D('ten', 'first', 600, 'best', ['Ten Minutes', 'Ti minutter'], ['Stay out for ten minutes.', 'Hold ut i ti minutter.'], w('lens'), (n: NightView) => n.s.time),
  D('regular', 'first', 10, 'have', ['Regular', 'Stamgjest'], ['Go out ten nights. How they end does not matter.', 'Gå ut ti netter. Hvordan de ender, er ikke så nøye.'], p('mirror'), (q: SwarmProfile) => q.runs),
  D('five5', 'first', 1, 'sum', ['Finished', 'Ferdig'], ['Bring a keepsake to level 5.', 'Få et tilbehør opp på nivå 5.'], w('toybox'), (n: NightView) => n.h.passives.filter((q) => q.level >= 5).length),
  D('fine5', 'first', 8, 'best', ['On the Hour', 'På slaget'], ['Fell eight fine specimens in one night.', 'Fell åtte praktfulle eksemplarer på én natt.'], w('cuckoo'), (n: NightView) => n.s.stats.elites),
  D('dawn', 'first', 1, 'sum', ['Morning', 'Morgen'], ['See the sun come up.', 'Se sola stå opp.'], fig('naal'), dawns),
  D('round', 'first', 16, 'have', ['The Long Way Round', 'Den lange veien rundt'], ['Go out sixteen nights. The Pines open, with or without a morning in the Meadow.', 'Gå ut seksten netter. Furuskogen åpner, med eller uten en morgen på Enga.'], st('pines'), (q: SwarmProfile) => q.runs),

  // ---------------------------------------------------------------------------- pests
  F('beetle', 'beetle', 40000, ['Carpentry', 'Snekkerarbeid'], ['Fell 40 000 Carpet Beetles.', 'Fell 40 000 pelsbiller.'], g(200)),
  F('ant', 'ant', 25000, ['Census', 'Folketelling'], ['Fell 25 000 Ants. Counting them was the hard part.', 'Fell 25 000 maur. Tellingen var det vanskelige.'], g(200)),
  F('silverfish', 'silverfish', 15000, ['The Bathroom Floor', 'Baderomsgulvet'], ['Fell 15 000 Silverfish.', 'Fell 15 000 sølvkre.'], g(200)),
  F('moth', 'moth', 6000, ['Drawn to It', 'Trukket mot det'], ['Fell 6000 Clothes Moths.', 'Fell 6000 klesmøll.'], r('lastmatch')),
  F('dustbunny', 'dustbunny', 6000, ['Spring Cleaning', 'Vårrengjøring'], ['Fell 6000 Dust Bunnies. The small ones they turn into do not count.', 'Fell 6000 hybelkaniner. De små de blir til, teller ikke.'], r('paraffin')),
  F('spiderling', 'spiderling', 8000, ['Small Print', 'Liten skrift'], ['Fell 8000 Spiderlings.', 'Fell 8000 edderkoppunger.'], r('stray')),
  F('larva', 'larva', 5000, ['Lavender in the Drawers', 'Lavendel i skuffene'], ['Fell 5000 Case-bearers.', 'Fell 5000 møll-larver.'], r('pillow')),
  F('pillbug', 'pillbug', 4000, ['Rolled Over', 'Rullet over'], ['Fell 4000 Pillbugs.', 'Fell 4000 skrukketroll.'], g(250)),
  F('earwig', 'earwig', 4000, ['Behind You', 'Bak deg'], ['Fell 4000 Earwigs. Watch your back.', 'Fell 4000 saksedyr. Pass ryggen.'], g(250)),
  F('woodworm', 'woodworm', 2500, ['Knock on Wood', 'Bank i bordet'], ['Fell 2500 Woodworms.', 'Fell 2500 borebiller.'], r('metronome')),
  F('weevil', 'weevil', 2500, ['Out of the Flour', 'Ut av melet'], ['Fell 2500 Weevils.', 'Fell 2500 snutebiller.'], r('inkwell')),
  F('mold', 'mold', 800, ['Air the Room', 'Luft ut'], ['Fell 800 patches of Mould.', 'Fell 800 muggsopper.'], g(300)),
  F('hornet', 'hornet', 3500, ['Read the Line', 'Les linja'], ['Fell 3500 Hornets. They tell you where they are going.', 'Fell 3500 geitehamser. De sier jo fra hvor de skal.'], r('dice')),
  F('stag', 'stag', 800, ['Antlers', 'Gevir'], ['Fell 800 Stag Beetles.', 'Fell 800 eikehjorter.'], r('licence')),
  F('spider', 'spider', 8, ['The Lady of the House', 'Fruen i huset'], ['Fell the House Spider eight times.', 'Fell husedderkoppen åtte ganger.'], g(300)),
  F('centipede', 'centipede', 8, ['Thirty Legs, Mostly', 'Tretti bein, stort sett'], ['Fell the Centipede eight times.', 'Fell skolopenderen åtte ganger.'], g(300)),
  F('mouse', 'mouse', 8, ['No Cat Required', 'Uten katt'], ['Fell the Mouse eight times.', 'Fell musa åtte ganger.'], g(300)),
  F('hawkmoth', 'hawkmoth', 8, ['A Skull on the Back', 'Dødninghode på ryggen'], ["Fell the Death's-head Hawkmoth eight times.", 'Fell dødninghodet åtte ganger.'], g(300)),
  D('collector', 'pests', 150, 'sum', ['The Collector', 'Samleren'], ['Fell 150 fine specimens.', 'Fell 150 praktfulle eksemplarer.'], r('icetongs'), (n: NightView) => n.s.stats.elites),
  D('fell3', 'pests', 120000, 'sum', ['Standing Order', 'Stående ordre'], ['Fell 120 000 pests, all nights together.', 'Fell 120 000 skadedyr, alle netter til sammen.'], fig('tinn'), (n: NightView) => n.s.stats.kills),
  D('fell4', 'pests', 1000000, 'sum', ['Nothing Left to Count', 'Ingenting igjen å telle'], ['Fell a million pests. There are more.', 'Fell en million skadedyr. Det finnes flere.'], g(2500), (n: NightView) => n.s.stats.kills),

  // ---------------------------------------------------------------------------- things
  D('evolve5', 'things', 5, 'have', ['Five Good Ideas', 'Fem gode ideer'], ['Evolve five different weapons.', 'Utvikle fem forskjellige våpen.'], r('favourite'), (q: SwarmProfile) => q.evolved.length),
  D('evolve12', 'things', 12, 'have', ['The Workshop', 'Verkstedet'], ['Evolve twelve different weapons.', 'Utvikle tolv forskjellige våpen.'], r('emptydrawer'), (q: SwarmProfile) => q.evolved.length),
  D('evolve22', 'things', 22, 'have', ['The Whole Cabinet', 'Hele skapet'], ['Evolve all twenty-two.', 'Utvikle alle tjueto.'], g(3000), (q: SwarmProfile) => q.evolved.length),
  D('evolve4', 'things', 4, 'best', ['A Good Night’s Work', 'Godt nattarbeid'], ['Evolve four weapons in one night.', 'Utvikle fire våpen på én natt.'], r('tally'), (n: NightView) => n.h.weapons.filter((q) => q.evolved).length),
  D('relics12', 'things', 12, 'have', ['Curiosities', 'Kuriositeter'], ['Have held twelve different curiosities.', 'Ha holdt i tolv forskjellige kuriositeter.'], r('deck'), (q: SwarmProfile) => q.seenRelics.length),
  D('relics30', 'things', 30, 'have', ['Label Everything', 'Sett lapp på alt'], ['Have held thirty different curiosities.', 'Ha holdt i tretti forskjellige kuriositeter.'], g(1200), (q: SwarmProfile) => q.seenRelics.length),
  D('boons5', 'things', 5, 'best', ['Five Lamps', 'Fem lamper'], ['Take five boons in one night.', 'Få fem gaver på én natt.'], r('candlestump'), (n: NightView) => n.s.stats.boons ?? 0),
  D('many', 'things', 12000, 'best', ['Overtime', 'Overtid'], ['Fell 12 000 pests in one night.', 'Fell 12 000 skadedyr på én natt.'], r('librarybook'), (n: NightView) => n.s.stats.kills),
  D('gold500', 'things', 500, 'best', ['Heavy Pockets', 'Tunge lommer'], ['Have 500 gold on you when the night ends.', 'Ha 500 gull på deg når natta er over.'], r('savings'), (n: NightView) => n.h.gold),
  D('level45', 'things', 45, 'best', ['Well Lit', 'Godt opplyst'], ['Reach level 45 in one night.', 'Kom til nivå 45 på én natt.'], g(500), (n: NightView) => n.s.level),
  D('box40', 'things', 40, 'have', ['Every Little Drawer', 'Hver minste skuff'], ['Take forty steps in the sewing box.', 'Ta førti trinn i syskrinet.'], g(1000), steps),

  // ---------------------------------------------------------------------------- places
  D('meadow3', 'places', 3, 'have', ['Knows the Meadow', 'Kjent på Enga'], ['Win the third night in the Meadow.', 'Vinn den tredje natta på Enga.'], g(350), (q: SwarmProfile) => nightOf(q, 'meadow')),
  D('fifth', 'places', 5, 'have', ['Halfway to Ten', 'Halvveis til ti'], ['Win the fifth night in any arena.', 'Vinn den femte natta på en hvilken som helst arena.'], r('loosethread'), (q: SwarmProfile) => Math.max(0, ...STAGE_IDS.map((id) => nightOf(q, id)))),
  D('tenth', 'places', 10, 'have', ['The Longest One', 'Den lengste'], ['Win the tenth night in any arena.', 'Vinn den tiende natta på en hvilken som helst arena.'], g(2500), (q: SwarmProfile) => Math.max(0, ...STAGE_IDS.map((id) => nightOf(q, id)))),
  D('all1', 'places', 6, 'have', ['Six Mornings', 'Seks morgener'], ['See a morning in all six arenas.', 'Se en morgen på alle de seks arenaene.'], g(1200), (q: SwarmProfile) => everywhere(q, 1)),
  D('all5', 'places', 6, 'have', ['Thirty Nights', 'Tretti netter'], ['Win the fifth night in all six arenas.', 'Vinn den femte natta på alle de seks arenaene.'], g(3500), (q: SwarmProfile) => everywhere(q, 5)),
  D('shrines60', 'places', 60, 'sum', ['The Lamplighter', 'Lyktetenneren'], ['Sixty lamps lit and places used.', 'Seksti lamper tent og steder brukt.'], g(400), (n: NightView) => n.s.stats.shrines),
  D('events100', 'places', 100, 'sum', ['Never a Quiet Evening', 'Aldri en rolig kveld'], ['Live through a hundred things that happen.', 'Kom gjennom hundre ting som skjer.'], g(400), (n: NightView) => n.s.stats.events),
  secret('meadow', ['Something in the Grass', 'Noe i gresset'], ['There is something in the Meadow that nobody has asked about.', 'Det er noe på Enga ingen har spurt om.']),
  secret('pines', ['Between the Trees', 'Mellom trærne'], ['There is something in the Pines that does not grow there.', 'Det er noe i Furuskogen som ikke vokser der.']),
  secret('fells', ['Under the Snow', 'Under snøen'], ['Somebody left something on the Fells and never came back for it.', 'Noen la igjen noe på Vidda og kom aldri tilbake etter det.']),
  secret('dunes', ['Not a Mirage', 'Ikke en luftspeiling'], ['One of the things you see in the Dunes is really there.', 'En av tingene du ser i Sanddynene, er der på ordentlig.']),
  secret('cinders', ['Still Warm', 'Fortsatt varm'], ['Something in the Cinders was put aside to cool.', 'Noe i Askeheia ble satt til side for å kjølne.']),
  secret('attic', ['The Bottom Box', 'Den nederste esken'], ['Somewhere in the Attic is the box everybody was looking for.', 'Et sted på Loftet står den esken alle lette etter.']),

  // ---------------------------------------------------------------------------- figures
  dawnWith('linnea', ['Linnea Sees Morning', 'Linnea ser morgenen'], ['Win a night with Linnea.', 'Vinn en natt med Linnea.']),
  dawnWith('saga', ['Saga Sees Morning', 'Saga ser morgenen'], ['Win a night with Saga.', 'Vinn en natt med Saga.']),
  dawnWith('rune', ['Rune Sees Morning', 'Rune ser morgenen'], ['Win a night with Rune.', 'Vinn en natt med Rune.']),
  dawnWith('flint', ['Flint Sees Morning', 'Flint ser morgenen'], ['Win a night with Flint.', 'Vinn en natt med Flint.']),
  dawnWith('naal', ['Nål Sees Morning', 'Nål ser morgenen'], ['Win a night with Nål.', 'Vinn en natt med Nål.']),
  dawnWith('tinn', ['Tinn Sees Morning', 'Tinn ser morgenen'], ['Win a night with Tinn. He would rather stay at his post.', 'Vinn en natt med Tinn. Han vil helst bli på post.']),
  D('master', 'figures', 20, 'have', ['Gilded', 'Forgylt'], ['Bring one figure to mastery 20.', 'Få én figur opp i mesterskap 20.'], g(1500), (q: SwarmProfile) => Math.max(1, ...HERO_IDS.map((h) => masteryOf(q.heroes[h]?.xp ?? 0).level))),
  D('friends', 'figures', 5, 'sum', ['Up You Get', 'Opp med deg'], ['Help a friend up five times.', 'Hjelp en venn på beina fem ganger.'], g(250), (n: NightView) => n.h.revived),

  // ---------------------------------------------------------------------------- for the proud
  D('scratch', 'proud', 1, 'sum', ['Hardly a Scratch', 'Knapt en skramme'], ['Win a night and lose less than 120 health in all.', 'Vinn en natt og mist mindre enn 120 helse til sammen.'], g(600), (n: NightView) => (n.won && n.h.taken < 120 ? 1 : 0)),
  D('three3', 'proud', 1, 'sum', ['Travelling Light', 'Lett bagasje'], ['Win a night with three weapons or fewer.', 'Vinn en natt med tre våpen eller færre.'], g(700), (n: NightView) => (n.won && n.h.weapons.length <= 3 ? 1 : 0)),
  D('nothing', 'proud', 1, 'sum', ['Nothing Up My Sleeve', 'Ingenting i ermet'], ['Win a night without a single curiosity.', 'Vinn en natt uten en eneste kuriositet.'], g(500), (n: NightView) => (n.won && !n.h.relics.length ? 1 : 0)),
  D('vow1', 'proud', 1, 'sum', ['A Promise', 'Et løfte'], ['Win a night with a vow.', 'Vinn en natt med et løfte.'], g(300), (n: NightView) => (n.won && n.s.vows.length ? 1 : 0)),
  D('vow3', 'proud', 1, 'sum', ['Three Promises', 'Tre løfter'], ['Win a night with three vows.', 'Vinn en natt med tre løfter.'], g(1000), (n: NightView) => (n.won && n.s.vows.length > 2 ? 1 : 0)),
  D('late20', 'proud', 1200, 'best', ['Overslept', 'Forsov seg'], ['Stay out for twenty minutes.', 'Hold ut i tjue minutter.'], g(700), (n: NightView) => n.s.time),
  D('late30', 'proud', 1800, 'best', ['What Day Is It', 'Hvilken dag er det'], ['Stay out for half an hour.', 'Hold ut i en halvtime.'], g(2500), (n: NightView) => n.s.time),
  D('daily7', 'proud', 7, 'have', ['The Paper Round', 'Avisruta'], ['Play the night of the day on seven different days.', 'Spill dagens natt på sju forskjellige dager.'], g(500), (q: SwarmProfile) => Object.keys(q.daily).length),
  D('eighth', 'proud', 3, 'have', ['Eight, Three Times', 'Åtte, tre ganger'], ['Win the eighth night in three arenas.', 'Vinn den åttende natta på tre arenaer.'], g(3000), (q: SwarmProfile) => everywhere(q, 8)),
];
export const ERRANDS_BY: Record<string, ErrandDef> = Object.fromEntries(ERRANDS.map((e) => [e.id, e]));
/** how far somebody has come, 0..goal */
export function progress(q: SwarmProfile, id: string): number { const e = ERRANDS_BY[id]; if (!e) return 0; if (q.done.includes(id)) return e.goal; return Math.min(e.goal, Math.floor(e.have ? e.have(q) : q.errands[id] ?? 0)); }
