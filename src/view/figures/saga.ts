/** Saga — a porcelain figure that has been broken and mended with gold. Teacups on her shoulders, a skirt of shards, a pale-blue ponytail to the knees, and a brass letter opener almost as tall as she is. */
import * as THREE from 'three';
import { clamp, clamp01, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, M, ball, geo, lathe, link, loft, plate, rod, sheet, tube, type P3, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { BRASS, bowKnot, hair, hand, head, limb, props, ribbon, shoe, type LockDef } from './parts';
import { NO_BOW, type Dims, type FigInput, type HeroFigure, type HeroSpec, type WeaponDef } from './figure';
import { ease, track, type Pose } from './pose';

const D: Dims = { hipY: 0.575, hipW: 0.070, legU: 0.235, legL: 0.235, ankleY: 0.082, waistY: 0.625, neckY: 0.945, shoulderY: 0.875, shoulderW: 0.132, armU: 0.180, armL: 0.190, eyeY: 0.228, topY: 0.545 };
const W: WeaponDef = { kind: 'blade', ...NO_BOW, trigger: [0, 0, 0.030], fore: [0, 0, -0.105], root: [0, 0, 0.20], tip: [0, 0, 1.17] };
const PORC = '#fbf8f7', SKIN = '#fff0ea', HAIR = '#c2e4fb', NAVY = '#34488c', GOLD = '#f2bd4b', PALE = '#fff3cf';
const FACE: FaceStyle = {
  eye: { x: 0.096, w: 0.057, h: 0.049, inner: -0.007, outer: 0.007, peak: 0.30, square: 2.7, lash: 0.0150, wing: [0.020, 0.012], spikes: 1, crease: 0.011, colour: '#24305e' },
  iris: { w: 0.040, h: 0.051, top: '#2c5fb0', mid: '#5aa6ea', low: '#c9f4ff', ring: '#1d3670', pupil: '#16254f' },
  brow: { y: 0.094, w: 0.043, t: 0.0110, arch: 0.007, colour: '#6d9ccb' }, mouth: { y: -0.107, w: 0.025, line: '#a34a58', lips: '#e98a92' },
  skin: { base: SKIN, shade: '#cdb6d2', line: '#b98a9c', blush: '#f59aa2' },
  marks(g, s) { // the mend: a seam of gold from the hairline past her left eye down to the jaw, with two side branches
    const seam = (p: [number, number][], w: number): void => { for (const [k, c] of [[2.1, '#a8691d'], [1.15, '#ffd468']] as const) for (let i = 0; i < p.length - 1; i++) brush(g, (t) => [lerp(p[i][0], p[i + 1][0], t), lerp(p[i][1], p[i + 1][1], t)], () => w * k * (1 - 0.45 * i / p.length), c, 6); };
    seam([[0.150, 0.215], [0.176, 0.150], [0.163, 0.092], [0.186, 0.030], [0.170, -0.022], [0.146, -0.064], [0.158, -0.112], [0.138, -0.160]], 0.0072); seam([[0.170, -0.022], [0.206, -0.044], [0.232, -0.036]], 0.0055); seam([[0.146, -0.064], [0.116, -0.074], [0.098, -0.090]], 0.0050);
    brush(g, (t) => [0.002 + 0.004 * t, -0.052 - 0.012 * t], (t) => 0.0045 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
const V3 = THREE.Vector3, L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
const PONY: P3[] = [[0, 0.500, -0.225], [0, 0.500, -0.350], [0, 0.355, -0.440], [0, 0.140, -0.462], [0, -0.100, -0.445], [0, -0.335, -0.410], [0, -0.555, -0.375]];
const TAIL = (s: number): P3[] => [[s * 0.030, 0.625, -0.120], [s * 0.085, 0.500, -0.215], [s * 0.130, 0.360, -0.265], [s * 0.160, 0.205, -0.285]];
const CHAINS: ChainDef[] = [
  { name: 'pony', parent: 'head', pts: PONY.map(L), hz: 1.55, damp: 0.26, lag: 0.052, max: 0.85, hang: 0.32, wave: 0.020, soft: 0.90 },
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'sideL' : 'sideR', parent: 'head', pts: [L([s * 0.232, 0.200, 0.105]), L([s * 0.236, 0.060, 0.125]), L([s * 0.218, -0.095, 0.130])], hz: 1.9, damp: 0.24, lag: 0.026, max: 0.62, hang: 0.34 })),
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'tailL' : 'tailR', parent: 'hips', pts: TAIL(s), hz: 1.45, damp: 0.32, lag: 0.070, max: 1.05, hang: 0.30, wave: 0.045, soft: 0.88 })),
  { name: 'seal', parent: 'bow', pts: [[0, 1.0, -0.255], [0, 0.930, -0.300], [0, 0.850, -0.320]], hz: 1.7, damp: 0.16, lag: 0.040, max: 1.5, hang: 0.85 },
];

