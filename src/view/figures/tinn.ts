/** Tinn — the youngest captain the sky guard has had. A white cap with one swept silver wing, a long red coat he irons himself, half a cape, and a right leg of brass and sky-crystal. His crossbow spreads its own wings. */
import * as THREE from 'three';
import { clamp01, lerp, smooth } from '@/core/math';
import { FigureBuilder, M, ball, geo, lathe, link, loft, plate, rbox, rod, sheet, tube, type P3, type PartOpts, type Skin } from './builder';
import { lodCount } from './shape';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { BRASS, arrow, boot, bowKnot, drape, hair, hand, head, limb, props, shoe, strings, type LockDef } from './parts';
import type { Dims, HeroSpec, Perf, WeaponDef } from './figure';
import { ease, ring, track, type Pose } from './pose';

const D: Dims = { hipY: 0.520, hipW: 0.080, legU: 0.215, legL: 0.215, ankleY: 0.080, waistY: 0.570, neckY: 0.905, shoulderY: 0.835, shoulderW: 0.152, armU: 0.175, armL: 0.185, eyeY: 0.226, topY: 0.545 };
const W: WeaponDef = { kind: 'crossbow', tipU: [0.43, 0.014, 0.135], tipL: [-0.43, 0.014, 0.135], limbAt: 0.035, limbZ: 0.275, brace: 0.155, draw: 0.215, bend: 0.34, trigger: [0, -0.058, -0.115], fore: [0, -0.050, 0.110], len: 0.36 };
const RED = '#c8322c', REDD = '#93202c', WHITE = '#f8f3ea', SKY = '#58b4f0', BOOT = '#2c3052', HAIR = '#c3cfe8', SILVER = '#dde6f6', STEEL = '#aab6cc', GOLD = '#f0b93f';
const FACE: FaceStyle = {
  eye: { x: 0.096, w: 0.055, h: 0.047, inner: -0.009, outer: 0.011, peak: 0.26, square: 2.7, lash: 0.0135, wing: [0.014, 0.005], crease: 0.009, colour: '#262a48' },
  iris: { w: 0.037, h: 0.049, top: '#1f4f96', mid: '#3f97e4', low: '#a9f0ff', ring: '#17285a', pupil: '#101c40' },
  brow: { y: 0.079, w: 0.050, t: 0.0175, arch: 0.005, colour: '#7482aa', block: 1 }, mouth: { y: -0.108, w: 0.031, line: '#94403c' },
  skin: { base: '#ffe2cf', shade: '#eeb09c', line: '#cf8d7c', blush: '#f08a78' },
  marks(g, s) { brush(g, (t) => [0.003 + 0.004 * t, -0.050 - 0.014 * t], (t) => 0.0055 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8); },
};
const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
/** skirts of the coat: u from the middle of the back round to the front edge, v down */
const COAT = (s: number) => (u: number, v: number, o: THREE.Vector3): void => { const a = lerp(0.03, 2.40, u), fr = smooth(0.62, 1, u), r = lerp(0.124, 0.236 - 0.030 * fr, Math.pow(v, 0.85)) + drape(u, v, 2.4, 0.013), y = 0.590 - v * (0.430 - 0.085 * fr * fr - 0.02 * Math.sin(u * 3)); o.set(s * Math.sin(a) * r * 1.06, y, -Math.cos(a) * r * (a > 1.57 ? 0.94 : 1.0) - 0.004); };
const cp = (s: number, v: number): P3 => { const o = new THREE.Vector3(); COAT(s)(0.38, v, o); return [o.x, o.y, o.z]; };
/** the half cape: u from the front of the left shoulder round the back to the right shoulder blade, v down */
const CAPE = (u: number, v: number, o: THREE.Vector3): void => { const a = lerp(1.05, 3.90, u), k = smooth(0, 0.16, v), r = lerp(lerp(0.088, 0.196, k), 0.290, smooth(0.14, 1, v)) + drape(u, v, 2.6, 0.016), bk = smooth(0.25, 0.75, u), y = 0.876 - 0.030 * k - smooth(0.12, 1, v) * (lerp(0.250, 0.405, bk) - 0.05 * smooth(0.85, 1, u)); o.set(Math.sin(a) * r * 1.12, y, Math.cos(a) * r * lerp(0.98, 1.0, bk) - 0.012); };
const kp = (u: number, v: number): P3 => { const o = new THREE.Vector3(); CAPE(u, v, o); return [o.x, o.y, o.z]; };
const CHAINS: ChainDef[] = [
  { name: 'plume', parent: 'hat', pts: [L([0.250, 0.500, 0.075]), L([0.395, 0.690, 0.020]), L([0.520, 0.900, -0.090])], hz: 3.2, damp: 0.24, lag: 0.016, max: 0.5 },
  { name: 'tail', parent: 'head', pts: [L([0, 0.135, -0.215]), L([0.012, 0.030, -0.300]), L([0.026, -0.105, -0.335]), L([0.040, -0.240, -0.325]), L([0.050, -0.365, -0.290])], hz: 1.6, damp: 0.20, lag: 0.040, max: 1.0, hang: 0.34, wave: 0.02 },
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'coatL' : 'coatR', parent: 'hips', pts: [cp(s, 0.04), cp(s, 0.36), cp(s, 0.68), cp(s, 1)], hz: 1.75, damp: 0.32, lag: 0.046, max: 0.95, hang: 0.25, wave: 0.030, soft: 0.90 })),
  { name: 'cape', parent: 'chest', pts: [kp(0.62, 0.10), kp(0.62, 0.40), kp(0.62, 0.70), kp(0.62, 1)], hz: 1.55, damp: 0.30, lag: 0.062, max: 1.1, hang: 0.25, wave: 0.040, soft: 0.88 },
];
/** a feather: a blade along the curve root → mid → tip, flat side toward n; f = half width */
function feather(b: FigureBuilder, pts: P3[], w: number, n: P3, o: { bone: string; abs?: boolean; skin?: (u: number, v: number, p: THREE.Vector3) => Skin; color?: string; mat?: number; thick?: number; nv?: number; fine?: boolean; bone2?: string; wt?: (x: number, y: number, z: number) => number }): void {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), N = new THREE.Vector3(...n).normalize(), T = new THREE.Vector3(), S = new THREE.Vector3();
  // the outer vane is narrow and the tip leans back: a flight feather, not a leaf
  const nv = o.nv ?? 7, g = sheet((u, v, p) => { c.getTangent(Math.min(1, v), T); S.crossVectors(N, T).normalize(); c.getPoint(Math.min(1, v), p); const k = u * 2 - 1, f = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.60 * v)), 0.8) * (v > 0.66 ? Math.pow(Math.max(0, 1 - ((v - 0.66) / 0.34) ** 1.9), 0.72) : 1); p.addScaledVector(S, k * f * (k > 0 ? 1.15 : 0.80)).addScaledVector(N, 0.16 * f * (1 - k * k)); }, 2, nv, { thick: o.thick ?? 0.010 });
  // the tip has no width and therefore no normal of its own: it borrows the one from the row before
  const A = g.attributes.normal!, w_ = lodCount(2, 1) + 1, rows = lodCount(nv, 3), m = w_ * (rows + 1); for (let i = 0; i < w_; i++) for (const k of [0, m]) { const t = k + rows * w_ + i; if (t < A.count) A.setXYZ(t, A.getX(t - w_), A.getY(t - w_), A.getZ(t - w_)); }
  b.add(g, { bone: o.bone, abs: o.abs, skin: o.skin, bone2: o.bone2, w: o.wt, mat: o.mat ?? M.flat, color: o.color ?? SILVER, ao: '', fine: o.fine });
}
/** half width and depth of the chest at a height: things lie on it */
const chestAt = (y: number): [number, number] => { const T: [number, number, number][] = [[0.500, 0.132, 0.116], [0.560, 0.126, 0.108], [0.640, 0.142, 0.120], [0.760, 0.166, 0.125], [0.830, 0.150, 0.108], [0.868, 0.092, 0.080]]; let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; const k = clamp01((y - T[i][0]) / (T[i + 1][0] - T[i][0])); return [lerp(T[i][1], T[i + 1][1], k), lerp(T[i][2], T[i + 1][2], k)]; };
const onChest = (x: number, y: number, out: number): P3 => { const [w, f] = chestAt(y); return [x, y, f * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + out]; };
const CAP = (p: THREE.Vector3): void => { p.y += 0.066 * clamp01((p.z + 0.06) / 0.30) * smooth(0.02, 0.14, p.y); };
/** everything but what he carries */
export function tinnBody(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: FACE.skin.base, cheek: 0.220, jaw: 0.058 });
  hair(b, [
    { pts: [[-0.050, 0.440, 0.120], [-0.005, 0.412, 0.196], [0.082, 0.372, 0.262], [0.168, 0.268, 0.236]], w: 0.078, belly: 0.45 }, { pts: [[-0.060, 0.440, 0.120], [-0.050, 0.410, 0.196], [-0.008, 0.358, 0.268], [0.062, 0.262, 0.276]], w: 0.056, belly: 0.40 },
    { pts: [[-0.085, 0.440, 0.100], [-0.138, 0.415, 0.160], [-0.160, 0.345, 0.220], [-0.112, 0.250, 0.252]], w: 0.064, belly: 0.42 }, { pts: [[0.080, 0.440, 0.100], [0.150, 0.415, 0.148], [0.212, 0.345, 0.178], [0.238, 0.225, 0.160]], w: 0.062 },
    ...[1, -1].flatMap((s): LockDef[] => [{ pts: [[s * 0.214, 0.436, 0.052], [s * 0.248, 0.335, 0.098], [s * 0.256, 0.190, 0.124], [s * 0.204, 0.020, 0.150]], w: 0.058, root: 1, belly: 0.40, steps: 7 }, { pts: [[s * 0.212, 0.434, -0.030], [s * 0.266, 0.290, 0.005], [s * 0.274, 0.130, 0.030], [s * 0.244, -0.040, 0.060]], w: 0.064, root: 1, belly: 0.45, steps: 6 }]),
  ], HAIR, d, { band: 0.19 });
  b.add(loft([{ y: 0.090, w: 0.060, f: 0.02, b: 0.050, z: -0.170 }, { y: 0.125, w: 0.170, f: 0.03, b: 0.115, z: -0.125 }, { y: 0.220, w: 0.250, f: 0.05, b: 0.194, z: -0.060 }, { y: 0.340, w: 0.264, f: 0.05, b: 0.237, z: -0.020 }, { y: 0.460, w: 0.225, f: 0.10, b: 0.215, z: -0.010 }], { seg: 14, sub: 2 }), { bone: 'head', mat: M.hair, color: HAIR, ao: 'head', keep: (p) => p.z < 0.10, uv: (p, u) => [Math.sin(u * 18.85) * 0.9, (p.y - 0.05) / 0.45], along: 0.3 });
  // the tail: one heavy lock and two that go their own way
  hair(b, ([{ pts: [[0, 0.150, -0.205], [0.012, 0.030, -0.308], [0.030, -0.150, -0.345], [0.052, -0.385, -0.285]], w: 0.074, root: 0.50, belly: 0.40, steps: 9 }, { pts: [[0.020, 0.130, -0.215], [0.062, 0.020, -0.300], [0.088, -0.110, -0.320], [0.128, -0.250, -0.275]], w: 0.046, root: 0.5, belly: 0.40, steps: 7 }, { pts: [[-0.020, 0.130, -0.215], [-0.044, 0.020, -0.305], [-0.048, -0.130, -0.325], [-0.074, -0.290, -0.270]], w: 0.048, root: 0.5, belly: 0.40, steps: 7 }] as LockDef[]).map((l): LockDef => ({ ...l, chain: ['tail', 4], up: [0, 0.2, -1], th: 0.8 })), HAIR, d, { ao: '', band: 0.05 });
  bowKnot(b, 'tail0', [0.004, d.neckY + 0.105, -0.272], 0.105, { tint: true, abs: true, rot: [0, Math.PI, 0] });
  // ---- the cap: band in the player's colour, a white crown that rises to the front, a dark peak
  const H = 'hat', E = { bone: H, ao: '' } as const;
  b.add(loft([{ y: -0.008, w: 0.246, f: 0.240 }, { y: 0.0, w: 0.253, f: 0.247 }, { y: 0.050, w: 0.255, f: 0.249 }, { y: 0.056, w: 0.244, f: 0.238 }], { seg: 16, sub: 1 }), { ...E, mat: M.cloth, tint: true });
  b.add(loft([{ y: 0.046, w: 0.248, f: 0.242 }, { y: 0.082, w: 0.292, f: 0.286 }, { y: 0.110, w: 0.318, f: 0.310 }, { y: 0.134, w: 0.304, f: 0.298 }, { y: 0.150, w: 0.220, f: 0.216 }, { y: 0.154, w: 0 }], { seg: 18, sub: 1, warp: CAP }), { bone: H, mat: M.cloth, color: WHITE, ao: 'hat', aoMul: 0.4, pat: 'hem', pal: 'red', uv: (_p, _u, v) => [0, 0.16 + (v - 0.42) * 1.6] });
  const visor = (v0: number, v1: number, up: number) => (u: number, v: number, o: THREE.Vector3): void => { const q = lerp(v0, v1, v), a = (u - 0.5) * 2.35, c = Math.pow(Math.max(0, Math.cos((u - 0.5) * 2.85)), 0.65), r = 0.240 + q * 0.140 * c; o.set(Math.sin(a) * r, 0.008 - q * 0.064 * c - 0.014 * Math.cos(a) + up, Math.cos(a) * r); };
  b.add(sheet(visor(0, 1, 0), 10, 1, { thick: 0.016 }), { ...E, mat: M.leather, color: BOOT }); b.add(sheet(visor(0.90, 1.07, 0.001), 10, 1, { thick: 0.024 }), { ...E, mat: M.gold, color: GOLD, fine: true });
  b.add(tube([[-0.246, 0.020, 0.030], [-0.170, 0.012, 0.188], [0, 0.006, 0.262], [0.170, 0.012, 0.188], [0.246, 0.020, 0.030]], 0.0105, 4, 8), { ...E, mat: M.gold, color: GOLD });
  // badge: a four-pointed star with a splinter of sky in it
  b.add(plate(star(4, 0.092, 0.034), 0.018, 0.005), { ...E, at: [0, 0.100, 0.292], rot: [-0.55, 0, 0], mat: M.gold, color: GOLD }); b.add(gem(4, [[0, -0.042], [0.025, 0], [0, 0.042]]), { ...E, at: [0, 0.105, 0.302], rot: [-0.55, 0, 0], scale: [1, 1, 0.8], mat: M.crystal, color: SKY });
  // the wing: three flight feathers and a gold clasp
  const wing = (o: P3, t: P3, k: number): P3[] => { const m: P3 = [lerp(o[0], t[0], 0.50) + 0.016, lerp(o[1], t[1], 0.50) - 0.020 - 0.02 * k, lerp(o[2], t[2], 0.50) - 0.016]; return [L(o), L(m), L(t)]; }, ws = (_u: number, v: number): Skin => { const k = link('plume', 2, v); return [H, H, 0, k[0], k[1], k[2], smooth(0.02, 0.25, v)]; };
  feather(b, wing([0.246, 0.500, 0.088], [0.535, 0.930, -0.105], 0), 0.094, [-0.46, 0.20, 0.86], { bone: H, abs: true, skin: ws, color: '#f2f6ff' }); feather(b, wing([0.256, 0.490, 0.070], [0.620, 0.760, -0.110], 1), 0.084, [-0.34, 0.34, 0.88], { bone: H, abs: true, skin: ws, color: '#b9d6f8' }); feather(b, wing([0.264, 0.478, 0.052], [0.600, 0.585, -0.085], 1), 0.070, [-0.16, 0.46, 0.88], { bone: H, abs: true, skin: ws, color: SKY });
  b.add(ball(0.044, 8, 1, 0.6), { fine: true, bone: H, abs: true, at: L([0.262, 0.488, 0.070]), rot: [0, 1.10, 0], mat: M.gold, color: GOLD, ao: '' });
  // ---- coat: close at the waist, wide at the shoulder
  const body: PartOpts['skin'] = (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.52, 0.60, p.y)], C = { bone: 'chest', abs: true, skin: body, ao: '' } as const;
  b.add(loft([0.500, 0.560, 0.640, 0.760, 0.830, 0.868].map((y) => { const [w, f] = chestAt(y); return { y, w, f, b: f * 0.96 }; }).concat([{ y: 0.886, w: 0.060, f: 0.060, b: 0.058 }]), { seg: 16, sub: 1 }), { ...C, mat: M.cloth, color: RED, ao: 'body', fold: 7, uv: (_p, u, v) => [u, v] });
  b.add(sheet((u, v, o) => { const y = lerp(0.850, 0.600, v), w = lerp(0.074, 0.044, smooth(0.15, 1, v)) * (v < 0.15 ? lerp(0.72, 1, v / 0.15) : 1); o.set(...onChest((u * 2 - 1) * w, y, 0.006)); }, 2, 4, { thick: 0.012 }), { ...C, mat: M.cloth, color: REDD });
  b.both((s) => { const q = (t: number, k: number): P3 => { const y = lerp(0.850, 0.606, t), w = lerp(0.074, 0.044, smooth(0.15, 1, t)) * (t < 0.15 ? lerp(0.72, 1, t / 0.15) : 1); return onChest(s * w * k, y, 0.012); }; b.add(tube([0, 0.15, 0.4, 0.7, 1].map((t) => q(t, 1)), 0.0065, 4, 5), { ...C, mat: M.gold, color: GOLD, fine: true }); for (let i = 0; i < 3; i++) { const p = q(0.20 + i * 0.30, 0.62); b.add(ball(0.0150, 5, 1, 0.6), { ...C, at: p, mat: M.gold, color: GOLD, fine: true }); } });
  b.add(loft([{ y: 0.562, w: 0.126, f: 0.110 }, { y: 0.566, w: 0.137, f: 0.121 }, { y: 0.606, w: 0.141, f: 0.126 }, { y: 0.611, w: 0.130, f: 0.114 }], { seg: 14, sub: 1 }), { ...C, skin: () => ['chest', 'hips', 0.35], mat: M.cloth, tint: true, fine: true }); b.add(plate([[-0.036, -0.030], [-0.036, 0.030], [0.036, 0.030], [0.036, -0.030]], 0.016, 0.006), { ...C, skin: undefined, at: [0, 0.586, 0.128], mat: M.gold, color: GOLD }); 
  b.add(loft([{ y: 0.846, w: 0.100, f: 0.088 }, { y: 0.858, w: 0.104, f: 0.096 }, { y: 0.935, w: 0.118, f: 0.112, z: -0.004 }, { y: 0.942, w: 0.110, f: 0.104, z: -0.004 }], { seg: 12, sub: 1, wall: 0.014, warp: (p, a) => { const k = Math.max(0, Math.cos(a)) ** 6; p.y -= 0.045 * k * smooth(0.86, 0.94, p.y); } }), { bone: 'chest', abs: true, mat: M.cloth, color: REDD, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1.04 - v] });
  b.add(plate([[-0.030, 0.030], [0.030, 0.030], [0.036, -0.022], [0, -0.056], [-0.036, -0.022]], 0.018, 0.006), { bone: 'chest', abs: true, at: [0, 0.858, 0.096], rot: [-0.25, 0, 0], mat: M.cloth, color: WHITE, ao: '' });
  b.both((s, t) => {
    const R = s < 0, K = COAT(s), chain = 'coat' + t;
    b.add(sheet(K, 9, 5, { thick: 0.018, flip: s > 0 }), { bone: 'hips', abs: true, mat: M.cloth, color: RED, ao: 'body', aoMul: 0.4, fold: 6, pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, Math.min(1.02 - v, (1.02 - u) * 2.1)], skin: (u, v): Skin => { const k = link(chain, 3, v), fr = smooth(0.50, 0.95, u); return ['hips', 'legU' + t, fr * 0.80 * smooth(0.02, 0.55, v), k[0], k[1], k[2], smooth(0, 0.22, v) * (1 - 0.72 * fr)]; } });
    limb(b, d, 'arm', s, [[-0.05, 0.036], [0.03, 0.058], [0.25, 0.051], [0.52, 0.046], [0.74, 0.052]], { mat: M.cloth, color: RED, ao: '', seg: 8 });
    b.add(loft([{ y: -0.066, w: 0.050 }, { y: -0.072, w: 0.064 }, { y: -0.140, w: 0.070 }, { y: -0.148, w: 0.052 }], { seg: 11, sub: 1, bot: true }), { bone: 'armL' + t, mat: M.cloth, color: REDD, ao: '', fine: true, pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1.05 - v] }); hand(b, s, 1.04, WHITE, M.cloth, false, { cuff: WHITE });
    // trousers: white; the right one ends in brass
    limb(b, d, 'leg', s, R ? [[-0.06, 0.058], [0.06, 0.071], [0.28, 0.063], [0.41, 0.056]] : [[-0.06, 0.058], [0.06, 0.071], [0.35, 0.060], [0.56, 0.052], [0.74, 0.046]], { mat: M.cloth, color: WHITE, ao: '', seg: 8, pat: 'hem', pal: 'red', uv: (_p, u) => [0, 0.16 + (u - (s > 0 ? 0.75 : 0.25)) * 1.5] });
  });
  boot(b, d, 1, { color: BOOT, shaft: 0.172, w: 0.050, len: 0.150, ankle: 0.046, top: 0.062, heel: 0.026, soleColor: '#171a30', cuff: { h: 0.034, color: GOLD, mat: M.gold, out: 0.008 } });
  // ---- his right leg from the knee down: brass ribs round a shaft of sky-crystal, and a light in the joint
  const br = { mat: M.gold, color: GOLD, ao: '' } as const, lg = { bone: 'legLR', ...br } as const;
  b.add(lathe([[0.048, -0.146], [0.068, -0.154, 0], [0.074, -0.180, 0], [0.060, -0.200, 0], [0.030, -0.204]], 10), { bone: 'legUR', ...br }); b.add(gem(6, [[0, -0.046], [0.043, -0.012], [0.043, 0.014], [0, 0.044]]), { bone: 'legLR', at: [0, 0.002, 0.012], mat: M.crystal, color: SKY, ao: '' });
  for (const s of [1, -1]) { b.add(lathe([[0, -0.010], [0.036, -0.010, 0], [0.030, 0.012, 0], [0, 0.014]], 8).rotateZ(-s * Math.PI / 2), { ...lg, at: [s * 0.044, 0, 0] }); // two ribs that hold the shaft, open to the front
    b.add(loft([{ y: 0.004, w: 0.012, f: 0.030, b: 0.030 }, { y: -0.055, w: 0.014, f: 0.034, b: 0.040 }, { y: -0.140, w: 0.012, f: 0.026, b: 0.030 }, { y: -0.196, w: 0.010, f: 0.018, b: 0.018 }].map((q, i) => ({ ...q, x: s * [0.046, 0.046, 0.036, 0.026][i] })), { seg: 7, sub: 1 }), { ...lg }); }
  b.add(gem(6, [[0.014, -0.030], [0.034, -0.066], [0.025, -0.150], [0.010, -0.196]]), { bone: 'legLR', mat: M.crystal, color: '#4fb4f4', ao: '' });
  b.add(lathe([[0.018, -0.180], [0.044, -0.186, 0], [0.046, -0.206, 0], [0.020, -0.214]], 9), lg); shoe(b, -1, { w: 0.050, len: 0.150, h: 0.080, sole: 0.016, color: GOLD, soleColor: '#7d5626', toe: 0.008, mat: M.gold });
  // ---- half a cape: white without, sky within
  const cs = (u: number, v: number): Skin => { const k = link('cape', 3, v), arm = 1 - smooth(0.12, 0.42, u); return ['chest', 'armUL', 0.72 * arm * smooth(0.08, 0.35, v), k[0], k[1], k[2], smooth(0.10, 0.45, v) * (1 - 0.80 * arm)]; }, cu = (_p: THREE.Vector3, u: number, v: number): [number, number] => [u, Math.min(1.02 - v, (1.02 - u) * 2.4, (u + 0.02) * 2.4)];
  b.add(sheet(CAPE, 11, 6, { single: true, thick: 0.014 }), { bone: 'chest', abs: true, mat: M.cloth, color: WHITE, ao: 'body', aoMul: 0.35, fold: 6, pat: 'hem', pal: 'gold', uv: cu, skin: cs }); b.add(sheet(CAPE, 8, 5, { single: true, flip: true, thick: 0.014 }), { bone: 'chest', abs: true, mat: M.cloth, color: SKY, ao: '', skin: cs });
  // shoulders: a silver plate on the bare one, a gold board on the one with the cape; a cord across the chest
  for (const [y, r0, r1] of [[-0.030, 0.064, 0.074], [0.006, 0.060, 0.082]] as const) b.add(loft([{ y: y - 0.030, w: r1 + 0.004, f: r1 }, { y: y - 0.018, w: r1, f: r1 - 0.004 }, { y: y + 0.022, w: r0 + 0.008, f: r0 + 0.008 }, { y: y + 0.040, w: r0 - 0.020, f: r0 - 0.014 }, { y: y + 0.044, w: 0 }], { seg: 10, sub: 1, warp: (p) => { p.y -= 0.35 * Math.max(0, 0.02 - p.x) * 0.5; } }), { bone: 'armUR', at: [-0.010, 0.012, 0], rot: [0, 0, 0.34], mat: M.steel, color: SILVER, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, v < 0.20 ? 0.12 : 0.5], fine: y > 0 });
  b.add(plate([[-0.060, -0.040], [-0.066, 0.026], [-0.030, 0.046], [0.050, 0.030], [0.070, 0], [0.050, -0.034]], 0.018, 0.006).rotateX(-Math.PI / 2), { bone: 'chest', abs: true, at: [0.140, 0.882, -0.012], rot: [0, 0, -0.22], mat: M.gold, color: GOLD, ao: '', fine: true });
  b.add(ball(0.030, 8, 1, 0.6), { bone: 'chest', abs: true, at: [0.098, 0.838, 0.084], rot: [0, 0.6, 0], mat: M.gold, color: GOLD, ao: '' }); for (const [y, r] of [[0.735, 0.0095], [0.695, 0.0085]] as const) b.add(tube([[0.098, 0.832, 0.092], [0.050, y + 0.018, 0.142], [-0.030, y + 0.010, 0.144], [-0.112, 0.812, 0.096]], r, 4, 6), { bone: 'chest', abs: true, mat: M.gold, color: GOLD, ao: '', fine: true });
  // bolts at his right hip
  b.add(loft([{ y: -0.110, w: 0.030, f: 0.024, e: 3 }, { y: 0.030, w: 0.042, f: 0.032, e: 3 }, { y: 0.040, w: 0.036, f: 0.026, e: 3 }], { seg: 10, sub: 1, bot: true, top: true }), { bone: 'hips', abs: true, at: [-0.176, 0.520, -0.052], rot: [-0.30, -0.5, -0.16], mat: M.leather, color: BOOT, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1.02 - v] });
  for (const x of [-0.020, 0.004, 0.024]) b.add(plate([[-0.016, 0], [-0.016, 0.058], [0, 0.072], [0.016, 0.058], [0.016, 0]], 0.008, 0), { bone: 'hips', abs: true, at: [-0.176 + x * 0.8, 0.556, -0.060 + x * 0.5], rot: [-0.30, 0.4 + x * 20, -0.16], mat: M.flat, tint: true, ao: '', fine: true });
  props(b, d);
}
function build(b: FigureBuilder, d: Dims): void {
  tinnBody(b, d);
  // ---- crossbow: dark wood, grey steel, and two limbs that are wings
  const C = 'bow', wood = { bone: C, mat: M.leather, color: '#5a2c34', ao: '' } as const, st = { bone: C, mat: M.steel, color: STEEL, ao: '' } as const, g = { bone: C, mat: M.gold, color: GOLD, ao: '' } as const;
  b.add(loft([{ y: -0.250, w: 0.024, f: 0.040, b: 0.066, z: -0.022, e: 3 }, { y: -0.225, w: 0.028, f: 0.040, b: 0.066, z: -0.022, e: 3 }, { y: -0.120, w: 0.024, f: 0.032, b: 0.034, z: -0.010, e: 3 }, { y: -0.030, w: 0.032, f: 0.028, b: 0.036, e: 3 }, { y: 0.170, w: 0.034, f: 0.026, b: 0.034, e: 3 }, { y: 0.300, w: 0.032, f: 0.024, b: 0.026, e: 3 }], { seg: 8, sub: 1, top: true, bot: true }).rotateX(Math.PI / 2).rotateZ(Math.PI), wood);
  b.add(rbox(0.030, 0.050, 0.014, 0.006), { ...g, at: [0, -0.014, -0.244] }); b.add(rbox(0.037, 0.010, 0.145, 0.005), { ...st, at: [0, 0.020, 0.140] }); b.add(rbox(0.010, 0.032, 0.012, 0.004), { ...g, at: [0, -0.052, -0.060], fine: true });
  // the lock: claws of steel round a splinter of sky; it lights up when there is a bolt on the string
  for (const s of [1, -1]) b.add(tube([[s * 0.034, 0.010, -0.072], [s * 0.040, 0.044, -0.050], [s * 0.020, 0.066, -0.020]], (t) => lerp(0.012, 0.004, t), 4, 4), { ...st, fine: true }); b.add(gem(6, [[0, -0.030], [0.027, -0.006], [0.022, 0.020], [0, 0.050]]), { bone: 'gem', mat: M.crystal, color: SKY, ao: '' });
  // windlass at the side
  b.add(rod(0.026, 0.026, -0.060, 0.060, 7, 0).rotateZ(Math.PI / 2), { bone: 'crank', mat: M.steel, color: STEEL, ao: '' }); for (const s of [1, -1]) { b.add(rbox(0.008, 0.046, 0.010, 0), { fine: true, bone: 'crank', at: [s * 0.062, s * 0.030, 0], mat: M.gold, color: GOLD, ao: '' }); b.add(rod(0.012, 0.012, 0, 0.040, 5, 0).rotateZ(s * -Math.PI / 2), { bone: 'crank', at: [s * 0.062, s * 0.066, 0], mat: M.leather, color: '#5a2c34', ao: '', fine: true }); }
  // prow: a gold beak
  b.add(loft([{ y: 0, w: 0.046, f: 0.034, b: 0.038, e: 3 }, { y: 0.040, w: 0.050, f: 0.036, b: 0.040, e: 3 }, { y: 0.085, w: 0.026, f: 0.022, b: 0.034 }, { y: 0.130, w: 0, f: 0, z: -0.022 }], { seg: 8, sub: 1, bot: true }).rotateX(Math.PI / 2).rotateZ(Math.PI), { ...g, at: [0, 0.004, 0.250] });
  for (const sg of [1, -1]) {
    const lw = (x: number): number => { const t = (Math.abs(x) - 0.03) / 0.40; return t <= 0 ? 0 : Math.min(1, Math.sqrt(t) * 1.02); }, limbB = sg > 0 ? 'limbU' : 'limbL';
    b.add(tube([[0, 0.014, 0.275], [sg * 0.13, 0.014, 0.292], [sg * 0.28, 0.014, 0.232], [sg * 0.395, 0.014, 0.146], [sg * 0.455, 0.014, 0.150]], (t) => lerp(0.036, 0.013, t), 5, 9, 0.62, [0, 0, 1]), { bone: C, bone2: limbB, w: lw, mat: M.steel, color: STEEL, ao: '' });
    for (const [x, z, l, k] of [[0.115, 0.285, 0.150, 0], [0.205, 0.262, 0.165, 1], [0.290, 0.216, 0.160, 2]] as const) feather(b, [[sg * x, -0.006 - k * 0.003, z], [sg * (x + l * 0.52), -0.010 - k * 0.003, z + 0.030 - k * 0.02], [sg * (x + l * 1.15), -0.004, z - 0.045 - k * 0.030]], 0.036, [0, 1, 0], { bone: C, bone2: limbB, wt: lw, color: k === 1 ? '#b9d6f8' : SILVER, thick: 0.010, nv: 3, mat: M.flat, fine: k !== 1 });
  }
  strings(b, 0.0065, '#f2fbff'); arrow(b, 'arrow', { tint: true, len: 0.34, r: 0.0135, tip: 'bolt', vanes: 2, matShaft: M.steel, shaft: '#d5deee', size: 1.15 });
}
/** a cut stone: flat facets, n around; pts = [radius, height] from below */
export function gem(n: number, pts: readonly (readonly [number, number])[]): THREE.BufferGeometry {
  n = lodCount(n, 3);
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), E = new THREE.Vector3();
  for (let i = 0; i < n; i++) for (let j = 0; j < pts.length - 1; j++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, [r0, y0] = pts[j], [r1, y1] = pts[j + 1], k = P.length / 3, q: [number, number, number, number, number][] = [[Math.sin(a0) * r0, y0, Math.cos(a0) * r0, 0, 0], [Math.sin(a1) * r0, y0, Math.cos(a1) * r0, 1, 0], [Math.sin(a1) * r1, y1, Math.cos(a1) * r1, 1, 1], [Math.sin(a0) * r1, y1, Math.cos(a0) * r1, 0, 1]], m = (a0 + a1) / 2; A.set(Math.cos(m), 0, -Math.sin(m)); B.set(Math.sin(m) * (r1 - r0), y1 - y0, Math.cos(m) * (r1 - r0)); C.crossVectors(B, A).normalize(); if (C.dot(E.set(Math.sin(m), 0, Math.cos(m))) < 0) C.negate();
    for (const v of q) { P.push(v[0], v[1], v[2]); N.push(C.x, C.y, C.z); U.push(v[3], v[4]); } if (r0 > 1e-5) I.push(k, k + 1, k + 2); if (r1 > 1e-5) I.push(k, k + 2, k + 3); }
  return geo(P, N, U, I);
}
export function star(n: number, r: number, q: number): [number, number][] { return Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? q : r; return [Math.sin(a) * k, Math.cos(a) * k]; }); }

