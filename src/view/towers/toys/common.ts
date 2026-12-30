/** Found objects shared between contraptions: matches, reels, buttons, pins, coins, flags, and the stand whose shape tells the level. */
import { star, turned, type Make, type P2, type V2, type V3 } from '../make';
import { K, M, cloth, type Surf } from '../paint';
import { noise2 } from '@/core/math';
import type { Frame } from '../rig';

export const TAU = Math.PI * 2;
export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
export const ease = (x: number): number => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** 0 → 1 with a little too much enthusiasm */
export const back = (u: number, o = 1.9): number => { u = clamp01(u) - 1; return 1 + u * u * ((o + 1) * u + o); };
/** sharp attack, soft return: 0 at rest */
export const kick = (t: number, up: number, down: number): number => (t < 0 ? 0 : t < up ? t / up : Math.exp(-(t - up) / down));
export const wob = (t: number, k = 1): number => noise2(t * k, 3.7) * 2 - 1;
export const boing = (t: number, k = 9, n = 3.4): number => (t < 0 ? 0 : Math.exp(-t * k) * Math.cos(t * n * 6.283));
/** pose of something that sulks: tower out of action */
export const droop = (f: Frame, k = 2.4): number => f.dis * (1 + 0.12 * Math.sin(f.t * k));

/**
 * The stand. Its shape is the level, the same on every contraption: one step, two steps, two steps with a gold hoop, a scalloped gold-edged dais for the branches.
 * Gold stars on the front edge count along. Returns the height to build on.
 */
