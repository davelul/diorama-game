/**
 * Embla — the dragon tamer. Slight and windblown: everything about her has been leaning the same way since the dragon learnt to fly. Hair, scarf and coat-tails go to her right; on her left is the big shoulder of leather where Glo sits.
 * Coral red against dark green: the green is hers, the red is the dragon's, and the glove she points with is red too.
 *
 *   embla                       her HeroSpec. Performances: a (sends it), b (breathes with it), c (shows it how), r (up into the saddle), ride (held until stop), land, cheer, victory, startle — and attack = she points, two fingers
 *   perchOf(fig, out)           world: the pad on her shoulder and the way she faces — where Glo is at home
 *   nestOf(fig, out)            world: the top of her head — where it goes to sleep when she stands still, its tail round her neck like a scarf
 *   mount(fig, seat, k)         puts her into the saddle (k 0..1), instead of on the ground
 *   Duet                        both of them in one act, for the hero page and the lab: what the sim would say, second by second
 *   fig.st.petting 0..1         somebody sits on the pad (she scratches it under the chin in idle) · fig.st.beat  wing beats so far while she rides · fig.st.hue  petEl: the whistle shines in that colour
 */
import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, M, ball, lathe, link, loft, rod, sheet, tube, type P3, type PartOpts, type Ring, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { NO_BOW, type Dims, type HeroFigure, type HeroSpec, type PerfName, type WeaponDef } from './figure';
import { boot, hair, hand, head, limb, props, ribbon, type LockDef } from './parts';
import { ring, track, type Pose } from './pose';
import type { Glo, GloInput, Spot } from '../companions/glo';

const { sin, cos, abs, max, min, PI } = Math, V3 = THREE.Vector3;
/** surfaces are also asked a hair outside 0..1, for their normals */ const pow = (x: number, e: number): number => Math.pow(max(0, x), e);
const D: Dims = { hipY: 0.480, hipW: 0.070, legU: 0.196, legL: 0.196, ankleY: 0.075, waistY: 0.536, neckY: 0.862, shoulderY: 0.798, shoulderW: 0.118, armU: 0.176, armL: 0.182, eyeY: 0.230, topY: 0.552 };
/** no weapon: a whistle of bone on a cord. It hangs on the chain 'cord' and lies in her hand when she blows it */
const W: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, 0, 0], fore: [0, 0, 0], root: [0, 0, 0], tip: [0, 0, 0.05] };
/** palette: the slots an outfit may change */
const PAL = { main: '#2f6a52', deep: '#1f4740', wool: '#f4e6c8', woolD: '#d9bf94', hide: '#a9683a', hideD: '#6b3b2a', lining: '#e8553c', coral: '#ef6246', pants: '#d8be8e', boot: '#70402e', metal: '#e8b04a', hair: '#8e2b3c', hairD: '#5f1d30', hairL: '#c04450', singe: '#35304c', bone: '#fff1d6' };
const SKIN = '#fbd3ae';
/** seconds from the start of a performance: the dragon is sent, the breath begins, the light is swallowed, she is up */
export const CUES = { a: 0.15, b: 0.16, c: 0.34, r: 0.40 } as const;

const FACE: FaceStyle = {
  eye: { x: 0.099, w: 0.057, h: 0.055, inner: -0.006, outer: 0.010, peak: 0.16, square: 2.3, lash: 0.0145, wing: [0.018, 0.014], spikes: 1, crease: 0.010, colour: '#3a1a2c' },
  iris: { w: 0.041, h: 0.053, top: '#b04a10', mid: '#f59a1e', low: '#ffe08a', ring: '#6a2a14', pupil: '#3a1414' },
  brow: { y: 0.101, w: 0.045, t: 0.0150, arch: 0.011, colour: '#7a2434' }, mouth: { y: -0.106, w: 0.033, line: '#93392f', fang: true },
  skin: { base: SKIN, shade: '#e6a582', line: '#bd7355', blush: '#f27a62' },
  marks(g, s) {
    brush(g, (t) => [lerp(-0.235, 0.110, t), 0.085 + 0.118 * sin(PI * 0.62 * t)], (t) => 0.060 * sin(PI * (0.15 + 0.75 * t)), '#eeb795', 24); // the shade of the great sweep
    brush(g, (t) => [0.003 + 0.006 * t, -0.044 - 0.018 * t], (t) => 0.0056 * sin(PI * (0.2 + 0.7 * t)), s.line, 8); // nose
    // two small burns on the chin: that is how one learns
    for (const [x, y, r, a] of [[0.058, -0.150, 0.0150, 0.4], [0.082, -0.128, 0.0095, -0.3]] as const) { g.fillStyle = '#e88a70'; g.beginPath(); g.ellipse(x, y, r, r * 0.72, a, 0, 7); g.fill(); g.fillStyle = '#f9b79c'; g.beginPath(); g.ellipse(x - r * 0.15, y + r * 0.12, r * 0.55, r * 0.36, a, 0, 7); g.fill(); }
    // and three scratches on the cheek, from landing practice
    for (let i = 0; i < 3; i++) brush(g, (t) => [-0.118 - 0.016 * i + 0.026 * t, -0.044 - 0.006 * i - 0.030 * t], (t) => 0.0058 * sin(PI * (0.08 + 0.86 * t)), '#d9684f', 12);
  },
};

const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]], NAMES = { L: 1, R: -1 } as const;
// ---- what moves by itself. Everything is blown to her right (−X) and back
const WIND: P3[][] = [
  [[-0.180, 0.440, 0.070], [-0.300, 0.330, 0.090], [-0.395, 0.190, 0.040], [-0.500, 0.120, -0.060], [-0.620, 0.125, -0.160]],
  [[-0.170, 0.330, -0.040], [-0.285, 0.200, -0.050], [-0.365, 0.060, -0.090], [-0.460, -0.020, -0.170], [-0.565, -0.030, -0.250]],
  [[-0.060, 0.400, -0.190], [-0.160, 0.240, -0.280], [-0.270, 0.110, -0.335], [-0.390, 0.050, -0.395], [-0.500, 0.060, -0.450]],
];
const SINGE: P3[] = [[-0.110, 0.500, 0.160], [-0.215, 0.370, 0.236], [-0.285, 0.210, 0.226], [-0.318, 0.075, 0.180], [-0.380, -0.010, 0.120]];
const SIDE: P3[] = [[0.170, 0.500, 0.060], [0.248, 0.360, 0.116], [0.252, 0.190, 0.136], [0.206, 0.060, 0.160], [0.140, -0.006, 0.176]];
const SCARF: P3[][] = [[[-0.070, 0.850, -0.110], [-0.150, 0.830, -0.230], [-0.250, 0.760, -0.350], [-0.355, 0.690, -0.450], [-0.470, 0.650, -0.540]], [[-0.020, 0.845, -0.120], [-0.060, 0.780, -0.240], [-0.120, 0.680, -0.340], [-0.200, 0.580, -0.410], [-0.290, 0.500, -0.470]]];
const TAILS: P3[][] = [[[0.085, 0.540, -0.100], [0.120, 0.420, -0.170], [0.140, 0.300, -0.220], [0.150, 0.180, -0.250]], [[-0.085, 0.540, -0.100], [-0.135, 0.420, -0.170], [-0.175, 0.300, -0.220], [-0.210, 0.170, -0.255]]];
const CORD: P3[] = [[0, 0.840, 0.110], [-0.004, 0.760, 0.150], [-0.006, 0.685, 0.158]];
const CHAINS: ChainDef[] = [
  ...WIND.map((p, i): ChainDef => ({ name: 'wind' + i, parent: 'head', pts: p.slice(1).map(L), hz: [2.0, 1.8, 1.65][i], damp: 0.24, lag: 0.030, max: 0.95, hang: 0.06, wave: 0.040, soft: 0.88 })),
  { name: 'singe', parent: 'head', pts: SINGE.slice(1).map(L), hz: 2.1, damp: 0.24, lag: 0.028, max: 0.80, hang: 0.10, wave: 0.025, soft: 0.88 },
  { name: 'side', parent: 'head', pts: SIDE.slice(1).map(L), hz: 2.3, damp: 0.24, lag: 0.024, max: 0.60, hang: 0.10, wave: 0.020, soft: 0.90 },
  { name: 'top', parent: 'head', pts: [L([-0.020, 0.560, 0.010]), L([-0.110, 0.650, 0.010]), L([-0.240, 0.665, -0.030])], hz: 2.8, damp: 0.20, lag: 0.018, max: 0.60, wave: 0.030 },
  ...SCARF.map((p, i): ChainDef => ({ name: 'scarf' + 'AB'[i], parent: 'chest', pts: p, hz: i ? 1.55 : 1.30, damp: 0.30, lag: 0.070, max: 1.2, hang: 0.22, wave: 0.060, soft: 0.89 })),
  ...TAILS.map((p, i): ChainDef => ({ name: 'tail' + 'LR'[i], parent: 'hips', pts: p, hz: 1.6, damp: 0.36, lag: 0.062, max: 1.1, hang: 0.20, wave: 0.030, soft: 0.86 })),
  { name: 'cord', parent: 'chest', pts: CORD, hz: 2.2, damp: 0.16, lag: 0.016, max: 0.7, hang: 0.75 },
  { name: 'bag', parent: 'hips', pts: [[0.130, 0.515, -0.060], [0.160, 0.440, -0.070], [0.170, 0.360, -0.074]], hz: 1.9, damp: 0.18, lag: 0.016, max: 0.8, hang: 0.55 },
];
const mix = (a: string, b: string, t: number): THREE.Color => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t));
/** dark where it grows, lit by the dragon at the tips */
const red = (_p: THREE.Vector3, _u: number, v: number): THREE.Color => (v < 0.30 ? mix(PAL.hairD, PAL.hair, v / 0.30) : v > 0.80 ? mix(PAL.hair, PAL.hairL, (v - 0.80) / 0.10) : mix(PAL.hair, PAL.hair, 0));
const burnt = (_p: THREE.Vector3, _u: number, v: number): THREE.Color => (v < 0.56 ? mix(PAL.hairD, PAL.hair, v / 0.30) : v < 0.64 ? new THREE.Color('#ff8a4a') : new THREE.Color(PAL.singe));

