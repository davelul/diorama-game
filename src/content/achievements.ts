/** Feats: forty-seven things worth a word, and some stardust, once each (docs/round4/growth.md 11). Whoever has one keeps it, also when it has become harder since. */
import type { L } from '@/core/i18n';
import { ENEMY_IDS, HERO_IDS, TOWER_IDS } from '@/sim/types';
import { isWeek, masteryLevel } from './dust';
import { ENEMIES } from './enemies';
import type { LevelRecord, Profile, RunSummary } from './progress';
import { l } from './text';
import { TOWERS } from './towers';
import { PERKS } from './workbench';

export interface AchievementDef { id: string; name: L; desc: L; icon: string; /** stardust, the day it is earned */ dust: number; /** hidden until earned */ secret?: boolean; test(r: RunSummary, p: Profile): boolean; /** 0..1 for a progress bar, if it makes sense */ progress?(p: Profile): number }
type Count = (p: Profile) => number;
const islands = (p: Profile): LevelRecord[] => Object.values(p.levels).filter((v) => !!v), sum = (m: object): number => (Object.values(m) as number[]).reduce((a, b) => a + (b || 0), 0);
const stars: Count = (p) => islands(p).reduce((n, v) => n + sum(v.stars), 0);
const saved: Count = (p) => islands(p).filter((v) => sum(v.stars) > 0).length;
const pages: Count = (p) => ENEMY_IDS.filter((e) => (p.kills[e] ?? 0) >= ENEMIES[e].pinAt).length;
const flyers: Count = (p) => ENEMY_IDS.reduce((n, e) => n + (ENEMIES[e].alt > 0 ? p.kills[e] ?? 0 : 0), 0);
const best: Count = (p) => Math.max(1, ...HERO_IDS.map((h) => masteryLevel(p.heroXp[h] ?? 0)));
const steps: Count = (p) => Math.max(0, ...TOWER_IDS.map((t) => p.mastery[t] ?? 0));
const days: Count = (p) => Object.keys(p.daily).filter((d) => !isWeek(d)).length;
const winners: Count = (p) => HERO_IDS.filter((h) => (p.heroWins[h] ?? 0) > 0).length;
/** the four from the start are not in `learned`, and count all the same */
const known: Count = (p) => TOWER_IDS.filter((t) => !TOWERS[t].tier || p.learned.includes(t)).length;
/** it lies in the profile: reached when `n` is, and the bar says how far it is */
const at = (count: Count, n: number): Pick<AchievementDef, 'test' | 'progress'> => ({ test: (_, p) => count(p) >= n, progress: (p) => Math.min(1, count(p) / n) });
/** it happens in a run that is won */
const win = (test: (r: RunSummary, p: Profile) => boolean = () => true): Pick<AchievementDef, 'test'> => ({ test: (r, p) => r.won && test(r, p) });
const F = (id: string, icon: string, dust: number, name: L, desc: L, how: Pick<AchievementDef, 'test' | 'progress'>, secret?: true): AchievementDef => ({ id, icon, dust, name, desc, ...how, ...(secret ? { secret } : {}) });

