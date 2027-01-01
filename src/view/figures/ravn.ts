/**
 * Ravn — was just here. Thin and leaning, a hood with a beak, a mantle and a long coat that end in feathers, one eye that shines, three knives in each hand and a scarf that is always the last thing to leave.
 * The coat hangs from two bones of its own (`wingL`, `wingR`): it can be thrown open like a pair of wings. Knives, the gleam of the eye, the scarf and the raven are bones too (`early`).
 * Further down: what he looks like when he is not there — `Shades`, for the copies, the step through the dark and everything he leaves behind.
 */
import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, LOD, M, ball, lathe, link, loft, plate, rod, sheet, tube, type P3, type PartOpts, type Ring, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { calm, boot, hair, hand, limb, props, ribbon, type LockDef } from './parts';
import { NO_BOW, type Dims, type FigInput, type HeroFigure, type HeroSpec, type WeaponDef } from './figure';
import { ring, track, type Pose } from './pose';
import { LAYER } from '@/render/shared';
import { FX } from '../fx/common';
import { SKIN_GLSL } from './material';
import { BoneTexture } from './rig';

/** the head is drawn in the measure all heads are drawn in and then made smaller: he is a grown man, three heads and a bit */
const HS = 0.76, EYE_Y = 0.228, TOP_Y = 0.540;
const D: Dims = { hipY: 0.655, hipW: 0.056, legU: 0.288, legL: 0.276, ankleY: 0.068, waistY: 0.715, neckY: 1.010, shoulderY: 0.950, shoulderW: 0.120, armU: 0.212, armL: 0.206, eyeY: EYE_Y * HS, topY: TOP_Y * HS };
/** nothing lies on the weapon bone: the knives are in his hands. Left hand where a bow would be, so that what everybody does the same way finds it */
const W: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, 0, 0], fore: [0, 0, 0], root: [0, 0, 0.06], tip: [0, 0, 0.26] };
const COAT = '#2f3b68', DARK = '#242c54', TIP = '#4a86a0', LINING = '#3fb8a8', MINT = '#9ff2e0', GLOW = '#6ff5dc', PANTS = '#3c4672', BOOT = '#232948', SHIRT = '#5f6a98', STRAP = '#6a6796', STEEL = '#c8d6ea', BLADE = '#1c2140', HAIR = '#232540', WHITE = '#eef4ff', SKIN = '#fbe6da';
const FACE: FaceStyle = {
  eye: { x: 0.099, w: 0.057, h: 0.047, inner: -0.011, outer: 0.010, peak: 0.28, square: 2.2, lash: 0.0165, wing: [0.022, 0.014], crease: 0.011, colour: '#1a1f3c' },
  iris: { w: 0.039, h: 0.050, top: '#118a86', mid: '#3fe0c4', low: '#d2fff2', ring: '#0c4654', pupil: '#08303a' },
  brow: { y: 0.090, w: 0.047, t: 0.0135, arch: 0.011, colour: '#2a3054' }, mouth: { y: -0.104, w: 0.030, line: '#8f4a52' },
  skin: { base: SKIN, shade: '#cfa7b0', line: '#b98791', blush: '#e88f92' },
  marks(g, s) { // a feather's stroke under the eye, the shade of the hair across the brow, the ridge of the nose
    for (const k of [1, -1]) { brush(g, (t) => [k * (0.104 + 0.010 * t), -0.056 - 0.050 * t], (t) => 0.0120 * Math.sin(Math.PI * (0.12 + 0.86 * t)), '#2a3054', 14); brush(g, (t) => [k * (0.126 + 0.012 * t), -0.050 - 0.028 * t], (t) => 0.0080 * Math.sin(Math.PI * (0.12 + 0.86 * t)), '#2a3054', 12); }
    brush(g, (t) => [0.003 + 0.006 * t, -0.040 - 0.016 * t], (t) => 0.0052 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
const EDGE = new THREE.Color('#9fd8dc'), NAPE = new THREE.Color('#3f6f92'), V3 = THREE.Vector3, { sin, cos, exp, abs, pow, PI } = Math;
const H = (p: P3): P3 => [p[0] * HS, p[1] * HS + D.neckY, p[2] * HS];

// ---- surfaces everything is cut from ------------------------------------------------------------------------------
type Surf = (u: number, v: number, o: THREE.Vector3) => void;
const cr = (a: number, b: number, c: number, d: number, t: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** the hood, in head units: rings from the opening to the back of the head: y, z, half width, half height */
const HK: [number, number, number, number][] = [[0.244, 0.160, 0.258, 0.296], [0.262, 0.020, 0.274, 0.306], [0.256, -0.120, 0.262, 0.288], [0.216, -0.250, 0.196, 0.222], [0.150, -0.366, 0.100, 0.120], [0.090, -0.465, 0.002, 0.002]];
/** u 0..1 from his right cheek over the crown to the left one, v 0..1 from the edge backwards; the edge runs out into a beak over the brow and falls back along the cheeks */
const HOOD = (u: number, v: number, o: THREE.Vector3, grow = 0): void => {
  const n = HK.length - 1, q = Math.min(n - 1e-5, Math.max(0, v * n)), i = Math.floor(q), t = q - i, at = (k: number): number => cr(HK[Math.max(0, i - 1)][k], HK[i][k], HK[i + 1][k], HK[Math.min(n, i + 2)][k], t), a = (u * 2 - 1) * lerp(2.42, PI, smooth(0.02, 0.40, v)), w = Math.max(0, 1 - v), e = pow(w, 2.8), b = exp(-((a / 0.56) ** 2)), ridge = exp(-((a / 0.30) ** 2)) * 0.012 * (1 - smooth(0.15, 0.7, v)), rx = Math.max(0, at(2)) + grow, ry = Math.max(0, at(3)) + grow + ridge;
  o.set(sin(a) * rx, at(0) + cos(a) * ry - pow(w, 4.0) * 0.112 * exp(-((a / 0.50) ** 2)), at(1) + e * (0.205 * b - 0.115 * smooth(0.7, 2.2, abs(a))));
};
/** the mantle over the shoulders: u −1..1 around him (0 = behind), v from the neck down */
const MAN: Surf = (u, v, o) => { const a = u * lerp(2.45, 2.25, v), r = 0.078 + 0.204 * sin(Math.min(1, v * 1.02) * PI * 0.5), y = 1.004 - 0.030 * v - 0.262 * pow(v, 2.0) * (1 - 0.16 * abs(u)); o.set(sin(a) * r * 1.10, y, -cos(a) * r * 0.90 - 0.010 * (1 - v)); };
/** the coat below the belt: u −1..1, each half hangs by itself. Long behind, short in front */
const TAIL: Surf = (u, v, o) => { const w = abs(u), a = u * lerp(2.52, 2.12, v), L = lerp(0.640, 0.470, pow(w, 1.4)), r = lerp(0.110, 0.300, pow(Math.max(0, v), 0.78)) + 0.012 * cos(u * 15) * smooth(0.2, 1, v); o.set(sin(a) * r * 1.02, 0.745 - v * L, -cos(a) * r * 0.96 - 0.004); };
const pt = (f: Surf, u: number, v: number): P3 => { const o = new V3(); f(u, v, o); return [o.x, o.y, o.z]; };
const COLS = [0.20, 0.82], HALF = (s: number): 'L' | 'R' => (s > 0 ? 'L' : 'R');
const tail = (u: number, v: number): Skin => { const t = HALF(u), q = clamp01((abs(u) - COLS[0]) / (COLS[1] - COLS[0])), a = link('tail' + t + 'a', 3, v), b = link('tail' + t + 'b', 3, v); return v < 0.10 ? ['hips', a[0], v * 10, 'hips', b[0], v * 10, smooth(0, 1, q)] : [a[0], a[1], a[2], b[0], b[1], b[2], smooth(0, 1, q)]; };
/** the mantle goes up a little with an arm that is raised */
const mantle = (p: THREE.Vector3): Skin => ['chest', 'armU' + HALF(p.x), 0.58 * smooth(0.085, 0.215, abs(p.x))];

const SCARF: P3[] = [[0.085, 0.985, -0.105], [0.160, 0.962, -0.255], [0.226, 0.905, -0.418], [0.274, 0.815, -0.580], [0.306, 0.700, -0.730], [0.326, 0.560, -0.860]], SHORT: P3[] = [[0.030, 0.980, -0.120], [0.020, 0.915, -0.235], [0.000, 0.820, -0.330], [-0.015, 0.705, -0.395]];
const LOCK: P3[] = [[-0.205, 0.330, 0.140], [-0.248, 0.190, 0.200], [-0.246, 0.040, 0.215], [-0.226, -0.110, 0.205]];
const CHAINS: ChainDef[] = [
  ...[1, -1].flatMap((s): ChainDef[] => COLS.map((w, i): ChainDef => ({ name: 'tail' + HALF(s) + 'ab'[i], parent: 'wing' + HALF(s), pts: [pt(TAIL, s * w, 0.02), pt(TAIL, s * w, 0.36), pt(TAIL, s * w, 0.68), pt(TAIL, s * w, 1)], hz: 2.05, damp: 0.42, lag: i ? 0.060 : 0.074, max: 1.15, hang: 0.10, wave: 0.028, soft: 0.84 }))),
  { name: 'scarf', parent: 'chest', pts: SCARF, hz: 1.25, damp: 0.32, lag: 0.070, max: 0.85, hang: 0.16, wave: 0.050, soft: 0.90 },
  { name: 'short', parent: 'chest', pts: SHORT, hz: 1.60, damp: 0.30, lag: 0.070, max: 1.2, hang: 0.25, wave: 0.050, soft: 0.88 },
  { name: 'lock', parent: 'head', pts: LOCK.map(H), hz: 2.7, damp: 0.30, lag: 0.020, max: 0.50, hang: 0.15, soft: 0.90 },
];

/** one feather laid on a surface: middle u, half width in u, from v0 to v1. `up` = how far it stands off the cloth */
function feather(f: Surf, uc: number, du: number, v0: number, v1: number, o: { up?: number; grow?: number; thick?: number; single?: boolean; flip?: boolean; nv?: number; lean?: number; /** outward from this point (default: from the axis of the body) */ from?: P3; /** grows out of what it is laid on and lies this far above it from there on, like a tile on a roof; only the tip lifts (by `up`) */ tile?: number; nu?: number } = {}): THREE.BufferGeometry {
  const g = o.grow ?? 0, up = o.up ?? 0.008;
  return sheet((x, y, p) => { const k = x * 2 - 1, w = (y < 0.42 ? lerp(0.78, 1, sin((y / 0.42) * PI * 0.5)) : pow(Math.max(0, 1 - pow((y - 0.42) / 0.58, 2.1)), 0.78)) * (1 + g), v = lerp(v0, v1 + g * 0.045, y); f(uc + k * du * w + (o.lean ?? 0) * y * y, v, p); const c = o.from ?? [0, p.y, 0], x0 = p.x - c[0], y0 = p.y - c[1], z0 = p.z - c[2], r = Math.hypot(x0, y0, z0) || 1, l = (o.tile !== undefined ? -0.012 + (o.tile + 0.012) * smooth(0, 0.30, y) + up * y * y * y + 0.004 * (1 - k * k) * y : up * (0.35 + 0.65 * y) + 0.010 * (1 - k * k) * (1 - y * 0.5)) / r; p.x += x0 * l; p.y += y0 * l; p.z += z0 * l; }, o.nu ?? 2, o.nv ?? 4, { thick: o.thick ?? 0, single: o.single ?? true, flip: !o.flip });
}
const mixHex = (a: string, b: string, t: number): THREE.Color => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t));

function build(b: FigureBuilder, d: Dims): void {
  /** the coarse copy (shadow, shape behind a wall, shades): only what makes the outline */ const far = LOD.k > 2;
  // ---- head: only the front of it is ever seen
  {
    const S = 0.244, C = 0.216, e = EYE_Y, T = TOP_Y, y0 = 0.004, J = 0.050, R: Ring[] = [{ y: y0, w: 0, f: 0, b: 0, z: 0.085 }, { y: y0 + 0.010, w: J, f: 0.070, b: 0.060, z: 0.085 }, { y: lerp(y0, e, 0.26), w: lerp(J, C, 0.58), f: 0.148, b: 0.145, z: 0.045 }, { y: lerp(y0, e, 0.58), w: C * 0.960, f: 0.194, b: 0.195, z: 0.016 }, { y: e, w: C * 1.03, f: 0.211, b: 0.226, z: 0.004 }, { y: lerp(e, T, 0.36), w: S, f: 0.222, b: 0.236, z: -0.002 }, { y: lerp(e, T, 0.68), w: S * 0.86, f: 0.196, b: 0.206, z: -0.006 }, { y: lerp(e, T, 0.90), w: S * 0.52, f: 0.120, b: 0.124, z: -0.008 }, { y: T, w: 0, f: 0, b: 0, z: -0.008 }];
    b.add(calm(loft(R, { seg: 18, sub: 2 }), [0, e + 0.02, -0.02], 0.72, [1, 1.12, 1]), { bone: 'head', scale: HS, mat: M.face, color: SKIN, ao: 'head', aoMul: 0.35, uv: (p) => [Math.atan2(p.x, p.z + 0.03) * 0.235, p.y - e], keep: (p) => p.z > 0.02 && p.y < 0.36 });
  }
  // ---- hair: it falls out of the hood over one eye; one lock of it has gone white
  const K = (l: LockDef): LockDef => ({ ...l, pts: l.pts.map((p): P3 => [p[0] * HS, p[1] * HS, p[2] * HS]), w: l.w * HS }), hc: P3 = [0, (EYE_Y + 0.03) * HS, -0.01 * HS];
  const F: LockDef[] = [
    { pts: [[-0.020, 0.462, 0.110], [-0.076, 0.405, 0.218], [-0.128, 0.315, 0.262], [-0.136, 0.204, 0.258]], w: 0.066, belly: 0.55 }, { pts: [[0.000, 0.465, 0.120], [-0.034, 0.410, 0.232], [-0.072, 0.320, 0.284], [-0.070, 0.212, 0.282]], w: 0.056, belly: 0.55 },
    { pts: [[-0.080, 0.445, 0.090], [-0.164, 0.365, 0.168], [-0.206, 0.260, 0.190], [-0.204, 0.120, 0.186]], w: 0.056, belly: 0.5 }, { pts: [[-0.150, 0.410, 0.060], [-0.222, 0.320, 0.085], [-0.240, 0.200, 0.090], [-0.240, 0.060, 0.100]], w: 0.058 },
    { pts: [[0.060, 0.460, 0.105], [0.118, 0.405, 0.200], [0.158, 0.345, 0.222], [0.168, 0.276, 0.222]], w: 0.052 }, { pts: [[0.030, 0.465, 0.115], [0.064, 0.415, 0.226], [0.086, 0.360, 0.254], [0.080, 0.300, 0.262]], w: 0.044 },
    { pts: [[0.110, 0.445, 0.085], [0.186, 0.370, 0.146], [0.230, 0.270, 0.152], [0.232, 0.120, 0.146]], w: 0.056 }, { pts: [[0.150, 0.410, 0.060], [0.228, 0.320, 0.088], [0.248, 0.200, 0.090], [0.250, 0.060, 0.100]], w: 0.060 },
  ]; hair(b, F.map(K), HAIR, d, { band: 0.17, centre: hc });
  hair(b, [K({ pts: [[0.014, 0.468, 0.130], [0.014, 0.420, 0.246], [-0.008, 0.325, 0.300], [-0.022, 0.196, 0.298]], w: 0.040, th: 0.5 })], WHITE, d, { band: 0.17, centre: hc });
  hair(b, [K({ pts: LOCK, w: 0.044, root: 0.8, chain: ['lock', 3], steps: 7 })], HAIR, d, { band: 0.17, centre: hc }); b.add(lathe([[0.012, -0.022], [0.021, -0.016, 0], [0.021, 0.012, 0], [0.012, 0.018]], 7), { bone: 'lock2', at: [0, -0.070, 0], mat: M.glow, color: GLOW, ao: '' });
  // ---- the hood: a raven's head, seen from everywhere but inside
  const hs = { bone: 'head', scale: HS } as const, hood: Surf = (u, v, o) => HOOD(u, v, o);
  b.add(sheet(hood, 18, 9, { single: true, flip: true, thick: 0 }), { ...hs, mat: M.felt, color: (_p, u, v) => mixHex(COAT, DARK, smooth(0.1, 0.5, v) * 0.8 + 0.2 * abs(u * 2 - 1)).lerp(NAPE, 0.45 * smooth(0.55, 0.9, v)), ao: 'head', aoMul: 0.5 });
  b.add(sheet((u, v, o) => HOOD(u, v * 0.42, o, -0.016 - 0.030 * v), 12, 3, { single: true, thick: 0 }), { ...hs, mat: M.felt, color: (_p, u) => (abs(u - 0.5) < 0.24 ? HAIR : LINING), ao: 'head', ink: 0.4 });
  { const o = new V3(), rim = (g: number, dz: number, a: number, e: number): P3[] => { const p: P3[] = []; for (let i = 0; i <= 16; i++) { HOOD(lerp(a, e, i / 16), 0, o, g); p.push([o.x, o.y, o.z + dz]); } return p; }; b.add(tube(rim(-0.002, 0.000, 0.0, 1.0), 0.0185, 4, 20, 0.85), { ...hs, mat: M.felt, color: MINT, ao: '' }); }
  // the crest: feathers laid over the back of the hood, the tips stand off; a mark like an eye on either side
  const plume = (u: number, du: number, v0: number, v1: number, tile: number, c0: string, c1: string, nu: number): void => { b.add(feather(hood, u, du, v0, v1, { up: 0.026, tile, from: [0, 0.22, -0.12], nu, nv: 6 }), { ...hs, mat: M.felt, color: (_p, x, v) => mixHex(c0, c1, smooth(0.30, 1, v)).lerp(EDGE, abs(x - 0.5) > 0.45 || v > 0.99 ? 0.5 * smooth(0.25, 0.7, v) : 0), ao: '' }); };
  for (const [u, l, t] of [[0.270, 0.90, 0.010], [0.730, 0.90, 0.010], [0.420, 0.97, 0.016], [0.580, 0.97, 0.022]] as const) plume(u, 0.105, 0.38, l, t, DARK, TIP, 3);
  if (!far) for (const [u, l, t] of [[0.195, 0.50, 0.024], [0.805, 0.50, 0.024], [0.340, 0.60, 0.032], [0.660, 0.60, 0.032], [0.5, 0.70, 0.042]] as const) plume(u, 0.095, 0.20, l, t, COAT, '#5a7cb0', 4);
  for (const s of [1, -1]) b.add(sheet((x, y, p) => { const k = x * 2 - 1, w = pow(sin(PI * pow(y, 0.62)), 0.9) * 0.020; HOOD(0.5 + s * (0.168 + 0.050 * y + k * w), 0.085 + 0.155 * y - k * w * 0.35, p, 0.006); }, 1, 6, { single: true, flip: s > 0, thick: 0 }), { ...hs, mat: M.glow, color: GLOW, ao: '' });
  // the light in the eye leaves a mark in the air when he is quick
  b.add(lathe([[0, -0.006], [0.0130, 0.030, 0], [0.0085, 0.120, 0], [0, 0.400]], 4).rotateZ(-PI / 2), { bone: 'gleam', mat: M.glow, color: GLOW, ao: '', ink: 0 });
  // ---- the scarf: a mask over the nose, a thick turn around the neck, two ends
  b.add(loft([{ y: -0.020, w: 0.146, f: 0.138 }, { y: 0.016, w: 0.169, f: 0.172, z: 0.006 }, { y: 0.060, w: 0.181, f: 0.190, z: 0.009 }, { y: 0.106, w: 0.187, f: 0.193, z: 0.006 }, { y: 0.122, w: 0.181, f: 0.189, z: 0.004 }, { y: 0.118, w: 0.168, f: 0.172, z: 0.002 }], { seg: 18, sub: 1, warp: (p, a, v) => { const c = cos(a), k = smooth(0, 0.5, v); p.y += (0.016 * c * (c > 0 ? 1 : 0.6) - 0.010 + 0.014 * exp(-((sin(a) / 0.22) ** 2)) * (c > 0 ? 1 : 0) + 0.005 * sin(a * 3 + 1)) * k; const q = 1 + 0.026 * sin(p.y * 92 + a * 1.4) * (1 - smooth(0.75, 0.9, v)); p.x *= q; p.z *= q; } }), { bone: 'mask', abs: true, at: [0, d.neckY, 0], skin: (_u, v) => ['roll', 'mask', smooth(0, 0.24, v)], mat: M.wool, tint: true, ao: '' });
  b.add(loft([{ y: 0.940, w: 0.100, f: 0.094 }, { y: 0.958, w: 0.146, f: 0.146, z: 0.008 }, { y: 0.990, w: 0.172, f: 0.176, z: 0.010 }, { y: 1.024, w: 0.166, f: 0.168, z: 0.006 }, { y: 1.030, w: 0.064, f: 0.064 }], { seg: 16, sub: 1, warp: (p, a) => { p.y += 0.014 * sin(a + 0.6) + 0.007 * sin(a * 3); } }), { bone: 'roll', abs: true, mat: M.wool, tint: true, color: '#e6dbe4', ao: '' });
  ribbon(b, 'scarf', 5, SCARF, (t) => 0.042 + 0.046 * smooth(0, 0.8, t), { mat: M.wool, tint: true, ao: '', side: [0.55, 0.75, 0.15], cut: 0.20, nv: 11 });
  ribbon(b, 'short', 3, SHORT, (t) => 0.036 + 0.022 * t, { mat: M.wool, tint: true, color: '#e6dbe4', ao: '', side: [1, 0.25, -0.1], cut: 0.20, nv: 7 });
  // ---- body: a narrow coat, open over the shirt, two belts of knives across it
  const trunk = (p: THREE.Vector3): Skin => ['chest', 'hips', 1 - smooth(0.690, 0.775, p.y)];
  b.add(loft([{ y: 0.640, w: 0.100, f: 0.082 }, { y: 0.700, w: 0.106, f: 0.088 }, { y: 0.750, w: 0.100, f: 0.084 }, { y: 0.840, w: 0.118, f: 0.100 }, { y: 0.910, w: 0.124, f: 0.100 }, { y: 0.965, w: 0.100, f: 0.080 }, { y: 1.000, w: 0.056, f: 0.056 }], { seg: 16, sub: 1, bot: true }), { bone: 'chest', abs: true, skin: (_u, _v, p) => trunk(p), mat: M.felt, color: COAT, ao: 'body' });
  const front = (x: number, y: number): number => { const w = lerp(0.102, 0.122, smooth(0.74, 0.90, y)), f = lerp(0.086, 0.103, smooth(0.74, 0.86, y)) * (1 - 0.15 * smooth(0.92, 0.98, y)); return f * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)); };
  b.add(sheet((u, v, p) => { const y = lerp(0.968, 0.728, v), x = (u * 2 - 1) * lerp(0.064, 0.010, v); p.set(x, y, front(x, y) + 0.005); }, 2, 4, { single: true, thick: 0 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => trunk(p), mat: M.cloth, color: SHIRT, ao: '' });
  if (!far) for (const s of [1, -1]) { const at = (v: number): P3 => { const y = lerp(0.930, 0.735, v), x = s * lerp(0.100, -0.084, v); return [x, y, front(x, y) + 0.010 + (s > 0 ? 0.004 : 0)]; }; b.add(tube([at(0), at(0.3), at(0.65), at(1)], 0.0125, 4, 6, 0.42), { bone: 'chest', abs: true, skin: (_u, _v, p) => trunk(p), mat: M.leather, color: STRAP, ao: '' }); }
  b.add(plate([[0, -0.034], [0.021, 0], [0, 0.026], [-0.021, 0]], 0.014, 0.004), { bone: 'chest', abs: true, at: [0.002, 0.842, front(0, 0.842) + 0.018], rot: [-0.05, 0, 0], skin: (_u, _v, p) => trunk(p), mat: M.glow, color: GLOW, ao: '' });
  b.add(loft([{ y: 0.694, w: 0.112, f: 0.094 }, { y: 0.700, w: 0.120, f: 0.101 }, { y: 0.734, w: 0.119, f: 0.100 }, { y: 0.740, w: 0.110, f: 0.092 }], { seg: 14, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.7], mat: M.leather, color: STRAP, ao: '' }); b.add(plate([[0, -0.030], [0.030, 0], [0, 0.030], [-0.030, 0]], 0.014, 0.004), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.7], at: [0, 0.717, 0.106], mat: M.steel, color: STEEL, ao: '' });
  // ---- the mantle: two rows of feathers over a plain collar
  b.add(sheet((u, v, o) => MAN(u * 2 - 1, v * 0.80, o), 16, 4, { single: true, flip: true, thick: 0 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => mantle(p), mat: M.felt, color: DARK, ao: 'body', aoMul: 0.3 }); if (!far) b.add(sheet((u, v, o) => { MAN(u * 2 - 1, v * 0.86, o); o.y -= 0.006; }, 12, 3, { single: true, thick: 0 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => mantle(p), mat: M.felt, color: LINING, ao: '', ink: 0.5 });
  const lay = (g: THREE.BufferGeometry, c: PartOpts['color'], skin: PartOpts['skin'], bone: string, more: Partial<PartOpts> = {}): void => { b.add(g, { bone, abs: true, skin, mat: M.felt, color: c, ao: '', ...more }); };
  for (let i = 0; i < 9; i++) { const u = ((i + 0.5) / 9) * 2 - 1, l = 1.02 - 0.10 * abs(u) + (i % 2 ? 0.05 : 0); lay(feather(MAN, u, 0.150, 0.42, l, { tile: i % 2 ? 0.014 : 0.008, up: 0.016, grow: 0.18 }), LINING, (_u, _v, p) => mantle(p), 'chest'); lay(feather(MAN, u, 0.150, 0.42, l, { tile: i % 2 ? 0.018 : 0.012, up: 0.016 }), (_p, _u, v) => mixHex(DARK, TIP, smooth(0.35, 1, v)), (_u, _v, p) => mantle(p), 'chest'); }
  if (!far) for (let i = 0; i < 8; i++) { const u = (i / 7) * 1.80 - 0.90; lay(feather(MAN, u, 0.155, 0.06, 0.64 + (i % 2 ? 0.04 : 0), { tile: i % 2 ? 0.029 : 0.024, up: 0.012, nv: 4 }), (_p, _u, v) => mixHex(COAT, '#48608e', smooth(0.45, 1, v)), (_u, _v, p) => mantle(p), 'chest'); }
  // ---- the coat: two halves, each its own wing; three rows of feathers, the last one long and edged with light
  for (const s of [1, -1]) {
    const sk = (_u: number, _v: number, p: THREE.Vector3): Skin => { let w = clamp01((Math.atan2(abs(p.x), -p.z)) / 2.30); if (p.x * s < 0) w = 0; const v = clamp01((0.745 - p.y) / lerp(0.640, 0.470, pow(w, 1.4))); return tail(s * Math.max(0.01, w), v); };
    const base: Surf = (u, v, o) => TAIL(s * (u * 1.03 - 0.03), v, o), put = (g: THREE.BufferGeometry, c: PartOpts['color'], m: Partial<PartOpts> = {}): void => lay(g, c, sk, 'hips', m);
    put(sheet((u, v, o) => base(u, v * 0.80, o), 6, 6, { single: true, flip: s > 0, thick: 0 }), (_p, _u, v) => mixHex(COAT, DARK, v)); put(sheet((u, v, o) => { base(u, v * 0.84, o); const k = 1 - 0.010 / Math.hypot(o.x, o.z); o.x *= k; o.z *= k; }, 6, 5, { single: true, flip: s < 0, thick: 0 }), LINING, { ink: 0.5 });
    for (let i = 0; i < 4; i++) { const u = (i + 0.42) / 4, l = 1.03 - 0.09 * (i % 2) + (i === 0 ? 0.03 : 0); put(feather(base, u, 0.140, 0.58, l, { tile: i % 2 ? 0.010 : 0.006, up: 0.006, grow: 0.15, single: false, thick: 0.003, flip: s < 0 }), (_p, _u, v) => mixHex(LINING, MINT, smooth(0.2, 0.9, v))); put(feather(base, u, 0.140, 0.58, l, { tile: i % 2 ? 0.014 : 0.010, up: 0.006, flip: s < 0 }), (_p, _u, v) => mixHex(DARK, TIP, smooth(0.3, 1, v))); }
    if (!far) for (let i = 0; i < 4; i++) { const u = (i + 0.86) / 4.4; put(feather(base, u, 0.135, 0.36, 0.80 - 0.04 * (i % 2), { tile: i % 2 ? 0.020 : 0.016, up: 0.005, nv: 4, flip: s < 0 }), (_p, _u, v) => mixHex(DARK, '#3f5a88', smooth(0.4, 1, v))); }
    for (let i = 0; i < 4; i++) { const u = (i + 0.42) / 4.1; put(feather(base, u, 0.135, 0.12, 0.54 + 0.03 * (i % 2), { tile: i % 2 ? 0.027 : 0.023, up: 0.006, nv: 4, flip: s < 0 }), (_p, _u, v) => mixHex(COAT, '#48608e', smooth(0.45, 1, v))); }
  }
  // ---- arms, legs
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.04, 0.036], [0.05, 0.046], [0.40, 0.041], [0.55, 0.040], [0.80, 0.038]], { mat: M.felt, color: COAT, ao: '', seg: 8 });
    b.add(loft([{ y: -0.060, w: 0.040 }, { y: -0.070, w: 0.047 }, { y: -0.165, w: 0.044 }, { y: -0.176, w: 0.036 }], { seg: 9, sub: 1 }), { bone: 'armL' + t, mat: M.leather, color: s > 0 ? undefined : BOOT, tint: s > 0, ao: '' }); for (const y of [-0.066, -0.170]) b.add(new THREE.TorusGeometry(0.0455, 0.0066, 3, 8).rotateX(PI / 2), { bone: 'armL' + t, at: [0, y, 0], mat: M.felt, color: MINT, ao: '', fine: true });
    // the wing: in the frame of `plume` (x along the arm to the hand, −y trailing). Folded against the arm until the arm is thrown out
    const quill = (i: number, k: number, dz: number, y1: number, c0: string, c1: string, nu: number, top = false): void => { const q = i / 5, x0 = lerp(-0.120, 0.185, q), an = lerp(-0.16, 0.86, q * q), L = lerp(0.235, 0.430, pow(q, 0.8)) * y1, w = (0.040 - 0.004 * q) * k; b.add(sheet((u, v, p) => { const h = (u * 2 - 1) * w * (v < 0.35 ? lerp(0.55, 1, v / 0.35) : pow(Math.max(0, 1 - pow((v - 0.35) / 0.65, 2.3)), 0.72)), a = an - 0.22 * v * v, l = v * L * (k > 1 ? 1.045 : 1) - 0.012; p.set(x0 + sin(a) * l + cos(a) * h, -cos(a) * l + sin(a) * h, -s * (dz + 0.004 * i + 0.010 * (1 - (u * 2 - 1) ** 2) - 0.030 * v * v)); }, nu, 4, { single: top, thick: top ? 0 : 0.004, flip: top && s > 0 }), { bone: 'plume' + t, mat: M.felt, color: (_p, _u, v) => mixHex(c0, c1, smooth(0.30, 1, v)), ao: '' }); };
    for (let i = 0; i < 6; i++) { quill(i, 1, 0, 1, DARK, TIP, 2); if (i % 2 && !far) quill(i, 1.22, -0.009, 1, LINING, MINT, 1); } if (!far) for (let i = 0; i < 5; i++) quill(i + 0.5, 0.9, 0.016, 0.50, COAT, '#5a7cb0', 2, true);
    hand(b, s, 1.0, BOOT, M.leather, false, { tips: SKIN, tipMat: M.skin });
    limb(b, d, 'leg', s, [[-0.06, 0.054], [0.10, 0.062], [0.38, 0.050], [0.52, 0.046], [0.66, 0.044]], { mat: M.cloth, color: PANTS, ao: '', seg: 8 });
    if (s < 0) { b.add(loft([{ y: -0.096, w: 0.052 }, { y: -0.100, w: 0.0655 }, { y: -0.122, w: 0.0640 }, { y: -0.126, w: 0.050 }], { seg: 9, sub: 1 }), { bone: 'legU' + t, mat: M.leather, color: STRAP, ao: '' }); b.add(plate([[-0.011, 0.030], [0.011, 0.030], [0.017, -0.012], [0, -0.062], [-0.017, -0.012]], 0.010, 0), { bone: 'legU' + t, at: [-0.050, -0.116, 0.044], rot: [0, -0.86, 0.06], mat: M.steel, color: STEEL, ao: '', fine: true }); }
    boot(b, d, s, { color: BOOT, shaft: 0.222, w: 0.042, len: 0.160, ankle: 0.037, top: 0.0535, heel: 0, toe: 0.016, point: 0.62, soleColor: '#151933', crease: 0.8 });
    const K0 = d.legL, KX = -K0 + 0.222; b.add(new THREE.TorusGeometry(0.0535, 0.0072, 3, 9).rotateX(PI / 2), { bone: 'legL' + t, at: [0, KX, 0], mat: M.felt, color: MINT, ao: '' }); // one steel feather down each shin
    b.add(sheet((u, v, p) => { const q = u * 2 - 1, w = (v < 0.3 ? lerp(0.5, 1, v / 0.3) : pow(Math.max(0, 1 - pow((v - 0.3) / 0.7, 2)), 0.8)) * 0.72, rr = lerp(0.060, 0.043, v) + 0.007 * (1 - q * q); p.set(sin(q * w) * rr, KX + 0.036 - v * 0.168, cos(q * w) * rr + 0.002); }, 2, 5, { single: true, thick: 0 }), { bone: 'legL' + t, mat: M.steel, color: STEEL, ao: '' });
  });
  for (const t of ['L', 'R']) for (let i = 0; i < 3; i++) ravenKnife(b, 'knife' + t + i, far);
  if (!far) raven(b); props(b, d);
}
/** a raven knife: a black feather of steel with a bright edge, a ring to spin it by. Origin in the ring, the point along +Z, 0.25 long. What flies is the same as what he holds */
export function ravenKnife(b: FigureBuilder, bone: string, far = false): void {
  b.add(plate([[-0.0075, 0.050], [0.0075, 0.050], [0.0240, 0.082], [0.0205, 0.150], [0, 0.252], [-0.0205, 0.150], [-0.0240, 0.082]], 0.006, 0).rotateX(PI / 2), { bone, mat: M.glow, color: GLOW, ao: '' });
  if (!far) b.add(lathe([[0, 0.050], [0.0165, 0.084, 0], [0.0140, 0.148, 0], [0, 0.226]], 4).rotateX(PI / 2).scale(1, 0.62, 1), { bone, mat: M.enamel, color: BLADE, ao: '' });
  b.add(rod(0.0075, 0.0085, 0.010, 0.056, 5, 0).rotateX(PI / 2), { bone, mat: M.leather, color: STRAP, ao: '' }); b.add(new THREE.TorusGeometry(0.0150, 0.0050, 3, 7).rotateX(PI / 2), { bone, mat: M.steel, color: STEEL, ao: '', fine: true });
}