/** the jacket: y, half width, in front, behind */
const TOR: Ring[] = [{ y: 0.468, w: 0.138, f: 0.120, b: 0.116 }, { y: 0.505, w: 0.126, f: 0.108, b: 0.106 }, { y: 0.552, w: 0.110, f: 0.096, b: 0.094 }, { y: 0.620, w: 0.118, f: 0.108, b: 0.100 }, { y: 0.700, w: 0.132, f: 0.124, b: 0.106 }, { y: 0.770, w: 0.130, f: 0.112, b: 0.104 }, { y: 0.812, w: 0.104, f: 0.086, b: 0.086 }, { y: 0.840, w: 0.064, f: 0.060 }];
/** a point on it: a = 0 in front, + toward her left, `off` outward */
function torso(y: number, a: number, off: number, o: THREE.Vector3): THREE.Vector3 { let i = 0; while (i < TOR.length - 2 && TOR[i + 1].y < y) i++; const A = TOR[i], B = TOR[i + 1], t = clamp01((y - A.y) / (B.y - A.y)), c = cos(a), dz = c > 0 ? lerp(A.f ?? A.w, B.f ?? B.w, t) : lerp(A.b ?? A.f ?? A.w, B.b ?? B.f ?? B.w, t); return o.set(sin(a) * (lerp(A.w, B.w, t) + off), y, c * (dz + off)); }
/** the big shoulder of hide: a dome broad enough to land on, and two bands that step down the arm. Everything leans outward by SLOPE */
const SLOPE = 0.26, DX = 0.202, DOME: Ring[] = [{ y: 0.752, w: 0.126, f: 0.110 }, { y: 0.786, w: 0.134, f: 0.118 }, { y: 0.828, w: 0.122, f: 0.108 }, { y: 0.862, w: 0.088, f: 0.078 }, { y: 0.876, w: 0.042, f: 0.038 }, { y: 0.878, w: 0, f: 0, b: 0 }];
const tipped = (p: THREE.Vector3): void => { p.x += DX; p.y -= SLOPE * (p.x - 0.150); };
function dome(y: number, a: number, off: number, o: THREE.Vector3): THREE.Vector3 { let i = 0; while (i < DOME.length - 2 && DOME[i + 1].y < y) i++; const A = DOME[i], B = DOME[i + 1], t = clamp01((y - A.y) / (B.y - A.y)); o.set(sin(a) * (lerp(A.w, B.w, t) + off), y + off * 0.5, cos(a) * (lerp(A.f ?? A.w, B.f ?? B.w, t) + off)); tipped(o); return o; }

