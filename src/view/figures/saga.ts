/** Saga — a knight who was broken once and mended with gold, and is harder for it. Blue-grey steel with seams of gold in it, one shoulder in armour, a ponytail the colour of deep ice that the wind has got hold of, and a longsword almost as tall as she is, cracked in four places and whole. */
import * as THREE from 'three';
import { clamp, clamp01, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, LOD, M, ball, geo, lathe, link, lock, loft, plate, rod, sheet, tube, type P3, type PartOpts, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { bowKnot, hand, head, limb, props, ribbon } from './parts';
import { NO_BOW, type Dims, type FigInput, type HeroFigure, type HeroSpec, type Perf, type WeaponDef } from './figure';
import { ease, track, type Pose } from './pose';

const D: Dims = { hipY: 0.575, hipW: 0.070, legU: 0.235, legL: 0.235, ankleY: 0.082, waistY: 0.625, neckY: 0.945, shoulderY: 0.875, shoulderW: 0.132, armU: 0.180, armL: 0.190, eyeY: 0.228, topY: 0.545 };
const W: WeaponDef = { kind: 'blade', ...NO_BOW, trigger: [0, 0, 0.030], fore: [0, 0, -0.105], root: [0, 0, 0.20], tip: [0, 0, 1.17] };
/** what an outfit may change */
const C = { main: '#afbfda', second: '#2a3a7c', lining: '#cfdbf4', metal: '#f2bd4b', hair: '#aad4fa', hairD: '#7aabec', hairL: '#5f84de' };
const SKIN = '#fff0ea', MEND = '#ffc447', /** steel that lies under other steel, and what it all stands on */ UNDER = '#7b90b8', SOLE = '#2a2d48';
const SEAM: [number, number][] = [[0.150, 0.215], [0.176, 0.150], [0.163, 0.092], [0.186, 0.030], [0.170, -0.022], [0.146, -0.064], [0.158, -0.112], [0.138, -0.160]];
const FACE: FaceStyle = {
  eye: { x: 0.096, w: 0.057, h: 0.049, inner: -0.007, outer: 0.007, peak: 0.30, square: 2.7, lash: 0.0150, wing: [0.020, 0.012], spikes: 1, crease: 0.011, colour: '#24305e' },
  iris: { w: 0.040, h: 0.051, top: '#2c5fb0', mid: '#5aa6ea', low: '#c9f4ff', ring: '#1d3670', pupil: '#16254f' },
  brow: { y: 0.094, w: 0.043, t: 0.0110, arch: 0.007, colour: '#5f8cc8' }, mouth: { y: -0.110, w: 0.034, line: '#a34a58' },
  skin: { base: SKIN, shade: '#e6b3b4', line: '#b98a9c', blush: '#f59aa2' },
  marks(g, s) { // the scar: from the hairline past her left eye down to the jaw, with two side branches. The thread of light in it is modelled (build)
    const seam = (p: [number, number][], w: number): void => { for (const [k, c] of [[2.0, '#b87a3a'], [1.1, '#ffd98a']] as const) for (let i = 0; i < p.length - 1; i++) brush(g, (t) => [lerp(p[i][0], p[i + 1][0], t), lerp(p[i][1], p[i + 1][1], t)], () => w * k * (1 - 0.45 * i / p.length), c, 6); };
    seam(SEAM, 0.0066); seam([[0.170, -0.022], [0.206, -0.044], [0.232, -0.036]], 0.0048); seam([[0.146, -0.064], [0.116, -0.074], [0.098, -0.090]], 0.0044);
    brush(g, (t) => [0.002 + 0.004 * t, -0.052 - 0.012 * t], (t) => 0.0045 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
const V3 = THREE.Vector3, L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
/** the tail does not hang, it is carried: out to her left, where one sees it from in front too, and back in again at the end */
const PONY: P3[] = [[0, 0.520, -0.215], [0.036, 0.548, -0.335], [0.130, 0.455, -0.425], [0.246, 0.272, -0.430], [0.338, 0.050, -0.385], [0.364, -0.180, -0.340], [0.318, -0.410, -0.330]];
/** the two long halves of the riding skirt: where each of them swings, down her back */
const TAIL = (s: number): P3[] => [[s * 0.072, 0.612, -0.078], [s * 0.112, 0.490, -0.140], [s * 0.146, 0.350, -0.184], [s * 0.172, 0.205, -0.214]];
const CHAINS: ChainDef[] = [
  { name: 'pony', parent: 'head', pts: PONY.map(L), hz: 1.55, damp: 0.36, lag: 0.036, max: 0.70, hang: 0.16, wave: 0.030, soft: 0.90 },
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'sideL' : 'sideR', parent: 'head', pts: [L([s * 0.232, 0.200, 0.105]), L([s * 0.236, 0.060, 0.125]), L([s * 0.218, -0.095, 0.130])], hz: 1.9, damp: 0.24, lag: 0.026, max: 0.62, hang: 0.34 })),
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'tailL' : 'tailR', parent: 'hips', pts: TAIL(s), hz: 1.45, damp: 0.34, lag: 0.066, max: 1.00, hang: 0.30, wave: 0.036, soft: 0.88 })),
  { name: 'seal', parent: 'bow', pts: [[0, 0.945, -0.205], [0, 0.880, -0.235], [0, 0.800, -0.250]], hz: 1.7, damp: 0.16, lag: 0.040, max: 1.5, hang: 0.85 },
];

/** Steel cut flat: two bevels on either side of a sharp ridge. prof: [distance along the blade, half width]; both ends may be sheared (distance per unit of width) */
function blade(prof: readonly (readonly [number, number])[], th: (y: number) => number, sh: readonly [number, number] = [0, 0]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], a = new V3(), b = new V3(), n = new V3(), q = [new V3(), new V3(), new V3(), new V3()], z0 = prof[0][0], z1 = prof[prof.length - 1][0];
  for (const s of [1, -1]) for (const h of [1, -1]) for (let i = 0; i < prof.length - 1; i++) {
    const [ya, wa] = prof[i], [yb, wb] = prof[i + 1], ta = (ya - z0) / (z1 - z0), tb = (yb - z0) / (z1 - z0), ka = lerp(sh[0], sh[1], ta), kb = lerp(sh[0], sh[1], tb); q[0].set(0, s * th(ya), ya); q[1].set(h * wa, 0, ya + ka * h * wa); q[2].set(0, s * th(yb), yb); q[3].set(h * wb, 0, yb + kb * h * wb);
    const k = P.length / 3; n.crossVectors(a.subVectors(q[1], q[0]), b.subVectors(q[2], q[0])); if (n.lengthSq() < 1e-12) n.crossVectors(a.subVectors(q[3], q[1]), b.subVectors(q[2], q[1])); n.normalize(); const turn = n.y * s < 0; if (turn) n.negate();
    for (const [j, u, t] of [[0, 0.5, ta], [1, 0.5 + h * 0.5, ta], [2, 0.5, tb], [3, 0.5 + h * 0.5, tb]] as const) { P.push(q[j].x, q[j].y, q[j].z); N.push(n.x, n.y, n.z); U.push(u, t); }
    if (turn) I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  return geo(P, N, U, I);
}
/** A crack in the blade: a jagged band that lies on both faces, over the ridge and down the other side. way: [across −1..1, along, half width]; thick and thin as it comes */
function crack(way: readonly (readonly [number, number, number])[], wd: (y: number) => number, th: (y: number) => number): THREE.BufferGeometry {
  const W: [number, number, number][] = []; way.forEach((a, i) => { const b = way[i - 1]; if (b && a[0] * b[0] < 0) { const t = b[0] / (b[0] - a[0]); W.push([0, lerp(b[1], a[1], t), lerp(b[2], a[2], t)]); } W.push([a[0], a[1], a[2]]); });
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], n = new V3();
  for (const s of [1, -1]) for (let i = 0; i < W.length - 1; i++) {
    const k = P.length / 3, h = W[i][0] + W[i + 1][0] > 0 ? 1 : -1; n.set(h * th(0.6) / 0.044, 1, 0).normalize();
    for (const q of [0, 1]) for (const e of [1, -1]) { const j = i + q, [x, y, w] = W[j], A = W[Math.max(0, j - 1)], B = W[Math.min(W.length - 1, j + 1)], dx = (B[0] - A[0]) * 0.044, dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, X = x * wd(y) * 1.012 - (dy / l) * w * e * (Math.abs(x) > 0.99 || x === 0 ? 0 : 1), Y = y + (Math.abs(x) > 0.99 || x === 0 ? Math.sign(dx || 1) * w * e * 1.15 : (dx / l) * w * e); P.push(X, s * (th(Y) * Math.max(0, 1 - Math.abs(X) / wd(Y)) + 0.0016), Y); N.push(n.x, s * n.y, 0); U.push(q, (e + 1) / 2); }
    const a = new V3(P[k * 3 + 3] - P[k * 3], 0, P[k * 3 + 5] - P[k * 3 + 2]), b = new V3(P[k * 3 + 6] - P[k * 3], 0, P[k * 3 + 8] - P[k * 3 + 2]), b2 = new V3(P[k * 3 + 9] - P[k * 3], 0, P[k * 3 + 11] - P[k * 3 + 2]), up = (a.z * b2.x - a.x * b2.z || a.z * b.x - a.x * b.z) * s > 0; if (up) I.push(k, k + 1, k + 3, k, k + 3, k + 2); else I.push(k, k + 3, k + 1, k, k + 2, k + 3);
  }
  return geo(P, N, U, I);
}
/** ice: darker where it is gathered, and a deep blue at the ends */
const HC = [C.hairD, C.hair, C.hairL].map((c) => new THREE.Color(c)), hc = new THREE.Color();
const ice = (v: number): THREE.Color => hc.copy(HC[0]).lerp(HC[1], smooth(0.0, 0.30, v)).lerp(HC[2], smooth(0.58, 1.0, v));
/** the same builder, leaving out what nobody can see */
const only = (b: FigureBuilder, keep: NonNullable<PartOpts['keep']>): FigureBuilder => { const c = Object.create(b) as FigureBuilder; c.add = (g, o) => { b.add(g, { ...o, keep }); return c; }; return c; };
/** a point of her face in the measure of the drawing (metres from the middle of the eyes), lifted off the skin */
const onFace = (x: number, y: number, up: number): P3 => { const a = x / 0.235, h = D.eyeY + y, R: [number, number, number][] = [[0.066, 0.155, 0.150], [0.137, 0.210, 0.196], [0.228, 0.222, 0.212], [0.342, 0.246, 0.222], [0.444, 0.212, 0.196], [0.513, 0.128, 0.120]]; let i = 0; while (i < R.length - 2 && h > R[i + 1][0]) i++; const t = clamp01((h - R[i][0]) / (R[i + 1][0] - R[i][0])), w = lerp(R[i][1], R[i + 1][1], t), f = lerp(R[i][2], R[i + 1][2], t) + 0.006, sx = Math.sin(a), cz = Math.cos(a); /* the drawing is wound around an axis 3 cm behind the neck */ let r = 0.24; for (let k = 0; k < 8; k++) { const px = sx * r, pz = cz * r - 0.03, e = Math.hypot(px / w, pz / f); r /= e; } return [sx * (r + up), h, cz * (r + up) - 0.03]; };