/** Two bevels on either side of a sharp ridge, flat as if cut with a file. prof: [distance along the blade, half width] */
function blade(prof: readonly (readonly [number, number])[], th: (t: number) => number): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], a = new V3(), b = new V3(), n = new V3(), q = [new V3(), new V3(), new V3(), new V3()], z0 = prof[0][0], z1 = prof[prof.length - 1][0];
  for (const s of [1, -1]) for (const h of [1, -1]) for (let i = 0; i < prof.length - 1; i++) {
    const [ya, wa] = prof[i], [yb, wb] = prof[i + 1], ta = (ya - z0) / (z1 - z0), tb = (yb - z0) / (z1 - z0); q[0].set(0, s * th(ta), ya); q[1].set(h * wa, 0, ya); q[2].set(0, s * th(tb), yb); q[3].set(h * wb, 0, yb);
    const k = P.length / 3; n.crossVectors(a.subVectors(q[1], q[0]), b.subVectors(q[2], q[0])); if (n.lengthSq() < 1e-12) n.crossVectors(a.subVectors(q[3], q[1]), b.subVectors(q[2], q[1])); n.normalize(); const turn = n.y * s < 0; if (turn) n.negate();
    for (const [j, u, t] of [[0, 0.5, ta], [1, 0.5 + h * 0.5, ta], [2, 0.5, tb], [3, 0.5 + h * 0.5, tb]] as const) { P.push(q[j].x, q[j].y, q[j].z); N.push(n.x, n.y, n.z); U.push(u, t); }
    if (turn) I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  return geo(P, N, U, I);
}
const seam = (r: number) => (p: THREE.Vector3, u: number): [number, number] => [u * TAU * r / 0.115, p.y / 0.115];