const g1 = track([0, 0], [0.09, 0.0], [0.32, 1, 'out'], [0.50, 1.05]), TMP = new THREE.Vector3(), up90 = track([0, 0], [0.08, -0.22, 'out'], [0.20, 1, 'back'], [0.44, 1], [0.54, -0.10, 'snap'], [0.66, 0.08, 'out'], [0.95, 0.06]);
/** the crossbow on his left hip, pointing at the sky, while the other hand is busy */
const rest = (p: Pose, k = 1): void => { p.bx = lerp(p.bx, 0.50, k); p.by = lerp(p.by, -0.46, k); p.bz = lerp(p.bz, 0.44, k); p.bp = lerp(p.bp, -1.16, k); p.bw = lerp(p.bw, 0.42, k); p.br = lerp(p.br, -0.20, k); };
/** Punch Bolt: he braces, winds it one click too far, holds, and is pushed backwards by it */
const punch: Perf = { dur: 1.0, in: 0.06, out: 0.24, wait: 0.46, run(p, t, f) {
  const w = g1(t), fire = t > 0.50 ? ring(t - 0.50, 2.4, 5.5) : 0, ar = f.arNow, up = smooth(0.22, 0.33, t); p.uy = ar; p.cy = ar - 0.5; p.ny = ar - 0.05; p.rn = 1; p.lb = 1; p.g1 = (1 - up) * w; p.dr = t < 0.50 ? Math.max(w, 0.0) * 1.12 : 0; p.ar = t < 0.50 ? 1.25 : 0; p.bx = lerp(-0.05, -0.26, up); p.by = lerp(-0.72, -0.10, up) + fire * 0.18; p.bz = lerp(0.55, 0.70, up) - fire * 0.42; p.bp = lerp(0.65, 0, up) - fire * 0.65; p.br = 0;
  p.cp = lerp(0.42, 0.22, up) - fire * 0.50; p.np = lerp(0.30, 0.10, up) - fire * 0.2; p.hy = -0.12 * smooth(0, 0.18, t); p.hz = -0.02 - Math.max(0, fire) * 0.13; p.flz += 0.19; p.frz -= 0.18; p.flw = ar * 0.4 + 0.1; p.frw = ar * 0.4 - 0.7; p.er = 0.6; f.want = t < 0.5 ? 'determined' : 'shout'; if (t > 0.50 && t < 0.58) { f.rush = 0.5; f.rushDir = ar + Math.PI; } if (f.cue(0.50)) { f.kick(-2.6); f.st.hat = 1.9; } } };