function build(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: SKIN, cheek: 0.221, jaw: 0.050, chin: 0.016, neck: 0.046 });
  // ---- hair: one big movement from the parting over her left eye to the right and away
  b.add(loft([{ y: 0.080, w: 0.110, f: 0.02, b: 0.100, z: -0.105 }, { y: 0.130, w: 0.196, f: 0.05, b: 0.168, z: -0.070 }, { y: 0.240, w: 0.250, f: 0.120, b: 0.222, z: -0.026 }, { y: 0.380, w: 0.254, f: 0.160, b: 0.232, z: -0.010 }, { y: 0.490, w: 0.190, f: 0.144, b: 0.174, z: -0.004 }, { y: 0.560, w: 0.090, f: 0.070, b: 0.086, z: 0 }, { y: 0.574, w: 0, f: 0, b: 0, z: 0 }], { seg: 16, sub: 1, bot: true }), { bone: 'head', mat: M.hair, color: PAL.hair, ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.07 || p.y > 0.46, uv: (p, u) => [sin(u * 25) * 0.8, (p.y - 0.02) / 0.66], along: 0.35 });
  const c0: P3 = [0, d.eyeY + 0.03, -0.01], N = 4;
  const lock = (pts: P3[], w: number, chain?: string, o: Partial<LockDef> = {}): LockDef => ({ pts, w, th: 0.46, root: 0.74, belly: 0.36, steps: 7, seg: 6, ...(chain ? { chain: [chain, 3] as [string, number] } : {}), ...o }); void N;
  hair(b, [
    lock([[0.100, 0.556, 0.040], [-0.010, 0.535, 0.190], [-0.150, 0.438, 0.254], [-0.262, 0.345, 0.216], [-0.345, 0.325, 0.140]], 0.082), // the great sweep across the brow
    lock([[0.095, 0.560, 0.020], [-0.060, 0.560, 0.120], [-0.225, 0.462, 0.170], [-0.345, 0.390, 0.095], [-0.440, 0.395, 0.000]], 0.088),
    lock([[0.110, 0.552, 0.046], [0.066, 0.515, 0.196], [-0.010, 0.424, 0.268], [-0.080, 0.350, 0.268]], 0.056, undefined, { steps: 6 }), lock([[0.116, 0.550, 0.042], [0.136, 0.508, 0.176], [0.116, 0.420, 0.232], [0.062, 0.350, 0.262]], 0.050, undefined, { steps: 6 }),
    lock([[0.118, 0.548, 0.030], [0.196, 0.490, 0.118], [0.244, 0.390, 0.134], [0.236, 0.290, 0.150]], 0.056, undefined, { steps: 6 }),
    // over the crown and round the back, all of it leaning
    lock([[0.090, 0.562, -0.010], [-0.080, 0.592, -0.010], [-0.245, 0.500, -0.010], [-0.350, 0.400, -0.070], [-0.450, 0.380, -0.150]], 0.096), lock([[0.100, 0.556, -0.040], [-0.040, 0.560, -0.140], [-0.200, 0.450, -0.190], [-0.310, 0.340, -0.240], [-0.420, 0.310, -0.300]], 0.098),
    lock([[0.130, 0.540, -0.040], [0.120, 0.460, -0.190], [0.030, 0.310, -0.262], [-0.080, 0.170, -0.295], [-0.190, 0.090, -0.330]], 0.096), lock([[0.150, 0.520, -0.020], [0.226, 0.410, -0.110], [0.220, 0.260, -0.180], [0.140, 0.120, -0.240], [0.030, 0.030, -0.285]], 0.088), lock([[0.160, 0.510, 0.010], [0.250, 0.380, -0.010], [0.262, 0.230, -0.070], [0.220, 0.090, -0.140], [0.140, 0.000, -0.205]], 0.072),
  ], red, d, { band: 0.44 });
  hair(b, [lock(WIND[0], 0.094, 'wind0', { steps: 8 }), lock(WIND[1], 0.100, 'wind1', { steps: 8 }), lock(WIND[2], 0.098, 'wind2', { steps: 8 }), lock(SIDE, 0.048, 'side'), lock([[0.060, 0.555, 0.000], [-0.020, 0.625, 0.016], [-0.120, 0.668, 0.010], [-0.250, 0.660, -0.040]], 0.034, undefined, { chain: ['top', 2], steps: 6, seg: 5 }), lock([[0.070, 0.550, -0.040], [0.020, 0.625, -0.060], [-0.060, 0.650, -0.100], [-0.160, 0.625, -0.160]], 0.026, undefined, { chain: ['top', 2], steps: 5, seg: 5 })], red, d, { band: 0.44 });
  hair(b, [lock(SINGE, 0.058, 'singe', { steps: 9 })], burnt, d, { band: 0.44 });
  // one of Glo's first scales at her left ear
  b.add(lathe([[0.004, 0.010], [0.016, -0.008, 0], [0.019, -0.026, 0], [0, -0.056]], 5), { bone: 'head', at: [0.226, 0.150, 0.020], scale: [1, 1, 0.5], mat: M.glow, glow: 0.75, color: '#ff7a4a', ao: '' });

  // ---- jacket
  const waist = (p: THREE.Vector3): Skin => ['chest', 'hips', 1 - smooth(0.50, 0.575, p.y)], W_ = (_u: number, _v: number, p: THREE.Vector3): Skin => waist(p), leg = (p: THREE.Vector3): Skin => ['hips', p.x > 0 ? 'legUL' : 'legUR', smooth(0.48, 0.34, p.y) * 0.45 * clamp01(abs(p.x) / 0.07)];
  b.add(loft(TOR, { seg: 16, sub: 1 }), { bone: 'chest', abs: true, skin: W_, mat: M.cloth, color: PAL.main, ao: 'body', fold: 5 });
  // closed across the front: the flap that lies over the other, edged in coral
  const flap = (u: number, v: number, off: number, o: THREE.Vector3): void => { const a0 = lerp(-0.62, -0.16, pow(v, 1.5)), a1 = 1.05; torso(lerp(0.806, 0.476, v), lerp(a0, a1, u), off, o); };
  b.add(sheet((u, v, o) => flap(u, v, 0.010, o), 6, 7, { thick: 0.010, single: true }), { bone: 'chest', abs: true, skin: W_, mat: M.cloth, color: PAL.main, ao: 'body', aoMul: 0.5 });
  b.add(sheet((u, v, o) => flap(u * 0.10, v, 0.017, o), 1, 8, { thick: 0.008 }), { bone: 'chest', abs: true, skin: W_, mat: M.cloth, color: PAL.coral, ao: '' });
  // a broad belt low on the hips
  const belt = (y0: number, y1: number, off: number, o: Partial<PartOpts>): void => { const p = new V3(), g = (y: number, k: number): Ring => { const w = torso(y, PI / 2, off - k, p).x, f = torso(y, 0, off - k, p).z, bk = -torso(y, PI, off - k, p).z; return { y, w, f, b: bk }; }; b.add(loft([g(y0, 0.010), g(y0 + 0.004, 0), g(y1 - 0.004, 0), g(y1, 0.010)], { seg: 16, sub: 1 }), { bone: 'chest', abs: true, skin: W_, mat: M.leather, ao: '', ...o }); };
  belt(0.518, 0.564, 0.027, { color: PAL.hideD }); b.add(new THREE.TorusGeometry(0.027, 0.0080, 5, 12), { bone: 'chest', abs: true, skin: W_, at: [-0.030, 0.541, 0.131], rot: [0, -0.24, 0], mat: M.brass, color: PAL.metal, ao: '' }); b.add(rod(0.005, 0.005, -0.024, 0.024, 5), { bone: 'chest', abs: true, skin: W_, at: [-0.030, 0.541, 0.134], rot: [0, -0.24, 0], mat: M.brass, color: PAL.metal, ao: '', fine: true });
  // pale wool: a collar like a cloud, open in front, and a band of it round the hem
  const wool = (at: (t: number) => P3, r: (t: number) => number, bumps: number, n: number, seg = 6): THREE.BufferGeometry => tube(Array.from({ length: n + 1 }, (_, i) => at(i / n)), (t) => r(t) * (0.90 + 0.18 * pow(abs(sin(t * bumps * PI)), 0.7)), seg, Math.round(bumps * 2), 1, [0, 1, 0]);
  b.add(wool((t) => { const a = 0.34 + t * (TAU - 0.68), c = cos(a); return [sin(a) * (0.138 - 0.020 * max(0, c)), 0.846 + 0.030 * -c - 0.046 * pow(max(0, c), 1.5), c * (c > 0 ? 0.118 : 0.122) - 0.012]; }, (t) => 0.052 * pow(sin(PI * clamp01(0.10 + 0.80 * t)), 0.34), 13, 26), { bone: 'chest', abs: true, mat: M.wool, color: PAL.wool, ao: 'body', aoMul: 0.6, uv: (_p, u, v) => [u, v] });
  b.add(wool((t) => { const o = new V3(); torso(0.474, t * TAU, 0.006, o); return [o.x, o.y, o.z]; }, () => 0.0215, 15, 30, 5), { bone: 'chest', abs: true, skin: W_, mat: M.wool, color: PAL.wool, ao: '' });
  // coat-tails: green outside, coral inside, they say where the wind is
  for (const [i, s] of [[0, 1], [1, -1]] as const) {
    const ch = 'tail' + 'LR'[i], f = (u: number, v: number, o: THREE.Vector3): void => { const a = lerp(0.03, 1.98, u) * lerp(1, 0.86, v), l = 0.370 - 0.170 * pow(u, 1.3) + (s < 0 ? 0.030 : 0), r = lerp(0.116, 0.262, pow(v, 0.80)) + 0.010 * cos(u * 12) * v, lean = s < 0 ? -0.045 * v * v : -0.030 * v * v; o.set(s * sin(a) * r * 1.04 + lean, 0.486 - v * l, -cos(a) * r * 0.98); }, sk = (_u: number, v: number, p: THREE.Vector3): Skin => { const k = link(ch, 3, clamp01(v * 1.02)), q = leg(p); return [q[0], q[1], q[2] * 0.6, k[0], k[1], k[2], smooth(0, 0.16, v) * (1 - 0.62 * smooth(0.45, 1, _u))]; };
    b.add(sheet(f, 5, 6, { single: true, thick: 0, flip: s > 0 }), { bone: 'hips', abs: true, skin: sk, mat: M.cloth, color: PAL.main, ao: 'body', aoMul: 0.5, pat: 'trim', pal: 'gold', uv: (_p, u, v) => [u * 2, 1 - v] }); b.add(sheet((u, v, o) => { f(u, v, o); const r = Math.hypot(o.x, o.z); o.x -= (o.x / r) * 0.007; o.z -= (o.z / r) * 0.007; }, 5, 6, { single: true, thick: 0, flip: s < 0 }), { bone: 'hips', abs: true, skin: sk, mat: M.cloth, color: PAL.lining, ao: '' });
  }
  // the scarf in the player's colour: a roll inside the collar, two tails out behind it
  b.add(loft([{ y: 0.828, w: 0.092, f: 0.090 }, { y: 0.846, w: 0.106, f: 0.112, z: 0.004 }, { y: 0.880, w: 0.100, f: 0.104, z: 0.002 }, { y: 0.902, w: 0.080, f: 0.080, z: -0.002 }, { y: 0.906, w: 0.064, f: 0.062, z: -0.004 }], { seg: 14, sub: 1, warp: (p, a) => { p.y += 0.008 * sin(a * 2 + 0.8) - 0.014 * max(0, cos(a)); } }), { bone: 'chest', abs: true, mat: M.cloth, tint: true, ao: 'body', aoMul: 0.5, fold: 4 });
  SCARF.forEach((p, i) => ribbon(b, 'scarf' + 'AB'[i], 4, p, (t) => 0.040 + 0.040 * pow(t, 0.8), { mat: M.cloth, tint: true, color: i ? '#dcd4e4' : '#ffffff', ao: '', side: [0.86, i ? -0.30 : 0.50, 0.1], cut: 0.14, nv: 8 }));

  // ---- the shoulder where the dragon sits
  const band = (rings: Ring[], x: number, arm: number, o: Partial<PartOpts>, seg = 14): void => { b.add(loft(rings, { seg, sub: 1, warp: (p) => { tipped(p); p.x += x - DX; } }), { bone: 'pad', abs: true, skin: () => ['pad', 'armUL', arm], mat: M.felt, ao: '', ...o }); };
  band([{ y: 0.684, w: 0.082, f: 0.078 }, { y: 0.690, w: 0.098, f: 0.090 }, { y: 0.740, w: 0.118, f: 0.105 }, { y: 0.770, w: 0.120, f: 0.106 }], 0.190, 0.45, { color: mix(PAL.hide, PAL.hideD, 0.42) }); band([{ y: 0.680, w: 0.090, f: 0.084 }, { y: 0.684, w: 0.104, f: 0.096 }, { y: 0.700, w: 0.111, f: 0.102 }, { y: 0.706, w: 0.098, f: 0.090 }], 0.190, 0.45, { color: PAL.hideD });
  band(DOME, DX, 0, { color: PAL.hide }, 16); band([{ y: 0.746, w: 0.116, f: 0.102 }, { y: 0.750, w: 0.135, f: 0.119 }, { y: 0.770, w: 0.140, f: 0.124 }, { y: 0.776, w: 0.126, f: 0.112 }], DX, 0, { color: PAL.coral }, 16);
  band([{ y: 0.846, w: 0.084, f: 0.074 }, { y: 0.850, w: 0.108, f: 0.096 }, { y: 0.868, w: 0.108, f: 0.096 }, { y: 0.886, w: 0.070, f: 0.062 }, { y: 0.890, w: 0, f: 0, b: 0 }].map((r) => r), DX, 0, { mat: M.wool, color: PAL.wool }, 20); // a fleece, so that claws have something to hold
  // what claws do
  for (const [a0, y0] of [[-0.10, 0.836], [1.55, 0.832]] as const) for (let i = 0; i < 3; i++) b.add(sheet((u, v, o) => dome(y0 - 0.050 * v - 0.004 * abs(i - 1), a0 + i * 0.20 + 0.12 * v + (u * 2 - 1) * 0.046 * sin(PI * (0.05 + 0.90 * v)), 0.0035, o), 1, 4, { thick: 0.001, single: true }), { bone: 'pad', abs: true, ao: '', mat: M.flat, color: '#54291f', ink: 0.3, fine: true });
  for (const s of [1, -1]) { const P = ([[0.800, 0.70, 0.016], [0.740, 0.20, 0.022], [0.660, -0.55, 0.018], [0.590, -1.25, 0.018], [0.552, -1.75, 0.020]] as const).map(([y, a, k]): P3 => { const o = torso(y, s > 0 ? a : PI - a, k, new V3()); return [o.x, o.y, o.z]; }); b.add(tube(P, 0.0175, 4, 10, 0.34, [0, 0, s]), { bone: 'chest', abs: true, skin: W_, mat: M.leather, color: PAL.hideD, ao: '' }); } // the strap that carries it

  // ---- arms: her left in hide up to the shoulder, her right in green with a red glove
  limb(b, d, 'arm', 1, [[-0.04, 0.044], [0.08, 0.060], [0.30, 0.056], [0.48, 0.050], [0.62, 0.050], [0.80, 0.044]], { mat: M.felt, color: mix(PAL.hide, PAL.hideD, 0.36), ao: '', seg: 10 });
  limb(b, d, 'arm', -1, [[-0.06, 0.036], [0.05, 0.058], [0.24, 0.060], [0.46, 0.053], [0.62, 0.052], [0.82, 0.048], [0.86, 0.036]], { mat: M.cloth, color: PAL.main, ao: '', seg: 10 });
  { // the gauntlet: wide at the elbow, two straps
    b.add(loft([{ y: -0.170, w: 0.042 }, { y: -0.150, w: 0.046 }, { y: -0.080, w: 0.062 }, { y: -0.018, w: 0.082, z: 0.004 }, { y: -0.008, w: 0.078, z: 0.004 }], { seg: 12, sub: 1, wall: 0.010, warp: (p, a, v) => { p.y += 0.022 * v * cos(a + 1.2); } }), { bone: 'armLL', mat: M.felt, color: PAL.hide, ao: '' });
    for (const [y, r] of [[-0.140, 0.0515], [-0.092, 0.0630]] as const) b.add(lathe([[r - 0.008, y - 0.010], [r + 0.003, y - 0.008, 0], [r + 0.005, y + 0.008, 0], [r - 0.006, y + 0.010]], 10), { bone: 'armLL', mat: M.felt, color: PAL.hideD, ao: '', fine: true });
    b.add(loft([{ y: -0.032, w: 0.074, z: 0.004 }, { y: -0.030, w: 0.084, z: 0.004 }, { y: -0.010, w: 0.089, z: 0.004 }, { y: -0.004, w: 0.080, z: 0.004 }], { seg: 12, sub: 1, warp: (p, a) => { p.y += 0.022 * cos(a + 1.2); } }), { bone: 'armLL', mat: M.felt, color: PAL.coral, ao: '' }); hand(b, 1, 1.18, PAL.hide, M.felt);
    b.add(wool((t) => [sin(t * TAU) * 0.048, -0.150, cos(t * TAU) * 0.048], () => 0.0220, 8, 16, 5), { bone: 'armLR', mat: M.wool, color: PAL.wool, ao: '' }); hand(b, -1, 1.12, PAL.coral, M.felt, false, { tips: SKIN });
  }
  // ---- legs
  b.both((s, t) => {
    limb(b, d, 'leg', s, [[-0.06, 0.058], [0.06, 0.078], [0.26, 0.078], [0.44, 0.060], [0.56, 0.054], [0.72, 0.042]], { mat: M.cloth, color: PAL.pants, ao: '', seg: 10, fold: 3 });
    boot(b, d, s, { color: PAL.boot, shaft: 0.158, w: 0.048, len: 0.150, ankle: 0.043, top: 0.060, heel: 0.026, toe: 0.014, point: 0.32, crease: 0.9, cuff: { h: 0.042, color: PAL.hideD, out: 0.012, mat: M.felt }, soleColor: '#3a2026' });
    const K = d.legL, at = (q: number): number => -K + 0.020 + q * 0.118; // laces, red
    for (const e of [1, -1]) b.add(tube(Array.from({ length: 6 }, (_, i): P3 => [(i % 2 ? 1 : -1) * e * 0.020, at(i / 5), 0.046 + 0.012 * (i / 5)]), 0.0056, 3, 5), { bone: 'legL' + t, mat: M.flat, color: PAL.coral, ao: '', fine: e < 0, ink: 0.5 });
    if (s < 0) b.add(loft([{ y: 0.024, w: 0.060, f: 0.066 }, { y: 0.028, w: 0.066, f: 0.073 }, { y: 0.046, w: 0.068, f: 0.074 }, { y: 0.050, w: 0.060, f: 0.066 }], { seg: 10, sub: 1 }), { bone: 'legUR', at: [0, -0.130, 0], mat: M.leather, color: PAL.hideD, ao: '', fine: true });
  });
  // ---- at the belt: a horn, and dried fish for somebody
  b.add(tube([[-0.136, 0.540, 0.010], [-0.182, 0.474, 0.026], [-0.196, 0.392, 0.014], [-0.174, 0.326, -0.022], [-0.140, 0.290, -0.060]], (t) => lerp(0.040, 0.009, pow(t, 0.75)), 7, 7), { bone: 'hips', abs: true, skin: (_u, _v, p) => leg(p), mat: M.horn, color: (_p, _u, v) => mix('#e2b077', '#7a4630', smooth(0.20, 0.90, v)), ao: '' }); for (const [x, y, z, r, a] of [[-0.140, 0.533, 0.012, 0.040, -0.62], [-0.192, 0.440, 0.022, 0.031, -0.20]] as const) b.add(lathe([[r - 0.006, -0.010], [r + 0.004, -0.008, 0], [r + 0.004, 0.008, 0], [r - 0.006, 0.010]], 8), { bone: 'hips', abs: true, at: [x, y, z], rot: [0.1, 0, a], mat: M.brass, color: PAL.metal, ao: '' });
  b.add(loft([{ y: 0.372, w: 0 }, { y: 0.378, w: 0.034, f: 0.030 }, { y: 0.415, w: 0.050, f: 0.043 }, { y: 0.462, w: 0.042, f: 0.036 }, { y: 0.476, w: 0.028, f: 0.024 }, { y: 0.494, w: 0.038, f: 0.032 }].map((q) => ({ ...q, x: 0.160, z: -0.070 })), { seg: 9, sub: 1 }), { bone: 'bag0', abs: true, skin: (_u, _v, p) => link('bag', 2, clamp01((0.515 - p.y) / 0.155)), mat: M.leather, color: PAL.hide, ao: '' });
  for (const [x, r, k] of [[0.006, -0.20, 1], [0.026, 0.30, 0.85]] as const) b.add(sheet((u, v, o) => { const q = u * 2 - 1, w = v < 0.55 ? 0.012 : lerp(0.010, 0.036, (v - 0.55) / 0.45); o.set(q * w, v * 0.082 - (v > 0.9 ? (1 - abs(q)) * 0.022 : 0), 0); }, 2, 4, { thick: 0.007 }), { bone: 'bag0', abs: true, at: [0.150 + x, 0.484, -0.070], rot: [0, 0.9, r], scale: k, mat: M.flat, color: (_p, _u, v) => (v > 0.55 ? '#5fa7c4' : '#a9d3de'), ao: '', skin: (_u, _v, p) => link('bag', 2, clamp01((0.515 - p.y) / 0.155)) });

  // ---- the whistle, on its cord
  for (const s of [1, -1]) b.add(tube([[s * 0.060, 0.846, 0.112], [s * 0.036, 0.780, 0.142], [s * 0.004, 0.702, 0.158]], 0.0052, 4, 5), { bone: 'chest', abs: true, skin: (_u, v) => { const k = link('cord', 2, v); return ['chest', 'chest', 0, k[0], k[1], k[2], smooth(0, 0.3, v)]; }, mat: M.flat, color: PAL.hideD, ao: '', ink: 0.5 });
  b.add(tube([[0, 0.022, 0], [0, -0.020, 0.002], [0, -0.066, 0.012]], (t) => lerp(0.0145, 0.0185, sin(t * PI)) * (t > 0.97 ? 0.5 : 1), 7, 5), { bone: 'bow', mat: M.horn, color: PAL.bone, ao: '' }); b.add(ball(0.0100, 6), { bone: 'bow', at: [0, -0.018, 0.0140], mat: M.glow, glow: 1, color: '#ff9a4a', ao: '' });
  props(b, d);
}

