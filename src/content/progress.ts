/** Pure progression logic: what a finished run gives you, what you may do with it, and how a save from before round four comes along. Storage is the UI's business, and no page writes a field of the profile itself: everything goes through a function here.
 *  Rules and numbers: docs/round4/growth.md 5, 6, 8 to 10 and 13. */
import type { L } from '@/core/i18n';
import { ENEMY_IDS, HERO_IDS, TOWER_IDS, type Difficulty, type EnemyId, type GameMode, type GameState, type HeroId, type LevelId, type TowerId } from '@/sim/types';
import { ACHIEVEMENTS } from './achievements';
import { DIFFICULTIES } from './difficulty';
import { DUST, firstsOf, isWeek, masteryLevel, payLevels, runPay, runXp, stepPrice, SUGGEST, talentsFor, TIER_AFTER, towerPrice, wavesOf } from './dust';
import { ENEMIES, enemiesBuilt } from './enemies';
import { handSize, suggestHand } from './hand';
import { HEROES, heroesBuilt, TALENTS } from './heroes';
import type { Page } from './opens';
import { l } from './text';
import { TOWERS, towersBuilt } from './towers';
import { canBuyPerk, mendPerks, PERKS, perksCost, returnPerk } from './workbench';

export const CABINET: LevelId[] = ['cove', 'mill', 'stave', 'aurora', 'garden', 'temple', 'oasis', 'raincity', 'forge', 'aquarium', 'clouds', 'workshop'];
export interface LevelRecord { stars: Partial<Record<Difficulty, number>>; endlessWave: number; endlessScore: number; best: number; /** best run that was lost: share of the waves that were cleared, see FAR */ far?: number }
export interface Profile {
  levels: Partial<Record<LevelId, LevelRecord>>;
  kills: Partial<Record<EnemyId, number>>;
  perks: string[]; achievements: string[];
  runs: number; wins: number; time: number; coins: number; built: number; wavesCleared: number; earlyCalls: number; /** towers shaken free */ freed: number; /** Lamp health mended with oil */ oil: number;
  heroWins: Partial<Record<HeroId, number>>;
  daily: Record<string, number>;       // date → best score
  /** 4 = has been through the move to round four. Only migrateProfile writes it */ gen: number;
  /** stardust in the purse, and all there ever was */ dust: number; dustAll: number;
  /** towers, without the four everybody has */ learned: TowerId[];
  /** steps in a tower, 0..5 */ mastery: Partial<Record<TowerId, number>>;
  /** which of its two ways, from step 2 on; missing = the first */ ways: Partial<Record<TowerId, 1 | 2>>;
  /** the free first awakening has been used */ tasted: TowerId[];
  /** Wardens who have been along for their one free run */ borrowed: HeroId[];
  heroXp: Partial<Record<HeroId, number>>; talents: Partial<Record<HeroId, string[]>>; outfit: Partial<Record<HeroId, number>>; /** Wardens paid for with stardust */ bought: HeroId[];
  woken: TowerId[]; felled: Partial<Record<TowerId, number>>;
  /** the hand last used */ hands: TowerId[];
  /** what is being saved for: '', 't:<tower>', 'm:<tower>', 'h:<hero>' */ goal: string;
  /** the forms last taken, in the order of SLOTS: a small mark on the plate */ lastForm: Partial<Record<HeroId, number[]>>;
  /** pages somebody had before the move and keeps, whatever opens.ts asks of others */ kept: Page[];
  /** runs with friends that have paid already and may not be over, the newest last; see PaidRun */ paid: PaidRun[];
}
/** Somebody left a run with friends, or the host did, and it was banked: what of it is at home by now. They may come back to the same seat, or play on with another host, and then only the rest is counted (growth.md 5.4). */
export interface PaidRun {
  /** RunSummary.run */ run: string; /** the seat that was paid: whoever gets another one is paid there from its own first wave on */ hero: HeroId; since: number; dust: number; xp: number;
  won: boolean; /** the best there was before this run */ best: number; waves: number; time: number; coins: number; built: number; early: number; freed: number; oil: number; kills: Partial<Record<EnemyId, number>>; felled: Partial<Record<TowerId, number>>;
}
/** how many of them are remembered */
const PAID = 6;
/** the newest number `gen` can have */
export const LATEST_GEN = 4;
export const emptyProfile = (): Profile => ({ levels: {}, kills: {}, perks: [], achievements: [], runs: 0, wins: 0, time: 0, coins: 0, built: 0, wavesCleared: 0, earlyCalls: 0, freed: 0, oil: 0, heroWins: {}, daily: {},
  gen: 0, dust: 0, dustAll: 0, learned: [], mastery: {}, ways: {}, tasted: [], borrowed: [], heroXp: {}, talents: {}, outfit: {}, bought: [], woken: [], felled: {}, hands: [], goal: '', lastForm: {}, kept: [], paid: [] });