/** Anchor Bolt: straight up, and then the chain under his boot and everything up there on its way down */
const anchor: Perf = { dur: 0.95, in: 0.05, out: 0.24, wait: 0.20, run(p, t, f) {
  const k = up90(t), v = clamp01(k), w = Math.max(0, -k), ar = f.arNow * 0.5, rec = t > 0.24 ? ring(t - 0.24, 3.2, 9) : 0, haul = smooth(0.43, 0.53, t), lift = smooth(0.26, 0.38, t) * (1 - smooth(0.44, 0.50, t)), hit = t > 0.50 ? ring(t - 0.50, 2.6, 6) : 0;
  p.uy = p.cy = ar; p.ny = ar * 0.6; p.lb = p.rn = 1; p.g1 = 0; p.dr = t < 0.24 ? 1.05 : 0; p.ar = t < 0.24 ? 1.2 : 0; p.bx = lerp(-0.05, 0.44, v); p.by = lerp(-0.72, 0.86, v) - rec * 0.16 - 0.10 * w; p.bz = lerp(0.56, 0.40, v) + 0.26 * haul; p.bp = lerp(0.42, -1.50, v) + 0.25 * w; p.bw = 0; p.br = 0; p.er = 0.55; p.el = 0.55;
  p.hy = -0.10 * (1 - v) - 0.045 * v - 0.055 * haul - rec * 0.05; p.cp = lerp(0.42, -0.26, v) + 0.30 * haul + 0.10 * hit; p.np = lerp(0.18, -0.52, v) + 0.12 * haul; p.hz = 0.02 * v - 0.05 * haul;
  p.flz += 0.14 + 0.06 * lift; p.fly += 0.20 * lift; p.flp -= 0.35 * lift; p.flx += 0.03; p.frz -= 0.17; p.frw = -0.6; f.want = t < 0.24 ? 'determined' : t < 0.44 ? 'focused' : 'shout'; f.gaze = [0, v > 0.5 ? 0.9 : 0]; if (f.cue(0.24)) { f.kick(-2.2); f.st.hat = 1.1; } if (f.cue(0.50)) { f.kick(-3.0); f.st.hat = 1.7; } } };
