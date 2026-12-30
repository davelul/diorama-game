/**
 * How big a notice may grow and to which side. From far away (a phone, a camera pulled back) a card is drawn larger so that its count can still be read. It must never cover the opening of a gate or a road, so
 * each one finds the corner to grow from beforehand: among a few points on and around the card, the one that lets it grow most without covering anything it did not cover before.
 */
import { Path, gateS } from '@/sim/path';
import type { LevelDef } from '@/levels/types';
import type { GatePlan } from '@/kit/gates/plan';
import { NOTICE_DOWN, NOTICE_H, NOTICE_LEAN } from '@/ui/notice';

/** largest card, as a multiple of its own size */ export const GROW = 1.8;
/** how tall a count is on screen at least, CSS pixels */ export const READABLE = 14;
export type P3 = readonly [number, number, number];
export interface Clear { /** never covered: openings and roads, world points */ keep: readonly P3[]; /** better not covered: plots */ spare: readonly P3[] }
/** the point that stays where it is, in card space (x to the right of the nail, y down), and how large the card may be */
export interface Growth { x: number; y: number; k: number }

const DEG = Math.PI / 180, PAD = 0.12;
/** The card around its fixed point, as (left, top, right, bottom) from the nail, y down. */
export const cardBox = (w: number, g: Growth, k: number): [number, number, number, number] => { const dx = g.x * (1 - k), dy = g.y * (1 - k); return [-w * 0.5 * k + dx, dy, w * 0.5 * k + dx, NOTICE_H * k + dy]; };
/** The surroundings of one nail as the audience sees them; `grow(w)` for a card w units wide. */
export class Room {
  /** one list for each view: near, usual, far */ private readonly keep: Float32Array[]; private readonly spare: Float32Array; private readonly known = new Map<number, Growth>();
  constructor(nail: P3, yaw: number, pitch: number, c: Clear) {
    // in units on the card: how far right of the nail, how far below it
    const cy = Math.cos(yaw), sy = Math.sin(yaw), R = 9, D = 7;
    const see = (l: readonly P3[], p: number): Float32Array => { const S = Math.sin(p * DEG), K = Math.cos(p * DEG), out: number[] = []; for (const [X, Y, Z] of l) { const x = X - nail[0], z = Z - nail[2], r = x * cy - z * sy, d = ((x * sy + z * cy - 0.12) * S - (Y - nail[1]) * K) / (NOTICE_DOWN * K + NOTICE_LEAN * S); if (Math.abs(r) < R && Math.abs(d) < D) out.push(r, d); } return new Float32Array(out); };
    this.keep = [pitch - 7, pitch, pitch + 5].map((p) => see(c.keep, p)); this.spare = see(c.spare, pitch);
  }
  private covers(l: Float32Array, b: readonly number[], pad: number, most = 1e9): number { const x0 = b[0] - pad, y0 = b[1] - pad, x1 = b[2] + pad, y1 = b[3] + pad; let n = 0; for (let i = 0; i < l.length; i += 2) if (l[i] > x0 && l[i] < x1 && l[i + 1] > y0 && l[i + 1] < y1 && ++n > most) break; return n; }
  grow(w: number): Growth {
    const have = this.known.get(w); if (have) return have; const one = cardBox(w, { x: 0, y: 0, k: 1 }, 1), steps = Array.from({ length: 16 }, (_, i) => { const k = 1.05 + i * 0.05, pad = PAD * (k - 1); return { k: Math.min(GROW, k), pad, was: this.keep.map((l) => [this.covers(l, one, pad), this.covers(l, one, 0)]) }; }), wasSpare = this.covers(this.spare, one, 0);
    let best: Growth = { x: 0, y: 0, k: 1 }, cost = 1e9;
    for (const v of [0, 0.5, 1, 1.5, 2.1]) for (const u of [0, -0.5, 0.5, -1, 1, -1.5, 1.5, -2, 2, -2.6, 2.6]) {
      const g: Growth = { x: (u * w) / 2, y: v * NOTICE_H, k: 1 }; for (const q of steps) { const b = cardBox(w, g, q.k); if (this.keep.some((l, i) => this.covers(l, b, q.pad, q.was[i][0]) > q.was[i][0] || this.covers(l, b, 0, q.was[i][1]) > q.was[i][1])) break; g.k = q.k; }
      const q = (GROW - g.k) * 10 + Math.max(0, this.covers(this.spare, cardBox(w, g, g.k), 0) - wasSpare) * 0.08 + Math.abs(u) * 0.25 + v * 0.2; if (q < cost - 1e-6) { cost = q; best = g; }
    }
    this.known.set(w, best); return best;
  }
}
/** What the notices of a diorama must leave alone: every opening, the roads from the threshold on, the plots. */
export function clearings(def: Pick<LevelDef, 'paths' | 'plots' | 'height'>, plans: readonly GatePlan[]): Clear {
  const keep: P3[] = [], spare: P3[] = [];
  for (const g of plans) { const s = Math.sin(g.heading), c = Math.cos(g.heading), y0 = g.air ? -g.h / 2 : 0; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 5; j++) { const r = (i / 6 - 0.5) * g.w; keep.push([g.x + c * r, g.y + y0 + (j / 5) * g.h, g.z - s * r]); } }
  for (const p of def.paths) { const q = new Path(p.pts, p.width); for (let s = gateS(p); s < q.length; s += 0.4) { const a = q.at(s); for (let i = 0; i <= 6; i++) { const r = (i / 6 - 0.5) * p.width, x = a.x - a.tz * r, z = a.z + a.tx * r; keep.push([x, def.height(x, z), z]); } } }
  for (const p of def.plots) for (let i = 0; i < 9; i++) { const a = i * 0.785, r = i ? 0.95 : 0, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; spare.push([x, def.height(p.x, p.z), z]); }
  return { keep, spare };
}