function build(b: FigureBuilder, d: Dims): void {
  const far = LOD.k > 2, steel = { mat: M.steelplate, color: C.main } as const, gold = { mat: M.gold, color: C.metal } as const;
  head(only(b, (p) => p.z > 0.05 || (p.y < 0.24 && p.z > -0.11) || p.y < 0.12), d, { skin: SKIN, cheek: 0.218, jaw: 0.050, neck: 0.046 });
  for (const [s, r] of [[SEAM, 0.0042], [[[0.170, -0.022], [0.206, -0.044], [0.232, -0.036]], 0.0032], [[[0.146, -0.064], [0.116, -0.074], [0.098, -0.090]], 0.0030]] as [[number, number][], number][]) b.add(tube(s.map(([x, y]) => onFace(x, y, 0.0015)), (t) => r * (1 - 0.5 * t), 4, (s.length - 1) * 2, 0.6, [0.6, 0, 1]), { bone: 'head', mat: M.glow, glow: 0.7, color: MEND, ao: '', ink: 0, fine: true });
  // ---- hair: combed up into a tail as long as she is; a fringe with a parting, two strands beside the face
  const MID = L([0, d.eyeY + 0.03, -0.010]), seen = (p: THREE.Vector3, n: THREE.Vector3): boolean => { const x = p.x - MID[0], y = p.y - MID[1], z = p.z - MID[2]; return n.x * x + n.y * y + n.z * z > -0.01 || x * x + y * y + z * z > 0.090; };
  /** one lock. light = it carries a piece of the gleam round the head; v0, v1 = from which to which shade of ice it goes */
  const strand = (pts: P3[], w: number, o: { light?: boolean; th?: number; root?: number; belly?: number; blunt?: number; steps?: number; seg?: number; v0?: number; v1?: number; chain?: [string, number]; up?: P3; all?: boolean } = {}): void => { const v0 = o.v0 ?? 0.06, v1 = o.v1 ?? 1; b.add(lock(pts.map(L), { w, th: o.th ?? 0.44, root: o.root ?? 0.72, belly: o.belly ?? 0.46, blunt: o.blunt, from: o.up ? undefined : MID, up: o.up, seg: o.seg ?? 6, steps: o.steps ?? 7 }), { bone: 'head', abs: true, keep: o.chain || o.all ? undefined : seen, skin: o.chain ? (_u, v): Skin => { const k = link(o.chain![0], o.chain![1], clamp01((v - 0.18) / 0.82)); return ['head', 'head', 0, k[0], k[1], k[2], smooth(0.10, 0.42, v)]; } : undefined, mat: M.hair, color: (_p, _u, v) => ice(lerp(v0, v1, v)), ao: o.chain?.[0] === 'pony' ? '' : 'head', aoMul: 0.6, crown: o.light ? MID : undefined, band: 0.44 }); };
  strand([[0.050, 0.562, -0.020], [0.014, 0.566, 0.130], [-0.056, 0.484, 0.246], [-0.114, 0.402, 0.266], [-0.170, 0.352, 0.242]], 0.064, { light: true, steps: 8 });
  strand([[0.046, 0.562, -0.030], [-0.064, 0.552, 0.100], [-0.162, 0.462, 0.172], [-0.230, 0.352, 0.138], [-0.262, 0.240, 0.090], [-0.286, 0.150, 0.060]], 0.072, { light: true, steps: 9 });
  strand([[0.055, 0.562, -0.020], [0.102, 0.560, 0.130], [0.118, 0.478, 0.240], [0.142, 0.402, 0.256], [0.196, 0.350, 0.232]], 0.054, { light: true, steps: 7 });
  strand([[0.056, 0.562, -0.030], [0.146, 0.540, 0.086], [0.214, 0.440, 0.150], [0.250, 0.332, 0.118], [0.278, 0.226, 0.080]], 0.070, { light: true, steps: 8 });
  strand([[0.054, 0.560, -0.010], [0.056, 0.562, 0.140], [0.026, 0.480, 0.262], [0.000, 0.404, 0.290], [-0.022, 0.348, 0.292]], 0.042, { steps: 7 });
  for (const s of [1, -1]) strand([[s * 0.140, 0.500, 0.060], [s * 0.222, 0.380, 0.104], [s * 0.250, 0.180, 0.118], [s * 0.230, 0.000, 0.126], [s * 0.206, s > 0 ? -0.190 : -0.110, 0.134]], 0.050, { root: 0.95, belly: 0.40, steps: 9, chain: [s > 0 ? 'sideL' : 'sideR', 2] });
  // swept up from the nape and the temples to the ring
  for (const [a, y, w, l] of [[-1.86, 0.235, 0.088, 1], [1.86, 0.235, 0.088, 1], [-1.22, 0.160, 0.084, 1], [1.22, 0.160, 0.084, 1], [-0.66, 0.100, 0.082, 0], [0.66, 0.100, 0.082, 0], [0, 0.060, 0.078, 0]] as const) strand([[Math.sin(a) * 0.200, y, -Math.cos(a) * 0.170 - 0.020], [Math.sin(a) * 0.258, y + 0.130, -Math.cos(a) * 0.240 - 0.016], [Math.sin(a) * 0.196, 0.450, -Math.cos(a) * 0.190 - 0.060], [Math.sin(a) * 0.030, 0.530, -0.212]], w, { th: 0.36, root: 0.30, belly: 0.5, blunt: 0.2, v0: 0.34, v1: 0.10, light: !!l });
  b.add(loft([{ y: 0.070, w: 0, f: 0, b: 0, z: -0.150 }, { y: 0.110, w: 0.110, f: 0.02, b: 0.084, z: -0.100 }, { y: 0.160, w: 0.196, f: 0.07, b: 0.150, z: -0.064 }, { y: 0.220, w: 0.246, f: 0.150, b: 0.212, z: -0.034 }, { y: 0.340, w: 0.262, f: 0.215, b: 0.236, z: -0.014 }, { y: 0.445, w: 0.250, f: 0.236, b: 0.214, z: -0.006 }, { y: 0.530, w: 0.172, f: 0.166, b: 0.150, z: -0.004 }, { y: 0.570, w: 0, f: 0, b: 0, z: 0 }], { seg: 12, sub: 1 }), { bone: 'head', mat: M.hair, color: (p) => ice(0.30 - 0.26 * smooth(0.10, 0.36, Math.hypot(p.x, p.z + 0.10))), ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.10 || p.y > 0.44 || (Math.abs(p.x) > 0.16 && p.y > 0.34), uv: () => [0.9, -1], along: 0.35 });
  const tail = (x: number, z: number, e: number, w: number, k = 1, v1 = 1): void => strand(PONY.map((p, i) => [p[0] + x * Math.sin(Math.min(1, i / 2.6) * 1.571) + e * Math.max(0, i - 3) * 0.026, lerp(0.520, p[1], i === 0 ? 1 : k), p[2] + z * Math.min(1, i / 2)] as P3), w, { th: 0.66, up: [0, 0.25, -1], root: 0.36, belly: 0.50, steps: far ? 6 : 10, v0: 0, v1, chain: ['pony', 6] });
  tail(0, -0.034, 0.25, 0.112); tail(0.074, 0.014, 0.85, 0.096, 0.93); tail(-0.074, 0.014, -0.85, 0.096, 0.86, 0.9); if (!far) tail(0.010, 0.060, 0.1, 0.084, 0.80, 0.85);
  // what holds the tail: a gold ring and a bow in her colour; a plain circlet with one point
  b.add(lathe([[0.034, -0.024], [0.060, -0.020, 0.005], [0.060, 0.020, 0.005], [0.034, 0.024]], 9), { bone: 'head', at: [0, 0.532, -0.258], rot: [-1.35, 0, 0], ...gold, ao: '' }); b.add(ball(0.056, 7, 0.9, 1.1), { bone: 'head', at: [0, 0.508, -0.206], mat: M.hair, color: C.hairD, ao: 'head', aoMul: 0.7, fine: true, uv: () => [0.9, -1] }); bowKnot(b, 'head', [0, 0.580, -0.262], 0.166, { tint: true, rot: [-0.62, Math.PI, 0] });
  b.add(tube([[0.248, 0.404, -0.020], [0.226, 0.424, 0.104], [0.150, 0.440, 0.208], [0.062, 0.424, 0.258], [0.016, 0.402, 0.272], [-0.050, 0.428, 0.260], [-0.150, 0.446, 0.208], [-0.236, 0.424, 0.104], [-0.262, 0.398, -0.020]], (t) => 0.0090 + 0.0060 * Math.pow(Math.sin(Math.PI * t), 8), 5, 14, 0.8, [0, 1, 0]), { bone: 'head', ...gold, ao: '' });
  b.add(lathe([[0, -0.046], [0.018, 0, 0], [0, 0.032]], 4), { bone: 'head', at: [0.030, 0.400, 0.290], rot: [0.16, 0.1, 0], ...gold, ao: '', fine: true });
  b.both((s) => { b.add(lathe([[0, -0.062], [0.014, -0.040, 0], [0.004, 0]], 5), { bone: 'head', at: [s * 0.236, d.eyeY - 0.060, 0.010], ...gold, ao: '', fine: true }); });
  // ---- a navy gambeson with a high collar; over it a breastplate that was split from the shoulder to the ribs and mended
  b.add(loft([{ y: 0.545, w: 0.112, f: 0.100 }, { y: 0.625, w: 0.084, f: 0.074 }, { y: 0.720, w: 0.100, f: 0.090 }, { y: 0.860, w: 0.112, f: 0.090 }, { y: 0.905, w: 0.062, f: 0.060 }], { seg: 12, sub: 1 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.58, 0.66, p.y)], mat: M.cloth, color: C.second, ao: 'body' });
  b.add(loft([{ y: 0.884, w: 0.070, f: 0.066 }, { y: 0.930, w: 0.062, f: 0.062 }, { y: 0.958, w: 0.070, f: 0.072 }], { seg: 12, sub: 1, wall: 0.008, warp: (p, a, v) => { p.y -= v * 0.026 * Math.pow(0.5 + 0.5 * Math.cos(a), 3); } }), { bone: 'chest', abs: true, mat: M.cloth, color: C.second, ao: '', pat: 'trim', pal: 'gold', uv: (_p, u, v) => [u, 1 - v] });
  const ridge = (k: number) => (p: THREE.Vector3, a: number): void => { const c = Math.max(0, Math.cos(a)); p.z += k * Math.pow(c, 9); };
  b.add(loft([{ y: 0.694, w: 0.096, f: 0.092, b: 0.084 }, { y: 0.704, w: 0.110, f: 0.108, b: 0.094 }, { y: 0.765, w: 0.134, f: 0.134, b: 0.108 }, { y: 0.825, w: 0.140, f: 0.138, b: 0.112 }, { y: 0.872, w: 0.116, f: 0.106, b: 0.096 }, { y: 0.896, w: 0.080, f: 0.072 }], { seg: 18, sub: 1, warp: (p, a) => { ridge(0.016)(p, a); p.y -= 0.026 * Math.pow(Math.max(0, Math.cos(a)), 3) * (p.y < 0.75 ? 1 : 0); } }), { bone: 'chest', abs: true, mat: M.steelplate, color: (p) => (p.y < 0.72 ? UNDER : C.main), ao: 'body', aoMul: 0.5, pat: 'mend', pal: 'gold', uv: (p) => [p.z > 0 ? 0.48 + p.x / 0.300 : 0.50 - p.x / 0.34, (p.y - 0.66) / 0.25] });
  // two plates below it that move with the waist
  for (const [y, w] of [[0.690, 0.100], [0.664, 0.094]] as const) b.add(loft([{ y: y - 0.030, w: w + 0.005, f: w - 0.004, b: w - 0.010 }, { y: y - 0.022, w: w + 0.010, f: w + 0.002, b: w - 0.004 }, { y: y + 0.014, w, f: w - 0.008, b: w - 0.012 }], { seg: 14, sub: 1, warp: (p, a) => { ridge(0.012)(p, a); p.y -= 0.020 * Math.pow(Math.max(0, Math.cos(a)), 3); } }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', y > 0.68 ? 0.15 : 0.4], mat: M.steelplate, color: y > 0.68 ? UNDER : '#98aacb', ao: '', fine: y < 0.68 });
  b.add(lathe([[0, 0.014], [0.024, 0.004, 0], [0, -0.006]], 4).rotateX(Math.PI / 2), { bone: 'chest', abs: true, at: [0, 0.846, 0.146], rot: [-0.35, 0, 0], scale: [0.8, 1.5, 1], ...gold, ao: '' });
  // ---- the riding skirt in her colour: short in front and open, two long halves behind that fly
  const leg = (p: THREE.Vector3): [string, string, number] => ['hips', p.x > 0 ? 'legUL' : 'legUR', smooth(0.57, 0.40, p.y) * 0.62 * clamp01(Math.abs(p.x) / 0.07)];
  b.both((s, t) => { const half = (o: number) => (u: number, v: number, q: THREE.Vector3): void => { const a = lerp(0.20, 3.00, u), w = smooth(0.12, 0.90, u), r = lerp(0.098, lerp(0.196, 0.262, w), Math.pow(v, 0.86)) + 0.016 * v * Math.sin(u * 15.5 + 0.6) + o, len = lerp(0.205, 0.430, Math.pow(w, 1.2)) * (1 - 0.34 * Math.pow(Math.max(0, u * 2 - 1.2), 1.6)); q.set(s * Math.sin(a) * r * 1.06, 0.628 - v * len, Math.cos(a) * r); }, skin = (u: number, v: number, p: THREE.Vector3): Skin => { const l = leg(p), c = link('tail' + t, 3, v); return [l[0], l[1], l[2], c[0], c[1], c[2], smooth(0.22, 0.62, u)]; };
    b.add(sheet(half(0.004), 13, 5, { thick: 0, single: true, flip: s < 0 }), { bone: 'hips', abs: true, mat: M.cloth, tint: true, ao: 'body', aoMul: 0.5, pat: 'trim', pal: 'gold', uv: (_p, u, v) => [u, (1 - v) * 1.15], fold: 5, skin }); b.add(sheet(half(-0.004), 13, 5, { thick: 0, single: true, flip: s > 0 }), { bone: 'hips', abs: true, mat: M.cloth, color: C.lining, ao: '', skin }); });
  // three pointed tassets, two on the side of the shoulder plate
  ([[0.54, 0.96, 0.236, 1], [1.46, 1.06, 0.214, 0], [-0.66, 1.0, 0.222, 1]] as const).forEach(([a0, wd, len, top]) => b.add(sheet((u, v, o) => { const q = (u - 0.5) * 2, w = lerp(0.70, 1, Math.sin(Math.min(1, v * 1.7) * 1.571)) * (v > 0.56 ? 1 - Math.pow((v - 0.56) / 0.44, 1.3) * 0.97 : 1), a = a0 + q * 0.42 * wd * w, r = lerp(0.104, 0.206, Math.pow(v, 0.90)) + 0.022 + top * 0.006 + 0.016 * (1 - q * q) * Math.sin(Math.PI * (0.2 + 0.8 * v)); o.set(Math.sin(a) * r * 1.06, 0.632 - v * len, Math.cos(a) * r); }, 4, 5, { thick: 0.014 }), { bone: 'hips', abs: true, ...steel, ao: '', pat: a0 > 1 ? 'none' : 'mend', pal: 'gold', uv: (_p, u, v) => [u, 0.15 + v * 0.8], skin: (_u, _v, p) => leg(p) }));
  // between them a tabard in her colour, so that it is there from the front too
  b.add(sheet((u, v, o) => { const q = (u - 0.5) * 2, a = -0.06 + q * lerp(0.34, 0.40, v) * (v > 0.78 ? 1 - (v - 0.78) / 0.22 : 1), r = lerp(0.104, 0.186, Math.pow(Math.max(0, v), 0.90)) + 0.009 + 0.006 * Math.cos(q * 5) * v; o.set(Math.sin(a) * r * 1.06, 0.632 - v * 0.300, Math.cos(a) * r); }, 4, 5, { thick: 0.006 }), { bone: 'hips', abs: true, mat: M.cloth, tint: true, ao: '', pat: 'trim', pal: 'gold', uv: (_p, u, v) => [u, (1 - v) * 1.3], skin: (_u, _v, p) => leg(p) });
  b.add(loft([{ y: 0.604, w: 0.108, f: 0.098 }, { y: 0.610, w: 0.118, f: 0.108 }, { y: 0.640, w: 0.110, f: 0.100 }, { y: 0.646, w: 0.094, f: 0.084 }], { seg: 12, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.7], ...gold, ao: '' });
  b.add(plate([[-0.034, 0.016], [0, 0.030], [0.034, 0.016], [0.026, -0.022], [0, -0.044], [-0.026, -0.022]], 0.014, 0.004), { bone: 'hips', at: [0, 0.046, 0.116], ...gold, ao: '', fine: true });
  // ---- arms and legs
  const shell = (bone: string, rings: [number, number, number?, number?][], o: { seg?: number; mend?: boolean; warp?: (p: THREE.Vector3, a: number, v: number) => void } = {}): void => { b.add(loft(rings.map(([y, w, f, k]) => ({ y, w, f, b: k })), { seg: o.seg ?? 10, sub: 1, warp: o.warp }), { bone, mat: M.steelplate, color: (_p, _u, v) => (v < 0.22 ? UNDER : C.main), ao: '', pat: o.mend ? 'mend' : 'none', pal: 'gold', uv: (_p, u, v) => [(u * 2) % 1, v] }); };
  const hoop = (bone: string, y: number, r: number, t = 0.0065): void => { b.add(lathe([[r - 0.010, y - t], [r + t * 0.9, y - t, 0], [r + t * 0.9, y + t, 0], [r - 0.010, y + t]], 9), { bone, ...gold, ao: '', fine: true }); };
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.06, 0.036], [0.08, 0.050], [0.30, 0.042], [0.62, 0.034]], { mat: M.cloth, color: C.second, ao: '', seg: 8 });
    // gauntlets, flared at the elbow
    shell('armL' + t, [[-0.160, 0.034], [-0.150, 0.041], [-0.090, 0.041], [-0.030, 0.056], [-0.004, 0.066], [0, 0.050], [0.002, 0.034]], { mend: s > 0, warp: (p, _a, v) => { if (v > 0.6) p.y += Math.max(0, p.x * s) * 0.50; } }); hoop('armL' + t, -0.148, 0.0405); hoop('armL' + t, -0.040, 0.054); hand(b, s, 1, '#dfe3ee', M.leather);
    limb(b, d, 'leg', s, [[-0.04, 0.056], [0.12, 0.062], [0.36, 0.049], [0.56, 0.042]], { mat: M.cloth, color: '#39405e', ao: '', seg: 8 });
    // greaves with a calf in them: narrow over the ankle, full behind, a sharp edge down the shin; a pointed plate over the knee with a wing on the outside
    shell('legL' + t, [[-0.212, 0.036, 0.040, 0.036], [-0.196, 0.037, 0.041, 0.038], [-0.164, 0.039, 0.042, 0.046], [-0.116, 0.049, 0.046, 0.066], [-0.074, 0.056, 0.050, 0.070], [-0.040, 0.053, 0.052, 0.058], [-0.022, 0.056, 0.056, 0.054]], { mend: s > 0, warp: (p, a) => { const c = Math.cos(a); p.z += 0.016 * Math.pow(Math.max(0, c), 5); p.x += s * 0.006 * Math.max(0, -c); } }); hoop('legL' + t, -0.200, 0.0395); hoop('legL' + t, -0.030, 0.057);
    b.add(loft([{ y: -0.080, w: 0, f: 0 }, { y: -0.040, w: 0.038, f: 0.024, b: 0.010 }, { y: 0.004, w: 0.056, f: 0.040, b: 0.016 }, { y: 0.040, w: 0.038, f: 0.030, b: 0.010 }, { y: 0.094, w: 0, f: 0 }], { seg: 8, sub: 1, warp: (p, a) => { p.z += 0.022 * Math.pow(Math.max(0, Math.cos(a)), 5); } }), { bone: 'legL' + t, at: [0, 0, 0.036], mat: M.steelplate, color: '#c8d5ea', ao: '', keep: (p) => p.z > -0.008 });
    b.add(sheet((u, v, o) => { const a = (u - 0.5) * 2; o.set(s * (0.050 + 0.016 * Math.sin(v * 2.6)), a * 0.044 * Math.pow(1 - v, 0.55) + 0.016 * v, 0.030 - v * 0.084); }, 2, 3, { thick: 0.010, flip: s > 0 }), { bone: 'legL' + t, mat: M.steelplate, color: C.main, ao: '', fine: true });
    b.add(loft([{ y: d.ankleY - 0.010, w: 0.034, f: 0.036, b: 0.036, z: -0.004 }, { y: d.ankleY + 0.018, w: 0.033, f: 0.035 }, { y: d.ankleY + 0.060, w: 0.032 }].map((q) => ({ ...q, x: s * d.hipW })), { seg: 8, sub: 1 }), { bone: 'legL' + t, abs: true, skin: (_u, _v, p): Skin => ['foot' + t, 'legL' + t, smooth(d.ankleY - 0.006, d.ankleY + 0.040, p.y)], mat: M.cloth, color: '#39405e', ao: '' });
    // a sabaton: heel and instep in one piece, two lames over the toes and a long point, on a dark sole
    const FT: readonly (readonly [number, number, number])[] = far ? [[-0.062, 0.026, 0.040], [-0.020, 0.040, 0.092], [0.040, 0.044, 0.078], [0.120, 0.040, 0.046], [0.214, 0.003, 0.016]] : [[-0.066, 0.014, 0.034], [-0.056, 0.031, 0.066], [-0.022, 0.039, 0.094], [0.026, 0.041, 0.084], [0.027, 0.0465, 0.090], [0.070, 0.0450, 0.066], [0.071, 0.0490, 0.071], [0.112, 0.0420, 0.048], [0.113, 0.0455, 0.053], [0.164, 0.024, 0.030], [0.214, 0.002, 0.018]], nF = FT.length - 1;
    b.add(sheet((u, v, o) => { const q = Math.min(nF - 1e-6, v * nF), i = Math.floor(q), k = q - i, a = lerp(Math.PI, 0, u), w = lerp(FT[i][1], FT[i + 1][1], k), h = lerp(FT[i][2], FT[i + 1][2], k), sn = Math.max(0, Math.sin(a)) /* the sheet feels a little past its own edge */, c = Math.cos(a); o.set(Math.sign(c) * Math.pow(Math.abs(c), 0.8) * w, -d.ankleY + 0.012 + Math.pow(sn, 0.85) * (h - 0.012) + 0.004 * Math.pow(sn, 9), lerp(FT[i][0], FT[i + 1][0], k)); }, 8, nF, { single: true, thick: 0 }), { bone: 'foot' + t, mat: M.steelplate, color: (_p, _u, v) => { const r = v * nF; return r < 2.5 || (r > 3.5 && r < 4.5) || (r > 5.5 && r < 6.5) || r > 7.5 ? C.main : UNDER; }, ao: '' });
    b.add(plate([[0, -0.068], [0.036, -0.050], [0.040, 0.000], [0.040, 0.040], [0.0475, 0.096], [0.026, 0.166], [0, 0.222], [-0.026, 0.166], [-0.0475, 0.096], [-0.040, 0.040], [-0.040, 0.000], [-0.036, -0.050]], 0.014, 0).rotateX(Math.PI / 2), { bone: 'foot' + t, at: [0, -d.ankleY + 0.008, 0], mat: M.flat, color: SOLE, ao: '' });
  });
  // the left shoulder: two plates, one over the other, drawn out to a point and mended; the right one has only the padding
  const pw = (r: number, out: number) => (p: THREE.Vector3): void => { const q = Math.max(0, p.x / r), z = p.z / r; p.x += out * q * q; p.y += 0.016 * q * q - 0.030 * z * z * (p.y < 0.03 ? 1 : 0.4); }, dome = (r: number, y0: number): { y: number; w: number; f?: number }[] => [{ y: y0 - 0.066, w: r * 1.10 }, { y: y0 - 0.060, w: r * 1.17 }, { y: y0 - 0.012, w: r * 1.08 }, { y: y0 + 0.036, w: r * 0.80 }, { y: y0 + 0.062, w: r * 0.40 }, { y: y0 + 0.070, w: 0 }], PR: P3 = [0, 0, -0.20], half = { bone: 'chest', bone2: 'armUL', w: () => 0.5 } as const, S0: P3 = [d.shoulderW, d.shoulderY - d.waistY, 0], on = (x: number): [number, number, number] => [S0[0] + x, S0[1], 0];
  b.add(loft(dome(0.082, -0.058), { seg: 12, sub: 1, warp: pw(0.082, 0.020) }), { ...half, at: on(0.014), rot: PR as [number, number, number], mat: M.steelplate, color: UNDER, ao: '', pat: 'rivets', pal: 'gold', uv: (_p, u, v) => [u, v * 0.45] });
  b.add(loft(dome(0.100, 0.006), { seg: 14, sub: 1, warp: pw(0.100, 0.034) }), { ...half, at: on(0.004), rot: PR as [number, number, number], ...steel, ao: '', pat: 'mend', pal: 'gold', uv: (p) => [0.5 + p.z / 0.24, clamp01(0.5 + p.x / 0.26)] });
  { const g = loft(dome(0.098, 0.006).slice(1), { seg: 12, sub: 1, warp: pw(0.098, 0.032) }), I = g.index!, N = g.attributes.normal; for (let i = 0; i < I.count; i += 3) { const q = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, q); } for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); b.add(g, { ...half, at: on(0.004), rot: PR as [number, number, number], mat: M.leather, color: '#4a4f74', ao: '', fine: true }); }
  for (const [r, y0, x, out, t] of [[0.100, 0.006, 0.004, 0.034, 0.0085], [0.082, -0.058, 0.014, 0.020, 0.0065]] as const) { const w = pw(r, out), e = new V3(); b.add(tube(Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * TAU; e.set(Math.sin(a) * r * 1.17, y0 - 0.062, Math.cos(a) * r * 1.17); w(e); return [e.x, e.y, e.z]; }), t, 4, 14), { ...half, at: on(x), rot: PR as [number, number, number], ...gold, ao: '', fine: x > 0.01 }); }
  b.add(loft([{ y: -0.050, w: 0.064 }, { y: -0.040, w: 0.070 }, { y: 0.010, w: 0.066 }, { y: 0.046, w: 0.042 }, { y: 0.056, w: 0 }], { seg: 9, sub: 1 }), { bone: 'armUR', at: [-0.004, 0, 0], rot: [0, 0, -0.16], mat: M.cloth, tint: true, ao: '', pat: 'trim', pal: 'gold', uv: (_p, u, v) => [u, v * 0.6] });
  // ---- the longsword: steel with the sky in it, broken in five places, gold in every joint
  const wd = (y: number): number => (y < 0.98 ? lerp(0.0490, 0.0410, (y - 0.13) / 0.85) : 0.0410 * Math.pow(Math.max(0, (1.170 - y) / 0.19), 0.72)), th = (y: number): number => 0.0175 * (1 - 0.50 * clamp01((y - 0.13) / 1.04));
  const steelBlue = (p: THREE.Vector3, u: number): string => (u > 0.5 === p.y > 0 ? '#eaf4ff' : '#9cc0ea');
  b.add(blade([0.120, 0.56, 0.98, 1.06, 1.115, 1.150, 1.170].map((y): [number, number] => [y, Math.max(0.0005, wd(y))]), th), { bone: 'bow', mat: M.steel, color: steelBlue, ao: '' });
  // four cracks, no two alike: one that nearly took the blade off over the hilt, one right across the middle that runs on along the ridge, a hair, and one that took the point
  if (!far) for (const way of [
    [[-1, 0.196, 0.0120], [-0.56, 0.232, 0.0085], [-0.18, 0.214, 0.0110], [0.22, 0.290, 0.0070], [0.02, 0.336, 0.0100], [0.52, 0.392, 0.0060], [1, 0.436, 0.0090]], [[0.22, 0.290, 0.0060], [0.66, 0.276, 0.0045], [1, 0.246, 0.0060]], [[0.02, 0.336, 0.0060], [-0.44, 0.372, 0.0045], [-0.52, 0.430, 0.0030], [-0.80, 0.474, 0.0006]],
    [[1, 0.566, 0.0100], [0.50, 0.604, 0.0070], [0.24, 0.588, 0.0110], [-0.14, 0.664, 0.0075], [-0.50, 0.676, 0.0100], [-1, 0.742, 0.0120]], [[-0.14, 0.664, 0.0065], [0.20, 0.730, 0.0045], [0.10, 0.784, 0.0038], [0.42, 0.846, 0.0006]], [[0.24, 0.588, 0.0055], [0.06, 0.536, 0.0036], [0.22, 0.494, 0.0006]],
    [[-1, 0.866, 0.0065], [-0.46, 0.894, 0.0042], [-0.12, 0.882, 0.0036], [0.36, 0.938, 0.0006]],
    [[1, 0.986, 0.0085], [0.40, 1.000, 0.0060], [-0.10, 1.036, 0.0078], [-1, 1.050, 0.0062]], [[-0.10, 1.036, 0.0048], [0.12, 1.084, 0.0006]],
  ] as [number, number, number][][]) b.add(crack(way, wd, th), { bone: 'bow', mat: M.glow, glow: 1, color: MEND, ao: '', ink: 0.35 });
  b.add(tube([[-0.168, 0, 0.126], [-0.140, 0, 0.116], [-0.040, 0, 0.104], [0, 0, 0.100], [0.040, 0, 0.104], [0.140, 0, 0.116], [0.168, 0, 0.126]], (t) => lerp(0.0145, 0.0215, Math.pow(Math.abs(t * 2 - 1), 1.5)), 5, 8, 0.8), { bone: 'bow', ...gold, ao: '' });
  b.add(lathe([[0, 0.034], [0.036, 0, 0], [0, -0.034]], 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), { bone: 'bow', at: [0, 0, 0.110], scale: [0.9, 0.72, 1.3], ...steel, ao: '', fine: true });
  b.add(rod(0.0195, 0.0175, -0.160, 0.090, 7).rotateX(Math.PI / 2), { bone: 'bow', mat: M.thread, tint: true, along: 9, ao: '' }); b.add(lathe([[0, -0.042], [0.020, -0.030, 0], [0.034, 0, 0], [0.018, 0.026, 0], [0, 0.028]], 6).rotateX(-Math.PI / 2), { bone: 'bow', at: [0, 0, -0.182], ...gold, ao: '' });
  ribbon(b, 'seal', 2, CHAINS[CHAINS.length - 1].pts, (t) => 0.014 + 0.010 * t, { mat: M.cloth, tint: true, ao: '', nv: 4, thick: 0.008, cut: 0.25, side: [1, 0, 0.3] });
  props(b, d);
}

