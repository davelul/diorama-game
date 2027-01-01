/** Linnea — archer from the forest that is older than the islands. Long ears, a copper plait to the hips with silver rings in it, a cape cut like a leaf, and a pale bow taller than herself whose string is light. */
import { clamp, clamp01, lerp, smooth, TAU } from '@/core/math';
import * as THREE from 'three';
import { FigureBuilder, LOD, M, ball, lathe, link, loft, plate, sheet, tube, type P3, type PartOpts, type Skin } from './builder';
import type { ChainDef } from './chain';
import { EYE, brush, type FaceStyle } from './face';
import { arrow, bowKnot, bowLimbs, hair, hand, head, limb, props, ribbon, shoe, type LockDef } from './parts';
import type { Dims, HeroFigure, HeroSpec, Perf, WeaponDef } from './figure';
import { ease, ring, track } from './pose';

const D: Dims = { hipY: 0.50, hipW: 0.070, legU: 0.205, legL: 0.205, ankleY: 0.075, waistY: 0.555, neckY: 0.880, shoulderY: 0.815, shoulderW: 0.124, armU: 0.175, armL: 0.185, eyeY: 0.232, topY: 0.555 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.70, -0.168], tipL: [0, -0.70, -0.168], limbAt: 0.06, brace: 0.150, draw: 0.30, bend: 0.28, reach: [-0.72, -0.86, -0.50] };
/** what an outfit may change */
const C = { main: '#458a48', second: '#29553a', lining: '#cfe98e', metal: '#e6eef4', hair: '#cf5a2a' };
const CREAM = '#f9edd2', LEATHER = '#8f5c38', DARK = '#54382b', HOSE = '#5d4a3c', GLOW = '#8dffc0';
const FACE: FaceStyle = {
  eye: { x: 0.096, w: 0.057, h: 0.053, inner: -0.006, outer: 0.008, peak: 0.20, square: 2.4, lash: 0.0135, wing: [0.018, 0.013], spikes: 1, crease: 0.011, colour: '#4a2418' },
  iris: { w: 0.040, h: 0.053, top: '#2f6b2a', mid: '#6fb23c', low: '#e6f07a', ring: '#1f401f', pupil: '#16301a' },
  brow: { y: 0.100, w: 0.044, t: 0.0120, arch: 0.011, colour: '#b04c1c' }, mouth: { y: -0.107, w: 0.029, line: '#9c4433' },
  skin: { base: '#ffdfc4', shade: '#f0a98a', line: '#d08a6c', blush: '#f4785e' },
  marks(g, s) { // freckles over the nose and the cheeks
    for (const k of [1, -1]) for (const [x, y, l] of [[0.078, -0.064, 0.008], [0.100, -0.072, 0.010], [0.122, -0.060, 0.008], [0.108, -0.086, 0.007], [0.030, -0.046, 0.006]] as const) { g.globalAlpha = 0.75; brush(g, (t) => [k * (x + (t - 0.5) * l), y + k * 0.003], (t) => 0.0052 * Math.sin(Math.PI * (0.15 + 0.7 * t)), s.line, 8); } g.globalAlpha = 1;
    brush(g, (t) => [0.004 + 0.004 * t, -0.050 - 0.014 * t], (t) => 0.0052 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
const V3 = THREE.Vector3, L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
/** half width and depth of her body by height */
const BODY: [number, number, number][] = [[0.480, 0.128, 0.114], [0.545, 0.106, 0.094], [0.600, 0.104, 0.095], [0.680, 0.120, 0.112], [0.750, 0.130, 0.112], [0.815, 0.112, 0.092], [0.850, 0.074, 0.070]];
const body = (y: number): [number, number] => { const n = BODY.length - 1; let i = 0; while (i < n - 1 && y > BODY[i + 1][0]) i++; const t = smooth(0, 1, clamp01((y - BODY[i][0]) / (BODY[i + 1][0] - BODY[i][0]))); return [lerp(BODY[i][1], BODY[i + 1][1], t), lerp(BODY[i][2], BODY[i + 1][2], t)]; };
// the cape is one leaf: lobed along its edges, drawn out to a point behind her knees
const CAPE = (u: number, v: number, o: THREE.Vector3): void => { const a = (u - 0.5) * 2, w = Math.abs(a), ang = a * lerp(1.50, 1.16, v), tip = 1 - 0.46 * Math.pow(w, 1.25) + 0.045 * Math.sin(w * 15.7) * smooth(0.1, 0.4, w), r = lerp(0.118, 0.262, Math.pow(v, 0.8)); o.set(Math.sin(ang) * r * 1.14, D.neckY - 0.030 - v * 0.600 * tip - 0.016 * w, -Math.cos(ang) * r - 0.010 - 0.013 * Math.cos(a * 9.4) * v); };
const cp = (u: number, v: number): P3 => { const o = new V3(); CAPE(u, v, o); return [o.x, o.y, o.z]; }, COL = [0.10, 0.5, 0.90];
const PLAIT: P3[] = [[0, 0.100, -0.212], [0, -0.010, -0.274], [0, -0.130, -0.314], [0, -0.258, -0.336], [0, -0.384, -0.348], [0, -0.506, -0.352]];
const CHAINS: ChainDef[] = [
  { name: 'plait', parent: 'head', pts: PLAIT.map(L), hz: 1.5, damp: 0.24, lag: 0.046, max: 0.95, hang: 0.38, wave: 0.014, soft: 0.90 },
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'sideL' : 'sideR', parent: 'head', pts: [L([s * 0.238, 0.240, 0.118]), L([s * 0.232, 0.090, 0.132]), L([s * 0.196, -0.060, 0.150])], hz: 2.0, damp: 0.24, lag: 0.026, max: 0.60, hang: 0.30 })),
  ...COL.map((u, i): ChainDef => ({ name: 'cape' + 'ABC'[i], parent: 'chest', pts: [cp(u, 0), cp(u, 0.34), cp(u, 0.67), cp(u, 1)], hz: 1.45, damp: 0.40, lag: 0.066, max: 1.05, hang: 0.25, wave: 0.034, soft: 0.85 })),
  { name: 'sash', parent: 'hips', pts: [[0.112, 0.545, 0.070], [0.146, 0.440, 0.100], [0.162, 0.320, 0.108]], hz: 1.6, damp: 0.25, lag: 0.05, max: 1.0, hang: 0.4, wave: 0.03 },
];
const EAR: P3 = [0.212, 0.190, -0.006];