/** One player's view of a finished run. Build it with `summarise` on phase victory/defeat (or when leaving: then it counts as lost, with the waves cleared so far). */
export interface RunSummary {
  levelId: LevelId; mode: GameMode; difficulty: Difficulty; won: boolean; stars: number; score: number; wave: number; /** how many there are in all */ waves?: number; time: number;
  hero: HeroId; charms: string[]; players: number; level: number; freed: number; oil: number; stolen: number; lampLevel: number; /** the spare flame was needed */ flared: boolean; kills: number; heroDamage: number; towerDamage: number;
  byType: Partial<Record<EnemyId, number>>; perfect: number; lampDmg: number; lampHp: number; bosses: number; elites: number; early: number; mechs: number; built: number; sold: number;
  coins: number; goldLeft: number; towers: { type: TowerId; level: number; branch: string }[]; mutators: string[]; date?: string;
  /** kinds of tower this player has awakened */ woken: TowerId[]; reactions: number; /** six bits, RunStats.reactKinds */ reactKinds: number; kegs: number; chests: number;
  /** in the order of SLOTS */ ranks: number[]; forms: number[]; /** waves already cleared when this player came */ since: number;
  /** what this player's own towers have felled */ towersBy: { type: TowerId; kills: number }[];
  /** names a run that one can leave and come back to: with friends. Missing = it ends when it is left */ run?: string;
}
export function summarise(s: GameState, slot = 0, date?: string): RunSummary {
  const h = s.heroes[slot] ?? s.heroes[0]; const won = s.phase === 'victory';
  return {
    levelId: s.levelId, mode: s.mode, difficulty: s.difficulty, won, stars: won && s.mode === 'campaign' ? s.stars : 0, score: s.score, wave: s.wave, waves: s.waves, time: s.stats.time,
    hero: h.hero, charms: [...h.charms], players: s.heroes.filter((q) => q.state !== 'gone').length, level: CABINET.indexOf(s.levelId) + 1, freed: h.freed, oil: h.oil, stolen: s.stats.stolen, lampLevel: s.lamp.level, flared: s.lamp.level >= 3 && !s.lamp.spare, kills: s.stats.kills,
    heroDamage: s.heroes.reduce((a, q) => a + q.damage, 0), towerDamage: s.towers.reduce((a, t) => a + t.damage, 0),
    byType: { ...s.stats.byType }, perfect: s.stats.perfect, lampDmg: s.stats.lampDmg, lampHp: s.lampHp, bosses: s.stats.bosses, elites: s.stats.elites, early: s.stats.early, mechs: s.stats.mechs, built: s.stats.built, sold: s.stats.sold,
    coins: s.goldEarned, goldLeft: s.gold, towers: s.towers.map((t) => ({ type: t.type, level: t.level, branch: t.branch })), mutators: [...s.mutators], date,
    woken: (h.woke ? h.woke.split(',') : []) as TowerId[], reactions: s.stats.reactions, reactKinds: s.stats.reactKinds, kegs: s.stats.kegs, chests: s.stats.chests, ranks: [h.aR, h.bR, h.cR, h.rR], forms: [h.aF, h.bF, h.cF, h.rF], since: h.since, towersBy: s.towers.filter((t) => t.by === h.id).map((t) => ({ type: t.type, kills: t.kills })),
    ...(s.heroes.length > 1 && s.mode !== 'daily' ? { run: `${s.levelId}:${s.seed}` } : {}),
  };
}
/** Does leaving now count as a run? In Endless always, as before; elsewhere once it is decided or a wave has been cleared. */
export const worthBanking = (s: Pick<GameState, 'phase' | 'mode' | 'wave'>): boolean => s.phase === 'victory' || s.phase === 'defeat' || s.wave > (s.mode === 'endless' ? 0 : 1);
/** every key of `b` into `a`, the larger number */
const raise = <K extends string>(a: Partial<Record<K, number>>, b: Partial<Record<K, number>>): void => { for (const k in b) a[k] = Math.max(a[k] ?? 0, b[k] ?? 0); };
const rec = (p: Profile, id: LevelId): LevelRecord => p.levels[id] ?? { stars: {}, endlessWave: 0, endlessScore: 0, best: 0 };
export interface RunGains { newStars: number; achievements: string[]; heroes: HeroId[]; towers: TowerId[]; pinned: EnemyId[]; levels: LevelId[]; endless: boolean; record: boolean; /** a star on account for the workbench, because the run got far (FAR_NOTE says so) */ lent: number;
  /** what the run pays, line by line; id and level where the line needs them */ dust: { kind: DustKind; n: number; id?: string; level?: number }[]; dustSum: number; /** the Warden's own experience */ xp: { hero: HeroId; before: number; after: number }; /** levels reached that offer a talent */ talents: number }
