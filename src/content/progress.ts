/** Pure progression logic: what a finished run gives you. Storage is the UI's business. */
import type { L } from '@/core/i18n';
import type { Difficulty, EnemyId, GameMode, GameState, HeroId, LevelId, TowerId } from '@/sim/types';
import { ENEMIES } from './enemies';
import { HEROES } from './heroes';
import { towersAfter } from './towers';
import { DIFFICULTIES } from './difficulty';
import { ACHIEVEMENTS } from './achievements';
import { l } from './text';
import { mendPerks, perksCost } from './workbench';

export const CABINET: LevelId[] = ['cove', 'mill', 'stave', 'aurora', 'garden', 'temple', 'oasis', 'raincity', 'forge', 'aquarium', 'clouds', 'workshop'];
export interface LevelRecord { stars: Partial<Record<Difficulty, number>>; endlessWave: number; endlessScore: number; best: number; /** best run that was lost: share of the waves that were cleared, see FAR */ far?: number }
export interface Profile {
  levels: Partial<Record<LevelId, LevelRecord>>;
  kills: Partial<Record<EnemyId, number>>;
  perks: string[]; achievements: string[];
  runs: number; wins: number; time: number; coins: number; built: number; wavesCleared: number; earlyCalls: number; /** towers shaken free */ freed: number; /** Lamp health mended with oil */ oil: number;
  heroWins: Partial<Record<HeroId, number>>;
  daily: Record<string, number>;       // date → best score
}
export const emptyProfile = (): Profile => ({ levels: {}, kills: {}, perks: [], achievements: [], runs: 0, wins: 0, time: 0, coins: 0, built: 0, wavesCleared: 0, earlyCalls: 0, freed: 0, oil: 0, heroWins: {}, daily: {} });

