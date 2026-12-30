/** Flint — the last match in the box. Small, loud, a head of sulphur hair that burns at the tips, a jacket cut from the matchbox itself. */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { FigureBuilder, M, ball, lathe, loft, plate, rbox, sheet, tube, type P3 } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { BRASS, arrow, bowLimbs, hair, hand, head, limb, props, ribbon, shoe, strings, type LockDef } from './parts';
import type { Dims, HeroSpec, WeaponDef } from './figure';
import { track } from './pose';

const D: Dims = { hipY: 0.470, hipW: 0.070, legU: 0.190, legL: 0.185, ankleY: 0.090, waistY: 0.515, neckY: 0.805, shoulderY: 0.745, shoulderW: 0.130, armU: 0.165, armL: 0.175, eyeY: 0.222, topY: 0.530 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.45, -0.115], tipL: [0, -0.45, -0.115], limbAt: 0.05, brace: 0.115, draw: 0.28, bend: 0.34, reach: [-0.50, 0.30, -0.62] };
const WOOD = '#f7d49a', RED = '#d6281c', MUST = '#f2ae2b', CHAR = '#3a3140', EMBER = '#ff7a22';
const FACE: FaceStyle = {
  eye: { x: 0.098, w: 0.057, h: 0.054, inner: -0.010, outer: 0.013, peak: 0.30, square: 2.8, lash: 0.0145, wing: [0.011, 0.007], colour: '#3a1a16' },
  iris: { w: 0.038, h: 0.049, top: '#b8481a', mid: '#f58a1f', low: '#ffe25a', ring: '#5c1c14', pupil: '#3a120e' },
  brow: { y: 0.092, w: 0.050, t: 0.0220, arch: 0.004, colour: '#8c1a14', block: 1 }, mouth: { y: -0.104, w: 0.040, line: '#7e2c22', fang: true },
  skin: { base: '#ffd6a4', shade: '#ec9f6c', line: '#c27a4c', blush: '#f0643c' },
  marks(g, s) { // soot on the nose and one cheek, a sticking plaster on the other
    g.globalAlpha = 0.72; g.fillStyle = '#6a4a4c'; g.beginPath(); g.ellipse(-0.142, -0.066, 0.022, 0.0125, 0.35, 0, 7); g.fill(); g.beginPath(); g.ellipse(-0.118, -0.084, 0.0085, 0.006, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.save(); g.translate(0.146, -0.074); g.rotate(-0.5); g.fillStyle = '#fff0d8'; g.fillRect(-0.027, -0.0105, 0.054, 0.021); g.fillStyle = '#f3b98a'; g.fillRect(-0.010, -0.0105, 0.020, 0.021); g.strokeStyle = s.line; g.lineWidth = 0.0032; g.strokeRect(-0.027, -0.0105, 0.054, 0.021); g.restore();
    brush(g, (t) => [-0.008 + 0.016 * t, -0.056 - 0.003 * Math.sin(t * 3)], (t) => 0.0058 * Math.sin(Math.PI * (0.15 + 0.7 * t)), s.line, 8);
  },
};
const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]], SC = D.neckY - 0.015;
const CHAINS: ChainDef[] = [
  { name: 'fire', parent: 'head', pts: [L([0.01, 0.47, -0.04]), L([0.03, 0.66, -0.07]), L([0.06, 0.86, -0.10])], hz: 2.5, damp: 0.24, lag: 0.034, max: 0.8, wave: 0.05 },
  { name: 'mane', parent: 'head', pts: [L([0, 0.32, -0.20]), L([0, 0.30, -0.38]), L([0, 0.32, -0.52])], hz: 2.3, damp: 0.26, lag: 0.034, max: 0.8, wave: 0.04 },
  { name: 'scarfA', parent: 'chest', pts: [[-0.070, SC, -0.120], [-0.100, SC - 0.075, -0.205], [-0.120, SC - 0.185, -0.245], [-0.130, SC - 0.305, -0.255], [-0.135, SC - 0.420, -0.245]], hz: 1.35, damp: 0.30, lag: 0.085, max: 1.15, hang: 0.3, wave: 0.07, soft: 0.88 },
  { name: 'scarfB', parent: 'chest', pts: [[-0.020, SC, -0.130], [0.010, SC - 0.090, -0.205], [0.030, SC - 0.190, -0.230], [0.040, SC - 0.290, -0.225]], hz: 1.5, damp: 0.30, lag: 0.080, max: 1.15, hang: 0.3, wave: 0.07, soft: 0.88 },
];
/** everything but what he carries */
export function flintBody(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: FACE.skin.base, cheek: 0.226, skull: 0.240, jaw: 0.066 });
  // ---- hair: a bonfire. Every lock starts dark red and ends in flame
  const c: P3 = [0, 0.27, -0.02], R = { root: 1.0, belly: 0.16, th: 0.55 }, top: LockDef[] = [
    { pts: [[0.00, 0.36, -0.03], [0.00, 0.56, -0.06], [0.06, 0.74, -0.05], [0.05, 0.95, -0.14]], w: 0.165, chain: ['fire', 2], steps: 8, ...R }, { pts: [[-0.08, 0.36, -0.03], [-0.13, 0.53, -0.05], [-0.13, 0.67, -0.03], [-0.23, 0.83, -0.11]], w: 0.135, chain: ['fire', 2], ...R }, { pts: [[0.10, 0.36, -0.03], [0.16, 0.51, -0.06], [0.18, 0.62, -0.05], [0.31, 0.75, -0.14]], w: 0.135, chain: ['fire', 2], ...R },
    { pts: [[-0.03, 0.40, 0.06], [-0.04, 0.54, 0.10], [-0.04, 0.63, 0.15], [-0.12, 0.74, 0.14]], w: 0.110, ...R }, { pts: [[0.08, 0.40, 0.05], [0.10, 0.52, 0.10], [0.11, 0.59, 0.15], [0.21, 0.67, 0.14]], w: 0.100, ...R },
  ], front: LockDef[] = [
    { pts: [[-0.01, 0.46, 0.06], [-0.02, 0.475, 0.20], [-0.060, 0.385, 0.280], [-0.040, 0.275, 0.285]], w: 0.082, root: 0.9 }, { pts: [[0.04, 0.46, 0.06], [0.075, 0.475, 0.19], [0.055, 0.385, 0.275], [0.100, 0.295, 0.275]], w: 0.074, root: 0.9 },
    { pts: [[-0.06, 0.46, 0.04], [-0.140, 0.460, 0.15], [-0.178, 0.365, 0.220], [-0.150, 0.262, 0.240]], w: 0.080, root: 0.9 }, { pts: [[0.08, 0.46, 0.04], [0.160, 0.455, 0.14], [0.200, 0.360, 0.200], [0.222, 0.262, 0.205]], w: 0.076, root: 0.9 },
    ...[1, -1].flatMap((s): LockDef[] => [{ pts: [[s * 0.10, 0.40, 0.0], [s * 0.245, 0.42, 0.03], [s * 0.315, 0.33, 0.04], [s * 0.390, 0.27, -0.01]], w: 0.110, ...R }, { pts: [[s * 0.15, 0.34, -0.01], [s * 0.250, 0.27, 0.055], [s * 0.262, 0.175, 0.075], [s * 0.305, 0.085, 0.050]], w: 0.078, root: 0.95 }, { pts: [[s * 0.08, 0.38, -0.05], [s * 0.23, 0.47, -0.07], [s * 0.32, 0.49, -0.08], [s * 0.45, 0.57, -0.17]], w: 0.120, ...R }]),
  ], backs: LockDef[] = [
    { pts: [[0, 0.34, -0.08], [0.0, 0.40, -0.28], [0.02, 0.35, -0.41], [0.03, 0.40, -0.60]], w: 0.160, chain: ['mane', 2], ...R }, { pts: [[-0.06, 0.30, -0.08], [-0.15, 0.28, -0.24], [-0.19, 0.20, -0.33], [-0.29, 0.20, -0.46]], w: 0.135, chain: ['mane', 2], ...R }, { pts: [[0.06, 0.30, -0.08], [0.16, 0.28, -0.24], [0.20, 0.19, -0.32], [0.31, 0.18, -0.43]], w: 0.135, chain: ['mane', 2], ...R },
    { pts: [[0, 0.26, -0.08], [0.0, 0.16, -0.25], [-0.01, 0.07, -0.31], [0.0, 0.00, -0.42]], w: 0.135, chain: ['mane', 2], ...R }, ...[1, -1].map((s): LockDef => ({ pts: [[s * 0.10, 0.26, -0.06], [s * 0.19, 0.17, -0.15], [s * 0.21, 0.08, -0.18], [s * 0.28, 0.01, -0.25]], w: 0.105, ...R })), { pts: [[0, 0.38, -0.05], [-0.01, 0.56, -0.20], [-0.04, 0.60, -0.29], [-0.06, 0.74, -0.44]], w: 0.150, chain: ['mane', 2], ...R },
  ]; hair(b, [...top, ...front, ...backs], RED, d, { mat: M.sulphur, centre: c, band: 0.42 });
  b.add(ball(0.262, 14, 0.98, 0.98), { bone: 'head', at: [0, 0.285, -0.030], mat: M.flat, color: '#a81a1c', ao: '', keep: (p) => p.z < 0.12 && p.y > -0.18 });
  // ---- jacket cut from a matchbox: wide, short, collar up; dark shirt under it
  b.add(loft([{ y: 0.440, w: 0.100, f: 0.092 }, { y: 0.500, w: 0.104, f: 0.094 }, { y: 0.640, w: 0.116, f: 0.100 }, { y: 0.750, w: 0.110, f: 0.088 }, { y: 0.790, w: 0.056, f: 0.056 }], { seg: 14, sub: 1 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.47, 0.55, p.y)], mat: M.cloth, color: CHAR, ao: 'body' });
  const J = (u: number, v: number, o: THREE.Vector3): void => { const a = lerp(-2.62, 2.62, u), k = Math.sin(v * Math.PI), y = lerp(0.775, 0.452, v), r = lerp(0.092, 0.172, smooth(0, 0.34, v)) + 0.014 * k; o.set(Math.sin(a) * r * 1.10, y - 0.012 * Math.cos(a), -Math.cos(a) * r * 0.98 + 0.004); };
  b.add(sheet(J, 16, 5, { thick: 0.024, flip: true }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 0.75 * (1 - smooth(0.46, 0.60, p.y))], mat: M.paper, color: MUST, ao: 'body', aoMul: 0.7 });
  b.add(sheet((u, v, o) => { J(lerp(0.36, 0.64, u), lerp(0.20, 0.90, v), o); o.z -= 0.014; }, 5, 3, { single: true, flip: true, thick: 0.004 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 0.75 * (1 - smooth(0.46, 0.60, p.y))], mat: M.paper, color: '#fff1cf', pat: 'label', pal: 'red', ao: '', ink: 0.4, uv: (_p, u, v) => [1 - u, 1 - v], fine: true });
  b.add(sheet((u, v, o) => { J(u, 1.0 - v * 0.12, o); o.x *= 1.035; o.z *= 1.035; }, 16, 1, { thick: 0.024, flip: false }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 0.75 * (1 - smooth(0.46, 0.60, p.y))], mat: M.paper, color: '#8b3f2c', ao: '', pat: 'dots', pal: 'brown', uv: (_p, u, v) => [u * 5, v * 0.4] });
  // ---- arms in sleeves two sizes too big, shorts, bare match legs, burnt boots
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.06, 0.040], [0.03, 0.064], [0.28, 0.062], [0.55, 0.064], [0.66, 0.068]], { mat: M.paper, color: MUST, ao: '' });
    b.add(loft([{ y: -0.040, w: 0.058 }, { y: -0.050, w: 0.074 }, { y: -0.098, w: 0.078 }, { y: -0.106, w: 0.066 }], { seg: 10, sub: 1, bot: true }), { bone: 'armL' + t, mat: M.paper, color: '#fff1cf', ao: '' }); b.add(loft([{ y: -0.090, w: 0.034 }, { y: -0.160, w: 0.032 }], { seg: 7, sub: 1 }), { bone: 'armL' + t, mat: M.skin, color: FACE.skin.base, ao: '' });
    hand(b, s, 1.06, CHAR, M.cloth); b.add(plate([[-0.03, -0.02], [-0.03, 0.02], [0.03, 0.02], [0.03, -0.02]], 0.02, 0.005), { bone: 'hand' + t, at: [0, 0.036, 0], rot: [1.57, 0, 0], mat: M.flat, color: EMBER, ao: '', fine: true });
    limb(b, d, 'leg', s, [[-0.04, 0.060], [0.10, 0.078], [0.44, 0.076], [0.45, 0.034], [0.60, 0.032], [1.0, 0.031]], { mat: M.birch, color: (p) => (p.y > d.ankleY + d.legL + d.legU - 0.442 * (d.legU + d.legL) ? CHAR : WOOD), ao: '', seg: 9 });
    b.add(loft([{ y: -0.100, w: 0.046 }, { y: -0.108, w: 0.066 }, { y: -0.150, w: 0.070 }, { y: -0.158, w: 0.060 }, { y: -0.215, w: 0.060 }], { seg: 10, sub: 1, top: true }), { bone: 'legL' + t, mat: M.leather, color: (_p, _u, v) => (v < 0.3 ? CHAR : '#5d4a55'), ao: '' });
    shoe(b, s, { w: 0.070, len: 0.165, h: 0.090, sole: 0.028, color: CHAR, soleColor: EMBER, toe: 0.012, mat: M.leather });
  });
  b.add(loft([{ y: 0.424, w: 0.112, f: 0.104 }, { y: 0.470, w: 0.120, f: 0.108 }, { y: 0.505, w: 0.108, f: 0.096 }], { seg: 12, sub: 1, bot: true, top: true }), { bone: 'hips', abs: true, mat: M.cloth, color: CHAR, ao: '' }); b.add(rbox(0.026, 0.018, 0.010, 0.005), { bone: 'hips', abs: true, at: [0, 0.490, 0.106], mat: M.brass, color: BRASS, ao: '', fine: true });
  // ---- the scarf, wound twice; two long tails
  b.add(tube([[0, -0.030, 0.128], [0.100, -0.028, 0.088], [0.134, -0.012, 0.0], [0.096, 0.004, -0.092], [0, 0.012, -0.124], [-0.096, 0.004, -0.092], [-0.134, -0.012, 0.0], [-0.100, -0.030, 0.088], [0, -0.036, 0.130]], (t) => 0.043 + 0.006 * Math.sin(t * 40), 7, 20, 0.95, [0, 1, 0]), { bone: 'chest', abs: true, at: [0, d.neckY + 0.002, 0], mat: M.cloth, tint: true, ao: 'body', aoMul: 0.6 }); b.add(ball(0.044, 7, 1, 0.8), { bone: 'chest', abs: true, at: [-0.050, SC + 0.008, -0.126], mat: M.cloth, tint: true, ao: '' });
  ribbon(b, 'scarfA', 4, CHAINS[2].pts, (t) => 0.034 + 0.028 * t, { mat: M.cloth, tint: true, ao: '', side: [1, 0, 0.1], cut: 0.20, nv: 9, pat: 'stripes', pal: 'cream', uv: (_p, u, v) => [u, v > 0.80 ? 0.5 + (v - 0.80) * 1.0 : 0.12] });
  ribbon(b, 'scarfB', 3, CHAINS[3].pts, (t) => 0.032 + 0.024 * t, { mat: M.cloth, tint: true, color: '#e6e0e8', ao: '', side: [1, 0, -0.1], cut: 0.20, nv: 7 });
  props(b, d);
}
function build(b: FigureBuilder, d: Dims): void {
  flintBody(b, d);
  // ---- bow: a branch from last night's fire, still glowing at both ends
  bowLimbs(b, W, { mat: M.darkwood, color: (_p, _u, v) => (v > 0.90 ? '#ffb23c' : v > 0.80 ? '#ff6a1e' : '#43323c'), pts: [[0, 0, 0.004], [0, 0.09, 0.030], [0, 0.20, 0.016], [0, 0.32, -0.052], [0, 0.42, -0.112], [0.01, 0.52, -0.088]], r: (t) => lerp(0.030, 0.010, t) + 0.004 * Math.sin(t * 17), flat: 0.85, steps: 13, pat: 'wood', pal: 'orange' });
  b.add(lathe([[0.026, -0.060], [0.034, -0.052, 0], [0.034, 0.052, 0], [0.026, 0.060]], 8), { bone: 'bow', at: [0, 0, 0.010], mat: M.cloth, tint: true, ao: '' });
  strings(b, 0.0055, '#ffd9a0'); arrow(b, 'arrow', { tip: 'match', tint: true, len: 0.47, r: 0.011, shaft: WOOD });
}
const curl = track([0, 0], [0.30, 1, 'io'], [0.50, 1.05], [0.60, -0.55, 'out'], [0.80, -0.55], [0.98, 0]);
export const flint: HeroSpec = {
  id: 'flint', name: 'Flint', dims: D, weapon: W, face: FACE,
  style: { cycle: 2.15, stride: 0.50, lift: 0.24, bounce: 0.046, lean: 0.34, width: 0.85, sway: 1.25, stance: 0.096 },
  bones: [], chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.17, 0], r: 0.150 }, { bone: 'chest', at: [0, 0.02, 0], r: 0.165 }, { bone: 'hips', at: [0, -0.10, 0], r: 0.14 }], build,
  idle(p, t, f) {
    // cannot stand still: bounces on his toes, scratches his head so that it sparks, twirls the bow
    const bo = Math.abs(Math.sin(f.t * 3.3)); p.hy += 0.012 * bo - 0.008; p.cp += 0.03; p.np -= 0.04 * bo; p.bx = 0.86; p.by = -0.72; p.bz = 0.24; p.bp = 0.85 + Math.sin(f.t * 3.3) * 0.06; p.br = -0.15; p.rx = -0.62; p.ry = -0.80 + 0.03 * bo; p.rz = 0.12; p.nr += Math.sin(f.t * 1.65) * 0.07; f.want = 'smirk';
    const c = t % 8.5, sc = smooth(3.0, 3.2, c) * (1 - smooth(4.7, 5.0, c)); if (sc > 0) { const s = Math.sin(c * 26) * 0.05; p.rx = lerp(p.rx, -0.62, sc); p.ry = lerp(p.ry, 1.16 + s, sc); p.rz = lerp(p.rz, 0.10 + s, sc); p.er = sc; p.nr += 0.20 * sc; f.want = 'effort'; f.st.itch = sc; } else f.st.itch = 0;
    const sp = smooth(6.2, 6.4, c) * (1 - smooth(7.4, 7.6, c)); if (sp > 0) { p.br += c > 7.4 ? 12.566 : (c - 6.2) * 10.472; p.bx = lerp(p.bx, 0.75, sp); p.by = lerp(p.by, -0.15, sp); p.bz = lerp(p.bz, 0.75, sp); p.bp = lerp(p.bp, 0, sp); p.ny += 0.3 * sp; f.want = 'joy'; }
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.92; p.by = -0.32 + Math.abs(w) * 0.06; p.bz = -0.25 - w * 0.25; p.bp = 1.25; p.br = 0.35; p.rx = -0.75; p.ry = -0.30; p.rz = -0.25 + w * 0.55; p.er = 0.5; },
  perf: {
    /** Strike: he drags his own head along the ground like a match, and comes up burning */
    q: { dur: 0.86, in: 0.05, out: 0.22, run(p, t, f) {
      const go = smooth(0, 0.10, t), fl = smooth(0.30, 0.40, t); p.cp = lerp(1.55, -0.22, fl); p.hp = lerp(0.85, 0, fl); p.np = lerp(1.45, -0.18, fl); p.ny = p.cy = 0; p.uy = 0; p.hy = lerp(-0.16, 0.03, fl); p.hz = lerp(0.05, 0, fl); p.lift = Math.sin(clamp01((t - 0.34) / 0.36) * Math.PI) * 0.22; p.nr = Math.sin(t * 60) * 0.05 * (1 - fl); p.bx = 0.9; p.by = lerp(0.2, 0.62, fl); p.bz = lerp(-0.8, 0.1, fl); p.bp = 1.2; p.rx = -0.95; p.ry = lerp(0.3, 0.80, fl); p.rz = lerp(-0.7, 0.1, fl); p.er = 0.8; p.rn = 0; p.dr = 0; p.ar = 0;
      p.flz = lerp(-0.40, 0.12, fl); p.fly = 0.10 * (1 - fl) + 0.10 * p.lift * 5 * 0.5; p.flp = lerp(1.3, 0.3, fl); p.frz = lerp(-0.18, -0.12, fl); p.frp = lerp(0.8, 0.5, fl); f.st.burn = Math.max(f.st.burn ?? 0, 1.3 * go); f.want = fl > 0.4 ? 'joy' : 'effort'; if (f.cue(0.34)) f.kick(2.6); if (f.cue(0.70)) f.kick(-1.8); } },
    /** Bonfire: curls up tight, spins, holds his breath, and goes off */
    r: { dur: 1.2, in: 0.07, out: 0.24, run(p, t, f) {
      const c = curl(t), k = Math.max(0, c), x = Math.max(0, -c); p.spin = smooth(0.05, 0.50, t) ** 1.6 * Math.PI * 4; p.hy = -0.19 * k; p.lift = 0.10 * smooth(0.2, 0.5, t) * (1 - smooth(0.80, 0.93, t)) + 0.44 * Math.sin(clamp01((t - 0.50) / 0.42) * Math.PI); p.cp = 0.75 * k - 0.42 * x; p.np = 0.70 * k - 0.45 * x; p.uy = p.cy = 0; p.ny = 0; p.rn = 0; p.ar = p.dr = 0; p.bx = lerp(0.35, 1.25, x * 1.8); p.by = lerp(-0.35, 0.45, x * 1.8); p.bz = lerp(0.55, -0.1, x * 1.8); p.bp = 0.9; p.rx = lerp(-0.35, -1.25, x * 1.8); p.ry = lerp(-0.35, 0.45, x * 1.8); p.rz = lerp(0.55, -0.1, x * 1.8); p.el = p.er = 0.8;
      p.flz = 0.10 * k; p.fly = 0.16 * k + 0.10 * x; p.frz = 0.10 * k; p.fry = 0.16 * k + 0.10 * x; p.flx = 0.14 * x * 1.8; p.frx = -0.14 * x * 1.8; p.flp = p.frp = 0.8 * x; f.want = k > 0.2 ? 'effort' : 'shout'; f.st.burn = Math.max(f.st.burn ?? 0, 0.6 + 1.4 * smooth(0.1, 0.5, t)); if (f.cue(0.50)) f.kick(3.4); if (f.cue(0.92)) f.kick(-2.6); } },
  },
  late(f, dt) { // how much of him is on fire: a glow at rest, a flare when he shoots, a roar for Q and R
    const S = f.st; S.burn = damp(S.burn ?? 0, 0, 2.4, dt); const want = 0.34 + 0.40 * f.aimW + 0.12 * f.mv + (S.itch ?? 0) * 0.35 + S.burn; S.fire = damp(S.fire ?? 0.34, want, want > (S.fire ?? 0) ? 14 : 3.5, dt); f.ember = Math.min(1.25, S.fire * (0.94 + 0.06 * Math.sin(f.t * 13) * Math.sin(f.t * 7.7)));
  },
};
