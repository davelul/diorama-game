/** What is said after a run, and what one is offered next (docs/round4/growth.md 10.2, 10.3): the large plate never promises more than the page behind it keeps. And the books: a picture for every blessing and every feat, seven plates on how to play. The chest: it comes down and stays down. */
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, applyRun, buyStep, buyTower, CABINET, CHARM_IDS, CHARMS, emptyProfile, enemiesBuilt, ENEMIES, HEROES, KIN, masteryLevel, opens, stepPrice, stepsIn, summarise, towerPrice, TOWERS, unlockedTowers, wavesOf, type Profile, type RunGains, type RunSummary } from '@/content';
import type { TowerId } from '@/sim/types';
import { fakeState } from '@/ui/fake';
import { art as cards } from '@/ui/icons/cards';
import { hasUiIcon } from '@/ui/icons';
import { THING_KEYS } from '@/ui/icons-things';
import { bestAt, dustLines, lifted, plates, type Plate } from '@/ui/screens/plates';
import { S } from '@/ui/strings';
import { blessHue, link } from '@/ui/charm-links';
import { chestFall, chestLid, chestParts } from '@/view/growth';
import { flat } from './sim-util';

const saved = (n: number, x: Partial<Profile> = {}): Profile => ({ ...emptyProfile(), gen: 4, runs: n, levels: Object.fromEntries(CABINET.slice(0, n).map((id) => [id, { stars: { proper: 1 }, endlessWave: 0, endlessScore: 0, best: 0 }])), ...x });
const run = (x: Partial<RunSummary> = {}): RunSummary => { const s = fakeState(flat()); s.levelId = 'cove'; s.phase = 'victory'; s.wave = s.waves; s.stars = 2; return { ...summarise(s), ...x }; };
const quiet = (after: Profile): Pick<RunGains, 'heroes' | 'xp'> => ({ heroes: [], xp: { hero: 'linnea', before: 0, after: after.heroXp.linnea ?? 0 } }), of = (after: Profile, before: Profile = after): Plate[] => plates(before, after, quiet(after));
const full = (s: { text: { en: string; no: string }; vars?: Record<string, unknown> }): string[] => (['en', 'no'] as const).map((k) => s.text[k].replace(/\{(\w+)\}/g, (_, v: string) => { const x = s.vars?.[v]; if (x === undefined || x === '') throw new Error(`${s.text.en}: ${v} is missing`); return typeof x === 'object' ? (x as Record<string, string>)[k] : String(x); }));