/** a raven the size of a raven; feet at the origin, looks along +Z */
function raven(b: FigureBuilder): void {
  const c = '#262c4c', o = { mat: M.felt, ao: '' } as const;
  b.add(loft([{ y: -0.150, w: 0.010, f: 0.006, z: 0 }, { y: -0.060, w: 0.034, f: 0.030, z: 0.004 }, { y: 0.010, w: 0.044, f: 0.042, z: 0.006 }, { y: 0.060, w: 0.030, f: 0.032, z: 0.002 }, { y: 0.082, w: 0, f: 0, b: 0 }], { seg: 8, sub: 1 }).rotateX(0.95), { ...o, bone: 'raven', at: [0, 0.072, 0], color: c });
  b.add(ball(0.034, 7, 0.95, 1.1), { ...o, bone: 'ravenH', at: [0, 0.012, 0.010], color: c }); b.add(lathe([[0, 0], [0.0155, 0.006, 0], [0.0110, 0.034, 0], [0, 0.066]], 5).rotateX(PI / 2 + 0.12), { bone: 'ravenH', at: [0, 0.010, 0.038], mat: M.horn, color: '#4b4f70', ao: '' }); for (const s of [1, -1]) b.add(plate([[0, -0.008], [0.008, 0], [0, 0.006], [-0.008, 0]], 0.004, 0), { bone: 'ravenH', at: [s * 0.030, 0.019, 0.020], rot: [0, s * 1.0, 0], mat: M.glow, color: GLOW, ao: '', ink: 0 });
  for (const s of [1, -1]) { b.add(sheet((u, v, p) => { const w = v < 0.5 ? lerp(0.030, 0.046, v * 2) : 0.046 * pow(Math.max(0, 1 - pow((v - 0.5) * 2, 2.4)), 0.7); p.set(s * v * 0.170, 0.006 * (1 - (u * 2 - 1) ** 2), (0.5 - u) * 2 * w - 0.040 * v * v); }, 2, 4, { thick: 0.008, flip: s < 0 }), { ...o, bone: s > 0 ? 'ravenL' : 'ravenR', color: (_p, _u, v) => mixHex(c, TIP, smooth(0.4, 1, v)) }); b.add(tube([[s * 0.014, 0.040, 0.004], [s * 0.016, 0.004, 0.008], [s * 0.016, 0.002, 0.026]], 0.0045, 4, 3), { bone: 'raven', mat: M.horn, color: '#4b4f70', ao: '', fine: true }); }
}

