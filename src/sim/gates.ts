/** What waits behind the gates: how long until it is in the light, what the view should announce, and the state the interface reads. */
import { ENEMIES } from '@/content/enemies';
import type { EnemyId, Gate } from './types';
import type { World } from './world';

export interface Spawn { t: number; enemy: EnemyId; path: number; hp: number; elite: boolean; /** see WaveGroup.lane */ lane?: number }
interface Cue { t: number; gate: number; type: EnemyId; n: number; dur: number }
/** Seconds a boss stands in the dark before it moves; the gate has that long to make an entrance of it. */
export const BOSS_HOLD = 1.6;
/** A gate that has been quiet for this long is announced again. */
const PAUSE = 4;
export const gateIndex = (w: World, type: EnemyId, path: number): number => (ENEMIES[type].alt > 0 ? w.paths.length + (path % w.airPaths.length) : path % w.paths.length);
/** From birth to the first step outside. */
export function insideTime(w: World, type: EnemyId, path: number): number { const d = ENEMIES[type], g = gateIndex(w, type, path), p = g < w.paths.length ? w.paths[g] : w.airPaths[g - w.paths.length]; return (p.gate + d.radius) / Math.max(d.speed, Math.min(2.2, d.speed * 1.6)) + (d.boss ? BOSS_HOLD : 0); }

export class Gates {
  private cues: Cue[] = [];
  constructor(private readonly w: World) {}
  readonly list = (): Gate[] => Array.from({ length: this.w.paths.length + this.w.airPaths.length }, () => ({ next: '' as const, eta: -1, left: 0, boss: false }));
  /** A new wave: who comes out where, announced in time. */
  plan(queue: readonly Spawn[]): void {
    const w = this.w; this.cues = []; const last: number[] = [], open: (Cue | null)[] = [];
    for (const q of queue) { const g = gateIndex(w, q.enemy, q.path), at = q.t + insideTime(w, q.enemy, q.path); if (last[g] === undefined || q.t - last[g] > PAUSE) { const lead = Math.min(3, at), c: Cue = { t: at - lead, gate: g, type: q.enemy, n: 1, dur: lead }; this.cues.push(c); open[g] = c; } else { const c = open[g]!; if (ENEMIES[q.enemy].cost > ENEMIES[c.type].cost) { c.type = q.enemy; c.n = 1; } else if (q.enemy === c.type) c.n++; } last[g] = q.t; }
    this.cues.sort((a, b) => a.t - b.t || a.gate - b.gate);
  }
  announce(waveT: number): void { while (this.cues.length && this.cues[0].t <= waveT) { const c = this.cues.shift()!; this.w.emit({ e: 'gate', gate: c.gate, type: c.type, n: c.n, dur: c.dur }); } }
  /** Refresh GameState.gates from what is still to come (`lead` seconds before the wave starts) and what is on its way through the dark. */
  show(queue: readonly Spawn[], waveT: number): void {
    const w = this.w, gs = w.state.gates; for (const g of gs) { g.next = ''; g.eta = -1; g.left = 0; g.boss = false; }
    for (const m of w.mobs) if (m.inside && m.mode === 'road' && !m.dead) { const g = gs[m.air ? w.paths.length + m.path.id : m.path.id], eta = m.hold + Math.max(0, m.path.gate + m.r - m.e.s) / Math.max(m.base, Math.min(2.2, m.base * 1.6)); g.left++; if (m.boss) g.boss = true; if (g.eta < 0 || eta < g.eta) { g.eta = eta; g.next = m.e.type; } }
    for (const q of queue) { const g = gs[gateIndex(w, q.enemy, q.path)]; g.left++; if (ENEMIES[q.enemy].boss) g.boss = true; const eta = Math.max(0, q.t - waveT + insideTime(w, q.enemy, q.path)); if (g.eta < 0 || eta < g.eta) { g.eta = eta; g.next = q.enemy; } }
  }
}
