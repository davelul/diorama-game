/**
 * A sod roof that has been left alone for a hundred summers, laid over the plain one of the kit: thick and uneven, the ridge sagging, patches of moss and dry straw, grass hanging over eaves and barge boards, a few flowers.
 * Frame: the ridge lies along X through the origin's x = 0, z = 0; `eave` and `ridge` are heights of the plain sod under it.
 */
import { detail } from '@/core/detail';
import * as THREE from 'three';
import { noise2, smooth } from '@/core/math';
import { Geo, lathe, sheet, tube, tuft, type Batch, type V3 } from '@/kit';

export interface SodOpts { /** half length along the ridge, half depth to the eaves */ hx: number; hz: number; eave: number; ridge: number; /** base, sunny patch, dry patch, dark hollow */ cols?: [string, string, string, string]; /** tufts per square unit */ thick?: number; flowers?: number; bloom?: [string, string][]; /** how far the ridge sags in the middle */ sag?: number }

const ratio = (base: string, to: string): V3 => { const a = new THREE.Color(base), b = new THREE.Color(to); return [b.r / a.r, b.g / a.g, b.b / a.b]; };
export function sod(b: Batch, o: SodOpts): void {
  const R = b.rng, [C0, C1, C2, C3] = o.cols ?? ['#55783f', '#708f47', '#a08a4c', '#3e5f37'], k1 = ratio(C0, C1), k2 = ratio(C0, C2), k3 = ratio(C0, C3), ph = R.next() * 20, X = o.hx + 0.19, Z = o.hz + 0.1;
  const lump = (x: number, z: number): number => 0.34 * (noise2(x * 1.25 + ph, z * 1.5) - 0.36) + 0.20 * (noise2(x * 2.9 - ph, z * 3.1 + 4) - 0.42);
  const H = (x: number, z: number): number => { const t = Math.min(1, Math.sqrt(z * z + 0.10) / o.hz), sag = (o.sag ?? 0.14) * (1 - t) * (0.5 + 0.5 * Math.cos((x / o.hx) * 2.6 + 0.5)); return o.ridge + (o.eave - o.ridge) * t + 0.22 - sag + lump(x, z); };
  const tint = (x: number, z: number): V3 => { const a = smooth(0.50, 0.55, noise2(x * 0.75 + ph + 3, z * 1.0 + 8)), d = smooth(0.64, 0.68, noise2(x * 1.1 - ph, z * 1.1 + 2)), e = smooth(0.54, 0.60, noise2(x * 1.2 + 7, z * 1.4 + ph)) * (1 - d); const q = [0, 1, 2].map((i) => { let v = 1 + (k1[i] - 1) * a; v += (k2[i] - v) * d; return v + (k3[i] - v) * e; }); return q as V3; };
  const low = detail.name === 'low', nx = Math.max(6, Math.round(X * (low ? 3.2 : 5))), nz = Math.max(6, Math.round(Z * (low ? 3.6 : 5.5))); b.add(sheet(nx, nz, (u, v) => { const x = (u * 2 - 1) * X, z = (v * 2 - 1) * Z, e = Math.max(Math.abs(u * 2 - 1), Math.abs(v * 2 - 1)); return [x + 0.05 * Math.sin(z * 7 + ph), H(x, z) - 0.16 * smooth(0.90, 1, e), z + 0.05 * Math.sin(x * 6 + ph)]; }, { map: 'tri' }).warp(() => undefined).paint((x, _y, z) => tint(x, z)), 'moss', { color: C0, top: 'none', jitter: 0 });
  /** one bundle of blades lying over its roots: p the foot, d the way it falls (unit, flat), n the way it faces, l length. Dark at the foot, light at the tip, one colour to a bundle */
  const g = new Geo(); g.c = []; const bundle = (p: V3, d: [number, number], n: V3, l: number, blades: number, rise: number, fall: number, c: V3, both = false): void => {
    for (let q = 0; q < blades; q++) {
      const a = Math.atan2(d[1], d[0]) + (q - (blades - 1) / 2) * 0.42 + R.range(-0.16, 0.16), dx = Math.cos(a), dz = Math.sin(a), L = l * R.range(0.72, 1.18), w = R.range(0.030, 0.050) * (1 + l), x = p[0] - dz * R.range(-0.07, 0.07), z = p[2] + dx * R.range(-0.07, 0.07), y = p[1], k = R.range(0.92, 1.1);
      const pts: [V3, number][] = [[[x + dz * w, y, z - dx * w], 0.62], [[x - dz * w, y, z + dx * w], 0.62], [[x + dx * L * 0.5 - dz * w * 0.8, y + L * rise, z + dz * L * 0.5 + dx * w * 0.8], 1], [[x + dx * L * 0.5 + dz * w * 0.8, y + L * rise, z + dz * L * 0.5 - dx * w * 0.8], 1], [[x + dx * L, y + L * (rise - fall), z + dz * L], 1.26]];
      for (const side of both ? [1, -1] : [1]) { const id = pts.map(([v, m]) => { g.c!.push(c[0] * m * k, c[1] * m * k, c[2] * m * k); return g.v(v[0], v[1], v[2], n[0], n[1], n[2], v[0], v[1], v[2], 0, 1, 0, 2); }); for (const [e, f, h] of [[0, 1, 2], [0, 2, 3], [3, 2, 4]]) if (side > 0) g.tri(id[e], id[f], id[h]); else g.tri(id[e], id[h], id[f]); }
    }
  };
  // the coat: bundle over bundle from the eaves up, as they fall on a slope. No bare turf is seen but in the thin places
  const step = low ? 0.34 : 0.215, run = (o.ridge - o.eave) / o.hz, nl = Math.hypot(1, run), hue = (x: number, z: number): V3 => { const c = tint(x + R.range(-0.16, 0.16), z + R.range(-0.16, 0.16)), m = R.range(0.9, 1.08); return [c[0] * m, c[1] * m, c[2] * m]; };
  for (const s of [1, -1]) for (let r = 0, z = Z - 0.08; z > -0.02; r++, z -= step * 0.92) for (let x = -X + (r % 2) * step * 0.5; x < X; x += step) { const px = x + R.range(-0.5, 0.5) * step, pz = s * Math.max(0.02, z + R.range(-0.3, 0.3) * step); if (noise2(px * 1.4 + ph, pz * 1.6 + 30) < 0.27) continue; const top = 0.10 * smooth(0.9, 0.2, z); bundle([px, H(px, pz) - 0.02, pz], [R.range(-0.35, 0.35), s], [0, 1 / nl, (s * run) / nl], R.range(0.27, 0.42) * (low ? 1.35 : 1), low ? 3 : 4, 0.20 - 0.10 * run + top, 0.42 * run, hue(px, pz)); }
  // what hangs over the edges: the same grass, longer, in locks with gaps between them
  const fringe = (P: (t: number) => V3, out: [number, number], n: number): void => { for (let i = 0; i < n; i++) { const t = (i + R.range(0, 1)) / n, p = P(t), q = noise2(t * 9 + ph * out[0], ph + out[1] * 5); if (q < 0.3) continue; const c = tint(p[0], p[2]); bundle([p[0], p[1] + 0.05, p[2]], [out[0] + R.range(-0.25, 0.25) * Math.abs(out[1]), out[1] + R.range(-0.25, 0.25) * Math.abs(out[0])], [out[0] * 0.7, 0.62, out[1] * 0.7], R.range(0.16, 0.26) + 0.28 * smooth(0.4, 0.8, q), low ? 2 : 3, -0.10, 0.95, [c[0] * 0.9, c[1] * 0.9, c[2] * 0.9], true); } };
  for (const s of [1, -1]) { fringe((t) => { const x = (t * 2 - 1) * X; return [x, H(x, s * Z) - 0.14, s * (Z - 0.05)]; }, [0, s], Math.round(X * (low ? 10 : 17))); fringe((t) => { const z = (t * 2 - 1) * Z; return [s * (X - 0.05), H(s * X, z) - 0.12, z]; }, [s, 0], Math.round(Z * (low ? 10 : 17))); }
  b.add(g, 'moss', { color: C0, top: 'none', jitter: 0 });
  // tussocks standing up along the ridge and in a few places below it: they break the outline
  const m = Math.round(X * (o.thick ?? 17) * (low ? 0.5 : 1)); for (let i = 0; i < m; i++) { const ridge = i % 5 < 3, x = R.range(-X, X), z = ridge ? R.range(-0.16, 0.16) : R.range(-Z, Z) * 0.9; if (noise2(x * 1.6 + ph + 9, z * 1.3 - 3) < (ridge ? 0.38 : 0.55)) continue; tuft(b, [x, H(x, z) - 0.03, z], { h: R.range(0.22, 0.42) * (ridge ? 1.1 : 0.85), color: R.chance(0.12) ? C2 : R.chance(0.35) ? C1 : C0, blades: R.int(4, 6) }); }
  const bloom = o.bloom ?? [['#e0402c', '#2c2030'], ['#e0402c', '#2c2030'], ['#fff6e8', '#f2b82e'], ['#fff6e8', '#f2b82e'], ['#6f86e0', '#3b3f86']];
  for (let i = 0; i < (o.flowers ?? 11) * (low ? 0.6 : 1); i++) { const x = R.range(-X, X) * 0.9, z = R.range(-Z, Z) * 0.92, h = R.range(0.16, 0.3), [c, e] = bloom[i % bloom.length], y = H(x, z), r = R.range(0.075, 0.115); b.add(tube([[x, y - 0.03, z], [x + 0.02, y + h * 0.5, z + 0.02], [x, y + h + 0.01, z]], 0.011, { around: 3 }), 'moss', { color: C0, top: 'none' }); b.at([x, y + h, z], [R.range(-0.3, 0.5), R.next() * 6, R.range(-0.3, 0.3)], () => { b.add(lathe([[0.01, -0.02], [r * 0.7, 0.0], [r, 0.045], [r * 0.9, 0.05], [0.02, 0.012]], 7, { bevel: 0, crease: 60, shape: (a, t) => 1 + 0.16 * t * Math.cos(a * 5) }), 'matte', { color: c, top: 'none' }); b.add(lathe([[r * 0.36, 0.01], [r * 0.3, 0.05], [0, 0.062]], 6, { bevel: 0 }), 'matte', { color: e, top: 'none' }); }); tuft(b, [x, y - 0.02, z], { h: h * 0.9, color: C1, blades: 3 }); }
}