/** `before`, never more than nothing: what of these came home when this player left the run and then came back */
export type DustKind = 'waves' | 'won' | 'stars' | 'chests' | 'diff' | 'before' | 'first' | 'far' | 'daily' | 'pages' | 'feats' | 'warden';
/** What of this run is at home already, and what will be once `r` is. */
function account(p: Profile, r: RunSummary, dust: number, best: number): { was: PaidRun; now: PaidRun; again: boolean } {
  const x = r.run ? p.paid.find((y) => y.run === r.run) : undefined, seat = { hero: r.hero, since: r.since }, was: PaidRun = { run: r.run ?? '', won: false, best, waves: 0, time: 0, coins: 0, built: 0, early: 0, freed: 0, oil: 0, kills: {}, felled: {}, ...x, ...seat, dust: 0, xp: 0 }, now = structuredClone(was);
  if (x && x.hero === r.hero && x.since === r.since) { was.dust = x.dust; was.xp = x.xp; }
  const felled: PaidRun['felled'] = {}; for (const t of r.towersBy) if (t.kills > 0) felled[t.type] = (felled[t.type] ?? 0) + Math.floor(t.kills);
  for (const [k, n] of Object.entries({ dust, xp: runXp(r), waves: Math.max(0, r.wave - (r.won ? 0 : 1)), time: r.time, coins: r.coins, built: r.built, early: r.early, freed: r.freed, oil: r.oil })) { const c = k as 'dust'; now[c] = Math.max(was[c], n); }
  raise(now.kills, r.byType); raise(now.felled, felled); now.won ||= r.won; return { was, now, again: !!x };
}
/** Returns the new profile and what to celebrate. Does not mutate. The only thing that changes a profile after a run. A run that has been banked before (RunSummary.run) only adds what is new since. */
export function applyRun(p: Profile, r: RunSummary): { profile: Profile; gains: RunGains } {
  const q: Profile = structuredClone(p); const L = { ...rec(p, r.levelId), stars: { ...rec(p, r.levelId).stars } }; const before = totalStars(p), cleared = wavesOf(r), week = !!r.date && isWeek(r.date); let record = false;
  const pay = runPay(r), { was, now, again } = account(p, r, pay.run, r.mode === 'endless' ? L.endlessWave : L.best), more = (k: 'time' | 'coins' | 'built' | 'early' | 'freed' | 'oil' | 'waves'): number => now[k] - was[k];
  if (!again) q.runs++; q.time += more('time'); q.coins += more('coins'); q.built += more('built'); q.earlyCalls += more('early'); q.freed += more('freed'); q.oil += more('oil'); q.wavesCleared += more('waves');
  if (r.won && !was.won) { q.wins++; q.heroWins[r.hero] = (q.heroWins[r.hero] ?? 0) + 1; }
  for (const k in r.byType) { const e = k as EnemyId; q.kills[e] = (q.kills[e] ?? 0) + now.kills[e]! - (was.kills[e] ?? 0); }
  if (r.mode === 'campaign' && !r.won && r.waves) L.far = Math.max(L.far ?? 0, Math.min(1, (r.wave - 1) / r.waves));
  if (r.mode === 'campaign') { if (r.stars > (L.stars[r.difficulty] ?? 0)) L.stars[r.difficulty] = r.stars; record = was.best > 0 && r.score > was.best; L.best = Math.max(L.best, r.score); }
  if (r.mode === 'endless') { record = r.wave > was.best; L.endlessWave = Math.max(L.endlessWave, r.wave); L.endlessScore = Math.max(L.endlessScore, r.score); }
  // that something is written under a day or a week also says that its reward is taken: a day once two waves are cleared, a week once it is won
  const first = r.mode === 'daily' && !!r.date && (week ? r.won : cleared >= 2 || r.won) && q.daily[r.date] === undefined;
  if (r.mode === 'daily' && r.date && (first || q.daily[r.date] !== undefined)) { if (!week || r.won) { record = r.score > (q.daily[r.date] ?? 0); q.daily[r.date] = Math.max(q.daily[r.date] ?? 0, r.score); } }   // only what is written down is a record
  q.levels[r.levelId] = L;
  // the Warden, and the towers
  const xp0 = p.heroXp[r.hero] ?? 0, xp1 = Math.min(MOST, xp0 + now.xp - was.xp); if (xp1 > 0) q.heroXp[r.hero] = xp1;
  const woken = among(r.woken, TOWER_IDS); q.woken = [...new Set([...q.woken, ...woken])];
  if (r.mode !== 'daily' || week) for (const t of woken) if (knowsTower(p, t) && stepsIn(p, t) < 1 && !q.tasted.includes(t)) q.tasted.push(t);   // on the day's island everybody may, and nobody has used anything up
  for (const k in now.felled) { const t = k as TowerId, n = now.felled[t]! - (was.felled[t] ?? 0); if (n > 0) q.felled[t] = Math.min(MOST, (q.felled[t] ?? 0) + n); }
  if (r.run) q.paid = [...q.paid.filter((x) => x.run !== r.run), now].slice(-PAID);
  if (r.forms.some((f) => f > 0)) { const was = q.lastForm[r.hero] ?? [0, 0, 0, 0]; q.lastForm[r.hero] = was.map((f, i) => r.forms[i] || f); }
  const fresh = ACHIEVEMENTS.filter((a) => !q.achievements.includes(a.id) && a.test(r, q)); q.achievements.push(...fresh.map((a) => a.id));
  // what it pays: the run, and below it what comes once
  const pinned = enemiesBuilt().filter((e) => isPinned(q, e) && !isPinned(p, e)), lent = almost(q, r.levelId) && !almost(p, r.levelId), dust: RunGains['dust'] = [];
  const line = (kind: DustKind, n: number, more: { id?: string; level?: number } = {}): void => { if (n) dust.push({ kind, n, ...more }); };
  for (const k of ['waves', 'won', 'stars', 'chests', 'diff'] as const) line(k, pay[k]); line('before', -Math.min(was.dust, pay.run));
  line('first', firstsOf(L.stars) - firstsOf(p.levels[r.levelId]?.stars), { id: r.levelId }); if (lent) line('far', DUST.far, { id: r.levelId }); if (first) line('daily', week ? DUST.weekly : DUST.daily, { id: r.date });
  for (const e of pinned) line('pages', DUST.page, { id: e }); for (const a of fresh) line('feats', a.dust, { id: a.id }); for (const level of payLevels(xp0, xp1)) line('warden', DUST.level, { id: r.hero, level });
  const dustSum = dust.reduce((n, d) => n + d.n, 0); q.dust += dustSum; q.dustAll += dustSum;
  const hb = unlockedHeroes(p), lb = unlockedLevels(p);
  return { profile: q, gains: { newStars: totalStars(q) - before, achievements: fresh.map((a) => a.id), heroes: unlockedHeroes(q).filter((h) => !hb.includes(h)), towers: [], levels: unlockedLevels(q).filter((l) => !lb.includes(l)),
    pinned, endless: endlessUnlocked(q, r.levelId) && !endlessUnlocked(p, r.levelId), record, lent: lent ? 1 : 0, dust, dustSum, xp: { hero: r.hero, before: xp0, after: xp1 }, talents: talentsFor(masteryLevel(xp1)) - talentsFor(masteryLevel(xp0)) } };
}
export const levelStars = (p: Profile, id: LevelId, d?: Difficulty): number => { const s = p.levels[id]?.stars ?? {}; return d ? s[d] ?? 0 : (s.calm ?? 0) + (s.proper ?? 0) + (s.infestation ?? 0); };
/** Up to 9 per diorama, 108 in all. */
export const totalStars = (p: Profile): number => CABINET.reduce((n, id) => n + levelStars(p, id), 0);
export const isCleared = (p: Profile, id: LevelId): boolean => levelStars(p, id) > 0;
export const clearedCount = (p: Profile): number => CABINET.filter((id) => isCleared(p, id)).length;
/** A lost run that cleared this share of the waves was not for nothing: the next shelf of the Armoury opens already, and the Constellations get a star on account. Both are made good the day the island is saved. */
export const FAR = 0.6;
export const FAR_NOTE: L = l('You got far. There is a star on account for you in the Constellations.', 'Du kom langt. Du får en stjerne på forskudd i Stjernebildene.');
export const almost = (p: Profile, id: LevelId): boolean => !isCleared(p, id) && (p.levels[id]?.far ?? 0) >= FAR;
/** What the Constellations count with: stars won, and stars on account. */
export const benchStars = (p: Profile): number => totalStars(p) + CABINET.filter((id) => almost(p, id)).length;
/** The next diorama is lit when the one before is cleared; one may be skipped (two locked ones are never in a row reachable). */
export const unlockedLevels = (p: Profile): LevelId[] => { const n = clearedCount(p); return CABINET.filter((id, i) => i === 0 || isCleared(p, id) || i <= n + (n >= 2 ? 1 : 0)); };
export const difficultyUnlocked = (p: Profile, id: LevelId, d: Difficulty): boolean => DIFFICULTIES[d].needs === 0 || levelStars(p, id, 'proper') >= DIFFICULTIES[d].needs;
export const endlessUnlocked = (p: Profile, id: LevelId): boolean => isCleared(p, id);
export const isPinned = (p: Profile, e: EnemyId): boolean => (p.kills[e] ?? 0) >= ENEMIES[e].pinAt;
/** Stars earned minus stars that are lit. */
export const starsLeft = (p: Profile): number => benchStars(p) - perksCost(p.perks);

