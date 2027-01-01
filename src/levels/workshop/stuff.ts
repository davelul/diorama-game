/**
 * The mason's yard of the Star Forge: its few colours, and the forms everything here is made of. White-lilac stone, blue slate, copper gone green, a thin line of gold, and light.
 * All shapes come back as Geo with flat faces; `b` is the one Batch of the level, `s` its light (shine.ts).
 */
import * as THREE from 'three';
import { Batch, Geo, ball, box, cyl, extrude, lathe, ring, sheet, sweep, tube, xform, type V2, type V3 } from '@/kit';
import { clamp01 } from '@/core/math';
import type { Shine } from './shine';

export const TAU = Math.PI * 2, PI = Math.PI;
export const C = {
  white: '#e4def3', pale: '#d0c9e8', shade: '#b6afd8', lilac: '#a29cce', slate: '#56609a', deep: '#3c478c', navy: '#2b3478',
  /** the gold of the islands (GOLD_TRIM), a step toward yellow: the warm sun of this place turns the full tone orange */ gold: '#e8c866', pale_gold: '#fff0a6', copper: '#5694a6', copper_l: '#a4d6d0', copper_d: '#3c7690', bronze: '#a87c58', bronze_d: '#7a5648', iron: '#4b5080', royal: '#3450bc', star: '#ffe9a8', rose: '#d8578e',
};
/** surfaces: [name in the kit]. Stone is calm here, the painted ashlar only where a wall is large */
export const M = { stone: 'limestone', wall: 'wall.ashlar', fine: 'marble', gold: 'gold', bronze: 'brass', copper: 'matte', roof: 'matte', iron: 'iron', cloth: 'linen', plain: 'matte' } as const;
export const frame = (x: number, y: number, z: number, rot = 0): THREE.Matrix4 => new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z);

