/** Shapes of the meadow: one tuft per kind, broad soft blades on a gentle curve, heads and blossoms as flat drawn shapes. A blade is 3 triangles, 5 where one looks closely. */
import * as THREE from 'three';
import type { Rng } from '@/core/rng';

export type Head = 'none' | 'seed' | 'wheat' | 'barley' | 'cattail' | 'heather' | 'lavender' | 'rice';
export interface Shape { blades: number; w: number; lean: [number, number]; spread: number; heads: Head; headShare: number; var: number; crop: boolean }
export interface Tuft { geo: THREE.InstancedBufferGeometry; tris: number }

/** Vertex layout: position = offset in the blade's own frame (x across, y along, z out), aB = share of the height, yaw, lean, height factor; aC = foot x, foot z, tone 0..1, part (0 blade, 1 head or petal, 2 heart of a flower) */
class Pen {
  P: number[] = []; B: number[] = []; C: number[] = []; I: number[] = [];
  v(x: number, y: number, z: number, t: number, b: number[], tone: number, part: number): number { this.P.push(x, y, z); this.B.push(t, b[0], b[1], b[2]); this.C.push(b[3], b[4], tone, part); return this.P.length / 3 - 1; }
  build(): Tuft {
    const g = new THREE.InstancedBufferGeometry(), F = (a: number[], n: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aB', F(this.B, 4)); g.setAttribute('aC', F(this.C, 4)); g.setIndex(this.I); return { geo: g, tris: this.I.length / 3 };
  }
}
/** half width along a blade: a narrow foot, broadest at a third, a drawn-out tip */
const leaf = (t: number): number => (t < 0.35 ? 0.62 + 0.38 * Math.sin((t / 0.35) * Math.PI * 0.5) : Math.pow(1 - (t - 0.35) / 0.65, 0.8));
const ROWS: Record<number, number[]> = { 2: [0, 0.42, 1], 3: [0, 0.32, 0.68, 1], 4: [0, 0.25, 0.5, 0.78, 1] };

export function tuft(k: Shape, rng: Rng, seg: 2 | 3 | 4): Tuft {
  const p = new Pen();
  for (let i = 0; i < k.blades; i++) {
    const a = (i / k.blades) * Math.PI * 2 + rng.range(-0.4, 0.4), r = k.spread * (i === 0 ? 0.15 : 0.45 + 0.55 * rng.next()), head = k.heads !== 'none' && (k.headShare >= 1 || (i + 0.5) / k.blades < k.headShare), hf = i === 0 ? 1 : rng.range(1 - k.var, 0.96), lean = rng.range(k.lean[0], k.lean[1]) * (i === 0 ? 0.35 : 1), tone = rng.next();
    const b = [a + rng.range(-0.35, 0.35), lean, head ? Math.min(1, hf * 1.1) : hf * (k.crop ? 0.74 : 1), Math.sin(a) * r, Math.cos(a) * r], stalk = head && k.heads !== 'heather' && k.heads !== 'seed', rows = ROWS[stalk ? 2 : seg], w = k.w * (stalk ? 0.34 : 1) * rng.range(0.85, 1.15); let L = -1, R = -1;
    rows.forEach((t, q) => { if (q === rows.length - 1) { const e = p.v(0, 0, 0, 1, b, tone, 0); p.I.push(L, R, e); return; } const x = w * (stalk ? 1 - 0.3 * t : leaf(t)), l = p.v(-x, 0, 0, t, b, tone, 0), rr = p.v(x, 0, 0, t, b, tone, 0); if (q > 0) p.I.push(L, R, rr, L, rr, l); L = l; R = rr; });
    if (head) ear(p, k.heads, b, rng);
  }
  return p.build();
}
/** an ear or spike: one flat leaf-shape, its left half in the light, its right half a tone darker, notched where there are grains */
function ear(p: Pen, kind: Head, b: number[], rng: Rng): void {
  const half = (y0: number, y1: number, w: number, notch: number): void => { // three rows; the outline steps in and out for grains
    const n = notch ? 3 : 2, foot = p.v(0, y0, 0.004, 1, b, 0.7, 1); for (const s of [-1, 1]) { const tone = s < 0 ? 0.95 : 0.40; let last = foot, mid = foot; for (let q = 1; q <= n; q++) { const t = q / (n + 1), x = s * w * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.62)) * (notch && q % 2 === 0 ? 1 - notch : 1), y = y0 + (y1 - y0) * t; const o = p.v(x, y, 0.004, 1, b, tone, 1), m = p.v(0, y - 0.02, 0.012, 1, b, tone, 1); if (last === foot) p.I.push(foot, o, m); else p.I.push(last, o, m, last, m, mid); last = o; mid = m; } const tip = p.v(0, y1, 0.004, 1, b, tone, 1); p.I.push(last, tip, mid); } };
  const awn = (x: number, y: number, x2: number, y2: number, w: number): void => { p.I.push(p.v(x - w, y, 0, 1, b, 0.9, 1), p.v(x + w, y, 0, 1, b, 0.9, 1), p.v(x2, y2, rng.range(-0.04, 0.04), 1, b, 1, 1)); };
  if (kind === 'wheat') { half(-0.06, 0.34, 0.080, 0.22); awn(-0.03, 0.18, -0.11, 0.44, 0.012); awn(0.03, 0.18, 0.11, 0.44, 0.012); }
  else if (kind === 'barley') { half(-0.05, 0.24, 0.062, 0); for (const s of [-1, 0, 1]) awn(s * 0.02, 0.12, s * 0.13, 0.52, 0.012); }
  else if (kind === 'cattail') { half(-0.46, 0.02, 0.085, 0); awn(0, -0.02, 0, 0.20, 0.016); }
  else if (kind === 'seed') half(-0.05, 0.13, 0.036, 0);
  else if (kind === 'rice') half(-0.04, 0.20, 0.046, 0.2);
  else if (kind === 'heather') half(-0.17, 0.09, 0.070, 0.25);
  else half(-0.20, 0.10, 0.060, 0.28);
}
/** a small bunch of flowers: blossoms with five drawn petals and a round heart */
export function blossoms(n: number, r: number, rng: Rng, fine: boolean): Tuft {
  const p = new Pen();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(-0.5, 0.5), d = i === 0 ? 0.03 : rng.range(0.12, 0.22), b = [a, rng.range(0.1, 0.4), i === 0 ? 1 : rng.range(0.62, 0.9), Math.sin(a) * d, Math.cos(a) * d], R = r * rng.range(0.82, 1.12), l = p.v(-0.012, 0, 0, 0, b, 0.5, 0), q = p.v(0.012, 0, 0, 0, b, 0.5, 0), e = p.v(0, 0, 0, 1, b, 0.5, 0); p.I.push(l, q, e);
    const m = p.v(0, 0, 0.02, 1, b, 0.55, 1), rim: number[] = [], a0 = rng.next() * 6.28, S = fine ? 15 : 10; for (let k = 0; k < S; k++) { const z = a0 + (k / S) * Math.PI * 2, f = fine ? [0.62, 1, 1][k % 3] : k % 2 ? 1 : 0.55; rim.push(p.v(Math.cos(z) * R * f, Math.sin(z) * R * f, 0.02 + 0.05 * R, 1, b, f > 0.9 ? 1 : 0.6, 1)); } for (let k = 0; k < S; k++) p.I.push(m, rim[k], rim[(k + 1) % S]);
    const h: number[] = [], H = fine ? 6 : 4; for (let k = 0; k < H; k++) { const z = (k / H) * Math.PI * 2; h.push(p.v(Math.cos(z) * R * 0.30, Math.sin(z) * R * 0.30, 0.035 + 0.05 * R, 1, b, 0.8, 2)); } for (let k = 1; k < H - 1; k++) p.I.push(h[0], h[k], h[k + 1]);
  }
  return p.build();
}