// ---------- towers: what is known, what may be learned, what is taken along ----------
/** The four everybody has. They are not in `learned`. */
export const STARTERS: readonly TowerId[] = ['watch', 'thimble', 'pins', 'globe'];
/** The shelves of the Armoury from the cheapest to the dearest; on one shelf first what helps a beginner most. */
const SHELVES: readonly TowerId[] = ['falcon', 'brazier', 'toybox', 'lavender', 'moneybox', 'wind', 'runes', 'lens', 'pylon', 'leyden', 'musicbox', 'moonwell', 'mortar', 'roost', 'pixie', 'titan', 'souls', 'orrery', 'portal', 'hex'];
export const knowsTower = (p: Profile, t: TowerId): boolean => STARTERS.includes(t) || p.learned.includes(t);
/** Everything this player can build: the four, and then in the order they were learned. */
export const unlockedTowers = (p: Profile): TowerId[] => { const built = towersBuilt(); return [...STARTERS, ...p.learned].filter((t) => built.includes(t)); };
/** Islands the Armoury counts with: saved, and one more when there is one on account. */
export const savedFor = (p: Profile): number => clearedCount(p) + (CABINET.some((id) => almost(p, id)) ? 1 : 0);
/** Is its shelf open? */
export const towerOpen = (p: Profile, t: TowerId): boolean => savedFor(p) >= TIER_AFTER[TOWERS[t].tier];
/** Steps taken in a tower, 0..5. The Ballista has its first from the start. */
export const stepsIn = (p: Profile, t: TowerId): number => Math.max(t === 'watch' ? 1 : 0, p.mastery[t] ?? 0);
export const handMax = (p: Profile): number => handSize(p.perks);
/** What goes along into the next run: everything while there is room for it, otherwise what was last chosen, and only if nothing was ever chosen a suggestion. */
export function handNow(p: Profile): TowerId[] {
  const all = unlockedTowers(p), most = handMax(p), own = p.hands.filter((t) => all.includes(t)); if (all.length <= most) return [...own, ...all.filter((t) => !own.includes(t))];
  return own.length ? own.slice(0, most) : suggestHand(all, null, [], [], most);
}
/** Learned and never used: what the suggestion likes to slip in, the newest first. */
export const untried = (p: Profile): TowerId[] => unlockedTowers(p).filter((t) => !p.felled[t] && !STARTERS.includes(t)).reverse();

