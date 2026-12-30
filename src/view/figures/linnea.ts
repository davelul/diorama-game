/** Linnea — archer from the birch wood. Moss-green elf hood with twinflowers, copper braids, white bark boots, a longbow taller than herself. */
import { clamp, clamp01, lerp, smooth } from '@/core/math';
import * as THREE from 'three';
import { FigureBuilder, M, ball, lathe, link, lock, loft, rbox, sheet, tube, type P3, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { BRASS, arrow, bowKnot, bowLimbs, hair, hand, head, limb, props, ribbon, shoe, strings, type LockDef } from './parts';
import type { Dims, HeroSpec, WeaponDef } from './figure';
import { ring, track } from './pose';

const D: Dims = { hipY: 0.50, hipW: 0.076, legU: 0.205, legL: 0.205, ankleY: 0.075, waistY: 0.555, neckY: 0.880, shoulderY: 0.815, shoulderW: 0.128, armU: 0.175, armL: 0.185, eyeY: 0.232, topY: 0.555 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.62, -0.135], tipL: [0, -0.62, -0.135], limbAt: 0.06, brace: 0.135, draw: 0.30, bend: 0.30 };
const MOSS = '#3f9058', MOSSD = '#2a6a45', LINING = '#f6e27a', CREAM = '#f6e0b0', HAIR = '#e8702c', BARK = '#fbf6ea', BROWN = '#6b3f2a';
const FACE: FaceStyle = {
  eye: { x: 0.098, w: 0.056, h: 0.056, inner: -0.002, outer: 0.004, peak: 0.12, square: 2.3, lash: 0.0125, wing: [0.013, 0.010], spikes: 1, crease: 0.010, colour: '#4a2418' },
  iris: { w: 0.041, h: 0.054, top: '#3c6b2a', mid: '#78a83a', low: '#e3e868', ring: '#24401f', pupil: '#1c2e17' },
  brow: { y: 0.103, w: 0.044, t: 0.0125, arch: 0.012, colour: '#b04c1c' }, mouth: { y: -0.106, w: 0.032, line: '#9c4433' },
  skin: { base: '#ffdfc4', shade: '#f0a98a', line: '#d08a6c', blush: '#f4785e' },
  marks(g, s) { // freckles like the dashes of birch bark
    for (const k of [1, -1]) for (const [x, y, l] of [[0.092, -0.066, 0.011], [0.118, -0.058, 0.008], [0.108, -0.079, 0.007]] as const) { g.globalAlpha = 0.8; brush(g, (t) => [k * (x + (t - 0.5) * l), y], (t) => 0.0042 * Math.sin(Math.PI * (0.15 + 0.7 * t)), s.line, 8); } g.globalAlpha = 1;
    brush(g, (t) => [0.004 + 0.004 * t, -0.052 - 0.014 * t], (t) => 0.0052 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
const V3 = THREE.Vector3;
// the hood is a horn: a wide opening round the face that is swept backwards and up into a drooping peak
const HP = new THREE.CatmullRomCurve3([[0, 0.262, 0.160], [0, 0.282, 0.040], [0, 0.312, -0.080], [0, 0.415, -0.185], [0, 0.560, -0.265], [0, 0.668, -0.355], [0, 0.676, -0.470], [0, 0.590, -0.545]].map(([x, y, z]) => new V3(x, y, z)), false, 'centripetal');
const HR: [number, number][] = [[0.268, 0.300], [0.294, 0.310], [0.284, 0.306], [0.206, 0.226], [0.118, 0.124], [0.070, 0.070], [0.040, 0.040], [0.003, 0.003]];
const hoodAt = (u: number, v: number, o: THREE.Vector3, grow = 0): void => { const n = HR.length - 1, q = Math.min(n - 1e-5, v * n), i = Math.floor(q), t = q - i, s = t * t * (3 - 2 * t), rx = lerp(HR[i][0], HR[i + 1][0], s) + grow, ry = lerp(HR[i][1], HR[i + 1][1], s) + grow, a = (u * 2 - 1) * lerp(2.50, Math.PI, smooth(0.05, 0.42, v)), T = HP.getTangent(v), C = HP.getPoint(v), uy = -T.z, uz = T.y; const c = Math.cos(a), low = c < 0 ? 1 - 0.10 * smooth(0, 0.3, v) * -c : 1; o.set(Math.sin(a) * rx, C.y + c * ry * uy * low, C.z + c * ry * uz * low); };
const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
const CAPE = (u: number, v: number, o: THREE.Vector3): void => { const a = (u - 0.5) * 2, w = Math.abs(a), ang = a * lerp(1.45, 1.18, v), tip = 1 - 0.36 * Math.pow(w, 1.5), r = lerp(0.128, 0.255, Math.pow(v, 0.85)); o.set(Math.sin(ang) * r * 1.12, D.neckY - 0.022 - v * 0.430 * tip - 0.016 * w, -Math.cos(ang) * r - 0.006 - 0.012 * Math.cos(a * 9.4) * v); };
const cp = (u: number, v: number): P3 => { const o = new V3(); CAPE(u, v, o); return [o.x, o.y, o.z]; }, COL = [0.10, 0.5, 0.90];
const CHAINS: ChainDef[] = [
  { name: 'peak', parent: 'head', pts: [L([0, 0.50, -0.235]), L([0, 0.668, -0.355]), L([0, 0.590, -0.545])], hz: 2.3, damp: 0.24, lag: 0.030, max: 0.8 },
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'braidL' : 'braidR', parent: 'head', pts: [L([s * 0.196, 0.055, 0.110]), L([s * 0.204, -0.045, 0.140]), L([s * 0.200, -0.145, 0.150]), L([s * 0.192, -0.250, 0.145])], hz: 1.75, damp: 0.20, lag: 0.030, max: 1.0, hang: 0.45 })),
  ...COL.map((u, i): ChainDef => ({ name: 'cape' + 'ABC'[i], parent: 'chest', pts: [cp(u, 0), cp(u, 0.34), cp(u, 0.67), cp(u, 1)], hz: 1.55, damp: 0.42, lag: 0.060, max: 1.0, hang: 0.25, wave: 0.030, soft: 0.85 })),
  { name: 'sash', parent: 'hips', pts: [[0.120, 0.530, 0.075], [0.150, 0.440, 0.100], [0.162, 0.345, 0.105]], hz: 1.6, damp: 0.25, lag: 0.05, max: 1.0, hang: 0.4, wave: 0.03 },
  { name: 'bell', parent: 'head', pts: [L([0.236, 0.435, 0.120]), L([0.262, 0.345, 0.150])], hz: 2.0, damp: 0.10, lag: 0.02, max: 0.9, hang: 0.6 },
];