/** the same builder, leaving out what nobody can see */
const only = (b: FigureBuilder, keep: NonNullable<PartOpts['keep']>): FigureBuilder => { const c = Object.create(b) as FigureBuilder; c.add = (g, o) => { b.add(g, { ...o, keep }); return c; }; return c; };
/** a soft boot: foot with heel and sole, a leg that creases over the ankle, a broad cuff turned down under the knee */
function softBoot(b: FigureBuilder, d: Dims, s: 1 | -1): void {
  const t = s > 0 ? 'L' : 'R', H = d.ankleY, x = s * d.hipW, top = H + 0.168, K = H + d.legL, S = '#3f2a22';
  shoe(b, s, { w: 0.044, len: 0.150, h: H - 0.008, sole: 0, color: LEATHER, toe: 0.016, mat: M.leather, point: 0.5 });
  b.add(plate([[0, -0.060], [0.034, -0.048], [0.042, 0], [0.036, 0.050], [0.042, 0.096], [0.022, 0.142], [0, 0.156], [-0.022, 0.142], [-0.042, 0.096], [-0.036, 0.050], [-0.042, 0], [-0.034, -0.048]], 0.014, 0).rotateX(Math.PI / 2), { bone: 'foot' + t, at: [0, -H + 0.009, 0], mat: M.flat, color: S, ao: '' });
  b.add(loft([{ y: -H + 0.001, w: 0.034, f: 0.028, b: 0.034, e: 3, z: -0.024 }, { y: -H + 0.030, w: 0.039, f: 0.034, b: 0.040, e: 3, z: -0.020 }], { seg: 7, sub: 1 }), { bone: 'foot' + t, mat: M.flat, color: S, ao: '', fine: true });
  b.add(loft([{ y: H - 0.022, w: 0.043, f: 0.050, b: 0.043, z: 0.006 }, { y: H + 0.016, w: 0.039, f: 0.041 }, { y: H + 0.036, w: 0.045, f: 0.048 }, { y: H + 0.062, w: 0.041, f: 0.042 }, { y: H + 0.110, w: 0.050, f: 0.049, b: 0.055 }, { y: top, w: 0.054 }].map((q) => ({ ...q, x })), { seg: 9, sub: 1 }), { bone: 'legL' + t, abs: true, skin: (_u, _v, p): Skin => ['foot' + t, 'legL' + t, smooth(H - 0.012, H + 0.050, p.y)], mat: M.leather, color: LEATHER, ao: '' });
  b.add(loft([{ y: top - K - 0.052, w: 0.069 }, { y: top - K - 0.046, w: 0.072 }, { y: top - K + 0.004, w: 0.064 }, { y: top - K + 0.012, w: 0.050 }], { seg: 10, sub: 1, warp: (p, a, v) => { p.y -= (1 - v) * 0.016 * Math.cos(a); } }), { bone: 'legL' + t, mat: M.leather, color: '#c58d5c', ao: '' });
}

