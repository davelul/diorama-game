/** Stardust: what a run pays and what it buys, what comes once and only once, and everything a page may do with a profile (docs/round4/growth.md 5, 6, 8, 9, 11). Every tower and Warden counts as built here. */
import { beforeAll, describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ACHIEVEMENTS } from '@/content/achievements';
import { dustOf, masteryLevel, masteryNeed, payLevels, runPay, runXp, stepPrice, SUGGEST, towerPrice } from '@/content/dust';
import { ENEMIES } from '@/content/enemies';
import { HEROES, TALENTS } from '@/content/heroes';
import { applyRun, borrowHero, buyHero, buyStep, buyTower, CABINET, emptyProfile, FAR, goalOf, goalPrice, heroOpen, lightStar, lightSuggested, mergeMax, migrateProfile, OUTFIT_AT, putAllOut, putOut, setGoal, setOutfit, setTalent, setWay, STARTERS, starsLeft, stepsIn, summarise, towerOpen, unlockedHeroes, untried, worthBanking, type DustKind, type LevelRecord, type Profile, type RunSummary } from '@/content/progress';
import { CAMPAIGN } from '@/content/rosters';
import { TOWERS } from '@/content/towers';
import { PERKS, perksCost } from '@/content/workbench';
import { def as testbed } from '@/levels/testbed/def';
import { ManualClock } from '@/net/clock';
import { NetLobby } from '@/net/lobby';
import { LoopNet } from '@/net/transport-loop';
import type { NetSession } from '@/net/view';
import { ENEMY_IDS, HERO_IDS, TOWER_IDS, type Difficulty, type EnemyId, type GameState, type HeroId, type LevelId, type TowerId } from '@/sim/types';
import { fakeState } from '@/ui/fake';
import { flat } from './sim-util';

beforeAll(() => { for (const t of TOWER_IDS) delete TOWERS[t].soon; for (const h of HERO_IDS) delete HEROES[h].soon; for (const e of ENEMY_IDS) delete ENEMIES[e].soon; });
const W = (id: LevelId): number => CAMPAIGN[id as keyof typeof CAMPAIGN].waveCount;
const run = (levelId: LevelId, x: Partial<RunSummary> = {}): RunSummary => ({ levelId, mode: 'campaign', difficulty: 'proper', won: false, stars: 0, score: 100, wave: 1, waves: W(levelId), time: 600, hero: 'linnea', charms: [], players: 1, level: CABINET.indexOf(levelId) + 1, freed: 0, oil: 0, stolen: 9, lampLevel: 0, flared: false, kills: 0, heroDamage: 10, towerDamage: 20,
  byType: {}, perfect: 0, lampDmg: 0, lampHp: 50, bosses: 0, elites: 0, early: 0, mechs: 0, built: 8, sold: 0, coins: 500, goldLeft: 0, towers: Array.from({ length: 8 }, () => ({ type: 'watch' as const, level: 1, branch: '' })), mutators: [], woken: [], reactions: 0, reactKinds: 0, kegs: 0, chests: 0, ranks: [1, 1, 1, 1], forms: [0, 0, 0, 0], since: 0, towersBy: [], ...x });
const won = (id: LevelId, stars = 2, d: Difficulty = 'proper', x: Partial<RunSummary> = {}): RunSummary => run(id, { won: true, stars, difficulty: d, wave: W(id), chests: 1, ...x }), lost = (id: LevelId, cleared: number, d: Difficulty = 'proper', x: Partial<RunSummary> = {}): RunSummary => run(id, { wave: cleared + 1, difficulty: d, chests: 1, ...x });
const level = (stars: LevelRecord['stars'] = { proper: 2 }, x: Partial<LevelRecord> = {}): LevelRecord => ({ stars, endlessWave: 0, endlessScore: 0, best: 0, ...x }), having = (n: number, x: Partial<Profile> = {}, stars: LevelRecord['stars'] = { proper: 2 }): Profile => ({ ...emptyProfile(), gen: 4, runs: 9, levels: Object.fromEntries(CABINET.slice(0, n).map((id) => [id, level(stars)])), ...x });
/** the lines add up to what the page says, and to what the purse grows by */
const paid = (p: Profile, r: RunSummary): { q: Profile; of: (k: DustKind) => number; sum: number; kinds: string[] } => { const { profile: q, gains } = applyRun(p, r), sum = gains.dust.reduce((n, d) => n + d.n, 0); expect(gains.dustSum).toBe(sum); expect(q.dust - p.dust).toBe(sum); expect(q.dustAll - p.dustAll).toBe(sum); for (const d of gains.dust) { expect(Number.isInteger(d.n)).toBe(true); expect(d.n).not.toBe(0); } return { q, sum, of: (k) => gains.dust.filter((d) => d.kind === k).reduce((n, d) => n + d.n, 0), kinds: [...new Set(gains.dust.map((d) => d.kind))] }; };