// ------------------------------------------------------------------------------------------------ how she moves
/** neither hand holds anything */ const free = (p: Pose): void => { p.lb = p.rn = 0; p.ar = p.dr = 0; };
/** breath of the thing on her shoulder: where the pad is pushed */ const V = new V3(), Qt = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new V3(1, 1, 1);
const snap = track([0, 0], [0.05, -1, 'out'], [0.11, 1.12, 'in'], [0.20, 1, 'out'], [0.50, 0.86]);
const fling = track([0, 0], [0.10, -1, 'out'], [0.16, 1.25, 'in'], [0.30, 1, 'out'], [0.52, 0.9]);
const lungs = track([0, 0], [0.14, -1, 'out'], [0.21, 1.15, 'in'], [0.34, 1, 'out'], [0.86, 0.92], [1.0, 0]);
const scratch = (t: number): number => { const q = t % 11; return smooth(2.0, 2.5, q) * (1 - smooth(3.7, 4.2, q)); }, gaze = (t: number): number => { const q = (t + 4) % 9; return smooth(0.4, 0.8, q) * (1 - smooth(2.6, 3.2, q)); };
/** in the saddle: what everybody up there does, and what she does with her right arm */
function saddle(p: Pose, f: HeroFigure, t: number): void {
  const w = (f.st.beat ?? f.t * 1.15) * TAU, b = sin(w), c = sin(w - 0.9), a = f.arNow; free(p); p.hy = -0.115 + 0.022 * b; p.hz = -0.03; p.hp = 0.22 - 0.04 * b; p.cp = 0.50 - 0.07 * c; p.np = -0.30 + 0.06 * c; p.nr = 0.05 * sin(f.t * 1.1); p.uy = 0; p.cy = 0.10 + a * 0.3; p.ny = a * 0.6; p.hyw = 0;
  p.flx = p.frx = 0; p.flx += 0.105; p.frx -= 0.105; p.fly = p.fry = 0.075 + 0.012 * c; p.flz = p.frz = -0.10; p.flp = p.frp = 0.50; p.flw = 0.35; p.frw = -0.35; p.lx = 0.20; p.ly = -0.34 + 0.03 * b; p.lz = 0.80; p.el = 0.35; p.gl = 0.8; // her left holds on to a horn
  const k = smooth(0.25, 0.55, t), g = 0.5 + 0.5 * sin(f.t * 1.7); p.rx = lerp(-0.5, -0.24, k); p.ry = lerp(0.2, 0.34 + 0.05 * g, k); p.rz = lerp(0.2, 0.98, k); p.er = 0.6; p.pr = k; p.gr = 0.6 * k;
}
export const embla: HeroSpec = {
  id: 'embla', name: 'Embla', dims: D, weapon: W, face: FACE, grow: { leg: 1.30 },
  style: { cycle: 2.10, stride: 0.48, lift: 0.22, bounce: 0.040, lean: 0.24, width: 0.90, sway: 1.1, stance: 0.090 },
  bones: [{ name: 'pad', parent: 'chest', at: [0.150, 0.800, 0] }, { name: 'perch', parent: 'pad', at: [0.232, 0.862, -0.012] }, { name: 'nest', parent: 'head', at: [0.010, D.neckY + 0.560, -0.030] }],
  chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.690, 0], r: 0.150 }, { bone: 'hips', at: [0, 0.480, 0], r: 0.140 }, { bone: 'head', at: [0, 1.110, 0], r: 0.235 }],
  build,
  idle(p, t, f) { // weight on one leg, a thumb in the belt; now and then she scratches somebody under the chin, now and then she looks for the wind
    const s = scratch(t) * (f.st.petting ?? 0), g = gaze(t) * (1 - s), b = sin(t * 1.9); free(p); p.hx = 0.016; p.hr = -0.045; p.cr = 0.055 - 0.03 * s; p.cy = -0.06 - 0.12 * g; p.uy = p.cy; p.cp = -0.02 + 0.010 * b; p.nr = -0.07 - 0.09 * s + 0.06 * g; p.ny = 0.05 + 0.30 * s - 0.44 * g; p.np = 0.02 - 0.05 * g + 0.02 * b; p.flw = 0.30; p.frw = -0.22; p.frz = 0.035; p.flz = -0.015;
    p.lx = 0.66; p.ly = -0.80 + 0.010 * b; p.lz = 0.10; p.el = 0.10; p.gl = 0.10; p.rx = -0.60; p.ry = -0.58; p.rz = 0.14; p.er = 0.46; p.gr = 0.35; p.wr = 0.3; if (s > 0) { const k = sin(t * 13); p.lx = lerp(p.lx, 0.90, s); p.ly = lerp(p.ly, 0.42 + 0.05 * k, s); p.lz = lerp(p.lz, 0.56, s); p.el = lerp(p.el, 0.25, s); p.gl = lerp(p.gl, 0.1 + 0.3 * k, s); p.wl = 0.5 * s; }
    if (s > 0.5) f.want = 'happy'; else if (g > 0.5) f.gaze = [-0.5, 0.1];
  },
  carry(p, _t, f) { // runs like somebody who would rather fly: arms back and a little out
    free(p); const a = sin(p.g0 * TAU), q = 0.55; p.lx = lerp(p.lx, 0.66, q); p.ly = lerp(p.ly, -0.66, q); p.lz = lerp(p.lz, -0.34 + 0.26 * a, q); p.rx = lerp(p.rx, -0.74, q); p.ry = lerp(p.ry, -0.56, q); p.rz = lerp(p.rz, -0.42 - 0.26 * a, q); p.el = 0.3; p.er = 0.5; p.gl = 0.1; p.gr = -0.35; p.wr = -0.35; void f;
  },
  side: -0.62,
  attack(p, i, ar, f) { // there! — the whole arm, two fingers; the other hand keeps the sun out of her eyes
    const k = i.shotAge < 2 ? snap((i.shotAge * 0.5) / max(0.2, i.shotPeriod)) : 0.9, o = max(0, k), w = max(0, -k), mv = f.mv; free(p); p.uy = ar; p.up = 0; p.cy = ar - 0.50 + 0.22 * o - 0.16 * w; p.ny = ar; p.cp = lerp(p.cp, 0.13, 1 - mv) + 0.10 * o - 0.12 * w; p.np = 0.02 - 0.05 * o; p.nr = -0.06; p.cr = 0.05; p.hz += (0.045 * o - 0.030 * w) * (1 - mv); p.hy -= (0.045 + 0.020 * o) * (1 - mv); p.hyw += 0.10 * o * (1 - mv);
    p.rx = lerp(-0.42, -0.13, clamp01(o)); p.ry = lerp(0.16, 0.10, clamp01(o)) + 0.06 * max(0, o - 1); p.rz = lerp(0.44, 1.07, clamp01(k * 0.62 + 0.40)); p.er = 0.55; p.pr = 1; p.gr = 1; p.wr = -0.12 * o;
    p.lx = lerp(0.46, 0.60, mv); p.ly = lerp(0.93, -0.30, mv); p.lz = lerp(0.66, -0.30, mv); p.el = lerp(0.85, 0.5, mv); p.gl = lerp(-0.9, 0.1, mv); p.wl = 0.35 * (1 - mv); p.frz += 0.150 * (1 - mv); p.frx -= 0.015; p.flz -= 0.140 * (1 - mv); p.flp += 0.16 * o * (1 - mv); p.flw += 0.35 * (1 - mv); f.want = 'focused';
  },
  offhand(p) { free(p); p.lx = 0.72; p.ly = -0.66; p.lz = 0.02; p.el = 0.3; p.gl = 0; },
  dash(p) { // both arms back like wings, chin up
    free(p); p.cp = 0.86; p.np = -0.34; p.lx = 0.72; p.ly = -0.10; p.lz = -0.74; p.el = 0.6; p.rx = -0.72; p.ry = -0.04; p.rz = -0.74; p.er = 0.6; p.gl = p.gr = -0.8; p.wl = p.wr = -0.5;
  },
  perf: {
    /** sends it: the arm comes from behind the ear and goes all the way out */
    a: { dur: 0.52, in: 0.04, out: 0.16, wait: 0.11, run(p, t, f) {
      const h = fling(t), w = max(0, -h), o = max(0, h), a = f.arNow, q = clamp01(o); free(p); p.uy = a; p.cy = a - 0.85 * w + 0.72 * o; p.ny = a; p.cp += -0.16 * w + 0.36 * o; p.np += -0.06 - 0.10 * o; p.hy -= 0.055 * w + 0.045 * o; p.hz += 0.075 * o - 0.045 * w; p.hyw += -0.20 * w + 0.16 * o; p.cr = 0.10 * w - 0.08 * o;
      p.rx = lerp(-0.66, -0.02, q); p.ry = lerp(0.52, 0.13, q); p.rz = lerp(-0.40, 1.10, q); p.er = 0.75; p.pr = smooth(0.2, 0.8, o); p.gr = 0.9 * w + o; p.lx = lerp(0.56, 0.86, q); p.ly = lerp(-0.10, 0.02, q); p.lz = lerp(0.66, -0.46, q); p.el = 0.6; p.gl = -0.5 * o; p.flz += 0.15 * o - 0.02 * w; p.fly += 0.06 * max(0, 1 - abs(t - 0.13) / 0.05); p.frz -= 0.15 * o; p.frp += 0.5 * o;
      f.rush = t > 0.10 && t < 0.20 ? 0.45 * (1 - abs(t - 0.15) / 0.05) : 0; f.rushDir = a; f.want = o > 0.3 ? 'shout' : 'determined'; if (f.cue(0.12)) f.kick(1.7);
    } },
    /** both arms wide, and she breathes out as well, from one side to the other */
    b: { dur: 1.02, in: 0.05, out: 0.18, wait: 0.15, run(p, t, f) {
      const h = lungs(t), w = max(0, -h), o = max(0, h), q = clamp01(o), a = f.arNow, s = lerp(-0.42, 0.42, smooth(CUES.b + 0.04, CUES.b + 0.76, t)) * smooth(0.10, 0.2, t), sh = sin(t * 52) * 0.010 * q * (1 - smooth(0.8, 0.9, t)); free(p); p.uy = a + s * 0.5; p.cy = a + s; p.ny = a + s * 1.2; p.cp += -0.26 * w + 0.20 * o; p.np += -0.22 * w - 0.20 * o + sh; p.hy += 0.020 * w - 0.075 * o; p.hz += -0.03 * w + 0.03 * o; p.hyw += s * 0.3;
      p.lx = lerp(0.26, 1.02, q); p.ly = lerp(0.06, 0.20, q) + sh; p.lz = lerp(0.56, -0.02, q); p.rx = lerp(-0.26, -1.02, q); p.ry = lerp(0.10, 0.20, q) - sh; p.rz = lerp(0.56, -0.02, q); p.el = p.er = 0.8; p.gl = p.gr = 0.8 * w - 1.0 * o; p.wl = p.wr = -0.55 * o; p.flx += 0.055 * o; p.frx -= 0.055 * o; p.flz += 0.05 * o; p.frz -= 0.06 * o;
      f.long = 1 + 0.02 * w; f.want = t > 0.17 && t < 0.92 ? 'shout' : 'effort'; if (f.cue(CUES.b)) f.kick(-1.6);
    } },
    /** mouth wide open: like this! — and a gulp */
    c: { dur: 0.86, in: 0.06, out: 0.20, wait: 0.13, run(p, t, f) {
      const o = smooth(0.06, 0.18, t) * (1 - smooth(0.33, 0.39, t)), g = smooth(0.34, 0.40, t), e = ring(max(0, t - CUES.c), 3.0, 7) * g, a = f.arNow; free(p); p.uy = a; p.cy = a - 0.10; p.ny = a + 0.16 * o; p.cp += -0.20 * o + 0.10 * g * (1 - smooth(0.5, 0.8, t)); p.np += -0.34 * o + 0.16 * e; p.nr = 0.08 * o - 0.05 * g; p.hy += 0.018 * o - 0.045 * g + 0.02 * e; p.hz -= 0.03 * o;
      // the right hand feeds it in from high up, the left lies on her stomach
      p.rx = lerp(-0.42, 0.02, smooth(0.20, 0.36, t)); p.ry = lerp(0.94, 0.42, smooth(0.20, 0.36, t)) - 0.34 * smooth(0.42, 0.6, t); p.rz = lerp(0.52, 0.70, smooth(0.10, 0.36, t)); p.er = 0.8; p.gr = lerp(0.05, 0.75, smooth(0.16, 0.32, t)); p.wr = 0.5 * o; p.lx = 0.26; p.ly = -0.40 + 0.04 * e; p.lz = 0.46; p.el = 0.5; p.gl = -0.5; p.wl = 0.4;
      f.want = t < 0.35 ? 'shout' : t < 0.48 ? 'surprised' : 'joy'; if (f.cue(CUES.c)) f.kick(-1.8);
    } },
    /** up: a knee bend, a leap, half a turn of the arm over the neck */
    r: { dur: 0.46, in: 0.04, out: 0.06, run(p, t, f) {
      const c = smooth(0, 0.09, t) * (1 - smooth(0.11, 0.18, t)), u = smooth(0.11, 0.30, t), d = smooth(0.30, 0.44, t); free(p); p.hy -= 0.13 * c; p.lift += 0.34 * u * (1 - d * 0.6); p.cp += 0.42 * c - 0.10 * u + 0.40 * d; p.np += -0.30 * c - 0.10 * u - 0.1 * d; p.lx = lerp(0.66, 0.50, u); p.ly = lerp(-0.60, 0.80, u) - 1.0 * d; p.lz = lerp(-0.50, 0.40, u) + 0.3 * d; p.rx = lerp(-0.70, -0.60, u); p.ry = lerp(-0.60, 0.86, u) - 0.4 * d; p.rz = lerp(-0.56, 0.30, u) + 0.3 * d; p.el = p.er = 0.7; p.gl = p.gr = -0.6 * u; p.cy += 0.3 * u * (1 - d);
      p.flx += 0.10 * u; p.frx -= 0.10 * u; p.fly += 0.20 * u; p.fry += 0.12 * u; p.flz += 0.06 * u; p.frz -= 0.20 * u; p.flp += 0.7 * u; p.frp += 0.9 * u; f.rush = t > 0.12 && t < 0.24 ? 0.3 : 0; f.rushDir = 0; f.want = 'joy'; if (f.cue(0.11)) f.kick(2.8); if (f.cue(0.40)) f.kick(-1.6);
    } },
    ride: { dur: 9, hold: true, in: 0.16, run(p, t, f) { saddle(p, f, t); f.want = f.t % 5 < 3.4 ? 'joy' : 'determined'; } },
    /** down on one knee and one hand, hair last */
    land: { dur: 0.56, in: 0.01, out: 0.24, run(p, t, f) { const d = 1 - smooth(0.12, 0.46, t), e = ring(t, 2.6, 7); free(p); p.hy -= 0.25 * d + 0.02 * e; p.cp += 0.62 * d; p.np -= 0.44 * d; p.flz += 0.17 * d; p.flx += 0.03 * d; p.frz -= 0.20 * d; p.frp += 1.05 * d; p.lx = lerp(p.lx, 0.98, d); p.ly = lerp(p.ly, 0.20, d); p.lz = lerp(p.lz, -0.40, d); p.rx = lerp(p.rx, -0.34, d); p.ry = lerp(p.ry, -0.98, d); p.rz = lerp(p.rz, 0.44, d); p.gr = -0.5 * d; p.gl = -0.6 * d; f.want = t < 0.22 ? 'determined' : 'proud'; if (f.cue(0.001)) f.kick(-3.0); } },
    /** blows the whistle: everybody else hears nothing */
    q: { dur: 0.8, in: 0.08, out: 0.2, run(p, t, f) { const k = smooth(0.05, 0.18, t) * (1 - smooth(0.60, 0.74, t)); free(p); f.st.toot = k; p.np -= 0.14 * k; p.cp -= 0.08 * k; p.rx = lerp(-0.5, -0.04, k); p.ry = lerp(-0.4, 0.42, k); p.rz = lerp(0.3, 0.76, k); p.er = 0.6; p.gr = 0.5; p.lx = 0.66; p.ly = -0.56; p.lz = 0.14; p.el = 0.5; f.want = k > 0.5 ? 'effort' : 'smirk'; if (f.cue(0.2)) f.kick(0.8); } },
    victory: { dur: 9, hold: true, in: 0.10, run(p, t, f) { // a leap with the fist, then a hand in the side and her left arm out for somebody to land on
      const j = t < 0.62 ? sin(clamp01((t - 0.12) / 0.48) * PI) * (t > 0.12 ? 1 : 0) : 0, c = smooth(0, 0.08, t) * (1 - smooth(0.10, 0.16, t)) + smooth(0.56, 0.62, t) * (1 - smooth(0.64, 0.86, t)), w = smooth(0.58, 0.86, t), b = sin(f.t * 3.6); free(p); p.lift += 0.38 * j; p.hy += -0.13 * c + 0.006 * b * w; p.cp = 0.14 * c - 0.16 * j - 0.05 * w; p.cy = 0.16 * w; p.uy = 0; p.ny = 0.10 * w; p.np = -0.24 * j - 0.06 * w; p.nr = -0.10 * w; p.hr = -0.05 * w; p.hx = 0.018 * w; p.cr = 0.06 * w;
      p.rx = lerp(-0.42, -0.60, w); p.ry = lerp(lerp(-0.3, 1.02, smooth(0.08, 0.2, t)), -0.50, w); p.rz = lerp(0.20, 0.16, w); p.er = lerp(0.5, 0.52, w); p.gr = lerp(0.9, 0.3, w); p.lx = lerp(0.70, 0.94, w); p.ly = lerp(-0.30, 0.16 + 0.02 * b, w); p.lz = lerp(-0.2, 0.34, w); p.el = 0.55; p.gl = lerp(-0.5, 0.55, w); p.wl = 0; p.flz = 0.06 * j; p.fly = 0.16 * j; p.flp = 0.9 * j; p.frz = -0.14 * j + 0.03 * w; p.fry = 0.05 * j; p.frp = 1.0 * j; p.flw = 0.3 * w; p.frw = -0.2 * w; f.want = t < 3.2 ? 'joy' : 'happy'; if (f.cue(0.12)) f.kick(2.6); if (f.cue(0.60)) f.kick(-2.2);
    } },
    cheer: { dur: 1.3, in: 0.08, out: 0.25, run(p, t, f) { const k = smooth(0.05, 0.2, t), b = abs(sin(t * 8)); free(p); p.lift += 0.10 * b * (1 - smooth(0.9, 1.2, t)); p.hy -= 0.03 * (1 - b); p.cp = -0.10 * k; p.np = -0.14 * k; p.nr = 0.08 * sin(t * 8); p.rx = -0.56; p.ry = lerp(0, 0.90, k) + 0.08 * b; p.rz = 0.22; p.er = 0.6; p.gr = 1; p.lx = 0.60; p.ly = -0.50; p.lz = 0.16; p.el = 0.5; p.flp += 0.4 * b; p.frp += 0.4 * b; f.want = 'joy'; if (f.cue(0.08)) f.kick(1.8); } },
  },
  early(f, dt) { // the plates ride on chest and arm; whoever sits there pushes them down a little
    const r = f.rig, pad = (f.st.padI ??= r.index('pad')), pe = (f.st.peI ??= r.index('perch')), na = (f.st.naI ??= r.index('nest')), arm = r.quat[f.bi.armUL]; V.set(0, -1, 0).applyQuaternion(arm).applyQuaternion(Qt.copy(r.quat[f.bi.chest]).invert()); const up = clamp(Math.atan2(V.x, -V.y), -0.2, 1.7), sw = f.st.sit = damp(f.st.sit ?? 0, f.st.petting ?? 0, 9, dt);
    r.anchor(pad, V); Qt.setFromEuler(E.set(-0.06 * sw, 0, clamp(up - 0.10, 0, 1.4) * 0.30 - 0.06 * sw + 0.015 * sin(f.t * 1.9), 'YXZ')).premultiply(r.quat[f.bi.chest]); V.y -= 0.010 * sw; r.set(pad, V, Qt, ONE); r.fk(pe); r.fk(na); f.st.toot = damp(f.st.toot ?? 0, 0, 14, dt);
  },
  late(f) { // the whistle hangs from the cord, or lies between her lips
    const r = f.rig, c = (f.st.cordI ??= r.index('cord1')), k = f.st.toot ?? 0; V.set(0, -0.070, 0).applyQuaternion(r.quat[c]).add(r.pos[c]); Qt.copy(r.quat[c]); if (k > 0.3) { V.copy(r.pos[f.bi.handR]); Qt.setFromEuler(E.set(-1.2, 0, 0)).premultiply(r.quat[f.bi.head]); } r.set(f.bi.bow, V, Qt, ONE);
  },
};
/** other clothes, with a dragon of another colour to match (`HIDES` in companions/glo has the same names) */
export const OUTFITS: Record<'moss' | 'night', Partial<typeof PAL>> = {
  moss: { main: '#7a5636', deep: '#54402a', wool: '#efe6c2', lining: '#4f9a44', coral: '#7cc45c', hide: '#8f7440', hideD: '#4b3b25', pants: '#cdc08e', boot: '#56422c' },
  night: { main: '#3a3466', deep: '#241f48', wool: '#d5daf4', lining: '#ff7ab8', coral: '#ff7ab8', hide: '#5a4f92', hideD: '#2c2654', pants: '#a39cc8', boot: '#342d5c' },
};
/** the same woman in other clothes. Geometry is cached by id + key: `new HeroFigure(emblaIn('moss'), colour, { key: 'moss' })` */
export const emblaIn = (o: keyof typeof OUTFITS): HeroSpec => ({ ...embla, build(b, d) { const own = { ...PAL }; Object.assign(PAL, OUTFITS[o]); try { build(b, d); } finally { Object.assign(PAL, own); } } });

