/** Tinn — the youngest officer of the tin regiment. A shako too tall for him, silver hair in a tail, red coat with swinging tails, and one leg that was cast a little short of tin. */
import * as THREE from 'three';
import { clamp01, lerp, smooth } from '@/core/math';
import { FigureBuilder, M, ball, lathe, link, loft, plate, rbox, rod, sheet, tube, type P3, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { BRASS, arrow, bowKnot, bowLimbs, hair, hand, head, limb, props, shoe, strings, type LockDef } from './parts';
import type { Dims, HeroSpec, WeaponDef } from './figure';
import { ring, track } from './pose';

const D: Dims = { hipY: 0.520, hipW: 0.080, legU: 0.215, legL: 0.215, ankleY: 0.080, waistY: 0.570, neckY: 0.905, shoulderY: 0.835, shoulderW: 0.150, armU: 0.175, armL: 0.185, eyeY: 0.226, topY: 0.545 };
const W: WeaponDef = { kind: 'crossbow', tipU: [0.36, 0.012, 0.165], tipL: [-0.36, 0.012, 0.165], limbAt: 0.03, limbZ: 0.265, brace: 0.17, draw: 0.215, bend: 0.36, trigger: [0, -0.058, -0.115], fore: [0, -0.045, 0.105] };
const RED = '#e03a30', REDD = '#b0252c', NAVY = '#2b3f7d', BLACK = '#2f3046', WHITE = '#fdf6e6', HAIR = '#b9c6e2';
const FACE: FaceStyle = {
  eye: { x: 0.096, w: 0.054, h: 0.049, inner: -0.007, outer: 0.010, peak: 0.24, square: 2.6, lash: 0.0130, wing: [0.012, 0.004], crease: 0.009, colour: '#2a2d48' },
  iris: { w: 0.038, h: 0.050, top: '#23508e', mid: '#4b93d8', low: '#a9ecff', ring: '#1b2c58', pupil: '#14203f' },
  brow: { y: 0.094, w: 0.048, t: 0.0185, arch: 0.006, colour: '#6f7ca6', block: 1 }, mouth: { y: -0.108, w: 0.031, line: '#94403c' },
  skin: { base: '#ffe0ca', shade: '#eeb09c', line: '#cf8d7c', blush: '#f0655c' },
  marks(g, s) { // cheeks as round and red as the painter's brush, and the seam of the mould
    for (const k of [1, -1]) { g.globalAlpha = 0.42; g.fillStyle = s.blush; g.beginPath(); g.ellipse(k * 0.132, -0.074, 0.034, 0.028, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    brush(g, (t) => [0.003 + 0.004 * t, -0.050 - 0.014 * t], (t) => 0.0055 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
    brush(g, (t) => [-0.178 + 0.004 * Math.sin(t * 9), 0.030 - 0.10 * t], (t) => 0.0032 * Math.sin(Math.PI * (0.1 + 0.8 * t)), s.line, 12);
  },
};
const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
const TAIL = (s: number) => (u: number, v: number, o: THREE.Vector3): void => { const a = lerp(0.10, 1.75, u), r = lerp(0.118, 0.205, v), pt = u * 0.10; o.set(s * Math.sin(a) * r * 1.05, 0.575 - v * (0.315 - pt - 0.05 * Math.sin(u * 3.1)), -Math.cos(a) * r - 0.008); };
const tp = (s: number, v: number): P3 => { const o = new THREE.Vector3(); TAIL(s)(0.45, v, o); return [o.x, o.y, o.z]; };
const CHAINS: ChainDef[] = [
  { name: 'plume', parent: 'hat', pts: [L([0, 0.690, 0.170]), L([0, 0.820, 0.180]), L([0, 0.925, 0.125])], hz: 2.9, damp: 0.20, lag: 0.028, max: 0.8 },
  { name: 'tail', parent: 'head', pts: [L([0, 0.145, -0.215]), L([0.010, 0.040, -0.285]), L([0.020, -0.085, -0.300]), L([0.030, -0.200, -0.270])], hz: 1.75, damp: 0.20, lag: 0.035, max: 1.0, hang: 0.35 },
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'coatL' : 'coatR', parent: 'hips', pts: [tp(s, 0), tp(s, 0.5), tp(s, 1)], hz: 1.7, damp: 0.35, lag: 0.050, max: 0.9, hang: 0.2, wave: 0.015 })),
];
/** everything but what he carries */
export function tinnBody(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: FACE.skin.base, cheek: 0.222 });
  const F: LockDef[] = [
    { pts: [[-0.070, 0.470, 0.120], [-0.020, 0.420, 0.205], [0.060, 0.352, 0.250], [0.130, 0.280, 0.228]], w: 0.064 }, { pts: [[-0.060, 0.470, 0.120], [-0.058, 0.420, 0.206], [-0.022, 0.355, 0.256], [0.030, 0.300, 0.264]], w: 0.050 },
    { pts: [[-0.080, 0.470, 0.100], [-0.128, 0.420, 0.168], [-0.143, 0.350, 0.214], [-0.114, 0.282, 0.236]], w: 0.056 }, { pts: [[0.070, 0.470, 0.100], [0.136, 0.420, 0.152], [0.194, 0.350, 0.176], [0.212, 0.255, 0.166]], w: 0.058 },
    ...[1, -1].map((s): LockDef => ({ pts: [[s * 0.165, 0.440, 0.040], [s * 0.232, 0.335, 0.075], [s * 0.240, 0.215, 0.100], [s * 0.212, 0.105, 0.110]], w: 0.052, root: 0.9 })),
  ]; hair(b, F, HAIR, d, { band: 0.42 });
  // back of the head: a smooth cap of hair gathered in a tail
  const cap = loft([{ y: 0.095, w: 0.060, f: 0.02, b: 0.050, z: -0.170 }, { y: 0.130, w: 0.160, f: 0.03, b: 0.110, z: -0.125 }, { y: 0.220, w: 0.244, f: 0.05, b: 0.190, z: -0.060 }, { y: 0.340, w: 0.262, f: 0.05, b: 0.235, z: -0.020 }, { y: 0.460, w: 0.225, f: 0.10, b: 0.215, z: -0.010 }], { seg: 16, sub: 2 });
  b.add(cap, { bone: 'head', mat: M.hair, color: HAIR, ao: 'head', keep: (p) => p.z < 0.06, uv: (p, u) => [Math.sin(u * 18.85) * 0.9, (p.y - 0.05) / 0.45], along: 0.3 });
  hair(b, [{ pts: [[0, 0.165, -0.205], [0.010, 0.040, -0.290], [0.020, -0.085, -0.305], [0.034, -0.215, -0.270]], w: 0.052, chain: ['tail', 3], up: [0, 0.2, -1], th: 0.8, belly: 0.45, root: 0.55, steps: 8 }], HAIR, d, { ao: '', band: 0.05 });
  bowKnot(b, 'tail0', [0.004, d.neckY + 0.125, -0.262], 0.090, { tint: true, abs: true, rot: [0, Math.PI, 0] });
  // ---- the shako
  const H = 'hat';
  b.add(loft([{ y: 0, w: 0.243, f: 0.236 }, { y: 0.030, w: 0.247, f: 0.240 }, { y: 0.160, w: 0.216, f: 0.210 }, { y: 0.285, w: 0.236, f: 0.230 }, { y: 0.298, w: 0.228, f: 0.222 }], { seg: 20, sub: 1, top: true }), { bone: H, at: [0, 0, 0], mat: M.enamel, color: BLACK, ao: 'hat' });
  for (const [y, r, h] of [[0.028, 0.250, 0.022], [0.274, 0.237, 0.016]] as const) b.add(loft([{ y: y - h, w: r - 0.010, f: r - 0.016 }, { y: y - h + 0.004, w: r + 0.006, f: r }, { y: y + h, w: r + 0.006, f: r }, { y: y + h + 0.004, w: r - 0.010, f: r - 0.016 }], { seg: 20, sub: 1 }), { bone: H, mat: M.brass, color: BRASS, ao: '' });
  b.add(sheet((u, v, o) => { const a = (u - 0.5) * 2.3, r = 0.232 + v * 0.085 * Math.pow(Math.cos((u - 0.5) * 2.9), 0.7); o.set(Math.sin(a) * r, 0.006 - v * 0.040 - 0.012 * Math.cos(a), Math.cos(a) * r); }, 12, 2, { thick: 0.016 }), { bone: H, mat: M.enamel, color: BLACK, ao: '' });
  b.add(plate(star(8, 0.076, 0.046), 0.024, 0.006), { bone: H, at: [0, 0.158, 0.214], rot: [-0.02, 0, 0], mat: M.brass, color: BRASS, ao: '' }); b.add(ball(0.030, 8, 1, 0.6), { bone: H, at: [0, 0.158, 0.228], mat: M.enamel, color: RED, ao: '' });
  b.add(loft([{ y: 0.640, w: 0.020, z: 0.205 }, { y: 0.690, w: 0.044, z: 0.206 }, { y: 0.760, w: 0.066, z: 0.206 }, { y: 0.840, w: 0.072, z: 0.196 }, { y: 0.915, w: 0.054, z: 0.160 }, { y: 0.965, w: 0, z: 0.110 }], { seg: 9, sub: 2 }), { bone: 'plume0', abs: true, at: [0, d.neckY, 0], mat: M.wool, tint: true, ao: '', skin: (_u, _v, p) => link('plume', 2, clamp01((p.y - d.neckY - 0.68) / 0.25)) });
  // ---- coat
  b.add(loft([{ y: 0.500, w: 0.130, f: 0.118 }, { y: 0.560, w: 0.128, f: 0.112 }, { y: 0.660, w: 0.146, f: 0.124 }, { y: 0.780, w: 0.158, f: 0.120 }, { y: 0.850, w: 0.116, f: 0.094 }, { y: 0.880, w: 0.066, f: 0.066 }], { seg: 18, sub: 2 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.52, 0.60, p.y)], mat: M.enamel, color: RED, ao: 'body' });
  b.add(plate([[-0.030, 0.558], [-0.066, 0.800], [0, 0.832], [0.066, 0.800], [0.030, 0.558]], 0.022, 0.006).translate(0, 0, 0.119), { bone: 'chest', abs: true, rot: [0, 0, 0], mat: M.enamel, color: WHITE, ao: '', skin: (_u, _v, p) => { p.z -= 0; return ['chest', 'hips', 1 - smooth(0.52, 0.60, p.y)]; } });
  b.both((s) => { for (let i = 0; i < 3; i++) b.add(ball(0.0135, 6, 1, 0.6), { bone: 'chest', abs: true, at: [s * (0.030 + i * 0.012), 0.620 + i * 0.068, 0.134], mat: M.brass, color: BRASS, ao: '', fine: true }); });
  b.add(loft([{ y: 0.555, w: 0.132, f: 0.120 }, { y: 0.560, w: 0.140, f: 0.129 }, { y: 0.604, w: 0.143, f: 0.131 }, { y: 0.610, w: 0.134, f: 0.120 }], { seg: 16, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.35], mat: M.cloth, tint: true, ao: '' }); b.add(rbox(0.032, 0.026, 0.010, 0.006), { bone: 'chest', abs: true, at: [0, 0.582, 0.137], mat: M.brass, color: BRASS, ao: '' });
  b.add(loft([{ y: 0.850, w: 0.098, f: 0.086 }, { y: 0.862, w: 0.100, f: 0.092 }, { y: 0.935, w: 0.108, f: 0.104, z: -0.002 }, { y: 0.942, w: 0.098, f: 0.094 }], { seg: 14, sub: 1, wall: 0.012 }), { bone: 'chest', abs: true, mat: M.enamel, color: NAVY, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1.02 - v] });
  b.both((s, t) => {
    b.add(sheet(TAIL(s), 5, 5, { thick: 0.016, flip: s > 0 }), { bone: 'hips', abs: true, mat: M.cloth, color: RED, ao: 'body', aoMul: 0.4, pat: 'hem', pal: 'gold', uv: (_p, _u, v) => [0, 1 - v], skin: (_u, v): Skin => { const k = link('coat' + t, 2, v); return ['hips', 'hips', 0, k[0], k[1], k[2], smooth(0, 0.25, v)]; } });
    // epaulettes with a fringe
    b.add(loft([{ y: -0.052, w: 0.066, f: 0.066 }, { y: -0.010, w: 0.074, f: 0.074 }, { y: 0.010, w: 0.078, f: 0.078 }, { y: 0.030, w: 0.056, f: 0.056 }, { y: 0.040, w: 0, f: 0 }], { seg: 10, sub: 1, wall: 0.008 }), { bone: 'armU' + t, at: [s * 0.010, 0.022, 0], rot: [0, 0, s * -0.22], mat: M.flat, color: '#f6c33f', ao: '', pat: 'stripes', pal: 'brown', uv: (p, u) => [0, p.y < -0.005 ? u * 6 : 0.08] });
    limb(b, d, 'arm', s, [[-0.05, 0.034], [0.03, 0.054], [0.25, 0.048], [0.52, 0.044], [0.72, 0.047]], { mat: M.enamel, color: RED, ao: '' });
    b.add(loft([{ y: -0.076, w: 0.050 }, { y: -0.084, w: 0.060 }, { y: -0.150, w: 0.064 }, { y: -0.158, w: 0.050 }], { seg: 10, sub: 1, bot: true }), { bone: 'armL' + t, mat: M.enamel, color: NAVY, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1.08 - v] }); hand(b, s, 1.05, WHITE, M.cloth);
    limb(b, d, 'leg', s, [[-0.06, 0.058], [0.06, 0.070], [0.35, 0.060], [0.60, 0.050], [0.80, 0.046]], { mat: M.cloth, color: NAVY, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u) => [0, 0.16 + (u - (s > 0 ? 0.75 : 0.25)) * 1.3] });
    b.add(loft([{ y: -0.050, w: 0.058 }, { y: -0.058, w: 0.067, f: 0.072 }, { y: -0.092, w: 0.061 }, { y: -0.150, w: 0.050 }, { y: -0.235, w: 0.050 }], { seg: 10, sub: 1, top: true }), { bone: 'legL' + t, mat: M.enamel, color: BLACK, ao: '' }); shoe(b, s, { w: 0.054, len: 0.150, h: 0.080, sole: 0.016, color: BLACK, soleColor: '#8d95ad', toe: 0.006, mat: M.enamel });
  });
  // the leg that came last out of the ladle: soldered twice, a little short
  b.add(loft([{ y: 0.030, w: 0.058 }, { y: 0.024, w: 0.066 }, { y: -0.020, w: 0.064 }, { y: -0.028, w: 0.054 }], { seg: 10, sub: 1 }), { bone: 'legLR', mat: M.tin, color: '#dbe4f4', ao: '' });
  // white cross belts and a cartridge box
  for (const s of [1, -1]) b.add(tube([[s * 0.112, 0.838, 0.010], [s * 0.098, 0.796, 0.112], [0, 0.690, 0.140], [s * -0.092, 0.600, 0.116], [s * -0.132, 0.580, 0.020], [s * -0.080, 0.610, -0.110], [s * 0.040, 0.740, -0.128], [s * 0.112, 0.838, -0.010]], 0.023, 4, 18, 0.30, [0, 0, 1]), { bone: 'chest', abs: true, mat: M.cloth, color: WHITE, ao: '' });
  b.add(rbox(0.056, 0.046, 0.032, 0.010), { bone: 'chest', abs: true, at: [0, 0.640, -0.150], mat: M.enamel, color: BLACK, ao: '' }); b.add(ball(0.016, 7, 1, 0.5), { bone: 'chest', abs: true, at: [0, 0.632, -0.184], mat: M.brass, color: BRASS, ao: '', fine: true });
  props(b, d);
}
function build(b: FigureBuilder, d: Dims): void {
  tinnBody(b, d);
  // ---- crossbow
  const C = 'bow'; b.add(loft([{ y: -0.220, w: 0.024, f: 0.046, b: 0.052, z: -0.018, e: 3 }, { y: -0.130, w: 0.024, f: 0.034, b: 0.034, z: -0.010, e: 3 }, { y: -0.040, w: 0.026, f: 0.026, b: 0.030, e: 3 }, { y: 0.160, w: 0.028, f: 0.026, b: 0.030, e: 3 }, { y: 0.300, w: 0.030, f: 0.024, b: 0.026, e: 3 }], { seg: 8, sub: 1, top: true, bot: true }).rotateX(Math.PI / 2).rotateZ(Math.PI), { bone: C, mat: M.paintwood, color: '#b8683a', ao: '', pat: 'wood', pal: 'brown' });
  b.add(rbox(0.034, 0.016, 0.040, 0.008), { bone: C, at: [0, 0.004, 0.268], mat: M.brass, color: BRASS, ao: '' }); b.add(rbox(0.010, 0.030, 0.012, 0.004), { bone: C, at: [0, -0.052, -0.055], mat: M.brass, color: BRASS, ao: '', fine: true }); b.add(rbox(0.031, 0.020, 0.018, 0.006), { bone: C, at: [0, 0.012, -0.045], mat: M.steel, color: '#c9d3e4', ao: '', fine: true });
  b.add(tube([[-0.034, -0.02, 0.292], [-0.040, -0.02, 0.345], [0, -0.02, 0.372], [0.040, -0.02, 0.345], [0.034, -0.02, 0.292]], 0.009, 5, 8), { bone: C, mat: M.steel, color: '#c9d3e4', ao: '', fine: true });
  for (const sg of [1, -1]) b.add(tube([[0, 0.012, 0.272], [sg * 0.12, 0.012, 0.284], [sg * 0.25, 0.012, 0.240], [sg * 0.345, 0.012, 0.176], [sg * 0.385, 0.012, 0.186]], (t) => lerp(0.032, 0.016, t), 6, 10, 0.62, [0, 0, 1]), { bone: C, bone2: sg > 0 ? 'limbU' : 'limbL', w: (x) => { const t = (Math.abs(x) - 0.02) / 0.34; return t <= 0 ? 0 : Math.min(1, Math.sqrt(t) * 1.02); }, mat: M.steel, color: '#cfd9ec', ao: '' });
  strings(b, 0.0065, '#fff6df'); arrow(b, 'arrow', { tint: true, len: 0.30, r: 0.012, tip: 'bolt', vanes: 2 });
}
export function star(n: number, r: number, q: number): [number, number][] { return Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? q : r; return [Math.sin(a) * k, Math.cos(a) * k]; }); }