describe('what a run pays', () => {
  /** growth.md 5.1, without the column of waves: won with three and with two stars, lost at two thirds (after so many waves), Calm with three, Full Invasion with two, Full Invasion lost */
  const ROWS: [LevelId, number, number, number, number, number, number, number][] = [['cove', 37, 35, 10, 6, 28, 49, 14], ['mill', 41, 39, 12, 7, 31, 54, 17], ['stave', 45, 43, 15, 8, 34, 60, 21], ['aurora', 48, 46, 16, 8, 36, 64, 23], ['garden', 51, 49, 17, 8, 38, 68, 24], ['temple', 53, 51, 19, 8, 40, 72, 26], ['oasis', 56, 54, 20, 8, 42, 76, 28], ['raincity', 59, 57, 21, 8, 44, 80, 29], ['forge', 62, 60, 22, 8, 46, 84, 31], ['aquarium', 65, 63, 23, 8, 48, 88, 33], ['clouds', 67, 65, 25, 8, 51, 92, 34], ['workshop', 76, 74, 29, 9, 57, 103, 40]];
  for (const [id, three, two, off, n, calm, inv, invOff] of ROWS) it(id, () => { expect([won(id, 3), won(id), lost(id, n), won(id, 3, 'calm'), won(id, 2, 'infestation'), lost(id, n, 'infestation')].map(dustOf)).toEqual([three, two, off, calm, inv, invOff]); });
  it('at least five for two waves, and nothing for less: nobody gets rich by leaving', () => { expect(dustOf(lost('cove', 2, 'calm', { chests: 0 }))).toBe(5); expect(dustOf(lost('cove', 1, 'proper', { chests: 0 }))).toBe(0); expect(dustOf(lost('workshop', 1, 'infestation', { chests: 1 }))).toBe(0); expect(dustOf(run('cove', { wave: 1 }))).toBe(0); });
  it('the line for the difficulty is what is left over, and only where there is one', () => { for (const id of CABINET) for (const d of ['calm', 'proper', 'infestation'] as const) for (let n = 0; n <= W(id); n++) { const w = n === W(id), o = runPay(w ? won(id, 1, d) : lost(id, n, d)); expect(o.waves + o.won + o.stars + o.chests + o.diff).toBe(o.run); if (d === 'proper') expect(o.diff).toBe(0); else if (w) expect(Math.sign(o.diff)).toBe(d === 'calm' ? -1 : 1); } });
  it('who comes late is paid from there on: waves and chests, but the whole of the victory', () => {
    const late = won('temple', 2, 'proper', { since: 8 }), o = runPay(late); expect(o).toMatchObject({ waves: 8, won: 16, stars: 4, chests: 5 }); expect(runPay(won('temple', 2, 'proper', { since: 3 })).chests).toBe(8); expect(dustOf(won('temple', 1, 'proper', { since: 11 }))).toBeGreaterThan(16); expect(dustOf(lost('temple', 9, 'proper', { since: 8 }))).toBe(0);
  });
  it('the last boss’s chest is not counted twice, should the run have counted it', () => { expect(runPay(won('cove', 2, 'proper', { chests: 2 })).chests).toBe(8); });
  it('Endless has no end: waves, and a chest for every boss', () => { const r = run('temple', { mode: 'endless', wave: 30, chests: 4 }); expect(dustOf(r)).toBe(69); expect(dustOf({ ...r, since: 12 })).toBe(Math.round(17 * 1.95 + 6)); expect(runXp(r)).toBe(290); expect(runXp({ ...r, wave: 90 })).toBe(400); });
  it('counts one blessing of waves the same for one and for four', () => { expect(dustOf(won('mill', 2, 'proper', { players: 4 }))).toBe(dustOf(won('mill'))); });
});

