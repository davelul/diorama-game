/**
 * Where they come from, and it is always out of a mouth: a clam the size of a house under the west reef, the skull of a sea dragon in the far corner, a hollow tower of coral in the east. (The fourth is the hole in the wreck.)
 * Every model stands in the frame of its gate: the threshold (the middle of the opening for what flies) at the origin, +z the way out. The dark inside, the eyes and the sign belong to kit/gates.
 */
import { Batch, ball, lathe, ring, sheet, tube } from '@/kit';
import type { V3 } from '@/kit/geo';
import { clamp01, lerp, smooth } from '@/core/math';
import { airPaths, height, paths, roads } from './land';
import { lin, mixV, pearl, ramp, twigs } from './shapes';

/** an old clam with its mouth full of light: five deep folds, and the soft blue-violet lip with its row of eyes */
function clam(b: Batch, low: boolean): void {
  const W = 2.55, H = 3.35, N = 7, nu = low ? 42 : 84, col = ramp([0, '#a98bb8'], [0.35, '#d9b9c8'], [0.75, '#fbe9dc'], [1, '#fffaf2']);
  // the upper shell: a hood in folds, leaning out over the road
  const at = (a: number, v: number, k = 1): V3 => { const s = Math.sin(a), c = Math.cos(a), e = Math.pow(v, 0.62), f = Math.cos(a * N) * 0.5 + 0.5, fold = (f - 0.5) * 0.34 * v * v; return [-c * W * e * k * (1 + fold * 0.35), Math.max(-0.2, s * H * e * k * (1 + fold * 0.5)), lerp(-3.6, 0.25, v) + s * 0.95 * v * v + fold * 0.9 * v]; };
  const T: number[] = []; b.add(sheet(nu, 12, (u, v) => { T.push(v, Math.cos(u * Math.PI * N) * 0.5 + 0.5); return at(u * Math.PI, v); }, { thick: 0.24, map: 'tri' }).paint((_x, _y, _z, i) => { const n = T.length / 2; if (i >= n * 2) return lin('#ffffff'); const q = i % n, c = i < n ? col(T[q * 2]) : lin('#f2a8d8'), s = i < n ? lerp(0.74, 1, T[q * 2 + 1]) : 1; return [c[0] * s, c[1] * s * 0.98, c[2] * lerp(s, 1, 0.3)]; }), 'ceramic', { color: '#ffffff', jitter: 0 });
  // the lip: fat, violet, wet, with a line of blue eyes that do not look at anybody in particular
  const lip: V3[] = []; for (let i = 0; i <= 48; i++) { const p = at((i / 48) * Math.PI, 1, 0.955); lip.push([p[0], Math.max(0.02, p[1]), p[2] - 0.06]); } b.add(tube(lip, (t) => 0.20 + 0.05 * Math.cos(t * Math.PI * N * 2), { around: 10, seg: low ? 60 : 110 }).paint((_x, y, z) => mixV(lin('#6a3fd8'), lin('#c05af0'), smooth(-0.4, 0.9, z * 0.4 + y * 0.2))), 'lacquer', { color: '#ffffff', jitter: 0 });
  for (let i = 1; i < 14; i++) { const a = (i / 14) * Math.PI, p = at(a, 1, 0.955); b.add(ball(0.095, 9), 'glow.always', { at: [p[0] * 0.99, p[1] * 0.99, p[2] + 0.14], color: '#4fd8ff', jitter: 0 }); }
  // the lower shell lies under the road; only its two wings come up at the sides
  for (const s of [-1, 1]) { const q: number[] = []; b.add(sheet(16, 8, (u, v) => { const z = lerp(-2.4, 1.15, u), f = Math.cos(u * Math.PI * 6) * 0.5 + 0.5; q.push(v, f); return [s * (1.52 + v * (1.05 + 0.18 * f) * Math.sin(lerp(0.5, 1, u) * 2.2)), -0.12 + 0.95 * v * v * (0.55 + 0.45 * u) + 0.10 * f * v, z + 0.35 * v]; }, { thick: 0.18 * s, map: 'tri' }).paint((_x, _y, _z, i) => { const n = q.length / 2; if (i >= n * 2) return lin('#ffffff'); const k = i % n, c = col(q[k * 2]), d = lerp(0.76, 1, q[k * 2 + 1]); return [c[0] * d, c[1] * d, c[2]]; }), 'ceramic', { color: '#ffffff', jitter: 0 }); const e: V3[] = []; for (let i = 0; i <= 12; i++) { const u = i / 12, f = Math.cos(u * Math.PI * 6) * 0.5 + 0.5; e.push([s * (1.46 + (1.0 + 0.18 * f) * Math.sin(lerp(0.5, 1, u) * 2.2) * 0.86), -0.04 + 0.95 * 0.72 * (0.55 + 0.45 * u) + 0.10 * f, lerp(-2.3, 1.1, u) + 0.3]); } b.add(tube(e, 0.15, { around: 8, seg: 36 }), 'lacquer', { color: '#8a4ae4', jitter: 0 }); }
  pearl(b, [-1.95, 0.72, 0.55], 0.34, { cup: false }); twigs(b, [2.5, 0.1, -1.6], 1.5, '#ff7f76', '#ffe3d0', 6); twigs(b, [-2.5, 0.2, -2.0], 1.3, '#ffb35c', '#fff0b8', 6); twigs(b, [0.3, 3.1, -1.5], 0.95, '#4fd8c8', '#e4fff6', 5);
}