function build(b: FigureBuilder, d: Dims): void {
  head(only(b, (p) => p.z > 0.05 || (p.y < 0.24 && p.z > -0.11) || p.y < 0.12), d, { skin: FACE.skin.base, ears: false, cheek: 0.220, jaw: 0.048, chin: 0.018, neck: 0.044 });
  // ---- ears: long leaves that say how she feels (early() moves them)
  b.both((s, t) => {
    const ear = (k: number, off: number) => (u: number, v: number, o: THREE.Vector3): void => { const q = (u - 0.5) * 2, w = 0.042 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.24 + v * 0.76)), 0.85) * k; o.set(s * (v * 0.215 * lerp(1, k, 0.5) + 0.012 * off), q * w + 0.018 * Math.sin(v * 2.6), off * 0.007 - 0.016 * (1 - q * q) * (1 - v * 0.7)); };
    b.add(sheet(ear(1, 0), 3, 4, { thick: 0.014, flip: s > 0 }), { bone: 'ear' + t, mat: M.skin, color: FACE.skin.base, ao: '' });
    b.add(sheet(ear(0.56, 1), 2, 4, { single: true, thick: 0, flip: s > 0 }), { bone: 'ear' + t, mat: M.skin, color: '#f2a083', ao: '', ink: 0.3, fine: true });
    b.add(lathe([[0.010, -0.008], [0.017, 0, 0], [0.010, 0.008]], 7), { bone: 'ear' + t, at: [s * 0.118, 0.010, 0], rot: [0.2, 0, s * 1.571], scale: [1.9, 1, 1.1], mat: M.steel, color: C.metal, ao: '', fine: true });
  });
  // ---- hair: a parting over her left eye, one long sweep to the right, strands in front of the ears, everything else combed back into the plait
  const F: LockDef[] = [
    { pts: [[0.050, 0.572, -0.030], [-0.080, 0.556, 0.110], [-0.196, 0.440, 0.172], [-0.246, 0.310, 0.150], [-0.238, 0.200, 0.158]], w: 0.072, belly: 0.5, steps: 8 }, { pts: [[0.054, 0.574, -0.020], [-0.014, 0.562, 0.140], [-0.116, 0.450, 0.244], [-0.182, 0.340, 0.226], [-0.190, 0.250, 0.212]], w: 0.066, belly: 0.5, steps: 8 },
    { pts: [[0.056, 0.574, -0.020], [0.042, 0.560, 0.140], [-0.022, 0.452, 0.262], [-0.082, 0.350, 0.266], [-0.096, 0.276, 0.254]], w: 0.054, belly: 0.5, steps: 8 }, { pts: [[0.058, 0.574, -0.020], [0.116, 0.556, 0.136], [0.110, 0.450, 0.244], [0.046, 0.346, 0.270]], w: 0.058, steps: 7 }, { pts: [[0.060, 0.572, -0.030], [0.156, 0.540, 0.100], [0.218, 0.430, 0.170], [0.220, 0.320, 0.184], [0.240, 0.216, 0.170]], w: 0.068, belly: 0.5, steps: 8 },
    ...[1, -1].map((s): LockDef => ({ pts: [[s * 0.160, 0.500, 0.050], [s * 0.240, 0.370, 0.106], [s * 0.250, 0.210, 0.126], [s * 0.212, 0.060, 0.148], [s * 0.206, -0.080, 0.160]], w: 0.046, root: 0.9, belly: 0.36, steps: 9, chain: [s > 0 ? 'sideL' : 'sideR', 2] })),
    { pts: [[0.040, 0.560, -0.030], [0.064, 0.630, 0.000], [0.022, 0.676, 0.066]], w: 0.020, steps: 4, seg: 5 }, { pts: [[0.030, 0.560, -0.040], [0.000, 0.618, -0.050], [-0.046, 0.636, -0.010]], w: 0.016, steps: 4, seg: 5 },
  ], tight = only(b, (p, n) => n.x * p.x + n.y * (p.y - D.neckY - 0.26) + n.z * p.z > 0.02); hair(tight, F.slice(0, 5), C.hair, d, { band: 0.42 }); hair(b, F.slice(5), C.hair, d, { band: 0.42 });
  const back = (a: number, w: number, y = 0.110): LockDef => ({ pts: [[Math.sin(a) * 0.050, 0.574, -Math.cos(a) * 0.040 - 0.030], [Math.sin(a) * 0.222, 0.490, -Math.cos(a) * 0.200 - 0.020], [Math.sin(a) * 0.258, 0.310, -Math.cos(a) * 0.240 - 0.022], [Math.sin(a) * 0.060, y, -0.212]], w, th: 0.36, root: 0.5, belly: 0.42, blunt: 0.25, seg: 6, steps: Math.abs(a) > 1 ? 8 : 6 });
  hair(tight, [back(-1.34, 0.088), back(1.34, 0.088), back(-0.84, 0.090), back(0.84, 0.090), back(-0.30, 0.084), back(0.30, 0.084), ...[1, -1].map((s): LockDef => ({ pts: [[s * 0.060, 0.570, -0.020], [s * 0.206, 0.500, 0.050], [s * 0.260, 0.340, 0.056], [s * 0.246, 0.190, 0.020]], w: 0.080, th: 0.34, root: 0.55, belly: 0.5, steps: 8 }))], C.hair, d, { band: 0.42 }); hair(b, [...[1, -1].map((s): LockDef => ({ pts: [[s * 0.196, 0.250, -0.120], [s * 0.226, 0.130, -0.130], [s * 0.236, 0.020, -0.110]], w: 0.036, steps: 5 }))], C.hair, d, { band: 0.42 });
  b.add(loft([{ y: 0.110, w: 0.120, f: 0.02, b: 0.120, z: -0.085 }, { y: 0.170, w: 0.214, f: 0.05, b: 0.178, z: -0.050 }, { y: 0.300, w: 0.248, f: 0.130, b: 0.222, z: -0.020 }, { y: 0.440, w: 0.236, f: 0.206, b: 0.210, z: -0.006 }, { y: 0.530, w: 0.158, f: 0.146, b: 0.144, z: -0.004 }, { y: 0.568, w: 0, f: 0, b: 0, z: 0 }], { seg: 14, sub: 1, bot: true, warp: (p) => { if (p.z > 0.06 && p.y < 0.45 && p.y > 0.43) { const k = smooth(0.02, 0.10, p.x); p.y -= 0.030 * k; p.z += 0.032 * k; } } }), { bone: 'head', mat: M.hair, color: C.hair, ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.06 || p.y > 0.46, uv: (p) => [0.9, (p.y - 0.03) / 0.62], along: 0.3 });
  // the plait: pairs of strands laid over each other
  const PC = new THREE.CatmullRomCurve3(PLAIT.map((p) => new V3(...L(p))), false, 'centripetal'), P = new V3(), Q = new V3(), R = new V3(), N = LOD.k > 2 ? 0 : 6, ps = (_u: number, _v: number, p: THREE.Vector3): Skin => { const k = link('plait', 5, clamp01((D.neckY + 0.10 - p.y) / 0.62)); return ['head', 'head', 0, k[0], k[1], k[2], smooth(0.02, 0.10, D.neckY + 0.11 - p.y)]; }; if (!N) b.add(tube(PLAIT.map(L), (q) => lerp(0.085, 0.045, q), 5, 6), { bone: 'head', abs: true, skin: ps, mat: M.hair, color: C.hair, ao: '' });
  for (let i = 0; i < N; i++) for (const s of [1, -1]) {
    const t0 = (i + (s > 0 ? 0 : 0.5)) / (N + 0.5) * 0.90, t1 = Math.min(0.97, t0 + 0.220), w = lerp(0.060, 0.036, t0); PC.getPoint(t0, P); PC.getPoint(lerp(t0, t1, 0.45), Q); PC.getPoint(t1, R);
    b.add(tube([[P.x + s * w * 0.30, P.y + 0.012, P.z + 0.004], [Q.x + s * w * 0.86, Q.y, Q.z], [R.x - s * w * 0.10, R.y - 0.006, R.z - 0.012]], (q) => w * 0.76 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + q * 0.74)), 0.6), 6, 3, 0.78, [0, 0.2, -1]), { bone: 'head', abs: true, skin: ps, keep: (p, n) => n.x * (p.x - Q.x) + n.y * 0.02 * Math.sign(p.y - Q.y) + n.z * (p.z - Q.z) > -0.008, mat: M.hair, color: (_p, _u, v) => (v < 0.3 ? '#bd4a1e' : v > 0.6 ? '#ea7c3e' : C.hair), ao: '', uv: (_p, u, v) => [Math.sin(u * TAU) * 0.8, 0.36 + v * 0.36], along: 0.35 });
  }
  b.add(loft([{ y: -0.052, w: 0 }, { y: -0.040, w: 0.012 }, { y: 0.004, w: 0.036, f: 0.030 }, { y: 0.040, w: 0.024, f: 0.020 }], { seg: 7, sub: 1, top: true }), { bone: 'plait4', at: [0, -0.088, 0], mat: M.hair, color: C.hair, ao: '', uv: (_p, u) => [Math.sin(u * TAU), 0.2] });
  for (const [i, y, r] of [[0, -0.030, 0.042], [2, -0.060, 0.041]] as const) b.add(lathe([[r - 0.008, -0.018], [r + 0.006, -0.016, 0.004], [r + 0.006, 0.016, 0.004], [r - 0.008, 0.018]], 7), { bone: 'plait' + i, at: [0, y, i ? 0 : -0.012], rot: [i ? 0 : 0.5, 0, 0], mat: M.steel, color: C.metal, ao: '' });
  bowKnot(b, 'plait4', [0, -0.046, -0.030], 0.082, { tint: true, rot: [0, Math.PI, 0] });
  // a sprig of twinflowers over the left ear
  for (const [x, y, z, r, k] of [[0.238, 0.404, 0.116, 0.7, 1], [0.252, 0.352, 0.140, 0.25, 0.86]] as const) b.add(loft([{ y: 0.010, w: 0.008 }, { y: 0, w: 0.018 }, { y: -0.028, w: 0.026 }, { y: -0.050, w: 0.044 }], { seg: 7, sub: 1, top: true }), { bone: 'head', at: [x, y, z], rot: [-0.5, 0.5, r], scale: k, mat: M.flat, color: (_p, _u, v) => (v < 0.4 ? '#ffe3ea' : '#f58bab'), ao: '', fine: true });
  for (const [r, k] of [[-0.5, 1], [-1.35, 0.8]] as const) b.add(sheet((u, v, o) => o.set((u - 0.5) * 0.050 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.9)), v * 0.090, 0.014 * Math.sin(v * 3)), 2, 3, { thick: 0.006 }), { bone: 'head', at: [0.232, 0.416, 0.106], rot: [0.1, 0.9, r], scale: k, mat: M.flat, color: C.main, ao: '', fine: true });
  // ---- shirt, a laced jerkin over it, and a skirt of leaves
  const leg = (p: THREE.Vector3): Skin => { const k = smooth(0.50, 0.36, p.y); return p.y > 0.50 ? ['chest', 'hips', 1 - smooth(0.52, 0.60, p.y)] : ['hips', p.x > 0 ? 'legUL' : 'legUR', k * 0.58 * clamp01(Math.abs(p.x) / 0.06)]; }, soft = (_u: number, _v: number, p: THREE.Vector3): Skin => leg(p);
  const torso = (f: number, a0: number, a1: number, y0: number, y1: number, o = 0.011) => (u: number, v: number, q: THREE.Vector3): void => { const a = lerp(a0, a1, u), y = lerp(y0, y1, v), [x, z] = body(y); q.set(Math.sin(a) * (x + o) * f, y, Math.cos(a) * (z + o) * f); };
  b.add(sheet(torso(1, -0.90, 0.90, 0.850, 0.530, 0.002), 5, 5, { single: true }), { bone: 'chest', abs: true, skin: soft, mat: M.cloth, color: CREAM, ao: 'body' });
  b.add(loft([{ y: 0.366, w: 0.190, f: 0.170 }, { y: 0.450, w: 0.158, f: 0.142 }, { y: 0.540, w: 0.108, f: 0.096 }], { seg: 18, sub: 1, warp: (p, a, v) => { const k = 1 + 0.060 * Math.sin(a * 9) * (1 - v); p.x *= k; p.z *= k; } }), { bone: 'chest', abs: true, skin: soft, mat: M.cloth, color: CREAM, ao: 'body', uv: (p, u) => [u, (p.y - 0.366) / 0.20], pat: 'zigzag', pal: 'moss' });
  const open = (v: number): number => lerp(0.60, 0.05, smooth(0, 0.72, v));
  b.add(sheet((u, v, o) => { const w = open(v), a = lerp(w, TAU - w, u), y = lerp(0.812, 0.530, v), [x, z] = body(y); o.set(Math.sin(a) * (x + 0.011), y, Math.cos(a) * (z + 0.011)); }, 12, 5, { thick: 0.010, single: true }), { bone: 'chest', abs: true, skin: soft, mat: M.leather, color: (_p, _u, v) => (v > 0.8 ? '#356c40' : C.second), ao: 'body', aoMul: 0.5 });
  for (const s of [1, -1]) b.add(tube([0, 0.25, 0.5, 0.75, 1].map((v): P3 => { const y = lerp(0.712, 0.536, v), [x, z] = body(y), a = s * open((0.826 - y) / 0.296); return [Math.sin(a) * (x + 0.018), y, Math.cos(a) * (z + 0.018)]; }), 0.0066, 4, 6), { bone: 'chest', abs: true, skin: soft, mat: M.steel, color: C.metal, ao: '', fine: true });
  for (const v of [0.26, 0.46]) { const y = lerp(0.826, 0.530, v), [x, z] = body(y), a = open(v) * 1.05, q = open(v + 0.19) * 1.05, y2 = y - 0.056; for (const s of [1, -1]) b.add(tube([[s * Math.sin(a) * (x + 0.020), y, Math.cos(a) * (z + 0.020)], [0, (y + y2) / 2, z + 0.026], [-s * Math.sin(q) * (x + 0.020), y2, Math.cos(q) * (z + 0.020)]], 0.0055, 4, 2), { bone: 'chest', abs: true, mat: M.flat, color: '#fff6df', ao: '', ink: 0.5, fine: true }); }
  const LEAF: [number, number, number, number][] = [[0.52, 1.00, 0.212, 0], [-0.52, 1.00, 0.212, 0], [1.52, 1.06, 0.184, 1], [-1.52, 1.06, 0.184, 1], [2.62, 1.0, 0.226, 0], [-2.62, 1.0, 0.226, 0]];
  for (const [a0, wd, len, under] of LEAF) b.add(sheet((u, v, o) => { const q = (u - 0.5) * 2, w = Math.pow(Math.sin(Math.PI * Math.min(1, 0.26 + v * 0.74)), 0.72), a = a0 + q * 0.52 * wd * w, r = lerp(0.104, 0.214, Math.pow(v, 0.86)) + 0.012 + 0.012 * (1 - q * q) - under * 0.006; o.set(Math.sin(a) * r * 1.05, 0.556 - v * len, Math.cos(a) * r * 0.96); }, 2, 5, { thick: 0.010 }), { bone: 'hips', abs: true, mat: M.felt, color: (_p, _u, v) => (v < 0.45 ? '#3f8244' : v < 0.75 ? '#529b4c' : '#86bf5c'), ao: '', pat: 'leaf', pal: 'moss', uv: (_p, u, v) => [u, v * 0.95], skin: soft });
  // a narrow sash in the player's colour, tied at her left hip; pouch and knife on the belt under it
  b.add(loft([{ y: 0.534, w: 0.120, f: 0.108 }, { y: 0.540, w: 0.128, f: 0.116 }, { y: 0.580, w: 0.124, f: 0.114 }, { y: 0.586, w: 0.112, f: 0.102 }], { seg: 14, sub: 1, warp: (p, a) => { p.y += 0.010 * Math.sin(a); } }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.5], mat: M.cloth, tint: true, ao: '' });
  ribbon(b, 'sash', 2, [[0.110, 0.562, 0.074], [0.142, 0.450, 0.108], [0.166, 0.316, 0.112]], (t) => 0.024 + 0.018 * t, { tint: true, mat: M.cloth, ao: '', side: [0.75, 0, -0.65], cut: 0.18 }); ribbon(b, 'sash', 2, [[0.112, 0.560, 0.066], [0.152, 0.470, 0.078], [0.178, 0.372, 0.066]], (t) => 0.020 + 0.016 * t, { tint: true, color: '#e9dfe4', mat: M.cloth, ao: '', side: [0.5, 0, -0.86], cut: 0.18 }); b.add(ball(0.028, 7, 1, 0.8), { bone: 'hips', abs: true, at: [0.108, 0.562, 0.078], mat: M.cloth, tint: true, ao: '' });
  b.add(loft([{ y: -0.046, w: 0.030, f: 0.016, e: 3 }, { y: -0.020, w: 0.040, f: 0.022, e: 3 }, { y: 0.018, w: 0.038, f: 0.020, e: 3 }, { y: 0.028, w: 0.026, f: 0.012, e: 3 }], { seg: 8, sub: 1, top: true, bot: true }), { bone: 'hips', at: [-0.108, 0.026, 0.098], rot: [0, -0.78, 0.05], mat: M.leather, color: '#a86a40', ao: '', fine: true }); b.add(ball(0.010, 6), { bone: 'hips', at: [-0.122, 0.018, 0.116], mat: M.steel, color: C.metal, ao: '', fine: true });
  b.add(tube([[0, 0.030, 0], [0, -0.060, 0.004], [0, -0.130, -0.006]], (t) => lerp(0.020, 0.008, t * t), 6, 3, 0.55), { bone: 'hips', at: [0.136, 0.030, -0.066], rot: [-0.55, 0.9, 0.12], mat: M.leather, color: DARK, ao: '', fine: true }); b.add(tube([[0, 0.030, 0], [0, 0.064, 0.002], [0, 0.092, 0.010]], (t) => 0.011 + 0.004 * t, 6, 2), { bone: 'hips', at: [0.136, 0.030, -0.066], rot: [-0.55, 0.9, 0.12], mat: M.bone, color: '#fbf1dc', ao: '', fine: true }); b.add(lathe([[0.010, -0.006], [0.024, 0, 0], [0.010, 0.006]], 7), { bone: 'hips', at: [0.136, 0.060, -0.084], rot: [-0.55, 0.9, 0.12], mat: M.steel, color: C.metal, ao: '', fine: true });
  // ---- arms and legs
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.03, 0.026], [0.07, 0.046], [0.26, 0.051], [0.46, 0.048], [0.62, 0.034]], { mat: M.cloth, color: CREAM, ao: '', seg: 8 });
    b.add(loft([{ y: -0.018, w: 0.036 }, { y: -0.026, w: 0.049, f: 0.051 }, { y: -0.040, w: 0.049 }, { y: -0.110, w: 0.039 }, { y: -0.150, w: 0.037 }, { y: -0.158, w: 0.028 }], { seg: 9, sub: 1, bot: true }), { bone: 'armL' + t, mat: M.leather, color: LEATHER, ao: '' });
    for (const [y, r] of [[-0.034, 0.050], [-0.142, 0.0385]] as const) b.add(lathe([[r - 0.006, y - 0.007], [r + 0.005, y - 0.005, 0], [r + 0.005, y + 0.005, 0], [r - 0.006, y + 0.007]], 7), { bone: 'armL' + t, mat: M.steel, color: C.metal, ao: '', fine: true });
    b.add(sheet((u, v, o) => o.set((u - 0.5) * 0.050 * Math.pow(Math.sin(Math.PI * (0.03 + v * 0.97)), 0.9), -v * 0.082, 0.006 * Math.sin(Math.PI * v)), 2, 3, { thick: 0.008 }), { bone: 'armL' + t, at: [s * 0.046, -0.046, 0.004], rot: [0, s * 1.5, 0], mat: M.steel, color: C.metal, ao: '', fine: true });
    hand(b, s, 1, FACE.skin.base);
    limb(b, d, 'leg', s, [[-0.04, 0.050], [0.12, 0.064], [0.38, 0.053], [0.60, 0.044]], { mat: M.cloth, color: HOSE, ao: '', seg: 8 });
    softBoot(b, d, s);
    b.add(sheet((u, v, o) => o.set((u - 0.5) * 0.056 * Math.pow(Math.sin(Math.PI * (0.03 + v * 0.97)), 0.9), -v * 0.094, 0.010 * Math.sin(Math.PI * v) - 0.010 * Math.pow(u * 2 - 1, 2)), 2, 3, { thick: 0.008 }), { bone: 'legL' + t, at: [s * 0.024, -0.016, 0.064], rot: [0.02, s * 0.36, 0], mat: M.steel, color: C.metal, ao: '', fine: true });
  });
  // ---- cape: a leaf, the sun on its underside
  const cs = (u: number, v: number): Skin => { const q = clamp01((u - 0.10) / 0.80) * 2, i = Math.min(1, Math.floor(q)), a = link('cape' + 'ABC'[i], 3, v), c = link('cape' + 'ABC'[i + 1], 3, v); return [a[0], a[1], a[2], c[0], c[1], c[2], smooth(0, 1, q - i)]; };
  b.add(sheet(CAPE, 12, 6, { thick: 0.014, flip: true, single: true }), { bone: 'chest', abs: true, mat: M.felt, color: (_p, _u, v) => (v > 0.7 ? '#3f8244' : C.main), pat: 'leaf', pal: 'moss', ao: 'body', aoMul: 0.4, uv: (_p, u, v) => [u, v], skin: cs });
  b.add(sheet(CAPE, 12, 6, { thick: 0.014, single: true }), { bone: 'chest', abs: true, mat: M.felt, color: C.lining, ao: '', skin: cs });
  // the hood lies round her neck in two folds, its bag on her back
  const CW: [number, number][] = [[0.080, 0.898], [0.094, 0.918], [0.118, 0.906], [0.124, 0.874], [0.117, 0.860], [0.150, 0.852], [0.170, 0.822], [0.164, 0.786], [0.150, 0.772]];
  const cowl = (u: number, v: number, o: THREE.Vector3): void => { const a = u * TAU, n = CW.length - 1, q = Math.min(n - 1e-5, v * n), i = Math.floor(q), t = q - i, c = Math.cos(a), fr = Math.pow(0.5 + 0.5 * c, 2), k = smooth(0.1, 0.5, v), r = lerp(CW[i][0], CW[i + 1][0], t) * (1 + 0.055 * Math.sin(a * 3 + 0.9 + v * 2.4) * k), y = lerp(CW[i][1], CW[i + 1][1], t) - (0.046 + 0.018 * k) * fr + 0.008 * Math.sin(a * 2 + 1.2 + v * 3) * k + 0.030 * Math.pow(Math.sin(a), 2) * smooth(0.30, 0.55, v) * (1 - 0.6 * smooth(0.75, 1, v)); o.set(Math.sin(a) * r * (1.12 + 0.07 * smooth(0.55, 0.9, v)), y, c * r * (c > 0 ? 0.98 : 1.0) - 0.006); };
  b.add(sheet(cowl, 16, 8, { single: true, thick: 0 }), { bone: 'chest', abs: true, mat: M.felt, color: (_p, _u, v) => (v < 0.40 ? '#5aa152' : C.main), ao: 'body', aoMul: 0.6 });
  b.add(sheet((u, v, o) => { cowl(u, 0.07 + v * 0.14, o); o.x *= 1.015; o.z *= 1.015; o.y += 0.005; }, 16, 1, { single: true, thick: 0 }), { bone: 'chest', abs: true, mat: M.felt, tint: true, ao: '' });
  b.add(sheet((u, v, o) => { const q = (u - 0.5) * 2, w = lerp(0.150, 0.012, Math.pow(v, 1.5)) * (1 + 0.20 * Math.sin(v * Math.PI)); o.set(q * w, 0.890 - 0.215 * v - 0.030 * q * q * (1 - v), -0.112 - 0.100 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.62) * (1 - 0.55 * q * q)); }, 6, 4, { thick: 0.018, flip: true, single: true }), { bone: 'chest', abs: true, mat: M.felt, color: '#5aa152', ao: '' });
  b.add(sheet((u, v, o) => o.set((u - 0.5) * 0.070 * Math.pow(Math.sin(Math.PI * (0.03 + v * 0.97)), 0.9), 0.030 - v * 0.092, 0.010 * Math.sin(Math.PI * v)), 2, 4, { thick: 0.010 }), { bone: 'chest', abs: true, at: [0, 0.812, 0.170], rot: [-0.12, 0, 0], mat: M.steel, color: C.metal, ao: '' });
  // ---- quiver: dark leather, a silver rim, three arrows with her colours on them
  { const Q = 'quiver'; b.add(lathe([[0, -0.20], [0.040, -0.20, 0.008], [0.060, 0.10, 0.004], [0.048, 0.10], [0, 0.05]], 8), { bone: Q, mat: M.leather, color: DARK, pat: 'weave', pal: 'gold', uv: (p, u) => [u * 0.5, (p.y + 0.20) * 1.5], ao: '' }); for (const [y, r] of [[-0.186, 0.044], [0.086, 0.063]]) b.add(lathe([[r - 0.010, y - 0.014], [r + 0.002, y - 0.011, 0], [r + 0.002, y + 0.011, 0], [r - 0.010, y + 0.014]], 8), { bone: Q, mat: M.steel, color: C.metal, ao: '' });
    ([[0.022, 0.012, 0.1], [-0.024, 0.006, -0.12], [0.002, -0.024, 0.06]] as P3[]).forEach((p, i) => arrow(b, Q, { at: [p[0], 0.27 + i * 0.012, p[1]], rot: [Math.PI / 2 + p[2] * 0.8, 0, 0.7 * i], len: 0.24, head: false, fletch: '#fbf3e2', tint: i !== 1, size: 0.85, fine: true })); }
  // ---- the longbow: pale ash, silver at both ends, a leaf of silver over the grip
  bowLimbs(b, W, { mat: M.ash, color: (_p, _u, v) => (v > 0.88 ? '#eef4f8' : v < 0.12 ? '#c99f68' : v > 0.7 ? '#fbf0d8' : '#f0dcb4'), pts: [[0, 0.0, 0.006], [0, 0.12, 0.034], [0, 0.30, 0.022], [0, 0.50, -0.072], [0, 0.64, -0.166], [0, 0.72, -0.172], [0, 0.775, -0.128]], r: (t) => lerp(0.0280, 0.0115, Math.pow(t, 1.1)), flat: 0.8, steps: 9, seg: 6 });
  for (const s of [1, -1]) { b.add(sheet((u, v, o) => o.set((u - 0.5) * 0.044 * Math.pow(Math.sin(Math.PI * (0.12 + v * 0.88)), 0.9), s * (0.064 + v * 0.130), 0.044 + 0.020 * Math.sin(v * 2.1) - 0.016 * Math.pow((u - 0.5) * 2, 2)), 2, 4, { thick: 0.008, flip: s > 0 }), { bone: 'bow', mat: M.steel, color: C.metal, ao: '', fine: true }); b.add(lathe([[0.008, -0.010], [0.018, -0.008, 0], [0.018, 0.008, 0], [0.008, 0.010]], 7), { bone: s > 0 ? 'limbU' : 'limbL', at: [0, s * 0.520, -0.116], rot: [s * -0.58, 0, 0], mat: M.steel, color: C.metal, ao: '', fine: true }); }
  b.add(lathe([[0.024, -0.064], [0.0315, -0.056, 0], [0.0315, 0.056, 0], [0.024, 0.064]], 8), { bone: 'bow', at: [0, 0, 0.010], mat: M.thread, along: 7, tint: true, ao: '' });
  for (const s of ['strU', 'strL']) b.add(lathe([[0.0062, 0, 0], [0.0062, 1, 0]], 4), { bone: s, mat: M.glow, color: GLOW, ao: '', ink: 0 });
  arrow(b, 'arrow', { tint: true, len: 0.54, size: 1.2, shaft: '#f6e6c4', tip: 'steel' }); b.add(lathe([[0, 0], [0.017, 0.030, 0], [0, 0.085]], 4).rotateX(Math.PI / 2), { bone: 'arrow', at: [0, 0, 0.545], mat: M.glow, color: GLOW, ao: '', ink: 0 });
  // hunting horn for the Wild Hunt
  b.add(tube([[0, 0, 0], [0, -0.015, 0.05], [0, -0.012, 0.10], [0, 0.018, 0.155], [0, 0.085, 0.195]], (t) => lerp(0.012, 0.056, t * t), 7, 6), { bone: 'horn', mat: M.horn, color: '#fbe6bd', ao: '' }); b.add(tube([[0, 0.066, 0.188], [0, 0.090, 0.197]], 0.060, 7, 1), { bone: 'horn', mat: M.steel, color: C.metal, ao: '' }); b.add(tube([[0, 0.088, 0.196], [0, 0.0925, 0.1978]], 0.046, 7, 1), { bone: 'horn', mat: M.flat, color: '#5a3324', ao: '', ink: 0.4, fine: true });
  props(b, d);
}