// ------------------------------------------------------------------------------------------------ the two of them
const bone = (f: HeroFigure, n: string): THREE.Vector3 => f.rig.pos[f.rig.index(n)];
function spot(f: HeroFigure, n: string, out: Spot): Spot { f.object.updateMatrix(); f.pivot.updateMatrix(); V.copy(bone(f, n)).applyMatrix4(f.pivot.matrix).applyMatrix4(f.object.matrix); out.x = V.x; out.y = V.y; out.z = V.z; out.yaw = f.hipYaw; return out; }
/** world (the figure's parent space): where Glo sits */ export const perchOf = (f: HeroFigure, out: Spot = { x: 0, y: 0, z: 0, yaw: 0 }): Spot => spot(f, 'perch', out);
/** … and where it sleeps, on her head */ export const nestOf = (f: HeroFigure, out: Spot = { x: 0, y: 0, z: 0, yaw: 0 }): Spot => spot(f, 'nest', out);
/** from her origin up to the saddle, figure units */ const SADDLE = 0.415;
/** Puts her on the dragon: k = 0 where she stood, 1 in the saddle. Give `fig.ground = null` while she is up there. */
export function mount(f: HeroFigure, seat: THREE.Vector3, from: { x: number; y: number; z: number }, k: number): void { f.object.position.set(lerp(from.x, seat.x, k), lerp(from.y, seat.y - SADDLE * f.size, k), lerp(from.z, seat.z, k)); }