// ---- acting -------------------------------------------------------------------------------------------------------
/** what the hands hold and the coat does, asked for anew every frame by whoever is acting; `early` carries it out */
interface Act { /** knives to be seen in each hand */ r: number; l: number; /** how wide they are fanned */ fr: number; fl: number; /** turned about the forearm */ tr: number; tl: number; /** the coat thrown open, −1 wrapped … 1 a pair of wings */ open: number; /** coat swung around him */ swing: number; /** the feathers of the sleeves: 0 folded, 1 spread */ wing: number; /** the light in the eye */ eye: number; /** twirling the one knife on a finger, turns */ twirl: number; /** … and how far above the hand it is */ toss: number; /** scarf pulled down from the mouth */ bare: number; /** raven: 0 none, 1 there */ bird: number }
const REST: Act = { r: 3, l: 3, fr: 1, fl: 1, tr: 0.9, tl: -0.9, open: 0, swing: 0, wing: 0, eye: 0, twirl: 0, toss: 0, bare: 0, bird: 0 };
const acts = new WeakMap<HeroFigure, Act>(), steps = new WeakMap<HeroFigure, HeroFigure['perf']>();
const act = (f: HeroFigure): Act => { let a = acts.get(f); if (!a) acts.set(f, (a = { ...REST })); return a; };
const blend = (a: Act, k: number, o: Partial<Act>): void => { for (const n in o) { const q = n as keyof Act; a[q] = lerp(a[q], o[q]!, k); } };
const hop = (u: number): number => Math.max(0, sin(clamp01(u) * PI));