// ------------------------------------------------------------------ shapes
/** n-sided body from [radius, height] upward: every side one flat face. Corners stand at (k + ½)·360/n unless turned, so that a flat side looks to +z */
export function facet(p: V2[], n = 8, o: { cap?: boolean; base?: boolean; turn?: number; ky?: number } = {}): Geo {
  const g = new Geo(), A = (k: number): number => ((k - 0.5) / n) * TAU + (o.turn ?? 0), P = (k: number, [r, y]: V2): V3 => [Math.sin(A(k)) * r, y, Math.cos(A(k)) * r];
  for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-5) continue; const ca = Math.cos(PI / n), dr = (b[0] - a[0]) * ca, dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1, w = TAU * Math.max(a[0], b[0]) / n;
    for (let k = 0; k < n; k++) { const m = (A(k) + A(k + 1)) / 2, nx = Math.sin(m) * (dy / l), nz = Math.cos(m) * (dy / l), ny = -dr / l, q = [P(k, a), P(k + 1, a), P(k + 1, b), P(k, b)], i0 = g.verts; q.forEach((v, j) => g.v(...v, nx, ny, nz, (k + (j === 1 || j === 2 ? 1 : 0)) * w, v[1] + (Math.abs(dy) < 0.01 ? (j < 2 ? a[0] : b[0]) : 0), 0, 0, 0, 1)); g.face(); g.quad(i0, i0 + 1, i0 + 2, i0 + 3); } }
  const lid = (q: V2, up: number): void => { if (q[0] < 1e-3) return; const c = g.v(0, q[1], 0, 0, up, 0, 0, 0, 0, 0, 1, 0), i0 = g.verts; for (let k = 0; k <= n; k++) { const v = P(k, q); g.v(...v, 0, up, 0, v[0], v[2], 0, 0, 1, 0); } for (let k = 0; k < n; k++) up > 0 ? g.tri(c, i0 + k, i0 + k + 1) : g.tri(c, i0 + k + 1, i0 + k); };
  if (o.cap !== false) lid(p[p.length - 1], 1); if (o.base) lid(p[0], -1); return g;
}
/** pointed arch from the left foot over the tip to the right foot */
export function gothic(w: number, h: number, n = 7): V2[] {
  const a = w / 2, rise = Math.min(h * 0.72, w * 0.9), ys = h - rise, R = (a * a + rise * rise) / (2 * a), c = R - a, t1 = Math.asin(Math.min(1, rise / R)), o: V2[] = [[-a, 0]]; if (ys > 0.02) o.push([-a, ys]);
  for (let i = 1; i <= n; i++) { const t = (t1 * i) / n; o.push([c - Math.cos(t) * R, ys + Math.sin(t) * R]); } const m = o.length; for (let i = m - 2; i >= 0; i--) o.push([-o[i][0], o[i][1]]); return o;
}
export const grow = (o: V2[], k: number, top = k): V2[] => { const w = Math.max(...o.map((p) => p[0])), h = Math.max(...o.map((p) => p[1])); return o.map(([x, y]) => [x * (1 + k / w), y * (1 + top / h)]); };
/** the strip between two arches, open at the foot */
export const hoop = (out: V2[], inn: V2[], d: number, bevel = 0.02): Geo => extrude([...out, ...[...inn].reverse()], d, { bevel, smooth: 32 });
export const star = (n: number, R: number, r: number, turn = 0): V2[] => Array.from({ length: n * 2 }, (_, i): V2 => { const a = (i / (n * 2)) * TAU + turn, q = i % 2 ? r : R; return [Math.sin(a) * q, Math.cos(a) * q]; }).reverse();
/** the sign of the forge: four long points, four short */
export const sign = (R: number): V2[] => Array.from({ length: 16 }, (_, i): V2 => { const a = (i / 16) * TAU, q = i % 2 ? R * 0.30 : i % 4 ? R * 0.52 : R; return [Math.sin(a) * q, Math.cos(a) * q]; }).reverse();
/** a rim of even make round the sign: from R0 out to R1, standing on z0, as high as z1 */
export function signRim(R0: number, R1: number, z0: number, z1: number): Geo { const I = sign(R0), O = sign(R1), q: [V3, V3, V3, V3][] = []; for (let i = 0; i < 16; i++) { const j = (i + 1) % 16, p = (v: V2, z: number): V3 => [v[0], v[1], z]; q.push([p(O[i], z1), p(O[j], z1), p(I[j], z1), p(I[i], z1)], [p(O[i], z0), p(O[j], z0), p(O[j], z1), p(O[i], z1)], [p(I[j], z0), p(I[i], z0), p(I[i], z1), p(I[j], z1)]); } return quads(q); }
/** a cut stone: three planes per side, pointed above, blunt or pointed below. Grows from y 0 */
export const gem = (r: number, h: number, n = 6, o: { foot?: number; shoulder?: number; turn?: number } = {}): Geo => facet([[r * (o.foot ?? 0.62), 0], [r, h * 0.16], [r * 0.88, h * (o.shoulder ?? 0.72)], [0, h]], n, { cap: false, base: true, turn: o.turn });
export { ball, box, cyl, extrude, lathe, ring, sweep, tube, sheet };

