/** Walkability grid (0.4 u, finer than the thinnest railing is wide for a hero) with cached distance fields. Used by bots (balance runs, attract mode, stand-in friends). */
import type { LevelDef } from '@/levels/types';
import { HERO_COMMON } from '@/content/heroes';
import { canStand, pushOut } from './move';

const N = 200, HALF = 40, C = (2 * HALF) / N;
/** right, down and the two downward diagonals, then their opposites */
const STEP: readonly [number, number][] = [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1]];
export class Nav {
  private free = new Uint8Array(N * N); /** per cell, a bit for each neighbour that can truly be stepped to */ private links = new Uint8Array(N * N); private fields = new Map<number, Uint16Array>(); /** forgotten fields, to be written over instead of allocated anew */ private pool: Uint16Array[] = [];
  constructor(readonly def: LevelDef) {
    const p = { x: 0, z: 0 }; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { p.x = (i + 0.5) * C - HALF; p.z = (j + 0.5) * C - HALF; const x = p.x, z = p.z; this.free[j * N + i] = pushOut(def.colliders, p, HERO_COMMON.radius) < 0.04 && canStand(def, x, z) ? 1 : 0; }
    // thin steps and ledges can hide between two free cells: near edges, test the way across as well
    const ok = (x: number, z: number): boolean => { p.x = x; p.z = z; return pushOut(def.colliders, p, HERO_COMMON.radius) < 0.06 && canStand(def, x, z); };
    const F = this.free, L = this.links; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i; if (!F[k]) continue; let edge = false; for (let b = -2; b <= 2 && !edge; b++) for (let a = -2; a <= 2; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= N || v >= N || !F[v * N + u]) { edge = true; break; } }
      const x = (i + 0.5) * C - HALF, z = (j + 0.5) * C - HALF; for (let q = 0; q < 4; q++) { const [a, b] = STEP[q], n = k + b * N + a; if (!F[n]) continue; if (a && b && (!F[k + a] || !F[k + b * N])) continue; if (edge) { let through = true; for (let t = 1; t < 4 && through; t++) through = ok(x + (a * C * t) / 4, z + (b * C * t) / 4); if (!through) continue; } L[k] |= 1 << q; L[n] |= 1 << (q + 4); }
    }
    // keep only what can be walked to from where the heroes start
    const start = this.near(this.cell(def.spawn.x, def.spawn.z)), seen = new Uint8Array(N * N), q = [start]; seen[start] = 1;
    while (q.length) { const k = q.pop()!; for (let b = 0; b < 8; b++) if (L[k] & (1 << b)) { const n = k + STEP[b][1] * N + STEP[b][0]; if (!seen[n]) { seen[n] = 1; q.push(n); } } } this.free = seen;
  }
  private cell(x: number, z: number): number { const i = Math.max(0, Math.min(N - 1, Math.floor((x + HALF) / C))), j = Math.max(0, Math.min(N - 1, Math.floor((z + HALF) / C))); return j * N + i; }
  private near(k: number): number { if (this.free[k]) return k; const ci = k % N, cj = (k / N) | 0; for (let r = 1; r < 60; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a >= 0 && b >= 0 && a < N && b < N && this.free[b * N + a]) return b * N + a; } return k; }
  /** Can a hero walk here (from the starting point)? */
  walkable(x: number, z: number): boolean { return this.free[this.cell(x, z)] === 1; }
  /** Closest walkable spot. */
  snap(x: number, z: number): { x: number; z: number } { const k0 = this.cell(x, z), k = this.near(k0); return k === k0 ? { x, z } : { x: ((k % N) + 0.5) * C - HALF, z: (((k / N) | 0) + 0.5) * C - HALF }; }
  /** how many distance fields to remember (74 kB each); the balance bench can afford more */ keep = 120;
  private field(goal: number): Uint16Array {
    let f = this.fields.get(goal); if (f) return f; if (this.fields.size > this.keep) { this.pool = [...this.fields.values()]; this.fields.clear(); } f = (this.pool.pop() ?? new Uint16Array(N * N)).fill(65535); let q = [goal]; f[goal] = 0; let d = 0;
    // two-cost flood: straight 2, diagonal 3
    const buckets: number[][] = [q]; while (d < buckets.length) { q = buckets[d] ?? []; for (const k of q) { if (f[k] !== d) continue; for (let b = 0; b < 8; b++) { if (!(this.links[k] & (1 << b))) continue; const [a, v] = STEP[b], n = k + v * N + a; const c = d + (a && v ? 3 : 2); if (c < f[n]) { f[n] = c; (buckets[c] ??= []).push(n); } } } d++; } this.fields.set(goal, f); return f;
  }
  /** Unit direction to walk from (x,z) to get to (gx,gz); zero when there. */
  dir(x: number, z: number, gx: number, gz: number): { x: number; z: number; d: number } {
    const dx = gx - x, dz = gz - z, d = Math.hypot(dx, dz); if (d < 0.05) return { x: 0, z: 0, d: 0 }; let clear = true, at = this.cell(x, z); for (let t = 0.2; t < d; t += 0.2) { const n = this.cell(x + (dx / d) * t, z + (dz / d) * t); if (n !== at && !this.linked(at, n)) { clear = false; break; } at = n; } if (clear) return { x: dx / d, z: dz / d, d };
    if (d > 3) { gx = Math.round(gx / 1.2) * 1.2; gz = Math.round(gz / 1.2) * 1.2; }   // far goals share their fields
    const f = this.field(this.near(this.cell(gx, gz))), k = this.near(this.cell(x, z)); let best = f[k], bi = k; const i = k % N, j = (k / N) | 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= N || v >= N) continue; const n = v * N + u; if (f[n] < best && this.line(k, n)) { best = f[n]; bi = n; } }
    if (bi === k) return { x: dx / d, z: dz / d, d };
    if (this.tight(k)) {   // routes run between cell centres: beside a ledge, line up with the route before following it
      const cx = (i + 0.5) * C - HALF, cz = (j + 0.5) * C - HALF, ux = (bi % N) - i, uz = ((bi / N) | 0) - j, ul = Math.hypot(ux, uz), ox = cx - x, oz = cz - z, off = Math.abs(ox * uz - oz * ux) / ul; if (off > 0.11) { const o = Math.hypot(ox, oz); return { x: ox / o, z: oz / o, d: f[k] * 0.5 * C }; }
    }
    const tx = ((bi % N) + 0.5) * C - HALF - x, tz = (((bi / N) | 0) + 0.5) * C - HALF - z, l = Math.hypot(tx, tz) || 1; return { x: tx / l, z: tz / l, d: f[k] * 0.5 * C };
  }
  private linked(a: number, b: number): boolean { if (!this.free[a] || !this.free[b]) return false; const u = (b % N) - (a % N), v = ((b / N) | 0) - ((a / N) | 0); for (let q = 0; q < 8; q++) if (STEP[q][0] === u && STEP[q][1] === v) return (this.links[a] & (1 << q)) !== 0; return false; }
  private line(a: number, b: number): boolean { const ai = a % N, aj = (a / N) | 0, bi = b % N, bj = (b / N) | 0; const n = Math.max(1, Math.abs(bi - ai), Math.abs(bj - aj)); let at = a; for (let t = 1; t <= n; t++) { const c = Math.round(aj + ((bj - aj) * t) / n) * N + Math.round(ai + ((bi - ai) * t) / n); if (!this.linked(at, c)) return false; at = c; } return true; }
  /** is some step near this cell impossible? */
  private tight(k: number): boolean { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (this.links[k + b * N + a] !== 255) return true; return false; }
  reachable(x: number, z: number, gx: number, gz: number): boolean { return this.field(this.near(this.cell(gx, gz)))[this.near(this.cell(x, z))] < 65535; }
}
const cache = new WeakMap<LevelDef, Nav>();
/** One grid per diorama, shared. */
export function navOf(def: LevelDef): Nav { let n = cache.get(def); if (!n) cache.set(def, (n = new Nav(def))); return n; }
