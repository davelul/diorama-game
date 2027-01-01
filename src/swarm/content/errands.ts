/** Quests / oppdrag: what there is to do, and what comes of it. Shown with their progress; `settle` counts after every night. Everything that is not there from the start comes from here, from the islands or from practice. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import { enemiesBuilt } from '@/content/enemies';
import { heroesBuilt } from '@/content/heroes';
import { STAGE_IDS, WEAPON_IDS, type EnemyId, type HeroId, type PassiveId, type RelicId, type StageId, type SwarmHero, type SwarmState, type WeaponId } from '../types';
import { masteryOf } from './figures';
import type { SwarmProfile } from './profile';

export type Gift = { kind: 'weapon'; id: WeaponId; n?: number } | { kind: 'passive'; id: PassiveId; n?: number } | { kind: 'relic'; id: RelicId; n?: number } | { kind: 'figure'; id: HeroId; n?: number } | { kind: 'stage'; id: StageId; n?: number } | { kind: 'gold'; id: 'gold'; n: number };
export type ErrandGroup = 'first' | 'pests' | 'things' | 'places' | 'figures' | 'proud';
/** one night, as a quest sees it */ export interface NightView { s: SwarmState; h: SwarmHero; won: boolean }
export interface ErrandDef {
  id: string; group: ErrandGroup; name: L; desc: L; goal: number; gives: Gift[]; /** shown with a dark name until it is done */ secret?: boolean; /** the Warden or the monster it is about: no quest before the game has them */ of?: string;
  /** sum: added up over all nights · best: the best single night · have: read off the profile */ how: 'sum' | 'best' | 'have'; night?(n: NightView): number; have?(p: SwarmProfile): number;
}
export const ERRAND_GROUPS: { id: ErrandGroup; name: L }[] = [
  { id: 'first', name: l('The first evenings', 'De første kveldene') }, { id: 'pests', name: l('Monsters', 'Monstre') }, { id: 'things', name: l('Things', 'Ting') }, { id: 'places', name: l('Places', 'Steder') }, { id: 'figures', name: l('Wardens', 'Voktere') }, { id: 'proud', name: l('For the proud', 'For de stolte') },
];
type T = [string, string];
/** Round four's Wardens and monsters by name: their quests are written here before their rules are, and appear together with them (end of the list). */
type Who = HeroId | 'tora' | 'embla' | 'ylva' | 'ravn'; type Kind = EnemyId | 'bats' | 'balloon' | 'wyvern' | 'knight' | 'shade' | 'sapper' | 'dragon';
const fell = (n: NightView, ...k: Kind[]): number => k.reduce((a, q) => a + ((n.s.stats.byType as Partial<Record<Kind, number>>)[q] ?? 0), 0);
const w = (id: WeaponId): Gift => ({ kind: 'weapon', id }), p = (id: PassiveId): Gift => ({ kind: 'passive', id }), r = (id: RelicId): Gift => ({ kind: 'relic', id }), g = (n: number): Gift => ({ kind: 'gold', id: 'gold', n }), fig = (id: Who): Gift => ({ kind: 'figure', id: id as HeroId }), st = (id: StageId): Gift => ({ kind: 'stage', id });
const D = (id: string, group: ErrandGroup, goal: number, how: ErrandDef['how'], name: T, desc: T, gives: Gift | Gift[], f: ((n: NightView) => number) | ((q: SwarmProfile) => number), secret?: boolean): ErrandDef => ({ id, group, goal, how, name: l(...name), desc: l(...desc), gives: Array.isArray(gives) ? gives : [gives], ...(how === 'have' ? { have: f as (q: SwarmProfile) => number } : { night: f as (n: NightView) => number }), ...(secret ? { secret } : {}) });
const F = (kind: Kind, goal: number, name: T, desc: T, gives: Gift): ErrandDef => ({ ...D(kind, 'pests', goal, 'sum', name, desc, gives, (n: NightView) => fell(n, kind)), of: kind });
const dawns = (n: NightView): number => (n.won ? 1 : 0), steps = (q: SwarmProfile): number => Object.values(q.meta).reduce((a, b) => a + b, 0), nightOf = (q: SwarmProfile, id: StageId): number => q.nights[id] ?? 0, everywhere = (q: SwarmProfile, n: number): number => STAGE_IDS.filter((id) => nightOf(q, id) >= n).length;
const secret = (id: StageId, name: T, desc: T): ErrandDef => D(`secret-${id}`, 'places', 1, 'have', name, desc, g(250), (q: SwarmProfile) => (q.secrets.includes(id) ? 1 : 0), true);
const dawnWith = (id: Who, name: T, desc: T): ErrandDef => ({ ...D(`dawn-${id}`, 'figures', 1, 'have', name, desc, g(200), (q: SwarmProfile) => q.heroes[id as HeroId]?.dawns ?? 0), of: id });
/** the quest that brings a Warden along */ const brings = (id: string, who: Who, goal: number, how: ErrandDef['how'], name: T, desc: T, f: ((n: NightView) => number) | ((q: SwarmProfile) => number)): ErrandDef => ({ ...D(id, 'figures', goal, how, name, desc, fig(who), f), of: who });

