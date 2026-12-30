/** Rune — folded paper and midnight ink. A pointed hat folded from an old map, a cloak the colour of the hour before midnight, an inkwell at his belt and a quill as tall as a staff. */
import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, M, ball, lathe, link, loft, plate, rod, sheet, tube, type P3, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { BRASS, hair, hand, head, limb, props, ribbon, shoe, type LockDef } from './parts';
import { NO_BOW, type Dims, type FigInput, type HeroFigure, type HeroSpec, type WeaponDef } from './figure';
import { ring, track, type Pose } from './pose';

const D: Dims = { hipY: 0.480, hipW: 0.070, legU: 0.195, legL: 0.195, ankleY: 0.075, waistY: 0.535, neckY: 0.850, shoulderY: 0.782, shoulderW: 0.122, armU: 0.172, armL: 0.182, eyeY: 0.228, topY: 0.540 };
/** the quill lies along +Z with its nib in front and the plume behind */
const W: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, 0, 0], fore: [0, 0, 0.210], root: [0, 0, 0.46], tip: [0, 0, 0.640] };
const PAPER = '#f8edd2', MAP = '#f9e9bf', NIGHT = '#2c3d8c', DEEP = '#212c66', LINING = '#7d62e8', HAIR = '#30305f', SKIN = '#ffe6d2', INK = '#a06bff', BROWN = '#8a5a38';
const FACE: FaceStyle = {
  eye: { x: 0.097, w: 0.055, h: 0.050, inner: -0.004, outer: -0.002, peak: 0.05, square: 2.5, lash: 0.0135, wing: [0.013, 0.004], crease: 0.012, colour: '#26224f' },
  iris: { w: 0.040, h: 0.052, top: '#4a2aa8', mid: '#8d5cf2', low: '#e6b8ff', ring: '#2a1a66', pupil: '#1e1450' },
  brow: { y: 0.098, w: 0.041, t: 0.0110, arch: 0.013, colour: '#30305f' }, mouth: { y: -0.106, w: 0.027, line: '#8f4a4c' },
  skin: { base: SKIN, shade: '#dcae9e', line: '#c48f7e', blush: '#f2917e' },
  marks(g, s) { // a full stop and a comma under the left eye, and a thumb of ink on the other cheek
    const ink = '#4b36a8'; g.fillStyle = ink; g.beginPath(); g.ellipse(0.146, -0.060, 0.0085, 0.0085, 0, 0, 7); g.fill(); brush(g, (t) => [0.153 - 0.014 * t * t, -0.062 - 0.026 * t], (t) => 0.0085 * (1 - t), ink, 10);
    g.globalAlpha = 0.85; brush(g, (t) => [-0.176 + 0.050 * t, -0.046 - 0.026 * t], (t) => 0.017 * Math.sin(Math.PI * (0.18 + 0.66 * t)), ink, 14); brush(g, (t) => [-0.166 + 0.034 * t, -0.070 - 0.016 * t], (t) => 0.008 * Math.sin(Math.PI * (0.1 + 0.8 * t)), ink, 10); g.globalAlpha = 1;
    brush(g, (t) => [0.003 + 0.004 * t, -0.052 - 0.013 * t], (t) => 0.0048 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
const V3 = THREE.Vector3, L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
/** every facet its own normal: paper is folded, not blown */
const fold = (g: THREE.BufferGeometry): THREE.BufferGeometry => { const h = g.toNonIndexed(); h.computeVertexNormals(); g.dispose(); return h; };
const CAPE = (u: number, v: number, o: THREE.Vector3): void => { const a = (u - 0.5) * 2, w = Math.abs(a), ang = a * lerp(2.45, 1.80, Math.pow(v, 0.6)), tip = 1 - 0.10 * Math.pow(w, 2), r = lerp(0.108, 0.322, Math.pow(v, 0.56)) + 0.014 * Math.cos(a * 15.7) * smooth(0.25, 1, v); o.set(Math.sin(ang) * r * 1.08, D.neckY - 0.034 - v * 0.605 * tip - 0.012 * w, -Math.cos(ang) * r - 0.004); };
const cp = (u: number, v: number): P3 => { const o = new V3(); CAPE(u, v, o); return [o.x, o.y, o.z]; }, COL = [0.07, 0.36, 0.64, 0.93];
// the hat: brim and cone share one tilt; the point is folded over twice
const HAT = new THREE.Matrix4().compose(new V3(0, 0.398, -0.012), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.20, 0, 0.05, 'YXZ')), new V3(1, 1, 1)), hatP = (x: number, y: number, z: number): P3 => { const p = new V3(x, y, z).applyMatrix4(HAT); return [p.x, p.y, p.z]; };
const TIP: P3[] = [[0, 0.250, -0.020], [0.030, 0.420, -0.075], [0.105, 0.545, -0.155]];
const CHAINS: ChainDef[] = [
  { name: 'tip', parent: 'head', pts: TIP.map((p) => L(hatP(...p))), hz: 2.6, damp: 0.26, lag: 0.022, max: 0.55 },
  ...COL.map((u, i): ChainDef => ({ name: 'cape' + 'ABCD'[i], parent: 'chest', pts: [cp(u, 0), cp(u, 0.36), cp(u, 0.68), cp(u, 1)], hz: 1.45, damp: 0.42, lag: 0.066, max: 1.05, hang: 0.25, wave: 0.032, soft: 0.86 })),
  { name: 'scarf', parent: 'chest', pts: [[-0.070, 0.842, -0.090], [-0.120, 0.760, -0.200], [-0.150, 0.640, -0.275], [-0.165, 0.500, -0.315]], hz: 1.5, damp: 0.30, lag: 0.075, max: 1.2, hang: 0.25, wave: 0.050, soft: 0.88 },
  { name: 'band', parent: 'head', pts: [L(hatP(-0.262, 0.035, -0.060)), L(hatP(-0.350, 0.000, -0.170)), L(hatP(-0.390, -0.075, -0.290))], hz: 1.8, damp: 0.26, lag: 0.050, max: 1.0, hang: 0.25, wave: 0.040 },
];

function build(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: SKIN, cheek: 0.224, neck: 0.048 });
  // ---- hair: it has not been combed since the last chapter
  const F: LockDef[] = [
    { pts: [[0.020, 0.480, 0.150], [-0.020, 0.420, 0.232], [-0.066, 0.350, 0.262], [-0.088, 0.286, 0.256]], w: 0.062 }, { pts: [[-0.060, 0.480, 0.130], [-0.120, 0.405, 0.205], [-0.170, 0.325, 0.206], [-0.196, 0.240, 0.176]], w: 0.062 },
    { pts: [[0.040, 0.480, 0.150], [0.052, 0.420, 0.236], [0.038, 0.355, 0.268], [0.010, 0.300, 0.272]], w: 0.052 }, { pts: [[0.070, 0.480, 0.130], [0.122, 0.405, 0.208], [0.136, 0.335, 0.226], [0.110, 0.272, 0.240]], w: 0.056 }, { pts: [[0.100, 0.470, 0.110], [0.180, 0.390, 0.150], [0.216, 0.295, 0.152], [0.226, 0.200, 0.146]], w: 0.056 },
    ...[1, -1].flatMap((s): LockDef[] => [{ pts: [[s * 0.190, 0.420, 0.050], [s * 0.248, 0.300, 0.070], [s * 0.262, 0.160, 0.080], [s * 0.244, 0.048, 0.112]], w: 0.060, root: 0.9 }, { pts: [[s * 0.180, 0.420, -0.040], [s * 0.262, 0.280, -0.050], [s * 0.284, 0.130, -0.050], [s * 0.306, 0.020, -0.024]], w: 0.072, root: 0.9 }, { pts: [[s * 0.110, 0.400, -0.180], [s * 0.176, 0.250, -0.208], [s * 0.190, 0.100, -0.206], [s * 0.216, -0.020, -0.214]], w: 0.082, root: 0.9 }]),
    { pts: [[0, 0.400, -0.210], [0, 0.240, -0.248], [0.012, 0.080, -0.238], [-0.014, -0.050, -0.250]], w: 0.086, root: 0.9 },
  ]; hair(b, F, HAIR, d, { band: 0.34 });
  b.add(loft([{ y: 0.110, w: 0.200, f: 0.05, b: 0.176, z: -0.050 }, { y: 0.250, w: 0.250, f: 0.120, b: 0.228, z: -0.020 }, { y: 0.400, w: 0.252, f: 0.170, b: 0.232, z: -0.010 }], { seg: 14, sub: 1, bot: true }), { bone: 'head', mat: M.hair, color: HAIR, ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.06, uv: (p) => [0.9, (p.y - 0.03) / 0.62] });
  // ---- the hat. Brim: eight corners of an old map, turned up on the left, dipping behind
  const BR: [number, number, number][] = [[0.06, 0.345, 0.020], [0.95, 0.372, -0.006], [1.66, 0.392, 0.070], [2.45, 0.400, -0.020], [3.20, 0.425, -0.070], [3.95, 0.405, -0.035], [4.70, 0.392, -0.030], [5.45, 0.366, 0.000]];
  const brim = (u: number, v: number, o: THREE.Vector3): void => { const q = u * 8, i = Math.floor(Math.min(7.9999, Math.max(0, q))), t = q - i, A = BR[i % 8], B = BR[(i + 1) % 8], x0 = Math.sin(A[0]) * A[1], z0 = Math.cos(A[0]) * A[1], x1 = Math.sin(B[0]) * B[1], z1 = Math.cos(B[0]) * B[1], x = lerp(x0, x1, t), z = lerp(z0, z1, t), y = lerp(A[2], B[2], t), l = Math.hypot(x, z), k = lerp(0.232 / l, 1, v); o.set(x * k, y * v * v + 0.004 + 0.016 * v, z * k).applyMatrix4(HAT); };
  b.add(fold(sheet(brim, 16, 2, { thick: 0.014 })), { bone: 'head', mat: M.paper, color: MAP, ao: 'head', aoMul: 0.5, pat: 'map', pal: 'brown', uv: (p) => [p.x * 3.7 + 0.4, p.z * 3.7 + 0.2] });
  const cone: [number, number, number, number, number][] = [[0, 0, 0, 0.258, 0], [0, 0.100, -0.004, 0.212, 0], [0, 0.250, -0.020, 0.136, 0.10], [0.030, 0.420, -0.075, 0.066, 0.34], [0.105, 0.545, -0.155, 0.002, 0.5]], seg = 10, rows = cone.length - 1;
  const cn = (u: number, v: number, o: THREE.Vector3): void => { v = 1 - v; const q = Math.max(0, v * rows), i = Math.min(rows - 1, Math.floor(q)), t = q - i, A = cone[i], B = cone[i + 1], j = Math.max(0, Math.min(seg - 1, Math.floor(u * seg))), s = u * seg - j, r = lerp(A[3], B[3], t), tw = lerp(A[4], B[4], t), a0 = (j / seg) * TAU + tw + Math.PI, a1 = ((j + 1) / seg) * TAU + tw + Math.PI, K = lerp(1, 0.80, smooth(0.14, 0.42, v)) /* pleats that start above the band */; o.set(lerp(A[0], B[0], t) + lerp(Math.sin(a0) * (j % 2 ? K : 1), Math.sin(a1) * (j % 2 ? 1 : K), s) * r, lerp(A[1], B[1], t), lerp(A[2], B[2], t) + lerp(Math.cos(a0) * (j % 2 ? K : 1), Math.cos(a1) * (j % 2 ? 1 : K), s) * r).applyMatrix4(HAT); };
  b.add(fold(sheet(cn, seg, rows * 2, { single: true, thick: 0 })), { bone: 'head', abs: true, at: [0, d.neckY, 0], mat: M.paper, color: (_p, _u, v) => (v < 0.1 ? '#f8e8bf' : MAP), ao: 'head', aoMul: 0.4, pat: 'map', pal: 'brown', uv: (p, u) => [u * 4.2, p.y * 3.6 + 0.3], skin: (_u, w): Skin => { const v = 1 - w, k = link('tip', 2, clamp01((v - 0.5) / 0.5)); return ['head', 'head', 0, k[0], k[1], k[2], smooth(0.46, 0.60, v)]; } });
  // the band in his colour, with an end that flies, held by a paper clip; one red cross where the treasure is
  b.add(sheet((u, v, o) => { const a = u * TAU + Math.PI, r = lerp(0.219, 0.252, v) + 0.006; o.set(Math.sin(a) * r, 0.082 - v * 0.070, Math.cos(a) * r - 0.002).applyMatrix4(HAT); }, 16, 1, { single: true, thick: 0.02 }), { bone: 'head', mat: M.cloth, tint: true, ao: '' });
  ribbon(b, 'band', 2, CHAINS.find((c) => c.name === 'band')!.pts, (t) => 0.030 + 0.022 * t, { mat: M.cloth, tint: true, color: '#efe6ee', ao: '', side: [0.1, 1, 0.1], cut: 0.24, nv: 5 });
  for (const [x, y, z] of [[0.085, 0.034, 0.238], [0.118, 0.034, 0.222]] as const) b.add(tube([hatP(x, y + 0.055, z - 0.010), hatP(x, y - 0.024, z + 0.020)], 0.0065, 4, 2), { bone: 'head', mat: M.steel, color: '#e6ecf6', ao: '', fine: true }); b.add(tube([hatP(0.085, 0.090, 0.226), hatP(0.101, 0.106, 0.216), hatP(0.118, 0.090, 0.210)], 0.0065, 4, 3), { bone: 'head', mat: M.steel, color: '#e6ecf6', ao: '', fine: true });
  for (const r of [0.7, -0.87]) b.add(plate([[-0.046, -0.010], [0.046, -0.010], [0.046, 0.010], [-0.046, 0.010]], 0.006, 0), { bone: 'head', at: hatP(-0.070, 0.180, 0.144), rot: [-0.62, -0.36, r], mat: M.flat, color: '#d23a34', ao: '', ink: 0, fine: true });
  // ---- a tunic of written pages, pleated
  const leg = (p: THREE.Vector3): Skin => (p.y > 0.50 ? ['chest', 'hips', 1 - smooth(0.50, 0.58, p.y)] : ['hips', p.x > 0 ? 'legUL' : 'legUR', smooth(0.48, 0.34, p.y) * 0.55 * clamp01(Math.abs(p.x) / 0.06)]);
  b.add(loft([{ y: 0.318, w: 0.198, f: 0.182 }, { y: 0.420, w: 0.158, f: 0.146 }, { y: 0.520, w: 0.118, f: 0.106, k: true }, { y: 0.640, w: 0.126, f: 0.112 }, { y: 0.750, w: 0.126, f: 0.102 }, { y: 0.815, w: 0.088, f: 0.078 }, { y: 0.840, w: 0.056, f: 0.056 }], { seg: 20, sub: 1, wall: 0.010, warp: (p, a, v) => { const k = 1 + 0.075 * Math.sign(Math.sin(a * 10 + 0.01)) * Math.max(0, 1 - v * 2.6); p.x *= k; p.z *= k; } }), { bone: 'chest', abs: true, skin: (_u, _v, p) => leg(p), mat: M.paper, color: PAPER, ao: 'body', pat: 'script', pal: 'navy', uv: (p, u) => [u * 1.0 + 0.5, (0.85 - p.y) * 2.6] });
  b.add(loft([{ y: 0.492, w: 0.128, f: 0.116 }, { y: 0.498, w: 0.136, f: 0.124 }, { y: 0.532, w: 0.134, f: 0.122 }, { y: 0.538, w: 0.122, f: 0.110 }], { seg: 14, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.6], mat: M.leather, color: BROWN, ao: 'body', aoMul: 0.5 }); b.add(plate([[-0.026, -0.022], [0.026, -0.022], [0.026, 0.022], [-0.026, 0.022]], 0.014, 0.005), { bone: 'chest', abs: true, at: [0, 0.515, 0.126], mat: M.brass, color: BRASS, ao: '' });
  // the inkwell: it glows by itself
  { const w = 'well'; b.add(lathe([[0, -0.066], [0.052, -0.064, 0.012], [0.056, -0.022, 0.012], [0.034, 0.004, 0.006], [0.026, 0.016]], 10), { bone: w, mat: M.glow, color: INK, ao: '' }); b.add(lathe([[0.022, 0.006], [0.036, 0.008, 0], [0.036, 0.022, 0], [0.024, 0.030], [0.020, 0.018]], 10), { bone: w, mat: M.brass, color: BRASS, ao: '' }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; b.add(tube([[Math.sin(a) * 0.036, 0.010, Math.cos(a) * 0.036], [Math.sin(a) * 0.061, -0.024, Math.cos(a) * 0.061], [Math.sin(a) * 0.056, -0.066, Math.cos(a) * 0.056]], 0.0062, 4, 4), { bone: w, mat: M.brass, color: BRASS, ao: '', fine: true }); } b.add(rod(0.055, 0.058, -0.078, -0.064, 10, 0.003), { bone: w, mat: M.brass, color: BRASS, ao: '' }); }
  // two rolled pages at the back of the belt
  for (const [x, r, l] of [[-0.095, 0.55, 0.115], [-0.135, 0.38, 0.095]] as const) { b.add(rod(0.021, 0.021, -l, l, 8, 0.003), { bone: 'hips', abs: true, at: [x, 0.500, -0.110], rot: [0.3, 0, r], mat: M.paper, color: PAPER, ao: '', fine: true }); }
  // ---- cloak: midnight outside, violet inside, his colour along the hem and round the neck
  const cs = (u: number, v: number): Skin => { const q = clamp01((u - COL[0]) / (COL[3] - COL[0])) * 3, i = Math.min(2, Math.floor(q)), a = link('cape' + 'ABCD'[i], 3, v), c = link('cape' + 'ABCD'[i + 1], 3, v); return [a[0], a[1], a[2], c[0], c[1], c[2], smooth(0, 1, q - i)]; };
  b.add(sheet((u, v, o) => CAPE(u, v * 0.88, o), 16, 6, { thick: 0.012, flip: true, single: true }), { bone: 'chest', abs: true, mat: M.felt, color: NIGHT, ao: 'body', aoMul: 0.35, pat: 'script', pal: 'gold', uv: (_p, u, v) => [u * 0.98, (v - 0.50) * 1.65], skin: (u, v) => cs(u, v * 0.88) });
  b.add(sheet((u, v, o) => CAPE(u, 0.87 + v * 0.13, o), 16, 1, { thick: 0.014, flip: true }), { bone: 'chest', abs: true, mat: M.felt, tint: true, ao: '', skin: (u, v) => cs(u, 0.87 + v * 0.13) });
  b.add(sheet((u, v, o) => CAPE(u, v * 0.90, o), 12, 5, { thick: 0.012, single: true }), { bone: 'chest', abs: true, mat: M.felt, color: LINING, ao: '', skin: (u, v) => cs(u, v * 0.90) });
  b.add(loft([{ y: 0.786, w: 0.128, f: 0.122 }, { y: 0.806, w: 0.156, f: 0.148 }, { y: 0.846, w: 0.150, f: 0.142 }, { y: 0.866, w: 0.112, f: 0.110 }, { y: 0.872, w: 0.080, f: 0.080 }], { seg: 14, sub: 1, warp: (p, a) => { p.y += 0.010 * Math.sin(a * 3 + 0.6); } }), { bone: 'chest', abs: true, mat: M.wool, tint: true, ao: '' });
  ribbon(b, 'scarf', 3, CHAINS.find((c) => c.name === 'scarf')!.pts, (t) => 0.040 + 0.016 * t, { mat: M.wool, tint: true, color: '#ece3ec', ao: '', side: [1, 0.15, -0.4], cut: 0.16, nv: 7 });
  // ---- arms: wide sleeves with turned-up paper cuffs; short trousers, boots of brown paper
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.05, 0.034], [0.05, 0.050], [0.40, 0.046], [0.62, 0.046]], { mat: M.felt, color: DEEP, ao: '', seg: 8 });
    b.add(loft([{ y: 0.010, w: 0.046 }, { y: -0.070, w: 0.058, f: 0.062, z: -0.004 }, { y: -0.142, w: 0.074, f: 0.084, z: -0.014 }], { seg: 10, sub: 1, wall: 0.008 }), { bone: 'armL' + t, mat: M.felt, color: DEEP, ao: '' }); b.add(fold(loft([{ y: -0.098, w: 0.070, f: 0.078, z: -0.009 }, { y: -0.150, w: 0.082, f: 0.092, z: -0.015 }], { seg: 8, sub: 1, wall: 0.008 })), { bone: 'armL' + t, mat: M.paper, color: PAPER, ao: '' }); hand(b, s, 1, SKIN);
    limb(b, d, 'leg', s, [[-0.04, 0.056], [0.12, 0.062], [0.40, 0.054], [0.62, 0.044], [0.90, 0.040]], { mat: M.cloth, color: DEEP, ao: '', seg: 8 });
    b.add(fold(loft([{ y: -0.050, w: 0.074 }, { y: -0.092, w: 0.066 }, { y: -0.110, w: 0.052 }], { seg: 8, sub: 1, wall: 0.008 })), { bone: 'legL' + t, mat: M.paper, color: '#d9a566', ao: '' }); b.add(loft([{ y: -0.090, w: 0.052 }, { y: -0.150, w: 0.047 }, { y: -0.205, w: 0.047 }], { seg: 8, sub: 1 }), { bone: 'legL' + t, mat: M.leather, color: BROWN, ao: '' });
    shoe(b, s, { w: 0.050, len: 0.158, h: 0.075, sole: 0.016, color: BROWN, soleColor: '#4f3222', toe: 0.030, point: 0.45 });
  });
  // ---- the quill
  b.add(tube([[0, 0, 0.500], [0, 0.004, 0.200], [0, 0.002, -0.150], [0, -0.020, -0.520], [0, -0.075, -0.870]], (t) => lerp(0.0185, 0.0060, Math.pow(t, 0.8)), 6, 10), { bone: 'bow', mat: M.horn, color: '#fff4dc', ao: '' });
  b.add(lathe([[0.014, 0.40], [0.026, 0.41, 0], [0.027, 0.49, 0], [0.018, 0.505]], 8).rotateX(Math.PI / 2), { bone: 'bow', mat: M.brass, color: BRASS, ao: '' });
  for (const s of [1, -1]) b.add(plate(s > 0 ? [[0.0015, 0], [0.030, 0.012], [0.032, 0.060], [0.0015, 0.150]] : [[-0.0015, 0], [-0.0015, 0.150], [-0.032, 0.060], [-0.030, 0.012]], 0.012, 0.003).rotateX(Math.PI / 2), { bone: 'bow', at: [0, 0, 0.490], mat: M.enamel, color: s > 0 ? '#ffd873' : '#e9ae3e', ao: '' });
  b.add(ball(0.024, 7, 1, 1.5), { bone: 'drop', mat: M.glow, color: INK, ao: '' });
  for (const s of [1, -1]) b.add(sheet((u, v, o) => { // two vanes, notched where the barbs have parted
    const w = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.94))), 0.62) * (1 - v * 0.22) * (s > 0 ? 0.135 : 0.096), n = 1 - 0.34 * Math.max(0, Math.sin(v * 27 + (s > 0 ? 0 : 2))) ** 6 * u, z = lerp(-0.110, -0.900, v), y = -0.075 * Math.pow(clamp01((-z - 0.10) / 0.77), 2.1); o.set(s * u * w * n, y + 0.030 * u * u, z - u * w * 0.55); }, 3, 12, { thick: 0.010, flip: s < 0 }), { bone: 'bow', mat: M.flat, tint: true, color: (_p, _u, v) => (v > 0.86 ? '#6a62a8' : s > 0 ? '#ffffff' : '#ded6ea'), ao: '', pat: 'leaf', pal: 'white', uv: (_p, u, v) => [0.5 + 0.40 * u, v * 1.7] });
  b.add(lathe([[0.016, -0.085], [0.028, -0.078, 0], [0.028, -0.050, 0], [0.016, -0.042]], 8).rotateX(Math.PI / 2), { bone: 'bow', mat: M.thread, tint: true, along: 4, ao: '' });
  props(b, d);
}