/**
 * Three ways to throw, and never the same one twice: a backhand from the far hip (right), a flick from below (left), both hands from crossed arms.
 * Everything hangs on the age of the last throw: gone at 0, the arm flies after, new knives slide out of the sleeve, wind up, gone again.
 */
function attack(p: Pose, i: FigInput, ar: number, f: HeroFigure): void {
  const T = Math.max(0.2, i.shotPeriod), t = i.shotAge, u = clamp(t / T, 0, 1.3), S = f.st, A = act(f); if (t < (S.age ?? 99) - 0.05) { S.cast = ((S.cast ?? 2) + 1) % 3; f.kick(0.8); } S.age = t;
  const idle = t > T + 0.5 && !i.hasTarget ? 1 : 0, now = S.cast ?? 0, nxt = (now + 1) % 3, wind = smooth(0.50, 0.92, u) * (1 - idle), go = 1 - smooth(0.20, 0.52, u), snap = smooth(0, 0.035, t), rec = ring(t, 3.0, 10) * snap, pl = 1 - f.mv, st = u < 0.5 ? now : nxt;
  p.uy = ar; p.up = 0.02; p.lb = p.rn = 0; p.ar = p.dr = 0; p.ny = ar; p.np = 0.02; p.nr = 0.05; p.cy = ar; p.cp += 0.14; p.er = 0.40; p.el = 0.40; p.hy -= 0.045;
  // ready: low, one shoulder forward, both claws up
  p.rx = -0.46; p.ry = -0.34; p.rz = 0.50; p.lx = 0.50; p.ly = -0.22; p.lz = 0.60; let twist = -0.22;
  if (st === 0) { // right hand: from the left hip across
    p.rx = lerp(p.rx, 0.34, wind); p.ry = lerp(p.ry, -0.34, wind); p.rz = lerp(p.rz, 0.46, wind); p.er = lerp(p.er, 0.75, wind); p.lx = lerp(p.lx, 0.62, wind); p.ly = lerp(p.ly, -0.52, wind); p.lz = lerp(p.lz, -0.30, wind); twist = lerp(twist, 0.72, wind); p.cp += 0.10 * wind;
    if (now === 0 && u < 0.5) { p.rx = lerp(p.rx, lerp(-0.18, -0.92, smooth(0.02, 0.14, t)), go); p.ry = lerp(p.ry, 0.02 + 0.08 * rec, go); p.rz = lerp(p.rz, lerp(1.0, 0.56, smooth(0.02, 0.14, t)), go); p.er = lerp(p.er, 0.55, go); twist = lerp(twist, -0.62, go); p.lx = lerp(p.lx, 0.70, go); p.ly = lerp(p.ly, -0.36, go); p.lz = lerp(p.lz, -0.50, go); p.cr += 0.10 * go; blend(A, go, { open: 0.45, wing: 0.95 }); }
  } else if (st === 1) { // left hand: from below, the whole of him behind it
    p.lx = lerp(p.lx, 0.56, wind); p.ly = lerp(p.ly, -0.66, wind); p.lz = lerp(p.lz, -0.62, wind); p.rx = lerp(p.rx, -0.34, wind); p.ry = lerp(p.ry, -0.02, wind); p.rz = lerp(p.rz, 0.72, wind); twist = lerp(twist, 0.70, wind); p.hy -= 0.05 * wind * pl;
    if (now === 1 && u < 0.5) { p.lx = lerp(p.lx, lerp(0.10, 0.02, smooth(0.02, 0.16, t)), go); p.ly = lerp(p.ly, lerp(-0.12, 0.42 + 0.10 * rec, smooth(0.0, 0.14, t)), go); p.lz = lerp(p.lz, 1.0, go); p.el = lerp(p.el, 0.3, go); twist = lerp(twist, -0.66, go); p.rx = lerp(p.rx, -0.74, go); p.ry = lerp(p.ry, -0.50, go); p.rz = lerp(p.rz, -0.42, go); p.cp += 0.06 * go; p.cr -= 0.10 * go; blend(A, go, { open: 0.45, wing: 0.95 }); }
  } else { // both: arms crossed in front of the chest, then flung wide
    p.rx = lerp(p.rx, 0.30, wind); p.ry = lerp(p.ry, 0.02, wind); p.rz = lerp(p.rz, 0.44, wind); p.lx = lerp(p.lx, -0.30, wind); p.ly = lerp(p.ly, -0.06, wind); p.lz = lerp(p.lz, 0.52, wind); p.er = lerp(p.er, 0.8, wind); p.el = lerp(p.el, 0.8, wind); twist = lerp(twist, 0, wind); p.cp += 0.20 * wind; p.np -= 0.10 * wind; blend(A, wind, { open: -0.5, wing: 0.7 });
    if (now === 2 && u < 0.5) { const w = smooth(0.01, 0.12, t); p.rx = lerp(p.rx, lerp(-0.30, -0.98, w), go); p.ry = lerp(p.ry, 0.12 + 0.08 * rec, go); p.rz = lerp(p.rz, lerp(0.95, 0.36, w), go); p.lx = lerp(p.lx, lerp(0.30, 0.98, w), go); p.ly = lerp(p.ly, 0.12 + 0.08 * rec, go); p.lz = lerp(p.lz, lerp(0.95, 0.36, w), go); twist = lerp(twist, 0, go); p.cp = lerp(p.cp, 0.30, go); blend(A, go, { open: 0.9, wing: 1 }); p.lift += 0.03 * go * pl; }
  }
  p.cy = ar + twist; p.cr -= twist * 0.10; p.hyw += twist * 0.30;
  const both = now === 2; A.r = A.l = 3; A.fr = A.fl = 1; A.tr = 1.2; A.tl = -1.2; const back = smooth(0.34, 0.50, u) * 3.2; // the hand that threw is empty until the sleeve has given it new ones
  if (now === 0 || both) A.r = t < 0.03 ? 3 : back; if (now === 1 || both) A.l = t < 0.03 ? 3 : back; if (idle) A.r = A.l = 3; S.flyR = (now === 0 || both) && t < 0.05 ? 1 : 0; S.flyL = (now === 1 || both) && t < 0.05 ? 1 : 0; A.eye = Math.max(A.eye, 0.9 * go * (1 - idle) + 0.35 * wind);
  p.gr = lerp(0.55, -0.9, A.r < 1.5 && u < 0.34 ? 1 : 0); p.gl = lerp(0.55, -0.9, A.l < 1.5 && u < 0.34 ? 1 : 0);
  p.flz += 0.12 * pl; p.frz -= 0.13 * pl; p.flx += 0.015 * pl; p.frx -= 0.02 * pl; p.frp += 0.35 * pl * (0.5 + 0.5 * go); p.hz += 0.03 * go * pl; if (t < 0.14 || wind > 0.7) f.want = 'determined'; else f.want = 'focused';
}