const draw = track([0, 0], [0.09, 0], [0.32, 1, 'out'], [0.52, 1.04], [0.545, -0.12, 'lin'], [0.60, 0.04], [0.68, 0]);
const low = track([0, 0], [0.04, 0], [0.17, 1, 'out'], [0.24, 1.05], [0.262, -0.14, 'lin'], [0.31, 0.05], [0.38, 0]);
const hp = new V3(), hs1 = new V3(), hg = new V3(), hq = new THREE.Quaternion(), HK = 1.35, HORN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.10, -1.0, 0, 'YXZ'));
/** Arrow Rain: down into the knees, one enormous sky-high draw that is held, then she lifts off the ground */
const rain: Perf = { dur: 1.0, in: 0.07, out: 0.22, wait: 0.40, run(p, t, f) {
  const dr = draw(t), pre = smooth(0, 0.16, t), side = pre * (1 - smooth(0.58, 0.84, t)) /* side-on and leaning away, so the arrow passes beside the right cheek */, rel = t > 0.52 ? ring(t - 0.52, 3, 7) : 0, up = lerp(-0.2, 1.16, smooth(0.03, 0.26, t)), ar = f.arNow; p.uy = ar; p.up = up; p.cy = ar - lerp(0.75, 1.35, side); p.cr = -0.20 * side; p.ny = ar - 0.1; p.np = -0.60 * pre; p.nr = lerp(0.12, -0.16, side); p.cp = -0.26 * pre + 0.10 * side + rel * 0.10; p.hy = -0.11 * smooth(0, 0.18, t) * (1 - smooth(0.40, 0.54, t)) + 0.02 * smooth(0.5, 0.56, t); p.lift = Math.max(0, Math.sin(clamp01((t - 0.52) / 0.32) * Math.PI)) * 0.24;
  p.lb = 1; p.rn = t < 0.53 ? smooth(0.04, 0.10, t) : 0; p.dr = dr; p.ar = t < 0.53 ? 1.25 : 0; p.bx = lerp(-0.12, -0.70, side); p.by = 0.02 - rel * 0.04; p.bz = 0.95; p.br = lerp(0.55, 0.20, side); p.bp = rel * 0.35; p.er = 1; p.rx = -0.9; p.ry = 0.5; p.rz = -0.6; p.flz += 0.10; p.frz -= 0.10; p.flp = p.frp = p.lift * 3; f.want = t < 0.5 ? 'determined' : 'shout'; f.gaze = [0, 0.8]; f.st.lit = Math.max(f.st.lit ?? 0, 2.2 * pre); if (f.cue(0.52)) f.kick(2.4); if (f.cue(0.84)) f.kick(-1.8); } };