describe('what comes once', () => {
  it('a first win, and a harder one pays the easier ones with it', () => {
    const a = paid(emptyProfile(), won('cove', 2)); expect(a.of('first')).toBe(90); expect(a.sum).toBe(35 + 90 + 30); const b = paid(a.q, won('cove', 3)); expect(b.of('first')).toBe(0); const c = paid(b.q, won('cove', 1, 'infestation')); expect(c.of('first')).toBe(90); expect(paid(c.q, won('cove', 3, 'calm')).of('first')).toBe(0);
    const d = paid(emptyProfile(), won('cove', 1, 'calm')); expect(d.of('first')).toBe(30); expect(paid(d.q, won('cove', 1)).of('first')).toBe(60); expect(paid(emptyProfile(), won('mill', 1, 'infestation')).of('first')).toBe(180);
  });
  it('got far, once, and never on an island that is saved', () => { const a = paid(having(2), lost('stave', Math.ceil(12 * FAR))); expect(a.of('far')).toBe(10); expect(paid(a.q, lost('stave', 11)).of('far')).toBe(0); expect(paid(having(2), lost('cove', 9)).of('far')).toBe(0); expect(paid(having(2), lost('stave', 5)).of('far')).toBe(0); });
  it('a page and a feat', () => {
    const many: Partial<Record<EnemyId, number>> = { beetle: ENEMIES.beetle.pinAt }, a = paid(having(1), lost('cove', 5, 'proper', { byType: many, early: 8 })); expect(a.of('pages')).toBe(10); expect(a.of('feats')).toBe(30); expect(a.q.achievements).toEqual(['impatient']); const b = paid(a.q, lost('cove', 5, 'proper', { byType: many, early: 8 })); expect([b.of('pages'), b.of('feats')]).toEqual([0, 0]);
  });
  it('the day: forty for the first run that got anywhere, and a run that did not leaves the day open', () => {
    const on = (date: string, x: Partial<RunSummary>): RunSummary => run('temple', { mode: 'daily', date, chests: 1, ...x }); const a = paid(having(6, { achievements: ['firstlight', 'shelf1'] }), on('2027-01-01', { wave: 2 })); expect(a.sum).toBe(0); expect(a.q.daily).toEqual({});
    const b = paid(a.q, on('2027-01-01', { wave: 8, score: 0 })); expect(b.of('daily')).toBe(40); expect(b.of('waves') + b.of('chests')).toBe(17); expect(b.q.daily).toEqual({ '2027-01-01': 0 }); const c = paid(b.q, on('2027-01-01', { wave: 12, won: true, score: 900 })); expect(c.of('daily')).toBe(0); expect(c.of('stars')).toBe(0); expect(c.of('won')).toBe(16); expect(c.q.daily).toEqual({ '2027-01-01': 900 }); expect(paid(c.q, on('2027-01-02', { wave: 5 })).of('daily')).toBe(40);
    expect(paid(having(6), on('2027-01-01', { wave: 12, won: true, difficulty: 'infestation' })).of('diff'), 'the day is always as Proper').toBe(0); expect(a.q.levels.temple!.stars).toEqual({ proper: 2 });
  });
  it('the week: as Full Invasion, a hundred and twenty for the first win, and a lost one leaves it open', () => {
    const on = (x: Partial<RunSummary>): RunSummary => run('temple', { mode: 'daily', date: '2027-W01', difficulty: 'infestation', chests: 1, ...x }), p = having(12), a = paid(p, on({ wave: 9, score: 700 })); expect(a.of('daily')).toBe(0); expect(a.sum - a.of('feats')).toBe(Math.round((8 * 1.95 + 3) * 1.4)); expect(a.q.daily).toEqual({});
    const b = paid(a.q, on({ wave: 12, won: true, score: 500, woken: ['globe'] })); expect(b.of('daily')).toBe(120); expect(b.of('stars')).toBe(0); expect(b.q.daily).toEqual({ '2027-W01': 500 }); expect(b.q.tasted).toEqual(['globe']); const c = paid(b.q, on({ wave: 12, won: true, score: 800 })); expect(c.of('daily')).toBe(0); expect(c.q.daily).toEqual({ '2027-W01': 800 });
    const days = Object.fromEntries(['01', '02', '03', '04', '05', '06'].map((d) => [`2027-01-${d}`, 1])); expect(applyRun({ ...c.q, daily: { ...days, '2027-W01': 1, '2027-W02': 1 } }, lost('cove', 3)).profile.achievements).not.toContain('daily7'); expect(applyRun({ ...c.q, daily: { ...days, '2027-01-07': 1 } }, lost('cove', 3)).profile.achievements).toContain('daily7');
  });
  it('a record is one only where it is written down: a lost week says nothing, and no score is new twice', () => {
    const at = (date: string, runs: Partial<RunSummary>[]): [boolean, number | undefined][] => { let p = having(12); return runs.map((x) => { const { profile, gains } = applyRun(p, run('temple', { mode: 'daily', date, difficulty: 'infestation', wave: 9, ...x })); p = profile; return [gains.record, p.daily[date]]; }); }, w = { won: true, wave: 12 };
    expect(at('2026-W53', [{ score: 1000 }, { ...w, score: 800 }, { score: 1000 }, { score: 1000 }, { ...w, score: 900 }, { ...w, score: 900 }])).toEqual([[false, undefined], [true, 800], [false, 800], [false, 800], [true, 900], [false, 900]]); expect(at('2027-01-01', [{ score: 800 }, { score: 1000 }, { score: 1000 }])).toEqual([[true, 800], [true, 1000], [false, 1000]]);
  });
  it('a Warden’s odd levels pay, once, however many a run climbs', () => { const a = paid(having(3), won('mill', 3)); expect(a.q.heroXp.linnea).toBe(11 * 10 + 45); expect(a.of('warden')).toBe(0); const b = paid(a.q, won('mill', 3)); expect(masteryLevel(b.q.heroXp.linnea!)).toBe(3); expect(b.of('warden')).toBe(15); expect(payLevels(0, 7790)).toEqual([3, 5, 7, 9, 11, 13, 15, 17, 19]); expect(payLevels(b.q.heroXp.linnea!, b.q.heroXp.linnea!)).toEqual([]); });
  it('a whole evening: the purse is the sum of every line there ever was', () => { let p = emptyProfile(), all = 0; for (let i = 0; i < 60; i++) { const id = CABINET[i % 12], r = i % 3 ? won(id, 1 + (i % 3), (['calm', 'proper', 'infestation'] as const)[i % 3], { byType: { beetle: 40, moth: 30 }, woken: ['watch'] }) : lost(id, 3 + (i % 6), 'proper', { date: undefined }); const x = paid(p, r); all += x.sum; p = x.q; } expect(p.dust).toBe(all); expect(p.dustAll).toBe(all); });
});

