/** Rocks chosen for their faces, lanterns, the water basin, and everything else that was carried in and will never be carried out. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { fbm2, smooth } from '@/core/math';
import { Geo, ball, box, cyl, lathe, log, prism, ring, rope, sheet, stone, tube, type Batch, type V2, type V3 } from '@/kit';

const TAU = Math.PI * 2;
/** One rock with a character: chiselled planes, soft lumps. flat = height/radius. `wet` darkens it below that local height */
export function rock(r: number, seed: string | number, o: { flat?: number; long?: number; cuts?: number; detail?: number; wet?: number; lean?: number } = {}): Geo {
  const R = new Rng('rock' + seed), g = Geo.from(new THREE.IcosahedronGeometry(1, o.detail ?? (r > 0.85 ? 7 : r > 0.4 ? 5 : r > 0.2 ? 3 : 2))), v = new THREE.Vector3(), s = R.range(0, 90), ky = o.flat ?? 0.7, kx = o.long ?? R.range(1.05, 1.4), lean = o.lean ?? R.range(-0.18, 0.18);
  const cuts = Array.from({ length: o.cuts ?? 11 }, () => ({ n: new THREE.Vector3(R.gauss(), R.gauss() * 0.7 + 0.2, R.gauss()).normalize(), d: R.range(0.6, 0.93) }));
  g.warp((p) => { v.set(...p); let k = 1 + 0.18 * fbm2(v.x * 1.2 + s, v.z * 1.2 + v.y * 1.6 + s, 2); for (const c of cuts) { const q = v.dot(c.n) * k; if (q > c.d) k *= 1 - (1 - c.d / q) * 0.9; } k += 0.04 * fbm2(v.x * 3.8 + s, v.z * 3.8 - v.y * 3.2, 3); p[1] = v.y * k * r * ky; p[0] = v.x * k * r * kx + p[1] * lean; p[2] = v.z * k * r; });
  g.smooth(32).remap('x'); if (o.wet !== undefined) { const w = o.wet; g.paint((x, y, z) => { const k = 1 - smooth(w - 0.02, w + 0.22, y + 0.1 * fbm2(x * 2.1 + s, z * 2.1, 2)); return [1 - 0.6 * k, 1 - 0.54 * k, 1 - 0.58 * k]; }); } return g;
}
export const GREYS = ['#8f8c86', '#878a8a', '#9a9288', '#7f8483', '#938d80'];