const change = (p: Profile, f: (q: Profile) => void): Profile => { const q = structuredClone(p); f(q); if (q.goal && !goalStands(q, q.goal)) q.goal = ''; return q; };
/** Learn a tower. It goes straight into the hand if there is room. */
export function buyTower(p: Profile, t: TowerId): Profile | null {
  const cost = towerPrice(t); if (!towersBuilt().includes(t) || knowsTower(p, t) || !towerOpen(p, t) || p.dust < cost) return null;
  const hand = handNow(p); return change(p, (q) => { q.dust -= cost; q.learned.push(t); q.hands = hand.length < handMax(p) ? [...hand, t] : hand; });
}
/** The next step in a tower that is learned. */
export function buyStep(p: Profile, t: TowerId): Profile | null { const n = stepsIn(p, t) + 1, cost = stepPrice(t, n); return n > 5 || !unlockedTowers(p).includes(t) || p.dust < cost ? null : change(p, (q) => { q.dust -= cost; q.mastery[t] = n; }); }
/** Steps 2 to 4 have one of two ways, free to change; at 5 there is nothing left to choose. */
export const setWay = (p: Profile, t: TowerId, way: 1 | 2): Profile | null => (stepsIn(p, t) < 2 || stepsIn(p, t) > 4 || (way !== 1 && way !== 2) ? null : change(p, (q) => { q.ways[t] = way; }));
/** The hand that is remembered, in the order of the ring. */
export function setHand(p: Profile, hand: readonly TowerId[]): Profile | null { const all = unlockedTowers(p), h = [...new Set(hand)]; return !h.length || h.length !== hand.length || h.length > handMax(p) || h.some((t) => !all.includes(t)) ? null : change(p, (q) => { q.hands = h; }); }

/** What is being saved for: a tower not learned yet, a step not taken yet, a Warden who has a price. */
const goalStands = (p: Profile, g: string): boolean => { const id = g.slice(2), t = id as TowerId, h = id as HeroId; return g.startsWith('t:') ? towersBuilt().includes(t) && !knowsTower(p, t) : g.startsWith('m:') ? unlockedTowers(p).includes(t) && stepsIn(p, t) < 5 : g.startsWith('h:') ? heroesBuilt().includes(h) && HEROES[h].unlock.kind === 'dust' && !heroOpen(p, h) : false; };
/** '' takes the pin out again. */
export const setGoal = (p: Profile, goal: string): Profile | null => (goal && !goalStands(p, goal) ? null : change(p, (q) => { q.goal = goal; }));
/** What the result page shows with a bar: the one that is pinned, otherwise the cheapest tower on an open shelf. '' when there is nothing left. */
export function goalOf(p: Profile): string { if (p.goal && goalStands(p, p.goal)) return p.goal; const built = towersBuilt(), t = SHELVES.find((x) => built.includes(x) && !knowsTower(p, x) && towerOpen(p, x)); return t ? `t:${t}` : ''; }
export function goalPrice(p: Profile, goal: string): number { const id = goal.slice(2), u = HEROES[id as HeroId]?.unlock; return goal.startsWith('t:') ? towerPrice(id as TowerId) : goal.startsWith('m:') ? stepPrice(id as TowerId, stepsIn(p, id as TowerId) + 1) : u?.kind === 'dust' ? u.n : 0; }