export const ACHIEVEMENTS: AchievementDef[] = [
  F('firstlight', 'lamp', 30, l('Still Burning', 'Den brenner ennå'), l('Save your first island.', 'Redd den første øya.'), win()),
  F('untouched', 'glass', 40, l('Not a Scratch', 'Ikke en ripe'), l('Win with the Hearth untouched on Proper.', 'Vinn med urørt Stjerneild på Ordentlig.'), win((r) => r.stars === 3 && r.difficulty !== 'calm')),
  F('closecall', 'candle', 30, l('Down to the Embers', 'Nede i glørne'), l('Win with 5 health or less left in the Hearth.', 'Vinn med 5 eller mindre igjen av helsa til Stjerneilden.'), win((r) => r.lampHp <= 5), true),
  F('shelf1', 'shelf', 30, l('Four Lights', 'Fire lys'), l('Save four islands.', 'Redd fire øyer.'), at(saved, 4)),
  F('shelf2', 'shelf', 50, l('Eight Lights', 'Åtte lys'), l('Save eight islands.', 'Redd åtte øyer.'), at(saved, 8)),
  F('shelf3', 'cabinet', 100, l('The Whole Sky', 'Hele himmelen'), l('Save all twelve islands.', 'Redd alle tolv øyene.'), at(saved, 12)),
  F('exterminator', 'broom', 50, l('They Brought Friends', 'De tok med venner'), l('Win on Full Invasion.', 'Vinn på Full invasjon.'), win((r) => r.difficulty === 'infestation')),
  F('stars50', 'star', 50, l('Stargazer', 'Stjernekikker'), l('Collect 50 stars.', 'Samle 50 stjerner.'), at(stars, 50)),
  F('stars108', 'star', 100, l('Every Last One', 'Hver eneste en'), l('Collect all 108 stars.', 'Samle alle de 108 stjernene.'), at(stars, 108)),
  F('fourfigures', 'figures', 80, l('Ten Wardens', 'Ti voktere'), l('Win with each of the ten Wardens.', 'Vinn med hver av de ti vokterne.'), at(winners, HERO_IDS.length)),
  F('pin5', 'pin', 30, l('The First Pages', 'De første sidene'), l('Write five monsters into the bestiary.', 'Skriv inn fem monstre i monsterboka.'), at(pages, 5)),
  F('pinall', 'book', 100, l('The Whole Book', 'Hele boka'), l('Write every monster into the bestiary.', 'Skriv inn alle monstrene i monsterboka.'), at(pages, ENEMY_IDS.length)),
  F('kills5000', 'dustpan', 50, l('Quiet Down There', 'Stille der nede'), l('Fell 5000 monsters.', 'Fell 5000 monstre.'), at((p) => sum(p.kills), 5000)),
  F('nobow', 'tower', 40, l('Let Them Work', 'La dem jobbe'), l('Win with the towers doing nine tenths of the damage.', 'Vinn der tårnene gjør ni tideler av skaden.'), win((r) => r.towerDamage > 9 * r.heroDamage)),
  F('bowonly', 'bow', 40, l('Hands On', 'Egen innsats'), l('Win with the Wardens doing more damage than the towers.', 'Vinn der vokterne gjør mer skade enn tårnene.'), win((r) => r.heroDamage > r.towerDamage)),
  F('minimalist', 'plot', 40, l('Less Is More', 'Mindre er mer'), l('Win on Proper with six towers or fewer standing.', 'Vinn på Ordentlig med seks tårn eller færre stående.'), win((r) => r.difficulty !== 'calm' && r.towers.length <= 6)),
  F('oneofeach', 'hand', 30, l('The Whole Hand', 'Hele hånda'), l('Win with eight different kinds of tower standing.', 'Vinn med åtte ulike tårntyper stående.'), win((r) => new Set(r.towers.map((t) => t.type)).size >= 8)),
  F('impatient', 'bell', 30, l('Come On Then', 'Kom igjen, da'), l('Call eight waves early in one run.', 'Kall inn åtte bølger før tida i samme runde.'), { test: (r) => r.early >= 8 }),
  F('hoarder', 'coins', 30, l('Dragon at Heart', 'Drage innerst inne'), l('Win with 500 coins unspent.', 'Vinn med 500 ubrukte mynter.'), win((r) => r.goldLeft >= 500)),
  F('sturdy', 'coins', 40, l('Safe Hands', 'Trygge hender'), l('Win on Proper without a thief getting away with a single coin.', 'Vinn på Ordentlig uten at en tyv slipper unna med én eneste mynt.'), win((r) => r.stolen === 0 && r.difficulty !== 'calm')),
  F('toymaker', 'lever', 30, l('What Does This Do', 'Hva gjør denne'), l("Use an island's wonder ten times in one run.", 'Bruk underverket på en øy ti ganger i samme runde.'), { test: (r) => r.mechs >= 10 }),
  F('endless20', 'moon', 40, l('Sleepless', 'Søvnløs'), l('Reach wave 20 in Endless.', 'Nå bølge 20 i Endeløs.'), { test: (r) => r.mode === 'endless' && r.wave >= 20 }),
  F('endless35', 'moon', 80, l('The Long Watch', 'Den lange vakta'), l('Reach wave 35 in Endless.', 'Nå bølge 35 i Endeløs.'), { test: (r) => r.mode === 'endless' && r.wave >= 35 }),
  F('company', 'friends', 30, l('Good Company', 'Godt selskap'), l('Win together with friends.', 'Vinn sammen med venner.'), win((r) => r.players > 1)),
  F('firstaid', 'wrench', 30, l('On the Spot', 'På flekken'), l('Free thirty jammed towers.', 'Løsne tretti tårn som har satt seg fast.'), at((p) => p.freed, 30)),
  F('greatlens', 'sun', 40, l('Lighthouse', 'Fyrtårn'), l('Win with all three steps on the Hearth.', 'Vinn med alle tre trinnene på Stjerneilden.'), win((r) => r.lampLevel >= 3)),
  F('evolved', 'figures', 50, l('New Tricks', 'Nye triks'), l('Win with a form chosen for all four abilities.', 'Vinn med en form valgt for alle fire evnene.'), win((r) => r.forms.length === 4 && r.forms.every((f) => f > 0))),
  F('partners', 'mech', 40, l('Well Mixed', 'Godt blandet'), l('Set off 150 reactions in one run.', 'Sett i gang 150 reaksjoner i samme runde.'), { test: (r) => r.reactions >= 150 }),
  F('oil100', 'oil', 30, l('Every Drop', 'Hver dråpe'), l('Mend the Hearth by a hundred with drops of light you fetched.', 'Leg Stjerneilden med hundre i alt, med lysdråper du har hentet.'), at((p) => p.oil, 100)),
  F('secondwind', 'flame', 40, l('Not Today', 'Ikke i dag'), l('Win after the Hearth has blazed up again.', 'Vinn etter at Stjerneilden har blusset opp igjen.'), win((r) => r.lampLevel >= 3 && r.flared), true),
  F('daily7', 'calendar', 40, l('A Regular', 'Stamgjest'), l('Play the Island of the day on seven different days.', 'Spill Dagens øy på sju ulike dager.'), at(days, 7)),
  F('awake', 'up', 30, l('Good Morning', 'God morgen'), l('Awaken a tower.', 'Vekk et tårn.'), { test: (r) => r.woken.length > 0 }),
  F('awake10', 'sun', 80, l('Everybody Up', 'Alle mann opp'), l('Awaken ten different kinds of tower.', 'Vekk ti ulike tårntyper.'), at((p) => p.woken.length, 10)),
  F('sixways', 'infinity', 40, l('All Six', 'Alle seks'), l('Set off all six reactions in one run.', 'Sett i gang alle seks reaksjonene i samme runde.'), { test: (r) => r.reactKinds === 63 }),
  F('grounded', 'feather', 50, l('No Flying Here', 'Flyging forbudt'), l('Fell 500 flying monsters.', 'Fell 500 flygende monstre.'), at(flyers, 500)),
  F('dragondown', 'skull', 50, l('Out of Breath', 'Tom for pust'), l('Beat the Ash Dragon.', 'Slå Askedragen.'), win((r) => (r.byType.dragon ?? 0) > 0)),
  F('tooclose', 'flame', 30, l('Their Own Powder', 'Sitt eget krutt'), l('Fell ten monsters in one run with the kegs of powder goblins.', 'Fell ti monstre i samme runde med kaggene til kruttgoblinene.'), { test: (r) => r.kegs >= 10 }),
  F('hero10', 'person', 40, l('An Old Hand', 'Gammel i gamet'), l('Reach level 10 with a Warden.', 'Nå nivå 10 med en vokter.'), at(best, 10)),
  F('hero20', 'crown', 100, l('Songs Will Be Sung', 'Det skal synges om dette'), l('Reach level 20 with a Warden.', 'Nå nivå 20 med en vokter.'), at(best, 20)),
  F('learn12', 'tower', 40, l('Good With Stone', 'God med stein'), l('Learn twelve towers.', 'Lær deg tolv tårn.'), at((p) => p.learned.length, 12)),
  F('learn24', 'hammer', 100, l('Master Builder', 'Byggmester'), l('Learn all twenty-four towers.', 'Lær deg alle de tjuefire tårnene.'), at(known, TOWER_IDS.length)),
  F('master1', 'trophy', 50, l('A Masterwork', 'Et mesterverk'), l('Take one tower all five steps.', 'Ta ett tårn gjennom alle fem trinnene.'), at(steps, 5)),
  F('figure1', 'star', 40, l('The Last Star in the Figure', 'Siste stjerne i bildet'), l('Light a constellation all the way to its end.', 'Tenn et stjernebilde helt til enden.'), { test: (_, p) => p.perks.some((id) => !!PERKS[id]?.not) }),   // the two ends of a figure, and only they, exclude each other
  F('spotless6', 'glass', 60, l('Spotless', 'Plettfri'), l('Win with the Hearth untouched on six islands on Proper.', 'Vinn med urørt Stjerneild på seks øyer på Ordentlig.'), at((p) => islands(p).filter((v) => v.stars.proper === 3 || v.stars.infestation === 3).length, 6)),
  F('invasion6', 'broom', 80, l('Bad Neighbourhood', 'Dårlig nabolag'), l('Win on six islands on Full Invasion.', 'Vinn på seks øyer på Full invasjon.'), at((p) => islands(p).filter((v) => (v.stars.infestation ?? 0) > 0).length, 6)),
  F('aroundfire', 'people', 40, l('Four Round the Fire', 'Fire rundt ilden'), l('Win as a team of four.', 'Vinn som et lag på fire.'), win((r) => r.players === 4)),
  F('forgot', 'help', 40, l('Forgot Something', 'Glemte noe'), l('Win with your first ability alone, and no points in the others.', 'Vinn med bare den første evnen, uten poeng i de andre.'), win((r) => r.ranks.length === 4 && r.ranks.slice(1).every((n) => n === 0)), true),
];