// ---- the chain of three -------------------------------------------------------------------------------------------
/** seconds from the start of a stroke to the moment it lands: the rules use the same numbers (content/heroes.ts, SWING_HIT) */
const HIT = [0, 0.09, 0.09, 0.17];
/** where the blade points at age t of a stroke: azimuth (+ = her left), elevation; `k` stretches the way back to the time there is */
const az1 = track([0, -1.75], [0.040, -2.15, 'out'], [0.090, 0.05, 'in'], [0.130, 1.75, 'lin'], [0.24, 2.25, 'out'], [0.34, 2.12]), az2 = track([0, 2.12], [0.040, 2.35, 'out'], [0.090, -0.05, 'in'], [0.130, -1.70, 'lin'], [0.24, -2.20, 'out'], [0.34, -2.05]);
const el3 = track([0, 1.62], [0.095, 2.10, 'out'], [0.150, 0.72, 'in'], [0.172, -0.34, 'lin'], [0.205, -0.20, 'out'], [0.36, -0.28]);
const hop = (u: number): number => Math.max(0, Math.sin(clamp01(u) * Math.PI));

function attack(p: Pose, i: FigInput, ar: number, f: HeroFigure): void {
  const T = Math.max(0.24, i.shotPeriod), t = i.shotAge, st = t > T + 1.2 || !i.step ? 0 : i.step, up = i.up ? 1 : 0; p.uy = ar; p.lb = 1; p.rn = 1; p.ar = p.dr = 0; p.ny = ar; p.np = 0.05; p.nr = 0; p.up = 0.02; p.el = 0.35; p.er = 0.45;
  /** 0 → 1: from the end of this stroke to the guard the next one starts from */ const from = st === 3 ? Math.min(0.38, T * 0.55) : Math.min(0.22, T * 0.48), back = st ? ease.io(clamp01((t - from) / Math.max(0.05, T * 0.94 - from))) : 1;
  let az: number, el: number, roll = 0, hx: number, hy: number, hz: number, lunge = 0, low = 0, twist: number;
  const guard = Math.sin(f.t * 2.6) * 0.03; // at rest: blade back over her right side, weight on the back foot
  if (st === 1 || st === 2) {
    const s = st === 1 ? 1 : -1, a = st === 1 ? az1(t) : az2(t), v = smooth(0.045, 0.075, t) * (1 - smooth(0.125, 0.20, t)); az = a; el = 0.04 + s * a * 0.10 + up * 0.55 * (1 - back); roll = -s * 0.22; twist = a * 0.42; lunge = smooth(0.03, 0.10, t) * (1 - back); low = 0.7 * lunge;
    hx = Math.sin(a * 0.62) * 0.66; hz = Math.cos(a * 0.55) * 0.92; hy = -0.24 + 0.10 * Math.abs(a) * 0.4 + up * 0.35 * (1 - back); f.wide = 1 + 1.5 * v; f.long = 1 + 0.10 * v; if (t < 0.16) f.want = 'determined';
    // the blade does not come back the way it went: it rolls over the shoulder into the next guard
    if (st === 1) { az = lerp(az, 2.12, back); el = lerp(el, 0.22, back); } else { az = lerp(az, 0, smooth(0, 1, back)); el = lerp(el, 1.62, back) + Math.sin(back * Math.PI) * 0.25; roll = lerp(roll, 1.571, back); hx = lerp(hx, 0, back); hy = lerp(hy, 0.62, back); hz = lerp(hz, 0.80, back); twist = lerp(twist, 0, back); }
  } else if (st === 3 && i.full) { // Full Turn: once round on one heel, the blade held out
    const g = smooth(0.02, 0.36, t), v = smooth(0.05, 0.10, t) * (1 - smooth(0.26, 0.40, t)); p.spin = TAU * ease.io(clamp01((t - 0.02) / 0.36)); az = lerp(-0.5, -0.1, g); el = 0.02; roll = -0.2; twist = -0.35 * (1 - g) + 0.15 * v; hx = -0.10; hy = -0.18; hz = 1.0; lunge = v * 0.5; low = 1.1 * v; f.wide = 1 + 1.4 * v; f.long = 1 + 0.18 * v; p.lift += 0.05 * v * (1 - up); p.cp += 0.10 * v; f.want = t < 0.40 ? 'shout' : 'determined';
    az = lerp(az, -1.75, back); el = lerp(el, -0.10, back); roll = lerp(roll, 0, back); hx = lerp(hx, -0.58, back); hy = lerp(hy, -0.40, back); hz = lerp(hz, 0.42, back); twist = lerp(twist, -0.72, back);
  } else if (st === 3) {
    const e = el3(t), v = smooth(0.105, 0.130, t) * (1 - smooth(0.170, 0.24, t)), d = smooth(0.10, 0.172, t); az = 0; el = e + up * 0.35 * (1 - d); roll = 1.571; twist = -0.10 + 0.20 * d; hx = -0.02; hy = lerp(0.70, -0.52, d) + 0.05 * smooth(0.172, 0.21, t) * (1 - back); hz = lerp(0.74, 0.96, d); lunge = d * (1 - back); low = 1.5 * lunge; f.wide = 1 + 0.9 * v; f.long = 1 + 0.14 * v;
    p.lift += (hop(t / 0.172) * 0.12) * (1 - up); p.cp += -0.24 * smooth(0, 0.09, t) * (1 - d) + 0.42 * lunge; p.np -= 0.16 * lunge; f.want = t < 0.32 ? 'shout' : 'determined';
    az = lerp(az, -1.75, back); el = lerp(el, -0.10, back); roll = lerp(roll, 0, back); hx = lerp(hx, -0.58, back); hy = lerp(hy, -0.40, back); hz = lerp(hz, 0.42, back); twist = lerp(twist, -0.72, back);
    if (f.st.age < HIT[3] && t >= HIT[3]) f.kick(-2.6);
  } else { az = -1.75; el = -0.10 + guard; hx = -0.58; hy = -0.40 + guard * 0.6; hz = 0.42; twist = -0.72; low = 0.5; lunge = -0.25; }
  if (st && st < 3 && f.st.age < HIT[st] && t >= HIT[st]) f.kick(-0.9); f.st.age = t;
  // a leap at whatever flies, cut included
  if (up && st) { const h = hop(t / 0.44); p.lift += h * 0.46; p.flp += h * 0.7; p.frp += h * 0.9; p.fly += h * 0.05; p.fry += h * 0.12; p.np -= 0.22 * h; low *= 1 - h; }
  p.bx = hx; p.by = hy; p.bz = hz; p.bw = az; p.bp = -el; p.br = roll; p.cy = ar + twist; p.cr += -twist * 0.16; p.cp += 0.12 + 0.16 * lunge; p.hyw += twist * 0.30; p.hy -= 0.060 * low + 0.012; p.hz += 0.070 * lunge;
  const plant = (1 - f.mv) * (up ? 0.3 : 1); p.flz += (0.10 + 0.12 * lunge) * plant; p.frz -= (0.11 + 0.07 * lunge) * plant; p.frp += 0.35 * lunge * plant; p.flx += 0.02 * plant; p.frx -= 0.03 * plant;
}