const ALL: ErrandDef[] = [
  // ---------------------------------------------------------------------------- the first evenings: one almost every time
  D('three', 'first', 180, 'best', ['Three Minutes', 'Tre minutter'], ['Stay out for three minutes.', 'Hold ut i tre minutter.'], w('marbles'), (n: NightView) => n.s.time),
  D('fell1', 'first', 2500, 'sum', ['A Fair Few', 'En god del'], ['Fell 2500 monsters, all nights together.', 'Fell 2500 monstre, alle netter til sammen.'], w('top'), (n: NightView) => n.s.stats.kills),
  D('jars', 'first', 25, 'sum', ['Breakages', 'Knust'], ['Break 25 of whatever stands about.', 'Knus 25 av det som står rundt omkring.'], p('clover'), (n: NightView) => n.s.stats.crates),
  D('box', 'first', 3, 'have', ['Light Luggage', 'Lett oppakning'], ['Take three steps in the Knapsack.', 'Ta tre trinn i skreppa.'], w('planes'), steps),
  D('five', 'first', 330, 'best', ['Past the First of Three', 'Forbi den første av tre'], ['Stay out for five and a half minutes. Somebody large arrives after five.', 'Hold ut i fem og et halvt minutt. Det kommer en stor en etter fem.'], p('bellows'), (n: NightView) => n.s.time),
  D('chests', 'first', 10, 'sum', ['Not Locked', 'Ikke låst'], ['Open ten chests. The crowned ones carry them.', 'Åpne ti kister. De kronede bærer dem.'], r('ribbon'), (n: NightView) => n.s.stats.chests),
  D('lamps', 'first', 5, 'sum', ['Good Light', 'Godt lys'], ['Five places used: stand in the circle of a beacon until it burns, or ask at one of the others.', 'Fem steder brukt: Stå i ringen til en varde til den brenner, eller spør ved et av de andre.'], p('primer'), (n: NightView) => n.s.stats.shrines),
  D('boss1', 'first', 1, 'sum', ['Somebody Large', 'En stor en'], ['Fell a boss. Any boss.', 'Fell en sjef. Hvilken som helst.'], w('scissors'), (n: NightView) => n.s.stats.bosses),
  D('level20', 'first', 20, 'best', ['Quick Study', 'Lærenem'], ['Reach level 20 in one night.', 'Kom til nivå 20 på én natt.'], w('musicbox'), (n: NightView) => n.s.level),
  D('evolve1', 'first', 1, 'sum', ['Grown Up', 'Blitt voksen'], ['Evolve a weapon: level 8, and the talisman it goes with.', 'Utvikle et våpen: nivå 8, og talismanen det hører sammen med.'], w('leyden'), (n: NightView) => n.s.stats.evolved.length),
  D('purse', 'first', 1500, 'have', ['Small Change', 'Småpenger'], ['Carry home 1500 gold, all told.', 'Ta med hjem 1500 gull, alt i alt.'], p('ledger'), (q: SwarmProfile) => q.earned),
  D('six', 'first', 6, 'best', ['Both Hands Full', 'Begge hender fulle'], ['Carry six weapons at once.', 'Bær seks våpen på én gang.'], w('buttons'), (n: NightView) => n.h.weapons.length),
  D('worn', 'first', 2000, 'sum', ['Worn Through', 'Gjennomslitt'], ['Lose 2000 health, all nights together. This one tends to do itself.', 'Mist 2000 helse, alle netter til sammen. Dette pleier å ordne seg selv.'], p('coat'), (n: NightView) => n.h.taken),
  D('fell2', 'first', 25000, 'sum', ['Where There Is Smoke', 'Der det er røyk'], ['Fell 25 000 monsters, all nights together.', 'Fell 25 000 monstre, alle netter til sammen.'], fig('flint'), (n: NightView) => n.s.stats.kills),
  D('ten', 'first', 600, 'best', ['Ten Minutes', 'Ti minutter'], ['Stay out for ten minutes.', 'Hold ut i ti minutter.'], w('lens'), (n: NightView) => n.s.time),
  D('regular', 'first', 10, 'have', ['Regular', 'Stamgjest'], ['Go out ten nights. How they end does not matter.', 'Gå ut ti netter. Hvordan de ender, er ikke så nøye.'], p('mirror'), (q: SwarmProfile) => q.runs),
  D('five5', 'first', 1, 'sum', ['Finished', 'Ferdig'], ['Bring a talisman to level 5.', 'Få en talisman opp på nivå 5.'], w('toybox'), (n: NightView) => n.h.passives.filter((q) => q.level >= 5).length),
  D('fine5', 'first', 8, 'best', ['On the Hour', 'På slaget'], ['Fell eight crowned ones in one night.', 'Fell åtte kronede på én natt.'], w('cuckoo'), (n: NightView) => n.s.stats.elites),
  D('dawn', 'first', 1, 'sum', ['Morning', 'Morgen'], ['See the sun come up.', 'Se sola stå opp.'], fig('naal'), dawns),
  D('round', 'first', 16, 'have', ['The Long Way Round', 'Den lange veien rundt'], ['Go out sixteen nights. The Whisper Pines open, with or without a morning on Bonfire Meadow.', 'Gå ut seksten netter. Hviskeskogen åpner, med eller uten en morgen på Bålenga.'], st('pines'), (q: SwarmProfile) => q.runs),

  // ---------------------------------------------------------------------------- monsters
  F('beetle', 40000, ['Nobody Sent Them Home', 'Ingen sendte dem hjem'], ['Fell 40 000 Goblins.', 'Fell 40 000 gobliner.'], g(200)),
  F('ant', 25000, ['Census', 'Folketelling'], ['Fell 25 000 Spear Goblins. Counting them was the hard part.', 'Fell 25 000 spydgobliner. Tellingen var det vanskelige.'], g(200)),
  F('silverfish', 15000, ['Something Moved', 'Noe rørte seg'], ['Fell 15 000 Darklings.', 'Fell 15 000 mørklinger.'], g(200)),
  F('moth', 6000, ['Never Good at Landing', 'Dårlig til å lande'], ['Fell 6000 Ember Imps.', 'Fell 6000 flammeunger.'], r('lastmatch')),
  F('dustbunny', 6000, ['Mind Your Boots', 'Pass støvlene'], ['Fell 6000 Slimes. The small ones they turn into do not count.', 'Fell 6000 slimklumper. De små de blir til, teller ikke.'], r('paraffin')),
  F('spiderling', 8000, ['Small Print', 'Liten skrift'], ['Fell 8000 Spiderlings.', 'Fell 8000 edderkoppunger.'], r('stray')),
  F('larva', 5000, ['Scraping the Barrel', 'Bunnen av tønna'], ['Fell 5000 Barrel Goblins.', 'Fell 5000 tønnegobliner.'], r('pillow')),
  F('pillbug', 4000, ['Rolled Over', 'Rullet over'], ['Fell 4000 Boulderbacks.', 'Fell 4000 rullesteiner.'], g(250)),
  F('earwig', 4000, ['Behind You', 'Bak deg'], ['Fell 4000 Cutpurses. Watch your back.', 'Fell 4000 lommetyver. Pass ryggen.'], g(250)),
  F('woodworm', 2500, ['Solid Ground', 'Fast grunn'], ['Fell 2500 Stone Moles.', 'Fell 2500 steinmuldvarper.'], r('metronome')),
  F('weevil', 2500, ['And Feathers', 'Og fjær'], ['Fell 2500 Tar Throwers.', 'Fell 2500 tjærekastere.'], r('inkwell')),
  F('mold', 800, ['Second Opinion Needed', 'Trenger en annen lege'], ['Fell 800 Shamans.', 'Fell 800 sjamaner.'], g(300)),
  F('hornet', 3500, ['Read the Line', 'Les linja'], ['Fell 3500 Wasp Riders. They tell you where they are going.', 'Fell 3500 vepseryttere. De sier jo fra hvor de skal.'], r('dice')),
  F('stag', 800, ['Loose Stones', 'Løse steiner'], ['Fell 800 Golems.', 'Fell 800 golemer.'], r('licence')),
  F('spider', 8, ['Her Majesty', 'Hennes majestet'], ['Fell the Spider Queen eight times.', 'Fell Edderkoppdronninga åtte ganger.'], g(300)),
  F('centipede', 8, ['End of the Line', 'Siste ledd'], ['Fell the Lindworm eight times.', 'Fell Lindormen åtte ganger.'], g(300)),
  F('mouse', 8, ['Supper Is Cancelled', 'Ingen kveldsmat'], ['Fell the Troll King eight times.', 'Fell Trollkongen åtte ganger.'], g(300)),
  F('hawkmoth', 8, ['Good Night', 'God natt'], ['Fell the Night Owl eight times.', 'Fell Nattugla åtte ganger.'], g(300)),
  D('collector', 'pests', 150, 'sum', ['Crown Collector', 'Kronesamler'], ['Fell 150 crowned ones.', 'Fell 150 kronede.'], r('icetongs'), (n: NightView) => n.s.stats.elites),
  D('fell3', 'pests', 120000, 'sum', ['Standing Order', 'Stående ordre'], ['Fell 120 000 monsters, all nights together.', 'Fell 120 000 monstre, alle netter til sammen.'], fig('tinn'), (n: NightView) => n.s.stats.kills),
  D('fell4', 'pests', 1000000, 'sum', ['Nothing Left to Count', 'Ingenting igjen å telle'], ['Fell a million monsters. There are more.', 'Fell en million monstre. Det finnes flere.'], g(2500), (n: NightView) => n.s.stats.kills),
  F('bats', 8000, ['They Will Be Back', 'De kommer tilbake'], ['Fell 8000 Bats.', 'Fell 8000 flaggermus.'], g(200)),
  F('balloon', 200, ['Hot Air', 'Varm luft'], ['Fell 200 Goblin Balloons.', 'Fell 200 goblinballonger.'], g(300)),
  F('wyvern', 400, ['Please Be Seated', 'Sett deg ned'], ['Fell 400 Wyverns.', 'Fell 400 wyverner.'], g(300)),
  F('knight', 2000, ['Mind the Door', 'Pass døra'], ['Fell 2000 Shield-Bearers.', 'Fell 2000 skjoldbærere.'], g(250)),
  F('shade', 2500, ['There You Are', 'Der er du'], ['Fell 2500 Shades.', 'Fell 2500 skygger.'], g(250)),
  F('sapper', 2000, ['Somebody Lit It', 'Noen tente på'], ['Fell 2000 Powder Goblins.', 'Fell 2000 kruttgobliner.'], g(250)),
  F('dragon', 8, ['An Old Acquaintance', 'En gammel kjenning'], ['Fell the Ash Dragon eight times.', 'Fell Askedragen åtte ganger.'], g(300)),

  // ---------------------------------------------------------------------------- things
  D('evolve5', 'things', 5, 'have', ['Five Good Ideas', 'Fem gode ideer'], ['Evolve five different weapons.', 'Utvikle fem forskjellige våpen.'], r('favourite'), (q: SwarmProfile) => q.evolved.length),
  D('evolve12', 'things', 12, 'have', ['The Forge', 'Smia'], ['Evolve twelve different weapons.', 'Utvikle tolv forskjellige våpen.'], r('emptydrawer'), (q: SwarmProfile) => q.evolved.length),
  D('evolve22', 'things', WEAPON_IDS.length, 'have', ['One of Each', 'Ett av hvert'], ['Evolve all twenty-six.', 'Utvikle alle tjueseks.'], g(3000), (q: SwarmProfile) => q.evolved.length),
  D('evolve4', 'things', 4, 'best', ["A Good Night's Work", 'Godt nattarbeid'], ['Evolve four weapons in one night.', 'Utvikle fire våpen på én natt.'], r('tally'), (n: NightView) => n.h.weapons.filter((q) => q.evolved).length),
  D('relics12', 'things', 12, 'have', ['Finders Keepers', 'Den som finner'], ['Have held twelve different relics.', 'Ha holdt i tolv forskjellige relikvier.'], r('deck'), (q: SwarmProfile) => q.seenRelics.length),
  D('relics30', 'things', 30, 'have', ['Nearly Full', 'Snart fullt'], ['Have held thirty different relics.', 'Ha holdt i tretti forskjellige relikvier.'], g(1200), (q: SwarmProfile) => q.seenRelics.length),
  D('boons5', 'things', 5, 'best', ['Five Beacons', 'Fem varder'], ['Take five boons in one night.', 'Få fem gaver på én natt.'], r('candlestump'), (n: NightView) => n.s.stats.boons ?? 0),
  D('many', 'things', 12000, 'best', ['Overtime', 'Overtid'], ['Fell 12 000 monsters in one night.', 'Fell 12 000 monstre på én natt.'], r('librarybook'), (n: NightView) => n.s.stats.kills),
  D('gold500', 'things', 500, 'best', ['Heavy Pockets', 'Tunge lommer'], ['Have 500 gold on you when the night ends.', 'Ha 500 gull på deg når natta er over.'], r('savings'), (n: NightView) => n.h.gold),
  D('level45', 'things', 45, 'best', ['Well Lit', 'Godt opplyst'], ['Reach level 45 in one night.', 'Kom til nivå 45 på én natt.'], g(500), (n: NightView) => n.s.level),
  D('box40', 'things', 40, 'have', ['It Still Closes', 'Den går ennå igjen'], ['Take forty steps in the Knapsack.', 'Ta førti trinn i skreppa.'], g(1000), steps),

  // ---------------------------------------------------------------------------- places
  D('meadow3', 'places', 3, 'have', ['Knows the Meadow', 'Kjent på Bålenga'], ['Win the third night on Bonfire Meadow.', 'Vinn den tredje natta på Bålenga.'], g(350), (q: SwarmProfile) => nightOf(q, 'meadow')),
  D('fifth', 'places', 5, 'have', ['Halfway to Ten', 'Halvveis til ti'], ['Win the fifth night on any island.', 'Vinn den femte natta på en hvilken som helst øy.'], r('loosethread'), (q: SwarmProfile) => Math.max(0, ...STAGE_IDS.map((id) => nightOf(q, id)))),
  D('tenth', 'places', 10, 'have', ['The Longest One', 'Den lengste'], ['Win the tenth night on any island.', 'Vinn den tiende natta på en hvilken som helst øy.'], g(2500), (q: SwarmProfile) => Math.max(0, ...STAGE_IDS.map((id) => nightOf(q, id)))),
  D('all1', 'places', 6, 'have', ['Six Mornings', 'Seks morgener'], ['See a morning on all six islands.', 'Se en morgen på alle de seks øyene.'], g(1200), (q: SwarmProfile) => everywhere(q, 1)),
  D('all5', 'places', 6, 'have', ['Thirty Nights', 'Tretti netter'], ['Win the fifth night on all six islands.', 'Vinn den femte natta på alle de seks øyene.'], g(3500), (q: SwarmProfile) => everywhere(q, 5)),
  D('shrines60', 'places', 60, 'sum', ['Seen from Afar', 'Synlig på avstand'], ['Sixty beacons lit and places used.', 'Seksti varder tent og steder brukt.'], g(400), (n: NightView) => n.s.stats.shrines),
  D('events100', 'places', 100, 'sum', ['Never a Quiet Evening', 'Aldri en rolig kveld'], ['Live through a hundred things that happen.', 'Kom gjennom hundre ting som skjer.'], g(400), (n: NightView) => n.s.stats.events),
  secret('meadow', ['Something in the Grass', 'Noe i gresset'], ['There is something on Bonfire Meadow that nobody has asked about.', 'Det er noe på Bålenga ingen har spurt om.']),
  secret('pines', ['Between the Trees', 'Mellom trærne'], ['There is something in the Whisper Pines that does not grow there.', 'Det er noe i Hviskeskogen som ikke vokser der.']),
  secret('fells', ['Under the Snow', 'Under snøen'], ['Somebody left something on the Frost Fells and never came back for it.', 'Noen la igjen noe på Frostvidda og kom aldri tilbake etter det.']),
  secret('dunes', ['Not a Mirage', 'Ikke en luftspeiling'], ['One of the things you see in the Singing Sands is really there.', 'En av tingene du ser på Syngesanden, er der på ordentlig.']),
  secret('cinders', ['Still Warm', 'Fortsatt varm'], ['Something in the Cinders was put aside to cool.', 'Noe i Askeheia ble satt til side for å kjølne.']),
  secret('attic', ['The Small Door', 'Den lille døra'], ['Somewhere in the Night Palace is a door nobody was supposed to fit through.', 'Et sted i Nattslottet er det en dør ingen skulle få plass i.']),

  // ---------------------------------------------------------------------------- Wardens
  dawnWith('linnea', ['Linnea Sees Morning', 'Linnea ser morgenen'], ['Win a night with Linnea.', 'Vinn en natt med Linnea.']),
  dawnWith('saga', ['Saga Sees Morning', 'Saga ser morgenen'], ['Win a night with Saga.', 'Vinn en natt med Saga.']),
  dawnWith('rune', ['Rune Sees Morning', 'Rune ser morgenen'], ['Win a night with Rune.', 'Vinn en natt med Rune.']),
  dawnWith('flint', ['Flint Sees Morning', 'Flint ser morgenen'], ['Win a night with Flint.', 'Vinn en natt med Flint.']),
  dawnWith('naal', ['Nål Sees Morning', 'Nål ser morgenen'], ['Win a night with Nål.', 'Vinn en natt med Nål.']),
  dawnWith('tinn', ['Tinn Sees Morning', 'Tinn ser morgenen'], ['Win a night with Tinn. He would rather stay at his post.', 'Vinn en natt med Tinn. Han vil helst bli på post.']),
  D('master', 'figures', 20, 'have', ['Gold Trim', 'Gullkant'], ['Bring one Warden to mastery 20.', 'Få én vokter opp i mesterskap 20.'], g(1500), (q: SwarmProfile) => Math.max(1, ...heroesBuilt().map((h) => masteryOf(q.heroes[h]?.xp ?? 0).level))),
  D('friends', 'figures', 5, 'sum', ['Up You Get', 'Opp med deg'], ['Help a friend up five times.', 'Hjelp en venn på beina fem ganger.'], g(250), (n: NightView) => n.h.revived),
  brings('thunder', 'tora', 60000, 'sum', ['Thunder in the Distance', 'Torden i det fjerne'], ['Fell 60 000 monsters, all nights together.', 'Fell 60 000 monstre, alle netter til sammen.'], (n: NightView) => n.s.stats.kills),
  brings('egg', 'embla', 40, 'sum', ['One of the Eggs', 'Et av eggene'], ['Open forty chests. One of them is warm.', 'Åpne førti kister. En av dem er varm.'], (n: NightView) => n.s.stats.chests),
  brings('wolfnight', 'ylva', 9000, 'sum', ['Wolf Night', 'Ulvenatt'], ['Fell 9000 that fly, all nights together.', 'Fell 9000 som flyr, alle netter til sammen.'], (n: NightView) => fell(n, 'moth', 'hornet', 'bats', 'balloon', 'wyvern')),
  brings('threedawns', 'ravn', 3, 'have', ['Three Mornings', 'Tre morgener'], ['See the sun come up on three different islands.', 'Se sola stå opp på tre forskjellige øyer.'], (q: SwarmProfile) => everywhere(q, 1)),
  dawnWith('tora', ['Tora Sees Morning', 'Tora ser morgenen'], ['Win a night with Tora.', 'Vinn en natt med Tora.']),
  dawnWith('embla', ['Embla Sees Morning', 'Embla ser morgenen'], ['Win a night with Embla. Glo has to be woken for it.', 'Vinn en natt med Embla. Glo må vekkes.']),
  dawnWith('ylva', ['Ylva Sees Morning', 'Ylva ser morgenen'], ['Win a night with Ylva.', 'Vinn en natt med Ylva.']),
  dawnWith('ravn', ['Ravn Sees Morning', 'Ravn ser morgenen'], ['Win a night with Ravn. Somebody has to see him do it.', 'Vinn en natt med Ravn. Noen må se at han gjør det.']),

  // ---------------------------------------------------------------------------- for the proud
  D('scratch', 'proud', 1, 'sum', ['Hardly a Scratch', 'Knapt en skramme'], ['Win a night and lose less than 120 health in all.', 'Vinn en natt og mist mindre enn 120 helse til sammen.'], g(600), (n: NightView) => (n.won && n.h.taken < 120 ? 1 : 0)),
  D('three3', 'proud', 1, 'sum', ['Travelling Light', 'Lett bagasje'], ['Win a night with three weapons or fewer.', 'Vinn en natt med tre våpen eller færre.'], g(700), (n: NightView) => (n.won && n.h.weapons.length <= 3 ? 1 : 0)),
  D('nothing', 'proud', 1, 'sum', ['Nothing Up My Sleeve', 'Ingenting i ermet'], ['Win a night without a single relic.', 'Vinn en natt uten en eneste relikvie.'], g(500), (n: NightView) => (n.won && !n.h.relics.length ? 1 : 0)),
  D('vow1', 'proud', 1, 'sum', ['A Promise', 'Et løfte'], ['Win a night with a vow.', 'Vinn en natt med et løfte.'], g(300), (n: NightView) => (n.won && n.s.vows.length ? 1 : 0)),
  D('vow3', 'proud', 1, 'sum', ['Three Promises', 'Tre løfter'], ['Win a night with three vows.', 'Vinn en natt med tre løfter.'], g(1000), (n: NightView) => (n.won && n.s.vows.length > 2 ? 1 : 0)),
  D('late20', 'proud', 1200, 'best', ['Overslept', 'Forsov seg'], ['Stay out for twenty minutes.', 'Hold ut i tjue minutter.'], g(700), (n: NightView) => n.s.time),
  D('late30', 'proud', 1800, 'best', ['What Day Is It', 'Hvilken dag er det'], ['Stay out for half an hour.', 'Hold ut i en halvtime.'], g(2500), (n: NightView) => n.s.time),
  D('daily7', 'proud', 7, 'have', ['Same Time Tomorrow', 'Samme tid i morgen'], ['Play the night of the day on seven different days.', 'Spill dagens natt på sju forskjellige dager.'], g(500), (q: SwarmProfile) => Object.keys(q.daily).length),
  D('eighth', 'proud', 3, 'have', ['Eight, Three Times', 'Åtte, tre ganger'], ['Win the eighth night on three islands.', 'Vinn den åttende natta på tre øyer.'], g(3000), (q: SwarmProfile) => everywhere(q, 8)),
];
const HERE = new Set<string>([...heroesBuilt(), ...enemiesBuilt()]);
export const ERRANDS: ErrandDef[] = ALL.filter((e) => !e.of || HERE.has(e.of));
export const ERRANDS_BY: Record<string, ErrandDef> = Object.fromEntries(ERRANDS.map((e) => [e.id, e]));
/** how far somebody has come, 0..goal */
export function progress(q: SwarmProfile, id: string): number { const e = ERRANDS_BY[id]; if (!e) return 0; if (q.done.includes(id)) return e.goal; return Math.min(e.goal, Math.floor(e.have ? e.have(q) : q.errands[id] ?? 0)); }