export type DuetAct = 'idle' | 'scarf' | 'run' | 'attack' | 'dash' | 'a' | 'b' | 'c' | 'r' | 'ride' | 'land' | 'victory' | 'burp' | 'yawn' | 'cheer' | 'q';
/** One act for both, without a game around it: the hero page, the lab. Give it time; it tells the figure and the dragon what the sim would. */
export class Duet {
  readonly in: GloInput; private act: DuetAct | '' = ''; t = 0; private readonly home = { x: 0, y: 0, z: 0 }; /** where the monster is that gets bitten, carried, breathed at: ahead of her and how far */ range = 3.4; el = 0;
  constructor(readonly fig: HeroFigure, readonly glo: Glo, public yaw = 0, readonly ground: (x: number, z: number) => number = () => 0) { const p = fig.object.position; this.home = { x: p.x, y: p.y, z: p.z }; this.in = { petX: p.x, petZ: p.z, petDir: yaw, petS: 0, petEl: 0, perch: { x: 0, y: 0, z: 0, yaw }, nest: { x: 0, y: 0, z: 0, yaw }, size: fig.size, still: 0, moving: 0, ground, breathT: -1 }; }
  /** place her somewhere else */ move(x: number, y: number, z: number): void { this.home.x = x; this.home.y = y; this.home.z = z; }
  step(dt: number, act: DuetAct, fi: import('./figure').FigInput): void {
    const f = this.fig, g = this.glo, q = this.in, S = f.size / 1.35, fresh = act !== this.act, yaw = this.yaw, sn = sin(yaw), cs = cos(yaw); if (fresh) { this.act = act; this.t = 0; } else this.t += dt; const t = this.t; q.petEl = this.el; q.breathT = -1; q.moving = 0; q.still = act === 'scarf' || act === 'yawn' ? 9 : 0;
    const out = (d: number, s = 0): void => { q.petX = this.home.x + sn * d + cs * s; q.petZ = this.home.z + cs * d - sn * s; }, run = act === 'run' || act === 'dash', perf = (n: PerfName): void => { if (fresh) f.play(n, yaw); };
    fi.dir = yaw; fi.aim = yaw; fi.moving = run ? 1 : 0; fi.dist = run ? 6 * dt * (act === 'dash' ? 2.6 : 1) : 0; fi.dash = act === 'dash' ? 1 : 0; fi.hasTarget = act === 'attack'; fi.shotPeriod = 0.5; if (fresh) for (const n of ['victory', 'ride', 'defeat'] as const) if (n !== act) f.stop(n);
    const from = (s: number, d: number): number => smooth(0, 1, clamp01(s / d)); q.petDir = yaw; q.petS = 0;
    if (act === 'attack') { const age = t % 0.5; fi.shotAge = age; q.petS = 1; out(this.range * from(t, 0.25) * S, 0.1 * sin(t * 2)); if (age < dt || fresh) g.bite(); } else fi.shotAge = 99;
    if (act === 'a') { perf('a'); if (t > CUES.a) { q.petS = 2; const u = t - CUES.a, go = this.range * S; out(u < 0.22 ? lerp(0.3, go, from(u, 0.22)) : lerp(go, go * 0.55, from(u - 0.22, 1.1)), u < 0.22 ? 0 : 0.9 * from(u - 0.22, 1.1)); if (u > 0.22) q.petDir = yaw + 2.2 * from(u - 0.22, 0.4); } }
    if (act === 'b') { perf('b'); q.petS = 3; out(0.9 * S * from(t, 0.16), 0.55 * S); if (t >= CUES.b) q.breathT = t - CUES.b; if (t > CUES.b + 1.0) q.petS = 0; }
    if (act === 'c') { perf('c'); q.petS = 4; if (t < 0.36) q.petEl = 0; if (t > 1.0) q.petS = 0; }
    if (act === 'r') { perf('r'); } if (act === 'ride' && fresh) f.play('ride', yaw);
    if (act === 'r' || act === 'ride') { q.petS = 5; out(0); if (act === 'r' && t > 0.44 && f.perf?.name !== 'ride') f.play('ride', yaw); f.st.beat = g.view.beat; if (act === 'ride' && this.breathing) q.breathT = t % 1.0 < 0.8 ? t % 1.0 : -1; f.ground = null; }
    if (act === 'land' || act === 'victory' || act === 'cheer' || act === 'q') perf(act); if (fresh && act === 'burp') { g.pardon(); f.play('startle', yaw); } if (fresh && act === 'yawn') g.yawn(); if (act === 'victory' && t < 1.0) { q.petS = 1; const a = yaw + 2.6 - t * 5; q.petX = this.home.x + sin(a) * 1.1 * S; q.petZ = this.home.z + cos(a) * 1.1 * S; q.petDir = a - PI / 2; }
    f.st.petting = damp(f.st.petting ?? 0, q.petS === 0 && act !== 'scarf' ? 1 : 0, 12, dt); f.update(dt, fi); if (q.petS !== 5) f.object.position.set(this.home.x, this.home.y, this.home.z); perchOf(f, q.perch); nestOf(f, q.nest); g.step(dt, q);
  }
  breathing = false;
  /** after the flock has placed the dragon: her into the saddle */
  seat(): void { if (this.in.petS === 5) mount(this.fig, this.glo.seat, this.home, this.act === 'ride' ? 1 : smooth(0.14, 0.42, this.t)); }
}
