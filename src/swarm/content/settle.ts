/** What a night gives. STAND-IN by the lead; owned by `core`. */
import type { NightReport, Settle } from './profile';
export const settle: Settle = (p, s, slot) => {
  const me = s.heroes[slot], won = s.phase === 'victory', gold = Math.round(me.gold * me.stats.greed); const report: NightReport = { stage: s.stage, night: s.night, mode: s.mode, won, time: s.time, score: s.score, hero: me.hero, gold, mastery: { before: 0, after: 0, xp: 0 }, errands: [], unlocked: [], best: false };
  return { profile: { ...p, gold: p.gold + gold, earned: p.earned + gold, runs: p.runs + 1, dawns: p.dawns + (won ? 1 : 0), time: p.time + s.time }, report };
};