describe('a Warden’s own experience', () => {
  it('is as in the table', () => { expect(runXp(won('temple', 2))).toBe(160); expect(runXp(lost('temple', 7))).toBe(70); expect(runXp(won('temple', 2, 'calm'))).toBe(128); expect(runXp(won('temple', 2, 'infestation'))).toBe(200); let sum = 0; for (let n = 1; n < 20; n++) sum += masteryNeed(n); expect(sum).toBe(7790); expect([0, 94, 95, 389, 390, 1400, 7789, 7790, 1e7].map(masteryLevel)).toEqual([1, 1, 2, 3, 4, 8, 19, 20, 20]); });
  it('also for one who is only lent, and a level with a talent is told', () => { const p = having(4, { heroXp: { embla: 380 } }), { profile, gains } = applyRun(p, won('temple', 1, 'proper', { hero: 'embla' })); expect(gains.xp).toEqual({ hero: 'embla', before: 380, after: 380 + 155 }); expect(gains.talents).toBe(1); expect(profile.heroXp.embla).toBe(535); expect(heroOpen(profile, 'embla')).toBe(false); });
});

describe('what else a run leaves behind', () => {
  it('the towers that were awakened, the free first one used up, what was felled, and the forms', () => {
    const p = having(4, { learned: ['lens', 'falcon'], mastery: { falcon: 1 }, lastForm: { linnea: [1, 2, 0, 0] } }), { profile: q } = applyRun(p, lost('garden', 6, 'proper', { woken: ['watch', 'lens', 'falcon'], forms: [2, 0, 1, 0], towersBy: [{ type: 'lens', kills: 12 }, { type: 'lens', kills: 3 }, { type: 'watch', kills: 0 }] }));
    expect(q.woken).toEqual(['watch', 'lens', 'falcon']); expect(q.tasted, 'the Ballista and what has its first step need no permission').toEqual(['lens']); expect(q.felled).toEqual({ lens: 15 }); expect(q.lastForm.linnea).toEqual([2, 2, 1, 0]); expect(untried(q)).toEqual(['falcon']); expect(p.woken).toEqual([]);
    expect(applyRun(p, run('temple', { mode: 'daily', date: '2027-01-01', wave: 9, woken: ['globe'] })).profile.tasted, 'on the day’s island everybody may').toEqual([]);
  });
  it('a state of the game, all the way through', () => { const s = fakeState(flat({ id: 'cove' })); s.wave = 7; s.phase = 'defeat'; s.heroes[0].woke = 'watch,globe'; s.heroes[0].since = 1; s.stats.chests = 1; s.towers = []; const r = summarise(s), x = paid(emptyProfile(), r); expect(r.woken).toEqual(['watch', 'globe']); expect(x.of('waves')).toBe(6); expect(x.of('chests')).toBe(3); expect(x.q.woken).toEqual(['watch', 'globe']); expect(x.of('far')).toBe(10); });
});

describe('the Armoury', () => {
  const rich = (n: number, x: Partial<Profile> = {}): Profile => having(n, { dust: 20000, dustAll: 20000, ...x });
  it('the sums: 2880 to learn them, 7000 for the steps, 10 230 with Embla, and no step for nothing but the first of the Ballista', () => {
    expect(TOWER_IDS.reduce((n, t) => n + towerPrice(t), 0)).toBe(2880); const steps = TOWER_IDS.flatMap((t) => [1, 2, 3, 4, 5].map((n) => [t, n, stepPrice(t, n)] as const)); expect(steps.reduce((n, s) => n + s[2], 0)).toBe(7000); expect(steps.filter((s) => s[2] <= 0)).toEqual([['watch', 1, 0]]); expect(TOWER_IDS.filter((t) => !towerPrice(t)).sort()).toEqual([...STARTERS].sort());
    let p = rich(12); for (const t of TOWER_IDS) { if (!STARTERS.includes(t)) p = buyTower(p, t)!; while (stepsIn(p, t) < 5) p = buyStep(p, t)!; expect(buyStep(p, t)).toBeNull(); } p = buyHero(p, 'embla')!; expect(20000 - p.dust).toBe(10230); expect(p.dustAll).toBe(20000); expect(goalOf(p)).toBe(''); expect(applyRun(p, lost('cove', 3)).profile.achievements).toEqual(expect.arrayContaining(['learn12', 'learn24', 'master1']));
  });
  it('shelves open with islands, one on account with them; nothing is sold twice, unpaid or unopened', () => {
    const open = (p: Profile): number => TOWER_IDS.filter((t) => towerOpen(p, t)).length; expect([0, 1, 2, 3, 4, 5].map((n) => open(rich(n)))).toEqual([8, 13, 13, 19, 19, 24]); const far = rich(2); far.levels.stave = level({}, { far: 0.7 }); expect(open(far)).toBe(19);
    expect(buyTower(rich(0), 'wind')).toBeNull(); expect(buyTower(rich(1), 'globe')).toBeNull(); expect(buyTower({ ...rich(1), dust: 119 }, 'wind')).toBeNull(); const p = rich(1, { dust: 120 }), q = buyTower(p, 'wind')!; expect(q.dust).toBe(0); expect(p.learned).toEqual([]); expect(buyTower({ ...q, dust: 999 }, 'wind')).toBeNull(); expect(buyStep({ ...rich(1) }, 'wind')).toBeNull(); TOWERS.hex.soon = true; try { expect(buyTower(rich(12), 'hex')).toBeNull(); } finally { delete TOWERS.hex.soon; }
  });
  it('two ways from the second step to the fourth', () => { let p = buyStep(rich(3), 'globe')!; expect(setWay(p, 'globe', 2)).toBeNull(); p = buyStep(p, 'globe')!; p = setWay(p, 'globe', 2)!; expect(p.ways).toEqual({ globe: 2 }); expect(setWay(p, 'globe', 3 as 1)).toBeNull(); p = buyStep(buyStep(buyStep(p, 'globe')!, 'globe')!, 'globe')!; expect(setWay(p, 'globe', 1)).toBeNull(); });
  it('the goal: what is pinned, else the cheapest on an open shelf, and never what one has', () => { let p = rich(0); expect(goalOf(p)).toBe('t:falcon'); expect(goalPrice(p, 't:falcon')).toBe(80); p = setGoal(p, 'm:watch')!; expect([goalOf(p), goalPrice(p, goalOf(p))]).toEqual(['m:watch', 50]); p = setGoal(p, 't:hex')!; expect(goalOf(p)).toBe('t:hex'); expect(setGoal(p, 't:watch')).toBeNull(); expect(setGoal(p, 'h:naal')).toBeNull(); expect(goalPrice(p, 'h:embla')).toBe(350); const q = buyTower(setGoal(rich(0), 't:falcon')!, 'falcon')!; expect(q.goal).toBe(''); expect(goalOf(q)).toBe('t:brazier'); });
});