/** On My Mark: two fingers to the lips, a whistle that carries, and there is the target */
const mark: Perf = { dur: 1.0, in: 0.06, out: 0.26, wait: 0.14, run(p, t, f) {
  const ar = f.arNow, m = smooth(0.02, 0.13, t) * (1 - smooth(0.30, 0.36, t)), b = smooth(0.15, 0.20, t) * (1 - smooth(0.28, 0.32, t)), pt = smooth(0.32, 0.43, t), over = t > 0.40 ? ring(t - 0.40, 2.5, 7) * 0.12 : 0; rest(p); p.lb = 1; p.rn = 0; p.dr = p.ar = 1; p.pr = 1; p.gr = 1;
  p.uy = ar; p.cy = ar + lerp(0.20 * m, 0.24, pt) - over; p.ny = ar * lerp(0.7, 1, pt); p.cp = -0.10 * m + 0.10 * b + 0.16 * pt; p.np = -0.10 * m + 0.04 * b - 0.02 * pt; p.cr = -0.05 * pt;
  const c = Math.sin(clamp01((t - 0.30) / 0.14) * Math.PI); p.rx = lerp(lerp(-0.55, -0.16, m), -0.78, pt) - 0.30 * c; p.ry = lerp(lerp(-0.60, 0.50, m), 0.60, pt) + 0.34 * c - over; p.rz = lerp(lerp(0.20, 0.52, m), 0.70, pt) - 0.25 * c; p.er = lerp(0.85, 0.45, pt); p.wr = 0.35 * m;
  p.hy = 0.012 * m - 0.02 * b - 0.05 * pt; p.hz = 0.05 * pt; p.flz += 0.15 * pt; p.frz -= 0.14 * pt; p.frp += 0.35 * pt; p.frw -= 0.35 * pt; f.want = m > 0.4 ? 'surprised' : 'shout'; if (b > 0.5) f.st.hat = Math.max(f.st.hat ?? 0, 0.35); if (f.cue(0.16)) f.kick(0.9); if (f.cue(0.40)) f.kick(-1.5); } };