// ------------------------------------------------------------------ things
/** gold star on a wall or a gate, facing +z */
export const emblem = (b: Batch, at: V3, rot: V3 | number, R: number, color: string = C.gold): void => { b.add(extrude(sign(R), 0.1, { bevel: 0.03 }), M.gold, { at, rot, color, jitter: 0 }); };
/** a pointed window: white frame, gold lip, light behind. Stands on `at`, looks to +z */
export function windowed(b: Batch, s: Shine, at: V3, rot: number, w: number, h: number, o: { color?: string; frame?: string; deep?: number; k?: number; gold?: boolean; bars?: boolean; kind?: 'pane' | 'furnace' } = {}): void {
  const q = gothic(w, h), d = o.deep ?? 0.16; b.at(at, rot, () => {
    b.add(hoop(grow(q, 0.17, 0.2), q, d * 2, 0.03), M.stone, { at: [0, 0, 0], color: o.frame ?? C.white, jitter: 0.02 }); if (o.gold !== false) b.add(hoop(grow(q, 0.055), q, 0.06, 0.01), M.gold, { at: [0, 0, d + 0.012], color: C.gold, jitter: 0 });
    b.add(box(w + 0.5, 0.12, d * 2 + 0.12, { bevel: 0.03 }), M.stone, { at: [0, -0.05, 0.02], color: C.pale }); if (o.bars !== false && w > 0.7) { b.add(box(0.07, h * 0.94, 0.06, { bevel: 0 }), M.gold, { at: [0, h * 0.47, 0.03], color: C.bronze }); b.add(box(w, 0.07, 0.06, { bevel: 0 }), M.gold, { at: [0, h * 0.5, 0.03], color: C.bronze }); }
    s.add(extrude(q, 0.02, { bevel: 0 }), b.matrix, o.color ?? '#ffd27a', o.kind ?? 'pane', o.kind === 'furnace' ? { k: o.k ?? 1, raw: [w / 8, h / 8, 0], at: (x, y) => [x / w, y / h] } : { k: o.k ?? 1 });
  });
}
/** battlements from a to b at height y. `out` = which side is outside (+1 right of the way a→b) */
export function merlons(b: Batch, a: V2, c: V2, y: number, o: { h?: number; w?: number; gap?: number; t?: number; color?: string } = {}): void {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), w = o.w ?? 0.72, n = Math.max(1, Math.round((L + (o.gap ?? 0.5)) / (w + (o.gap ?? 0.5)))), st = L / n, h = o.h ?? 0.5, t = o.t ?? 0.42, rot = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
  b.at([(a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2], rot, () => { b.add(box(L, 0.16, t + 0.06, { bevel: 0.03 }), M.stone, { at: [0, 0.08, 0], color: C.white }); for (let i = 0; i < n; i++) { const x = (i + 0.5) * st - L / 2; b.add(box(w, h - 0.14, t, { bevel: 0.05 }), M.stone, { at: [x, 0.14 + (h - 0.14) / 2, 0], color: C.white }); b.add(box(w + 0.1, 0.07, t + 0.1, { bevel: 0.02 }), M.stone, { at: [x, h + 0.03, 0], color: C.pale }); } });
}
/** a banner that hangs from `at`, looks to +z */
export function banner(b: Batch, at: V3, rot: V3 | number, w: number, h: number, o: { color?: string; free?: number; pole?: boolean; z?: number } = {}): void {
  const col = o.color ?? C.royal, f = o.free ?? 0.5, W = (v: number): [number, number, number, number] => [0.05, 0, 0.12 * v, f * v], belly = (u: number, v: number): number => 0.05 * Math.sin(u * 5 + v * 3) * v; b.at(at, rot, () => {
    if (o.pole !== false) { b.add(tube([[-w / 2 - 0.16, 0, 0], [w / 2 + 0.16, 0, 0]], 0.045, { around: 6 }), M.gold, { color: C.gold }); for (const e of [-1, 1]) b.add(ball(0.09, 8), M.gold, { at: [e * (w / 2 + 0.2), 0, 0], color: C.gold }); }
    const tail = (u: number): number => h * (0.84 + 0.16 * (1 - Math.abs(2 * Math.abs(u - 0.5) * 2 - 1)) * 1); // swallow tail
    const g = (x0: number, x1: number, y0: number, z: number, nu = 6): Geo => sheet(nu, 7, (u, v) => { const q = x0 + (x1 - x0) * u; return [(q - 0.5) * w, -y0 - v * (tail(q) - y0), z + belly(q, v)]; }, { sway: (_u, v) => W(v) });
    b.add(g(0, 1, 0.02, 0), M.cloth, { color: col }); for (const [u0, u1] of [[0.03, 0.10], [0.90, 0.97]]) b.add(g(u0, u1, 0.02, 0.014, 1), M.cloth, { color: C.gold });
    const R = w * 0.33, cy = h * 0.40, st = sign(R); b.add(sheet(16, 1, (u, v) => { const p = st[Math.round(u * 16) % 16], x = p[0] * v, y = -cy + p[1] * v; return [x, y, 0.03 + belly(x / w + 0.5, -y / h)]; }, { sway: (u, v) => W(clamp01((cy - st[Math.round(u * 16) % 16][1] * v) / h)) }), M.cloth, { color: C.pale_gold });
  });
}
/** steep n-sided roof with a flared eave, gold on its edges and a star on top */
export function spire(b: Batch, at: V3, r: number, h: number, o: { n?: number; color?: string; turn?: number; star?: number } = {}): void {
  const n = o.n ?? 8, P: V2[] = [[r * 1.16, 0], [r * 0.86, h * 0.12], [r * 0.5, h * 0.42], [0.03, h]], A = (k: number): number => ((k - 0.5) / n) * TAU + (o.turn ?? 0); b.at(at, () => {
    b.add(facet(P, n, { cap: false, base: true, turn: o.turn }), M.copper, { color: o.color ?? C.copper, jitter: 0.02 }); b.add(facet([[r * 1.17, -0.1], [r * 1.2, -0.04], [r * 1.17, 0.03]], n, { cap: false, turn: o.turn }), M.gold, { color: C.gold });
    for (let k = 0; k < n; k++) { const s = Math.sin(A(k)), c = Math.cos(A(k)); b.add(tube(P.map(([q, y]): V3 => [s * q, y, c * q]), 0.02 + 0.016 * r, { around: 4, smooth: false, caps: false }), M.copper, { color: C.copper_l, jitter: 0 }); }
    b.add(lathe([[0, 0], [0.07 * r + 0.03, 0.02], [0.05, 0.16], [0.11 * r + 0.05, 0.3], [0.05, 0.46], [0, 0.5]], 8), M.gold, { at: [0, h - 0.14, 0], color: C.gold }); if (o.star) b.add(extrude(sign(o.star), 0.08, { bevel: 0.02 }), M.gold, { at: [0, h + 0.3 + o.star * 0.8, 0], color: C.gold });
  });
}
/** round band of stone with a gold line: string courses, cornices */
export const belt = (b: Batch, r: number, y: number, n = 8, o: { h?: number; out?: number; gold?: boolean; color?: string; turn?: number } = {}): void => { const h = o.h ?? 0.22, e = o.out ?? 0.12; b.add(facet([[r, -0.02], [r + e, h * 0.35], [r + e, h * 0.8], [r, h]], n, { cap: false, turn: o.turn }).move(0, y, 0), M.stone, { color: o.color ?? C.white, jitter: 0.01 }); if (o.gold !== false) b.add(facet([[r + e * 0.4, 0], [r + e * 0.9, 0.02], [r + e * 0.9, 0.08], [r + e * 0.4, 0.1]], n, { cap: false, turn: o.turn }).move(0, y - 0.09, 0), M.gold, { color: C.gold, jitter: 0 }); };
/** a strong foot in the shape of a lion's paw: broad and low, four toes apart from each other, a gold claw on each. Toes to +z */
export function paw(b: Batch, at: V3, rot: number, k = 1, color: string = C.bronze): void { b.at(at, rot, () => { b.add(ball(0.31 * k, 10), M.bronze, { at: [0, 0.22 * k, -0.02 * k], scale: [1.28, 0.74, 1.2], color }); for (const x of [-1.5, -0.5, 0.5, 1.5]) { const z = (0.33 - 0.045 * x * x) * k; b.add(ball(0.135 * k, 8), M.bronze, { at: [x * 0.215 * k, 0.13 * k, z], rot: [0, x * 0.12, 0], scale: [0.94, 1.0, 1.15], color }); b.add(facet([[0.045 * k, 0], [0, 0.12 * k]], 4, { cap: false }).rot(Math.PI / 2 + 0.75, 0, 0), M.iron, { at: [x * 0.225 * k, 0.10 * k, z + 0.12 * k], rot: [0, x * 0.12, 0], color: '#3a2a4a' }); } }); }
/** the leg above it, in the air from `top` to the paw at `foot` (local to b): a round shoulder, a bend forward and a hock behind. f = where the toes point, as an angle about y */
export function beastLeg(b: Batch, top: V3, foot: V3, f: number, k = 1, color: string = C.bronze): void {
  const fx = Math.sin(f), fz = Math.cos(f), at = (t: number, lean: number): V3 => [top[0] + (foot[0] - top[0]) * t + fx * lean * k, top[1] + (foot[1] - top[1]) * t, top[2] + (foot[2] - top[2]) * t + fz * lean * k], R = [0.20, 0.27, 0.22, 0.13, 0.12, 0.15];
  b.add(tube([at(0, 0), at(0.2, 0.10), at(0.46, 0.12), at(0.68, -0.13), at(0.84, -0.06), at(0.97, 0)], (t) => { const q = Math.min(4.999, t * 5), i = Math.floor(q); return (R[i] + (R[i + 1] - R[i]) * (q - i)) * k; }, { around: 8, seg: 12 }), M.bronze, { color }); b.add(ball(0.10 * k, 8), M.bronze, { at: at(0.68, -0.22), color }); paw(b, foot, f, k, color);
}
/** turn a place list into matrices */
export const spots = (l: [V3, V3 | number, number | V3][]): THREE.Matrix4[] => l.map(([p, r, s]) => xform(p, r, s, new THREE.Matrix4()));
/** eight-sided, with a flat side down */
export const octagon = (r: number): V2[] => Array.from({ length: 8 }, (_, i): V2 => { const a = -((i + 0.5) / 8) * TAU; return [Math.sin(a) * r, Math.cos(a) * r]; });
export const disk = (r: number, n = 20): V2[] => Array.from({ length: n }, (_, i): V2 => { const a = -(i / n) * TAU; return [Math.sin(a) * r, Math.cos(a) * r]; });
/** a round window: stone ring, gold lip, light behind, eight spokes if it is large. Centre at `at`, looks to +z */
export function rose(b: Batch, s: Shine, at: V3, rot: V3 | number, r: number, o: { color?: string; k?: number } = {}): void {
  b.at(at, rot, () => { b.add(extrude(disk(r + 0.2), 0.3, { bevel: 0.04, holes: [disk(r)], smooth: 40 }), M.stone, { color: C.white, jitter: 0 }); b.add(extrude(disk(r + 0.05), 0.08, { bevel: 0.015, holes: [disk(r - 0.04)], smooth: 40 }), M.gold, { at: [0, 0, 0.15], color: C.gold, jitter: 0 });
    if (r > 0.45) { for (let k = 0; k < 4; k++) b.add(box(0.06, r * 2, 0.06, { bevel: 0 }), M.gold, { at: [0, 0, 0.03], rot: [0, 0, (k * PI) / 4], color: C.bronze }); b.add(extrude(sign(r * 0.5), 0.08, { bevel: 0.02 }), M.gold, { at: [0, 0, 0.06], color: C.gold }); } s.add(extrude(disk(r), 0.02, { bevel: 0 }), b.matrix, o.color ?? '#ffd27a', 'pane', { k: o.k ?? 1 }); });
}
/** plain quads in the order they are given, each with its own flat normal: [a, b, c, d] counter-clockwise from outside */
export function quads(q: [V3, V3, V3, V3][]): Geo { const g = new Geo(); for (const [a, b, c, d] of q) { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const i0 = g.verts; for (const p of [a, b, c, d]) g.v(...p, nx, ny, nz, ...p, nx, ny, nz); g.face(); g.quad(i0, i0 + 1, i0 + 2, i0 + 3); } return g; }
/** sheets of copper on one plane (corners counter-clockwise from outside, a→b along the eave): every plate its own tone, as rain has left it */
export function plates(b: Batch, a: V3, c: V3, d: V3, e: V3, nu: number, nv: number, seed = 1): void {
  const tone: [V3, V3, V3, V3][][] = [[], [], []], P = (u: number, v: number): V3 => [0, 1, 2].map((k) => (a[k] * (1 - u) + c[k] * u) * (1 - v) + (e[k] * (1 - u) + d[k] * u) * v) as unknown as V3; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) tone[plateTone(i, j, seed)].push([P(i / nu, j / nv), P((i + 1) / nu, j / nv), P((i + 1) / nu, (j + 1) / nv), P(i / nu, (j + 1) / nv)]);
  tone.forEach((q, k) => q.length && b.add(quads(q), M.copper, { color: PLATE[k], jitter: 0 }));
}
export const PLATE = ['#5694a6', '#629fac', '#4c889e'], plateTone = (i: number, j: number, s: number): number => { const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233 + s * 37.7) * 43758.5453) % 1; return h < 0.5 ? 0 : h < 0.76 ? 1 : 2; };
/** gable roof along x: ridge at y h, eaves at y 0, half depth d */
export function gable(b: Batch, at: V3, rot: number, w: number, d: number, h: number, color: string = C.copper): void {
  const a = w / 2, t = 0.1; b.at(at, rot, () => { const np = Math.max(2, Math.round(w / 0.9)); plates(b, [-a, 0, d], [a, 0, d], [a, h, 0], [-a, h, 0], np, 2, w); plates(b, [a, 0, -d], [-a, 0, -d], [-a, h, 0], [a, h, 0], np, 2, w + 1); b.add(quads([[[-a, -t, d], [a, -t, d], [a, 0, d], [-a, 0, d]], [[a, -t, -d], [-a, -t, -d], [-a, 0, -d], [a, 0, -d]], [[a, -t, d], [a, -t, -d], [a, h, 0], [a, h, 0]], [[-a, -t, -d], [-a, -t, d], [-a, h, 0], [-a, h, 0]]]), M.copper, { color, jitter: 0.02 });
    const n = Math.max(2, Math.round(w / 0.9)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = -a + 0.04 + ((w - 0.08) * i) / n; b.add(tube([[x, 0.03, s * d], [x, h + 0.03, 0]], 0.04, { around: 4, smooth: false }), M.copper, { color: C.copper_l, jitter: 0 }); } b.add(box(w + 0.16, 0.12, 0.2, { bevel: 0.03 }), M.gold, { at: [0, h + 0.05, 0], color: C.gold }); });
}
import { beam } from '@/kit';
/** a straight piece from a to b with sharp corners */
export const beamed = (a: V3, c: V3, w: number, h = w): Geo => beam(a, c, w, h, { bevel: 0, wobble: 0 });