describe('who is open', () => {
  const at = (n: number, x: Partial<Profile> = {}, stars?: LevelRecord['stars']): HeroId[] => unlockedHeroes(having(n, x, stars));
  it('each in one way', () => {
    expect(at(0)).toEqual(['linnea', 'saga', 'rune']); for (const h of HERO_IDS) { const u = HEROES[h].unlock; if (u.kind !== 'stars') continue; const p = (n: number): Profile => ({ ...emptyProfile(), levels: Object.fromEntries(CABINET.map((id, i) => [id, level({ calm: Math.max(0, Math.min(3, n - 3 * i)) })])) }); expect(heroOpen(p(u.n - 1), h), h).toBe(false); expect(heroOpen(p(u.n), h), h).toBe(true); }
    expect(heroOpen(having(1, { kills: { moth: 60, hornet: 39 } }), 'ylva')).toBe(false); expect(heroOpen(having(1, { kills: { moth: 60, hornet: 40, beetle: 9 } }), 'ylva')).toBe(true); expect(at(7, {}, { proper: 3 })).toContain('ravn'); expect(at(6, {}, { proper: 3 })).not.toContain('ravn'); expect(at(11)).not.toContain('ravn'); expect(heroOpen(having(1), 'embla')).toBe(false); expect(heroOpen(having(0, { bought: ['naal'] }), 'naal')).toBe(true);
  });
  it('one is bought, and any other comes along once', () => {
    const p = having(1, { dust: 400 }), q = buyHero(p, 'embla')!; expect([q.dust, q.bought]).toEqual([50, ['embla']]); expect(buyHero(q, 'embla')).toBeNull(); expect(buyHero(p, 'naal')).toBeNull(); expect(buyHero({ ...p, dust: 349 }, 'embla')).toBeNull();
    const b = borrowHero(p, 'naal', 'cove')!; expect(b.borrowed).toEqual(['naal']); expect(borrowHero(b, 'naal', 'cove')).toBeNull(); expect(borrowHero(p, 'naal', 'mill')).toBeNull(); expect(borrowHero(having(0), 'naal')).toBeNull(); expect(borrowHero(p, 'saga', 'cove')).toBeNull();
  });
  it('talents and outfits as far as the level goes', () => {
    const mine = Object.entries(TALENTS).filter(([, t]) => t.hero === 'linnea').map(([id]) => id), at4 = mine.filter((id) => TALENTS[id].level === 4), at8 = mine.filter((id) => TALENTS[id].level === 8), p = having(3, { heroXp: { linnea: 400, saga: 1400 } }); let q = setTalent(p, 'linnea', at4[0])!; q = setTalent(q, 'linnea', at4[1])!; expect(q.talents).toEqual({ linnea: [at4[1]] }); expect(setTalent(q, 'linnea', at8[0])).toBeNull(); expect(setTalent(q, 'saga', at4[0])).toBeNull(); expect(setTalent(q, 'linnea', 'nothing')).toBeNull(); expect(setTalent({ ...q, heroXp: { linnea: 7790 } }, 'linnea', 'dash12b')!.talents.linnea).toEqual([at4[1], 'dash12b']);
    expect([0, 1, 2].map((n) => !!setOutfit(p, 'saga', n))).toEqual([true, true, false]); expect(setOutfit(p, 'linnea', 1)).toBeNull(); expect(OUTFIT_AT).toEqual([1, 6, 14]);
  });
});

