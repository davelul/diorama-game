/** Stardust: what a run pays, what it buys, and how a Warden's own experience turns into levels. Numbers of docs/round4/growth.md 5, 6, 8.6 and 9. */
import type { TowerId } from '@/sim/types';
import type { RunSummary } from './progress';
import { CAMPAIGN, type CampaignEntry } from './rosters';
import { TOWERS } from './towers';

export const DUST = {
  /** for a wave: on the first island, and more for each place further out */ v0: 1.2, v1: 0.15,
  win: 10, star: 2, /** chest of a small boss */ mini: 3, /** the last boss's chest goes home with you */ final: 5,
  /** once for a lost run that got far on an island not yet saved */ far: 10, /** first run of the day, first win of the week */ daily: 40, weekly: 120,
  /** a page in the bestiary */ page: 10, /** every other level of a Warden */ level: 15,
  diff: { calm: 0.75, proper: 1, infestation: 1.4 }, /** first win; a harder one pays the easier ones with it, see firstsOf */ first: { calm: 30, proper: 60, infestation: 90 },
  /** the least a run is worth, as long as two waves were cleared */ least: 5,
};
/** The key under which the Island of the week is kept beside the days: `2027-W01`. */
export const isWeek = (date: string): boolean => /^\d{4}-W\d\d$/.test(date);
/** On which numbers a run was played: the day is always as Proper, the week as Full Invasion. */
const termsOf = (r: RunSummary): keyof typeof DUST.diff => (r.mode !== 'daily' ? r.difficulty : r.date && isWeek(r.date) ? 'infestation' : 'proper');
/** Waves cleared while this player was there. */
export const wavesOf = (r: Pick<RunSummary, 'wave' | 'won' | 'since'>): number => Math.max(0, r.wave - (r.won ? 0 : 1) - r.since);
/** Chests that fell while this player was there. The run counts them for the team, so a latecomer leaves out the waves before. The last boss's own is not among them, except in Endless, where nobody is the last. */
function chestsOf(r: RunSummary): number {
  if (!r.since && r.mode === 'endless') return r.chests; const c = (CAMPAIGN as Partial<Record<string, CampaignEntry>>)[r.levelId], mini = c?.roster.miniboss?.wave, W = r.waves ?? c?.waveCount ?? 0; if (!c || !mini || !W) return r.chests;
  let before = 0, n = 0; for (let w = 1; w <= r.wave; w++) { const k = ((w - 1) % W) + 1; if (k === mini || (k === W && r.mode === 'endless')) { if (w > r.since) n++; else before++; } } return Math.max(0, Math.min(r.chests - before, n));
}
const near = (v: number): number => Math.round(v + 1e-9);   // 16.5 that has become 16.499…
export interface RunPay { waves: number; won: number; stars: number; chests: number; /** what the difficulty adds or takes; the five always make up `run` */ diff: number; run: number }
/** What a finished run pays this player, without what is paid only once. */
export function runPay(r: RunSummary): RunPay {
  const cleared = wavesOf(r), terms = termsOf(r), won = r.won && r.mode !== 'endless', waves = (DUST.v0 + DUST.v1 * (Math.max(1, r.level) - 1)) * cleared;
  const o: RunPay = { waves: near(waves), won: won ? DUST.win + Math.max(1, r.level) : 0, stars: r.mode === 'campaign' ? DUST.star * r.stars : 0, chests: DUST.mini * chestsOf(r) + (won ? DUST.final : 0), diff: 0, run: 0 };
  if (cleared < 2 && !won) return { waves: 0, won: 0, stars: 0, chests: 0, diff: 0, run: 0 };
  const rest = o.won + o.stars + o.chests; o.run = near((waves + rest) * DUST.diff[terms]); if (o.run < DUST.least) return { ...o, run: DUST.least, waves: DUST.least - rest };   // the floor is no matter of difficulty
  o.diff = o.run - o.waves - rest; return o;
}
export const dustOf = (r: RunSummary): number => runPay(r).run;
/** All there is for first wins on an island whose hardest win is this one. */
export const firstsOf = (stars: { calm?: number; proper?: number; infestation?: number } | undefined): number => { const f = DUST.first; return !stars ? 0 : stars.infestation ? f.calm + f.proper + f.infestation : stars.proper ? f.calm + f.proper : stars.calm ? f.calm : 0; };

/** What a run teaches the Warden who was played. */
export function runXp(r: RunSummary): number {
  const waves = 10 * wavesOf(r); if (r.mode === 'endless') return Math.min(400, waves);
  return near((waves + (r.won ? 30 + 5 * (r.mode === 'campaign' ? r.stars : 0) : 0)) * { calm: 0.8, proper: 1, infestation: 1.25 }[termsOf(r)]);
}
/** From level n of a Warden's mastery to n + 1, n = 1..19. */
export const masteryNeed = (n: number): number => 60 + 35 * n;
export const masteryLevel = (xp: number): number => { let n = 1, left = xp; while (n < 20 && left >= masteryNeed(n)) left -= masteryNeed(n++); return n; };
/** how many of the five choices of a talent are open */
export const talentsFor = (level: number): number => Math.min(5, Math.floor(level / 4));
/** Levels 3, 5 … 19 pay; which of them lie between two amounts of experience. */
export const payLevels = (before: number, after: number): number[] => { const out: number[] = []; for (let n = masteryLevel(before) + 1, to = masteryLevel(after); n <= to; n++) if (n % 2 && n > 1) out.push(n); return out; };

/** By the shelf in the Armoury (TowerDef.tier): islands saved before it opens, what a tower there costs, and its five steps. */
export const TIER_AFTER = [0, 0, 1, 3, 5] as const;
const LEARN = [0, 80, 120, 160, 200], STEPS = [[40, 50, 30, 50, 70], [40, 50, 30, 50, 70], [50, 60, 35, 60, 75], [55, 65, 40, 65, 95], [65, 75, 45, 75, 100]];
/** to learn a tower; nothing for the four everybody has */
export const towerPrice = (t: TowerId): number => LEARN[TOWERS[t].tier];
/** for step 1..5 in one that is learned. The Ballista has its first from the start. */
export const stepPrice = (t: TowerId, step: number): number => (t === 'watch' && step === 1 ? 0 : STEPS[TOWERS[t].tier][step - 1] ?? 0);

/** The Constellations in the order that is good for most people: what the button Suggest lights, and what the test profiles are cut from. All 108 stars. */
export const SUGGEST: readonly string[] = [
  'crown1', 'ship1', 'bow1', 'crown2', 'ship2', 'owl1', 'hammer1', 'hammer2', 'owl2', 'owl4', 'flame1', 'flame4', 'bow2', 'bow4', 'bow7', 'crown4', 'crown7', 'hammer3', 'hammer5', 'hammer6', 'wolf1',
  'wolf3', 'wolf4', 'wolf6', 'flame5', 'ship5', 'owl5', 'bow3', 'bow5', 'crown3', 'crown5', 'flame2', 'flame3', 'hammer4', 'owl3', 'ship3', 'ship4', 'wolf2',
];
