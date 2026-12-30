/** Music box: rosewood, a steel comb, a waltz with one note missing. 2: little theatre. 3: gramophone horn. 4a: waltz under glass. 4b: cradle moon. */
import * as THREE from 'three';
import { spline2, turned, type Mod, type V2, type V3 } from '../mod';
import type { Build, Frame, Rig } from '../rig';
import { M, cloth, felt, metal, paint, porcelain, wood, type Surf } from '../surf';
import { glassS } from '../glass';
import { Q, type TowerFx } from '../fx';
import { TAU, clamp01, kick, plinth, screw, wob } from '../parts';

const _a = new THREE.Vector3(), GOLDC = new THREE.Color('#ffd98c'), BLUEC = new THREE.Color('#a9c4ff'), ROSEC = new THREE.Color('#ffb3bd');
const RW = wood('#6b2c25', 0.95, 0.34), SKIN = porcelain('#f7dcc6'), HAIR = paint('#4a2a1c', 0.7, 0.4), PINKC = cloth('#f3b3b8', 0.7), WHITEC = cloth('#fbeeea', 0.8), GILT = metal('#ffcf66', 0.2, 0.3);
/** open box with a velvet tray; top rim at h */
function tray(b: Mod, w: number, h: number, d: number, S: Surf, lvl: number, ink: 'borderB' | 'borderA' | 'staff' | null = null): void {
  const t = 0.09; for (const z of [1, -1]) b.box(S, w, h, t, 0, 0, z * (d / 2 - t / 2), { b: 0.025, grain: 'x' }); for (const s of [1, -1]) b.box(S, t, h, d - t * 1.5, s * (w / 2 - t / 2), 0, 0, { b: 0.022, grain: 'z' });
  b.box(M.velvet, w - t, 0.05, d - t, 0, lvl, 0, { b: 0 }); b.box(S, w + 0.1, 0.09, d + 0.1, 0, -0.01, 0, { b: 0.03, grain: 'x' }); for (const z of [1, -1]) b.box(GILT, w + 0.012, 0.022, 0.02, 0, h - 0.1, z * (d / 2), { b: 0.005 }); for (const s of [1, -1]) b.box(GILT, 0.02, 0.022, d + 0.012, (s * w) / 2, h - 0.1, 0, { b: 0.005 });
  if (ink) b.card(S, ink, w * 0.74, w * 0.74 * 0.25, 0, h * 0.47, d / 2 + 0.004); for (const s of [1, -1]) for (const z of [1, -1]) b.box(GILT, 0.1, 0.1, 0.016, s * (w / 2 - 0.06), h - 0.12, z * (d / 2 + 0.004), { b: 0.004 });
}
/** pinned cylinder along X, axis at the origin; joint 'cyl' */
function cylinder(b: Mod, l: number, r: number, n = 40): void {
  b.part('cyl', [0, 0, 0], () => b.at([0, 0, 0], () => { b.lathe(M.brass, [[0, -l / 2], [r, -l / 2], [r, l / 2], [0, l / 2]], 0, 0, 0, { b: 0.012, seg: 26 }); for (let i = 0; i < n; i++) { const a = i * 2.39996, y = ((i * 0.618) % 1 - 0.5) * l * 0.9; b.at([Math.sin(a) * r, y, Math.cos(a) * r], () => b.box(M.gold, 0.018, 0.018, 0.035, 0, 0, 0.008, { b: 0 }), [0, a, 0]); } for (const s of [1, -1]) b.lathe(GILT, [[0, -0.02], [r * 1.22, -0.02], [r * 1.22, 0.02], [0, 0.02]], 0, s * (l / 2 + 0.03), 0, { b: 0.008, seg: 20 }); }, [0, 0, Math.PI / 2]));
}
/** cylinder plus steel comb in front of it */
function movement(b: Mod, l: number, r = 0.17): void {
  cylinder(b, l, r); for (const s of [1, -1]) b.box(M.brass, 0.05, r + 0.16, 0.16, s * (l / 2 + 0.09), -r - 0.1, 0, { b: 0.014 }); b.at([0, 0.02, r + 0.02], () => { b.box(M.steel, l * 0.96, 0.03, 0.1, 0, -0.03, 0.16, { b: 0.006 }); b.box(M.brass, l * 0.98, r + 0.05, 0.08, 0, -r - 0.09, 0.17, { b: 0.014 }); const n = 13; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * l * 0.94; b.box(M.steel, (l * 0.94) / n - 0.014, 0.014, 0.13 - i * 0.003, x, -0.016, 0.06, { b: 0 }); } for (const s of [1, 0, -1]) screw(b, M.gold, 0.035, s * l * 0.36, 0.0, 0.17); });
}
/** porcelain ballerina, feet at the origin, 1.35k tall */
function dancer(b: Mod, k: number): void {
  b.at([0, 0, 0], () => {
    const T = porcelain('#f8e4da'), SH = paint('#e58d95', 0.6, 0.4); b.tube(T, (t) => 0.024 + 0.026 * t, [[0, 0.07, 0], [0, 0.32, 0.012], [0, 0.58, 0]], { n: 8, seg: 8 }); b.lathe(SH, [[0, 0], [0.018, 0], [0.034, 0.1], [0.026, 0.14], [0, 0.14]], 0, 0, 0, { b: 0.004, seg: 8 }); b.tube(T, (t) => 0.05 - 0.02 * t, [[0.03, 0.58, 0], [0.16, 0.47, 0.13], [0.1, 0.36, 0.1], [0.02, 0.31, 0.04]], { n: 9, seg: 7 }); b.ball(SH, [0.03, 0.05, 0.03], 0.02, 0.3, 0.04, { seg: 7 });
    for (const [r, y, S, dr] of [[0.41, 0.6, WHITEC, 0.05], [0.37, 0.65, PINKC, 0.03], [0.29, 0.69, WHITEC, 0.0]] as const) b.sheet(S, 40, 3, (u, w) => { const a = u * TAU, q = 0.05 + (r - 0.05) * w; return [Math.sin(a) * q, y - dr * w * w + Math.sin(u * TAU * 10) * 0.018 * w, Math.cos(a) * q]; }, { fl: () => 0 });
    b.lathe(PINKC, turned([[0.09, 0.6], [0.066, 0.68], [0.09, 0.8], [0.095, 0.85], [0.06, 0.885]], 3), 0, 0, 0, { b: 0, seg: 16, ell: 0.75 }); b.lathe(SKIN, turned([[0.075, 0.86], [0.06, 0.9], [0.026, 0.925], [0.025, 0.97]], 3), 0, 0, 0, { b: 0, seg: 12, ell: 0.8 }); b.torus(GILT, 0.068, 0.012, 0, 0.68, 0, { seg: 14 });
    b.ball(SKIN, [0.08, 0.095, 0.085], 0, 1.045, 0.008, { seg: 14 }); b.ball(HAIR, [0.087, 0.09, 0.085], 0, 1.07, -0.016, { seg: 14 }); b.ball(HAIR, 0.046, 0, 1.165, -0.045, { seg: 10 }); b.torus(GILT, 0.05, 0.01, 0, 1.135, -0.035, { seg: 12 }); for (const s of [1, -1]) { b.ball(M.black, 0.009, s * 0.03, 1.05, 0.09, { seg: 5 }); b.tube(SKIN, (t) => 0.024 - 0.008 * t, [[s * 0.085, 0.85, 0], [s * 0.24, 0.95, 0.03], [s * 0.21, 1.17, 0.04], [s * 0.05, 1.28, 0.05]], { n: 10, seg: 7 }); }
  }, undefined, k);
}
/** waltzing couple, 1.4k tall */
function couple(b: Mod, k: number): void {
  b.at([0, 0, 0], () => {
    const COAT = paint('#20304f', 0.7, 0.35), GOWN = porcelain('#e9828c'), GOWN2 = porcelain('#fbe9e4');
    b.at([0, 0, -0.17], () => { for (const s of [1, -1]) { b.tube(M.black, (t) => 0.045 + 0.02 * t, [[s * 0.07, 0.04, s * 0.05], [s * 0.065, 0.35, 0.02], [s * 0.055, 0.68, 0]], { n: 7, seg: 8 }); b.ball(M.black, [0.045, 0.035, 0.085], s * 0.07, 0.03, s * 0.05 + 0.04, { seg: 8 }); } b.lathe(COAT, turned([[0.12, 0.62], [0.105, 0.78], [0.15, 1.02], [0.13, 1.1], [0.05, 1.14]], 3), 0, 0, 0, { b: 0, seg: 18, ell: 0.72 }); b.sheet(COAT, 8, 4, (u, w) => { const x = (u - 0.5) * 2; return [x * (0.12 - w * 0.03), 0.72 - w * 0.36, -0.075 - w * 0.07 - (1 - x * x) * 0.02 + Math.abs(x) * 0.02]; }, { fl: (_u, w) => w * 0.25 }); b.box(M.white, 0.07, 0.2, 0.03, 0, 0.9, 0.095, { b: 0.01 }); b.ball(SKIN, [0.085, 0.1, 0.09], 0, 1.27, 0.01, { seg: 14 }); b.ball(paint('#2a1c16', 0.7), [0.092, 0.085, 0.092], 0, 1.31, -0.018, { seg: 14 }); b.lathe(SKIN, [[0.036, 1.12], [0.034, 1.2]], 0, 0, 0, { b: 0, seg: 10 }); for (const s of [1, -1]) b.ball(M.black, 0.009, s * 0.032, 1.275, 0.098, { seg: 5 }); b.tube(M.black, 0.01, [[-0.04, 1.235, 0.1], [0, 1.245, 0.105], [0.04, 1.235, 0.1]], { n: 5, seg: 5 }); b.tube(COAT, (t) => 0.044 - 0.012 * t, [[0.14, 1.05, 0], [0.3, 1.02, 0.12], [0.42, 1.1, 0.2]], { n: 8, seg: 8 }); b.tube(COAT, (t) => 0.044 - 0.012 * t, [[-0.14, 1.05, 0], [-0.24, 0.94, 0.1], [-0.1, 0.92, 0.26]], { n: 8, seg: 8 }); b.ball(SKIN, 0.035, 0.44, 1.11, 0.21, { seg: 8 }); });
    b.at([0, 0, 0.16], () => { b.lathe(GOWN, turned([[0.44, 0.02], [0.45, 0.06], [0.36, 0.3], [0.2, 0.58], [0.085, 0.78], [0.08, 0.82], [0.115, 0.95], [0.1, 1.0]], 4), 0, 0, 0, { b: 0, seg: 40, lobes: 10, lobe: 0.09 }); b.torus(GOWN2, 0.445, 0.035, 0, 0.05, 0, { seg: 40 }); b.torus(GOWN2, 0.35, 0.018, 0, 0.33, 0, { seg: 36 }); b.lathe(SKIN, turned([[0.095, 0.98], [0.07, 1.03], [0.03, 1.06], [0.027, 1.12]], 3), 0, 0, 0, { b: 0, seg: 12, ell: 0.8 }); b.ball(SKIN, [0.078, 0.092, 0.083], 0, 1.18, -0.005, { seg: 14 }); const BL = paint('#c98a3a', 0.7, 0.4); b.ball(BL, [0.086, 0.088, 0.084], 0, 1.21, 0.018, { seg: 14 }); b.ball(BL, 0.055, 0, 1.24, 0.09, { seg: 10 }); for (let i = 0; i < 5; i++) b.ball(i % 2 ? M.pearl : GOWN, 0.02, (i - 2) * 0.034, 1.285 - Math.abs(i - 2) * 0.012, 0.03, { seg: 6 }); b.tube(SKIN, (t) => 0.026 - 0.006 * t, [[0.1, 0.97, 0], [0.26, 1.0, -0.03], [0.42, 1.09, -0.12]], { n: 8, seg: 7 }); b.tube(SKIN, (t) => 0.026 - 0.006 * t, [[-0.1, 0.97, 0], [-0.22, 1.02, -0.12], [-0.15, 1.08, -0.3]], { n: 8, seg: 7 }); });
  }, undefined, k);
}
function key(b: Mod, k = 1): void { b.part('key', [0, 0, 0], () => { b.at([0, 0, 0], () => b.cyl(M.brass, 0.05 * k, 0.04 * k, 0.24 * k), [0, 0, -Math.PI / 2]); for (const s of [1, -1]) b.at([0.3 * k, s * 0.11 * k, 0], () => b.torus(M.brass, 0.095 * k, 0.032 * k, 0, 0, 0, { seg: 16 }), [Math.PI / 2, 0, 0]); }); }
const FEET = (b: Mod, w: number, d: number, y: number, r = 0.12): void => { for (const s of [1, -1]) for (const z of [1, -1]) b.lathe(GILT, turned([[0, 0], [r * 0.6, 0], [r, r * 0.6], [r * 0.7, r * 1.3], [r * 1.1, r * 1.6], [0, r * 1.6]], 3), s * w, y, z * d, { b: 0, seg: 14 }); };
const starPts = (s: number, k = 0.45): V2[] => { const q: V2[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? s * k : s; q.push([Math.sin(a) * r, Math.cos(a) * r]); } return q; };
/** gilded proscenium with velvet curtains, base at origin */
function theatre(b: Mod): void {
  b.drop(3, () => { const pts: V2[] = [], q: V2[] = [], W = 0.78, H = 1.0; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; pts.push([Math.cos(a) * W, H + Math.sin(a) * W * 0.92]); q.push([Math.cos(a) * (W - 0.13), H + Math.sin(a) * (W - 0.13) * 0.92]); } const outer: V2[] = [[-W, 0], [W, 0], ...pts], inner: V2[] = [[W - 0.13, 0.06], ...q, [-W + 0.13, 0.06]]; b.ext(GILT, outer, 0.16, { holes: [inner.reverse()], b: 0.025 }); b.at([0, 0, -0.05], () => b.ext(paint('#1d3152', 0.4, 0.5), outer.map(([x, y]) => [x * 0.94, y * 0.97 + 0.03] as V2), 0.03, { b: 0 })); for (let i = 0; i < 12; i++) b.ball(GILT, 0.018 + 0.012 * (i % 3), Math.sin(i * 2.4) * 0.5, 0.5 + ((i * 0.37) % 1) * 1.05, -0.028, { seg: 6 }); for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI; b.ball(M.bulb, 0.035, Math.cos(a) * (W - 0.065), H + Math.sin(a) * (W - 0.065) * 0.92, 0.09, { seg: 7 }); } });
  b.drop(4, () => { for (const s of [1, -1]) b.sheet(M.velvet, 18, 8, (u, t) => { const tie = 1 - 0.52 * Math.exp(-Math.pow((t - 0.62) * 4, 2)); return [s * (0.64 - u * 0.36 * tie * (0.7 + 0.5 * (1 - t))), 1.52 - t * 1.46 - u * 0.1 * (1 - t), 0.13 + Math.sin(u * 22) * 0.03]; }, { fl: (_u, t) => t * 0.12 }); b.sheet(M.velvet, 30, 4, (u, t) => { const x = (u - 0.5) * 2; return [x * 0.66, 1.66 - x * x * 0.36 - t * (0.24 + 0.1 * Math.abs(Math.sin(u * TAU * 1.5))), 0.14 + Math.sin(u * 60) * 0.02]; }); for (const s of [1, -1]) b.ball(M.gold, 0.045, s * 0.52, 0.66, 0.18); });
  b.at([0, 1.88, 0.06], () => b.drop(5, () => b.ext(M.gold, starPts(0.23), 0.07, { b: 0.02 })));
}
/** nine-petalled gramophone horn opening toward +Y */
function horn(b: Mod): void {
  const n = 9, N = n * 8, OUT = paint('#1f6d74', 0.8, 0.3), INN = paint('#f1dcae', 0.6, 0.35), prof = spline2([[0.08, 0], [0.13, 0.35], [0.24, 0.72], [0.46, 1.02], [0.86, 1.2]], false, 4);
  const P = (u: number, w: number, o: number): V3 => { const i = w * (prof.length - 1), k = Math.min(prof.length - 2, Math.floor(i)), t = i - k, r0 = prof[k][0] + (prof[k + 1][0] - prof[k][0]) * t, y0 = prof[k][1] + (prof[k + 1][1] - prof[k][1]) * t, a = u * TAU, lb = Math.abs(Math.sin((u * n * TAU) / 2)), r = (r0 - o) * (1 + w * w * (0.16 * lb - 0.08)); return [Math.sin(a) * r, y0 + o * 0.5 - w * w * w * (1 - lb) * 0.05, Math.cos(a) * r]; };
  b.sheet(OUT, N, 10, (u, w) => P(u, w, 0), { two: false }); b.sheet(INN, N, 10, (u, w) => P(1 - u, w, 0.018), { two: false }); const rim: V3[] = []; for (let i = 0; i <= N; i++) rim.push(P(i / N, 1, 0.005)); b.tube(GILT, 0.024, rim, { raw: true, seg: 6 }); for (let i = 0; i < n; i++) { const c: V3[] = []; for (let k = 0; k <= 8; k++) c.push(P(i / n, 0.1 + 0.9 * (k / 8), -0.006)); b.tube(GILT, (t) => 0.008 + 0.012 * t, c, { raw: true, seg: 5 }); } b.torus(M.brass, 0.1, 0.035, 0, 0.02, 0, { seg: 18 }); b.anchor('horn', 0, 1.0, 0);
}
/** sleeping crescent in the XY plane, radius 1.32, open toward +X and a little up; the face is printed on */
function crescent(b: Mod, S: Surf): void {
  const p: V2[] = [], R0 = 1.32, cx = 0.5, cy = 0.17, R1 = 1.0, d = Math.hypot(cx, cy), dir = Math.atan2(cy, cx), x0 = (d * d + R0 * R0 - R1 * R1) / (2 * d), th = Math.acos(x0 / R0), ph = Math.acos((x0 - d) / R1);
  const a0 = dir + th + 0.15, a1 = dir + TAU - th - 0.15, i0 = dir - ph - 0.22, i1 = dir + ph + 0.22 - TAU; for (let i = 0; i <= 46; i++) { const a = a0 + ((a1 - a0) * i) / 46; p.push([Math.cos(a) * R0, Math.sin(a) * R0]); } for (let i = 0; i <= 34; i++) { const a = i0 + ((i1 - i0) * i) / 34; p.push([cx + Math.cos(a) * R1, cy + Math.sin(a) * R1]); }
  const round = (q: V2, r: V2, a: number): V2[] => { const m: V2 = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], h = Math.hypot(q[0] - r[0], q[1] - r[1]) / 2, ux = (q[0] - m[0]) / h, uy = (q[1] - m[1]) / h, vx = Math.cos(a), vy = Math.sin(a); return [0.25, 0.5, 0.75].map((t) => { const c = Math.cos(t * Math.PI) * h, k = Math.sin(t * Math.PI) * h * 1.1; return [m[0] + ux * c + vx * k, m[1] + uy * c + vy * k] as V2; }); };
  p.splice(47, 0, ...round(p[46], p[47], a1 + Math.PI / 2)); p.push(...round(p[p.length - 1], p[0], a0 - Math.PI / 2));
  b.ext(S, p, 0.36, { b: 0.04, ink: 'moon', inkBox: [-1.3, -0.56, -0.38, 0.36] }); b.ball(S, [0.09, 0.11, 0.09], -0.84, -0.12, 0.19, { seg: 12 });
  const RC = cloth('#3f5f9e', 0.4), FUR = felt('#f4eee0', 0.8); b.tube(RC, (t) => 0.31 * (1 - t) + 0.03, [[-0.46, 1.08, 0], [-0.36, 1.46, 0.02], [0.0, 1.72, 0.1], [0.42, 1.56, 0.2], [0.62, 1.2, 0.24]], { n: 18, seg: 14 }); b.at([-0.46, 1.08, 0], () => b.torus(RC, 0.29, 0.07, 0, 0, 0, { seg: 22 }), [0, 0, 0.4]); b.ball(M.gold, 0.1, 0.63, 1.1, 0.24); void FUR; b.anchor('song', 0.4, 0.2, 0.2);
}
/** brass cross with four gilt stars on threads, hung from the origin */
function mobile(b: Mod): void {
  b.part('mob', [0, 0, 0], () => { b.rod(M.thCream, 0.012, [0, 0, 0], [0, -0.42, 0], { seg: 5 }); const ST = metal('#ffd97a', 0.24, 0.2); b.part('mob2', [0, -0.42, 0], () => { b.lathe(GILT, turned([[0, -0.1], [0.07, -0.06], [0.07, 0.06], [0, 0.1]], 2), 0, 0, 0, { b: 0, seg: 12 }); for (let i = 0; i < 4; i++) { const l = 0.34 + 0.22 * (i % 2); b.at([0, 0, 0], () => { b.tube(GILT, 0.016, [[0, 0, 0], [0, 0.06, 0.28], [0, 0, 0.56]], { n: 7, seg: 5 }); b.rod(M.thCream, 0.009, [0, 0, 0.56], [0, -l + 0.12, 0.56], { seg: 4 }); b.at([0, -l, 0.56], () => b.ext(ST, starPts(0.16), 0.055, { b: 0.014 })); }, [0, (i / 4) * TAU, 0]); } }); });
}
function cradle(b: Mod): void {
  const CW = wood('#c78a4e', 0.5); for (const z of [0.3, -0.3]) b.at([0, 0, z], () => { const q: V2[] = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI * 0.86 + (i / 12) * Math.PI * 0.72; q.push([Math.cos(a) * 0.38, 0.4 + Math.sin(a) * 0.38]); } b.ext(CW, [...q, [0.25, 0.16], [-0.25, 0.16]] as V2[], 0.05, { b: 0.01, grain: 'x' }); b.ext(CW, [[-0.2, 0.12], [0.2, 0.12], [0.27, z < 0 ? 0.66 : 0.44], [0, z < 0 ? 0.8 : 0.52], [-0.27, z < 0 ? 0.66 : 0.44]], 0.05, { b: 0.012, grain: 'y' }); });
  for (const s of [1, -1]) b.stick(CW, 0.6, [s * 0.19, 0.14, 0], [s * 0.26, 0.4, 0], { d: 0.035, roll: Math.PI / 2 }); b.ball(felt('#a9c4e8', 0.9), [0.22, 0.12, 0.27], 0, 0.36, 0.05, { seg: 14 }); b.ball(M.white, [0.16, 0.08, 0.1], 0, 0.4, -0.2, { seg: 12 }); b.ball(SKIN, 0.08, 0, 0.46, -0.17, { seg: 12 });
}