const hexR = (a: number): number => { const s = Math.PI / 3, m = (((a % s) + s) % s) - s / 2; return Math.cos(s / 2) / Math.cos(m); };
const hexCorner = (a: number): number => { const s = Math.PI / 3, m = Math.abs((((a % s) + s) % s) - s / 2) / (s / 2); return m; };
const hex = (r: number): V2[] => Array.from({ length: 6 }, (_, i): V2 => [Math.sin((i / 6) * TAU) * r, Math.cos((i / 6) * TAU) * r]);
/** the hexagonal roof with its rolled-up corners */
function kasa(r: number, h: number, curl: number, seg = 48): Geo {
  const pr: V2[] = [[0, 0.02], [r * 0.7, 0], [r * 0.97, -0.015], [r, 0.02], [r, 0.055], [r * 0.86, h * 0.26], [r * 0.6, h * 0.5], [r * 0.34, h * 0.8], [r * 0.2, h], [0, h]];
  return lathe(pr, seg, { bevel: 0.012, shape: (a) => hexR(a), crease: 40 }).warp((p) => { const q = Math.hypot(p[0], p[2]), a = Math.atan2(p[0], p[2]), k = hexCorner(a) ** 6 * smooth(r * 0.55, r, q); p[1] += curl * k; const w = 1 - 0.06 * k; p[0] *= w; p[2] *= w; }).smooth(40);
}
const jewel = (s: number): V2[] => [[0, 0], [0.11 * s, 0], [0.13 * s, 0.03 * s], [0.08 * s, 0.07 * s], [0.115 * s, 0.13 * s], [0.12 * s, 0.19 * s], [0.07 * s, 0.27 * s], [0.02 * s, 0.33 * s], [0, 0.35 * s]];
export interface LanternOpts { s?: number; color?: string; light?: number; moss?: number; name?: string }
/** The firebox, lit: six walls, windows on four of them, a sun and a moon on the other two */
function firebox(b: Batch, y: number, r: number, h: number, color: string, s: number): void {
  b.add(prism(hex(r * 0.72), h, { bevel: 0.006 }).paint((_x, yy) => { const k = 0.7 + 0.5 * (1 - yy / h); return [k, k, k]; }), 'glow', { at: [0, y, 0], color: '#ffb862', jitter: 0 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6, d = r * Math.cos(Math.PI / 6); b.at([Math.sin(a) * d, y + h / 2, Math.cos(a) * d], a, () => { const w = r, t = 0.05 * s; if (i % 3 === 0) { const N = 20, rr = i ? 0.085 * s : 0.1 * s; const wall = (hole: V2[]): void => { const o: V2[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; b.add(extr(o, hole, t), 'granite', { color }); };
        // sun: a disc. moon: a crescent
        if (i === 0) wall(Array.from({ length: N }, (_, k): V2 => [Math.cos((-k / N) * TAU) * rr, Math.sin((-k / N) * TAU) * rr])); else { const o: V2[] = []; for (let k = 0; k <= 12; k++) { const g = 0.75 + (k / 12) * (TAU - 1.5); o.push([Math.cos(-g) * rr, Math.sin(-g) * rr]); } for (let k = 1; k < 9; k++) { const g = TAU - 0.75 - (k / 9) * (TAU - 1.5); o.push([Math.cos(-g) * rr * 0.72 + rr * 0.26, Math.sin(-g) * rr * 0.8]); } wall(o); } }
      else { for (const e of [-1, 1]) { b.add(box(w * 0.24, h, t, { bevel: 0.01 }), 'granite', { at: [e * w * 0.4, 0, 0], color }); b.add(box(w * 0.62, h * 0.16, t, { bevel: 0.01 }), 'granite', { at: [0, e * h * 0.42, 0], color }); } b.add(box(0.022 * s, h * 0.7, t * 0.5, { bevel: 0.004 }), 'granite', { color }); b.add(box(w * 0.56, 0.022 * s, t * 0.5, { bevel: 0.004 }), 'granite', { color }); } }); }
}
import { extrude } from '@/kit';
const extr = (o: V2[], hole: V2[], t: number): Geo => extrude(o, t, { holes: [hole], bevel: 0.008 });

/** Standing lantern in the Kasuga manner: base with lotus petals, ringed shaft, platform, firebox, roof, jewel. ~2.2 high at s = 1 */
export function kasuga(b: Batch, o: LanternOpts = {}): void {
  const s = o.s ?? 1, c = o.color ?? '#94928b', G = 'granite', T = { color: c, top: 'moss' as const, topAmount: o.moss ?? 0.45 };
  b.add(prism(hex(0.46 * s), 0.16 * s, { bevel: 0.025 * s }), G, T); b.add(prism(hex(0.38 * s), 0.1 * s, { bevel: 0.02 * s }), G, { ...T, at: [0, 0.16 * s, 0] });
  const petal = (y: number, r0: number, r1: number, h: number, up: number): void => { b.add(lathe([[r0, 0], [r1, h * 0.25], [r1 * 0.98, h * 0.6], [r0 * 0.8, h], [0, h]], 48, { bevel: 0, crease: 50, shape: (a, t) => 1 + 0.075 * (Math.abs(Math.cos(a * 6)) - 0.5) * Math.sin(Math.PI * Math.min(1, t * 1.1)) }).scale(1, up, 1), G, { at: [0, y, 0], color: c }); };
  petal(0.26 * s, 0.34 * s, 0.35 * s, 0.13 * s, 1);
  const shaft: V2[] = [[0.17, 0], [0.165, 0.03], [0.15, 0.06], [0.142, 0.4], [0.165, 0.42], [0.172, 0.455], [0.165, 0.49], [0.142, 0.51], [0.15, 0.86], [0.165, 0.89], [0.17, 0.92]]; b.add(lathe([[0, 0], ...shaft, [0, 0.92]].map(([r, y]): V2 => [r * s, y * s]), 20, { bevel: 0 }), G, { at: [0, 0.38 * s, 0], color: c });
  petal(1.44 * s, 0.35 * s, 0.35 * s, -0.14 * s, 1); b.add(lathe([[0, 0], [0.16 * s, 0], [0.32 * s, 0.13 * s], [0, 0.13 * s]], 30, { bevel: 0.01, shape: (a) => 1 + 0.05 * Math.abs(Math.cos(a * 6)) }), G, { at: [0, 1.29 * s, 0], color: c }); b.add(prism(hex(0.42 * s), 0.12 * s, { bevel: 0.02 * s }), G, { at: [0, 1.42 * s, 0], color: c });
  firebox(b, 1.54 * s, 0.27 * s, 0.36 * s, c, s); b.add(kasa(0.62 * s, 0.34 * s, 0.17 * s), G, { ...T, at: [0, 1.9 * s, 0] }); for (let i = 0; i < 6; i++) { const a = ((i + 0) / 6) * TAU; b.add(ring(0.045 * s, 0.022 * s, 10, 5, 4.4).rot(0, 0, Math.PI / 2), G, { at: [Math.sin(a) * 0.575 * s, 2.09 * s, Math.cos(a) * 0.575 * s], rot: a - Math.PI / 2, color: c }); }
  b.add(lathe(jewel(s), 16, { bevel: 0.004 }), G, { at: [0, 2.22 * s, 0], color: c }); b.light([0, 1.72 * s, 0], { color: '#ffae58', intensity: 9 * (o.light ?? 1) * s, radius: 5.5 * s, priority: 2 });
}
/** Snow-viewing lantern: a wide low roof on three curved legs, made to lean over water. ~1 high at s = 1 */
export function yukimi(b: Batch, o: LanternOpts = {}): void {
  const s = o.s ?? 1, c = o.color ?? '#97958d', G = 'granite'; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, S = Math.sin(a), C = Math.cos(a); b.add(tube([[S * 0.42 * s, -0.05, C * 0.42 * s], [S * 0.44 * s, 0.12 * s, C * 0.44 * s], [S * 0.36 * s, 0.26 * s, C * 0.36 * s], [S * 0.2 * s, 0.34 * s, C * 0.2 * s]], (t) => (0.075 + 0.015 * Math.sin(t * 3)) * s, { around: 8 }), G, { color: c }); }
  b.add(prism(hex(0.36 * s), 0.09 * s, { bevel: 0.02 * s }), G, { at: [0, 0.33 * s, 0], color: c }); firebox(b, 0.42 * s, 0.24 * s, 0.25 * s, c, s * 0.85); b.add(kasa(0.72 * s, 0.24 * s, 0.05 * s), G, { at: [0, 0.68 * s, 0], color: c, top: 'moss', topAmount: o.moss ?? 0.75 }); b.add(lathe(jewel(s * 0.62), 14, { bevel: 0.004 }), G, { at: [0, 0.9 * s, 0], color: c });
  b.light([0, 0.58 * s, 0], { color: '#ffae58', intensity: 8 * (o.light ?? 1), radius: 5, priority: 2 });
}
/** Small path lantern: a square post with a lit box and a hipped cap */
export function andon(b: Batch, o: LanternOpts = {}): void {
  const s = o.s ?? 1, c = o.color ?? '#5b4330'; for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(box(0.035 * s, 0.62 * s, 0.035 * s, { grain: 'y', bevel: 0.006 }), 'wood.tar', { at: [x * 0.14 * s, 0.31 * s, z * 0.14 * s], color: c }); b.add(box(0.27 * s, 0.36 * s, 0.27 * s, { bevel: 0.004 }).paint((_x, y) => { const k = 0.8 + 0.6 * smooth(0.18 * s, -0.18 * s, y); return [k, k, k * 0.95]; }), 'glow.paper', { at: [0, 0.38 * s, 0], color: '#ffdca4', jitter: 0 });
  for (const y of [0.19, 0.57]) for (const q of [0, 1]) for (const e of [-1, 1]) b.add(box(0.3 * s, 0.025 * s, 0.025 * s, { bevel: 0.004 }), 'wood.tar', { at: q ? [e * 0.14 * s, y * s, 0] : [0, y * s, e * 0.14 * s], rot: q ? Math.PI / 2 : 0, color: c }); b.add(prism([[-0.2 * s, -0.2 * s], [0.2 * s, -0.2 * s], [0.2 * s, 0.2 * s], [-0.2 * s, 0.2 * s]], 0.09 * s, { top: 0.35, bevel: 0.01 }), 'wood.tar', { at: [0, 0.62 * s, 0], color: '#3a2a1e' });
  b.light([0, 0.36 * s, 0.1], { color: '#ffb868', intensity: 5 * (o.light ?? 1), radius: 3.6, priority: 1 });
}
/** Stone basin fed by a bamboo spout, with a ladle laid across it */
export function tsukubai(b: Batch): void {
  const R = b.rng; const basin = lathe([[0, -0.1], [0.42, -0.1], [0.5, 0.18], [0.46, 0.42], [0.34, 0.47], [0.27, 0.45], [0.24, 0.32], [0, 0.27]], 30, { bevel: 0.03, crease: 50, shape: (a) => 1 + 0.07 * Math.sin(a * 2 + 1) + 0.05 * Math.sin(a * 3) }); b.add(basin, 'granite', { color: '#84837d', top: 'moss', topAmount: 0.3 });
  b.add(cyl(0.27, 0.27, 0.01, 24, { bevel: 0 }), 'ceramic', { at: [0, 0.415, 0], color: '#26383a' });
  b.at([-0.62, 0, -0.18], 0.35, () => { bambooPole(b, [0, -0.1, 0], [0, 0.98, 0], 0.055); bambooPole(b, [-0.12, 0.9, 0], [0.72, 0.68, 0], 0.036); b.anchor('spout', [0.72, 0.67, 0]); });
  b.add(tube([[0.5, 0.52, 0.1], [-0.18, 0.49, 0.02]], 0.014, { around: 6 }), 'wood.light', {}); b.add(cyl(0.062, 0.062, 0.09, 12, { bevel: 0.006 }), 'wood.light', { at: [-0.22, 0.46, 0.015], color: '#d9b98a' });
  for (const [x, z, r] of [[0.75, 0.35, 0.3], [-0.55, 0.55, 0.26], [0.1, 0.85, 0.34], [0.62, -0.42, 0.33]]) b.add(rock(r, 'tk' + x, { flat: 0.5 }), 'rock', { at: [x, 0.02, z], rot: R.next() * 6, color: '#8b8983', top: 'moss', topAmount: 0.5 }); for (let i = 0; i < 26; i++) b.add(stone(0.11, 0.07, 0.1, { rng: R, round: 1, detail: 2 }), 'stone', { at: [R.range(-0.4, 0.45), 0.02, R.range(0.45, 0.75)], rot: R.next() * 6, color: R.pick(['#5d6468', '#6f7476', '#4b5257']) });
}
/** a culm with its nodes */
export function bambooPole(b: Batch, a: V3, c: V3, r = 0.04, color = '#9aa556'): void { const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(1, Math.round(L / 0.42)); b.add(tube([a, c], r, { around: 9, seg: 1, smooth: false }), 'lacquer', { color, jitter: 0.1 }); const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); for (let i = 0; i <= n; i++) { const t = (i + (i === 0 ? 0.06 : i === n ? -0.06 : 0)) / n; b.add(ring(r * 1.0, r * 0.17, 10, 4), 'lacquer', { m: new THREE.Matrix4().compose(new THREE.Vector3(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t), q, new THREE.Vector3(1, 1, 1)), color: '#7c8644' }); } }
/** low open fence of green bamboo, tied with black cord at every crossing */
export function yotsume(b: Batch, pts: V2[], ground: (x: number, z: number) => number, h = 0.62): void {
  for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [cx, cz] = pts[k + 1], L = Math.hypot(cx - ax, cz - az), n = Math.max(2, Math.round(L / 0.42)); const P = (t: number, y: number, o = 0): V3 => { const x = ax + (cx - ax) * t, z = az + (cz - az) * t; return [x + (-(cz - az) / L) * o, ground(x, z) + y, z + ((cx - ax) / L) * o]; };
    for (const y of [0.24, 0.5]) b.add(tube([P(-0.02, y * h / 0.62), P(0.5, y * h / 0.62), P(1.02, y * h / 0.62)], 0.024, { around: 6 }), 'lacquer', { color: '#a5a45c' });
    for (let i = 0; i <= n; i++) { const t = i / n, main = i === 0 || i === n; if (main && k > 0 && i === 0) continue; if (main) b.add(log(h + 0.3, 0.045, 0.045).rot(0, 0, Math.PI / 2), 'log.tar', { at: P(t, h / 2), color: '#4b3a2c' }); else b.add(tube([P(t, -0.1, i % 2 ? 0.03 : -0.03), P(t, h * (i % 2 ? 1.02 : 0.93), i % 2 ? 0.03 : -0.03)], 0.02, { around: 6 }), 'lacquer', { color: '#97a052' }); for (const y of [0.24, 0.5]) b.add(ball(0.034, 5), 'rope.dark', { at: P(t, y * h / 0.62), color: '#1f1a18' }); } }
}
/** the cone of sand for looking at the moon from; raked round and round, flat on top */
export function kogetsudai(b: Batch, r: number, top: number, h: number): void { b.add(lathe([[r, -0.02], [r * 0.97, 0.05], [top + 0.03, h - 0.02], [top - 0.02, h], [0, h + 0.005]], 48, { bevel: 0.015, crease: 60 }), 'sand', { color: '#f1ece2', jitter: 0, top: 'none', tex: 0.6 }); }
void rope; void sheet; void ball;