function build(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: SKIN, cheek: 0.218, jaw: 0.050, neck: 0.046 });
  // ---- hair: combed back into a tail as long as she is; a fringe with a parting, two strands beside the face
  const fr: LockDef[] = [
    { pts: [[0.060, 0.535, 0.055], [0.030, 0.505, 0.190], [-0.055, 0.410, 0.256], [-0.118, 0.318, 0.246]], w: 0.066 }, { pts: [[0.055, 0.535, 0.050], [-0.055, 0.505, 0.160], [-0.152, 0.405, 0.198], [-0.206, 0.292, 0.168]], w: 0.064 },
    { pts: [[0.060, 0.535, 0.055], [0.052, 0.505, 0.195], [0.020, 0.425, 0.262], [-0.022, 0.352, 0.270]], w: 0.046 }, { pts: [[0.064, 0.535, 0.050], [0.125, 0.500, 0.165], [0.178, 0.410, 0.192], [0.208, 0.300, 0.172]], w: 0.062 }, { pts: [[0.062, 0.535, 0.055], [0.092, 0.505, 0.185], [0.122, 0.430, 0.236], [0.128, 0.362, 0.240]], w: 0.040 },
    ...[1, -1].map((s): LockDef => ({ pts: [[s * 0.128, 0.505, 0.085], [s * 0.222, 0.375, 0.135], [s * 0.240, 0.130, 0.128], [s * 0.214, -0.105, 0.130]], w: 0.056, root: 0.95, belly: 0.5, steps: 8, chain: [s > 0 ? 'sideL' : 'sideR', 2] })),
  ];
  const back = (x: number, z: number, e: number, w: number, th = 0.62): LockDef => ({ pts: PONY.map((p, i) => [x * Math.sin(Math.min(1, i / 3.2) * 1.571) + e * Math.max(0, i - 3) * 0.028, p[1] + (i > 4 ? Math.abs(e) * 0.035 * (i - 4) : 0), p[2] + z * Math.min(1, i / 2)] as P3), w, th, up: [0, 0.25, -1], root: 0.42, belly: 0.34, steps: 10, seg: 6, chain: ['pony', 6] });
  hair(b, fr, HAIR, d, { band: 0.42 }); hair(b, [back(0, -0.020, 0.2, 0.098), back(0.082, 0.020, 1, 0.074), back(-0.082, 0.020, -1, 0.074), back(0.040, 0.050, 1.6, 0.060)], HAIR, d, { ao: '', centre: [0, 0.10, -0.30], band: 0.30 });
  b.add(loft([{ y: 0.095, w: 0.150, f: 0.02, b: 0.120, z: -0.085 }, { y: 0.110, w: 0.206, f: 0.06, b: 0.160, z: -0.080 }, { y: 0.220, w: 0.254, f: 0.150, b: 0.218, z: -0.034 }, { y: 0.340, w: 0.266, f: 0.165, b: 0.242, z: -0.014 }, { y: 0.445, w: 0.230, f: 0.150, b: 0.216, z: -0.006 }, { y: 0.525, w: 0.140, f: 0.110, b: 0.134, z: -0.004 }, { y: 0.566, w: 0, f: 0, b: 0, z: 0 }], { seg: 16, sub: 1, bot: true }), { bone: 'head', mat: M.hair, color: HAIR, ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.10 || p.y > 0.44, uv: (p, u) => [Math.sin(u * 25.13) * 0.85, (p.y - 0.03) / 0.62], along: 0.35 });
  // what holds the tail: a gold ring and a bow in her colour; three mended shards for a crown
  b.add(lathe([[0.030, -0.020], [0.058, -0.016, 0.005], [0.058, 0.016, 0.005], [0.030, 0.020]], 10), { bone: 'head', at: [0, 0.515, -0.262], rot: [-1.15, 0, 0], mat: M.brass, color: GOLD, ao: '' }); bowKnot(b, 'head', [0, 0.560, -0.262], 0.150, { tint: true, rot: [-0.55, Math.PI, 0] });
  ([[0, 0.500, 0.178, 0, 1], [0.088, 0.496, 0.150, -0.42, 0.78], [-0.088, 0.496, 0.150, 0.42, 0.78]] as const).forEach(([x, y, z, r, s]) => { b.add(plate([[-0.032, -0.020], [0.030, -0.024], [0.036, 0.030], [0.006, 0.108], [-0.030, 0.042]], 0.018, 0.005), { bone: 'head', at: [x, y, z], rot: [-0.62, r * -0.9, r], scale: s, mat: M.porcelain, color: PORC, ao: '', pat: 'rim', pal: 'gold' }); });
  b.add(tube([[0.226, 0.395, 0.080], [0.176, 0.466, 0.146], [0.088, 0.490, 0.176], [0, 0.494, 0.190], [-0.088, 0.490, 0.176], [-0.176, 0.466, 0.146], [-0.226, 0.395, 0.080]], 0.0125, 5, 12), { bone: 'head', mat: M.brass, color: GOLD, ao: '' });
  b.both((s) => { b.add(loft([{ y: -0.060, w: 0 }, { y: -0.044, w: 0.016 }, { y: -0.020, w: 0.010 }, { y: 0, w: 0.004 }], { seg: 6, sub: 1 }), { bone: 'head', at: [s * 0.236, d.eyeY - 0.066, 0.004], mat: M.brass, color: GOLD, ao: '', fine: true }); });
  // ---- body: dark blue underneath, so that the white stands out
  b.add(loft([{ y: 0.560, w: 0.104, f: 0.092 }, { y: 0.625, w: 0.086, f: 0.076 }, { y: 0.700, w: 0.096, f: 0.086 }, { y: 0.800, w: 0.126, f: 0.104 }, { y: 0.880, w: 0.082, f: 0.072 }, { y: 0.925, w: 0.052, f: 0.052 }], { seg: 14, sub: 1 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.58, 0.66, p.y)], mat: M.cloth, color: NAVY, ao: 'body' });
  b.add(loft([{ y: 0.712, w: 0.098, f: 0.090, b: 0.086 }, { y: 0.720, w: 0.112, f: 0.104, b: 0.096 }, { y: 0.785, w: 0.140, f: 0.136, b: 0.114 }, { y: 0.850, w: 0.134, f: 0.118, b: 0.106 }, { y: 0.892, w: 0.092, f: 0.082, b: 0.082 }, { y: 0.900, w: 0.080, f: 0.070 }], { seg: 18, sub: 2 }), { bone: 'chest', abs: true, mat: M.porcelain, color: PORC, ao: 'body', aoMul: 0.6, pat: 'crack', pal: 'gold', uv: seam(0.125) });
  for (const [y, w, f, r] of [[0.716, 0.110, 0.101, 0.0085], [0.897, 0.088, 0.078, 0.0080]] as const) b.add(tube(Array.from({ length: 13 }, (_, i): P3 => [Math.sin((i / 12) * TAU) * w, y, Math.cos((i / 12) * TAU) * f]), r, 4, 16), { bone: 'chest', abs: true, mat: M.brass, color: GOLD, ao: '' });
  b.add(lathe([[0, 0.016], [0.030, 0.006, 0.004], [0.036, -0.004, 0], [0, -0.006]], 4).rotateX(Math.PI / 2), { bone: 'chest', abs: true, at: [0, 0.806, 0.134], rot: [-0.10, 0, 0], scale: [0.85, 1.25, 1], mat: M.brass, color: GOLD, ao: '' });
  b.add(loft([{ y: 0.898, w: 0.066, f: 0.064 }, { y: 0.930, w: 0.078, f: 0.078 }, { y: 0.948, w: 0.088, f: 0.088 }], { seg: 14, sub: 1, wall: 0.008 }), { bone: 'chest', abs: true, mat: M.porcelain, color: PORC, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1 - v] });
  // ---- skirt in her colour, five shards of a dish hung over it
  const leg = (p: THREE.Vector3): Skin => ['hips', p.x > 0 ? 'legUL' : 'legUR', smooth(0.56, 0.40, p.y) * 0.62 * clamp01(Math.abs(p.x) / 0.07)];
  b.add(loft([{ y: 0.385, w: 0.222, f: 0.206 }, { y: 0.480, w: 0.172, f: 0.158 }, { y: 0.575, w: 0.116, f: 0.104 }, { y: 0.640, w: 0.093, f: 0.083 }], { seg: 22, sub: 1, wall: 0.010, warp: (p, a, v) => { const k = 1 + 0.085 * Math.sin(a * 11) * (1 - v); p.x *= k; p.z *= k; } }), { bone: 'hips', abs: true, mat: M.cloth, tint: true, ao: 'body', aoMul: 0.7, skin: (_u, _v, p) => leg(p) });
  ([[0, 1.05, 0.235], [1.08, 1.0, 0.215], [-1.08, 1.0, 0.215], [2.30, 0.92, 0.205], [-2.30, 0.92, 0.205]] as const).forEach(([a0, wd, len]) => b.add(sheet((u, v, o) => { const q = (u - 0.5) * 2, w = lerp(0.62, 1, Math.sin(Math.min(1, v * 1.5) * 1.571)) * (v > 0.62 ? 1 - Math.pow((v - 0.62) / 0.38, 1.6) * 0.86 : 1), a = a0 + q * 0.40 * wd * w, r = lerp(0.104, 0.216, Math.pow(v, 0.92)) + 0.020 * Math.sin(Math.min(1, v * 1.2) * Math.PI) + 0.014 * (1 - q * q); o.set(Math.sin(a) * r * 1.05, 0.628 - v * len, Math.cos(a) * r); }, 4, 5, { thick: 0.016 }), { bone: 'hips', abs: true, mat: M.porcelain, color: PORC, ao: '', pat: 'rim', pal: 'gold', skin: (_u, _v, p) => leg(p) }));
  b.add(loft([{ y: 0.606, w: 0.102, f: 0.092 }, { y: 0.612, w: 0.110, f: 0.100 }, { y: 0.646, w: 0.104, f: 0.094 }, { y: 0.652, w: 0.092, f: 0.082 }], { seg: 14, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.6], mat: M.brass, color: GOLD, ao: '' });
  bowKnot(b, 'hips', [0, 0.628, -0.128], 0.115, { tint: true, abs: true, rot: [0, Math.PI, 0] }); b.both((s, t) => ribbon(b, 'tail' + t, 3, TAIL(s), (q) => 0.030 + 0.034 * q, { mat: M.cloth, tint: true, color: s > 0 ? '#ffffff' : '#e6dfec', ao: '', side: [1, 0, s * 0.5], cut: 0.20, nv: 7 }));
  // ---- arms and legs: gold joints between white shells
  const shell = (bone: string, rings: [number, number][], o: { pat?: 'crack' | 'china'; pal?: 'gold' | 'navy'; seg?: number; at?: P3; rot?: P3 } = {}): void => { b.add(loft(rings.map(([y, w]) => ({ y, w })), { seg: o.seg ?? 10, sub: 1, top: true, bot: true }), { bone, at: o.at, rot: o.rot, mat: M.porcelain, color: PORC, ao: '', pat: o.pat ?? 'crack', pal: o.pal ?? 'gold', uv: seam(0.055) }); };
  const hoop = (bone: string, y: number, r: number, t = 0.0075): void => { b.add(lathe([[r - 0.012, y - t], [r + t * 0.8, y - t, 0], [r + t * 0.8, y + t, 0], [r - 0.012, y + t]], 10), { bone, mat: M.brass, color: GOLD, ao: '', fine: true }); };
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.04, 0.034], [0.10, 0.044], [0.42, 0.038], [0.70, 0.032], [0.90, 0.029]], { mat: M.cloth, color: NAVY, ao: '', seg: 8 });
    b.add(ball(0.036, 8), { bone: 'armL' + t, mat: M.brass, color: GOLD, ao: '' }); shell('armL' + t, [[-0.034, 0.053], [-0.050, 0.056], [-0.115, 0.041], [-0.156, 0.045]]); hoop('armL' + t, -0.040, 0.054); hoop('armL' + t, -0.154, 0.045); hand(b, s, 0.96, PORC, M.porcelain);
    // a teacup, upside down, for a shoulder piece; the left one kept its handle
    const cs = s > 0 ? 1 : 0.86, at: P3 = [s * 0.022, 0.004, 0], rot: P3 = [0, 0, s * 0.20];
    b.add(loft([{ y: -0.076, w: 0.120 }, { y: -0.060, w: 0.112 }, { y: 0.000, w: 0.100 }, { y: 0.040, w: 0.074 }, { y: 0.058, w: 0.046 }], { seg: 14, sub: 1, top: true, wall: 0.009 }), { bone: 'armU' + t, at, rot, scale: cs, mat: M.porcelain, color: PORC, ao: '', pat: 'china', pal: 'navy', uv: (_p, u, v) => [u, v] });
    b.add(lathe([[0.048, 0.054], [0.044, 0.078, 0], [0.034, 0.078, 0], [0.032, 0.062]], 10), { bone: 'armU' + t, at, rot, scale: cs, mat: M.porcelain, color: PORC, ao: '' }); b.add(lathe([[0.110, -0.082], [0.126, -0.084, 0], [0.126, -0.068, 0], [0.112, -0.066]], 14), { bone: 'armU' + t, at, rot, scale: cs, mat: M.brass, color: GOLD, ao: '' });
    if (s > 0) b.add(tube([[0.088, 0.030, 0], [0.138, 0.040, 0], [0.166, 0.002, 0], [0.142, -0.040, 0], [0.104, -0.044, 0]], 0.0125, 5, 8), { bone: 'armU' + t, at, rot, mat: M.porcelain, color: PORC, ao: '' });
    limb(b, d, 'leg', s, [[-0.04, 0.058], [0.12, 0.060], [0.40, 0.046], [0.60, 0.040], [0.90, 0.032]], { mat: M.cloth, color: NAVY, ao: '', seg: 9 });
    b.add(ball(0.043, 8), { bone: 'legL' + t, mat: M.brass, color: GOLD, ao: '' }); b.add(loft([{ y: -0.046, w: 0 }, { y: -0.028, w: 0.038, f: 0.030 }, { y: 0.020, w: 0.046, f: 0.036 }, { y: 0.056, w: 0.026, f: 0.022 }, { y: 0.066, w: 0 }], { seg: 8, sub: 1 }), { bone: 'legL' + t, at: [0, 0, 0.026], mat: M.porcelain, color: PORC, ao: '' });
    shell('legL' + t, [[-0.040, 0.054], [-0.060, 0.062], [-0.130, 0.055], [-0.200, 0.042], [-0.222, 0.044]]); hoop('legL' + t, -0.046, 0.057); hoop('legL' + t, -0.220, 0.044);
    shoe(b, s, { w: 0.044, len: 0.165, h: 0.082, sole: 0.016, color: PORC, soleColor: '#d99a2f', point: 0.8, toe: 0.010, mat: M.porcelain });
  });
  // ---- the letter opener
  const pr: [number, number][] = [[0.118, 0.034], [0.150, 0.056], [0.215, 0.047], [0.420, 0.056], [0.700, 0.060], [0.900, 0.052], [1.060, 0.034], [1.170, 0.0005]];
  b.add(blade(pr, (t) => 0.0175 * (1 - 0.55 * t)), { bone: 'bow', mat: M.enamel, color: (p, u) => (u > 0.5 === p.y > 0 ? '#ffe08c' : '#eeb040'), ao: '' });
  for (const s of [1, -1]) b.add(tube([[0, s * 0.0190, 0.160], [0, s * 0.0180, 0.400], [0, s * 0.0135, 0.700]], (t) => 0.0065 * (1 - t * 0.75), 4, 6), { bone: 'bow', mat: M.flat, color: '#9a5a1c', ao: '', ink: 0.3, fine: true });
  b.both((s) => { b.add(tube([[0, 0, 0.098], [s * 0.060, 0, 0.088], [s * 0.112, 0, 0.112], [s * 0.128, 0, 0.158], [s * 0.098, 0, 0.176], [s * 0.084, 0, 0.150]], (t) => lerp(0.0215, 0.0110, t), 5, 9, 0.8), { bone: 'bow', mat: M.brass, color: BRASS, ao: '' }); });
  b.add(ball(0.036, 9, 0.8), { bone: 'bow', at: [0, 0, 0.108], mat: M.porcelain, color: PORC, ao: '', pat: 'rim', pal: 'navy' });
  b.add(rod(0.0215, 0.0190, -0.165, 0.092, 8).rotateX(Math.PI / 2), { bone: 'bow', mat: M.thread, tint: true, along: 9, ao: '' }); b.add(ball(0.027, 8), { bone: 'bow', at: [0, 0, -0.170], mat: M.brass, color: BRASS, ao: '' }); b.add(new THREE.TorusGeometry(0.036, 0.0115, 5, 9).rotateX(Math.PI / 2), { bone: 'bow', at: [0, 0, -0.222], mat: M.brass, color: BRASS, ao: '' });
  ribbon(b, 'seal', 2, CHAINS[CHAINS.length - 1].pts, () => 0.017, { mat: M.cloth, color: PALE, ao: '', nv: 4, thick: 0.008 }); b.add(lathe([[0, -0.012], [0.044, -0.012, 0.004], [0.049, 0, 0], [0.043, 0.011, 0.004], [0.028, 0.012, 0], [0.026, 0.006, 0], [0, 0.006]], 10).rotateX(Math.PI / 2), { bone: 'seal1', at: [0, -0.095, -0.022], mat: M.enamel, color: '#c22a3c', ao: '' });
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

