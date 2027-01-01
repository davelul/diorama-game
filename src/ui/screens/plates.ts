/** What somebody could do now that a run is over (docs/round4/growth.md 10.2, 3): all of it, the most welcome first. The result page shows the first as its one large plate and folds the rest away. No DOM here, so that it can be tested. */
import type { L } from '@/core/i18n';
import type { EnemyId, Hero, HeroId, LevelId, TowerId } from '@/sim/types';
import { ACHIEVEMENTS, ENEMIES, goalOf, goalPrice, HEROES, knowsTower, masteryLevel, opened, opens, starsLeft, stepPrice, stepsIn, talentsFor, towerOpen, towerPrice, TOWERS, towersBuilt, unlockedTowers, type Page, type Profile, type RunGains } from '@/content';
import { S } from '../strings';

export type Vars = Record<string, string | number | L>;
export interface Said { text: L; vars?: Vars }
export type Sign = { hero: HeroId } | { tower: TowerId } | { icon: 'cabinet' | 'hand' | 'calendar' | 'trophy' | 'hammer' | 'starSolid' };
export interface Plate extends Said {
  /** a page of screens/index.ts; `daily` and `weekly` have none of their own */ page: string; /** small, above the line: where it leads */ over: L; sign: Sign;
  /** in stardust; what it says must be what the page takes */ cost?: number; /** 0..1, for what is being saved for */ p?: number; /** what it is about, for tests */ about: string;
}
const PAGE: Record<Page, { over: L; sign: Sign }> = {
  armoury: { over: S.menu.armoury, sign: { icon: 'hammer' } }, hand: { over: S.hand.title, sign: { icon: 'hand' } }, sky: { over: S.menu.bench, sign: { icon: 'starSolid' } },
  daily: { over: S.menu.daily, sign: { icon: 'calendar' } }, weekly: { over: S.menu.weekly, sign: { icon: 'calendar' } }, feats: { over: S.menu.badges, sign: { icon: 'trophy' } },
};
const talents = (p: Profile, h: HeroId): number => talentsFor(masteryLevel(p.heroXp[h] ?? 0)) - (p.talents[h]?.length ?? 0);

export function plates(before: Profile, after: Profile, gains: Pick<RunGains, 'heroes' | 'xp'>): Plate[] {
  const W = S.result.step, out: Plate[] = [], built = towersBuilt(), { dust } = after, hand = { over: S.menu.armoury };
  for (const h of gains.heroes) out.push({ page: 'hero', over: W.heroSub, sign: { hero: h }, text: W.hero, vars: { name: HEROES[h].name }, about: h });
  for (const k of opened(before, after)) out.push({ page: k, ...PAGE[k], text: W[k], about: k });
  const pin = after.goal, may = (t: TowerId): boolean => built.includes(t) && !knowsTower(after, t) && towerOpen(after, t) && towerPrice(t) <= dust, cheap = built.filter(may).sort((a, b) => towerPrice(a) - towerPrice(b))[0], t = pin.startsWith('t:') && may(pin.slice(2) as TowerId) ? (pin.slice(2) as TowerId) : cheap;
  if (t) out.push({ page: 'armoury', ...hand, sign: { tower: t }, text: W.tower, vars: { name: TOWERS[t].name }, cost: towerPrice(t), about: `t:${t}` });
  const stars = starsLeft(after); if (stars > 0 && opens(after).sky && !out.some((x) => x.about === 'sky')) out.push({ page: 'sky', ...PAGE.sky, text: stars === 1 ? W.star : W.stars, vars: { n: stars }, about: 'stars' });
  const who = gains.xp.hero; if (talents(after, who) > 0) out.push({ page: 'hero', over: HEROES[who].name, sign: { hero: who }, text: W.talent, vars: { name: HEROES[who].name }, about: 'talent' });
  const price = (x: TowerId): number => stepPrice(x, stepsIn(after, x) + 1), can = (x: TowerId): boolean => stepsIn(after, x) < 5 && price(x) <= dust && unlockedTowers(after).includes(x), first = unlockedTowers(after).filter(can).sort((a, b) => price(a) - price(b) || stepsIn(after, a) - stepsIn(after, b))[0], m = pin.startsWith('m:') && can(pin.slice(2) as TowerId) ? (pin.slice(2) as TowerId) : first;
  if (m) { const n = stepsIn(after, m); out.push({ page: 'armoury', ...hand, sign: { tower: m }, text: n ? W.stepName : W.wake, vars: { name: TOWERS[m].name, step: S.armoury.names[n] }, cost: price(m), about: `m:${m}` }); }
  const goal = goalOf(after), cost = goal ? goalPrice(after, goal) : 0; if (goal && cost > dust) { const id = goal.slice(2), h = goal.startsWith('h:'); out.push({ page: h ? 'hero' : 'armoury', over: W.goalSub, sign: h ? { hero: id as HeroId } : { tower: id as TowerId }, text: W.goal, vars: { name: (h ? HEROES[id as HeroId] : TOWERS[id as TowerId]).name, n: cost - dust }, cost, p: dust / cost, about: goal }); }
  return out;
}

/** The lines of stardust: first what the run is worth, below it, in gold, what comes only once. */
export interface DustLine extends Said { n: number; once: boolean }
export function dustLines(g: Pick<RunGains, 'dust'>, cleared = 0): DustLine[] {
  const D = S.result.dust, name = (id?: string): L | undefined => (id ? ACHIEVEMENTS.find((a) => a.id === id)?.name ?? ENEMIES[id as EnemyId]?.name ?? HEROES[id as HeroId]?.name : undefined);
  return g.dust.map((d): DustLine => {
    const at = { n: d.n, once: !['waves', 'won', 'stars', 'chests', 'diff', 'before'].includes(d.kind) };
    if (d.kind === 'diff') return { ...at, text: d.n < 0 ? D.calm : D.infestation }; if (d.kind === 'daily') return { ...at, text: d.id?.includes('W') ? D.weekly : D.daily };
    if (d.kind === 'waves') return { ...at, text: cleared === 1 ? D.wave : D.waves, vars: { n: cleared } };
    return { ...at, text: D[d.kind], vars: { name: name(d.id) ?? '', n: d.level ?? '' } };
  });
}
/** What lay in the clouds until now. */
export const lifted = (g: Pick<RunGains, 'levels'>): LevelId | undefined => g.levels[0];

/** What each of a team was best at: everybody the thing they stand out in the most, and nothing twice. */
export type Best = keyof typeof S.result.best;
export function bestAt(team: readonly Pick<Hero, 'id' | 'damage' | 'kills' | 'built' | 'coins' | 'freed'>[]): Map<number, Best> {
  const out = new Map<number, Best>(), all: { id: number; k: Best; lead: number }[] = [];
  for (const k of ['damage', 'kills', 'built', 'coins', 'freed'] as const) { const sum = team.reduce((n, x) => n + x[k], 0), top = [...team].sort((a, b) => b[k] - a[k])[0]; if (sum > 0 && top) all.push({ id: top.id, k, lead: (top[k] * team.length) / sum }); }
  for (const x of all.sort((a, b) => b.lead - a.lead)) if (!out.has(x.id)) out.set(x.id, x.k); for (const x of team) if (!out.has(x.id)) out.set(x.id, 'here'); return out;
}