describe('the Constellations', () => {
  const ids = Object.keys(PERKS), two = ids.find((id) => PERKS[id].not)!;
  it('of two that exclude each other the one that is lit goes out', () => { const all = having(12, {}, { calm: 3, proper: 3, infestation: 3 }), root = (id: string): string[] => { const d = PERKS[id] as { from?: string; requires?: string }, f = d.from ?? d.requires; return f ? [...root(f), f] : []; }; let p: Profile = all; for (const id of [...root(two), two]) p = lightStar(p, id)!; const other = PERKS[two].not!; for (const id of root(other)) p = lightStar(p, id) ?? p; const q = lightStar(p, other)!; expect(q.perks).toContain(other); expect(q.perks).not.toContain(two); expect(q.perks.length).toBe(p.perks.length); expect(starsLeft(q)).toBe(108 - perksCost(q.perks)); expect(lightStar(q, other)).toBeNull(); expect(putOut(q, two)).toBeNull(); expect(putOut(q, other)!.perks).not.toContain(other); expect(putOut(q, root(other)[0] ?? other)!.perks).not.toContain(other); expect(putAllOut(q)!.perks).toEqual([]); expect(putAllOut(all)).toBeNull(); expect(applyRun(q, lost('cove', 3)).profile.achievements).toContain('figure1'); });
  it('nobody lights more than they have won', () => { const p = having(1, {}, { calm: 1 }); for (const id of ids) { const q = lightStar(p, id); if (q) expect(starsLeft(q)).toBeGreaterThanOrEqual(0); } });
  it('the suggestion names each star once, and never spends more than there is', () => {
    expect(new Set(SUGGEST).size).toBe(38); const known = SUGGEST.filter((id) => PERKS[id]); if (!known.length) return;   // the sky comes with the package for growth
    expect(known).toHaveLength(38); expect(perksCost(SUGGEST)).toBe(108); for (let n = 1; n <= 12; n++) { const q = lightSuggested(having(n)); expect(q, String(n)).not.toBeNull(); expect(q!.perks).toEqual(SUGGEST.slice(0, q!.perks.length)); expect(starsLeft(q!)).toBeGreaterThanOrEqual(0); expect(lightSuggested(q!)).toBeNull(); } expect(lightSuggested(having(12, {}, { calm: 3, proper: 3, infestation: 3 }))!.perks).toEqual([...SUGGEST]);
  });
});

describe('the feats', () => {
  it('forty-seven, each with a price, 2310 in all, 1440 of it for the thirty-one of before', () => { expect(ACHIEVEMENTS).toHaveLength(47); expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(47); expect(ACHIEVEMENTS.reduce((n, a) => n + a.dust, 0)).toBe(2310); expect(ACHIEVEMENTS.slice(0, 31).reduce((n, a) => n + a.dust, 0)).toBe(1440); for (const a of ACHIEVEMENTS) { expect(a.dust, a.id).toBeGreaterThanOrEqual(30); expect(a.name.en && a.name.no && a.desc.en && a.desc.no, a.id).toBeTruthy(); } });
  const gets = (p: Profile, r: RunSummary): string[] => applyRun(p, r).gains.achievements;
  it('the new ones, each at its edge', () => {
    const p = having(1, { achievements: ['firstlight'] }), L = (x: Partial<RunSummary>): string[] => gets(p, lost('mill', 3, 'proper', x)), V = (x: Partial<RunSummary>): string[] => gets(p, won('cove', 2, 'proper', x));
    expect(L({ woken: ['watch'] })).toEqual(['awake']); expect(L({ reactions: 149 })).toEqual([]); expect(L({ reactions: 150 })).toEqual(['partners']); expect([L({ reactKinds: 62 }), L({ reactKinds: 63 })]).toEqual([[], ['sixways']]); expect([L({ kegs: 9 }), L({ kegs: 10 })]).toEqual([[], ['tooclose']]); expect([V({ forms: [1, 2, 1, 0] }), V({ forms: [1, 2, 1, 2] })]).toEqual([[], ['evolved']]); expect(L({ forms: [1, 2, 1, 2] })).toEqual([]);
    expect(V({ byType: { dragon: 1 } })).toContain('dragondown'); expect(L({ byType: { dragon: 1 } })).not.toContain('dragondown'); expect(V({ players: 4 })).toEqual(expect.arrayContaining(['aroundfire', 'company'])); expect(V({ players: 3 })).not.toContain('aroundfire'); expect(V({ ranks: [4, 0, 0, 0] })).toEqual(['forgot']); expect(V({ ranks: [4, 1, 0, 0] })).toEqual([]);
    expect(gets({ ...p, kills: { moth: 300, bats: 199, beetle: 900 }, achievements: [...p.achievements, 'pin5'] }, lost('mill', 3))).not.toContain('grounded'); expect(gets({ ...p, kills: { moth: 300, bats: 199 } }, lost('mill', 3, 'proper', { byType: { wyvern: 1 } }))).toContain('grounded'); expect(gets({ ...p, woken: TOWER_IDS.slice(0, 9) }, lost('mill', 3, 'proper', { woken: [TOWER_IDS[9]] }))).toEqual(expect.arrayContaining(['awake', 'awake10']));
    expect(gets({ ...p, heroXp: { saga: 1740 } }, lost('mill', 3))).not.toContain('hero10'); expect(gets({ ...p, heroXp: { saga: 2115 } }, lost('mill', 3))).toContain('hero10'); expect(gets({ ...p, learned: TOWER_IDS.filter((t) => !STARTERS.includes(t)).slice(0, 19) as TowerId[] }, lost('mill', 3))).toEqual(['learn12']);
    expect(gets(having(5, { achievements: ['firstlight', 'shelf1'] }, { proper: 3 }), won('temple', 3))).toContain('spotless6'); expect(gets(having(5, { achievements: ['firstlight', 'shelf1'] }, { calm: 3, proper: 2 }), won('temple', 3))).not.toContain('spotless6'); expect(gets(having(5, {}, { infestation: 1 }), won('temple', 1, 'infestation'))).toContain('invasion6');
  });
  it('who has one keeps it, also when it has become harder', () => { const held = ['fourfigures', 'pinall', 'evolved', 'partners'], p = having(2, { achievements: held }); const q = applyRun(migrateProfile(p as never, 4).profile, lost('cove', 3)).profile; expect(q.achievements).toEqual(expect.arrayContaining(held)); expect(mergeMax(emptyProfile(), q).achievements).toEqual(expect.arrayContaining(held)); });
  it('the bars run from nothing to all', () => { const none = emptyProfile(); for (const a of ACHIEVEMENTS) if (a.progress) { const v = a.progress(none); expect(v, a.id).toBeGreaterThanOrEqual(0); expect(v, a.id).toBeLessThan(1); } });
});