// ---------- Wardens ----------
/** What flies and has been felled, old and new. */
export const flyersFelled = (p: Profile): number => ENEMY_IDS.reduce((n, e) => n + (ENEMIES[e].alt > 0 ? p.kills[e] ?? 0 : 0), 0);
/** Islands won on Proper or harder without a scratch on the Hearth. */
export const unhurtCount = (p: Profile): number => CABINET.filter((id) => levelStars(p, id, 'proper') === 3 || levelStars(p, id, 'infestation') === 3).length;
/** Derived from the profile, never stored, except who was paid for and who came over with an old save: those are in `bought`. */
export function heroOpen(p: Profile, id: HeroId): boolean {
  const u = HEROES[id].unlock; if (HEROES[id].soon) return false; if (p.bought.includes(id)) return true;
  switch (u.kind) { case 'start': return true; case 'stars': return totalStars(p) >= u.n; case 'flyers': return flyersFelled(p) >= u.n; case 'unhurt': return unhurtCount(p) >= u.n && totalStars(p) >= u.stars; default: return false; }
}
export const unlockedHeroes = (p: Profile): HeroId[] => heroesBuilt().filter((h) => heroOpen(p, h));
export function buyHero(p: Profile, id: HeroId): Profile | null { const u = HEROES[id]?.unlock; return !u || u.kind !== 'dust' || HEROES[id].soon || heroOpen(p, id) || p.dust < u.n ? null : change(p, (q) => { q.dust -= u.n; q.bought.push(id); }); }
/** A Warden who is still closed comes along once, to an island that has a star already. To be called in the moment the run starts. */
export const borrowHero = (p: Profile, id: HeroId, level?: LevelId): Profile | null => (!heroesBuilt().includes(id) || heroOpen(p, id) || p.borrowed.includes(id) || !(level ? isCleared(p, level) : clearedCount(p) > 0) ? null : change(p, (q) => { q.borrowed.push(id); }));
/** One talent for each level that offers them; free to change. */
export function setTalent(p: Profile, hero: HeroId, id: string): Profile | null {
  const T = Object.hasOwn(TALENTS, id) ? TALENTS[id] : undefined; if (!T || (T.hero && T.hero !== hero) || T.level > masteryLevel(p.heroXp[hero] ?? 0)) return null;
  return change(p, (q) => { q.talents[hero] = [...(q.talents[hero] ?? []).filter((x) => TALENTS[x]?.level !== T.level), id].sort((a, b) => TALENTS[a].level - TALENTS[b].level); });
}
/** From which level an outfit may be worn. */
export const OUTFIT_AT = [1, 6, 14] as const;
export const setOutfit = (p: Profile, hero: HeroId, n: number): Profile | null => (!(n in OUTFIT_AT) || masteryLevel(p.heroXp[hero] ?? 0) < OUTFIT_AT[n as 0 | 1 | 2] ? null : change(p, (q) => { q.outfit[hero] = n; }));

// ---------- the Constellations ----------
/** Light a star. Of the two ends of a figure the other goes out, and its stars are back in the purse. */
export function lightStar(p: Profile, id: string): Profile | null { const not = PERKS[id]?.not, rest = not && p.perks.includes(not) ? returnPerk(not, p.perks) : p.perks; return canBuyPerk(id, rest, benchStars(p)) ? change(p, (q) => { q.perks = [...rest, id]; }) : null; }
/** Put one out, and whatever hung on it. Its stars come back in full. */
export const putOut = (p: Profile, id: string): Profile | null => (p.perks.includes(id) ? change(p, (q) => { q.perks = returnPerk(id, p.perks); }) : null);
export const putAllOut = (p: Profile): Profile | null => (p.perks.length ? change(p, (q) => { q.perks = []; }) : null);
/** The button Suggest: on from what is lit, in a good order, as far as the stars reach. What the player has chosen otherwise stays. */
export function lightSuggested(p: Profile): Profile | null {
  const out = [...p.perks], most = benchStars(p); for (const id of SUGGEST) { const d = PERKS[id]; if (!d || out.includes(id) || (d.not && out.includes(d.not))) continue; if (perksCost(out) + d.cost > most) break; if (canBuyPerk(id, out, most)) out.push(id); }
  return out.length > p.perks.length ? change(p, (q) => { q.perks = out; }) : null;
}

// ---------- old rules that are still asked for by others; they go when the last of them has changed ----------
/** @deprecated towers are learned with stardust now (towerOpen, buyTower). How many islands had to be saved before one came by itself. */
export const TOWER_AFTER: Partial<Record<TowerId, number>> = { watch: 0, thimble: 0, pins: 0, globe: 1, toybox: 1, lavender: 2, moneybox: 3, lens: 4, leyden: 5, musicbox: 6 };
/** @deprecated */
export const towersAfter = (cleared: number): TowerId[] => TOWER_IDS.filter((t) => (TOWER_AFTER[t] ?? Infinity) <= cleared);

// ---------- a save from anywhere ----------
/** more than anybody will ever have, and no more than a whole number can hold */
const MOST = 1e7;
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const real = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const whole = (v: unknown, most = MOST): number => Math.min(most, Math.floor(real(v)));
const among = <T extends string>(v: unknown, all: readonly T[]): T[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is T => all.includes(x as T)))] : []);
/** only these keys, and only where there is something to keep */
function table<K extends string, V>(v: unknown, keys: readonly K[], f: (x: unknown, k: K) => V | 0 | null): Partial<Record<K, V>> { const o = obj(v), out: Partial<Record<K, V>> = {}; for (const k of keys) if (Object.hasOwn(o, k)) { const y = f(o[k], k); if (y) out[k] = y; } return out; }
/** numbers under any name: kills, wins, days */
const counts = (v: unknown): Record<string, number> => Object.fromEntries(Object.entries(obj(v)).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] >= 0));
const HARDNESS: readonly Difficulty[] = ['calm', 'proper', 'infestation'];
function tidyLevel(v: unknown): LevelRecord { const o = obj(v), far = Math.min(1, real(o.far)); return { stars: table(o.stars, HARDNESS, (n) => whole(n, 3)), endlessWave: real(o.endlessWave), endlessScore: real(o.endlessScore), best: real(o.best), ...(far ? { far } : {}) }; }
function tidyPaid(v: unknown): PaidRun | null {
  const o = obj(v), hero = HERO_IDS.find((h) => h === o.hero); if (typeof o.run !== 'string' || !/^[a-z]+:\d{1,10}$/.test(o.run) || !hero) return null;
  return { run: o.run, hero, since: whole(o.since), dust: whole(o.dust), xp: whole(o.xp), won: o.won === true, best: real(o.best), waves: whole(o.waves), time: real(o.time), coins: real(o.coins), built: real(o.built), early: real(o.early), freed: real(o.freed), oil: real(o.oil), kills: table(o.kills, ENEMY_IDS, real), felled: table(o.felled, TOWER_IDS, (n) => whole(n)) };
}
/** A profile from any version of the rules, made whole: counters that did not exist start at 0, ids that no longer exist are dropped (a dropped star gives its price back by itself: `perksCost` only counts what is lit), every number is one and in its range,
 *  and Constellations that no longer add up are taken apart from the newest star back. `refunded` is what the player got back, for one friendly sentence. */
