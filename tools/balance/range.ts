/**
 * Firing range: equal gold spent on one kind of tower, no hero, five kinds of traffic.
 * Prints the pest-health multiplier at which the board still stops 85 % of the traffic. Higher = stronger. Run: node tools/balance.mjs --range [--gold 1600]
 */
import { TOWERS, towersBuilt, upgradeListCost } from '@/content/towers';
import { ENEMIES } from '@/content/enemies';
import { player } from '@/sim/setup';
import { Sim } from '@/sim/sim';
import type { WaveGroup } from '@/levels/types';
import type { Branch, TowerId } from '@/sim/types';
import { standIn } from './layouts';

const g = (enemy: WaveGroup['enemy'], count: number, every: number, at: number): WaveGroup => ({ enemy, count, every, at, path: 0 });
export const TRAFFIC: Record<string, WaveGroup[]> = {
  mixed: [g('beetle', 16, 0.6, 0), g('silverfish', 20, 0.2, 5), g('dustbunny', 9, 0.8, 9), g('ant', 20, 0.26, 14), g('larva', 7, 0.8, 18), g('pillbug', 7, 0.9, 21)],
  swarm: [g('silverfish', 40, 0.16, 0), g('ant', 40, 0.2, 7), g('silverfish', 40, 0.16, 15), g('ant', 30, 0.2, 21)],
  armour: [g('pillbug', 14, 0.7, 0), g('stag', 2, 2, 6), g('pillbug', 12, 0.7, 12), g('stag', 2, 2, 18)],
  air: [g('moth', 12, 0.4, 0), g('moth', 12, 0.4, 7), g('hornet', 6, 0.8, 13)],
  boss: [g('spider', 1, 1, 0)],
};
export function strength(build: { t: TowerId; b: Branch; n: number }[], traffic: string, max = 4): number {
  const base = standIn('cove', 1); let lo = 0.05, hi = 60; const stops = (k: number): boolean => {
    const def = { ...base, waves: [TRAFFIC[traffic].map((q) => ({ ...q, hp: k }))], waveCount: 1, mechs: [] }; const sim = new Sim({ levelId: 'cove', mode: 'campaign', difficulty: 'proper', seed: 5, mutators: [], players: [player({ playerId: 'x', name: 'x', hero: 'linnea', color: 0 })] }, def); const s = sim.state;
    sim.step([], [{ slot: 0, cmd: { t: 'cheat', what: 'gold', v: 99999 } }]); let p = 0, pp = def.plots.findIndex((q) => q.kind === 'path'); const cmds = []; for (const b of build) for (let i = 0; i < b.n; i++) { const plot = b.t === 'pins' ? pp++ : p++; if (!def.plots[plot]) continue; cmds.push({ slot: 0, cmd: { t: 'build' as const, plot, tower: b.t } }); for (let l = 1; l < max; l++) cmds.push({ slot: 0, cmd: { t: 'upgrade' as const, plot, branch: l === 3 ? b.b : undefined } }); } sim.step([], cmds); s.gold = 0; sim.removePlayer(0); s.day = 0.35;
    for (let i = 0; i < 200; i++) sim.step([], []); sim.step([], [{ slot: 0, cmd: { t: 'cheat', what: 'start' } }]); s.buildT = 0; let total = 0, out = 0; const seen = new Set<number>(); s.lampHp = s.lampMaxHp = 1e9; let n = 0;
    while (n++ < 6000 && s.phase !== 'victory') { for (const e of sim.step([], [])) if (e.e === 'spawn' && !['dustling', 'spiderling'].includes(e.type)) total += ENEMIES[e.type].cost; for (const m of sim.w.mobs) if (m.mode === 'lamp' && !seen.has(m.e.id)) { seen.add(m.e.id); out += m.d.cost; m.dead = true; } } return out < total * 0.15;
  }; for (let i = 0; i < 11; i++) { const m = Math.sqrt(lo * hi); if (stops(m)) lo = m; else hi = m; } return Math.sqrt(lo * hi);
}
export function rangeReport(gold: number, level: number): void {
  const full = (t: TowerId, b: Branch, lv: number): number => { let c = TOWERS[t].levels[0].cost; for (let l = 1; l < lv; l++) c += upgradeListCost(t, l, b); return c; }; const kinds = Object.keys(TRAFFIC); console.log(`gold ${gold}, level ${level}\n${'tower'.padEnd(12)} n   cost ${kinds.map((k) => k.padStart(7)).join('')}   mean(rel)`);
  const rows: { k: string; n: number; c: number; v: number[] }[] = []; const T = towersBuilt().filter((t) => t !== 'moneybox');
  for (const t of T) for (const b of (level === 4 ? ['a', 'b'] : ['']) as Branch[]) {
    const c = full(t, b, level); const support = ['musicbox', 'globe', 'pins', 'toybox'].includes(t); const base: { t: TowerId; b: Branch; n: number }[] = support ? [{ t: 'watch', b: 'b', n: Math.max(1, Math.round((gold * 0.5) / full('watch', 'b', level) / 2)) }, { t: 'thimble', b: 'a', n: Math.max(1, Math.round((gold * 0.5) / full('thimble', 'a', level) / 2)) }] : []; const G = support ? gold * 0.5 : gold; const n = Math.max(1, Math.min(t === 'pins' ? 2 : 13, Math.round(G / c)));
    rows.push({ k: (support ? 'mix+' : '') + t + (level === 4 ? b : ''), n, c, v: kinds.map((q) => strength([...base, { t, b, n }], q, level) * Math.pow(G / (n * c), 0.5)) });
  }
  rows.push({ k: 'mix (ref)', n: 0, c: 0, v: kinds.map((q) => strength([{ t: 'watch', b: 'b', n: Math.round(gold / 2 / full('watch', 'b', level)) }, { t: 'thimble', b: 'a', n: Math.round(gold / 2 / full('thimble', 'a', level)) }], q, level)) });
  const mean = kinds.map((_, i) => { const l = rows.map((r) => r.v[i]).filter((v) => v > 0.06); return Math.exp(l.reduce((a, v) => a + Math.log(v), 0) / l.length); }); const rel = (v: number[]): number => { let a = 0, n = 0; v.forEach((x, i) => { if (x > 0.06) { a += Math.log(x / mean[i]); n++; } }); return Math.exp(a / Math.max(1, n)); }; for (const r of rows) console.log(`${r.k.padEnd(12)} ${String(r.n).padStart(2)} ${String(r.c).padStart(5)} ${r.v.map((v) => v.toFixed(2).padStart(7)).join('')}   ${rel(r.v).toFixed(2).padStart(6)}`);
}