/** Root Arrow: one knee down, the bow laid over on its side, a short hard draw and away along the ground */
const root: Perf = { dur: 0.54, in: 0.05, out: 0.17, wait: 0.20, run(p, t, f) {
  const ar = f.arNow, dn = smooth(0, 0.13, t) * (1 - smooth(0.36, 0.52, t)), rel = t > 0.25 ? ring(t - 0.25, 3.2, 8) : 0, dr = low(t); p.uy = ar; p.up = -0.16 * dn; p.cy = ar - 0.98; p.ny = ar - 0.06; p.np = 0.02; p.nr = 0.24 * dn; p.cp = 0.16 * dn + rel * 0.12; p.cr = 0.10 * dn;
  p.hy = -0.265 * dn; p.hz = -0.03 * dn; p.hx = -0.02 * dn; p.flz += 0.20 * dn; p.flx += 0.03 * dn; p.frz -= 0.25 * dn; p.frx -= 0.03 * dn; p.frp = 1.25 * dn; p.flp = 0;
  p.lb = 1; p.rn = t < 0.25 ? smooth(0.02, 0.06, t) : 0; p.dr = dr; p.ar = t < 0.25 ? 1.1 : 0; p.bx = -0.08; p.by = -0.06 - rel * 0.05; p.bz = 1.06 + rel * 0.06; p.br = lerp(0.5, 1.12, dn); p.bp = rel * 0.30; p.el = 0.5; p.er = 0.9; p.rx = -1.0; p.ry = 0.16; p.rz = -0.55; f.want = t < 0.30 ? 'determined' : 'focused'; f.st.lit = Math.max(f.st.lit ?? 0, 2.4 * smooth(0, 0.14, t) * (t < 0.3 ? 1 : 0)); if (f.cue(0.25)) f.kick(1.5); } };