export const musicbox: Build = (b, v) => {
  if (v <= 3) {
    b.drop(0, () => plinth(b, M.walnut, [1.1, 1.14, 1.18][v - 1], 0.2, 0, { band: GILT }));
    const w = [1.62, 1.7, 1.74][v - 1], d = [1.12, 1.18, 1.24][v - 1]; let y = 0.2;
    if (v >= 2) { b.at([0, y, 0], () => b.drop(1, () => { FEET(b, w / 2 - 0.1, d / 2 - 0.1, 0); b.box(RW, w, 0.42, d, 0, 0.19, 0, { b: 0.04, grain: 'x' }); b.box(GILT, w - 0.24, 0.27, 0.02, 0, 0.265, d / 2, { b: 0.006 }); b.box(RW, w - 0.28, 0.23, 0.05, 0, 0.285, d / 2, { b: 0.012, grain: 'x' }); b.card(RW, 'borderB', w * 0.56, w * 0.56 * 0.24, 0, 0.4, d / 2 + 0.028); for (const s of [1, -1]) b.ball(GILT, 0.05, s * w * 0.35, 0.4, d / 2 + 0.05); })); y += 0.62; }
    const bh = v === 1 ? 0.6 : 0.5; b.at([0, y, 0], () => {
      b.drop(2, () => tray(b, w, bh, d, RW, bh - 0.3, v === 1 ? 'borderB' : null)); b.at([v === 1 ? -0.27 : -0.2, bh - 0.02, v === 1 ? 0.06 : 0.14], () => b.drop(3, () => movement(b, w * (v === 1 ? 0.5 : 0.56), v === 1 ? 0.18 : 0.185))); b.at([w / 2 + 0.02, bh * 0.45, 0.1], () => b.drop(4, () => key(b, 1.1)));
      const sx = [0.5, 0, 0.3][v - 1], sz = [-0.18, -0.24, -0.06][v - 1], sy = bh - 0.06 + (v === 1 ? 0 : 0.1), ds = [1.06, 1.12, 1.0][v - 1];
      b.at([sx, sy - 0.2, sz], () => b.drop(4, () => { b.lathe(GILT, [[0, 0], [0.25, 0], [0.25, 0.14], [0.3, 0.16], [0.3, 0.2], [0, 0.2]], 0, 0, 0, { seg: 26, b: 0.01 }); b.lathe(M.mirror, [[0, 0.2], [0.27, 0.2], [0.27, 0.206], [0, 0.206]], 0, 0, 0, { seg: 26, b: 0 }); })); b.at([sx, sy + 0.006, sz], () => b.drop(5, () => b.part('dancer', [0, 0, 0], () => dancer(b, ds))));
      if (v === 1) b.at([0, bh, -d / 2], () => b.drop(3, () => b.part('lid', [0, 0, 0], () => { b.box(RW, w + 0.04, 1.12, 0.08, 0, 0, -0.04, { b: 0.03, grain: 'x' }); b.box(GILT, w - 0.14, 0.94, 0.02, 0, 0.09, 0.004, { b: 0.006 }); b.box(M.mirror, w - 0.22, 0.86, 0.014, 0, 0.13, 0.012, { b: 0.004 }); for (const s of [1, -1]) b.cyl(M.brass, 0.04, 0.04, 0.2, s * 0.5, 0, 0, { seg: 10 }); }), 1.4));
      if (v === 2) b.at([0, bh, -0.36], () => theatre(b));
      if (v === 3) b.at([-0.42, bh - 0.2, -0.36], () => { b.drop(3, () => { b.lathe(M.brass, [[0, 0], [0.17, 0], [0.17, 0.2], [0.1, 0.26], [0, 0.26]], 0, 0, 0, { seg: 20, b: 0.015 }); b.tube(M.brass, (t) => 0.055 + 0.03 * t, [[0, 0.2, 0], [0, 0.7, -0.06], [-0.02, 1.2, -0.1], [0.0, 1.62, 0.0], [0.06, 1.86, 0.16]], { n: 20 }); }); b.at([0.06, 1.84, 0.14], () => b.drop(5, () => b.part('horn', [0, 0, 0], () => horn(b)), 1.8), [0.95, 0.5, 0]); });
    });
    b.anchor('song', 0, y + bh + 0.3, 0.1); b.light = { anchor: 'song', color: '#ffc27a', intensity: v === 2 ? 5 : 3, radius: 5, night: 1 };
    return (r, f, fx) => { play(r, f); const D = r.j('dancer'); D.ry = f.spin * 1.7; D.y = Math.abs(Math.sin(f.spin * 3.4)) * 0.03; D.rz = Math.sin(f.spin * 1.7) * 0.03 + f.dis * 0.5; r.j('lid').rx = -0.2 + f.dis * 0.9; r.j('horn').s = 1 + Math.sin(f.spin * 6.8) * 0.018 * (1 - f.dis); r.j('horn').ry = Math.sin(f.spin * 0.5) * 0.1; notes(r, f, fx, v === 3 ? 'horn' : 'song', GOLDC, 2 + v, 1); };
  }
  if (v === 4) { // ---- The waltz, under crystal
    b.drop(0, () => plinth(b, M.walnut, 1.18, 0.2, 0, { band: GILT })); b.at([0, 0.2, 0], () => {
      b.drop(1, () => { b.lathe(RW, [[0, 0], [1.08, 0], [1.08, 0.08], [1.0, 0.16], [1.0, 0.74], [1.08, 0.82], [1.08, 0.92], [0, 0.92]], 0, 0, 0, { seg: 48, b: 0.02 }); b.torus(GILT, 1.015, 0.028, 0, 0.2, 0, { seg: 48 }); b.torus(GILT, 1.015, 0.028, 0, 0.72, 0, { seg: 48 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, c = a + TAU / 12; if (i) b.lathe(RW, [[1.004, -0.2], [1.004, 0.2]], 0, 0.46, 0, { b: 0, seg: 10, a0: a - 0.4, a1: a + 0.4, ink: 'borderB', inkY: [-0.17, 0.17], inkA: 0.8 }); b.lathe(GILT, turned([[0, 0], [0.06, 0], [0.04, 0.12], [0.05, 0.3], [0.035, 0.46], [0.06, 0.56], [0, 0.56]], 2), Math.sin(c) * 1.02, 0.18, Math.cos(c) * 1.02, { b: 0, seg: 10 }); } });
      b.at([0, 0.5, 0.98], () => b.drop(2, () => { b.box(GILT, 0.92, 0.42, 0.06, 0, -0.21, 0, { b: 0.02 }); b.box(M.black, 0.8, 0.31, 0.04, 0, -0.155, 0.018, { b: 0 }); b.at([0, 0, 0.09], () => cylinder(b, 0.72, 0.14, 32)); })); b.at([1.04, 0.46, -0.1], () => b.drop(2, () => key(b, 1.25)));
      b.at([0, 0.92, 0], () => {
        b.drop(3, () => { b.lathe(M.ebony, [[0, 0], [1.0, 0], [1.0, 0.06], [0.95, 0.09], [0, 0.09]], 0, 0, 0, { seg: 44 }); b.part('floor', [0, 0.09, 0], () => { b.lathe(M.mirror, [[0, 0], [0.82, 0], [0.82, 0.03], [0, 0.03]], 0, 0, 0, { seg: 40, b: 0.006 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.at([Math.sin(a) * 0.74, 0.032, Math.cos(a) * 0.74], () => b.box(GILT, 0.05, 0.008, 0.11, 0, 0, 0, { b: 0 }), [0, a, 0]); } }); }); b.at([0, 0.12, 0], () => b.drop(4, () => b.part('dancer', [0, 0, 0], () => couple(b, 1.22))));
        b.at([0, 0.09, 0], () => b.drop(5, () => { const p = turned([[0.9, 0], [0.92, 0.5], [0.9, 1.3], [0.76, 1.95], [0.42, 2.34], [0.09, 2.47]], 5); b.glass(() => b.lathe(glassS('#e6f3fb', 0, 0.35), p, 0, 0, 0, { b: 0, seg: 44 })); b.lathe(GILT, [[0.86, -0.02], [0.97, -0.02], [0.97, 0.06], [0.93, 0.1], [0.86, 0.1]], 0, 0, 0, { seg: 44, b: 0.012 }); b.lathe(GILT, turned([[0, 2.42], [0.2, 2.42], [0.22, 2.48], [0.1, 2.56], [0.06, 2.64], [0.13, 2.74], [0.12, 2.84], [0.04, 2.92], [0, 3.02]], 3), 0, 0, 0, { b: 0, seg: 20 }); for (let i = 0; i < 6; i++) b.at([0, 0, 0], () => { const c: V3[] = p.filter((_, q) => q % 3 === 0 || q === p.length - 1).map(([x, y]) => [0, y, x + 0.012]); b.tube(GILT, 0.02, c, { n: 18, seg: 6 }); }, [0, ((i + 0.5) / 6) * TAU, 0]); })); b.anchor('song', 0, 1.4, 0);
      });
    });
    b.light = { anchor: 'song', color: '#ffcf8f', intensity: 7, radius: 7, night: 0.85 };
    return (r, f, fx) => { play(r, f); const D = r.j('dancer'), k = kick(f.shot, 0.1, 0.6); D.ry = f.spin * 1.5; D.x = Math.sin(f.spin * 0.7) * 0.2; D.z = Math.cos(f.spin * 0.7) * 0.2; D.y = (0.5 + 0.5 * Math.sin(f.spin * 4.5)) * 0.045; D.rz = f.dis * 0.25; r.j('floor').ry = -f.spin * 0.3; notes(r, f, fx, 'song', ROSEC, 7, 1.35, 1.0); if (fx && f.live && r.age > 1 && k > 0.02) { r.at('song', _a); fx.sprite(Q.GLOW, _a, 2.2, GOLDC, k * 0.5, 0, 0, 0.6); } };
  }
  // ---- Cradle moon
  const NAVY = paint('#1f2f57', 0.8, 0.3), CREAM = porcelain('#ffe2a0'); b.drop(0, () => plinth(b, M.walnut, 1.18, 0.2, 0, { band: GILT }));
  b.at([0, 0.2, 0], () => {
    b.drop(1, () => { FEET(b, 0.7, 0.42, 0); b.at([0, 0.19, 0], () => { tray(b, 1.72, 0.6, 1.2, NAVY, 0.3); for (const [x, y, s] of [[-0.6, 0.34, 0.2], [-0.2, 0.2, 0.13], [0.16, 0.36, 0.17], [0.55, 0.24, 0.22]]) b.card(NAVY, 'starInk', s, s, x, y, 0.605); }); }); b.at([-0.12, 0.75, 0.15], () => b.drop(2, () => movement(b, 1.05, 0.18))); b.at([0.88, 0.45, 0], () => b.drop(2, () => key(b, 1.15)));
    b.drop(3, () => { b.lathe(GILT, turned([[0, 0.45], [0.2, 0.45], [0.2, 0.55], [0.09, 0.66], [0.06, 0.9], [0.09, 1.2], [0.05, 1.5], [0, 1.52]], 3), 0, 0, -0.22, { b: 0, seg: 18 }); });
    b.at([0, 2.9, -0.22], () => b.drop(4, () => b.part('moon', [0, -1.4, 0], () => b.at([0, 1.4, 0], () => { crescent(b, CREAM); b.at([0.3, -0.72, 0.03], () => b.part('cradle', [0, 0.3, 0], () => b.at([0, -0.3, 0], () => cradle(b), [0, 0.3, 0], 0.98))); b.at([0.42, 1.08, 0], () => mobile(b)); }))));
  });
  b.light = { anchor: 'song', color: '#ffe2a0', intensity: 7, radius: 8, night: 0.95 };
  return (r, f, fx) => { play(r, f); const on = 1 - f.dis; r.j('moon').rz = Math.sin(f.spin * 0.6) * 0.05 + f.dis * 0.16; r.j('mob').rz = Math.sin(f.spin * 0.9 + 1) * 0.08; r.j('mob2').ry = f.spin * 0.55; r.j('cradle').rz = Math.sin(f.spin * 1.6) * 0.22; notes(r, f, fx, 'song', BLUEC, 4, 1.3); if (fx && f.live && r.age > 1) { r.at('song', _a); fx.sprite(Q.GLOW, _a, 2.6, GOLDC, (0.03 + 0.24 * f.night + kick(f.shot, 0.2, 0.8) * 0.3) * on, 0, 0, -0.6); for (let i = 0; i < 3; i++) { const u = (f.t * 0.17 + i / 3) % 1; fx.sprite(Q.ZZZ, { x: _a.x + 0.4 + Math.sin(u * 6 + i) * 0.2, y: _a.y - 0.8 + u * 2.2, z: _a.z + 0.4 }, 0.12 + u * 0.16, BLUEC, Math.sin(u * Math.PI) * 0.9 * on, 0, Math.sin(u * 4) * 0.3); } } };
};
/** cylinder and key turn; stutters when jammed */
function play(r: Rig, f: Frame): void { r.j('cyl').rx = f.spin * 0.9; r.j('key').rx = -f.spin * 0.9 + (f.dis > 0.4 ? wob(f.t, 9) * 0.1 : 0); }
function notes(r: Rig, f: Frame, fx: TowerFx | null, at: string, C: THREE.Color, n: number, k: number, r0 = 0.25): void {
  if (!fx || !f.live || r.age < 1) return; r.at(at, _a); const on = 1 - f.dis, sp = 0.16 + 0.03 * clamp01(f.boost - 1);
  for (let i = 0; i < n; i++) { const q = f.t * sp + i / n + f.seed * 0.17, u = q % 1, c = Math.floor(q), a = (c * 2.4 + i * 1.9 + f.seed) % TAU + u * 1.6, d = r0 + u * 0.95 * k; fx.sprite(Q.NOTE, { x: _a.x + Math.sin(a) * d, y: _a.y + u * 1.5 * k + Math.sin(u * 9 + i) * 0.07, z: _a.z + Math.cos(a) * d }, (0.12 + 0.06 * Math.sin(u * Math.PI)) * k, C, Math.min(1, u * 6) * (1 - u) * 1.25 * on, ((c + i) % 2) * 0.15, Math.sin(u * 7 + i) * 0.35); }
}
