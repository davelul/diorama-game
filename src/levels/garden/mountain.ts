/**
 * The borrowed mountain: real now, and a long way off. Five ridges that are not alike, a summit with a notch in it, snow that runs down the ridges in tongues and stops in a clean ragged line, and stone in three tones of blue.
 * One mesh, flat facets, in the island kit's own paint, so it brings no shader with it. Its foot is broken by the stones in isle.ts.
 */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { lerp, noise2, smooth } from '@/core/math';
import { LAYER } from '@/render/shared';
import { paintMaterial } from '@/kit/island';
import { lip } from './lip';
import { PEAKS } from './places';

type V3 = [number, number, number];
const SNOW = ['#f7f9ff', '#e6edff'], ROCK = ['#8298d4', '#6a80c2', '#566bae'], FOOT = '#8ba2da';
interface Shape { at: V3; r: number; h: number; seed: string; /** where the ridges run, and how far each of them reaches */ ridges: [number, number][]; snow: number; turn: number }
function peak(o: Shape, P: number[], N: number[], C: number[], H: number[], rocks: (x: number, z: number) => number | null): void {
  const R = new Rng(o.seed), S = 54, ph = R.next() * 20, near = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  /** 1 on a ridge, 0 in the hollow between two; the ridges bend a little on the way down */
  const ridge = (a: number, t: number): number => { let k = 0; o.ridges.forEach(([b, w], i) => { k = Math.max(k, w * Math.max(0, 1 - near(a, b + 0.16 * Math.sin(t * 3.4 + i * 2.1)) / 0.62)); }); return k; };
  const at = (a: number, t: number): V3 => {
    const k = ridge(a, t), reach = o.r * (0.70 + 0.36 * k + 0.10 * (noise2(Math.cos(a) * 2 + ph, Math.sin(a) * 2 + ph) - 0.5)), top = Math.exp(-((near(a, o.turn) / 0.8) ** 2)) * 0.085 + Math.exp(-((near(a, o.turn + 2.7) / 0.6) ** 2)) * 0.045 - Math.exp(-((near(a, o.turn + 1.55) / 0.45) ** 2)) * 0.03;
    const q = Math.max(0, (t - 0.085) / 0.915), body = 0.36 * (1 - q) + 0.64 * (1 - q) ** 1.95, y = o.h * (0.915 * body + top * smooth(0.30, 0.03, t) - 0.13 * (1 - k) * Math.sin(Math.PI * Math.min(1, t * 1.15)) * smooth(0, 0.12, t)) + (noise2(a * 3 + ph, t * 6) - 0.5) * 0.9 * smooth(0.05, 0.3, t) - 2.4 * (1 - k) * smooth(0.8, 1, t);
    return [o.at[0] + Math.cos(a) * reach * t, o.at[1] + y, o.at[2] + Math.sin(a) * reach * t];
  };
  // it ends where the stone under it ends, and there it goes down into the stone: nothing of it lies out over the edge like a lid
  const foot = (a: number): { t: number; y: number } => { let t = 0.62, y = o.at[1] - 3, seen = false; for (let u = 0.62; u <= 1; u += 0.02) { const p = at(a, u), h = rocks(p[0], p[2]); if (h === null) { if (u > 0.66) break; continue; } if (seen && h < y - 0.7) break; /* over the edge of that stone and down on a lower one: no further */ seen = true; t = u; y = h; if (p[1] < h - 0.2) break; } return { t, y: y - 0.3 }; };
  const rows: V3[][] = [], lines: number[][] = []; for (let i = 0; i < S; i++) { const a = (i / S) * 6.2832, k = ridge(a, 0.3), s = o.snow * (0.62 + 0.62 * k) + (i % 2 ? 0.055 : -0.03) * (0.5 + k) + 0.05 * (R.next() - 0.5), ts = [0.085, s * 0.42, s * 0.74, s, lerp(s, 1, 0.16), lerp(s, 1, 0.38), lerp(s, 1, 0.66), 1]; const f = foot(a); for (let j = 4; j < 8; j++) ts[j] = lerp(s, f.t, [0.16, 0.38, 0.66, 1][j - 4]); lines.push(ts); rows.push(ts.map((t, j) => { const p = at(a + (j % 2 && j !== 3 && j !== 7 ? 0.05 : 0), t); if (j === 7) p[1] = Math.min(p[1], f.y); return p; })); }
  const c = new THREE.Color(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), haze = new THREE.Color(FOOT), tri = (a: V3, b: V3, d: V3, band: number): void => {
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); n.crossVectors(e1, e2).normalize(); if (n.y < 0) n.negate(); const face = n.x * 0.62 + n.z * 0.5 + 0.28 * n.y + 0.22 * (R.next() - 0.5), low = smooth(3, 6, band);
    c.set(band < 3 ? SNOW[face > 0.1 ? 0 : 1] : ROCK[face > 0.34 ? 0 : face > -0.12 ? 1 : 2]); if (band >= 3) c.lerp(haze, 0.45 * low); for (const p of [a, b, d]) { P.push(...p); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b, 0); H.push(0, 1); } };
  const crown: V3 = [o.at[0], o.at[1] + o.h * 0.875, o.at[2]]; for (let i = 0; i < S; i++) { const p = rows[i], q = rows[(i + 1) % S]; tri(crown, q[0], p[0], 0); for (let j = 0; j + 1 < p.length; j++) { const b = j; if ((i + j) % 2) { tri(p[j], q[j], p[j + 1], b); tri(q[j], q[j + 1], p[j + 1], b); } else { tri(p[j], q[j], q[j + 1], b); tri(p[j], q[j + 1], p[j + 1], b); } } }
}
export function mountains(rocks: (x: number, z: number) => number | null): THREE.Mesh {
  const P: number[] = [], N: number[] = [], C: number[] = [], H: number[] = [], [x, y, z] = PEAKS;
  peak({ at: [x, y, z], r: 19.5, h: 22.5, seed: 'fuji', ridges: [[0.35, 0.9], [1.45, 1.0], [2.55, 0.72], [3.9, 1.0], [5.25, 0.8]], snow: 0.44, turn: 0.5 }, P, N, C, H, rocks);
  peak({ at: [x + 15.5, y - 0.8, z + 4.5], r: 12.5, h: 12.2, seed: 'sister', ridges: [[0.1, 0.8], [1.2, 1.0], [2.7, 0.9], [4.4, 1.0]], snow: 0.34, turn: 2.2 }, P, N, C, H, rocks);
  lip(P, N, C, H, rocks); // the sill under the fall goes into the same mesh
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aHow', new THREE.Float32BufferAttribute(H, 2)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, paintMaterial()); m.name = 'mountain'; m.layers.set(LAYER.OPAQUE); m.castShadow = false; m.userData.noFit = m.userData.noContact = true; return m;
}