export function tidyProfile(x: Partial<Profile> & Record<string, unknown>): { profile: Profile; refunded: string[] } {
  const p = emptyProfile(), o = obj(x), had = Array.isArray(o.perks) ? [...new Set(o.perks.filter((q): q is string => typeof q === 'string'))] : [];
  for (const k of ['runs', 'wins', 'time', 'coins', 'built', 'wavesCleared', 'earlyCalls', 'freed', 'oil'] as const) p[k] = real(o[k]); p.gen = Math.min(LATEST_GEN, real(o.gen));
  p.levels = Object.fromEntries(Object.entries(obj(o.levels)).filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v)).map(([id, v]) => [id, tidyLevel(v)])); p.kills = counts(o.kills); p.heroWins = counts(o.heroWins); p.daily = counts(o.daily); p.achievements = among(o.achievements, ACHIEVEMENTS.map((a) => a.id));
  p.dust = whole(o.dust); p.dustAll = Math.max(p.dust, whole(o.dustAll)); p.learned = among(o.learned, TOWER_IDS).filter((t) => !STARTERS.includes(t)); p.mastery = table(o.mastery, TOWER_IDS, (n) => whole(n, 5)); p.mastery.watch = stepsIn(p, 'watch');
  p.ways = table(o.ways, TOWER_IDS, (n) => (n === 1 || n === 2 ? n : null)); p.tasted = among(o.tasted, TOWER_IDS); p.woken = among(o.woken, TOWER_IDS); p.felled = table(o.felled, TOWER_IDS, (n) => whole(n)); p.hands = among(o.hands, TOWER_IDS).filter((t) => knowsTower(p, t)).slice(0, handSize(['hammer4']));
  p.borrowed = among(o.borrowed, HERO_IDS); p.bought = among(o.bought, HERO_IDS); p.heroXp = table(o.heroXp, HERO_IDS, (n) => whole(n)); p.outfit = table(o.outfit, HERO_IDS, (n) => whole(n, 2)); p.kept = among(o.kept, ['armoury', 'hand', 'sky', 'feats', 'daily', 'weekly']);
  p.talents = table(o.talents, HERO_IDS, (v, h) => { const level = masteryLevel(p.heroXp[h] ?? 0), at = new Set<number>(), ok = among(v, Object.keys(TALENTS)).filter((id) => { const T = TALENTS[id]; return (!T.hero || T.hero === h) && T.level <= level && !at.has(T.level) && !!at.add(T.level); }); return ok.length ? ok : null; });
  p.lastForm = table(o.lastForm, HERO_IDS, (v) => (Array.isArray(v) && v.some((f) => f === 1 || f === 2) ? [0, 1, 2, 3].map((i) => (v[i] === 1 || v[i] === 2 ? v[i] : 0)) : null));
  p.goal = typeof o.goal === 'string' && (/^[tm]:/.test(o.goal) ? TOWER_IDS.includes(o.goal.slice(2) as TowerId) : o.goal.startsWith('h:') && HERO_IDS.includes(o.goal.slice(2) as HeroId)) ? o.goal : '';
  p.paid = (Array.isArray(o.paid) ? o.paid : []).map(tidyPaid).filter((y, i, all): y is PaidRun => !!y && all.findIndex((z) => z?.run === y.run) === i).slice(-PAID);
  p.perks = mendPerks(had, benchStars(p)); return { profile: p, refunded: had.filter((q) => !p.perks.includes(q)) };
}