/** the seconds at which something happens: a he stands there / the coat is open · b the fingers snap · c the dark is down · r the three bows, one copy each / out */
export const CUES = { a: [0, 0.14], b: [0.17], c: [0.29], r: [0.14, 0.37, 0.58, 0.72] } as const;

/** a deep bow to one side, one arm across, the other thrown up behind */
const bowing = (p: Pose, k: number, to: number): void => { p.cp = lerp(p.cp, 0.78, k); p.np = lerp(p.np, 0.34, k); p.hy -= 0.045 * k; p.hz -= 0.05 * k; p.rx = lerp(-0.60, 0.10, k); p.ry = lerp(-0.40, -0.42, k); p.rz = lerp(0.30, 0.46, k); p.lx = lerp(0.60, 0.90, k); p.ly = lerp(-0.40, 0.18, k); p.lz = lerp(0.20, -0.42, k); p.flz += 0.10 * k; p.frz -= 0.10 * k; p.frp += 0.4 * k; p.uy = p.cy = to; p.ny = to; };
/** about to go through: down on one hand like a runner at the start, eyes on the place where he will be */
const poised = (p: Pose, f: HeroFigure): void => {
  const A = act(f), ar = f.arNow, b = sin(f.t * 3.1) * 0.010; p.lb = p.rn = 0; p.uy = ar; p.cy = ar + 0.30; p.ny = ar; p.cp = 0.86 + b; p.np = -0.62 - b; p.nr = 0.08; p.hy = -0.215 + b * 0.5; p.hz = 0.04; p.er = p.el = 0.5;
  p.rx = -0.16; p.ry = -0.90; p.rz = 0.50; p.lx = 0.66; p.ly = 0.20 + b; p.lz = -0.62; p.gr = 0.4; p.gl = 0.5; p.flz += 0.17; p.frz -= 0.24; p.frp += 0.85; p.flx += 0.02; p.frx -= 0.02;
  A.r = 0; A.l = 3; A.fl = 1.1; A.open = 0.30; A.wing = 0.62; A.swing = 0; A.eye = 1.1; f.want = 'focused';
};
/** a step through the dark ends here: folded up in the coat, and then the coat opens */
const arrive = (mir: 1 | -1) => (p: Pose, t: number, f: HeroFigure): void => {
  if (!f.perf) return poised(p, f); // still aiming
  const A = act(f), ar = f.arNow, up = smooth(0.05, 0.19, t), w = 1 - up, e = smooth(0.24, 0.44, t), s = mir; p.uy = ar; p.cy = ar + s * lerp(-0.9, 0.25, up); p.ny = ar; p.cp = lerp(0.92, 0.26, up); p.np = lerp(0.05, -0.12, up); p.hy = lerp(-0.235, -0.085, up); p.hz = 0; p.lb = p.rn = 0; p.er = p.el = lerp(0.9, 0.5, up); p.spin = s * lerp(-1.9, 0, smooth(0.0, 0.16, t));
  p.rx = lerp(0.24, -0.92, up) + 0.3 * e; p.ry = lerp(-0.22, 0.10, up) - 0.3 * e; p.rz = lerp(0.52, -0.42, up) + 0.5 * e; p.lx = lerp(-0.24, 0.94, up) - 0.3 * e; p.ly = lerp(-0.14, 0.16, up) - 0.3 * e; p.lz = lerp(0.56, -0.30, up) + 0.6 * e; p.flz += 0.17 * up; p.frz -= 0.19 * up; p.flx += 0.03 * up; p.frx -= 0.03 * up; p.frp += 0.7 * up; p.flz += 0.05 * w; p.frz -= 0.07 * w; p.frp += 0.6 * w;
  A.open = lerp(-1, 1.2, up) * (1 - 0.7 * e); A.wing = lerp(0.8, 1.1, up) * (1 - 0.75 * e); A.swing = -s * 0.8 * w; A.r = A.l = 3; A.fr = A.fl = lerp(0.3, 1.25, up); A.eye = smooth(0.02, 0.10, t) * (1 - 0.6 * e) * 1.3; f.want = 'determined'; if (f.cue(0.05)) f.kick(2.2); if (f.cue(0.24)) f.kick(-1.2);
};

const m0 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler(), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), s0 = new V3();
const eul = (q: THREE.Quaternion, x: number, y: number, z: number): THREE.Quaternion => q.setFromEuler(e0.set(x, y, z, 'YXZ'));
const GONE = new Set(['mask', 'roll', 'scarf0', 'scarf1', 'scarf2', 'scarf3', 'scarf4', 'short0', 'short1', 'short2']);