export function stand(b: Make, v: number, A: Surf, B: Surf, k = 1): number {
  const starAt = (a: number, r: number, y: number, s: number): void => { b.at([Math.sin(a) * r, y, Math.cos(a) * r], () => b.ext(M.gold, star(5, s, s * 0.48), 0.07, { b: 0 }), [-0.75, a, 0]); };
  if (v === 1) { b.lathe(A, [[0, 0], [1.02 * k, 0], [1.04 * k, 0.17], [0, 0.17]], 0, 0, 0, { b: 0.03 }); starAt(0, 1.05 * k, 0.17, 0.15); return 0.17; }
  if (v === 2) { b.lathe(A, [[0, 0], [1.14 * k, 0], [1.16 * k, 0.16], [0.95 * k, 0.17]], 0, 0, 0, { b: 0.03 }); b.lathe(B, [[0.98 * k, 0.12], [0.98 * k, 0.31], [0, 0.31]], 0, 0, 0, { b: 0.025 }); for (const s of [-1, 1]) starAt(s * 0.17, 1.15 * k, 0.18, 0.15); return 0.31; }
  if (v === 3) { b.lathe(A, [[0, 0], [1.22 * k, 0], [1.24 * k, 0.17], [1, 0.18]], 0, 0, 0, { b: 0.03 }); b.torus(M.gold, 1.06 * k, 0.06, 0, 0.21, 0, { seg: 24 }); b.lathe(B, [[1.0 * k, 0.12], [1.0 * k, 0.37], [0, 0.37]], 0, 0, 0, { b: 0.03 }); for (const s of [-1, 0, 1]) starAt(s * 0.28, 1.22 * k, 0.2, 0.15); return 0.37; }
  b.lathe(A, [[0, 0], [1.27 * k, 0], [1.29 * k, 0.18], [0.9, 0.19]], 0, 0, 0, { lobes: 10, lobe: 0.09, seg: 40, b: 0.03 }); b.lathe(M.gold, [[1.08 * k, 0.14], [1.1 * k, 0.24], [1.02 * k, 0.29], [0.9, 0.29]], 0, 0, 0, { b: 0 }); b.lathe(B, [[1.01 * k, 0.22], [1.0 * k, 0.43], [0, 0.43]], 0, 0, 0, { b: 0.03 }); starAt(0, 1.2 * k, 0.26, 0.24); for (const s of [-1, 1]) starAt(s * 0.32, 1.22 * k, 0.21, 0.13); return 0.43;
}
/** matchstick from a to b, sulphur at b */
export function match(b: Make, a: V3, e: V3, w = 0.17, roll = 0, head: Surf = M.red): void { b.span(a, e, (l) => { b.box(M.pine, w, l - w * 0.3, w, 0, 0, 0, { grain: 'y' }); b.ball(head, [w * 0.86, w * 1.15, w * 0.86], 0, l + w * 0.1, 0, { seg: 8 }); }, roll); }
/** dressmaker's pin, tip at a, bead at e */
export function pin(b: Make, a: V3, e: V3, H: Surf, r = 0.03, hr = 0.12): void { b.span(a, e, (l) => { b.lathe(M.silver, [[0, 0], [r, Math.min(0.3, l * 0.3)], [r, l]], 0, 0, 0, { seg: 5 }); b.ball(H, hr, 0, l + hr * 0.6, 0, { seg: 9 }); }); }
export const BEADS: Surf[] = [M.lRed, M.lCream, M.lBlue, M.lYellow, M.lGreen, M.lPink];
/** cotton reel standing on y; the thread is drawn as three turns */
export function reel(b: Make, y: number, r: number, h: number, W: Surf, wd: Surf = M.pine, full = 0.8): void {
  const t = Math.max(0.09, h * 0.2), n = Math.max(2, Math.round((h - 2 * t) / 0.13)), c: P2[] = []; b.lathe(wd, [[0, 0], [r, 0], [r, t * 0.6], [r * full * 0.8, t]], 0, y, 0); b.lathe(wd, [[r * full * 0.8, 0], [r, t * 0.4], [r, t], [0, t]], 0, y + h - t, 0);
  for (let i = 0; i <= n; i++) { const q = (i / n) * (h - 2 * t); if (i) c.push([r * full * 1.04, q - (h - 2 * t) / n / 2]); c.push([r * full * 0.93, q, i && i < n ? 1 : 0]); } b.lathe(W, c, 0, y + t, 0, { edge: false });
}
/** sewing button lying flat, centre of base at 0,0,0 */
export function button(b: Make, S: Surf, r: number, holes = true): void { const t = r * 0.3; b.lathe(S, [[0, 0], [r, 0], [r, t], [r * 0.74, t], [r * 0.66, t * 0.62], [0, t * 0.62]], 0, 0, 0); if (holes) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; b.cyl(M.black, r * 0.13, r * 0.13, t * 0.12, Math.cos(a) * r * 0.3, t * 0.6, Math.sin(a) * r * 0.3, { seg: 5, edge: false }); } }
/** struck coin with a star */
export function coin(b: Make, r = 0.2, t = 0.07, x = 0, y = 0, z = 0): void { b.lathe(M.gold, [[0, 0], [r, 0], [r, t], [r * 0.78, t], [r * 0.74, t * 0.7], [0, t * 0.7]], x, y, z, { seg: 12 }); }
export function coinStack(b: Make, n: number, r: number, x: number, z: number, y = 0): void { b.at([x, y, z], () => { const h = n * 0.085, p: P2[] = [[0, 0]]; for (let i = 0; i < n; i++) { const q = i * 0.085; p.push([r * (i % 2 ? 1 : 0.96), q + 0.004], [r * (i % 2 ? 1 : 0.96), q + 0.08]); } p.push([r * 0.78, h], [r * 0.74, h - 0.03], [0, h - 0.03]); b.lathe(M.gold, p, 0, 0, 0, { seg: 12 }); }); }
/** pennant flying from (0,0,0) toward +X */
export function pennant(b: Make, S: Surf, l: number, h: number, tails = false): void { b.sheet(S, 6, 2, (u, v) => { const t = tails ? 1 : 1 - u * 0.94, notch = tails ? ((1 - Math.abs(v - 0.5) * 2) * 0.3 * Math.max(0, u - 0.6)) / 0.4 : 0; return [u * l * (1 - notch), (0.5 - v) * h * t, Math.sin(u * 5 + v) * 0.07 * u]; }, { fl: (u) => u * u * 0.8, len: [l, h] }); }
/** flag pole with a gold ball */
export function pole(b: Make, S: Surf, p: V3, h: number, l: number, fh: number, tails = false): void { b.at(p, () => { b.rod(M.pine, 0.045, [0, 0, 0], [0, h, 0], { seg: 6 }); b.ball(M.gold, 0.09, 0, h + 0.05, 0, { seg: 8 }); b.at([0.03, h - fh * 0.55, 0], () => pennant(b, S, l, fh, tails)); }); }
/** triangular pennants strung between a and e, sagging */
export function bunting(b: Make, a: V3, e: V3, n: number, cols: Surf[], size = 0.26, sag = 0.18): void {
  const P = (t: number): V3 => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (e[2] - a[2]) * t], pts: V3[] = []; for (let i = 0; i <= 5; i++) pts.push(P(i / 5)); b.tube(M.cream, 0.02, pts, { raw: true, seg: 4 });
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = 0.4 / n, p = P(t - w), q = P(t + w); b.sheet(cols[i % cols.length], 1, 2, (u, v) => { const k = 1 - v; return [p[0] + (q[0] - p[0]) * (0.5 + (u - 0.5) * k), p[1] + (q[1] - p[1]) * u - v * size, p[2] + (q[2] - p[2]) * (0.5 + (u - 0.5) * k)]; }, { fl: (_u, v) => v * 0.25, len: [size, size] }); }
}
/** open parasol, apex at y, scalloped, in two colours */
export function parasol(b: Make, y: number, r: number, A: Surf, B: Surf, n = 8, H = 0.5): void {
  b.at([0, y, 0], () => { b.sheet(A, n * 2, 3, (u, v) => { const a = u * TAU, s = Math.abs(Math.cos(u * n * Math.PI)), q = v * r * (1 - 0.07 * v * (1 - s)); return [Math.sin(a) * q, -H * Math.pow(v, 1.7) - 0.05 * (1 - s) * v, Math.cos(a) * q]; }, { S2: (u) => (Math.floor(u * n + 0.5) % 2 ? A : B), len: [r * 3, r] }); b.ball(M.gold, 0.1, 0, 0.07, 0, { seg: 8 }); });
}
export function gearShape(n: number, r: number, d: number): V2[] { const o: V2[] = []; for (let i = 0; i < n; i++) for (const [t, q] of [[0.05, r - d], [0.3, r], [0.65, r], [0.9, r - d]]) { const a = ((i + t) / n) * TAU; o.push([Math.cos(a) * q, Math.sin(a) * q]); } return o; }
/** chunky toothed wheel in the XY plane */
export function gear(b: Make, S: Surf, n: number, r: number, t: number, hub: Surf = M.gold): void { b.ext(S, gearShape(n, r, r * 0.22), t, { b: 0.02 }); b.at([0, 0, -t * 0.75], () => b.cyl(hub, r * 0.34, r * 0.28, t * 1.5, 0, 0, 0), [Math.PI / 2, 0, 0]); }
/** wheel standing in the YZ plane, axle along X */
export function wheel(b: Make, S: Surf, r: number, t: number, hub: Surf = M.gold): void { b.at([-t / 2, 0, 0], () => { b.lathe(S, [[0, 0.02], [r * 0.7, 0.02], [r * 0.74, 0], [r, 0], [r, t], [r * 0.74, t], [r * 0.7, t - 0.02], [0, t - 0.02]], 0, 0, 0); b.ball(hub, [r * 0.3, t * 0.75, r * 0.3], 0, t / 2, 0, { seg: 8 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; b.cyl(M.black, r * 0.11, r * 0.11, t + 0.01, Math.cos(a) * r * 0.5, -0.005, Math.sin(a) * r * 0.5, { seg: 5, edge: false }); } }, [0, 0, -Math.PI / 2]); }
/** wind-up key: stem along +X from the origin */
export function windKey(b: Make, s: number, S: Surf = M.gold): void { b.at([0, 0, 0], () => { b.cyl(S, 0.05 * s, 0.05 * s, 0.34 * s, 0, 0, 0, { seg: 7 }); for (const k of [1, -1]) b.at([k * 0.17 * s, 0.46 * s, 0], () => b.at([0, 0, 0], () => b.torus(S, 0.13 * s, 0.055 * s, 0, 0, 0, { seg: 10 }), [Math.PI / 2, 0, 0])); }, [0, 0, -Math.PI / 2]); }
export const leafSheet = (b: Make, S: Surf, l: number, w: number, bend = 0.3, fl = 0.2): void => { b.sheet(S, 2, 3, (u, v) => { const k = Math.sin(Math.min(1, v * 0.95 + 0.08) * Math.PI); return [(u - 0.5) * w * k, bend * v * v * l + Math.abs(u - 0.5) * 0.1 * k, v * l]; }, { fl: (_u, v) => v * fl, len: [w, l] }); };
export { K, M, cloth, star, turned };