// ---- three ways to write ------------------------------------------------------------------------------------------
/** Everything hangs on the age of the last drop: let go at 0, dip the nib, wind up, let go again. */
const DIP = track([0, 0], [0.26, 0], [0.42, 1, 'io'], [0.54, 1], [0.70, 0, 'io']);
function attack(p: Pose, i: FigInput, ar: number, f: HeroFigure): void {
  const T = Math.max(0.2, i.shotPeriod), t = i.shotAge, u = clamp(t / T, 0, 1.3), S = f.st, sd = f.steadyW, idle = t > T + 0.6 && !i.hasTarget ? 1 : 0; if (t < (S.age ?? 99) - 0.05) { S.cast = ((S.cast ?? 2) + 1) % 3; f.kick(0.9); } S.age = t;
  const now = S.cast ?? 0, k = u < 0.55 ? now : (now + 1) % 3, rec = ring(t, 2.6, 8) * smooth(0, 0.02, t), dip = DIP(u) * (1 - idle) * (T > 0.5 ? 1 : 0.5), wind = smooth(0.62, 0.93, u) * (1 - idle), go = 1 - smooth(0.12, 0.40, u), pl = 1 - f.mv; p.uy = ar; p.up = 0.03; p.ar = p.dr = 0; p.rn = 1; p.lb = 0; p.er = 0.55; p.el = 0.45;
  p.ny = ar - 0.03; p.np = 0.03 + 0.10 * dip; p.nr = 0.05; p.cy = ar - 0.42; p.cp += 0.05 - 0.08 * wind; p.lx = 0.52; p.ly = -0.10 - 0.10 * dip; p.lz = 0.62 + 0.16 * go; p.hy -= 0.020 * wind + 0.040 * sd;
  // ready: the nib in front of him, the plume over his shoulder
  let bx = -0.42, by = -0.16, bz = 0.74, az = 0.08, el = 0.22, roll = 0.5;
  if (k === 0) { /* a stroke down: from high above the hat to the ground in front of him */
    bx = lerp(bx, -0.72, wind); by = lerp(by, 0.62, wind); bz = lerp(bz, 0.20, wind); el = lerp(el, 1.75, wind); p.cp -= 0.16 * wind; p.np += 0.10 * wind; p.lift += 0.03 * wind * pl;
    if (now === 0 && u < 0.55) { el = lerp(el, -0.42 + rec * 0.45, go); by = lerp(by, -0.12, go); bz = lerp(bz, 1.02, go); bx = lerp(bx, -0.20, go); p.cp += 0.34 * go; p.hy -= 0.050 * go; p.flz += 0.10 * go * pl; p.frz -= 0.08 * go * pl; p.lx = lerp(p.lx, 0.86, go); p.ly = lerp(p.ly, 0.10, go); p.lz = lerp(p.lz, -0.40, go); }
  } else if (k === 1) { /* a line across, from his left to the right, and the whole of him with it */
    bx = lerp(bx, 0.40, wind); by = lerp(by, 0.06, wind); bz = lerp(bz, 0.70, wind); az = lerp(az, 1.95, wind); el = lerp(el, 0.34, wind); p.cy += 0.85 * wind; p.cr += 0.10 * wind;
    if (now === 1 && u < 0.55) { az = lerp(az, -1.15 + rec * 0.5, go); bx = lerp(bx, -0.98, go); bz = lerp(bz, 0.42, go); by = lerp(by, 0.10, go); el = lerp(el, 0.18, go); roll = lerp(roll, 1.4, go); p.cy -= 0.62 * go; p.cr -= 0.12 * go; p.lx = lerp(p.lx, 0.30, go); p.ly = lerp(p.ly, 0.02, go); p.lz = lerp(p.lz, 0.95, go); p.hyw -= 0.25 * go * pl; }
  } else { /* once round on his toes with the cloak flying, then both hands and a point at whoever it was */
    if (u < 0.55) S.turn = 0; else if (u > 0.60 && u < 0.66) S.turn = pl > 0.7 && T > 0.6 ? 1 : 0; const w = (S.turn ?? 0) * (1 - idle); p.spin = smooth(0.64, 0.99, u) * TAU * w; p.lift += Math.sin(smooth(0.64, 0.99, u) * Math.PI) * 0.10 * w; p.flp += 0.5 * Math.sin(smooth(0.64, 0.99, u) * Math.PI) * w; p.lb = smooth(0.90, 0.98, u);
    bx = lerp(bx, -0.70, wind); by = lerp(by, 0.16, wind); bz = lerp(bz, 0.56, wind); az = lerp(az, -0.70, wind); el = lerp(el, 0.55, wind); p.lx = lerp(p.lx, 0.95, wind); p.ly = lerp(p.ly, 0.14, wind); p.lz = lerp(p.lz, 0.10, wind);
    if (now === 2 && u < 0.55) { p.lb = go; bx = lerp(bx, -0.12, go); by = lerp(by, 0.18 - rec * 0.10, go); bz = lerp(bz, 1.0 - rec * 0.18, go); az = lerp(az, 0, go); el = lerp(el, 0.38 + rec * 0.35, go); p.cp += 0.16 * go; p.frz -= 0.11 * go * pl; p.flz += 0.06 * go * pl; }
  }
  // the nib goes down into the inkwell at his left hip
  bx = lerp(bx, -0.12, dip); by = lerp(by, 0.22, dip); bz = lerp(bz, 0.84, dip); az = lerp(az, 0.95, dip); el = lerp(el, -1.18, dip);
  p.bx = bx; p.by = by; p.bz = bz; p.bw = az; p.bp = -el; p.br = roll; if (t < 0.14) f.long = 1 + 0.10 * (1 - t / 0.14); p.flz += 0.07 * pl; p.frz -= 0.07 * pl; if (sd > 0.5) { p.flz += 0.05 * sd * pl; p.frz -= 0.06 * sd * pl; }
  S.wet = Math.max(S.wet ?? 0, wind + go * 0.5); if (t < 0.12 || wind > 0.8) f.want = 'determined'; else if (dip > 0.6) f.want = 'cool';
}