function build(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: FACE.skin.base, ears: false });
  // ---- hair: a swept fringe of big locks, a strand on each side, two braids
  const F: LockDef[] = [
    { pts: [[0.030, 0.515, 0.060], [0.020, 0.480, 0.205], [-0.050, 0.385, 0.258], [-0.105, 0.305, 0.250]], w: 0.070 }, { pts: [[0.020, 0.515, 0.060], [-0.060, 0.480, 0.185], [-0.150, 0.385, 0.200], [-0.198, 0.285, 0.165]], w: 0.066 },
    { pts: [[0.030, 0.515, 0.060], [0.070, 0.480, 0.195], [0.055, 0.385, 0.258], [0.012, 0.322, 0.262]], w: 0.058 }, { pts: [[0.030, 0.515, 0.060], [0.110, 0.480, 0.175], [0.150, 0.385, 0.210], [0.120, 0.308, 0.240]], w: 0.062 },
    { pts: [[0.040, 0.512, 0.050], [0.160, 0.455, 0.130], [0.212, 0.345, 0.140], [0.216, 0.250, 0.140]], w: 0.060 },
    ...[1, -1].map((s): LockDef => ({ pts: [[s * 0.190, 0.420, 0.095], [s * 0.238, 0.300, 0.110], [s * 0.232, 0.170, 0.135], [s * 0.196, 0.050, 0.120]], w: 0.050, root: 0.9, blunt: 0.55, belly: 0.5 })),
  ]; hair(b, F, HAIR, d, { band: 0.40 });
  b.both((s, t) => {
    const R = [0.026, 0.044, 0.030, 0.043, 0.029, 0.040, 0.026, 0.034, 0.018], y0 = d.neckY + 0.060; b.add(loft(R.map((r, i) => ({ y: y0 - (i / 8) * 0.262, w: r, f: r * 0.88, x: s * (0.197 + 0.006 * Math.sin((i / 8) * 3)) + (i % 2 ? (i % 4 === 1 ? 0.007 : -0.007) : 0), z: 0.112 + 0.036 * Math.sin((i / 8) * 1.9) })), { seg: 7, sub: 1, top: true, bot: true }), { bone: 'head', abs: true, skin: (_u, _v, p): Skin => link('braid' + t, 3, clamp01((y0 - p.y) / 0.30)), mat: M.hair, color: (_p, _u, v) => (Math.round(v * 8) % 2 ? '#f28238' : '#c9531f'), ao: '', uv: (_p, u) => [Math.sin(u * 6.283), 0.1], along: 0.9 });
    b.add(lock([[s * 0.196, d.neckY - 0.190, 0.150], [s * 0.202, d.neckY - 0.250, 0.154], [s * 0.184, d.neckY - 0.330, 0.150]], { w: 0.040, up: [0, 0, 1], th: 0.8, belly: 0.4, root: 0.5, steps: 4 }), { bone: 'braid' + t + '2', abs: true, mat: M.hair, color: HAIR, ao: '', uv: (_p, u) => [u, 0.2] });
    bowKnot(b, 'braid' + t + '2', [s * 0.196, d.neckY - 0.196, 0.172], 0.062, { tint: true, abs: true });
  });
  // ---- hood
  const hs = (_u: number, v: number): Skin => { const k = link('peak', 2, clamp01((v - 0.52) / 0.48)); return ['head', 'head', 0, k[0], k[1], k[2], smooth(0.46, 0.66, v)]; };
  b.add(sheet((u, v, o) => hoodAt(u, v * 0.80, o), 22, 11, { single: true, flip: true, thick: 0.03 }), { bone: 'head', abs: true, at: [0, d.neckY, 0], skin: (u, v) => hs(u, v * 0.80), mat: M.felt, color: MOSS, ao: 'head', aoMul: 0.8 });
  b.add(sheet((u, v, o) => hoodAt(u, 0.775 + v * 0.225, o, 0.007 * (1 - v)), 12, 5, { single: true, flip: true, thick: 0.03 }), { bone: 'head', abs: true, at: [0, d.neckY, 0], skin: (u, v) => hs(u, 0.775 + v * 0.225), mat: M.felt, tint: true, ao: '' });
  b.add(sheet((u, v, o) => hoodAt(u, v * 0.32, o, -0.014 - 0.045 * v), 16, 4, { single: true, thick: 0 }), { bone: 'head', at: [0, 0, 0], mat: M.felt, color: LINING, ao: 'head', ink: 0.4 });
  { const o = new V3(), pts: P3[] = []; for (let i = 0; i <= 14; i++) { hoodAt(0.02 + (i / 14) * 0.96, 0, o, 0.004); pts.push([o.x, o.y, o.z + 0.004]); } b.add(tube(pts, 0.024, 6, 26, 0.86), { bone: 'head', mat: M.felt, color: LINING, ao: 'head', aoMul: 0.5 }); }
  // twinflowers at the temple
  b.add(tube([[0.205, 0.470, 0.150], [0.246, 0.462, 0.150], [0.258, 0.420, 0.158]], 0.0065, 4, 4), { bone: 'head', mat: M.flat, color: MOSSD, ao: '', fine: true });
  for (const [x, y, z, r] of [[0.262, 0.412, 0.170, 0.25], [0.232, 0.420, 0.196, -0.35]] as const) { b.add(loft([{ y: 0.012, w: 0.010 }, { y: 0, w: 0.020 }, { y: -0.030, w: 0.026 }, { y: -0.056, w: 0.044 }], { seg: 8, sub: 1, top: true, wall: 0.006 }), { bone: 'bell0', abs: true, at: [x, d.neckY + y, z], rot: [-0.25, 0, r], mat: M.flat, color: (_p, _u, v) => (v < 0.4 ? '#ffd3de' : '#f27a9c'), ao: '' }); }
  b.add(sheet((u, v, o) => o.set((u - 0.5) * 0.062 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.9)), v * 0.085, 0.012 * Math.sin(v * 3)), 2, 3, { thick: 0.006 }), { bone: 'head', at: [0.222, 0.462, 0.168], rot: [0.2, 0.6, -0.6], mat: M.flat, color: MOSSD, ao: '', fine: true });
  // ---- tunic with an embroidered hem, sash in the player's colour
  const leg = (p: THREE.Vector3): Skin => { const k = smooth(0.50, 0.38, p.y); return p.y > 0.50 ? ['chest', 'hips', 1 - smooth(0.52, 0.60, p.y)] : ['hips', p.x > 0 ? 'legUL' : 'legUR', k * 0.55 * clamp01(Math.abs(p.x) / 0.06)]; };
  b.add(loft([{ y: 0.352, w: 0.196, f: 0.172 }, { y: 0.440, w: 0.160, f: 0.142 }, { y: 0.545, w: 0.116, f: 0.102, k: true }, { y: 0.660, w: 0.128, f: 0.112 }, { y: 0.770, w: 0.134, f: 0.106 }, { y: 0.835, w: 0.100, f: 0.084 }, { y: 0.872, w: 0.056, f: 0.056 }], { seg: 18, sub: 2, wall: 0.012 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => leg(p), mat: M.cloth, color: CREAM, ao: 'body', uv: (p, u) => [u, (p.y - 0.352) / 0.20], pat: 'zigzag', pal: 'moss' });
  b.add(loft([{ y: 0.512, w: 0.128, f: 0.113 }, { y: 0.520, w: 0.137, f: 0.122 }, { y: 0.575, w: 0.133, f: 0.118 }, { y: 0.584, w: 0.120, f: 0.105 }], { seg: 16, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.5], mat: M.cloth, tint: true, ao: 'body', aoMul: 0.6 });
  ribbon(b, 'sash', 2, [[0.118, 0.545, 0.075], [0.146, 0.450, 0.104], [0.166, 0.335, 0.108]], (t) => 0.024 + 0.016 * t, { tint: true, mat: M.cloth, ao: '', side: [0.75, 0, -0.65], cut: 0.18 }); b.add(ball(0.030, 7, 1, 0.8), { bone: 'hips', abs: true, at: [0.112, 0.548, 0.078], mat: M.cloth, tint: true, ao: '' });
  // ---- arms, legs
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.05, 0.030], [0.03, 0.050], [0.25, 0.046], [0.50, 0.040], [0.66, 0.043]], { mat: M.cloth, color: CREAM, ao: '', seg: 9 });
    b.add(loft([{ y: -0.035, w: 0.046 }, { y: -0.048, w: 0.050 }, { y: -0.120, w: 0.043 }, { y: -0.150, w: 0.047 }, { y: -0.160, w: 0.038 }], { seg: 9, sub: 1, bot: true }), { bone: 'armL' + t, mat: M.bark, color: BARK, ao: '', pat: 'bark', pal: 'ink', uv: (_p, u, v) => [u, v * 0.7] }); hand(b, s, 1, FACE.skin.base);
    limb(b, d, 'leg', s, [[-0.04, 0.050], [0.10, 0.064], [0.35, 0.056], [0.55, 0.046], [0.80, 0.042]], { mat: M.cloth, color: BROWN, ao: '', seg: 9 });
    b.add(loft([{ y: -0.028, w: 0.064 }, { y: -0.036, w: 0.069 }, { y: -0.078, w: 0.066 }, { y: -0.086, w: 0.056 }], { seg: 10, sub: 1, top: true }), { bone: 'legL' + t, mat: M.felt, color: LINING, ao: '' });
    b.add(loft([{ y: -0.070, w: 0.054 }, { y: -0.130, w: 0.047 }, { y: -0.200, w: 0.047 }, { y: -0.235, w: 0.046 }], { seg: 10, sub: 1 }), { bone: 'legL' + t, mat: M.bark, color: BARK, ao: '', pat: 'bark', pal: 'ink', uv: (_p, u, v) => [u, v * 0.62 + 0.2] });
    shoe(b, s, { w: 0.050, len: 0.150, h: 0.075, sole: 0.018, color: BARK, soleColor: BROWN, toe: 0.020, mat: M.bark, pat: 'bark', pal: 'ink' });
  });
  // ---- cape: a leaf
  b.add(sheet(CAPE, 12, 8, { thick: 0.016, flip: true }), { bone: 'chest', abs: true, mat: M.felt, color: (_p, _u, v) => (v < 0.02 ? MOSSD : MOSSD), pat: 'leaf', pal: 'moss', ao: 'body', aoMul: 0.4, uv: (_p, u, v) => [u, v], skin: (u, v): Skin => { const q = clamp01((u - 0.10) / 0.80) * 2, i = Math.min(1, Math.floor(q)), a = link('cape' + 'ABC'[i], 3, v), c = link('cape' + 'ABC'[i + 1], 3, v); return [a[0], a[1], a[2], c[0], c[1], c[2], smooth(0, 1, q - i)]; } });
  b.add(loft([{ y: 0.790, w: 0.168, f: 0.140 }, { y: 0.800, w: 0.176, f: 0.148 }, { y: 0.850, w: 0.130, f: 0.118 }, { y: 0.900, w: 0.096, f: 0.092 }, { y: 0.915, w: 0.078, f: 0.076 }], { seg: 16, sub: 1, wall: 0.010 }), { bone: 'chest', abs: true, mat: M.felt, color: MOSS, ao: 'body', pat: 'hem', pal: 'cream', uv: (_p, u, v) => [u, v] });
  b.add(ball(0.024, 8, 1, 0.6), { bone: 'chest', abs: true, at: [0, 0.822, 0.146], mat: M.brass, color: BRASS, ao: '' });
  // ---- quiver
  { const Q = 'quiver'; b.add(lathe([[0, -0.19], [0.046, -0.19, 0.006], [0.062, 0.10, 0.004], [0.050, 0.10], [0, 0.05]], 10), { bone: Q, mat: M.bark, color: BARK, pat: 'bark', pal: 'ink', ao: '' }); for (const [y, r] of [[-0.165, 0.052], [0.078, 0.066]]) b.add(lathe([[r - 0.010, y - 0.018], [r, y - 0.014, 0], [r, y + 0.014, 0], [r - 0.010, y + 0.018]], 10), { bone: Q, mat: M.leather, color: BROWN, ao: '' });
    ([[0.022, 0.012, 0.1], [-0.024, 0.006, -0.12], [0.002, -0.024, 0.06]] as P3[]).forEach((p, i) => arrow(b, Q, { at: [p[0], 0.27 + i * 0.012, p[1]], rot: [Math.PI / 2 + p[2] * 0.8, 0, 0.7 * i], len: 0.24, head: false, fletch: i === 1 ? '#fbf3e2' : undefined, tint: i !== 1, fine: true })); }
  // ---- longbow with recurved tips
  bowLimbs(b, W, { mat: M.paintwood, color: (_p, _u, v) => (v > 0.86 ? '#fbf6ea' : v < 0.16 ? '#fbf6ea' : '#a45a2c'), pts: [[0, 0.0, 0.004], [0, 0.12, 0.024], [0, 0.28, 0.010], [0, 0.45, -0.066], [0, 0.58, -0.146], [0, 0.66, -0.128]], r: (t) => lerp(0.0265, 0.0125, Math.pow(t, 1.2)), flat: 0.8, steps: 14 });
  b.add(lathe([[0.024, -0.068], [0.031, -0.060, 0], [0.031, 0.060, 0], [0.024, 0.068]], 8), { bone: 'bow', at: [0, 0, 0.008], mat: M.cloth, tint: true, ao: '' });
  strings(b, 0.0055, '#fff6df'); arrow(b, 'arrow', { tint: true, len: 0.52, size: 1.1 });
  // hunting horn for The Wild Hunt
  b.add(tube([[0, 0, 0], [0, -0.015, 0.05], [0, -0.012, 0.10], [0, 0.018, 0.155], [0, 0.085, 0.195]], (t) => lerp(0.012, 0.056, t * t), 8, 9), { bone: 'horn', mat: M.horn, color: '#fbe6bd', ao: '' }); b.add(tube([[0, 0.066, 0.188], [0, 0.090, 0.197]], 0.060, 8, 1), { bone: 'horn', mat: M.brass, color: BRASS, ao: '' }); b.add(tube([[0, 0.088, 0.196], [0, 0.0925, 0.1978]], 0.046, 8, 1), { bone: 'horn', mat: M.flat, color: '#5a3324', ao: '', ink: 0.4 });
  b.add(rbox(0.040, 0.042, 0.028, 0.012), { bone: 'hips', at: [-0.095, -0.02, 0.110], rot: [0, -0.7, 0], mat: M.leather, color: '#a9633a', ao: '', fine: true });
  props(b, d);
}