/** What is left of a dragon of the deep. Nobody knows whether it crawled up here or was already lying here when the island rose. */
function skull(b: Batch, low: boolean): void {
  const BONE = ramp([0, '#b99fc0'], [0.3, '#e2cfc8'], [0.7, '#f8ecd6'], [1, '#fffaf0']), L0 = -3.0, L1 = 2.1;
  // stations along it, back of the head → nose: [half width, height of the lower edge, height of the top]
  const S: [number, number, number, number][] = [[0, 1.30, 0.9, 2.5], [0.16, 2.02, -0.2, 3.5], [0.38, 2.12, -0.2, 4.0], [0.55, 1.92, 1.9, 3.85], [0.72, 1.55, 2.4, 3.45], [0.88, 1.30, 2.35, 3.15], [1, 0.72, 2.45, 2.85]];
  const st = (t: number): V3 => { let i = 0; while (i < S.length - 2 && t > S[i + 1][0]) i++; const a = S[i], c = S[i + 1], k = smooth(0, 1, (t - a[0]) / (c[0] - a[0])); return [lerp(a[1], c[1], k), lerp(a[2], c[2], k), lerp(a[3], c[3], k)]; }, at = (a: number, t: number): V3 => { const [w, lo, hi] = st(t), s = Math.sin(a), c = Math.cos(a), ridge = 0.16 * Math.exp(-((a - Math.PI / 2) ** 2) * 22) * smooth(0.1, 0.4, t); let y = lo + Math.pow(s, 0.72) * (hi - lo) + ridge; const brow = Math.exp(-((t - 0.50) ** 2) * 90) * Math.exp(-((Math.abs(a - Math.PI / 2) - 0.72) ** 2) * 16); y += 0.34 * brow; return [-c * w * (1 + 0.14 * brow), y, lerp(L0, L1, t)]; };
  const nu = low ? 22 : 36, nv = low ? 14 : 24; b.add(sheet(nu, nv, (u, v) => at(u * Math.PI, v), { thick: 0.30, map: 'tri' }).paint((_x, y, z) => { const c = BONE(clamp01((y - 0.4) / 3.0)); return mixV(c, lin('#c7a6b8'), 0.35 * smooth(-1.2, -3.0, z)); }), 'bone', { color: '#ffffff', jitter: 0 });
  for (const s of [-1, 1]) {
    // the sockets: dark, a rim of bone, and a light in the bottom of each that should not be there
    b.at([s * 1.52, 3.18, -0.10], [0, s * 0.92, 0], () => b.at([0, 0, 0], [-0.55, 0, 0], () => { b.add(ball(0.52, 16, 0.86).scale(1, 1, 0.5), 'matte', { color: '#2a1b46', jitter: 0 }); b.add(ring(0.56, 0.13, 22, 8).rot(Math.PI / 2, 0, 0).scale(1, 0.86, 1), 'bone', { at: [0, 0, 0.10], color: '#fff6e6', jitter: 0 }); b.add(ball(0.15, 12), 'glow.always', { at: [0, -0.03, 0.27], color: '#58e6ff', jitter: 0 }); }));
    b.add(ball(0.17, 10, 0.7).scale(0.7, 1, 1.3), 'matte', { at: [s * 0.34, 3.03, 1.72], rot: [0.5, s * 0.5, 0], color: '#3a2450', jitter: 0 });
    // horns swept back over the bank, with rings of growth
    const h: V3[] = [[s * 1.25, 3.7, -1.1], [s * 1.9, 4.45, -1.9], [s * 2.55, 4.75, -2.9], [s * 2.75, 5.35, -3.7]]; b.add(tube(h, (t) => lerp(0.36, 0.05, Math.pow(t, 0.9)) * (1 + 0.07 * Math.sin(t * 60)), { around: 10, seg: low ? 20 : 40 }).paint((_x, y) => mixV(lin('#8d6a9c'), lin('#ffe9c0'), smooth(3.6, 5.2, y))), 'bone', { color: '#ffffff', jitter: 0 }); b.add(tube([[s * 1.75, 2.7, -1.5], [s * 2.5, 2.95, -2.1], [s * 2.95, 2.8, -2.9]], (t) => lerp(0.26, 0.04, t), { around: 8, seg: 12 }), 'bone', { color: '#e8d4cc', jitter: 0 });
    // teeth of the upper jaw, the great one behind the nose
    for (let i = 0; i < 7; i++) { const t = lerp(0.60, 0.985, i / 6), p = at(s < 0 ? 0.03 : Math.PI - 0.03, t), q = [0.62, 0.5, 0.5, 0.55, 0.62, 1.05, 0.6][i]; b.add(lathe([[0, 0], [0.135, 0.02], [0.105, 0.35], [0, 1]], 8, { bevel: 0 }).scale(0.9 + 0.3 * q, q, 1.1).rot(Math.PI, 0, 0), 'ceramic', { at: [p[0] * 0.96, p[1] + 0.10, p[2] - 0.05], rot: [0.12, 0, s * 0.10], color: '#fffdf4', jitter: 0 }); }
    // the lower jaw lies along the road on both sides
    const j: V3[] = [[s * 2.05, 0.9, -1.9], [s * 2.12, 0.24, -1.0], [s * 2.05, 0.06, 0.4], [s * 1.95, 0.10, 1.7], [s * 1.82, 0.34, 2.7]]; b.add(tube(j, (t) => lerp(0.44, 0.22, t), { around: 10, seg: 18 }).paint((_x, y) => BONE(clamp01(0.35 + y * 0.6))), 'bone', { color: '#ffffff', jitter: 0 }); for (let i = 0; i < 6; i++) { const t = i / 5, q = [0.42, 0.5, 0.46, 0.55, 0.6, 0.85][i]; b.add(lathe([[0, 0], [0.125, 0.02], [0.095, 0.35], [0, 1]], 8, { bevel: 0 }).scale(1, q, 1), 'ceramic', { at: [s * lerp(2.04, 1.84, t), lerp(0.28, 0.50, t * t), lerp(-0.5, 2.6, t)], rot: [0, 0, s * 0.12], color: '#fffdf4', jitter: 0 }); }
    for (let i = 0; i < 3; i++) b.add(lathe([[0, 0], [0.28 - i * 0.04, 0.02], [0.16, 0.5], [0, 1.0 - i * 0.16]], 8, { bevel: 0.02 }), 'bone', { at: [s * (1.9 - 0.02 * i), 2.6 + i * 0.32, -1.9 - i * 0.28], rot: [-0.5, 0, -s * (0.9 - i * 0.2)], color: '#f0dfce', jitter: 0 });
  }
  for (let i = 0; i < 5; i++) b.add(lathe([[0, 0], [0.26 - i * 0.03, 0.02], [0.13, 0.42], [0, 0.95 - i * 0.1]], 8, { bevel: 0.02 }), 'bone', { at: [0, 3.95 - i * i * 0.07, -0.2 - i * 0.62], rot: [-0.55 - i * 0.12, 0, 0], color: '#f6e7d2', jitter: 0 });
  // it has been lying here long enough for the reef to get used to it
  twigs(b, [-1.0, 3.85, -1.5], 1.0, '#4fd8c8', '#e4fff6', 5); twigs(b, [2.65, -0.1, -0.8], 1.3, '#c86ae0', '#f6d6ff', 6); twigs(b, [-2.75, -0.1, 0.4], 1.1, '#ff8f8a', '#ffe3d0', 6); twigs(b, [-2.6, 0.1, -2.2], 1.5, '#ffb35c', '#fff0b8', 6);
}