describe('a run that is left and taken up again', () => {
  const R = 'temple:77', rest = (p: Profile): unknown => ({ ...p, paid: 0, levels: Object.fromEntries(Object.entries(p.levels).map(([id, l]) => [id, { ...l, far: 0 }])) });
  it('in however many pieces it comes home, it is what it would have been in one', () => {
    const r = new Rng(12), all = ACHIEVEMENTS.map((a) => a.id);   // everything there is once has been had: what is left is what a run pays
    for (let i = 0; i < 300; i++) {
      const mode = i % 3 ? 'campaign' as const : 'endless' as const, difficulty = (['calm', 'proper', 'infestation'] as const)[i % 4 % 3], since = r.chance(0.3) ? r.int(1, 3) : 0, end = mode === 'endless' ? r.int(4, 40) : r.int(4, 12), won = mode === 'campaign' && end === 12, k = r.next(), p = having(12, { achievements: all, heroXp: { linnea: r.int(0, 900) }, kills: { moth: 9999, beetle: 9999 }, dust: 50, dustAll: 90 }, { calm: 3, proper: 3, infestation: 3 }); p.levels.temple!.best = r.int(0, 2000); p.levels.temple!.endlessWave = r.int(0, 30);
      const at = (wave: number, over = false): RunSummary => run('temple', { run: R, mode, difficulty, since, wave, won: over && won, stars: over && won ? 2 : 0, chests: +(wave > 6), score: wave * 130, time: wave * 40, coins: wave * 100.5, built: wave, early: wave >> 1, freed: wave >> 2, oil: wave * 1.5, players: 3, byType: { moth: wave * 3, beetle: wave * 7 }, forms: [1, 0, 2, 0], woken: wave > 5 ? ['watch'] : [], towersBy: [{ type: 'globe', kills: Math.floor(wave * 2 * k) }] });
      const whole = applyRun(p, at(end, true)); let q = p, sum = 0, home = 0; const stops = [...Array(r.int(1, 5))].map(() => r.int(since + 1, end)).sort((a, b) => a - b); for (const w of stops) { const x = paid(q, at(w)); q = x.q; sum += x.sum; home += x.sum - x.of('warden'); } const last = applyRun(q, at(end, true)); q = last.profile; const why = `${i}: ${mode} ${difficulty} since ${since}, left in ${stops}, ${won ? 'won' : 'lost'} in ${end}`;
      expect(sum + last.gains.dustSum, why).toBe(whole.gains.dustSum); expect((last.gains.dust.find((d) => d.kind === 'before')?.n ?? 0) + home, why).toBe(0); expect(rest(q), why).toEqual(rest(whole.profile)); expect(last.gains.record, why).toBe(whole.gains.record); expect(q.paid).toHaveLength(1);
    }
  });
  it('the same end twice pays once: the host may go in the very second it is won', () => { const w = won('temple', 2, 'proper', { run: R }), a = applyRun(having(6), w), b = paid(a.profile, w); expect(b.sum).toBe(0); expect(b.of('before')).toBe(-dustOf(w)); expect([b.q.runs, b.q.wins, b.q.heroWins.linnea]).toEqual([a.profile.runs, a.profile.wins, a.profile.heroWins.linnea]); });
  it('another seat in the same run is paid from its own first wave, and what the team did is not counted again', () => {
    const a = paid(having(6), lost('temple', 5, 'proper', { run: R, byType: { ant: 50 }, chests: 0 })), b = paid(a.q, lost('temple', 9, 'proper', { run: R, since: 7, byType: { ant: 90 }, chests: 1 })); expect(b.of('before')).toBe(0); expect(b.of('waves')).toBe(Math.round(2 * 1.95) + 1); expect([b.q.runs - a.q.runs, b.q.kills.ant, b.q.heroXp.linnea]).toEqual([0, 90, 70]);
  });
  it('another run is another run, also with the same people on the same island; of the many that are never taken up again only the last are remembered, and a save may hold nonsense there', () => {
    let p = having(6), all = 0; for (let i = 0; i < 20; i++) { const x = paid(p, lost('temple', 5, 'proper', { run: `temple:${i}` })); expect(x.of('before')).toBe(0); expect(x.of('waves')).toBe(10); all += x.sum; p = x.q; } expect(p.dust).toBe(all); expect(p.paid.map((x) => x.run)).toEqual([14, 15, 16, 17, 18, 19].map((i) => `temple:${i}`)); expect(migrateProfile(JSON.parse(JSON.stringify(p)), 4).profile.paid).toEqual(p.paid);
    const junk = [null, 7, { run: 'temple:3' }, { run: 'x', hero: 'saga' }, { run: 'mill:5', hero: 'saga', dust: -4, kills: { ant: 'many', gnome: 3, moth: 2 }, waves: 1e99, won: 'yes' }, { run: 'mill:5', hero: 'saga' }]; expect(migrateProfile({ ...JSON.parse(JSON.stringify(p)), paid: junk }, 4).profile.paid).toEqual([expect.objectContaining({ run: 'mill:5', hero: 'saga', dust: 0, kills: { moth: 2 }, waves: 1e7, won: false, felled: {} })]); expect(migrateProfile({ ...JSON.parse(JSON.stringify(p)), paid: 'x' }, 4).profile.paid).toEqual([]);
  });
  it('a run has a name only when one can come back to it: with friends, and never the day', () => { const two = fakeState(flat({ id: 'cove' }), 2), one = fakeState(flat({ id: 'cove' }), 1); two.seed = one.seed = 5; expect([summarise(two).run, summarise(one).run, summarise({ ...two, mode: 'daily' }).run]).toEqual(['cove:5', undefined, undefined]); two.heroes[1].state = 'gone'; expect(summarise(two).run, 'the friend has left').toBe('cove:5'); });
  it('leaving counts once a wave is cleared, in Endless from the start, and always when it is decided', () => { const s = (phase: GameState['phase'], mode: GameState['mode'], wave: number): boolean => worthBanking({ phase, mode, wave }); expect([s('wave', 'campaign', 1), s('build', 'campaign', 2), s('wave', 'daily', 1), s('wave', 'daily', 2), s('build', 'endless', 1), s('defeat', 'campaign', 1)]).toEqual([false, true, false, true, true, true]); });

  /** three machines in a real room; each does with the run on its table what Game.launch and Game.leave do */
  const room = async (mode: 'endless' | 'campaign', wave: number): Promise<{ A: Pc; B: Pc; C: Pc; run: (ms: number) => Promise<void>; code: string }> => {
    const clock = new ManualClock(), r = new Rng(9), net = new LoopNet(clock, () => r.next(), {}), pcs: Pc[] = [], step = async (ms: number): Promise<void> => { for (const end = clock.now() + ms; clock.now() < end;) { clock.advance(1000 / 60); for (let i = 0; i < 4; i++) await Promise.resolve(); for (const p of pcs) { p.s?.update(1 / 60); p.s?.drainEvents(); } } };
    for (const name of ['A', 'B', 'C']) { const lobby = new NetLobby(net.transport(), { clock, key: name.padEnd(32, '-') }), pc: Pc = { lobby, s: null, p: having(12), got: [], name, bank: () => { const s = pc.s; pc.s = null; if (s && worthBanking(s.state)) { const x = paid(pc.p, summarise(s.state, s.localSlots[0])); pc.p = x.q; pc.got.push(x.of('waves') + x.of('before')); } } }; lobby.onLaunch = (l) => { pc.bank(); clock.after(200, () => { pc.s = l.createSession(testbed); void l.ready().catch(() => undefined); }); }; pcs.push(pc); }
    const [A, B, C] = pcs, made = A.lobby.create({ name: 'A', hero: 'linnea' }); await step(200); const code = await made; for (const p of [B, C]) { void p.lobby.join(code, { name: p.name, hero: 'linnea' }); await step(600); } A.lobby.setLevel('testbed', 'proper', mode); await step(300); B.lobby.setReady(true); C.lobby.setReady(true); await step(300); A.lobby.start(); await step(3000); (A.s as unknown as { sim: { state: GameState } }).sim.state.wave = wave; await step(1500); expect([A, B, C].map((p) => p.s?.state.wave)).toEqual([wave, wave, wave]); return { A, B, C, run: step, code };
  };
  interface Pc { lobby: NetLobby; s: NetSession | null; p: Profile; got: number[]; name: string; bank(): void }
  for (const [mode, wave] of [['campaign', 7], ['endless', 21]] as const) it(`among friends, ${mode}: out and in four times, and then the host goes: every wave is paid once`, async () => {
    const { A, B, C, run: step, code } = await room(mode, wave), full = Math.round(1.2 * (wave - 1)); for (let i = 0; i < 4; i++) { C.lobby.leave(); C.bank(); await step(1500); void C.lobby.join(code, { name: 'C', hero: 'linnea' }); await step(3000); expect(C.s?.state.wave, `back for the ${i + 1}th time`).toBe(wave); }
    expect(C.got).toEqual([full, 0, 0, 0]); A.lobby.handOver(); A.bank(); await step(9000); expect([B.s?.state.wave, C.s?.state.wave]).toEqual([wave, wave]); B.bank(); C.bank(); expect(B.got.reduce((a, b) => a + b, 0)).toBe(full); expect(C.got.reduce((a, b) => a + b, 0)).toBe(full); expect([B.p.runs, C.p.runs]).toEqual([10, 10]); expect(C.p.heroXp).toEqual(B.p.heroXp); expect(C.p.wavesCleared).toBe(wave - 1);
  }, 60000);
});