const draw = track([0, 0], [0.09, 0], [0.32, 1, 'out'], [0.52, 1.04], [0.545, -0.12, 'lin'], [0.60, 0.04], [0.68, 0]);
const hp = new V3(), hs1 = new V3(), hg = new V3(), hq = new THREE.Quaternion(), HK = 1.35, HORN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.10, -1.0, 0, 'YXZ'));
export const linnea: HeroSpec = {
  id: 'linnea', name: 'Linnea', dims: D, weapon: W, face: FACE,
  style: { cycle: 2.15, stride: 0.50, lift: 0.20, bounce: 0.036, lean: 0.27, width: 0.9, sway: 1, stance: 0.092 },
  bones: [{ name: 'quiver', parent: 'hips', at: [-0.150, 0.535, -0.120] }, { name: 'horn', parent: 'fig', at: [0, 0, 0] }],
  chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.19, 0], r: 0.150 }, { bone: 'chest', at: [0, 0.06, 0], r: 0.135 }, { bone: 'hips', at: [0, -0.02, 0], r: 0.165 }, { bone: 'hips', at: [0, -0.12, 0.01], r: 0.180 }],
  build,
  idle(p, t, f) {
    // the longbow stands beside her like a staff; now and then she shades her eyes and scans the horizon, or tilts her head at something
    p.bx = 0.92; p.by = -0.60 + Math.sin(f.t * 1.9) * 0.01; p.bz = 0.30; p.br = -0.07 + Math.sin(f.t * 0.62) * 0.02; p.bp = -0.05; p.rx = -0.56; p.ry = -0.76; p.rz = 0.16; p.er = 0.20; p.dr = 0;
    const c = t % 9.5, look = smooth(4.2, 4.6, c) * (1 - smooth(7.0, 7.4, c)); if (look > 0) { p.rx = lerp(p.rx, -0.30, look); p.ry = lerp(p.ry, 0.98, look); p.rz = lerp(p.rz, 0.86, look); p.er = lerp(p.er, 1, look); p.ny = lerp(p.ny, Math.sin((c - 4.4) * 1.9) * 0.75, look); p.np = lerp(p.np, -0.10, look); p.hy += 0.016 * look; p.lift += 0; p.cp -= 0.05 * look; if (look > 0.5) f.want = 'focused'; }
    const pl = smooth(1.5, 1.8, c) * (1 - smooth(3.0, 3.4, c)); if (pl > 0) { p.nr += 0.20 * pl; p.np += 0.06 * pl; p.ny += 0.26 * pl; p.cr -= 0.07 * pl; p.hx += 0.025 * pl; if (pl > 0.5) f.want = 'happy'; }
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.78; p.by = -0.62 + Math.abs(w) * 0.05; p.bz = 0.05 - w * 0.22; p.bp = 1.12 - w * 0.12; p.bw = 0.10; p.br = -0.10; },
  perf: {
    /** Arrow Rain: down into the knees, one enormous sky-high draw that is held, then she lifts off the ground */
    q: { dur: 1.0, in: 0.07, out: 0.22, run(p, t, f) {
      const dr = draw(t), pre = smooth(0, 0.16, t), side = pre * (1 - smooth(0.58, 0.84, t)) /* side-on and leaning away, so the arrow passes beside the right cheek */, rel = t > 0.52 ? ring(t - 0.52, 3, 7) : 0, up = lerp(-0.2, 1.16, smooth(0.03, 0.26, t)), ar = f.arNow; p.uy = ar; p.up = up; p.cy = ar - lerp(0.75, 1.35, side); p.cr = -0.20 * side; p.ny = ar - 0.1; p.np = -0.60 * pre; p.nr = lerp(0.12, -0.16, side); p.cp = -0.26 * pre + 0.10 * side + rel * 0.10; p.hy = -0.11 * smooth(0, 0.18, t) * (1 - smooth(0.40, 0.54, t)) + 0.02 * smooth(0.5, 0.56, t); p.lift = Math.max(0, Math.sin(clamp01((t - 0.52) / 0.32) * Math.PI)) * 0.24;
      p.lb = 1; p.rn = t < 0.53 ? smooth(0.04, 0.10, t) : 0; p.dr = dr; p.ar = t < 0.53 ? 1.25 : 0; p.bx = lerp(-0.12, -0.70, side); p.by = 0.02 - rel * 0.04; p.bz = 0.95; p.br = lerp(0.55, 0.20, side); p.bp = rel * 0.35; p.er = 1; p.rx = -0.9; p.ry = 0.5; p.rz = -0.6; p.flz += 0.10; p.frz -= 0.10; p.flp = p.frp = p.lift * 3; f.want = t < 0.5 ? 'determined' : 'shout'; f.gaze = [0, 0.8]; if (f.cue(0.52)) f.kick(2.4); if (f.cue(0.84)) f.kick(-1.8); } },
    /** The Wild Hunt: she blows the horn, then points her bow down the road */
    r: { dur: 1.5, in: 0.10, out: 0.28, run(p, t, f) {
      const ar = f.arNow, blow = smooth(0.10, 0.30, t) * (1 - smooth(0.82, 0.94, t)), pt = smooth(0.86, 1.00, t), puff = Math.max(0, Math.sin((t - 0.3) * 30)) * 0.012 * blow; p.uy = ar; p.cy = ar - 0.25 + pt * -0.5; p.ny = ar; p.cp = -0.30 * blow + 0.16 * smooth(0, 0.12, t) * (1 - blow) + 0.20 * pt; p.np = -0.30 * blow + 0.04 * pt; p.rn = 0; p.ar = 0; p.dr = 0; p.up = 0;
      p.rx = lerp(-0.5, -0.42, blow); p.ry = lerp(-0.4, 0.57 + puff, blow); p.rz = lerp(0.3, 0.80, blow); p.er = 0.75; p.sp = blow; p.bx = lerp(0.95, 0.05, pt); p.by = lerp(0.10, 0.05, pt); p.bz = lerp(-0.25, 1.04, pt); p.bp = lerp(-0.5, 1.45, pt); p.br = lerp(-0.5, 0, pt); p.el = 0.8; p.hy = 0.02 * blow - 0.08 * pt; p.hz = -0.03 * blow + 0.05 * pt; p.flz += 0.15 * pt; p.frz -= 0.11 * pt; p.bl = blow > 0.8 ? 1 : 0; f.want = pt > 0.4 ? 'shout' : 'determined'; if (f.cue(0.30)) f.kick(1.6); if (f.cue(0.92)) f.kick(-1.2); } },
  },
  early(f) {
    const r = f.rig, q = r.index('quiver'); r.fk(q, 0.50 + Math.sin(f.phase * 12.566) * 0.05 * f.mv, 0, 0.42); const h = r.index('horn'), b = f.bi;
    // the horn comes up from the belt in her hand, at its full size, and sweeps out past the right cheek: seen from the front it must never pass for a nose
    if (f.perf?.name === 'r' && f.perf.t < 0.98) { const k = f.pose.sp; hp.set(-0.030, 0.105, 0.225).applyMatrix4(r.world[b.head]); hq.copy(r.quat[b.head]).multiply(HORN); hg.set(0, -0.012, 0.10).multiplyScalar(HK).applyQuaternion(hq); hs1.copy(r.pos[b.handR]).sub(hg); r.set(h, hs1.lerp(hp, k), hq, hg.setScalar(HK * smooth(0.02, 0.08, f.perf.t) * (1 - smooth(0.90, 0.98, f.perf.t)))); } else r.hide(h);
  },
};
