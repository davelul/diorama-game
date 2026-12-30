import type { L } from '@/core/i18n';
import type { EnemyId, HeroId } from '@/sim/types';
import type { Profile, RunSummary } from './progress';
import { CHARMS } from './charms';
import { ENEMIES } from './enemies';
import { l } from './text';

export interface AchievementDef { id: string; name: L; desc: L; icon: string; /** hidden until earned */ secret?: boolean; test(r: RunSummary, p: Profile): boolean; /** 0..1 for a progress bar, if it makes sense */ progress?(p: Profile): number }
const stars = (p: Profile): number => Object.values(p.levels).reduce((n, v) => n + (v?.stars.calm ?? 0) + (v?.stars.proper ?? 0) + (v?.stars.infestation ?? 0), 0);
const cleared = (p: Profile): number => Object.values(p.levels).filter((v) => v && ((v.stars.calm ?? 0) + (v.stars.proper ?? 0) + (v.stars.infestation ?? 0)) > 0).length;
const pinned = (p: Profile): number => (Object.keys(ENEMIES) as EnemyId[]).filter((e) => (p.kills[e] ?? 0) >= ENEMIES[e].pinAt).length;
const kills = (p: Profile): number => Object.values(p.kills).reduce<number>((a, b) => a + (b ?? 0), 0);
const HEROES: HeroId[] = ['linnea', 'saga', 'rune', 'tinn', 'flint', 'naal'];
const frac = (a: number, b: number): number => Math.min(1, a / b);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstlight', icon: 'lamp', name: l('Still Burning', 'Den brenner ennå'), desc: l('Save your first Lamp.', 'Redd den første Lampen.'), test: (r) => r.won },
  { id: 'untouched', icon: 'glass', name: l('Not a Scratch', 'Ikke en ripe'), desc: l('Win with the Lamp untouched on Proper.', 'Vinn med urørt Lampe på Ordentlig.'), test: (r) => r.won && r.stars === 3 && r.difficulty !== 'calm' },
  { id: 'closecall', icon: 'candle', name: l('Smoulder', 'Ulmebrann'), desc: l('Win with 5 health or less left in the Lamp.', 'Vinn med 5 eller mindre igjen av Lampens helse.'), secret: true, test: (r) => r.won && r.lampHp <= 5 },
  { id: 'shelf1', icon: 'shelf', name: l('Top Shelf', 'Øverste hylle'), desc: l('Clear four dioramas.', 'Klar fire dioramaer.'), test: (_, p) => cleared(p) >= 4, progress: (p) => frac(cleared(p), 4) },
  { id: 'shelf2', icon: 'shelf', name: l('Well Travelled', 'Vidt bereist'), desc: l('Clear eight dioramas.', 'Klar åtte dioramaer.'), test: (_, p) => cleared(p) >= 8, progress: (p) => frac(cleared(p), 8) },
  { id: 'shelf3', icon: 'cabinet', name: l('The Whole Cabinet', 'Hele skapet'), desc: l('Clear all twelve.', 'Klar alle tolv.'), test: (_, p) => cleared(p) >= 12, progress: (p) => frac(cleared(p), 12) },
  { id: 'exterminator', icon: 'broom', name: l('Called a Professional', 'Ringte en fagmann'), desc: l('Win on Infestation.', 'Vinn på Full invasjon.'), test: (r) => r.won && r.difficulty === 'infestation' },
  { id: 'stars50', icon: 'star', name: l('Decorated', 'Dekorert'), desc: l('Collect 50 stars.', 'Samle 50 stjerner.'), test: (_, p) => stars(p) >= 50, progress: (p) => frac(stars(p), 50) },
  { id: 'stars108', icon: 'star', name: l('Curator Emeritus', 'Konservator emeritus'), desc: l('Collect all 108 stars.', 'Samle alle 108 stjernene.'), test: (_, p) => stars(p) >= 108, progress: (p) => frac(stars(p), 108) },
  { id: 'fourfigures', icon: 'figures', name: l('Full Drawer', 'Full skuff'), desc: l('Win with all six figures.', 'Vinn med alle seks figurene.'), test: (_, p) => HEROES.every((h) => (p.heroWins[h] ?? 0) > 0), progress: (p) => frac(HEROES.filter((h) => (p.heroWins[h] ?? 0) > 0).length, HEROES.length) },
  { id: 'pin5', icon: 'pin', name: l('Amateur Entomologist', 'Amatørentomolog'), desc: l('Pin five specimens.', 'Nål opp fem eksemplarer.'), test: (_, p) => pinned(p) >= 5, progress: (p) => frac(pinned(p), 5) },
  { id: 'pinall', icon: 'drawer', name: l('Complete Collection', 'Komplett samling'), desc: l('Pin every specimen.', 'Nål opp alle eksemplarene.'), test: (_, p) => pinned(p) >= 19, progress: (p) => frac(pinned(p), 19) },
  { id: 'kills5000', icon: 'dustpan', name: l('Spring Cleaning', 'Vårrengjøring'), desc: l('Clear away 5000 pests.', 'Rydd unna 5000 skadedyr.'), test: (_, p) => kills(p) >= 5000, progress: (p) => frac(kills(p), 5000) },
  { id: 'nobow', icon: 'tower', name: l('Management Material', 'Lederemne'), desc: l('Win with towers doing nine tenths of the damage.', 'Vinn der tårnene gjør ni tideler av skaden.'), test: (r) => r.won && r.towerDamage > 9 * r.heroDamage },
  { id: 'bowonly', icon: 'bow', name: l('Hands On', 'Egen innsats'), desc: l('Win with the figures doing more damage than the towers.', 'Vinn der figurene gjør mer skade enn tårnene.'), test: (r) => r.won && r.heroDamage > r.towerDamage },
  { id: 'minimalist', icon: 'plot', name: l('Less Is More', 'Mindre er mer'), desc: l('Win on Proper with six towers or fewer standing.', 'Vinn på Ordentlig med seks tårn eller færre.'), test: (r) => r.won && r.difficulty !== 'calm' && r.towers.length <= 6 },
  { id: 'oneofeach', icon: 'toolbox', name: l('Mixed Bag', 'Litt av hvert'), desc: l('Win with eight different kinds of tower standing.', 'Vinn med åtte ulike tårntyper stående.'), test: (r) => r.won && new Set(r.towers.map((t) => t.type)).size >= 8 },
  { id: 'impatient', icon: 'bell', name: l('No Time for Tea', 'Ikke tid til te'), desc: l('Call eight waves early in one run.', 'Kall inn åtte bølger før tida i én runde.'), test: (r) => r.early >= 8 },
  { id: 'hoarder', icon: 'coins', name: l('For a Rainy Day', 'Til en regnværsdag'), desc: l('Win with 500 coins unspent.', 'Vinn med 500 ubrukte mynter.'), test: (r) => r.won && r.goldLeft >= 500 },
  { id: 'sturdy', icon: 'coins', name: l('Safe Hands', 'Trygge hender'), desc: l('Win on Proper without a thief getting away with a coin.', 'Vinn på Ordentlig uten at en tyv slipper unna med én mynt.'), test: (r) => r.won && r.stolen === 0 && r.difficulty !== 'calm' },
  { id: 'toymaker', icon: 'lever', name: l('Read the Manual', 'Leste bruksanvisningen'), desc: l("Use a diorama's mechanism ten times in one run.", 'Bruk mekanismen i et diorama ti ganger i én runde.'), test: (r) => r.mechs >= 10 },
  { id: 'endless20', icon: 'moon', name: l('Insomnia', 'Søvnløs'), desc: l('Reach wave 20 in Endless.', 'Nå bølge 20 i Endeløs.'), test: (r) => r.mode === 'endless' && r.wave >= 20 },
  { id: 'endless35', icon: 'moon', name: l('Night Watchman', 'Nattevakt'), desc: l('Reach wave 35 in Endless.', 'Nå bølge 35 i Endeløs.'), test: (r) => r.mode === 'endless' && r.wave >= 35 },
  { id: 'company', icon: 'friends', name: l('Good Company', 'Godt selskap'), desc: l('Win with friends.', 'Vinn sammen med venner.'), test: (r) => r.won && r.players > 1 },
  { id: 'firstaid', icon: 'glue', name: l('Wood Glue', 'Trelim'), desc: l('Shake thirty jammed towers free.', 'Løsne tretti tårn som har satt seg fast.'), test: (_, p) => p.freed >= 30, progress: (p) => frac(p.freed, 30) },
  { id: 'greatlens', icon: 'greatlens', name: l('Lighthouse Keeper', 'Fyrvokter'), desc: l('Win with all three improvements on the Lamp.', 'Vinn med alle tre forbedringene på Lampen.'), test: (r) => r.won && r.lampLevel >= 3 },
  { id: 'evolved', icon: 'figures', name: l('Old Dog, New Tricks', 'Gammel hund, nye triks'), desc: l('Win holding a new form of both abilities.', 'Vinn med en ny form av begge evnene.'), test: (r) => r.won && r.charms.some((c) => CHARMS[c]?.evo === 'q') && r.charms.some((c) => CHARMS[c]?.evo === 'r') },
  { id: 'partners', icon: 'baton', name: l('House Band', 'Husorkester'), desc: l('Win with two partnerships between towers.', 'Vinn med to samarbeid mellom tårn.'), test: (r) => r.won && r.charms.filter((c) => CHARMS[c]?.kind === 'partner').length >= 2 },
  { id: 'oil100', icon: 'oil', name: l('Every Drop', 'Hver dråpe'), desc: l('Mend the Lamp by a hundred with oil you fetched.', 'Lapp Lampen med hundre i alt, med olje du har hentet.'), test: (_, p) => p.oil >= 100, progress: (p) => frac(p.oil, 100) },
  { id: 'secondwind', icon: 'candle', name: l('Not Today', 'Ikke i dag'), desc: l('Win after the Great Lens has blazed up.', 'Vinn etter at Den store linsen har blusset opp.'), secret: true, test: (r) => r.won && r.lampLevel >= 3 && r.flared },
  { id: 'daily7', icon: 'calendar', name: l('Regular Visitor', 'Fast gjest'), desc: l('Play seven Daily Specimens.', 'Spill Dagens eksemplar på sju ulike dager.'), test: (_, p) => Object.keys(p.daily).length >= 7, progress: (p) => frac(Object.keys(p.daily).length, 7) },
];