/** one step and a cut from her right shoulder clean through to the left; t from the moment her eyes open */
function answer(p: Pose, t: number, f: HeroFigure): void {
  const ar = f.arNow, w = smooth(0, 0.07, t), g = smooth(0.085, 0.150, t), v = smooth(0.085, 0.105, t) * (1 - smooth(0.15, 0.24, t)), rec = t > 0.15 ? Math.sin((t - 0.15) * 18) * Math.exp(-(t - 0.15) * 9) : 0; p.bl = 0; f.want = t < 0.30 && g > 0.1 ? 'shout' : 'determined';
  p.bx = lerp(lerp(0, -0.60, w), 0.66, g); p.by = lerp(lerp(-0.30, 0.20, w), -0.30, g); p.bz = lerp(lerp(0.60, 0.40, w), 0.60, g) + 0.46 * Math.sin(g * Math.PI); p.bw = lerp(-1.90 * w, 2.05 - rec * 0.25, g); p.bp = -lerp(lerp(1.571, 0.50, w), -0.06, g); p.br = lerp(0, 0.30, w); p.el = 0.4; p.er = 0.5; p.cy = ar + lerp(-0.66 * w, 0.72, g); p.ny = ar; p.np = lerp(0.13, 0, w); p.cp = lerp(-0.05, 0.26, g); p.cr = -0.10 * g; p.hyw += lerp(-0.2 * w, 0.22, g); p.hy = -0.03 * w - 0.07 * g; p.hz = 0.09 * g; p.flz += 0.26 * g - 0.04 * w; p.frz -= 0.20 * g; p.frp += 0.45 * g;
  f.wide = 1 + 1.6 * v; f.long = 1 + 0.18 * v; f.rush = 0.5 * v; f.rushDir = ar; f.st.gold = Math.max(f.st.gold ?? 0, 1.3 * v);
}