export const ravn: HeroSpec = {
  id: 'ravn', name: 'Ravn', dims: D, weapon: W, face: FACE, side: 0.10, grow: { head: 1, leg: 1, arm: 1 },
  style: { cycle: 2.45, stride: 0.66, lift: 0.12, bounce: 0.014, lean: 0.46, width: 0.62, sway: 0.55, stance: 0.082 },
  bones: [
    { name: 'wingL', parent: 'hips', at: [0.030, 0.740, -0.040] }, { name: 'wingR', parent: 'hips', at: [-0.030, 0.740, -0.040] }, { name: 'roll', parent: 'chest', at: [0, D.neckY, 0] }, { name: 'mask', parent: 'head', at: [0, D.neckY, 0] }, { name: 'gleam', parent: 'head', at: [0.112 * HS, D.neckY + (EYE_Y + 0.004) * HS, 0.226 * HS] },
    ...['L', 'R'].flatMap((t) => [0, 1, 2].map((i) => ({ name: 'knife' + t + i, parent: 'hand' + t, at: [(t === 'L' ? 1 : -1) * D.shoulderW, D.shoulderY - D.armU - D.armL, 0] as [number, number, number] }))),
    { name: 'plumeL', parent: 'armLL', at: [D.shoulderW, D.shoulderY - D.armU, 0] }, { name: 'plumeR', parent: 'armLR', at: [-D.shoulderW, D.shoulderY - D.armU, 0] },
    { name: 'raven', parent: 'fig', at: [0, 0, 0] }, { name: 'ravenH', parent: 'raven', at: [0, 0.128, 0.036] }, { name: 'ravenL', parent: 'raven', at: [0.030, 0.100, 0] }, { name: 'ravenR', parent: 'raven', at: [-0.030, 0.100, 0] },
  ],
  chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.16, -0.01], r: 0.140 }, { bone: 'hips', at: [0, 0.03, 0], r: 0.120 }, { bone: 'hips', at: [0, -0.08, 0], r: 0.130 }, { bone: 'legUL', at: [0, -0.16, 0], r: 0.085 }, { bone: 'legUR', at: [0, -0.16, 0], r: 0.085 }, { bone: 'legLL', at: [0, -0.05, 0], r: 0.080 }, { bone: 'legLR', at: [0, -0.05, 0], r: 0.080 }],
  build, attack,
  idle(p, t, f) {
    // all his weight on one leg, a knife going round on one finger; now and then it goes up in the air and he does not look; now and then he pulls the scarf up
    const A = act(f), b = sin(f.t * 1.9); Object.assign(A, REST, { l: 0, r: 1.4, fr: 0, twirl: f.t * 1.6, eye: 0.05 }); p.lb = p.rn = 0; p.hx += 0.046; p.hy -= 0.012; p.hr -= 0.15; p.cr += 0.20; p.nr -= 0.13; p.cp += 0.06; p.np += 0.02; p.hz -= 0.025; p.hyw += 0.14; p.cy -= 0.16; p.frx -= 0.045; p.frz += 0.095; p.frw -= 0.38; p.frp += 0.10;
    p.rx = -0.74; p.ry = -0.12 + 0.012 * b; p.rz = 0.34; p.er = 0.05; p.lx = 0.44; p.ly = -0.70 + 0.008 * b; p.lz = -0.20; p.el = 0.55; p.gr = 0.15; p.pr = 0.9; f.want = 'cool';
    const c = t % 12, up = smooth(3.4, 3.6, c) * (1 - smooth(4.9, 5.1, c)); if (up > 0) { A.toss = hop((c - 3.6) / 1.15) * 0.62; A.twirl = f.t * 1.6 + (c - 3.5) * 2.2 * up; p.ry += 0.10 * hop((c - 3.35) / 0.35) - 0.06 * hop((c - 4.65) / 0.3); p.pr = lerp(0.9, 0, up); p.gr = -0.5 * up; f.gaze = [0.8, 0.1]; p.ny = lerp(p.ny, 0.35, up); }
    const m = smooth(7.2, 7.6, c) * (1 - smooth(8.9, 9.4, c)); if (m > 0) { p.lx = lerp(p.lx, 0.14, m); p.ly = lerp(p.ly, 0.20 + 0.05 * smooth(7.9, 8.3, c), m); p.lz = lerp(p.lz, 0.62, m); p.el = lerp(p.el, 0.6, m); p.np += 0.08 * m; p.nr += 0.06 * m; A.bare = 0.5 * m * (1 - smooth(7.9, 8.3, c)); p.gl = 0.5 * m; if (c > 8.0 && c < 8.5) p.bl = 1; }
  },
  /** he runs the way a bird glides: bent forward, arms and knives trailing behind him */
  carry(p, _t, f) { const A = act(f), w = cos(p.g0 * TAU); blend(A, smooth(0.3, 0.7, f.mv), { l: 3, r: 3, fr: 0.9, fl: 0.9, tr: 1.5, tl: -1.5, open: 0.18, wing: 0.30, twirl: 0, toss: 0, bare: 0, eye: 0.35 }); p.lb = p.rn = 0; p.rx = -0.62; p.ry = -0.42 + 0.03 * w; p.rz = -0.66 + 0.06 * w; p.lx = 0.62; p.ly = -0.42 - 0.03 * w; p.lz = -0.66 - 0.06 * w; p.er = p.el = 0.5; p.cy *= 0.5; p.cp += 0.10; p.np -= 0.14; p.hy -= 0.045; p.gl = p.gr = 0.5; f.want = 'focused'; },
  /** through things instead of round them: flat as a shadow, coat and arms one pair of wings */
  dash(p, f) { const A = act(f); p.lb = p.rn = 0; p.cp = 1.22; p.hp = 0.85; p.np = -0.50; p.hy = -0.20; p.rx = -0.72; p.ry = 0.34; p.rz = -0.62; p.lx = 0.72; p.ly = 0.34; p.lz = -0.62; p.er = p.el = 0.6; p.flz = -0.46; p.fly = 0.22; p.flp = 1.4; p.frz = 0.20; p.fry = 0.06; p.frp = 0.1; blend(A, f.dashW, { l: 3, r: 3, fr: 1, fl: 1, open: 1.1, wing: 1.05, eye: 1.5, toss: 0 }); },
  perf: {
    /** Shadow Step, seen from where he arrives. Aiming: crouched, one hand on the ground, about to */
    a: { dur: 0.46, in: 0.001, out: 0.16, wait: 0.045, run: arrive(1) },
    a2: { dur: 0.46, in: 0.001, out: 0.16, run: arrive(-1) },
    /** Trade Places: he snaps his fingers, and looks pleased with himself */
    b: { dur: 0.58, in: 0.05, out: 0.18, wait: 0.12, run(p, t, f) {
      const A = act(f), ar = f.arNow, k = smooth(0, 0.10, t), sn = smooth(0.145, 0.185, t), r = ring(t - 0.17, 4.5, 9) * (t > 0.17 ? 1 : 0); p.uy = ar; p.lb = p.rn = 0; p.cy = ar + 0.34 * k - 0.12 * sn; p.ny = ar - 0.06; p.cp = -0.04 - 0.08 * sn; p.np = 0.06; p.nr = 0.14 * k; p.cr = 0.10 * k; p.hy -= 0.030; p.hx += 0.02;
      p.rx = lerp(-0.60, -0.70, sn); p.ry = lerp(0.50, 0.42, sn) - 0.05 * r; p.rz = lerp(0.34, 0.46, sn); p.er = 0.10; p.gr = lerp(0.35, 0.15, sn); p.pr = lerp(0.35, 0.95, sn); p.wr = lerp(-0.5, 0.35, sn) + 0.2 * r; p.lx = 0.72; p.ly = -0.46; p.lz = -0.30; p.el = 0.5; p.gl = 0.5; A.r = 0; A.l = 3; A.fl = 1; A.open = 0.15 + 0.85 * sn * (1 - smooth(0.34, 0.55, t)); A.wing = 0.3 + 0.5 * sn * (1 - smooth(0.34, 0.55, t)); A.eye = 1.3 * sn * (1 - smooth(0.36, 0.54, t)); p.flz += 0.05 * k; p.frz -= 0.06 * k; f.want = 'smirk'; if (f.cue(CUES.b[0])) f.kick(1.5); } },
    /** Blackout: takes hold of the sky and pulls it down like a curtain */
    c: { dur: 0.74, in: 0.06, out: 0.22, wait: 0.16, run(p, t, f) {
      const A = act(f), ar = f.arNow, up = smooth(0, 0.14, t), d = smooth(0.18, 0.31, t), e = smooth(0.50, 0.72, t); p.uy = ar; p.lb = p.rn = 0; p.cy = ar + lerp(-0.55 * up, 0.62, d) - 0.3 * e; p.ny = ar + 0.05; p.cp = lerp(-0.26 * up, 0.72, d) - 0.3 * e; p.np = lerp(-0.38 * up, -0.16, d); p.cr = lerp(0.20 * up, -0.14, d); p.lift = 0.07 * up * (1 - d); p.hy = lerp(0.015 * up, -0.185, d) + 0.10 * e; p.hyw += lerp(-0.2, 0.25, d);
      p.rx = lerp(lerp(-0.4, -0.44, up), 0.36, d); p.ry = lerp(lerp(-0.2, 1.10, up), -0.62, d); p.rz = lerp(lerp(0.4, 0.10, up), 0.52, d) + 0.34 * hop((t - 0.18) / 0.13); p.er = lerp(0.3, 0.5, d); p.gr = lerp(-0.6, 0.95, smooth(0.11, 0.16, t)); p.lx = lerp(lerp(0.5, 0.60, up), 0.92, d); p.ly = lerp(-0.45, 0.34, d); p.lz = lerp(lerp(0.2, 0.10, up), -0.44, d); p.el = 0.5; p.gl = 0.5; p.flz += 0.19 * d; p.frz -= 0.22 * d; p.frp += 0.35 * up * (1 - d) + 0.75 * d; p.flp += 0.45 * up * (1 - d);
      A.r = 0; A.l = 3; A.fl = 1.1; A.open = lerp(0.1, 1.25, d) * (1 - 0.7 * e); A.wing = lerp(0.85 * up, 1.1, d) * (1 - 0.7 * e); A.swing = 0.5 * d * (1 - e); A.eye = 1.5 * d * (1 - e); f.want = d > 0.4 ? 'determined' : 'focused'; if (f.cue(0.03)) f.kick(1.4); if (f.cue(CUES.c[0])) f.kick(-2.8); } },
    /** Four of Him: a bow to three sides, one for each that steps out of him, and then the coat flies open */
    r: { dur: 1.12, in: 0.06, out: 0.26, wait: 0.10, run(p, t, f) {
      const A = act(f), ar = f.arNow, k1 = hop((t - 0.02) / 0.26), k2 = hop((t - 0.24) / 0.26), k3 = smooth(0.46, 0.58, t) * (1 - smooth(0.66, 0.74, t)), b = Math.max(k1, k2, k3), to = track([0.10, 0], [0.18, 1.5], [0.27, 1.5], [0.36, -1.5], [0.48, -1.5], [0.58, 0])(t), o = smooth(0.70, 0.80, t), n = ring(t - 0.78, 2.4, 6) * (t > 0.78 ? 1 : 0); p.lb = p.rn = 0; p.er = p.el = 0.45; p.spin = to * 0.55; bowing(p, b, ar + to * 0.45); p.np -= 0.74 * b * (1 - smooth(0.10, 0.18, t)); if (k2 > k1 && k2 > k3) { [p.rx, p.lx] = [-p.lx, -p.rx]; [p.ry, p.ly] = [p.ly, p.ry]; [p.rz, p.lz] = [p.lz, p.rz]; }
      if (o > 0) { p.cp = lerp(p.cp, -0.20 + 0.06 * n, o); p.np = lerp(p.np, -0.06, o); p.rx = lerp(p.rx, -0.98, o); p.ry = lerp(p.ry, 0.46 - 0.05 * n, o); p.rz = lerp(p.rz, 0.04, o); p.lx = lerp(p.lx, 0.98, o); p.ly = lerp(p.ly, 0.46 - 0.05 * n, o); p.lz = lerp(p.lz, 0.04, o); p.lift = 0.13 * hop((t - 0.70) / 0.34); p.hy = lerp(p.hy, -0.03, o); p.flp += 0.8 * hop((t - 0.70) / 0.34); p.frp += 0.9 * hop((t - 0.70) / 0.34); p.frz -= 0.07 * o; p.flz += 0.06 * o; }
      A.r = A.l = 3 * Math.max(o, 0.34 * (1 - o)); A.fr = A.fl = 0.6 + 0.8 * o; A.open = lerp(0.35 * b, 1.35 + 0.1 * n, o); A.wing = lerp(0.35 + 0.35 * b, 1.15, o); A.swing = -to * 0.35; A.eye = Math.max(0.3, 1.8 * o); f.want = o > 0.3 ? 'determined' : 'cool'; if (b > 0.75 && o < 0.1 && t > 0.13) p.bl = 1; if (f.cue(CUES.r[0]) || f.cue(CUES.r[1])) f.kick(-0.9); if (f.cue(CUES.r[2])) f.kick(-1.6); if (f.cue(CUES.r[3])) f.kick(3.0); if (f.cue(1.02)) f.kick(-1.4); } },
    /** two fingers from the brow */
    hello: { dur: 1.5, in: 0.14, out: 0.3, run(p, t, f) { const A = act(f), o = smooth(0.42, 0.58, t); p.lb = p.rn = 0; p.uy = 0; p.rx = lerp(-0.36, -0.70, o); p.ry = lerp(0.58, 0.66, o); p.rz = lerp(0.48, 0.66, o); p.er = 0.75; p.pr = 1; p.gr = 0.7; p.nr = 0.16; p.np = 0.06 - 0.10 * o; p.cr = 0.08; A.r = 0; A.l = 0; A.eye = 1.1 * hop((t - 0.42) / 0.5); f.want = 'smirk'; f.gaze = [0, 0.2]; if (t > 0.5 && t < 0.9) f.wink = 2; if (f.cue(0.5)) f.kick(0.8); } },
    /** all six go up, round and come back to the hand: he has not moved his head */
    cheer: { dur: 1.4, in: 0.10, out: 0.26, run(p, t, f) { const A = act(f), k = smooth(0.06, 0.26, t) * (1 - smooth(1.05, 1.28, t)); p.lb = p.rn = 0; p.uy = p.cy = 0.18 * k; p.rx = lerp(-0.6, -0.50, k); p.ry = lerp(-0.3, 0.80, k); p.rz = 0.26; p.er = 0.5; p.lx = 0.52; p.ly = -0.60; p.lz = -0.10; p.el = 0.5; p.cp = -0.10 * k; p.np = -0.06 * k; p.nr = -0.10 * k; p.cr = -0.06 * k; A.r = 3; A.fr = 1.2; A.twirl = 0; A.toss = hop((t - 0.26) / 0.62) * 0.34; A.tr = 1.2 + 12.566 * smooth(0.26, 0.88, t); A.open = 0.6 * k; A.wing = 0.8 * k; A.eye = 1.2 * k; f.want = 'smirk'; p.lift += 0.07 * hop((t - 0.10) / 0.26); if (f.cue(0.10)) f.kick(1.8); if (f.cue(0.36)) f.kick(-1.4); if (f.cue(0.88)) f.kick(-0.9); } },
    /** holds out an arm, and somebody lands on it */
    victory: { dur: 9, hold: true, in: 0.26, run(p, t, f) {
      const A = act(f), k = smooth(0.05, 0.40, t), br = sin(f.t * 1.9) * 0.012, c = t < 9 ? t : 2 + ((t - 2) % 9), gone = c > 8.35 && c < 8.95 ? 1 : 0, land = smooth(0.92, 1.0, t) * (1 - smooth(1.1, 1.5, t)); p.lb = p.rn = 0; p.uy = p.cy = 0.16 * k; p.hx += 0.03 * k; p.hr -= 0.08 * k; p.cr = 0.10 * k; p.lx = lerp(0.5, 0.78, k); p.ly = lerp(-0.5, 0.26, k) + br - 0.10 * land; p.lz = lerp(0.2, 0.56, k); p.el = lerp(0.2, 0.15, k); p.gl = 0.2; p.pl = 0; p.rx = -0.48; p.ry = -0.66 + br; p.rz = -0.12; p.er = 0.6; p.gr = 0.6; p.ny = 0.42 * k; p.np = -0.04 * k; p.nr = -0.06 * k; f.gaze = [0.7, 0.3];
      A.r = A.l = 0; A.open = 0.2 * (1 - smooth(0.6, 1.4, t)); A.wing = 0.35 * k; A.bare = smooth(1.5, 1.9, t); A.bird = gone ? 0 : smooth(0.25, 0.32, t); A.eye = 0.9 * hop((t - 0.9) / 0.5); f.st.fly = 1 - smooth(0.25, 0.95, t); f.want = gone ? 'surprised' : t > 1.6 ? 'happy' : 'cool'; if (f.cue(0.95)) f.kick(-0.9); } },
    /** he is simply not there. The scarf is */
    defeat: { dur: 9, hold: true, in: 0.16, run(p, t, f) { const A = act(f), k = smooth(0, 0.35, t); p.lb = p.rn = 0; p.cp = 0.42 * k; p.np = 0.34 * k; p.hy -= 0.10 * k; p.rx = -0.42; p.ry = -0.86; p.rz = 0.14; p.lx = 0.42; p.ly = -0.86; p.lz = 0.14; A.r = A.l = 0; A.open = -0.9 * k; A.eye = 0.6 * hop((t - 0.25) / 0.3); f.st.away = t; f.want = 'cool'; } },
  },
  early(f, dt) {
    const A = act(f), r = f.rig, S = f.st, ix = (n: string): number => r.index(n), busy = Math.max(f.pourW, f.freeW, f.perf?.name === 'build' || f.perf?.name === 'rise' ? 1 : 0), fast = 1 - Math.exp(-42 * dt);
    if (f.dashW > 0.2) S.flyL = S.flyR = 0;
    if (f.perf !== (steps.get(f) ?? null)) { steps.set(f, f.perf); if (f.perf?.name === 'a' || f.perf?.name === 'a2') { f.frame.teleport = true; S.open = A.open; S.swing = A.swing; S.wing = clamp(A.wing, 0, 1.15); } } // he was not here a moment ago: cloth begins as it is, it has not flown in
    // the coat: each half turns about its own hip
    S.open = lerp(S.open ?? 0, A.open, 1 - Math.exp(-20 * dt)); S.swing = lerp(S.swing ?? 0, A.swing, 1 - Math.exp(-20 * dt)); const o = S.open, sw = S.swing; for (const s of [1, -1]) r.fk(ix('wing' + HALF(s)), o > 0 ? 0.42 * o : 0, sw + s * (o < 0 ? 0.30 * o : -0.10 * o), s * (o > 0 ? 1.02 * o : 0.10 * o));
    // the sleeves: feathers trail off the elbow side of the arm, down and back
    S.wing = lerp(S.wing ?? 0, clamp(A.wing, 0, 1.15), 1 - Math.exp(-(A.wing > (S.wing ?? 0) ? 30 : 11) * dt)); for (const t of ['L', 'R']) { const al = r.index('armL' + t), F = v0.set(0, -1, 0).applyQuaternion(r.quat[al]), T = v3.set(0, 0, -1).applyQuaternion(r.quat[al]); v2.set(0, -0.62, -0.78).addScaledVector(F, 0.62 * F.y + 0.78 * F.z); T.addScaledVector(v2, 1.3); T.addScaledVector(F, -T.dot(F)).normalize().negate(); v2.crossVectors(F, T); const w = S.wing, n = r.index('plume' + t); r.set(n, r.pos[al], q0.setFromRotationMatrix(m0.makeBasis(F, T, v2))); T.multiplyScalar(lerp(0.20, 1, w)).addScaledVector(F, lerp(0.30, 0, w)); v1.copy(r.pos[al]).addScaledVector(F, lerp(0.045, 0, w)); F.multiplyScalar(lerp(0.40, 1, w)); r.world[n].makeBasis(F, T, v2).setPosition(v1); }
    // knives
    for (const s of [1, -1]) {
      const t = HALF(s), L = s > 0, n = busy > 0.3 ? 0 : L ? A.l : A.r, h = r.index('hand' + t), fan = L ? A.fl : A.fr, turn = L ? A.tl : A.tr, fly = (L ? S.flyL : S.flyR) ?? 0;
      for (let i = 0; i < 3; i++) {
        const key = 'k' + t + i, one = !L && fan < 0.05 && A.r < 2, on = one ? (i === 1 ? 1 : 0) : n > i + 0.3 ? 1 : 0, k = (S[key] = lerp(S[key] ?? 0, on, on ? fast : 1 - Math.exp(-60 * dt))); const bi = ix('knife' + t + i); if (k < 0.02) { r.hide(bi); continue; }
        const g = (i - 1) * 0.42 * fan; eul(q0, 0, turn, 0); eul(q1, PI / 2 + (one ? 0 : g), 0, 0); q0.multiply(q1); v0.set(0, -0.052, 0); v1.set(0, 0, (i - 1) * 0.019).applyQuaternion(eul(q1, 0, turn, 0)); v0.add(v1); let z = 1;
        if (one) { eul(q0, PI / 2 - 0.3, 0.2, 0); q0.multiply(eul(q1, 0, A.twirl * TAU, 0)); v0.set(0, -0.100, 0.006); } else q0.multiply(eul(q1, 0, 0, PI / 2));
        q0.premultiply(r.quat[h]); v0.applyMatrix4(r.world[h]); if (A.toss > 0 && (one || !L)) { v0.y += A.toss; v0.x += 0.02 * A.toss; } if (!one) v0.addScaledVector(v2.set(0, 0, 1).applyQuaternion(q0), -0.045); if (fly) { z = 1.9; v0.addScaledVector(v2.set(0, 0, 1).applyQuaternion(q0), 0.10); }
        r.set(bi, v0, q0, s0.set(k * (fly ? 0.7 : 1), k * (fly ? 0.7 : 1), k * z));
      }
    }
    const kr = ix('knifeR1'), kl = ix('knifeL1'); if ((S.kR1 ?? 0) > 0.1) f.tipA.set(0, 0, 0.25).applyMatrix4(r.world[kr]); else f.tipA.copy(r.pos[r.index('handR')]); if ((S.kL1 ?? 0) > 0.1) f.tipB.set(0, 0, 0.25).applyMatrix4(r.world[kl]); else f.tipB.copy(r.pos[r.index('handL')]);
    // the eye, the scarf over the mouth
    S.eye = Math.max(A.eye, (S.eye ?? 0) * Math.exp(-7 * dt)); { // the light of the eye stays in the air behind it
      const i = ix('gleam'); r.fk(i); v1.copy(r.pos[i]); const P = f.pivot.matrixWorld; v0.copy(v1).applyMatrix4(P); if (S.ex === undefined || f.frame.teleport) { S.ex = v0.x; S.ey = v0.y; S.ez = v0.z; } const e = 1 - Math.exp(-dt / 0.045); S.ex += (v0.x - S.ex) * e; S.ey += (v0.y - S.ey) * e; S.ez += (v0.z - S.ez) * e; // a point that follows the eye 45 ms late: the line to it is the streak
      v2.set(S.ex, S.ey, S.ez).applyMatrix4(m0.copy(P).invert()).sub(v1); const l = v2.length(), k = clamp01((l - 0.050) / 0.09) * clamp01(S.eye * 1.4) * (f.pose.bl > 0.5 ? 0 : 1); if (k < 0.03) r.hide(i); else r.set(i, v1, q0.setFromUnitVectors(v0.set(1, 0, 0), v2.divideScalar(l)), s0.set(clamp(l * 3.4, 0.1, 1.5), k, k)); } f.glow = 0.95 + 0.55 * clamp01(S.eye) + 0.06 * sin(f.t * 2.3);
    r.fk(ix('roll')); S.bare = damp(S.bare ?? 0, A.bare, 14, dt); { const i = ix('mask'); r.fk(i, S.bare * 0.34, 0, 0); if (S.bare > 0.01) { v0.set(0, -0.085 * S.bare, 0.004 * S.bare).applyQuaternion(r.quat[i]).add(r.pos[i]); r.set(i, v0, r.quat[i]); } }
    bird(f, A, dt); A.eye = 0; A.open = A.swing = A.wing = 0; A.toss = A.twirl = A.bare = A.bird = 0;
  },
  late(f) {
    if (f.perf?.name !== 'defeat') { if (f.st.away) { f.st.away = 0; f.object.scale.setScalar(f.size); } return; }
    // folds up like a drawing seen from the side, and the scarf comes down on its own
    const t = f.st.away, r = f.rig, k = 1 - smooth(0.36, 0.48, t); if (t > 0.47) for (let i = 0; i < r.n; i++) if (!GONE.has(r.names[i])) r.hide(i); if (k > 0.01 && t <= 0.47) { f.object.scale.set(f.size * Math.max(0.02, k), f.size * (1 + 0.25 * (1 - k)), f.size); return; } f.object.scale.setScalar(f.size);
    const u = clamp01((t - 0.47) / 1.25), y = lerp(0.96, 0.035, pow(u, 1.5)), sway = sin(u * 9) * 0.16 * (1 - u), flat = smooth(0.55, 1, u); r.set(r.index('mask'), v0.set(sway, y - 0.02 * flat, 0.06 + 0.05 * u), eul(q0, 0.5 * sin(u * 7) * (1 - u) - 0.25 * flat, 0.5 * u, sway * 1.4), s0.set(1 + 0.12 * flat, lerp(1, 0.55, flat), 1 + 0.12 * flat)); r.set(r.index('roll'), v0, q0, s0);
    const lie = (name: string, n: number, side: number, len: number): void => { let x = sway + side * 0.10, z = -0.06, h = y + 0.02, a = side * 0.9; for (let i = 0; i < n; i++) { const b = ix2(r, name + i), up = (1 - flat) * (0.55 - 0.9 * sin(u * 8 - i * 0.8) * 0.4); eul(q0, 0, 0, 0); v1.set(sin(a + 0.35 * sin(i * 1.3 + u * 2)) * cos(up), sin(up), -cos(a + 0.35 * sin(i * 1.3 + u * 2)) * cos(up)).normalize(); v2.fromArray(r.rest, b * 3); const c = r.names[b + 1] === name + (i + 1) ? b + 1 : -1; if (c > 0) v0.fromArray(r.rest, c * 3).sub(v2).normalize(); else v0.subVectors(v2, s0.fromArray(r.rest, (b - 1) * 3)).normalize(); q0.setFromUnitVectors(v0, v1); eul(q1, 0, 0, 0); r.set(b, v0.set(x, Math.max(0.028 + 0.004 * i, h), z), q0); x += v1.x * len; z += v1.z * len; h += v1.y * len; } }; lie('scarf', 5, 1, 0.17); lie('short', 3, -0.7, 0.12);
  },
};
const ix2 = (r: HeroFigure['rig'], n: string): number => r.index(n);