export const saga: HeroSpec = {
  id: 'saga', name: 'Saga', dims: D, weapon: W, face: FACE, side: 0.18,
  style: { cycle: 2.30, stride: 0.56, lift: 0.19, bounce: 0.030, lean: 0.30, width: 0.85, sway: 1.05, stance: 0.088 },
  bones: [], chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.20, -0.01], r: 0.150 }, { bone: 'chest', at: [0, 0.08, 0], r: 0.135 }, { bone: 'hips', at: [0, -0.04, 0], r: 0.180 }, { bone: 'hips', at: [0, -0.16, 0], r: 0.215 }, { bone: 'head', at: [0, 0.24, -0.02], r: 0.262 }],
  build, attack,
  /** in pieces: what is left of her turns on one toe with the blade held out, and never stops until the porcelain is back */
  whirl(p, f) {
    p.reset(); const b = Math.sin(f.t * 6); p.spin = (f.t * 13) % TAU; p.lb = p.rn = 1; p.bx = -0.08; p.by = -0.12 + 0.04 * b; p.bz = 1.0; p.bw = -0.12; p.bp = -0.04; p.br = -0.2; p.el = p.er = 0.3; p.cy = p.uy = -0.10; p.cp = 0.08; p.np = -0.06; p.lift = 0.20 + 0.03 * b;
    p.flp = 1.0; p.fly = 0.02; p.frp = 0.5; p.fry = 0.17; p.frz = 0.06; f.st.gold = 1.3; f.wide = 1.7; f.long = 1.12; f.want = 'determined';
  },
  idle(p, t, f) {
    // the blade rests on her shoulder; now and then she turns it to the light and looks along the edge, or touches the seam on her cheek
    p.lb = 0; p.rn = 1; p.er = 0.30; p.el = 0.2; p.bx = -0.60; p.by = -0.42 + Math.sin(f.t * 1.9) * 0.012; p.bz = 0.56; p.bp = -2.16 + Math.sin(f.t * 0.62) * 0.02; p.bw = 0.46; p.br = 0.25; p.lx = 0.60; p.ly = -0.66; p.lz = 0.06; p.hr -= 0.05; p.hx += 0.020; p.cr += 0.03; p.nr -= 0.03; p.np -= 0.05;
    const c = t % 11, look = smooth(3.2, 3.9, c) * (1 - smooth(6.0, 6.7, c)); if (look > 0) { p.bx = lerp(p.bx, -0.18, look); p.by = lerp(p.by, -0.30, look); p.bz = lerp(p.bz, 0.92, look); p.bp = lerp(p.bp, -1.22, look); p.bw = lerp(p.bw, 0.55, look); p.br = lerp(p.br, 1.2 + Math.sin((c - 4) * 1.6) * 0.35, look); p.lb = look; p.ny = lerp(p.ny, 0.10, look); p.nr += 0.12 * look; p.np += 0.02 * look; f.gaze = [0.35, 0.35]; if (look > 0.5) f.want = 'cool'; }
    const tc = smooth(8.0, 8.5, c) * (1 - smooth(9.7, 10.3, c)); if (tc > 0) { p.lx = lerp(p.lx, 0.40, tc); p.ly = lerp(p.ly, 0.30, tc); p.lz = lerp(p.lz, 0.80, tc); p.el = lerp(p.el, 0.55, tc); p.nr -= 0.14 * tc; p.np += 0.07 * tc; p.bl = c > 8.7 && c < 9.5 ? 1 : 0; }
  },
  /** the sword trails behind her, its point just over the ground */
  carry(p) { const w = Math.cos(p.g0 * TAU), b = Math.abs(w); p.lb = 0; p.rn = 1; p.bx = -0.66; p.by = -0.66 + b * 0.04; p.bz = -0.30 + w * 0.06; p.bw = Math.PI + 0.30 + w * 0.05; p.bp = 0.19 - b * 0.03; p.br = 0.35; p.er = 0.20; p.cp += 0.07; p.hyw *= 0.7; },
  dash(p, f) {
    p.lb = 0; p.rn = 1; if (f.perf?.name === 'q') { p.cp = 1.05; p.np = -0.72; p.bx = -0.10; p.by = 0.12; p.bz = 0.98; p.bw = 0; p.bp = -0.02; p.br = 0; p.lb = 0; p.lx = 0.62; p.ly = 0.05; p.lz = -0.85; p.flz = -0.50; p.frz = 0.34; p.hy = -0.13; f.long = 1.22; f.want = 'determined'; }
    else { p.bx = -0.62; p.by = -0.30; p.bz = -0.72; p.bw = Math.PI + 0.12; p.bp = 0.02; p.br = 0.2; p.lx = 0.55; p.ly = -0.30; p.lz = -0.75; }
  },
  offhand(p) { p.lb = 1; p.bx = 0.70; p.by = -0.70; p.bz = 0.02; p.bw = Math.PI - 0.42; p.bp = 0.30; p.br = 0.3; },
  perf: {
    /** Gold Seam: crouch, one thrust that is a dash, then she stands with her back to it, and with a flick of the wrist the seam goes off */
    q: { dur: 1.15, in: 0.05, out: 0.24, run(p, t, f) {
      const ar = f.arNow, go = smooth(0.02, 0.07, t), st = smooth(0.24, 0.36, t), fl = smooth(0.62, 0.70, t), v = smooth(0.60, 0.65, t) * (1 - smooth(0.70, 0.80, t)); p.lb = 0; p.rn = 1; p.uy = ar; p.up = 0; p.cy = ar + lerp(-0.2, -0.55, st) + fl * 0.35; p.ny = ar + lerp(0, 0.18, st); p.cp = lerp(0.60 * go, 0.20, st); p.np = lerp(-0.30, 0.10, st) - 0.12 * fl; p.hy = -0.10 * go + 0.03 * st; p.hz = 0.03 * go;
      p.bx = lerp(-0.12, -0.92, st) + 0.20 * fl; p.by = lerp(0, -0.20, st) - 0.22 * fl; p.bz = lerp(0.98, 0.30, st); p.bw = lerp(0, -1.45, st) + 0.35 * fl; p.bp = lerp(0, -0.10, st) + 0.62 * fl; p.br = lerp(0, 0.8, st) + fl * 0.8; p.er = 0.45; p.lx = 0.66; p.ly = lerp(-0.1, -0.42, st); p.lz = lerp(-0.7, 0.26, st); p.el = 0.4;
      p.flz += 0.17 * go; p.frz -= 0.20 * go; p.frp += 0.5 * go * (1 - st); f.st.gold = Math.max(f.st.gold ?? 0, 0.5 + 0.5 * v); f.wide = 1 + 0.8 * v; f.want = t < 0.3 ? 'determined' : fl > 0.5 ? 'cool' : 'neutral'; p.bl = t > 0.36 && t < 0.62 ? 1 : 0; if (f.cue(0.26)) f.kick(-2.2); if (f.cue(0.64)) f.kick(1.1); } },
    /** Shards: sword held high, every seam alight; at 0.30 there is no Saga any more (the view takes over) */
    r: { dur: 0.95, in: 0.06, out: 0.20, run(p, t, f) {
      const k = smooth(0, 0.22, t), sh = t > 0.12 ? Math.sin(t * 95) * 0.012 * k : 0, ar = f.arNow; p.uy = ar; p.cy = ar + sh * 2; p.ny = ar - sh; p.cp = -0.20 * k; p.np = -0.16 * k; p.lb = 1; p.rn = 1; p.bx = -0.02 + sh; p.by = lerp(-0.2, 0.62, k); p.bz = 0.86; p.bw = 0; p.bp = lerp(-0.6, -1.66, k); p.br = 1.571 * k; p.el = p.er = 0.75; p.lift = 0.10 * k * (1 - smooth(0.75, 0.95, t)); p.hy = 0.02 * k; p.flp += 0.7 * k; p.frp += 0.5 * k; p.frz -= 0.08 * k; f.st.gold = Math.max(f.st.gold ?? 0, k * 1.25); f.want = 'determined'; if (f.cue(0.10)) f.kick(1.8); } },
    /** whole again: down on one knee, both hands on the hilt, the blade in the ground */
    mend: { dur: 0.95, in: 0.001, out: 0.30, run(p, t, f) {
      const d = smooth(0, 0.06, t), u = smooth(0.42, 0.85, t); p.uy = p.cy = 0; p.lb = p.rn = 1; p.bx = 0; p.by = lerp(0.62, -0.06, d) - 0.16 * u; p.bz = lerp(0.8, 0.98, d); p.bw = 0; p.bp = lerp(-1.9, 1.16, d) - 0.50 * u; p.br = 1.571; p.cp = lerp(-0.2, 0.52, d) - 0.30 * u; p.np = lerp(-0.1, 0.16, d) - 0.30 * u; p.hy = -0.17 * d * (1 - u * 0.75); p.flz += 0.15 * d; p.frz -= 0.20 * d; p.frp += 0.7 * d * (1 - u); p.el = p.er = 0.6; f.long = 1 + 0.25 * (1 - smooth(0.02, 0.10, t)); f.st.gold = Math.max(f.st.gold ?? 0, 1.3 * (1 - smooth(0.1, 0.8, t))); f.want = t < 0.3 ? 'shout' : t < 0.62 ? 'neutral' : 'proud'; if (f.cue(0.04)) f.kick(-3.2); } },
    /** the blade goes up, turns over once and comes back to the shoulder: from her that is a loud cheer */
    cheer: { dur: 1.5, in: 0.10, out: 0.26, run(p, t, f) { const k = smooth(0.10, 0.34, t) * (1 - smooth(1.10, 1.36, t)), a = smooth(0.40, 0.95, t); p.lb = 0; p.rn = 1; p.uy = p.cy = -0.15 * k; p.bx = lerp(-0.6, -0.80, k); p.by = lerp(-0.4, 0.66, k); p.bz = lerp(0.56, 0.24, k); p.bp = lerp(-2.1, -1.50, k) - a * TAU * (k > 0 ? 1 : 0); p.bw = lerp(0.46, 0.1, k); p.br = lerp(0.25, 0, k); p.cp = -0.10 * k; p.np = -0.20 * k; p.ny = -0.12 * k; p.lx = 0.72; p.ly = -0.30; p.lz = 0.18; p.el = 0.5; p.lift += hop((t - 0.10) / 0.30) * 0.09; p.er = 0.5; f.want = k > 0.4 ? 'proud' : 'happy'; if (f.cue(0.40)) f.kick(-1.2); } },
    victory: { dur: 9, hold: true, in: 0.22, run(p, t, f) { const k = smooth(0.05, 0.40, t), br = Math.sin(f.t * 1.9) * 0.015; p.lb = 1; p.rn = 1; p.uy = p.cy = 0; p.bx = 0; p.by = lerp(0.2, 0.18, k) + br; p.bz = lerp(0.9, 0.86, k); p.bw = 0; p.bp = lerp(-1.4, 1.571, k); p.br = 0; p.el = p.er = 0.35; p.cp = -0.06 * k; p.np = -0.10 * k; p.nr = 0.05; p.ny = 0.10; p.hy = 0.01; f.want = t < 3.2 ? 'proud' : 'cool'; f.st.gold = Math.max(f.st.gold ?? 0, 0.6 * k * (1 - smooth(2, 4, t))); if (f.cue(0.36)) f.kick(-1.4); } },
  },
  early(f, dt) { // the seams: a glimmer always, a blaze when she calls on them
    const S = f.st; S.gold = (S.gold ?? 0) * Math.exp(-3.2 * dt); f.ember = clamp(S.gold, 0, 1.4) + 0.05 * (0.5 + 0.5 * Math.sin(f.t * 2.1));
  },
};