const dq = new THREE.Quaternion(), dv = new V3(), ds = new V3();
export const rune: HeroSpec = {
  id: 'rune', name: 'Rune', dims: D, weapon: W, face: FACE, side: 0.42,
  style: { cycle: 1.85, stride: 0.42, lift: 0.16, bounce: 0.032, lean: 0.22, width: 0.9, sway: 0.9, stance: 0.084 },
  bones: [{ name: 'well', parent: 'hips', at: [0.128, 0.470, 0.072] }, { name: 'drop', parent: 'bow', at: [0, 1, 0.640] }],
  chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.18, 0], r: 0.150 }, { bone: 'chest', at: [0, 0.05, 0], r: 0.145 }, { bone: 'hips', at: [0, -0.04, 0], r: 0.180 }, { bone: 'hips', at: [0, -0.14, 0.01], r: 0.205 }],
  build, attack,
  idle(p, t, f) {
    // the quill stands beside him, nib to the ground; now and then he writes a word in the air and reads it, or sets the hat straight
    p.lb = 0; p.rn = 1; p.er = 0.35; p.el = 0.15; p.bx = -0.98; p.by = -0.42 + Math.sin(f.t * 1.9) * 0.010; p.bz = 0.48; p.bp = 1.500; p.bw = 0; p.br = 0.10 + Math.sin(f.t * 0.62) * 0.05; p.lx = 0.46; p.ly = -0.80; p.lz = 0.26; p.nr += 0.03;
    const c = t % 11, wr = smooth(2.6, 3.2, c) * (1 - smooth(5.9, 6.5, c)); if (wr > 0) { const a = (c - 3.1) * 5.2, s = 0.30; p.bx = lerp(p.bx, -0.30 + 0.10 * Math.sin(a * 0.5), wr); p.by = lerp(p.by, 0.02 + 0.07 * Math.sin(a), wr); p.bz = lerp(p.bz, 0.72, wr); p.bp = lerp(p.bp, -0.42 + s * 0.5 * Math.cos(a), wr); p.bw = lerp(p.bw, s * Math.sin(a * 0.5) + 0.1, wr); p.br = lerp(p.br, 0.6, wr); p.ny = lerp(p.ny, 0.05 + 0.12 * Math.sin(a * 0.5), wr); p.np -= 0.05 * wr; f.st.wet = Math.max(f.st.wet ?? 0, wr); if (wr > 0.5) { f.want = 'focused'; f.gaze = [Math.sin(a * 0.5) * 0.7, 0.4]; } }
    const hat = smooth(7.6, 8.1, c) * (1 - smooth(9.4, 9.9, c)); if (hat > 0) { p.lx = lerp(p.lx, 0.62, hat); p.ly = lerp(p.ly, 0.86, hat); p.lz = lerp(p.lz, 0.42, hat); p.el = lerp(p.el, 0.8, hat); p.nr += (0.13 + Math.sin(c * 9) * 0.03) * hat; p.np += 0.10 * hat; if (hat > 0.6) f.want = 'cool'; }
  },
  /** one hand on the hat; the quill flies along like a lance, plume behind */
  carry(p) { const w = Math.cos(p.g0 * TAU); p.lb = 0; p.rn = 1; p.bx = -0.74; p.by = -0.50 + Math.abs(w) * 0.05; p.bz = 0.10 + w * 0.14; p.bw = -0.20; p.bp = 0.24 + w * 0.06; p.br = 0.9; p.er = 0.35; p.lx = 0.64; p.ly = 0.84; p.lz = 0.36; p.el = 0.85; },
  dash(p) { p.lb = 0; p.rn = 1; p.bx = -0.40; p.by = -0.20; p.bz = 0.90; p.bw = 0; p.bp = 0.02; p.br = 0.9; p.lx = 0.60; p.ly = 0.70; p.lz = 0.10; p.el = 0.9; p.cp = 0.86; p.np = -0.46; },
  offhand(p) { p.lb = 1; p.bx = 1.02; p.by = -0.62; p.bz = 0.02; p.bw = 0; p.bp = 1.45; p.br = -0.2; },
  perf: {
    /** Full Stop: up on his toes with the quill over his head in both hands, and down, one dot, nib to the ground */
    q: { dur: 0.95, in: 0.05, out: 0.24, run(p, t, f) {
      const up = smooth(0, 0.17, t), d = smooth(0.18, 0.27, t), e = smooth(0.60, 0.85, t), ar = f.arNow; p.uy = p.cy = ar; p.ny = ar; p.lb = 1; p.rn = 1; p.bx = -0.06; p.by = lerp(lerp(-0.2, 0.62, up), -0.30, d) + 0.10 * e; p.bz = lerp(0.72, 0.96, d); p.bw = 0; p.bp = lerp(lerp(0.2, -0.55, up), 1.30, d) - 0.3 * e; p.br = 0.4; p.el = p.er = 0.7; p.cp = -0.20 * up + 0.62 * d - 0.22 * e; p.np = -0.18 * up + 0.16 * d; p.lift = Math.max(0, Math.sin(clamp01((t - 0.04) / 0.22) * Math.PI)) * 0.16; p.hy = -0.11 * d * (1 - 0.6 * e); p.flz += 0.13 * d; p.frz -= 0.14 * d; p.frp += 0.5 * d * (1 - e); p.flp += p.lift * 3; f.st.wet = Math.max(f.st.wet ?? 0, 1.4 * up); f.want = d > 0.5 ? (t < 0.5 ? 'shout' : 'cool') : 'determined'; if (f.cue(0.05)) f.kick(1.6); if (f.cue(0.26)) f.kick(-2.8); } },
    /** The Last Chapter: he writes it into the sky in three great strokes, looks at it, and draws the line underneath */
    r: { dur: 1.75, in: 0.10, out: 0.30, run(p, t, f) {
      const o = smooth(0.06, 0.28, t), a = clamp01((t - 0.22) / 0.80) * TAU * 1.5, w = o * (1 - smooth(1.00, 1.12, t)), d = smooth(1.12, 1.26, t), sx = Math.sin(a), ar = f.arNow; p.uy = p.cy = ar + sx * 0.32 * w; p.ny = ar + sx * 0.22 * w; p.np = -0.34 * w - 0.06 * o + 0.10 * d; p.cp = -0.22 * w + 0.26 * d; p.cr = sx * -0.10 * w; p.rn = 1; p.lb = 0; p.bx = lerp(-0.50, -0.66 + sx * 0.24, w); p.by = lerp(0.10, 0.58 + Math.cos(a * 2) * 0.10, w) - 0.36 * d; p.bz = lerp(0.70, 0.52, w) + 0.22 * d; p.bw = sx * 0.55 * w; p.bp = lerp(-0.3, -1.02 - Math.cos(a * 2) * 0.24, w) * (1 - d) + 0.42 * d; p.br = 0.5 + sx * 0.5 * w; p.er = 0.7; p.lx = lerp(0.6, 0.86, w); p.ly = lerp(-0.4, 0.22, w) - 0.2 * d; p.lz = lerp(0.3, 0.46, w); p.el = 0.6;
      p.lift = 0.13 * w * (1 + 0.15 * Math.sin(t * 9)); p.hy = 0.02 * w - 0.06 * d; p.flp += 0.7 * w; p.frp += 0.9 * w; p.fly += 0.02 * w; p.flz += 0.11 * d; p.frz -= 0.10 * d; f.st.wet = Math.max(f.st.wet ?? 0, 1.8 * w + 0.8 * d); f.want = d > 0.5 ? 'cool' : 'determined'; f.gaze = w > 0.5 ? [sx * 0.6, 0.8] : null; if (f.cue(0.10)) f.kick(1.4); if (f.cue(1.24)) f.kick(-1.9); } },
    /** the quill goes up and so does he */
    cheer: { dur: 1.5, in: 0.10, out: 0.24, run(p, t, f) { const k = smooth(0.08, 0.30, t) * (1 - smooth(1.12, 1.36, t)), j = Math.max(0, Math.sin(clamp01((t - 0.12) / 0.32) * Math.PI)); p.lift += j * 0.20; p.rn = 1; p.lb = 0; p.uy = p.cy = Math.sin(t * 7) * 0.14 * k; p.bx = lerp(-0.9, -0.82, k); p.by = lerp(-0.4, 0.70, k); p.bz = lerp(0.4, 0.22, k); p.bp = lerp(1.5, 1.35, k); p.bw = 0.1; p.br = Math.sin(t * 10) * 0.5 * k; p.lx = 0.80; p.ly = lerp(-0.3, 0.66, k); p.lz = 0.24; p.el = p.er = 0.7; p.np = -0.20 * k; p.cp = -0.10 * k; p.flp = 0.7 * j; p.frp = 0.9 * j; f.want = 'joy'; if (f.cue(0.10)) f.kick(2.0); if (f.cue(0.46)) f.kick(-1.7); } },
    victory: { dur: 9, hold: true, in: 0.22, run(p, t, f) { const k = smooth(0.05, 0.40, t), s = Math.sin(f.t * 1.9) * 0.012, wr = smooth(0.8, 1.2, t) * (1 - smooth(3.0, 3.4, t)), a = t * 6; p.rn = 1; p.lb = 0; p.uy = p.cy = 0; p.bx = lerp(-0.98, -0.42, wr); p.by = lerp(-0.42, 0.06 + 0.10 * Math.sin(a), wr) + s; p.bz = lerp(0.48, 0.76, wr); p.bp = lerp(1.50, -0.45 + 0.2 * Math.cos(a), wr); p.bw = 0.35 * Math.sin(a * 0.5) * wr; p.br = lerp(0.1, 0.6, wr); p.lx = lerp(0.46, 0.62, k); p.ly = lerp(-0.8, 0.86, k * (1 - wr)) - 0.2 * wr; p.lz = lerp(0.26, 0.42, k); p.el = lerp(0.2, 0.8, k); p.nr = 0.12 * k * (1 - wr); p.np = 0.04; f.st.wet = Math.max(f.st.wet ?? 0, wr); f.want = wr > 0.5 ? 'focused' : 'happy'; if (f.cue(0.2)) f.kick(1.2); } },
  },
  early(f, dt) { // the inkwell swings a little; the drop at the nib swells while he winds up and is gone when it flies
    const S = f.st, r = f.rig; S.wet = damp(S.wet ?? 0, 0, 3.2, dt); r.fk(r.index('well'), Math.sin(f.phase * TAU * 2) * 0.16 * f.mv, 0.5, 0.12 + Math.sin(f.t * 1.3) * 0.03); const k = clamp(0.35 + S.wet, 0, 1.7); r.set(r.index('drop'), dv.copy(f.tipB), dq.copy(r.quat[f.bi.bow]), ds.setScalar(k)); f.glow = 1.0 + 0.55 * clamp01(S.wet) + 0.10 * Math.sin(f.t * 2.7);
  },
};