/** the raven: nobody's pet. Comes down out of the air behind him, sits, looks about in quick turns of the head, and is gone when you look again */
function bird(f: HeroFigure, A: Act, dt: number): void {
  const r = f.rig, S = f.st, i = r.index('raven'), want = Math.max(A.bird, S.raven ?? 0); S.birdK = want > 0.5 ? 1 : 0; if (!S.birdK) { for (const n of ['raven', 'ravenH', 'ravenL', 'ravenR']) r.hide(r.index(n)); return; }
  const fly = A.bird > 0.5 ? S.fly ?? 0 : 0, t = f.t, sit = 1 - smooth(0, 0.25, fly); S.turn = (S.turn ?? 0) - dt; if (S.turn < 0) { S.turn = 0.5 + 1.3 * abs(sin(t * 7.7)); S.yaw = sin(t * 5.1) * 0.9; S.tilt = sin(t * 3.3) * 0.35; } S.yawN = damp(S.yawN ?? 0, S.yaw ?? 0, 26, dt); S.tiltN = damp(S.tiltN ?? 0, S.tilt ?? 0, 26, dt);
  if (A.bird > 0.5) { v0.set(0, -0.10, 0).applyMatrix4(r.world[r.index('armLL')]); v1.copy(v0).add(v2.set(0.55, 0.75, -1.1).multiplyScalar(pow(fly, 1.2))); v1.y += 0.048; } else v1.set(0.145, D.shoulderY - D.waistY + 0.035, -0.010).applyMatrix4(r.world[r.index('chest')]);
  eul(q0, -0.15 + 0.5 * fly + 0.06 * sin(t * 2.3) * sit, lerp(-0.5, -0.55, fly), 0); r.set(i, v1, q0, s0.setScalar(1.12)); r.fk(r.index('ravenH'), 0.1 * sin(t * 4) * sit - 0.2 * fly, S.yawN * sit, S.tiltN * sit); const w = sin(t * 30) * 0.8 * smooth(0, 0.15, fly); for (const s of [1, -1]) { const n = r.index(s > 0 ? 'ravenL' : 'ravenR'); if (sit > 0.5) r.fk(n, 0.65, s * 1.42, s * -0.30); else r.fk(n, 0, 0, s * w); }
}
/** the raven on his shoulder (menus): on or off */
export const ravenOn = (f: HeroFigure, on: boolean): void => { f.st.raven = on ? 1 : 0; };