/** Hunter's Mark: two fingers at the one she means, one eye shut. The bow waits at her side */
const mark: Perf = { dur: 0.58, in: 0.06, out: 0.20, wait: 0.20, run(p, t, f) {
  const ar = f.arNow, back = smooth(0, 0.10, t) * (1 - smooth(0.12, 0.20, t)), k = smooth(0.12, 0.20, t), pop = t > 0.30 ? ring(t - 0.30, 2.6, 7) * smooth(0.30, 0.33, t) : 0; p.uy = ar; p.up = 0.04; p.cy = ar + lerp(-0.25, 0.50, k); p.ny = ar - 0.03; p.nr = -0.16 * k; p.np = 0.05 - pop * 0.05; p.cp = -0.05 * back + 0.05 * k; p.cr = -0.05 * k; p.hx = -0.020 * k; p.hy = -0.030 * k;
  p.lb = 1; p.rn = 0; p.dr = p.ar = 0; p.bx = 0.84; p.by = -0.34; p.bz = -0.02; p.bp = -0.20; p.br = -0.34; p.el = 0.4; p.rx = lerp(-0.46, -0.05, k); p.ry = lerp(0.06, 0.10, k) + pop * 0.20; p.rz = lerp(0.30, 1.04, k) - pop * 0.10; p.er = 0.35; p.pr = 1; p.gr = 1; p.wr = -0.10 - pop * 0.45; p.flz += 0.10 * k; p.frz -= 0.08 * k; f.want = 'smirk'; f.gaze = [0, 0.05]; f.wink = t > 0.10 && t < 0.50 ? 1 : 0; if (f.cue(0.18)) f.kick(-0.8); if (f.cue(0.30)) f.kick(0.9); } };