describe('the plate after a run', () => {
  it('comes in the order of the book: who has come, what has opened, a tower, a star, a talent, a step, what is being saved for', () => {
    const after = saved(3, { dust: 5000, runs: 3, heroXp: { linnea: 1e5 }, goal: 't:titan' }), all = plates(saved(3, { runs: 3 }), after, { heroes: ['saga'], xp: { hero: 'linnea', before: 0, after: 1e5 } }), kind = all.map((p) => p.about);
    expect(kind[0]).toBe('saga'); const at = (x: string | RegExp): number => kind.findIndex((k) => (typeof x === 'string' ? k === x : x.test(k))), order = [at('saga'), at(/^t:/), at('stars'), at('talent'), at(/^m:/)].filter((i) => i >= 0);
    expect(order.length).toBe(5); expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it('says the price that is taken, and only what can be paid', () => {
    for (let n = 0; n <= 12; n++) for (const dust of [0, 79, 80, 200, 400, 900, 3000, 20000]) {
      const p = saved(n, { dust, dustAll: dust }); for (const q of of(p)) {
        if (q.about.startsWith('t:')) { const t = q.about.slice(2) as TowerId; if (q.p !== undefined) continue; expect(q.cost).toBe(towerPrice(t)); const b = buyTower(p, t); expect(b, `${t} for ${dust}`).not.toBeNull(); expect(p.dust - b!.dust).toBe(q.cost); }
        if (q.about.startsWith('m:')) { const t = q.about.slice(2) as TowerId; expect(unlockedTowers(p)).toContain(t); expect(q.cost).toBe(stepPrice(t, stepsIn(p, t) + 1)); const b = buyStep(p, t); expect(b, `${t} for ${dust}`).not.toBeNull(); expect(p.dust - b!.dust).toBe(q.cost); }
      }
    }
  });
  it('has nothing to say to somebody with empty pockets, and then the page says so itself', () => { const p = saved(1, { runs: 1 }); expect(of(p).filter((x) => x.cost !== undefined && x.p === undefined)).toEqual([]); });
  it('tells how far it is to what is being saved for', () => {
    const price = towerPrice('titan'), p = saved(6, { dust: Math.floor(price / 2), goal: 't:titan' }), g = of(p).find((x) => x.p !== undefined); if (!g) return; expect(g.p).toBeGreaterThan(0.4); expect(g.p).toBeLessThan(0.6); expect(full(g)[0]).toContain(TOWERS.titan.name.en);
  });
  it('has a sentence without gaps in both languages for everything it can show', () => {
    for (let n = 0; n <= 12; n += 3) for (const dust of [80, 900, 20000]) for (const q of plates(saved(0), saved(n, { dust, heroXp: { linnea: 1e5 } }), { heroes: ['saga'], xp: { hero: 'linnea', before: 0, after: 1e5 } })) for (const x of full(q)) expect(x.length, q.about).toBeGreaterThan(6);
  });
});

describe('the lines of stardust', () => {
  const cases: [string, Profile, RunSummary][] = [['the first run, lost in wave four', saved(0), run({ won: false, wave: 4, stars: 0 })], ['the first run, won', saved(0), run()], ['won again', saved(1), run()], ['on Full Invasion', saved(4), run({ difficulty: 'infestation', levelId: 'stave' })], ['on Calm', saved(2), run({ difficulty: 'calm' })], ['a long night of Endless', saved(5), run({ mode: 'endless', won: false, wave: 27, chests: 4 })], ['given up at once', saved(1), run({ won: false, wave: 1, stars: 0 })]];
  it.each(cases)('%s: they add up to what is paid, and each of them can be read', (_, p, r) => {
    const { profile, gains } = applyRun(p, r), lines = dustLines(gains, wavesOf(r)); expect(lines.reduce((n, x) => n + x.n, 0)).toBe(gains.dustSum); expect(profile.dust - p.dust).toBe(gains.dustSum); for (const x of lines) { expect(x.n).not.toBe(0); for (const s of full(x)) expect(s.length).toBeGreaterThan(2); }
    const first = lines.findIndex((x) => x.once); if (first >= 0) expect(lines.slice(first).every((x) => x.once)).toBe(true);
  });
  it('names the island that has come out of the clouds', () => { const { gains } = applyRun(saved(0), run()); expect(lifted(gains)).toBe(gains.levels[0]); });
});

describe('what each was best at', () => {
  const x = (id: number, damage: number, kills: number, built: number, coins: number, freed: number): Parameters<typeof bestAt>[0][number] => ({ id, damage, kills, built, coins, freed });
  it('gives everybody one thing, and no two the same', () => { const b = bestAt([x(0, 900, 90, 2, 100, 0), x(1, 500, 80, 9, 120, 0), x(2, 300, 20, 1, 400, 3)]); expect(b.size).toBe(3); expect(new Set(b.values()).size).toBe(3); expect(b.get(1)).toBe('built'); });
  it('has a kind word for whoever led in nothing', () => { const b = bestAt([x(0, 900, 90, 9, 400, 3), x(1, 1, 0, 0, 0, 0)]); expect(b.get(1)).toBe('here'); expect(S.result.best.here.en.length).toBeGreaterThan(3); });
});

describe('the books', () => {
  it('have a picture of its own for every blessing and every feat', () => { expect(CHARM_IDS.filter((id) => !(CHARMS[id].icon in cards))).toEqual([]); expect(ACHIEVEMENTS.filter((a) => a.icon !== 'tower' && !THING_KEYS.includes(a.icon) && !hasUiIcon(a.icon)).map((a) => a.id)).toEqual([]); });
  it('give every blessing a light, and say the same about a pair from both sides', () => { for (const id of CHARM_IDS) expect(blessHue(id), id).toMatch(/^#[0-9a-f]{6}$/i); for (const a of CHARM_IDS) for (const b of CHARM_IDS) if (a < b && link(a, b)) expect(link(b, a), `${b} with ${a}`).toBeTruthy(); });
  it('put every monster into a family that has a name', () => { for (const e of enemiesBuilt()) expect(KIN[ENEMIES[e].kin].name.no.length, e).toBeGreaterThan(3); });
  it('show on seven plates how one plays', () => { expect(S.how.steps).toHaveLength(7); });
  it('open the feats after the first run', () => { expect(opens(saved(0)).feats).toBe(false); expect(opens(saved(0, { runs: 1 })).feats).toBe(true); });
  it('know the levels of a Warden', () => { expect(masteryLevel(0)).toBe(1); expect(Object.keys(HEROES).length).toBe(10); });
});

describe('the chest', () => {
  it('comes up out of the boss, falls, bounces once and a little, and then lies still', () => { const h = Array.from({ length: 200 }, (_, i) => chestFall(i / 100)); expect(h[0]).toBeGreaterThan(1); expect(Math.min(...h)).toBeGreaterThanOrEqual(0); expect(Math.max(...h)).toBeGreaterThan(h[0]); expect(h.slice(110).every((x) => x === 0)).toBe(true); const first = h.findIndex((x, i) => i > 5 && x < 0.06); expect(Math.max(...h.slice(first))).toBeGreaterThan(0.3); });
  it('has a lid that stays shut until it opens, is up in .18 s and stays up', () => { expect(chestLid(-1)).toBe(0); expect(chestLid(0)).toBe(0); expect(chestLid(0.18)).toBeGreaterThan(1.9); expect(chestLid(3)).toBeCloseTo(1.85, 2); });
  it('is .9 wide, stands on the ground and costs next to nothing', () => {
    const [box, lid] = chestParts(); let tris = 0; for (const g of [box, lid]) { g.computeBoundingBox(); tris += g.index!.count / 3; } const b = box.boundingBox!;
    expect(b.max.x - b.min.x).toBeGreaterThan(0.88); expect(b.max.x - b.min.x).toBeLessThan(1); expect(b.min.y).toBeCloseTo(0, 2); expect(b.max.y).toBeLessThan(0.5); expect(tris).toBeLessThan(560); expect(chestParts()[0]).toBe(box);
  });
});