// ---------- the move to round four ----------
/** In `seen` until a menu has said it: what the card "The islands have risen" counts up. */
const RISEN = 'note:risen:';
export const risenNote = (seen: readonly string[]): { id: string; stars: number; dust: number } | null => { const id = [...seen].reverse().find((s) => /^note:risen:\d+:\d+$/.test(s)); if (!id) return null; const [stars, dust] = id.slice(RISEN.length).split(':').map(Number); return { id, stars, dust }; };
/** Towers that came by themselves with every island saved, and the stars that three of the Wardens waited for. Whoever had them under the old rules has them for good. */
const CAME = (['toybox', 'lavender', 'moneybox', 'lens', 'leyden', 'musicbox'] as const), WAITED: [HeroId, number][] = [['tinn', 4], ['flint', 10], ['naal', 18]];
const cameBefore = (p: Profile): TowerId[] => CAME.slice(0, savedFor(p));
/** `but`: of these stars it is already known what they opened */
const openBefore = (p: Profile, but = 0): HeroId[] => WAITED.filter(([, n]) => n > but && totalStars(p) >= n).map(([h]) => h);
const union = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])];
/** Everything in a profile that has a price of its own, once: first wins, pages, feats. */
const onceOver = (p: Profile): number => CABINET.reduce((n, id) => n + firstsOf(p.levels[id]?.stars), 0) + DUST.page * ENEMY_IDS.filter((e) => isPinned(p, e)).length + ACHIEVEMENTS.reduce((n, a) => n + (p.achievements.includes(a.id) ? a.dust : 0), 0);
/** The move to round four, once: `was` is the `gen` that stood in the save, and from 4 on it is only made whole. Nothing that was won is taken; what there was no stardust for is paid now; the stars are free to place again. `moved` = there was something to bring along, `notes` = what a menu has to say about it. */
export function migrateProfile(x: Partial<Profile> & Record<string, unknown>, was = 0): { profile: Profile; refunded: string[]; notes: string[]; moved: boolean } {
  const { profile: p, refunded } = tidyProfile(x); if (was >= LATEST_GEN) return { profile: p, refunded, notes: [], moved: false };
  const lit = union([...p.perks], refunded), stars = benchStars(p); p.gen = LATEST_GEN; p.perks = [];
  const moved = stars > 0 || lit.length > 0 || p.runs > 0 || p.achievements.length > 0 || Object.keys(p.levels).length > 0 || [p.kills, p.heroWins, p.daily].some((m) => Object.values(m).some((n) => n > 0)); if (!moved) return { profile: p, refunded: lit, notes: [], moved };
  p.runs = Math.max(3, p.runs); if (stars && clearedCount(p) < 2) p.kept = union(p.kept, ['sky']);   // who has stars to place had a page for it, and keeps it
  p.learned = union(p.learned, cameBefore(p)); p.bought = union(p.bought, openBefore(p));
  let sum = onceOver(p); for (const h of HERO_IDS) { const xp = Math.min(1400, 140 * Math.floor(p.heroWins[h] ?? 0)); if (!xp) continue; sum += DUST.level * payLevels(0, xp).length; p.heroXp[h] = Math.max(p.heroXp[h] ?? 0, xp); }
  p.dust = Math.max(p.dust, sum); p.dustAll = Math.max(p.dustAll, p.dust); p.hands = union(p.hands, [...STARTERS, ...p.learned]).slice(0, handMax(p)); p.goal = goalOf(p);
  return { profile: p, refunded: lit, notes: stars || p.dust ? [`${RISEN}${stars}:${p.dust}`] : [], moved };
}
/** Two saves of the same player that have gone apart, `theirs` from a tab that still runs the old game: numbers the larger one, lists both, maps key by key, and everything that is arranged or paid for as we have it. What was won there is paid here, once. */
export function mergeMax(ours: Profile, theirs: Profile): Profile {
  const q = structuredClone(ours);
  for (const k of ['runs', 'wins', 'time', 'coins', 'built', 'wavesCleared', 'earlyCalls', 'freed', 'oil', 'dust', 'dustAll'] as const) q[k] = Math.max(q[k], theirs[k]);
  raise(q.kills, theirs.kills); raise(q.heroWins, theirs.heroWins); raise(q.daily, theirs.daily); raise(q.mastery, theirs.mastery); raise(q.heroXp, theirs.heroXp); raise(q.felled, theirs.felled);
  for (const id of Object.keys(theirs.levels) as LevelId[]) { const a = (q.levels[id] ??= { stars: {}, endlessWave: 0, endlessScore: 0, best: 0 }), b = theirs.levels[id]!; raise(a.stars, b.stars); for (const k of ['endlessWave', 'endlessScore', 'best'] as const) a[k] = Math.max(a[k], b[k]); if ((b.far ?? 0) > (a.far ?? 0)) a.far = b.far; }
  for (const k of ['achievements', 'learned', 'tasted', 'borrowed', 'bought', 'woken', 'kept'] as const) q[k] = union<string>(q[k], theirs[k]) as never;
  if (theirs.gen < LATEST_GEN) {   // what was won in that tab has opened something by its old rules, and stays open. What had been won here before, by the new ones, has not
    const had = (id: string): boolean => isCleared(ours, id as LevelId) || almost(ours, id as LevelId), isles = savedFor({ ...theirs, levels: Object.fromEntries(Object.entries(theirs.levels).filter(([id]) => had(id))) });
    const stars = CABINET.reduce((n, id) => HARDNESS.reduce((m, d) => m + Math.min(levelStars(theirs, id, d), levelStars(ours, id, d)), n), 0); q.learned = union(q.learned, cameBefore(theirs).slice(isles)); q.bought = union(q.bought, openBefore(theirs, stars));
  }
  const won = onceOver(q) - onceOver(ours); q.dust = Math.min(MOST, q.dust + won); q.dustAll = Math.min(MOST, q.dustAll + won); return q;
}
