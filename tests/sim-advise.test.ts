/** What is left after a defeat: a tower early, a star on account, and three sentences worth reading. */
import { describe, expect, it } from 'vitest';
import { advise, type Advice } from '@/content/advise';
import { ENEMIES } from '@/content/enemies';
import { applyRun, benchStars, emptyProfile, FAR, starsLeft, totalStars, unlockedTowers, type Profile, type RunSummary } from '@/content/progress';
import { towersBuilt } from '@/content/towers';
import { TOWER_AFTER, towersAfter } from '@/content/progress';
import type { EnemyId, GameState, LevelId, TowerId } from '@/sim/types';
import { flat, Rig } from './sim-util';

const run = (levelId: LevelId, wave: number, won = false, stars = 0): RunSummary => ({ levelId, difficulty: 'proper', mode: 'campaign', won, stars, score: 1000, wave, waves: 12, time: 600, hero: 'linnea', players: 1, byType: {}, coins: 0, built: 3, early: 0, freed: 0, oil: 0, charms: [], towers: [], mutators: [], elites: 0, bosses: 0, kills: 0, perfect: 0, mechs: 0, sold: 0, stolen: 0, lampLevel: 0, lampDmg: 100, lampHp: 0, goldLeft: 0, level: 1, flared: false, heroDamage: 1, towerDamage: 1 } as unknown as RunSummary);
const cleared = (n: number): Profile => { const p = emptyProfile(); (['cove', 'mill', 'stave', 'aurora', 'garden', 'temple'] as LevelId[]).slice(0, n).forEach((id) => { p.levels[id] = { stars: { proper: 2 }, endlessWave: 0, endlessScore: 0, best: 1 }; }); return p; };

describe('a defeat that got far', () => {
  it('brings the next tower and a star on account, once', () => {
    const p = cleared(2); const near = applyRun(p, run('stave', 1 + Math.ceil(12 * FAR))); expect(near.gains.towers).toEqual(['moneybox']); expect(near.gains.lent).toBe(1); expect(starsLeft(near.profile)).toBe(5); expect(totalStars(near.profile)).toBe(4);
    const twice = applyRun(near.profile, run('stave', 12)); expect(twice.gains.towers).toEqual([]); expect(twice.gains.lent).toBe(0); expect(benchStars(twice.profile)).toBe(5);
    const won = applyRun(twice.profile, run('stave', 12, true, 1)); expect(benchStars(won.profile)).toBe(5); expect(totalStars(won.profile)).toBe(5); expect(unlockedTowers(won.profile)).toEqual(towersAfter(3));
  });
  it('an early one brings nothing but advice', () => { const { profile, gains } = applyRun(cleared(2), run('stave', 4)); expect(gains.lent).toBe(0); expect(gains.towers).toEqual([]); expect(benchStars(profile)).toBe(4); });
  it('what is already won lends nothing', () => { expect(applyRun(cleared(2), run('cove', 12)).gains.lent).toBe(0); });
});

describe('advise', { timeout: 30000 }, () => {
  const blank = new Rig(flat()).s;
  const lost = (by: Partial<Record<EnemyId, number>>, f: (s: GameState) => void = () => undefined): GameState => { const s = structuredClone(blank); s.phase = 'defeat'; s.wave = 7; s.waves = 12; s.gold = 0; s.stats.lampBy = by; s.unlocked = towersAfter(2); f(s); return s; };
  const fits = (a: Advice[]): void => { for (const x of a) for (const k of ['en', 'no'] as const) { expect(x.text[k].length, x.text[k]).toBeLessThanOrEqual(112); expect(x.text[k]).toMatch(/[.]$/); expect(x.text[k]).not.toMatch(/[{}!\n]|undefined|NaN/); } };
  it('has two or three finished sentences for every pest and every stage of the cabinet', () => {
    for (const e of Object.keys(ENEMIES) as EnemyId[]) for (let n = 0; n <= 8; n++) { const p = cleared(Math.min(6, n)); const a = advise(lost({ [e]: 40, ant: 10 }, (s) => { s.unlocked = towersAfter(n); s.gold = n * 40; }), p, flat()); fits(a); expect(a.length).toBeGreaterThanOrEqual(2); expect(a.length).toBeLessThanOrEqual(3); expect(a[0].enemy).toBe(e); }
  });
  it('names a tower that has just come out of the drawer before one that was there all along', () => {
    const p = applyRun(cleared(1), run('mill', 11)).profile; expect(unlockedTowers(p)).toContain('lavender'); const a = advise(lost({ pillbug: 50 }, (s) => { s.unlocked = towersAfter(1); }), p); expect(a[1].tower).toBe('lavender'); expect(a[1].text.no).toContain('ute av skuffen');
    expect(advise(lost({ pillbug: 50 }), cleared(2))[1].tower).toBe('lavender');
  });
  it('never recommends what cannot be had, now or next', () => {
    for (const e of Object.keys(ENEMIES) as EnemyId[]) for (let n = 0; n < 6; n++) { const a = advise(lost({ [e]: 40 }, (s) => { s.unlocked = towersAfter(n); }), cleared(n)); const next = Math.min(...towersBuilt().map((t) => TOWER_AFTER[t]!).filter((u) => u > n)); for (const x of a) if (x.tower) expect(TOWER_AFTER[x.tower], `${e} ${n} ${x.tower}`).toBeLessThanOrEqual(next); }
  });
  it('suggests another figure to somebody who is alone, when there is one who would mind less', () => { const s = lost({ moth: 30 }, (q) => { q.heroes[0].hero = 'saga'; }), p = cleared(0); const seen = (): (string | undefined)[] => [1, 2, 3, 4, 5, 6].flatMap((seed) => { s.seed = seed; return advise(s, p).map((a) => a.hero); }); expect(seen()).toContain('linnea'); s.heroes[0].hero = 'linnea'; expect(seen().some(Boolean)).toBe(false); });
  it('sees coins in the purse, and has nothing to say after a victory', () => { const s = lost({ ant: 10 }); s.gold = 400; expect(advise(s, cleared(2)).some((a) => a.text.en.includes('400 coins'))).toBe(true); s.phase = 'victory'; expect(advise(s, cleared(2))).toEqual([]); });
});
