/** Walkability grid (0.4 u, finer than the thinnest railing is wide for a hero) with cached distance fields. Used by bots (balance runs, attract mode, stand-in friends). */
import type { LevelDef } from '@/levels/types';
import { HERO_COMMON } from '@/content/heroes';
import { canStand, pushOut } from './move';

const N = 200, HALF = 40, C = (2 * HALF) / N;
export class Nav {
  private free = new Uint8Array(N * N); private fields = new Map<number, Uint16Array>();
  constructor(readonly def: LevelDef) {
    const p = { x: 0, z: 0 }; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { p.x = (i + 0.5) * C - HALF; p.z = (j + 0.5) * C - HALF; const x = p.x, z = p.z; this.free[j * N + i] = canStand(def, x, z) && pushOut(def.colliders, p, HERO_COMMON.radius) < 0.04 ? 1 : 0; }
    // keep only what can be walked to from where the heroes start
    const start = this.near(this.cell(def.spawn.x, def.spawn.z)), seen = new Uint8Array(N * N), q = [start]; seen[start] = 1;
    while (q.length) { const k = q.pop()!, i = k % N; for (const n of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (n >= 0 && n < N * N && !seen[n] && this.free[n]) { seen[n] = 1; q.push(n); } } this.free = seen;
  }
  private cell(x: number, z: number): number { const i = Math.max(0, Math.min(N - 1, Math.floor((x + HALF) / C))), j = Math.max(0, Math.min(N - 1, Math.floor((z + HALF) / C))); return j * N + i; }
  private near(k: number): number { if (this.free[k]) return k; const ci = k % N, cj = (k / N) | 0; for (let r = 1; r < 60; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a >= 0 && b >= 0 && a < N && b < N && this.free[b * N + a]) return b * N + a; } return k; }
  /** Can a hero walk here (from the starting point)? */
  walkable(x: number, z: number): boolean { return this.free[this.cell(x, z)] === 1; }
  /** Closest walkable spot. */
  snap(x: number, z: number): { x: number; z: number } { const k0 = this.cell(x, z), k = this.near(k0); return k === k0 ? { x, z } : { x: ((k % N) + 0.5) * C - HALF, z: (((k / N) | 0) + 0.5) * C - HALF }; }
  private field(goal: number): Uint16Array {
    let f = this.fields.get(goal); if (f) return f; if (this.fields.size > 400) this.fields.clear(); f = new Uint16Array(N * N).fill(65535); let q = [goal]; f[goal] = 0; let d = 0;
    // two-cost flood: straight 2, diagonal 3
    const buckets: number[][] = [q]; while (d < buckets.length) { q = buckets[d] ?? []; for (const k of q) { if (f[k] !== d) continue; const i = k % N, j = (k / N) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= N || v >= N) continue; const n = v * N + u; if (!this.free[n]) continue; if (a && b && (!this.free[j * N + u] || !this.free[v * N + i])) continue; const c = d + (a && b ? 3 : 2); if (c < f[n]) { f[n] = c; (buckets[c] ??= []).push(n); } } } d++; } this.fields.set(goal, f); return f;
  }
  /** Unit direction to walk from (x,z) to get to (gx,gz); zero when there. */
  dir(x: number, z: number, gx: number, gz: number): { x: number; z: number; d: number } {
    const dx = gx - x, dz = gz - z, d = Math.hypot(dx, dz); if (d < 0.05) return { x: 0, z: 0, d: 0 }; let clear = true; for (let t = 0.3; t < d; t += 0.3) if (!this.free[this.cell(x + (dx / d) * t, z + (dz / d) * t)]) { clear = false; break; } if (clear) return { x: dx / d, z: dz / d, d };
    if (d > 3) { gx = Math.round(gx / 1.2) * 1.2; gz = Math.round(gz / 1.2) * 1.2; }   // far goals share their fields
    const f = this.field(this.near(this.cell(gx, gz))), k = this.near(this.cell(x, z)); let best = f[k], bi = k; const i = k % N, j = (k / N) | 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= N || v >= N) continue; const n = v * N + u; if (f[n] < best && this.line(k, n)) { best = f[n]; bi = n; } }
    if (bi === k) return { x: dx / d, z: dz / d, d }; const tx = ((bi % N) + 0.5) * C - HALF - x, tz = (((bi / N) | 0) + 0.5) * C - HALF - z, l = Math.hypot(tx, tz) || 1; return { x: tx / l, z: tz / l, d: f[k] * 0.5 * C };
  }
  private line(a: number, b: number): boolean { const ai = a % N, aj = (a / N) | 0, bi = b % N, bj = (b / N) | 0; const n = Math.max(1, Math.abs(bi - ai), Math.abs(bj - aj)) * 2; for (let t = 1; t <= n; t++) { const i = Math.round(ai + ((bi - ai) * t) / n), j = Math.round(aj + ((bj - aj) * t) / n); if (!this.free[j * N + i]) return false; } return true; }
  reachable(x: number, z: number, gx: number, gz: number): boolean { return this.field(this.near(this.cell(gx, gz)))[this.near(this.cell(x, z))] < 65535; }
}
const cache = new WeakMap<LevelDef, Nav>();
/** One grid per diorama, shared. */
export function navOf(def: LevelDef): Nav { let n = cache.get(def); if (!n) cache.set(def, (n = new Nav(def))); return n; }