/** The Wild Hunt: she blows the horn, then points her bow down the road */
const hunt: Perf = { dur: 1.5, in: 0.10, out: 0.28, wait: 0.34, run(p, t, f) {
  const ar = f.arNow, blow = smooth(0.10, 0.30, t) * (1 - smooth(0.82, 0.94, t)), pt = smooth(0.86, 1.00, t), puff = Math.max(0, Math.sin((t - 0.3) * 30)) * 0.012 * blow; p.uy = ar; p.cy = ar - 0.25 + pt * -0.5; p.ny = ar; p.cp = -0.30 * blow + 0.16 * smooth(0, 0.12, t) * (1 - blow) + 0.20 * pt; p.np = -0.30 * blow + 0.04 * pt; p.rn = 0; p.ar = 0; p.dr = 0; p.up = 0;
  p.rx = lerp(-0.5, -0.42, blow); p.ry = lerp(-0.4, 0.57 + puff, blow); p.rz = lerp(0.3, 0.80, blow); p.er = 0.75; p.gr = 0.7; p.sp = blow; p.bx = lerp(0.95, 0.05, pt); p.by = lerp(0.10, 0.05, pt); p.bz = lerp(-0.25, 1.04, pt); p.bp = lerp(-0.5, 1.45, pt); p.br = lerp(-0.5, 0, pt); p.el = 0.8; p.hy = 0.02 * blow - 0.08 * pt; p.hz = -0.03 * blow + 0.05 * pt; p.flz += 0.15 * pt; p.frz -= 0.11 * pt; p.bl = blow > 0.8 ? 1 : 0; f.want = pt > 0.4 ? 'shout' : 'determined'; f.st.lit = Math.max(f.st.lit ?? 0, 2.6 * pt); if (f.cue(0.30)) f.kick(1.6); if (f.cue(0.92)) f.kick(-1.2); } };
const jump = track([0, 0], [0.12, -1, 'out'], [0.34, 1.7, 'out'], [0.62, -0.6, 'in'], [0.80, 0, 'back']);