/** gold ivy: a stem along P with leaves to both sides, and a white star here and there. `out` = away from the wall at a point of it */
export function ivy(b: Batch, P: V3[], out: (p: V3) => V3, k = 1, seed = 1): void {
  // real ivy: leaves of five points that hang with the tip down, each over the one below it, close to the stone; the stem and the wall show between them
  b.add(tube(P, 0.045 * k, { around: 4 }), M.gold, { color: '#a8924a' }); const tone: [V3, V3, V3, V3][][] = [[], [], []], m = new THREE.Matrix4(), v = new THREE.Vector3(), H: V2[] = [[0.14, 0.13], [0.32, 0.01], [0.24, -0.15], [0.27, -0.30], [0.13, -0.38]];
  for (let j = 0; j < P.length; j++) { const p = P[j], o = out(p), a = Math.atan2(o[0], o[2]), h = (n: number): number => Math.abs(Math.sin(seed * 17.3 + j * 9.7 + n * 5.1)), thin = 1 - 0.35 * j / P.length; for (const e of [-1, 1]) { if (h(e + 7) < 0.22) continue; const q = (0.80 + 0.36 * h(e)) * k * thin, sx = e * (0.16 + 0.22 * h(e + 2)) * k * thin, l = 0.05 + 0.02 * ((j * 2 + (e > 0 ? 1 : 0)) % 4);
    xform([p[0] + o[0] * l + o[2] * sx, p[1] + 0.1 * h(e + 4), p[2] + o[2] * l - o[0] * sx], [0.10, a, e * (0.05 + 0.34 * h(e + 3))], q, m); const at = (x: number, y: number, z: number): V3 => { v.set(x, y, z).applyMatrix4(m); return [v.x, v.y, v.z]; }, O = at(0, 0, 0.02), I = at(0, -0.18, 0.022), T = at(0, -0.64, 0), R = H.map(([x, y]) => at(x, y, 0)), L = H.map(([x, y]) => at(-x, y, 0));
    tone[Math.floor(h(e + 1) * 2.99)].push([O, I, R[1], R[0]], [I, R[3], R[2], R[1]], [I, T, R[4], R[3]], [O, L[0], L[1], I], [I, L[1], L[2], L[3]], [I, L[3], L[4], T]); } }
  tone.forEach((q, i) => q.length && b.add(quads(q), M.gold, { color: ['#eed98c', '#d9bd62', '#bb9c48'][i], jitter: 0 }));
  for (let j = 1; j < P.length; j += 2) { const o = out(P[j]), a = Math.atan2(o[0], o[2]), h = Math.abs(Math.sin(seed * 17.3 + j * 7.1)); if (h > 0.55) b.add(extrude(sign(0.17 * k), 0.05, { bevel: 0.01 }), M.plain, { at: [P[j][0] + o[0] * 0.14, P[j][1] + 0.1, P[j][2] + o[2] * 0.14], rot: [0, a, h * 3], color: '#fff6e0' }); }
}
/** a way up a flat wall that looks to +z: from (x, 0) to (x + dx, h), with a few turns */
export const climb = (x: number, dx: number, h: number, z: number, seed = 1, n = 9): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return [x + dx * t + 0.22 * Math.sin(t * 7 + seed * 2.1), h * t, z]; });