/** One player's view of a finished run. Build it with `summarise` on phase victory/defeat (or when leaving an endless run). */
export interface RunSummary {
  levelId: LevelId; mode: GameMode; difficulty: Difficulty; won: boolean; stars: number; score: number; wave: number; /** how many there are in all */ waves?: number; time: number;
  hero: HeroId; charms: string[]; players: number; level: number; freed: number; oil: number; stolen: number; lampLevel: number; /** the spare flame was needed */ flared: boolean; kills: number; heroDamage: number; towerDamage: number;
  byType: Partial<Record<EnemyId, number>>; perfect: number; lampDmg: number; lampHp: number; bosses: number; elites: number; early: number; mechs: number; built: number; sold: number;
  coins: number; goldLeft: number; towers: { type: TowerId; level: number; branch: string }[]; mutators: string[]; date?: string;
}
export function summarise(s: GameState, slot = 0, date?: string): RunSummary {
  const h = s.heroes[slot] ?? s.heroes[0]; const won = s.phase === 'victory';
  return {
    levelId: s.levelId, mode: s.mode, difficulty: s.difficulty, won, stars: won && s.mode === 'campaign' ? s.stars : 0, score: s.score, wave: s.wave, waves: s.waves, time: s.stats.time,
    hero: h.hero, charms: [...h.charms], players: s.heroes.filter((q) => q.state !== 'gone').length, level: CABINET.indexOf(s.levelId) + 1, freed: h.freed, oil: h.oil, stolen: s.stats.stolen, lampLevel: s.lamp.level, flared: s.lamp.level >= 3 && !s.lamp.spare, kills: s.stats.kills,
    heroDamage: s.heroes.reduce((a, q) => a + q.damage, 0), towerDamage: s.towers.reduce((a, t) => a + t.damage, 0),
    byType: { ...s.stats.byType }, perfect: s.stats.perfect, lampDmg: s.stats.lampDmg, lampHp: s.lampHp, bosses: s.stats.bosses, elites: s.stats.elites, early: s.stats.early, mechs: s.stats.mechs, built: s.stats.built, sold: s.stats.sold,
    coins: s.goldEarned, goldLeft: s.gold, towers: s.towers.map((t) => ({ type: t.type, level: t.level, branch: t.branch })), mutators: [...s.mutators], date,
  };
}
const rec = (p: Profile, id: LevelId): LevelRecord => p.levels[id] ?? { stars: {}, endlessWave: 0, endlessScore: 0, best: 0 };
export interface RunGains { newStars: number; achievements: string[]; heroes: HeroId[]; towers: TowerId[]; pinned: EnemyId[]; levels: LevelId[]; endless: boolean; record: boolean; /** a star on account for the workbench, because the run got far (FAR_NOTE says so) */ lent: number }
/** Returns the new profile and what to celebrate. Does not mutate. */
export function applyRun(p: Profile, r: RunSummary): { profile: Profile; gains: RunGains } {
  const q: Profile = structuredClone(p); const L = { ...rec(p, r.levelId), stars: { ...rec(p, r.levelId).stars } }; const before = totalStars(p); let record = false;
  q.runs++; q.time += r.time; q.coins += r.coins; q.built += r.built; q.earlyCalls += r.early; q.freed += r.freed; q.oil += r.oil; q.wavesCleared += Math.max(0, r.wave - (r.won ? 0 : 1));
  if (r.won) { q.wins++; q.heroWins[r.hero] = (q.heroWins[r.hero] ?? 0) + 1; }
  for (const k in r.byType) { const e = k as EnemyId; q.kills[e] = (q.kills[e] ?? 0) + (r.byType[e] ?? 0); }
  if (r.mode === 'campaign' && !r.won && r.waves) L.far = Math.max(L.far ?? 0, Math.min(1, (r.wave - 1) / r.waves));
  if (r.mode === 'campaign') { if (r.stars > (L.stars[r.difficulty] ?? 0)) L.stars[r.difficulty] = r.stars; if (r.score > L.best) { record = L.best > 0; L.best = r.score; } }
  if (r.mode === 'endless') { if (r.wave > L.endlessWave) { record = true; L.endlessWave = r.wave; } L.endlessScore = Math.max(L.endlessScore, r.score); }
  if (r.mode === 'daily' && r.date) { if (r.score > (q.daily[r.date] ?? 0)) { record = true; q.daily[r.date] = r.score; } }
  q.levels[r.levelId] = L;
  const fresh = ACHIEVEMENTS.filter((a) => !q.achievements.includes(a.id) && a.test(r, q)).map((a) => a.id); q.achievements.push(...fresh);
  const hb = unlockedHeroes(p), tb = unlockedTowers(p), lb = unlockedLevels(p);
  return { profile: q, gains: { newStars: totalStars(q) - before, achievements: fresh, heroes: unlockedHeroes(q).filter((h) => !hb.includes(h)), towers: unlockedTowers(q).filter((t) => !tb.includes(t)), levels: unlockedLevels(q).filter((l) => !lb.includes(l)),
    pinned: (Object.keys(ENEMIES) as EnemyId[]).filter((e) => isPinned(q, e) && !isPinned(p, e)), endless: endlessUnlocked(q, r.levelId) && !endlessUnlocked(p, r.levelId), record, lent: almost(q, r.levelId) && !almost(p, r.levelId) ? 1 : 0 } };
}
export const levelStars = (p: Profile, id: LevelId, d?: Difficulty): number => { const s = p.levels[id]?.stars ?? {}; return d ? s[d] ?? 0 : (s.calm ?? 0) + (s.proper ?? 0) + (s.infestation ?? 0); };
/** Up to 9 per diorama, 108 in all. */
export const totalStars = (p: Profile): number => CABINET.reduce((n, id) => n + levelStars(p, id), 0);
export const isCleared = (p: Profile, id: LevelId): boolean => levelStars(p, id) > 0;
export const clearedCount = (p: Profile): number => CABINET.filter((id) => isCleared(p, id)).length;
/** A lost run that cleared this share of the waves was not for nothing: the next tower comes out of the drawer already, and the workbench gives a star on account. Both are made good the day the diorama is won. */
export const FAR = 0.6;
export const FAR_NOTE: L = l('You got far. The workbench gives you a star on account.', 'Du kom langt. Arbeidsbenken gir deg en stjerne på forskudd.');
export const almost = (p: Profile, id: LevelId): boolean => !isCleared(p, id) && (p.levels[id]?.far ?? 0) >= FAR;
export const unlockedTowers = (p: Profile): TowerId[] => towersAfter(clearedCount(p) + (CABINET.some((id) => almost(p, id)) ? 1 : 0));
/** What the workbench counts with: stars won, and stars on account. */
export const benchStars = (p: Profile): number => totalStars(p) + CABINET.filter((id) => almost(p, id)).length;
export const unlockedHeroes = (p: Profile): HeroId[] => { const s = totalStars(p); return (Object.keys(HEROES) as HeroId[]).filter((h) => HEROES[h].stars <= s); };
/** The next diorama is lit when the one before is cleared; one may be skipped (two locked ones are never in a row reachable). */
export const unlockedLevels = (p: Profile): LevelId[] => { const n = clearedCount(p); return CABINET.filter((id, i) => i === 0 || isCleared(p, id) || i <= n + (n >= 2 ? 1 : 0)); };
export const difficultyUnlocked = (p: Profile, id: LevelId, d: Difficulty): boolean => DIFFICULTIES[d].needs === 0 || levelStars(p, id, 'proper') >= DIFFICULTIES[d].needs;
export const endlessUnlocked = (p: Profile, id: LevelId): boolean => isCleared(p, id);
export const isPinned = (p: Profile, e: EnemyId): boolean => (p.kills[e] ?? 0) >= ENEMIES[e].pinAt;
/** Stars earned minus stars on the bench. */
export const starsLeft = (p: Profile): number => benchStars(p) - perksCost(p.perks);
/** A profile from any earlier version of the rules, made whole: counters that did not exist start at 0, ids that no longer exist are dropped (a dropped perk gives its stars back by itself: `perksCost` only counts what is owned),
 *  and a bench that no longer adds up is taken apart from the newest purchase back. `refunded` is what the player got back, for one friendly sentence. */
export function migrateProfile(x: Partial<Profile> & Record<string, unknown>): { profile: Profile; refunded: string[] } {
  const p = { ...emptyProfile() } as Profile & Record<string, unknown>; for (const k of Object.keys(p)) if (x[k] !== undefined && x[k] !== null && typeof x[k] === typeof p[k]) p[k] = structuredClone(x[k]);
  const had = Array.isArray(p.perks) ? p.perks.filter((q): q is string => typeof q === 'string') : []; const known = new Set(ACHIEVEMENTS.map((a) => a.id)); p.achievements = (Array.isArray(p.achievements) ? p.achievements : []).filter((a) => known.has(a)); p.perks = mendPerks(had, benchStars(p)); return { profile: p, refunded: had.filter((q) => !p.perks.includes(q)) };
}
