/** What is left after a defeat: a shelf early, a star on account, and three sentences worth reading. */
import { describe, expect, it } from 'vitest';
import { advise, BOSS_TIP, troubleOf, type Advice, type Trouble } from '@/content/advise';
import { ENEMIES } from '@/content/enemies';
import { applyRun, benchStars, emptyProfile, FAR, heroOpen, starsLeft, totalStars, towerOpen, unlockedTowers, type Profile, type RunSummary } from '@/content/progress';
import { reachesAir, TOWERS, towersBuilt } from '@/content/towers';
import { TOWER_IDS, type EnemyId, type GameState, type LevelId, type TowerId } from '@/sim/types';
import { flat, Rig } from './sim-util';

const run = (levelId: LevelId, wave: number, won = false, stars = 0): RunSummary => ({ levelId, difficulty: 'proper', mode: 'campaign', won, stars, score: 1000, wave, waves: 12, time: 600, hero: 'linnea', players: 1, byType: {}, coins: 0, built: 3, early: 0, freed: 0, oil: 0, charms: [], towers: [], mutators: [], elites: 0, bosses: 0, kills: 0, perfect: 0, mechs: 0, sold: 0, stolen: 0, lampLevel: 0, lampDmg: 100, lampHp: 0, goldLeft: 0, level: 1, flared: false, heroDamage: 1, towerDamage: 1, woken: [], reactions: 0, reactKinds: 0, kegs: 0, chests: 0, ranks: [1, 1, 1, 1], forms: [0, 0, 0, 0], since: 0, towersBy: [] } as unknown as RunSummary);
const LEARN: TowerId[] = ['falcon', 'brazier', 'toybox', 'lavender', 'moneybox', 'wind', 'lens', 'leyden', 'musicbox', 'titan'];
/** n islands saved, and about so many towers learned on the way */
const cleared = (n: number): Profile => { const p = emptyProfile(); (['cove', 'mill', 'stave', 'aurora', 'garden', 'temple'] as LevelId[]).slice(0, n).forEach((id) => { p.levels[id] = { stars: { proper: 2 }, endlessWave: 0, endlessScore: 0, best: 1 }; }); p.learned = LEARN.filter((t) => towerOpen(p, t)).slice(0, n); return p; };

describe('a defeat that got far', () => {
  it('opens the next shelf and lends a star, once', () => {
    const p = cleared(2); const near = applyRun(p, run('stave', 1 + Math.ceil(12 * FAR))); expect([towerOpen(p, 'leyden'), towerOpen(near.profile, 'leyden')]).toEqual([false, true]); expect(near.gains.lent).toBe(1); expect(starsLeft(near.profile)).toBe(5); expect(totalStars(near.profile)).toBe(4);
    const twice = applyRun(near.profile, run('stave', 12)); expect(twice.gains.lent).toBe(0); expect(benchStars(twice.profile)).toBe(5);
    const won = applyRun(twice.profile, run('stave', 12, true, 1)); expect(benchStars(won.profile)).toBe(5); expect(totalStars(won.profile)).toBe(5); expect(towerOpen(won.profile, 'leyden')).toBe(true);
  });
  it('an early one brings nothing but advice', () => { const { profile, gains } = applyRun(cleared(2), run('stave', 4)); expect(gains.lent).toBe(0); expect(towerOpen(profile, 'leyden')).toBe(false); expect(benchStars(profile)).toBe(4); });
  it('what is already won lends nothing', () => { expect(applyRun(cleared(2), run('cove', 12)).gains.lent).toBe(0); });
});