// ---- where else he is ----------------------------------------------------------------------------------------------
/** ink, not black: the dark of his coat with the light behind it. MOMENT colours of his great ability too */
export const SHADE = { ink: '#121838', lit: '#27336b', light: MINT, glow: GLOW } as const;
const SHADE_VERT = SKIN_GLSL + /* glsl */`
attribute vec3 color; attribute vec2 aUv; attribute vec4 aMat; uniform vec4 uS[NN];
varying vec4 vS; varying vec3 vN, vP, vC; varying vec2 vF; varying float vK;
void main(){
  mat4 b = figM(gl_InstanceID); vS = uS[gl_InstanceID]; vec4 p = b * vec4(position, 1.0); vP = p.xyz; mat4 mv = modelViewMatrix * instanceMatrix; vec4 v = mv * p, c = mv * vec4(0.0, p.y, 0.0, 1.0);
  float f = vS.y; /* closes like a picture turned on its edge, and stretches */ v.x = mix(v.x, c.x, f); v.xyz += mv[1].xyz * (p.y - 0.75) * 0.45 * f * f;
  vN = (mv * vec4(mat3(b) * normal, 0.0)).xyz; vC = color; vF = aUv; vK = floor(aMat.x + 0.5); if (vS.x < 0.004) v = vec4(0.0, 0.0, 1e5, 1.0); gl_Position = projectionMatrix * v;
}`;
const SHADE_FRAG = /* glsl */`
uniform vec3 uInk, uLit, uLight, uGlow, uPlayer; uniform float uInvExp, uT;
varying vec4 vS; varying vec3 vN, vP, vC; varying vec2 vF; varying float vK;
float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
/* feathers laid over each other: 0 in the shaft, 1 at the edge; z = a number of its own */
vec2 plume(vec2 p){ vec2 q = p * vec2(7.0, 4.2); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 c = floor(q), f = fract(q) - vec2(0.5, 0.0); float w = 0.5 * pow(max(0.0, 1.0 - f.y), 0.6); return vec2(abs(f.x) / max(w, 1e-3), h1(c)); }
void main(){
  float k = vS.x, copy = vS.z, kind = mod(vK, 64.0), tint = step(63.5, vK); vec3 n = normalize(vN); float side = atan(vP.x, vP.z) * 0.32; vec2 pl = plume(vec2(side + vP.z * 0.35, vP.y - uT * (1.0 - copy) * 0.12));
  float gone = copy > 0.5 ? 1.0 - k : smoothstep(0.45, 0.0, k); if (pl.y * 0.72 + 0.28 * min(pl.x, 1.0) < gone * 1.06 - 0.03) discard; /* goes to pieces feather by feather */
  float up = smoothstep(0.40, 0.46, n.y * 0.72 + n.x * 0.34 + n.z * 0.18), rim = 1.0 - smoothstep(0.24, 0.34, abs(n.z)), mint = smoothstep(0.10, 0.20, vC.g - vC.r) * smoothstep(0.24, 0.34, vC.g);
  vec3 c = mix(uInk, uLit, up); c = mix(c, uLight * 0.24, mint * 0.8); c = mix(c, mix(uPlayer, uInk, 0.42) * (0.62 + 0.38 * up), tint);
  float glow = step(13.5, kind) * step(kind, 14.5);
  if (kind > 22.5 && kind < 23.5) { vec2 e = vec2((abs(vF.x) - 0.099) * sign(vF.x), vF.y); float a = e.x / 0.060, lid = 0.030 * (1.0 - a * a), y = e.y - e.x * sign(vF.x) * 0.12; c = mix(uInk, uLit, 0.25); glow = smoothstep(1.0, 0.8, abs(a)) * smoothstep(0.0, 0.006, lid - y) * smoothstep(0.0, 0.006, y + lid * 0.9); }
  c = mix(c, uLight * mix(1.0, 0.62, copy), rim * mix(0.95, 0.72, copy) * (1.0 - tint * 0.6)); c = mix(c, uGlow * 1.5, glow);
  c = mix(c, mix(vec3(0.045, 0.17, 0.30), uLight * 0.42, up * 0.75) , (1.0 - copy) * (1.0 - glow) * (1.0 - rim) * (1.0 - tint * 0.55)); /* one tone: a cut-out */
  float foot = smoothstep(0.02, 0.30, vP.y + 0.05 * sin(side * 21.0 + uT * 2.1) + 0.03 * sin(side * 47.0 - uT * 3.3)); /* stands in its own darkness */
  c = mix(c, uLight * 1.2, max(vS.y * vS.y, (1.0 - copy) * smoothstep(0.80, 1.0, k) * 0.55)); /* a line of light when it closes, a flash when it is left */
  float a = mix(0.50 + 0.36 * k, mix(0.45, 0.96, foot), copy); a = max(a, glow * k); gl_FragColor = vec4(c * a * uInvExp, a);
}`;
type Way = 'after' | 'copy' | 'fold';
interface Slot { way: Way; age: number; life: number; /** seconds since it was told to go, −1 = stays */ end: number; src: HeroFigure | null }
/**
 * All of him that is not him, one draw for everything: the picture a dash leaves, the line he closes into when he steps away, and the copies, which stand in a pose or do what a living figure does. Put `mesh` in the scene (world space) and call `update` after the figures.
 *   step away   shades.leave('fold'); const id = shades.leave('copy')      … later shades.end(id)
 *   four of him const id = shades.mirror(fig, matrix) ×3, `move(id, matrix)` while they walk or turn: they throw when he throws
 *   a copy that throws on its own: `mirror` a second HeroFigure(ravn, color, { low: true }) that is never in the scene, driven with a FigInput like any other
 * Times: unfolds in .12 s, goes in .30 s. Everything is solved from ages, so it looks the same at every refresh rate.
 */
export class Shades {
  readonly mesh: THREE.InstancedMesh; private bt: BoneTexture; private slots: (Slot | null)[]; private uS: { value: THREE.Vector4[] }; private uT = { value: 0 }; private next = 0;
  constructor(private f: HeroFigure, readonly max = 12) {
    this.bt = new BoneTexture(f.rig.n, max); this.slots = Array.from({ length: max }, () => null); this.uS = { value: Array.from({ length: max }, () => new THREE.Vector4()) }; const col = (c: string): { value: THREE.Color } => ({ value: new THREE.Color(c) });
    const m = new THREE.ShaderMaterial({ name: 'ravn shades', vertexShader: SHADE_VERT.replace('NN', String(max)), fragmentShader: SHADE_FRAG, uniforms: { tBones: { value: this.bt.tex }, uS: this.uS, uT: this.uT, uPlayer: f.uniforms.uPlayer, uInvExp: FX.uInvExp, uInk: col(SHADE.ink), uLit: col(SHADE.lit), uLight: col(SHADE.light), uGlow: col(SHADE.glow) }, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.mesh = new THREE.InstancedMesh(f.low ?? f.geometry, m, max); this.mesh.name = 'ravn shades'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = -12; for (let i = 0; i < max; i++) this.mesh.setMatrixAt(i, m0.identity());
  }
  /** the oldest picture makes room, never a copy that stands */
  private take(s: Slot, from: HeroFigure, at?: THREE.Matrix4): number { let k = -1; for (let n = 0; n < this.max && k < 0; n++) { const i = (this.next + n) % this.max; if (!this.slots[i]) k = i; } for (let n = 0; n < this.max && k < 0; n++) { const i = (this.next + n) % this.max; if (this.slots[i]!.way !== 'copy') k = i; } if (k < 0) k = this.next; this.next = (k + 1) % this.max; this.slots[k] = s; this.bt.copyRow(from.bones, 0, k); this.move(k, at ?? from.pivot.matrixWorld); return k; }
  /** he was here, just now, like this */
  leave(way: Way = 'after', life = way === 'fold' ? 0.12 : 0.34): number { return this.take({ way, age: 0, life, end: -1, src: null }, this.f); }
  /** somebody who does what `src` does, standing where `at` says */
  mirror(src: HeroFigure, at: THREE.Matrix4): number { return this.take({ way: 'copy', age: 0, life: 1, end: -1, src }, src, at); }
  move(id: number, at: THREE.Matrix4): void { this.mesh.setMatrixAt(id, at); this.mesh.instanceMatrix.needsUpdate = true; }
  end(id: number): void { const s = this.slots[id]; if (s && s.end < 0) s.end = 0; }
  clear(): void { this.slots.fill(null); this.mesh.visible = false; }
  update(dt: number): void {
    this.uT.value = (this.uT.value + dt) % 628.3; let any = false;
    for (let i = 0; i < this.max; i++) {
      const s = this.slots[i], u = this.uS.value[i]; if (!s) { u.x = 0; continue; } s.age += dt; if (s.end >= 0) s.end += dt; let k = 1, fold = 0;
      if (s.way === 'copy') { fold = 1 - smooth(0, 0.12, s.age); k = s.end >= 0 ? 1 - s.end / 0.30 : 1; if (s.src) this.bt.copyRow(s.src.bones, 0, i); } else if (s.way === 'fold') { fold = pow(clamp01(s.age / (s.life * 0.8)), 1.6); k = s.age < s.life ? 1 : 0; } else k = 1 - s.age / s.life;
      if (k <= 0) { this.slots[i] = null; u.x = 0; continue; } u.set(k, fold, s.way === 'after' ? 0 : 1, 0); any = true;
    }
    this.mesh.visible = any;
  }
  dispose(): void { this.bt.tex.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.removeFromParent(); this.mesh.dispose(); }
}
