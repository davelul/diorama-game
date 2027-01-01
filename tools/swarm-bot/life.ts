/** One player's first evenings: nights, gold, sewing box, errands. Answers: is there something new after every night, and when is the first morning? */
import type { StageDef } from '@/swarm/stages/types';
import type { Skill } from '@/swarm/sim/bot';
import { HERO_IDS } from '@/sim/types';
import { PASSIVE_IDS, STAGE_IDS, WEAPON_IDS, type HeroId, type StageId } from '@/swarm/types';
import { RELIC_IDS } from '@/swarm/content/relics';
import { ERRANDS } from '@/swarm/content/errands';
import { kitOf } from '@/swarm/content/kit';
import { buyMeta, drawerOpen, META, spentMeta } from '@/swarm/content/meta';
import { emptySwarm, type SwarmProfile } from '@/swarm/content/profile';
import { claim, settle } from '@/swarm/content/settle';
import { openFigures, openPassives, openRelics, openStages, openWeapons } from '@/swarm/content/unlocks';
import { play } from './play';

/** what somebody sensible buys next */ const FIRST = ['might', 'stuffing', 'might', 'soles', 'nurse', 'hinges', 'lining', 'filings', 'glasses', 'seams', 'pockets', 'button', 'fourth', 'extra'];
export function shop(p: SwarmProfile): { p: SwarmProfile; bought: string[] } { const bought: string[] = []; for (;;) { let b: SwarmProfile | null = null, id = '', bp = 1e9; for (const d of META) { const n = p.meta[d.id] ?? 0; if (n >= d.max || !drawerOpen(p, d.drawer)) continue; const c = d.cost[n] * (d.id === 'button' && !n ? 0.4 : FIRST.includes(d.id) ? 1 : 1.7); if (d.cost[n] <= p.gold && c < bp) { const q = buyMeta(p, d.id); if (q) { b = q; bp = c; id = d.id; } } } if (!b) return { p, bought }; p = b; bought.push(id); } }
/** `skill` = how good somebody gets: they start as `new`, are `fair` after six nights, and `good` (when asked for) after twenty-five */
export function life(st: Partial<Record<StageId, StageDef>>, skill: Skill, runs: number, from: number, long: boolean): void {
  let p = emptySwarm(), hours = 0, blank = 0, blanks = 0; const tries: Partial<Record<string, number>> = {}, seen = new Set<HeroId>(); const news: number[] = [], way: string[] = [], mark = (what: string, i: number): void => { way.push(`${what} ${i + 1} (${hours.toFixed(1)} h)`); };
  for (let i = 0; i < runs; i++) {
    const now: Skill = skill === 'new' || i < 6 ? 'new' : skill === 'good' && i >= 25 ? 'good' : 'fair', figs = openFigures(p), fresh = figs.find((f) => !seen.has(f) && i > 1), hero = fresh ?? figs[Math.floor(i / 3) % figs.length]; seen.add(hero); const open = openStages(p).filter((id) => st[id]); let stage = open[0], night = 1; const wants = open.map((id) => ({ id, n: Math.min(10, (p.nights[id] ?? 0) + 1) })).sort((a, b) => a.n - b.n || STAGE_IDS.indexOf(b.id) - STAGE_IDS.indexOf(a.id)); for (const w of wants) if ((tries[`${w.id}${w.n}`] ?? 0) < 4 + Math.floor(i / 12) || w === wants[wants.length - 1]) { stage = w.id; night = w.n; break; }
    tries[`${stage}${night}`] = (tries[`${stage}${night}`] ?? 0) + 1; const r = play({ stage: st[stage]!, id: stage, night, seed: from * 1000 + i, heroes: [hero], kits: [kitOf(p, hero)], skill: now, until: 1200 }), s = r.sim.state; if (s.phase !== 'victory' && s.phase !== 'defeat') s.phase = 'defeat';
    const out = settle(p, s, 0), before = spentMeta(out.profile), shopped = shop(out.profile), after = claim(shopped.p); p = after.profile; hours += (s.time + 60) / 3600; for (const u of [...out.report.unlocked, ...after.gifts]) if (u.kind === 'figure' || u.kind === 'stage') mark(u.id, i); if (r.won && (night === 1 || night === 5 || night === 10) && !way.some((w) => w.startsWith(`night ${night} won`))) mark(`night ${night} won`, i); const fresh2 = out.report.unlocked.length + after.gifts.length + (out.report.errands.length ? 1 : 0), any = fresh2 + shopped.bought.length; news.push(any); if (!any) { blank++; blanks++; } else blank = 0; void blank; for (const h of openFigures(p)) if (p.heroes[h]) { const x = p.heroes[h]!; if (!x.trait) x.trait = 1; }
    if (long || i < 40 || i % 10 === 9 || r.won) console.log(`${String(i + 1).padStart(3)} ${hours.toFixed(1).padStart(5)} h  ${stage} ${night} ${hero.padEnd(6)} ${now.padEnd(4)} ${r.won ? 'WON ' : 'lost'} ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')} level ${String(r.level).padStart(2)}  +${String(out.report.gold).padStart(4)} gold (box ${before}→${spentMeta(p)})  ${[...out.report.unlocked, ...after.gifts.filter((g) => g.kind !== 'gold')].map((u) => `${u.kind} ${u.id}`).join(', ') || '-'}${shopped.bought.length ? `  | sewed ${shopped.bought.length}` : ''}`);
  }
  console.log(`\nthe way, in nights (hours at the table): ${way.join(', ')}`); console.log(`after ${runs} nights, ${hours.toFixed(1)} hours: ${p.dawns} mornings, ${p.done.length}/${ERRANDS.length} errands, sewing box ${spentMeta(p)} of ${META.reduce((a, d) => a + d.cost.reduce((x, y) => x + y, 0), 0)} gold (earned ${p.earned}), weapons ${openWeapons(p).length}/${WEAPON_IDS.length}, talismans ${openPassives(p).length}/${PASSIVE_IDS.length}, relics ${openRelics(p).length}/${RELIC_IDS.length}, Wardens ${openFigures(p).length}/${HERO_IDS.length}, islands ${openStages(p).length}/${STAGE_IDS.length}\nnights with nothing new at all: ${blanks} (of the first 25: ${news.slice(0, 25).filter((n) => !n).length})`);
}