describe('advise', { timeout: 30000 }, () => {
  const blank = new Rig(flat()).s, ALL = Object.keys(ENEMIES) as EnemyId[];
  const lost = (by: Partial<Record<EnemyId, number>>, f: (s: GameState) => void = () => undefined, have = unlockedTowers(cleared(2))): GameState => { const s = structuredClone(blank); s.phase = 'defeat'; s.wave = 7; s.waves = 12; s.gold = 0; s.stats.lampBy = by; s.unlocked = have; f(s); return s; };
  const fits = (a: Advice[]): void => { for (const x of a) for (const k of ['en', 'no'] as const) { expect(x.text[k].length, x.text[k]).toBeLessThanOrEqual(128); expect(x.text[k]).toMatch(/[.]$/); expect(x.text[k]).not.toMatch(/[{}!\n]|undefined|NaN/); expect(x.text[k]).not.toMatch(/\b(pest|lamp|drawer|diorama|cabinet|workbench|plot|skadedyr|lampen|skuffen|skapet|arbeidsbenken)\b/i); } };
  /** every seed there is, so that whatever is said now and then is seen as well */
  const all = (s: GameState, p: Profile, def = flat()): Advice[] => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((seed) => { s.seed = seed; return advise(s, p, def); });
  const tower = (type: TowerId, plot = 0, level = 1): GameState['towers'][number] => ({ type, plot, level: level as 1, x: 3, z: 0, branch: '', lent: 0 }) as unknown as GameState['towers'][number];
  it('has two or three finished sentences for all of them, at every step of the way', () => {
    for (const e of ALL) for (let n = 0; n <= 6; n++) { const p = cleared(n); const a = advise(lost({ [e]: 40, ant: 10 }, (s) => { s.gold = n * 40; }, unlockedTowers(p)), p, flat()); fits(a); expect(a.length).toBeGreaterThanOrEqual(2); expect(a.length).toBeLessThanOrEqual(3); expect(a[0].enemy).toBe(e); }
  });
  it('knows eight ways through a row of towers, and somebody for each of them', () => { expect(new Set(ALL.map(troubleOf))).toEqual(new Set<Trouble>(['air', 'shell', 'crowd', 'under', 'jam', 'big', 'front', 'hidden'])); expect(troubleOf('knight')).toBe('front'); expect(troubleOf('shade')).toBe('hidden'); for (const e of ALL) if (ENEMIES[e].boss) expect(BOSS_TIP[e], e).toBeTruthy(); });
  it('names what was in the hand first, then what was left at home, then what stands on an open shelf', () => {
    const p = cleared(3); p.learned = ['lavender']; const say = (have: TowerId[], f?: (s: GameState) => void): Advice => advise(lost({ pillbug: 50 }, f, have), p)[1];
    expect(say(['watch', 'thimble', 'lavender'])).toMatchObject({ tower: 'lavender' }); const home = say(['watch', 'thimble']); expect(home.tower).toBe('lavender'); expect(home.text.no).toContain('igjen hjemme'); p.learned = []; expect(say(['watch', 'thimble']).tower).toBe('thimble');
    const shelf = say(['watch', 'thimble'], (s) => { s.towers = [tower('thimble', 0, 3)]; }); expect(shelf.tower).toBe('lavender'); expect(shelf.text.no).toContain('Våpenkammeret');
    expect(say(['watch', 'thimble'], (s) => { s.towers = [tower('thimble', 0, 1)]; }).text.en).toContain('never got past level 2');
  });
  it('never recommends what cannot be had, or a Warden who is not open', () => {
    for (const e of ALL) for (let n = 0; n < 6; n++) { const p = cleared(n), a = all(lost({ [e]: 40 }, undefined, unlockedTowers(p)), p); for (const x of a) { if (x.tower) expect(unlockedTowers(p).includes(x.tower) || towerOpen(p, x.tower), `${e} ${n} ${x.tower}`).toBe(true); if (x.hero) expect(heroOpen(p, x.hero), `${e} ${x.hero}`).toBe(true); } }
  });
  it('the answer to wings reaches the air, or brings them down', () => { for (const t of TOWER_IDS) if (!TOWERS[t].soon) { const p = cleared(6), a = advise(lost({ bats: 40 }, undefined, [t]), p)[1]; if (a?.tower === t) expect(reachesAir({ type: t, level: 1, branch: '' }) || t === 'wind' || t === 'globe' || t === 'mortar', t).toBe(true); } expect(towersBuilt().length).toBeGreaterThan(9); });
  it('suggests another Warden to somebody who is alone, when one is open who would mind less', () => {
    const p = cleared(0), s = lost({ ant: 30 }), heroes = (): (string | undefined)[] => all(s, p).map((a) => a.hero); s.heroes[0].hero = 'linnea'; const open = heroOpen(p, 'saga'); expect(heroes().includes('saga')).toBe(open); p.bought = ['saga', 'ylva']; expect(heroes()).toContain('saga'); s.heroes[0].hero = 'saga'; expect(heroes().some(Boolean)).toBe(false); s.stats.lampBy = { moth: 30 }; expect(heroes()).toContain('ylva');
  });
  it('says so when nothing reached the air, when doors never turned their back, and when nobody had what a family fears', () => {
    const p = cleared(2), def = flat(), has = (s: GameState, x: string): boolean => all(s, p, def).some((a) => a.text.en.includes(x));
    const air = lost({ moth: 10, ant: 30 }, (s) => { s.towers = [tower('thimble')]; }); expect(has(air, 'could reach the air')).toBe(true); air.towers.push(tower('watch', 1)); expect(has(air, 'could reach the air')).toBe(false); expect(has(lost({ ant: 30 }, (s) => { s.towers = [tower('thimble')]; }), 'could reach the air')).toBe(false);
    const fear = lost({ beetle: 30 }, (s) => { s.towers = [tower('thimble')]; s.heroes[0].hero = 'linnea'; }); expect(has(fear, 'The goblins fear fire')).toBe(true); fear.towers.push(tower('brazier', 1)); expect(has(fear, 'The goblins fear fire')).toBe(false);
    const bent = { ...flat(), paths: [{ pts: [[-20, 0], [0, 0], [0, 20]] as [number, number][], width: 2 }], plots: [{ x: -12, z: 3, kind: 'std' as const }, { x: 3, z: 14, kind: 'std' as const }] }, doors = lost({ knight: 5 * ENEMIES.knight.lamp }, (s) => { s.towers = [tower('watch', 0)]; }); const seen = (): boolean => [0, 1, 2, 3, 4, 5].some((seed) => { doors.seed = seed; return advise(doors, p, bent).some((a) => a.text.en.includes('showed you their backs')); }); expect(seen()).toBe(true); doors.towers = [tower('watch', 1)]; expect(seen()).toBe(false);
  });
  it('sees coins in the purse, and has nothing to say after a victory', () => { const s = lost({ ant: 10 }); s.gold = 400; expect(all(s, cleared(2)).some((a) => a.text.en.includes('400 coins'))).toBe(true); s.phase = 'victory'; expect(advise(s, cleared(2))).toEqual([]); });
});