export const linnea: HeroSpec = {
  id: 'linnea', name: 'Linnea', dims: D, weapon: W, face: FACE, grow: { head: 0.80, leg: 1.34, arm: 1.14 },
  style: { cycle: 2.30, stride: 0.56, lift: 0.22, bounce: 0.036, lean: 0.27, width: 0.85, sway: 1, stance: 0.088 },
  bones: [{ name: 'quiver', parent: 'hips', at: [-0.140, 0.535, -0.118] }, { name: 'horn', parent: 'fig', at: [0, 0, 0] }, { name: 'earL', parent: 'head', at: [...L(EAR)] }, { name: 'earR', parent: 'head', at: [...L([-EAR[0], EAR[1], EAR[2]])] }],
  chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.22, -0.03], r: 0.170 }, { bone: 'chest', at: [0, 0.06, 0], r: 0.140 }, { bone: 'hips', at: [0, -0.02, 0], r: 0.165 }, { bone: 'hips', at: [0, -0.12, 0.01], r: 0.195 }],
  build,
  idle(p, t, f) {
    // the longbow stands beside her like a staff, one hip out; now and then she listens, shades her eyes and looks for what the others have not seen, or tilts her head at something
    p.bx = 0.90; p.by = -0.43 + Math.sin(f.t * 1.9) * 0.01; p.bz = 0.34; p.br = -0.09 + Math.sin(f.t * 0.62) * 0.02; p.bp = -0.05; p.rx = -0.64; p.ry = -0.50; p.rz = -0.02; p.er = 0.62; p.gr = 0.55; p.dr = 0; p.hr -= 0.055; p.hx -= 0.022; p.cr += 0.045; p.cp -= 0.03; p.frx -= 0.01; p.flz += 0.05; p.flw += 0.15;
    const c = t % 12, look = smooth(4.2, 4.6, c) * (1 - smooth(7.0, 7.4, c)); if (look > 0) { p.rx = lerp(p.rx, -0.30, look); p.ry = lerp(p.ry, 0.98, look); p.rz = lerp(p.rz, 0.86, look); p.er = lerp(p.er, 1, look); p.gr = lerp(p.gr, -0.6, look); p.ny = lerp(p.ny, Math.sin((c - 4.4) * 1.9) * 0.75, look); p.np = lerp(p.np, -0.10, look); p.hy += 0.016 * look; p.cp -= 0.05 * look; if (look > 0.5) f.want = 'focused'; }
    const pl = smooth(1.5, 1.8, c) * (1 - smooth(3.0, 3.4, c)); if (pl > 0) { p.nr += 0.20 * pl; p.np += 0.06 * pl; p.ny += 0.26 * pl; p.cr -= 0.07 * pl; p.hx += 0.025 * pl; if (pl > 0.5) f.want = 'happy'; }
    const ls = smooth(8.6, 8.75, c) * (1 - smooth(10.4, 10.8, c)); if (ls > 0) { p.ny = lerp(p.ny, -0.85, ls); p.nr = lerp(p.nr, -0.10, ls); p.np -= 0.06 * ls; p.hy += 0.010 * ls; f.st.hark = ls; if (ls > 0.5) { f.want = 'focused'; f.gaze = [-0.8, 0.1]; } } else f.st.hark = 0;
  },
  carry(p) { const w = Math.cos(p.g0 * TAU); p.bx = 0.80; p.by = -0.56 + Math.abs(w) * 0.05; p.bz = 0.02 - w * 0.20; p.bp = 1.16 - w * 0.10; p.bw = 0.10; p.br = -0.10; p.gr = 0.5; },
  perf: {
    a: root, b: rain, c: mark, r: hunt,
    /** a jump with the bow in the air; then she stands there, hand on her hip, and is very pleased with the shot */
    victory: { dur: 9, hold: true, in: 0.12, run(p, t, f) {
      const h = jump(t), j = Math.max(0, h) * (t < 0.7 ? 1 : 0), w = smooth(0.62, 0.95, t), b = Math.sin(f.t * 3.4) * 0.5 + 0.5; p.lift += j * 0.36; p.hy += Math.min(0, h) * 0.13; p.uy = 0; p.rn = 0; p.ar = p.dr = 0; p.lb = 1; p.bx = lerp(0.72, 0.92, w); p.by = lerp(lerp(-0.1, 0.86, smooth(0.10, 0.30, t)), -0.43, w); p.bz = lerp(0.20, 0.36, w); p.br = lerp(-0.35, -0.12, w); p.bp = -0.05; p.el = 0.5; p.rx = lerp(-0.74, -0.66, w); p.ry = lerp(lerp(-0.2, 0.80, smooth(0.10, 0.30, t)), -0.46, w); p.rz = lerp(0.16, 0.00, w); p.er = lerp(0.5, 0.68, w); p.gr = lerp(1, 0.55, w);
      p.cp = -0.12 * j - 0.06 * w; p.np = -0.22 * j - 0.05 * w; p.nr = 0.14 * w; p.ny = -0.12 * w; p.hr = -0.085 * w; p.hx = -0.034 * w; p.cr = 0.075 * w; p.hy -= 0.008 * b * w; p.flx += 0.02 * w; p.flz += 0.07 * w; p.flw += 0.25 * w; p.flp = 0.6 * j; p.frp = 0.8 * j; p.frz -= 0.10 * j; p.fry += 0.06 * j; f.want = t > 0.2 && t < 1.0 ? 'joy' : t % 5 > 3.6 ? 'happy' : 'proud'; f.st.lit = Math.max(f.st.lit ?? 0, 1.2 * (1 - w)); if (f.cue(0.13)) f.kick(2.6); if (f.cue(0.62)) f.kick(-2.2); } },
  },
  early(f, dt) {
    const r = f.rig, q = r.index('quiver'), S = f.st, b = f.bi; r.fk(q, 0.50 + Math.sin(f.phase * 12.566) * 0.05 * f.mv, 0, 0.42);
    // the string is a thread of light: faint at rest, white when she draws
    S.lit = (S.lit ?? 0) * Math.exp(-6 * dt); f.glow = 0.55 + Math.max(S.lit, 1.5 * clamp01(f.pose.dr)) + 0.06 * Math.sin(f.t * 2.3);
    // ears: down when she is sad, up when she is startled or listening, flat back when it hurts or the wind takes them
    const e = Math.round(f.uniforms.uFaceA.value.x), sad = e === EYE.sad, up = e === EYE.surprised, flat = e === EYE.squeeze, k = 1 - Math.exp(-15 * dt), tw = Math.max(0, Math.sin(f.t * 0.9 + 1)) ** 24 * Math.sin(f.t * 34) * 0.16; S.el = (S.el ?? 0.26) + ((sad ? -0.62 : up ? 0.74 : flat ? 0.0 : e === EYE.happy || e === EYE.closed ? 0.38 : 0.26) + 0.28 * (S.hark ?? 0) - 0.10 * f.mv - (S.el ?? 0.26)) * k; S.eb = (S.eb ?? 0.50) + ((sad ? 0.30 : up ? 0.20 : flat ? 0.95 : 0.50) + 0.34 * f.mv + 0.4 * f.dashW - 0.25 * (S.hark ?? 0) - (S.eb ?? 0.50)) * k;
    const fl = Math.sin(f.phase * TAU * 2) * 0.07 * f.mv; r.fk(r.index('earL'), 0.10, S.eb, S.el + fl + tw); r.fk(r.index('earR'), 0.10, -S.eb, -(S.el + fl) + 0.6 * tw);
    const h = r.index('horn'); // the horn comes up from the belt in her hand, at its full size, and sweeps out past the right cheek: seen from the front it must never pass for a nose
    const K = f.pose.sp, tr = f.perf ? (f.perf.name === 'r' ? f.perf.t : 9) : K > 0.02 ? 0.34 : 9; if (tr < 0.98) { hp.set(-0.030, 0.105, 0.225).applyMatrix4(r.world[b.head]); hq.copy(r.quat[b.head]).multiply(HORN); hg.set(0, -0.012, 0.10).multiplyScalar(HK).applyQuaternion(hq); hs1.copy(r.pos[b.handR]).sub(hg); r.set(h, hs1.lerp(hp, K), hq, hg.setScalar(HK * (f.perf ? smooth(0.02, 0.08, tr) * (1 - smooth(0.90, 0.98, tr)) : smooth(0.02, 0.5, K)))); } else r.hide(h);
  },
};