/** Organ pipes of coral, one of them bent over so that it looks at the road. g = the ground under the middle of the opening */
function maw(b: Batch, g: number, low: boolean): void {
  const A = lin('#e8557a'), M = lin('#ff9a86'), T = lin('#fff0d8'), pipe = (p: V3[], r0: number, r1: number, lip: boolean): void => { const n = p.length - 1, top = p[n], y0 = p[0][1]; b.add(tube(p, (t) => lerp(r0, r1, t) * (1 + 0.035 * Math.sin(t * 38)) * (lip ? 1 + 0.20 * smooth(0.86, 1, t) : 1), { around: low ? 14 : 20, seg: low ? 16 : 30, caps: !lip }).paint((_x, y, z) => mixV(mixV(A, M, smooth(y0, y0 + 2.2, y)), T, lip ? smooth(-0.9, 0.05, z) * 0.85 : smooth(top[1] - 0.8, top[1], y))), 'coral', { color: '#ffffff', jitter: 0 }); };
  pipe([[0, g - 0.3, -1.15], [0, g + 0.9, -1.35], [0, -0.55, -1.30], [0, -0.08, -0.85], [0, 0, 0.02]], 1.25, 0.98, true);
  // round the mouth a collar of soft fingers, and the hard ring they grow from
  b.add(ring(1.06, 0.20, 30, 9).rot(Math.PI / 2, 0, 0), 'coral', { at: [0, 0, 0.05], color: '#fff3dc', jitter: 0 }); for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = 0.42 + 0.14 * Math.sin(i * 2.4); b.add(tube([[s * 1.1, c * 1.1, 0.10], [s * (1.1 + l * 0.6), c * (1.1 + l * 0.6), 0.28], [s * (1.12 + l), c * (1.12 + l), 0.24 + l * 0.5]], (t) => lerp(0.12, 0.06, t), { around: 7, seg: 6 }), 'lacquer', { color: '#b85af0', jitter: 0 }); b.add(ball(0.10, 8), 'glow', { at: [s * (1.12 + l), c * (1.12 + l), 0.24 + l * 0.5], color: '#ffb6f4', jitter: 0 }); }
  const open = (x: number, z: number, y: number, r: number, c: number): void => { b.add(ring(r, r * 0.22, 20, 8), 'coral', { at: [x, y, z], color: '#fff3dc', jitter: 0 }); b.add(ball(r * 0.95, 14, 0.25), 'matte', { at: [x, y - 0.04, z], color: '#5a2a66', jitter: 0 }); void c; };
  pipe([[1.35, g - 0.3, -1.5], [1.5, g + 1.4, -1.6], [1.42, 1.75, -1.7]], 0.86, 0.62, false); open(1.42, -1.7, 1.78, 0.60, 0); pipe([[-1.3, g - 0.3, -1.4], [-1.5, g + 1.0, -1.5], [-1.55, 0.35, -1.5]], 0.72, 0.52, false); open(-1.55, -1.5, 0.38, 0.50, 0); pipe([[0.45, g - 0.3, -2.3], [0.3, g + 1.8, -2.4], [0.35, 1.25, -2.4]], 0.66, 0.46, false); open(0.35, -2.4, 1.27, 0.45, 0); pipe([[1.7, g - 0.3, -0.5], [1.85, g + 0.7, -0.4], [1.9, g + 1.35, -0.35]], 0.46, 0.34, false); open(1.9, -0.35, g + 1.37, 0.33, 0);
  twigs(b, [-1.5, g, -0.3], 1.0, '#4fd8c8', '#e4fff6', 6); twigs(b, [0.9, g, 0.2], 0.7, '#ffb35c', '#fff0b8', 5);
}

/** all three, into the level's own batch */
export function maws(b: Batch, low: boolean): void {
  roads.forEach((r, i) => { const g = paths[i].gate!, q = r.at(g.s); b.at([q.x, height(q.x + q.tx * 0.3, q.z + q.tz * 0.3), q.z], Math.atan2(q.tx, q.tz), () => (i ? skull(b, low) : clam(b, low))); });
  const a = airPaths[1], g = a.gate!, p0 = a.pts[1], d = [a.pts[2][0] - a.pts[0][0], a.pts[2][1] - a.pts[0][1]]; b.at([p0[0], g.y!, p0[1]], Math.atan2(d[0], d[1]), () => maw(b, height(p0[0], p0[1]) - g.y!, low));
}
