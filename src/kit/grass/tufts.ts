/**
 * Shapes of the meadow: one tuft per kind, broad soft blades on a gentle curve, heads and blossoms as flat drawn shapes. A blade is 3 triangles, 5 where one looks closely.
 * A tuft of corn is two broad dark leaves with the ears standing over them: the leaves close the field, so that it has an inside and a wall at its edge however few ears there are.
 */
import * as THREE from 'three';
import type { Rng } from '@/core/rng';

export type Head = 'none' | 'seed' | 'wheat' | 'barley' | 'cattail' | 'heather' | 'lavender' | 'rice';
export interface Shape { blades: number; w: number; lean: [number, number]; spread: number; heads: Head; headShare: number; var: number; crop: boolean; /** broad leaves between the stalks, and how high they reach 0..1 */ body?: number; bodyH?: number }
export interface Tuft { geo: THREE.InstancedBufferGeometry; tris: number; /** the first so many indices are enough to throw the shadow */ cast: number }

/** Vertex layout: position = offset in the blade's own frame (x across, y along, z out), aB = share of the height, yaw, lean, height factor; aC = foot x, foot z, tone 0..1, part (0 blade, 0.25 broad leaf inside a crop, 1 head or petal, 2 heart of a flower) */
class Pen {
  P: number[] = []; B: number[] = []; C: number[] = []; I: number[] = []; cast = 0;
  v(x: number, y: number, z: number, t: number, b: number[], tone: number, part: number): number { this.P.push(x, y, z); this.B.push(t, b[0], b[1], b[2]); this.C.push(b[3], b[4], tone, part); return this.P.length / 3 - 1; }
  build(): Tuft {
    const g = new THREE.InstancedBufferGeometry(), F = (a: number[], n: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aB', F(this.B, 4)); g.setAttribute('aC', F(this.C, 4)); g.setIndex(this.I); return { geo: g, tris: this.I.length / 3, cast: this.cast || this.I.length };
  }
}
/** half width along a blade: a narrow foot, broadest at a third, a drawn-out tip */
const leaf = (t: number): number => (t < 0.35 ? 0.62 + 0.38 * Math.sin((t / 0.35) * Math.PI * 0.5) : Math.pow(1 - (t - 0.35) / 0.65, 0.8));
const ROWS: Record<number, number[]> = { 1: [0, 1], 2: [0, 0.42, 1], 3: [0, 0.32, 0.68, 1], 4: [0, 0.25, 0.5, 0.78, 1] };

/** `fine`: how closely ears are drawn, 0 = two strokes and a beard, 1, 2 = grain by grain */
export function tuft(k: Shape, rng: Rng, seg: 2 | 3 | 4, fine = seg - 1): Tuft {
  const p = new Pen(), strip = (rows: number[], b: number[], tone: number, part: number, half: (t: number) => number): void => { let L = -1, R = -1; rows.forEach((t, q) => { if (q === rows.length - 1) { p.I.push(L, R, p.v(0, 0, 0, 1, b, tone, part)); return; } const x = half(t), l = p.v(-x, 0, 0, t, b, tone, part), rr = p.v(x, 0, 0, t, b, tone, part); if (q > 0) p.I.push(L, R, rr, L, rr, l); L = l; R = rr; }); };
  const bodies = k.body ?? 0, bh = k.bodyH ?? 0.7; for (let i = 0; i < bodies; i++) { const a = i * 1.9 + rng.range(-0.3, 0.3), w = k.w * rng.range(1.7, 2.1), q = i * 2.4 + 1; strip(ROWS[seg], [a, rng.range(0.12, 0.40), bh * rng.range(0.80, 1.12), Math.sin(q) * k.spread * 0.7, Math.cos(q) * k.spread * 0.7], rng.next(), 0.25, (t) => w * (t < 0.42 ? 0.55 + 1.07 * t : 1 - 0.9 * (t - 0.42))); }
  for (let i = 0; i < k.blades; i++) {
    const a = (i / k.blades) * Math.PI * 2 + rng.range(-0.4, 0.4), r = k.spread * (i === 0 ? 0.15 : 0.45 + 0.55 * rng.next()), head = k.heads !== 'none' && (k.headShare >= 1 || (i + 0.5) / k.blades < k.headShare), hf = i === 0 ? 1 : rng.range(1 - k.var, 0.96), lean = rng.range(k.lean[0], k.lean[1]) * (i === 0 ? 0.35 : 1), tone = rng.next();
    const b = [a + rng.range(-0.35, 0.35), lean, head ? Math.min(1, hf * 1.1) : hf * (k.crop ? 0.74 : 1), Math.sin(a) * r, Math.cos(a) * r], stalk = head && k.heads !== 'heather' && k.heads !== 'seed', w = k.w * (stalk ? 0.34 : 1) * rng.range(0.85, 1.15);
    strip(ROWS[stalk ? (fine < 1 ? 1 : 2) : seg], b, tone, 0, (t) => w * (stalk ? 1 - 0.3 * t : leaf(t))); if (head) ear(p, k.heads, b, rng, fine); if (bodies && i === 0) p.cast = p.I.length;
  }
  return p.build();
}
/** an ear or spike, drawn flat */
function ear(p: Pen, kind: Head, b: number[], rng: Rng, fine: number): void {
  const more = fine > 1 ? 1 : 0, rough = fine < 1;
  const half = (y0: number, y1: number, w: number): void => { for (const s of [-1, 1]) { const tone = s < 0 ? 0.95 : 0.4, a = p.v(0, y0, 0.004, 1, b, tone, 1), o = p.v(s * w, y0 + (y1 - y0) * 0.38, 0.004, 1, b, tone, 1), t = p.v(0, y1, 0.004, 1, b, tone, 1); p.I.push(a, o, t); } };
  /** grains in pairs up the stalk, the left row in the light, the right one a tone deeper, one at the top */
  const grains = (y0: number, y1: number, w: number, rows: number, shut = 0.55): void => { const d = (y1 - y0) / (rows + 0.6); for (let q = 0; q < rows; q++) for (const s of [-1, 1]) { const y = y0 + (q + (s > 0 ? 0.22 : 0)) * d, k = w * (q === 0 ? 0.85 : 1 - 0.32 * (q / rows)), tone = (s < 0 ? 0.92 : 0.42) + 0.06 * (q % 2), z = 0.004 * q; const a = p.v(-s * 0.006, y, z, 1, b, tone, 1), o = p.v(s * k, y + d * 0.55, z, 1, b, tone, 1), t = p.v(s * k * shut, y + d * 1.45, z, 1, b, tone, 1), i = p.v(-s * 0.006, y + d * 0.95, z, 1, b, tone, 1); p.I.push(a, o, t, a, t, i); }
    const y = y0 + (rows - 0.15) * d; p.I.push(p.v(-w * 0.42, y, 0.01, 1, b, 0.85, 1), p.v(w * 0.42, y, 0.01, 1, b, 0.85, 1), p.v(0, y1 + d * 0.5, 0.01, 1, b, 0.85, 1)); };
  const awn = (x: number, y: number, x2: number, y2: number, w: number): void => { p.I.push(p.v(x - w, y, 0, 1, b, 0.9, 1), p.v(x + w, y, 0, 1, b, 0.9, 1), p.v(x2, y2, rng.range(-0.04, 0.04), 1, b, 1, 1)); };
  if (rough && kind !== 'cattail' && kind !== 'seed' && kind !== 'heather') { const [y0, y1, w] = kind === 'wheat' ? [-0.14, 0.32, 0.080] : kind === 'barley' ? [-0.10, 0.24, 0.068] : kind === 'rice' ? [-0.08, 0.24, 0.060] : [-0.24, 0.12, 0.068]; half(y0, y1, w); if (kind === 'wheat' || kind === 'barley') for (const s of [-1, 1]) awn(s * 0.02, 0.10, s * 0.12, y1 + 0.14, 0.018); }
  else if (kind === 'wheat') { grains(-0.12, 0.28, 0.064, 2 + more); for (const s of [-1, 1]) awn(s * 0.02, 0.10, s * 0.10, 0.40, more ? 0.012 : 0.018); }
  else if (kind === 'barley') { grains(-0.08, 0.20, 0.052, 2 + more); for (const s of [-1, 0, 1]) awn(s * 0.02, 0.12, s * 0.13, 0.54, 0.012); }
  else if (kind === 'cattail') { // a club with round shoulders, not a leaf
    for (const s of [-1, 1]) { const tone = s < 0 ? 0.95 : 0.4, W = 0.062, q = [[0, -0.44], [0.72, -0.42], [1, -0.36], [1, -0.08], [0.72, -0.01], [0, 0.01]].map(([x, y]) => p.v(s * x * W, y, 0.004, 1, b, tone, 1)); for (let i = 1; i < 5; i++) p.I.push(q[0], q[i], q[i + 1]); }
    awn(0, -0.02, 0, 0.18, 0.014); }
  else if (kind === 'seed') half(-0.05, 0.14, 0.036);
  else if (kind === 'rice') grains(-0.06, 0.20, 0.048, 2 + more);
  else if (kind === 'heather') grains(-0.18, 0.06, 0.060, 2 + more, 0.75);
  else grains(-0.22, 0.08, 0.056, 3 + more, 0.75);
}
/** a small bunch of flowers: blossoms with five drawn petals and a round heart */
export function blossoms(n: number, r: number, rng: Rng, fine: boolean): Tuft {
  const p = new Pen();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(-0.5, 0.5), d = i === 0 ? 0.03 : rng.range(0.12, 0.22), b = [a, rng.range(0.1, 0.4), i === 0 ? 1 : rng.range(0.62, 0.9), Math.sin(a) * d, Math.cos(a) * d], R = r * rng.range(0.82, 1.12), l = p.v(-0.016, 0, 0, 0, b, 0.5, 0), q = p.v(0.016, 0, 0, 0, b, 0.5, 0), e = p.v(0, 0, 0, 1, b, 0.5, 0); p.I.push(l, q, e);
    /* and a leaf at its foot: it grows there */ { const c = [a + rng.range(1.2, 2.4), rng.range(0.7, 1.1), 0.5, b[3], b[4]], u = p.v(-0.030, 0, 0, 0.1, c, 0.3, 0), w = p.v(0.030, 0, 0, 0.1, c, 0.3, 0); p.I.push(u, w, p.v(0, 0, 0, 1, c, 0.3, 0)); }
    const m = p.v(0, 0, 0.02, 1, b, 0.55, 1), rim: number[] = [], a0 = rng.next() * 6.28, S = fine ? 15 : 10; for (let k = 0; k < S; k++) { const z = a0 + (k / S) * Math.PI * 2, f = fine ? [0.62, 1, 1][k % 3] : k % 2 ? 1 : 0.55; rim.push(p.v(Math.cos(z) * R * f, Math.sin(z) * R * f, 0.02 + 0.05 * R, 1, b, f > 0.9 ? 1 : 0.6, 1)); } for (let k = 0; k < S; k++) p.I.push(m, rim[k], rim[(k + 1) % S]);
    const h: number[] = [], H = fine ? 6 : 4; for (let k = 0; k < H; k++) { const z = (k / H) * Math.PI * 2; h.push(p.v(Math.cos(z) * R * 0.30, Math.sin(z) * R * 0.30, 0.035 + 0.05 * R, 1, b, 0.8, 2)); } for (let k = 1; k < H - 1; k++) p.I.push(h[0], h[k], h[k + 1]);
  }
  return p.build();
}