export const tinn: HeroSpec = {
  id: 'tinn', name: 'Tinn', dims: D, weapon: W, face: FACE,
  style: { cycle: 2.10, stride: 0.48, lift: 0.17, bounce: 0.032, lean: 0.18, width: 1.0, sway: 0.7, stance: 0.096, limp: 0.35 },
  bones: [{ name: 'hat', parent: 'head', at: [0, D.neckY + 0.428, -0.010] }, { name: 'gem', parent: 'bow', at: [0, 1.046, -0.030] }, { name: 'crank', parent: 'bow', at: [0, 0.986, 0.022] }], chains: CHAINS,
  balls: [{ bone: 'chest', at: [0, 0.16, 0.0], r: 0.168 }, { bone: 'hips', at: [0, -0.04, 0], r: 0.150 }, { bone: 'legLL', at: [0, 0.05, 0], r: 0.085 }, { bone: 'legLR', at: [0, 0.05, 0], r: 0.085 }],
  build,
  idle(p, t, f) {
    // attention, more or less. The leg of brass gives him away; now and then he sets his cap straight, or clicks his heels and salutes
    p.hy -= 0.008; p.hr += 0.045; p.cr -= 0.05; p.cp -= 0.06; p.np += 0.02; p.frz += 0.05; p.bx = -0.02; p.by = -0.70; p.bz = 0.66; p.bp = -0.60; p.bw = 0.80; p.br = -0.20; p.rn = 1; p.lb = 1; p.dr = 1; p.ar = 0;
    const c = t % 11, tw = smooth(3.2, 3.5, c) * (1 - smooth(4.6, 5.0, c)); // sets his cap straight
    if (tw > 0) { const s = ring(Math.max(0, c - 3.6), 2, 4) * 0.05; rest(p, tw); p.rn = 1 - tw; p.rx = lerp(p.rx, -0.30, tw); p.ry = lerp(p.ry, 0.92 + s, tw); p.rz = lerp(p.rz, 0.66, tw); p.er = tw; p.pr = tw; p.np -= 0.10 * tw; p.nr -= 0.05 * tw; if (f.idleT > 0 && c > 3.5 && c < 3.6) f.st.hat = 0.9; f.gaze = [0, 0.9]; }
    const sal = smooth(8.1, 8.3, c) * (1 - smooth(9.5, 9.8, c)); if (sal > 0) { rest(p, sal); p.rn = Math.min(p.rn, 1 - sal); p.rx = lerp(p.rx, -0.56, sal); p.ry = lerp(p.ry, 0.78, sal); p.rz = lerp(p.rz, 0.52, sal); p.er = lerp(p.er, 1, sal); p.gr = -sal; p.wr = -0.2 * sal; p.hy += 0.018 * sal; p.cp -= 0.06 * sal; p.ny *= 1 - sal; p.frz -= 0.05 * sal; if (sal > 0.5) f.want = 'proud'; if (c > 8.28 && c < 8.31) f.kick(0.4); }
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.02 - w * 0.06; p.by = -0.50 + Math.abs(w) * 0.05; p.bz = 0.76; p.bp = -0.50 - w * 0.06; p.bw = 0.72; p.br = -0.1; p.rn = 1; p.dr = 1; p.ar = 1; },
  dash(p) { // shoulder first, the crossbow close to his chest
    p.cp = 0.80; p.hp = 0.45; p.cy = -0.62; p.ny = -0.05; p.np = -0.10; p.uy = -0.35; p.lb = p.rn = 1; p.bx = -0.06; p.by = -0.34; p.bz = 0.62; p.bp = 0.10; p.bw = 0.20; p.br = -0.35; p.dr = 1; p.ar = 1; },
  perf: {
    a: punch, b: anchor, c: mark,
    /** Hold the Line: a stamp that shakes the ground, crossbow raised, a roar that is larger than he is */
    r: { dur: 1.25, in: 0.07, out: 0.28, run(p, t, f) {
      const up = smooth(0, 0.16, t) * (1 - smooth(0.20, 0.27, t)), st = t > 0.27 ? ring(t - 0.27, 3, 7) : 0, sh = smooth(0.30, 0.42, t) * (1 - smooth(1.02, 1.2, t)), ar = f.arNow; p.uy = ar; p.cy = ar - 0.1; p.ny = ar; p.lb = 1; p.rn = 0; p.ar = 1; p.dr = 1;
      p.frz += 0.20 * up; p.fry += 0.24 * up; p.frp = -0.2 * up; p.frx -= 0.05 + 0.05 * sh; p.flx += 0.04 + 0.05 * sh; p.hy = 0.02 * up - 0.07 * (t > 0.27 ? 1 : 0) * (1 - sh * 0.3) - st * 0.03; p.cp = -0.16 * up + 0.05 - 0.24 * sh + st * 0.12; p.np = -0.20 * sh; p.bx = lerp(0.35, 0.62, sh); p.by = lerp(-0.2, 1.08, sh); p.bz = lerp(0.5, 0.25, sh); p.bp = lerp(-0.6, -1.25, sh); p.bw = 0.2; p.el = 0.9; p.rx = lerp(-0.6, -0.92, sh); p.ry = lerp(-0.7, -0.48, sh); p.rz = lerp(0.3, 0.02, sh); p.er = 0.2; p.gr = sh; p.nr = Math.sin(t * 46) * 0.022 * sh; f.want = t < 0.27 ? 'determined' : 'shout'; if (f.cue(0.27)) { f.kick(-3); f.st.hat = 1.6; } } },
    /** a salute by the book, and a smile that is not in it */
    hello: { dur: 1.7, in: 0.12, out: 0.3, run(p, t, f) { const s = smooth(0.02, 0.14, t) * (1 - smooth(1.05, 1.22, t)), g = smooth(1.1, 1.3, t); rest(p); p.rn = 0; p.dr = p.ar = 1; p.uy = p.cy = 0; p.ny *= 0.3; p.cp = -0.10 * s; p.np = -0.04 - 0.05 * s; p.nr = 0.08 * g; p.hy += 0.016 * s; p.rx = lerp(-0.62, -0.56, s); p.ry = lerp(-0.72, 0.78, s); p.rz = lerp(0.16, 0.52, s); p.er = lerp(0.4, 1, s); p.gr = -s; p.wr = -0.2 * s; p.flw = 0.12; p.frw = -0.12; f.want = s > 0.5 ? 'proud' : 'happy'; f.gaze = [0, 0.3]; if (f.cue(0.10)) { f.kick(0.8); f.st.hat = 0.7; } } },
    /** heels together, a salute held one second longer than necessary; then he forgets himself */
    victory: { dur: 9, hold: true, in: 0.12, run(p, t, f) {
      const j = Math.sin(clamp01(t / 0.30) * Math.PI), s = smooth(0.26, 0.40, t) * (1 - smooth(1.9, 2.1, t)), g = smooth(1.95, 2.25, t), b = Math.sin(f.t * 4.2) * 0.5 + 0.5; rest(p); p.lift += 0.12 * j; p.rn = 0; p.dr = p.ar = 1; p.uy = 0; p.cy = 0.16 * g; p.ny = -0.06 * g; p.cp = -0.14 * s - 0.10 * g; p.np = -0.08 * s - 0.06 * g; p.nr = 0.10 * g; p.hr = 0.03 * g; p.hy += 0.012 * s - 0.012 * b * g;
      p.rx = lerp(lerp(-0.6, -0.56, s), -0.72, g); p.ry = lerp(lerp(-0.7, 0.78, s), -0.38, g); p.rz = lerp(lerp(0.2, 0.52, s), 0.02, g); p.er = lerp(1, 0.25, g); p.gr = lerp(-s, 1, g); p.bx = lerp(p.bx, 0.58, g); p.by = lerp(p.by, 0.10 + 0.03 * b, g); p.bp = lerp(p.bp, -1.30, g); p.flw = lerp(0.12, 0.3, g); p.frw = lerp(-0.12, -0.3, g); f.want = t < 0.3 ? 'joy' : s > 0.4 ? 'proud' : 'happy'; f.gaze = [0, 0.2]; if (f.cue(0.05)) f.kick(1.8); if (f.cue(0.30)) { f.kick(-2.0); f.st.hat = 1.4; } } },
  },
  early(f, dt) {
    const S = f.st, r = f.rig, p = f.pose;
    // the cap is a loose fit
    if ((S.was ?? 0) > 0.85 && p.dr < 0.4 && f.aimW > 0.5 && !f.perf) { S.hat = 0.8; f.kick(-1.5); } S.was = p.dr; // a shot
    let y = S.hatY ?? 0, v = S.hatV ?? 0; if (S.hat) { v = S.hat; S.hat = 0; } if (f.perf?.name === 'startle') v = 1.2; for (let n = Math.ceil(dt * 240), h = dt / n; n > 0; n--) { v -= 14 * h; y += v * h; if (y < 0) { y = 0; v = Math.abs(v) > 0.4 ? -v * 0.35 : 0; } } S.hatY = y; S.hatV = v;
    const h = r.index('hat'); r.fk(h, -0.06 + y * 0.5, 0, -0.09 + y * 0.6); r.set(h, r.pos[h].addScaledVector(TMP.set(0, 1, 0).applyQuaternion(r.quat[h]), y), r.quat[h], r.scale[h]);
    // light in the lock while there is a bolt on the string; the windlass turns with it
    const on = p.ar > 0.5 ? 1 : 0; S.lit = on > (S.lit ?? 0) ? Math.min(on, (S.lit ?? 0) + dt * 8) : Math.max(on, (S.lit ?? 0) - dt * 5); const l = ease.io(S.lit); f.glow = lerp(0.62, 1.15, l); r.fk(r.index('gem'), 0, f.t * 0.9, 0, lerp(0.62, 1.18, l)); r.fk(r.index('crank'), p.dr * -7.5, 0, 0);
  },
};