const g1 = track([0, 0], [0.09, 0.0], [0.32, 1, 'out'], [0.50, 1.05]), TMP = new THREE.Vector3();
export const tinn: HeroSpec = {
  id: 'tinn', name: 'Tinn', dims: D, weapon: W, face: FACE,
  style: { cycle: 2.05, stride: 0.46, lift: 0.17, bounce: 0.032, lean: 0.18, width: 1.0, sway: 0.7, stance: 0.094, limp: 0.35 },
  bones: [{ name: 'hat', parent: 'head', at: [0, D.neckY + 0.428, -0.010] }], chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.16, 0.0], r: 0.165 }, { bone: 'hips', at: [0, -0.04, 0], r: 0.150 }],
  build,
  idle(p, t, f) {
    // attention, more or less. The bent leg gives him away; now and then he pushes the shako back up, or clicks his heels and salutes
    p.hy -= 0.008; p.hr += 0.045; p.cr -= 0.05; p.cp -= 0.06; p.np += 0.02; p.frz += 0.05; p.bx = -0.02; p.by = -0.66; p.bz = 0.70; p.bp = -0.86; p.bw = 0.95; p.br = -0.15; p.rn = 1; p.lb = 1; p.dr = 1; p.ar = 0;
    const c = t % 11, tw = smooth(3.2, 3.5, c) * (1 - smooth(4.6, 5.0, c)); // pushes the shako out of his eyes
    if (tw > 0) { const s = ring(Math.max(0, c - 3.6), 2, 4) * 0.05; p.rn = 1 - tw; p.rx = lerp(p.rx, -0.30, tw); p.ry = lerp(p.ry, 1.16 + s, tw); p.rz = lerp(p.rz, 0.62, tw); p.er = tw; p.np -= 0.12 * tw; p.nr -= 0.05 * tw; if (f.idleT > 0 && c > 3.5 && c < 3.6) f.st.hat = 0.9; f.gaze = [0, 0.9]; }
    const sal = smooth(8.1, 8.3, c) * (1 - smooth(9.5, 9.8, c)); if (sal > 0) { p.rn = Math.min(p.rn, 1 - sal); p.rx = lerp(p.rx, -0.66, sal); p.ry = lerp(p.ry, 0.92, sal); p.rz = lerp(p.rz, 0.55, sal); p.er = lerp(p.er, 1, sal); p.hy += 0.018 * sal; p.cp -= 0.06 * sal; p.ny *= 1 - sal; p.frz -= 0.05 * sal; if (sal > 0.5) f.want = 'proud'; if (c > 8.28 && c < 8.31) f.kick(0.4); }
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.02 - w * 0.06; p.by = -0.50 + Math.abs(w) * 0.05; p.bz = 0.76; p.bp = -0.50 - w * 0.06; p.bw = 0.72; p.br = -0.1; p.rn = 1; p.dr = 1; p.ar = 1; },
  perf: {
    /** Punch Bolt: he braces, winds it one click too far, holds, and is pushed backwards by it */
    q: { dur: 1.0, in: 0.06, out: 0.24, run(p, t, f) {
      const w = g1(t), fire = t > 0.50 ? ring(t - 0.50, 2.4, 5.5) : 0, ar = f.arNow, up = smooth(0.22, 0.33, t); p.uy = ar; p.cy = ar - 0.5; p.ny = ar - 0.05; p.rn = 1; p.lb = 1; p.g1 = (1 - up) * w; p.dr = t < 0.50 ? Math.max(w, 0.0) * 1.12 : 0; p.ar = t < 0.50 ? 1.25 : 0; p.bx = lerp(-0.05, -0.26, up); p.by = lerp(-0.72, -0.10, up) + fire * 0.18; p.bz = lerp(0.55, 0.70, up) - fire * 0.42; p.bp = lerp(0.65, 0, up) - fire * 0.65; p.br = 0;
      p.cp = lerp(0.42, 0.22, up) - fire * 0.50; p.np = lerp(0.30, 0.10, up) - fire * 0.2; p.hy = -0.12 * smooth(0, 0.18, t); p.hz = -0.02 - Math.max(0, fire) * 0.10; p.flz += 0.19; p.frz -= 0.16; p.flw = ar * 0.4 + 0.1; p.frw = ar * 0.4 - 0.7; p.er = 0.6; f.want = t < 0.5 ? 'determined' : 'shout'; if (f.cue(0.50)) { f.kick(-2.6); f.st.hat = 1.9; } } },
    /** Hold the Line: a stamp that shakes the shelf, crossbow raised, a very small roar */
    r: { dur: 1.25, in: 0.07, out: 0.28, run(p, t, f) {
      const up = smooth(0, 0.16, t) * (1 - smooth(0.20, 0.27, t)), st = t > 0.27 ? ring(t - 0.27, 3, 7) : 0, sh = smooth(0.30, 0.42, t) * (1 - smooth(1.02, 1.2, t)), ar = f.arNow; p.uy = ar; p.cy = ar - 0.1; p.ny = ar; p.lb = 1; p.rn = 0; p.ar = 1; p.dr = 1;
      p.frz += 0.20 * up; p.fry += 0.24 * up; p.frp = -0.2 * up; p.frx -= 0.05 + 0.05 * sh; p.flx += 0.04 + 0.05 * sh; p.hy = 0.02 * up - 0.07 * (t > 0.27 ? 1 : 0) * (1 - sh * 0.3) - st * 0.03; p.cp = -0.16 * up + 0.05 - 0.24 * sh + st * 0.12; p.np = -0.20 * sh; p.bx = lerp(0.35, 0.62, sh); p.by = lerp(-0.2, 1.08, sh); p.bz = lerp(0.5, 0.25, sh); p.bp = lerp(-0.6, -1.25, sh); p.bw = 0.2; p.el = 0.9; p.rx = lerp(-0.6, -0.92, sh); p.ry = lerp(-0.7, -0.48, sh); p.rz = lerp(0.3, 0.02, sh); p.er = 0.2; p.nr = Math.sin(t * 46) * 0.022 * sh; f.want = t < 0.27 ? 'determined' : 'shout'; if (f.cue(0.27)) { f.kick(-3); f.st.hat = 1.6; } } },
  },
  early(f, dt) {
    // the shako is a loose fit
    const S = f.st; let y = S.hatY ?? 0, v = S.hatV ?? 0; if (S.hat) { v = S.hat; S.hat = 0; } if (f.perf?.name === 'startle') v = 1.2; for (let n = Math.ceil(dt * 240), h = dt / n; n > 0; n--) { v -= 14 * h; y += v * h; if (y < 0) { y = 0; v = Math.abs(v) > 0.4 ? -v * 0.35 : 0; } } S.hatY = y; S.hatV = v;
    const r = f.rig, h = r.index('hat'); r.fk(h, -0.10 + y * 0.5, 0, 0.07 + y * 0.6); r.set(h, r.pos[h].addScaledVector(TMP.set(0, 1, 0).applyQuaternion(r.quat[h]), y), r.quat[h], r.scale[h]);
  },
};