export const saga: HeroSpec = {
  id: 'saga', name: 'Saga', dims: D, weapon: W, face: FACE, side: 0.18, grow: { head: 0.80, leg: 1.34, arm: 1.13 },
  style: { cycle: 2.30, stride: 0.56, lift: 0.19, bounce: 0.030, lean: 0.30, width: 0.85, sway: 1.05, stance: 0.088 },
  bones: [], chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.20, -0.01], r: 0.150 }, { bone: 'chest', at: [0, 0.08, 0], r: 0.135 }, { bone: 'hips', at: [0, -0.04, 0], r: 0.180 }, { bone: 'hips', at: [0, -0.16, 0], r: 0.215 }, { bone: 'head', at: [0, 0.24, -0.02], r: 0.262 }],
  build, attack, stand: { side: 1, hip: 0.16, step: 1.15, out: 0.30, turn: 0.45, elbows: [0, 0.15] },
  /** in pieces: what is left of her turns on one toe with the blade held out, and never stops until she is whole again */
  whirl(p, f) {
    p.reset(); const b = Math.sin(f.t * 6); p.spin = (f.t * 13) % TAU; p.lb = p.rn = 1; p.bx = -0.08; p.by = -0.12 + 0.04 * b; p.bz = 1.0; p.bw = -0.12; p.bp = -0.04; p.br = -0.2; p.el = p.er = 0.3; p.cy = p.uy = -0.10; p.cp = 0.08; p.np = -0.06; p.lift = 0.20 + 0.03 * b;
    p.flp = 1.0; p.fly = 0.02; p.frp = 0.5; p.fry = 0.17; p.frz = 0.06; f.st.gold = 1.3; f.wide = 1.7; f.long = 1.12; f.want = 'determined';
  },
  idle(p, t, f) {
    // the blade rests on her shoulder; now and then she turns it to the light and looks along the edge, or touches the scar on her cheek
    p.lb = 0; p.rn = 1; p.er = 0.30; p.el = 0.2; p.bx = -0.60; p.by = -0.42 + Math.sin(f.t * 1.9) * 0.012; p.bz = 0.56; p.bp = -2.16 + Math.sin(f.t * 0.62) * 0.02; p.bw = 0.46; p.br = 0.25; p.lx = 0.42; p.ly = -0.58; p.lz = 0.10; p.el = 0.55; p.gl = 0.8; p.nr -= 0.05; p.np -= 0.05;
    const c = t % 11, look = smooth(3.2, 3.9, c) * (1 - smooth(6.0, 6.7, c)); if (look > 0) { p.bx = lerp(p.bx, -0.18, look); p.by = lerp(p.by, -0.30, look); p.bz = lerp(p.bz, 0.92, look); p.bp = lerp(p.bp, -1.22, look); p.bw = lerp(p.bw, 0.55, look); p.br = lerp(p.br, 1.2 + Math.sin((c - 4) * 1.6) * 0.35, look); p.lb = look; p.ny = lerp(p.ny, 0.10, look); p.nr += 0.12 * look; p.np += 0.02 * look; f.gaze = [0.35, 0.35]; if (look > 0.5) f.want = 'cool'; }
    const tc = smooth(8.0, 8.5, c) * (1 - smooth(9.7, 10.3, c)); if (tc > 0) { p.lx = lerp(p.lx, 0.40, tc); p.ly = lerp(p.ly, 0.30, tc); p.lz = lerp(p.lz, 0.80, tc); p.el = lerp(p.el, 0.55, tc); p.nr -= 0.14 * tc; p.np += 0.07 * tc; p.bl = c > 8.7 && c < 9.5 ? 1 : 0; }
  },
  /** the sword trails behind her, its point just over the ground */
  carry(p) { const w = Math.cos(p.g0 * TAU), b = Math.abs(w); p.lb = 0; p.rn = 1; p.bx = -0.66; p.by = -0.66 + b * 0.04; p.bz = -0.30 + w * 0.06; p.bw = Math.PI + 0.30 + w * 0.05; p.bp = 0.19 - b * 0.03; p.br = 0.35; p.er = 0.20; p.cp += 0.07; p.hyw *= 0.7; },
  dash(p, f) {
    p.lb = 0; p.rn = 1; if (f.perf?.name === 'a' || f.perf?.name === 'q') { p.cp = 1.05; p.np = -0.72; p.bx = -0.10; p.by = 0.12; p.bz = 0.98; p.bw = 0; p.bp = -0.02; p.br = 0; p.lb = 0; p.lx = 0.62; p.ly = 0.05; p.lz = -0.85; p.flz = -0.50; p.frz = 0.34; p.hy = -0.13; f.long = 1.22; f.want = 'determined'; }
    else { p.bx = -0.62; p.by = -0.30; p.bz = -0.72; p.bw = Math.PI + 0.12; p.bp = 0.02; p.br = 0.2; p.lx = 0.55; p.ly = -0.30; p.lz = -0.75; }
  },
  offhand(p) { p.lb = 1; p.bx = 0.70; p.by = -0.70; p.bz = 0.02; p.bw = Math.PI - 0.42; p.bp = 0.30; p.br = 0.3; },
  perf: {
    /** Gold Seam: crouch, one thrust that is a dash, then she stands with her back to it, and with a flick of the wrist the seam goes off */
    a: { dur: 1.15, in: 0.05, out: 0.24, wait: 0.02, run(p, t, f) {
      const ar = f.arNow, go = smooth(0.02, 0.07, t), st = smooth(0.24, 0.36, t), fl = smooth(0.62, 0.70, t), v = smooth(0.60, 0.65, t) * (1 - smooth(0.70, 0.80, t)); p.lb = 0; p.rn = 1; p.uy = ar; p.up = 0; p.cy = ar + lerp(-0.2, -0.55, st) + fl * 0.35; p.ny = ar + lerp(0, 0.18, st); p.cp = lerp(0.60 * go, 0.20, st); p.np = lerp(-0.30, 0.10, st) - 0.12 * fl; p.hy = -0.10 * go + 0.03 * st; p.hz = 0.03 * go;
      const c = 1 - go; /* wound up: low over the front knee, the blade drawn back along her hip and pointing where she will be */ p.bx = lerp(-0.12, -0.92, st) + 0.20 * fl - 0.52 * c; p.by = lerp(0, -0.20, st) - 0.22 * fl - 0.26 * c; p.bz = lerp(0.98, 0.30, st) - 0.72 * c; p.cp += 0.34 * c; p.cy -= 0.50 * c; p.np -= 0.20 * c; p.hy -= 0.125 * c; p.flz += 0.16 * c; p.frz -= 0.19 * c; p.frp += 0.55 * c; p.lb = c; p.bw = lerp(0, -1.45, st) + 0.35 * fl; p.bp = lerp(0, -0.10, st) + 0.62 * fl; p.br = lerp(0, 0.8, st) + fl * 0.8; p.er = 0.45; p.lx = 0.66; p.ly = lerp(-0.1, -0.42, st); p.lz = lerp(-0.7, 0.26, st); p.el = 0.4;
      p.flz += 0.17 * go; p.frz -= 0.20 * go; p.frp += 0.5 * go * (1 - st); f.st.gold = Math.max(f.st.gold ?? 0, 0.5 + 0.5 * v); f.wide = 1 + 0.8 * v; f.want = t < 0.3 ? 'determined' : fl > 0.5 ? 'cool' : 'neutral'; f.rush = go * (1 - smooth(0.16, 0.26, t)); f.rushDir = ar; p.bl = t > 0.36 && t < 0.62 ? 1 : 0; if (f.cue(0.26)) f.kick(-2.2); if (f.cue(0.64)) f.kick(1.1); } },
    /** Skyward Cut: down behind her own knee, and then everything goes up: the blade, the cloth, she herself */
    b: { dur: 0.58, in: 0.05, out: 0.18, wait: 0.16, run(p, t, f) {
      const ar = f.arNow, w = smooth(0, 0.14, t), g = smooth(0.165, 0.235, t), v = smooth(0.17, 0.19, t) * (1 - smooth(0.235, 0.33, t)), l = hop((t - 0.18) / 0.34), rec = t > 0.24 ? Math.sin((t - 0.24) * 20) * Math.exp(-(t - 0.24) * 9) : 0; p.uy = ar; p.up = 0; p.lb = p.rn = 1; p.ar = p.dr = 0;
      p.bx = lerp(-0.50, -0.34, g); p.by = lerp(-0.66 * w - 0.1, 0.84, g) - rec * 0.05; p.bz = lerp(0.30, 0.46, g) + 0.40 * Math.sin(g * Math.PI); p.bw = lerp(-2.35 * w, 0.10, g); p.bp = -lerp(-0.34 * w, 1.72 + rec * 0.16, g); p.br = lerp(0.9, 1.571, g); p.el = p.er = 0.55; p.cy = ar + lerp(-0.62 * w, 0.16, g); p.cp = lerp(0.50 * w, -0.24, g); p.ny = ar; p.np = lerp(-0.26 * w, -0.34, g); p.hy = lerp(-0.155 * w, 0.03, g); p.hz = 0.05 * g; p.hyw += lerp(-0.22 * w, 0.06, g);
      p.lift = 0.20 * l; p.flz += lerp(0.17 * w, 0.06, g); p.frz -= lerp(0.17 * w, 0.10, g); p.flp = lerp(0, 0.75, g) * (1 - smooth(0.46, 0.58, t)); p.frp = lerp(0.5 * w, 0.95, g) * (1 - smooth(0.46, 0.58, t)); f.wide = 1 + 1.3 * v; f.long = 1 + 0.16 * v; f.st.gold = Math.max(f.st.gold ?? 0, 0.3 * w + 0.7 * v); f.want = g > 0.1 && t < 0.44 ? 'effort' : 'determined'; f.gaze = g > 0.5 ? [0, 0.7] : null; if (f.cue(0.17)) f.kick(-3.0); if (f.cue(0.50)) f.kick(-1.4); } },
    /** and once more, up there with them: over her head and straight down */
    b2: { dur: 0.52, in: 0.04, out: 0.18, run(p, t, f) {
      const ar = f.arNow, d = smooth(0.13, 0.20, t), v = smooth(0.13, 0.15, t) * (1 - smooth(0.20, 0.28, t)), h = hop(t / 0.50); p.uy = ar; p.up = 0; p.lb = p.rn = 1; p.ar = p.dr = 0; p.lift = 0.66 * h; p.bx = -0.02; p.by = lerp(0.80, -0.45, d); p.bz = lerp(0.50, 0.98, d); p.bw = 0; p.bp = -lerp(2.15, -0.55, d); p.br = 1.571; p.el = p.er = 0.5; p.cy = ar; p.cp = lerp(-0.28, 0.46, d); p.ny = ar; p.np = lerp(0.10, -0.10, d); p.flp += 0.9 * h; p.frp += 1.1 * h; p.fry += 0.13 * h; p.fly += 0.05 * h; f.wide = 1 + 1.1 * v; f.long = 1 + 0.14 * v; f.st.gold = Math.max(f.st.gold ?? 0, 0.5 + 0.5 * v); f.want = 'shout'; if (f.cue(0.46)) f.kick(-2.2); } },
    /** Answer in Kind: the blade upright before her face, eyes shut. Whatever comes now is hers; then one step, and she gives it back */
    c: { dur: 1.62, in: 0.10, out: 0.22, wait: 0.30, run(p, t, f) {
      const k = smooth(0, 0.16, t), ar = f.arNow, br = Math.sin(f.t * 2.2) * 0.012; p.uy = ar; p.up = 0; p.cy = ar; p.ny = ar; p.lb = p.rn = 1; p.ar = p.dr = 0; p.bx = 0; p.by = lerp(-0.5, -0.30, k) + br; p.bz = 0.60; p.bw = 0; p.bp = -lerp(0.6, 1.571, k); p.br = 0; p.el = p.er = 0.85; p.cp = -0.05 * k; p.np = 0.13 * k; p.hy = 0.012 * k; p.bl = 1; f.st.gold = Math.max(f.st.gold ?? 0, k * (0.75 + 0.25 * Math.sin(f.t * 5))); f.want = 'neutral'; f.gaze = null; if (f.cue(0.10)) f.kick(0.8);
      if (t > 1.16) answer(p, t - 1.16, f); if (f.cue(1.25)) f.kick(-2.4); } },
    /** the same answer, given at once */
    c2: { dur: 0.46, in: 0.04, out: 0.20, run(p, t, f) { p.uy = f.arNow; p.up = 0; p.lb = p.rn = 1; p.ar = p.dr = 0; answer(p, t, f); if (f.cue(0.09)) f.kick(-2.4); } },
    /** Shards: sword held high, every seam alight; at 0.30 there is no Saga any more (the view takes over) */
    r: { dur: 0.95, in: 0.06, out: 0.20, run(p, t, f) {
      const k = smooth(0, 0.22, t), sh = t > 0.12 ? Math.sin(t * 95) * 0.012 * k : 0, ar = f.arNow; p.uy = ar; p.cy = ar + sh * 2; p.ny = ar - sh; p.cp = -0.20 * k; p.np = -0.16 * k; p.lb = 1; p.rn = 1; p.bx = -0.56 + sh; p.by = lerp(-0.2, 0.62, k); p.bz = 0.58; p.bw = 0; p.bp = lerp(-0.6, -1.66, k); p.br = 1.571 * k; p.el = p.er = 0.75; p.lift = 0.10 * k * (1 - smooth(0.75, 0.95, t)); p.hy = 0.02 * k; p.flp += 0.7 * k; p.frp += 0.5 * k; p.frz -= 0.08 * k; f.st.gold = Math.max(f.st.gold ?? 0, k * 1.25); f.want = 'determined'; if (f.cue(0.10)) f.kick(1.8); } },
    /** whole again: down on one knee, both hands on the hilt, the blade in the ground */
    mend: { dur: 0.95, in: 0.001, out: 0.30, run(p, t, f) {
      const d = smooth(0, 0.06, t), u = smooth(0.42, 0.85, t); p.uy = p.cy = 0; p.lb = p.rn = 1; p.bx = 0; p.by = lerp(0.62, -0.06, d) - 0.16 * u; p.bz = lerp(0.8, 0.98, d); p.bw = 0; p.bp = lerp(-1.9, 1.16, d) - 0.50 * u; p.br = 1.571; p.cp = lerp(-0.2, 0.52, d) - 0.30 * u; p.np = lerp(-0.1, 0.16, d) - 0.30 * u; p.hy = -0.17 * d * (1 - u * 0.75); p.flz += 0.15 * d; p.frz -= 0.20 * d; p.frp += 0.7 * d * (1 - u); p.el = p.er = 0.6; f.long = 1 + 0.25 * (1 - smooth(0.02, 0.10, t)); f.st.gold = Math.max(f.st.gold ?? 0, 1.3 * (1 - smooth(0.1, 0.8, t))); f.want = t < 0.3 ? 'shout' : t < 0.62 ? 'neutral' : 'proud'; if (f.cue(0.04)) f.kick(-3.2); } },
    /** the blade goes up, turns over once and comes back to the shoulder: from her that is a loud cheer */
    cheer: { dur: 1.5, in: 0.10, out: 0.26, run(p, t, f) { const k = smooth(0.10, 0.34, t) * (1 - smooth(1.10, 1.36, t)), a = smooth(0.40, 0.95, t); p.lb = 0; p.rn = 1; p.uy = p.cy = -0.15 * k; p.bx = lerp(-0.6, -0.80, k); p.by = lerp(-0.4, 0.66, k); p.bz = lerp(0.56, 0.24, k); p.bp = lerp(-2.1, -1.50, k) - a * TAU * (k > 0 ? 1 : 0); p.bw = lerp(0.46, 0.1, k); p.br = lerp(0.25, 0, k); p.cp = -0.10 * k; p.np = -0.20 * k; p.ny = -0.12 * k; p.lx = 0.72; p.ly = -0.30; p.lz = 0.18; p.el = 0.5; p.lift += hop((t - 0.10) / 0.30) * 0.09; p.er = 0.5; f.want = k > 0.4 ? 'proud' : 'happy'; if (f.cue(0.40)) f.kick(-1.2); } },
    victory: { dur: 9, hold: true, in: 0.22, run(p, t, f) { const k = smooth(0.05, 0.40, t), br = Math.sin(f.t * 1.9) * 0.015; p.lb = 1; p.rn = 1; p.uy = p.cy = 0; p.bx = 0; p.by = lerp(0.2, -0.10, k) + br; p.bz = lerp(0.9, 0.84, k); p.bw = 0; p.bp = lerp(-1.4, 1.571, k); p.br = 0; p.el = p.er = 0.35; p.cp = -0.06 * k; p.np = -0.10 * k; p.nr = 0.05; p.ny = 0.10; p.hy = 0.01; f.want = t < 3.2 ? 'proud' : 'cool'; f.st.gold = Math.max(f.st.gold ?? 0, 0.6 * k * (1 - smooth(2, 4, t))); if (f.cue(0.36)) f.kick(-1.4); } },
  },
  early(f, dt) { // the seams: a glimmer always, a blaze when she calls on them
    const S = f.st; S.gold = (S.gold ?? 0) * Math.exp(-3.2 * dt); const pulse = 0.5 + 0.5 * Math.sin(f.t * 2.1); f.ember = clamp(S.gold, 0, 1.4) + 0.05 * pulse; f.glow = 0.50 + 0.08 * pulse + 1.25 * clamp(S.gold, 0, 1.4);
  },
};
