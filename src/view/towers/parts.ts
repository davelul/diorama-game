/** Found objects shared between contraptions: matches, reels, buttons, pins, books, coins, bunting… */
import { circle, rrect, turned, type Mod, type V2, type V3 } from './mod';
import { M, cloth, felt, foil, metal, paint, paper, pearl, thread, wood, wound, type Surf } from './surf';
import type { InkName } from './ink';
import { noise2 } from '@/core/math';

export const TAU = Math.PI * 2;
export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
export const ease = (x: number): number => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** sharp attack, soft return: 0 at rest */
export const kick = (t: number, up: number, down: number): number => (t < 0 ? 0 : t < up ? t / up : Math.exp(-(t - up) / down));
export const wob = (t: number, k = 1): number => noise2(t * k, 3.7) * 2 - 1;

export const pal = {
  head: ['#d8413a', '#f0ece2', '#2f6fae', '#e0a52e', '#3f8f63', '#c85f8f'].map((c) => pearl(c)),
  button: [paint('#b33630', 0.9, 0.3), paint('#e8dcc2', 0.9, 0.3), paint('#2f6d86', 0.9, 0.3), paint('#d79a2c', 0.9, 0.3), paint('#3f7d58', 0.9, 0.3), paint('#6a3f63', 0.9, 0.3)],
};
/** a matchstick from a to b, sulphur at b */
export function match(b: Mod, a: V3, e: V3, w = 0.13, roll = 0, burnt = false): void {
  b.span(a, e, (l) => { b.box(M.match, w, l - w * 0.4, w, 0, 0, 0, { b: w * 0.16, grain: 'y' }); b.ball(burnt ? M.black : M.sulphur, [w * 0.82, w * 1.25, w * 0.82], 0, l + w * 0.05, 0, { seg: 12 }); }, roll);
}
export const lath = (b: Mod, a: V3, e: V3, w = 0.1, d = 0.05, S: Surf = M.birch, roll = 0): void => { b.stick(S, w, a, e, { d, roll }); };
/** thread wound tightly round a joint */
export function lash(b: Mod, S: Surf, p: V3, axis: V3, R: number, w: number): void {
  const e: V3 = [p[0] + axis[0], p[1] + axis[1], p[2] + axis[2]]; b.span(p, e, () => { b.lathe(S, [[R * 0.7, -w / 2], [R * 1.02, -w / 2], [R * 1.12, -w * 0.2], [R * 1.12, w * 0.2], [R * 1.02, w / 2], [R * 0.7, w / 2]], 0, 0, 0, { seg: 9, b: 0 }); });
}
/** dressmaker's pin, tip at a, pearl at e */
export function pin(b: Mod, a: V3, e: V3, H: Surf, r = 0.022, hr = 0.085): void { b.span(a, e, (l) => { b.lathe(M.steel, [[0, 0], [r, Math.min(0.3, l * 0.3)], [r, l], [0, l]], 0, 0, 0, { seg: 6, b: 0 }); b.ball(H, hr, 0, l + hr * 0.6, 0, { seg: 10 }); }); }
/** cotton reel standing on y */
export function reel(b: Mod, y: number, r: number, h: number, W: Surf, wd: Surf = M.birch, full = 0.82): void {
  const t = Math.max(0.07, h * 0.15), rc = r * full; b.lathe(wd, [[0, 0], [r, 0], [r, t * 0.55], [r * 0.82, t], [r * 0.6, t], [0, t]], 0, y, 0, { b: 0.025 }); b.lathe(wd, [[0, 0], [r * 0.6, 0], [r * 0.82, 0], [r, t * 0.45], [r, t], [r * 0.26, t], [r * 0.22, t * 0.7], [0, t * 0.7]], 0, y + h - t, 0, { b: 0.025 });
  b.lathe(W, turned([[rc * 0.86, 0], [rc, 0.05], [rc * 1.03, (h - 2 * t) * 0.5], [rc * 0.98, h - 2 * t - 0.05], [rc * 0.84, h - 2 * t]], 3), 0, y + t, 0, { b: 0 });
}
/** sewing button lying flat, centre of base at 0,0,0 */
export function button(b: Mod, S: Surf, r: number, holes = 4, th: Surf | null = null): void {
  const t = r * 0.26; b.lathe(S, [[0, 0], [r * 0.9, 0], [r, t * 0.45], [r * 0.95, t], [r * 0.78, t], [r * 0.66, t * 0.68], [0, t * 0.62]], 0, 0, 0, { b: r < 0.24 ? 0 : r * 0.04, seg: r < 0.2 ? 12 : r < 0.3 ? 16 : 20 });
  for (let i = 0; i < holes; i++) { const a = (i / holes) * TAU + Math.PI / 4; b.cyl(M.black, r * 0.11, r * 0.11, t * 0.1, Math.cos(a) * r * 0.27, t * 0.62, Math.sin(a) * r * 0.27, { seg: 7, b: 0 }); }
  if (th && holes === 4) for (const s of [1, -1]) b.rod(th, r * 0.055, [-r * 0.27 * 0.72, t * 0.78, -r * 0.27 * 0.72 * s], [r * 0.27 * 0.72, t * 0.78, r * 0.27 * 0.72 * s]);
}
/** closed book lying flat, spine toward +Z */
export function book(b: Mod, S: Surf, w: number, h: number, d: number, y: number, rot: number, ink?: InkName, x = 0, z = 0): void {
  b.at([x, y, z], () => {
    const c = Math.min(0.045, h * 0.2); b.box(S, w, c, d, 0, 0, 0, { b: 0.012 }); b.box(S, w, c, d, 0, h - c, 0, { b: 0.012 }); b.box(M.pages, w - 0.1, h - 2 * c, d - 0.1, 0, c, -0.02, { b: 0.004, grain: 'x' });
    b.at([0, h / 2, d / 2 - 0.01], () => b.lathe(S, [[0, -w / 2], [h / 2, -w / 2], [h / 2, w / 2], [0, w / 2]], 0, 0, 0, { a0: -Math.PI / 2, a1: Math.PI / 2, seg: 8, b: 0.012, ell: 0.45 }), [0, 0, Math.PI / 2]);
    if (ink) b.card(S, ink, w * 0.86, h * 0.72, 0, h / 2, d / 2 + h * 0.225 + 0.006);
    for (const s of [-0.36, 0.36]) b.box(M.gold, 0.03, h * 1.0, 0.012, s * w, 0, d / 2 + h * 0.2, { b: 0.002 });
  }, [0, rot, 0]);
}
/** struck brass: not a pure mirror, so heaps of it keep their colour whatever they reflect */
export const MINT = foil('#ffc95c', 0.32, 0.04), MINT_S = foil('#e6e4dc', 0.32, 0.04);
export function coin(b: Mod, r = 0.16, t = 0.045, S: Surf = MINT): void { b.lathe(S, [[0, 0], [r, 0], [r, t], [r * 0.84, t], [r * 0.8, t * 0.72], [0, t * 0.72]], 0, 0, 0, { b: t * 0.18, seg: 16 }); }
/** untidy heap of coins as steps of growing piles; n coins, deterministic */
export function coins(b: Mod, n: number, R: number, y = 0, r = 0.15): void { for (let i = 0; i < n; i++) { const a = i * 2.39996, q = R * Math.sqrt((i + 0.4) / n), h = Math.max(0, (1 - q / R)) * n * 0.012; b.at([Math.cos(a) * q, y + h + b.rng.range(0, 0.02), Math.sin(a) * q], () => coin(b, r * b.rng.range(0.85, 1.12)), [b.rng.range(-0.35, 0.35), 0, b.rng.range(-0.35, 0.35)]); } }
/** triangular pennants strung between a and e, sagging */
export function bunting(b: Mod, a: V3, e: V3, n: number, cols: Surf[], size = 0.2, sag = 0.18, th: Surf = M.thCream): void {
  const P = (t: number): V3 => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (e[2] - a[2]) * t]; const pts: V3[] = []; for (let i = 0; i <= 8; i++) pts.push(P(i / 8)); b.tube(th, 0.012, pts, { raw: true, seg: 5 });
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = 0.42 / n, p = P(t - w), q = P(t + w); b.sheet(cols[i % cols.length], 2, 3, (u, v) => { const k = 1 - v; return [p[0] + (q[0] - p[0]) * (0.5 + (u - 0.5) * k), (p[1] + (q[1] - p[1]) * u) - v * size, p[2] + (q[2] - p[2]) * (0.5 + (u - 0.5) * k)]; }, { fl: (_u, v) => v * 0.28 }); }
}
/** pennant flying from (0,0,0) toward +X */
export function pennant(b: Mod, S: Surf, l: number, h: number, tails = false): void { b.sheet(S, 8, 3, (u, v) => { const t = tails ? 1 : 1 - u * 0.88, notch = tails ? (1 - Math.abs(v - 0.5) * 2) * 0.28 * Math.max(0, u - 0.7) / 0.3 : 0; return [u * l * (1 - notch), (0.5 - v) * h * t, Math.sin(u * 7 + v) * 0.05 * u]; }, { fl: (u) => u * u * 0.9 }); }
/** round brass-headed screw facing +Y */
export function screw(b: Mod, S: Surf, r: number, x = 0, y = 0, z = 0): void { b.lathe(S, [[0, 0], [r, 0], [r * 0.9, r * 0.35], [r * 0.4, r * 0.52], [0, r * 0.55]], x, y, z, { b: 0.004, seg: 10 }); b.box(M.black, r * 1.3, 0.008, r * 0.2, x, y + r * 0.52, z, { b: 0 }); }
/** toothed gear outline in XY, `ext` it */
export function gearShape(n: number, r: number, d: number): V2[] { const o: V2[] = []; for (let i = 0; i < n; i++) for (const [t, q] of [[0, r - d], [0.22, r - d], [0.34, r], [0.66, r], [0.78, r - d]]) { const a = ((i + t) / n) * TAU; o.push([Math.cos(a) * q, Math.sin(a) * q]); } return o; }
export function gear(b: Mod, S: Surf, n: number, r: number, t: number, spokes = 5): void { const holes: V2[][] = []; if (spokes) for (let i = 0; i < spokes; i++) { const a0 = ((i + 0.14) / spokes) * TAU, a1 = ((i + 0.86) / spokes) * TAU, h: V2[] = []; for (let k = 0; k <= 4; k++) { const a = a0 + ((a1 - a0) * k) / 4; h.push([Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7]); } for (let k = 4; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / 4 + (k === 0 ? 0.1 : k === 4 ? -0.1 : 0); h.push([Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32]); } holes.push(h); } b.ext(S, gearShape(n, r, r * 0.13), t, { holes, b: 0.01 }); }
/** disc coaster / plinth with an optional printed or banded rim */
export function plinth(b: Mod, S: Surf, r: number, h: number, y = 0, o: { band?: Surf; foot?: Surf; ink?: InkName } = {}): void {
  b.lathe(S, [[0, 0], [r, 0], [r, h * 0.22], [r * 0.94, h * 0.34], [r * 0.94, h * 0.72], [r * 0.98, h * 0.8], [r * 0.98, h], [0, h]], 0, y, 0, { b: 0.025, seg: 36 }); if (o.band) b.torus(o.band, r * 0.945, h * 0.1, 0, y + h * 0.53, 0, { seg: 36, ry: h * 0.16 });
  if (o.foot) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; b.ball(o.foot, r * 0.12, Math.sin(a) * r * 0.82, y, Math.cos(a) * r * 0.82); }
}
/** curved chain of links from a to e */
export function chain(b: Mod, S: Surf, a: V3, e: V3, sag: number, n: number, r = 0.05): void { const P = (t: number): V3 => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (e[2] - a[2]) * t]; for (let i = 0; i < n; i++) b.span(P(i / n), P((i + 1) / n), (l) => b.at([0, l / 2, 0], () => b.torus(S, r, r * 0.32, 0, 0, 0, { seg: 7 }), [Math.PI / 2, 0, 0], [1, 1, (l * 0.78) / r]), i % 2 ? Math.PI / 2 : 0); }
/** tiny filament bulb hanging from y=0 */
export function bulb(b: Mod, r = 0.09): void { b.cyl(M.brass, r * 0.6, r * 0.6, r * 0.8, 0, -r * 0.8, 0); b.ball(M.bulb, [r, r * 1.2, r], 0, -r * 1.9, 0); }
/** alphabet block */
export function block(b: Mod, s: number, ink: InkName, S: Surf, x: number, y: number, z: number, rot = 0): void { b.at([x, y, z], () => { for (let i = 0; i < 4; i++) b.at([0, 0, 0], () => { if (i === 0) b.box(M.birch, s, s, s, 0, 0, 0, { b: 0.04 }); b.card(M.birch, ink, s * 0.84, s * 0.84, 0, s / 2, s / 2 + 0.004); }, [0, (i * Math.PI) / 2, 0]); void S; }, [0, rot, 0]); }
/** lavender / wheat like sprig growing along +Y from the origin, bending toward +X */
export function sprig(b: Mod, stem: Surf, fl: Surf, h: number, bend: number, buds = 7, r = 0.055): void {
  const P = (t: number): V3 => [bend * t * t, h * t, 0]; b.tube(stem, 0.014, [P(0), P(0.33), P(0.66), P(1)], { n: 5, seg: 4 }); for (let i = 0; i < buds; i++) { const t = 0.52 + (0.5 * i) / buds, p = P(t), q = r * (1.15 - 0.6 * Math.abs(i / buds - 0.35)); b.ball(fl, [q, q * 1.15, q], p[0] + Math.sin(i * 2.4) * r * 0.35, p[1], Math.cos(i * 2.4) * r * 0.35, { seg: 6 }); }
}
export const F = { circle, rrect }; export { cloth, felt, metal, paint, paper, pearl, thread, wood, wound };
