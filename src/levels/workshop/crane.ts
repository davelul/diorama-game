/** The great crane: a round tower in the far corner, a turning head of copper, and a bronze arm that still holds a hook of star glass over the Hearth. */
import type { Batch, V2, V3 } from '@/kit';
import { chain } from '@/kit';
import { LAMP, PROPS } from './land';
import { Shine } from './shine';
import { C, M, TAU, ball, banner, beamed, belt, box, cyl, emblem, facet, frame, gem, gothic, grow, hoop, ivy, extrude, lathe, merlons, rose, spire, tube, windowed } from './stuff';

const T = PROPS.lampBase, DX = LAMP.x - T.x, DZ = LAMP.z - T.z, LEN = Math.hypot(DX, DZ);
/** which way the arm points, as rotation.y */ export const AIM = Math.atan2(-DZ, DX);
export const HEAD = 11.2;
export function craneTower(b: Batch, s: Shine): void {
  b.at([T.x, 0, T.z], () => { const n = 12;
    b.add(facet([[3.95, -0.1], [3.95, 0.24], [3.7, 0.3], [3.7, 0.55], [3.5, 0.62]], n), M.stone, { color: C.pale, jitter: 0 }); b.add(facet([[3.1, 0.55], [2.8, 1.2], [2.5, 4.2], [2.42, 7.4], [2.62, 7.8], [3.02, 8.1], [3.02, 8.55]], n), M.wall, { color: C.white, jitter: 0, tex: 1.4 }); b.add(facet([[2.1, 8.4], [2.02, 10.6], [2.3, 10.95], [2.42, 11.0], [2.42, 11.2]], n), M.wall, { color: C.white, jitter: 0, tex: 1.4 });
    belt(b, 2.58, 3.3, n, { h: 0.26, out: 0.14 }); belt(b, 2.46, 6.4, n, { h: 0.22, out: 0.12 }); belt(b, 3.02, 8.16, n, { h: 0.16, out: 0.08 });
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU, p = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; b.add(box(0.72, 0.5, 0.3, { bevel: 0.05 }), M.stone, { at: p(2.86, 8.8), rot: a, color: C.white }); b.add(box(0.5, 0.8, 0.5, { bevel: 0.06, taper: 1.3 }), M.stone, { at: p(2.5, 7.55), rot: a, color: C.pale });
      const face = Math.abs(((a + 2.2) % TAU) - 0) ; void face; if (k % 2 === 0) { windowed(b, s, p(2.43, 4.3), a, 0.66, 1.45, { deep: 0.1, bars: false }); windowed(b, s, p(2.0, 8.95), a, 0.6, 1.2, { deep: 0.1, bars: false }); } else if (k !== 5 && k !== 7) b.add(box(0.34, 2.7, 0.42, { bevel: 0.06, taper: 0.8 }), M.stone, { at: p(2.72, 1.9), rot: a, color: C.pale }); }
    for (const [a0, h, k] of [[0.35, 3.4, 1], [-1.3, 2.6, 2], [0.9, 2.2, 3]]) ivy(b, Array.from({ length: 11 }, (_, i): V3 => { const t = i / 10, y = 0.6 + h * t, a = a0 + 0.35 * t + 0.07 * Math.sin(t * 8 + k), r = 3.12 - 0.34 * Math.min(1, t * 2.2) - 0.1 * t; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), (p) => { const l = Math.hypot(p[0], p[2]); return [p[0] / l, 0, p[2] / l]; }, 1.2, k);
    // the front door looks to the star, a banner over it
    for (const a of [-0.52]) b.at([0, 0, 0], a, () => { const g = gothic(1.35, 2.2); b.at([0, 0.6, 2.72], () => { b.add(hoop(grow(g, 0.24), g, 0.5, 0.03), M.stone, { color: C.white }); b.add(hoop(grow(g, 0.07), g, 0.1, 0.01), M.gold, { at: [0, 0, 0.26], color: C.gold }); b.add(extrude(g, 0.12, { bevel: 0 }), M.bronze, { at: [0, 0, 0.04], color: C.bronze_d }); b.add(box(0.06, 1.9, 0.06), M.gold, { at: [0, 0.95, 0.12], color: C.gold }); for (const y of [0.5, 1.2]) b.add(box(1.25, 0.09, 0.06), M.gold, { at: [0, y, 0.12], color: C.gold }); }); banner(b, [0, 6.2, 2.62], 0, 1.3, 2.5, { free: 0.4 }); for (let i = 0; i < 3; i++) b.add(box(2.2 + i * 0.3, 0.16, 0.5, { bevel: 0.03 }), M.stone, { at: [0, 0.5 - i * 0.17, 3.45 + i * 0.3], color: C.white }); });
  });
}
/** the head that turns, in its own frame: x points along the arm, y 0 is the top of the tower */
export function craneHead(b: Batch): Shine {
  const s = new Shine(), X0 = -4.6, X1 = LEN + 0.15, Y = (x: number): number => 1.15 + (x / X1) * 3.2, H = (x: number): number => (x < 0 ? 1.0 : 1.5 - 1.15 * (x / X1));
  b.add(cyl(2.3, 2.3, 0.3, 24, { bevel: 0.05 }), M.bronze, { color: C.bronze }); b.add(facet([[2.1, 0.3], [2.1, 1.5], [2.22, 1.6]], 12), M.stone, { color: C.white, jitter: 0 }); for (let k = 0; k < 12; k += 2) { const a = ((k + 1) / 12) * TAU; s.add(extrude(gothic(0.52, 0.9), 0.06, { bevel: 0 }), frame(Math.sin(a) * 2.06, 0.45, Math.cos(a) * 2.06, a), '#ffd27a', 'pane'); b.add(hoop(grow(gothic(0.52, 0.9), 0.1), gothic(0.52, 0.9), 0.16, 0.02), M.gold, { at: [Math.sin(a) * 2.08, 0.45, Math.cos(a) * 2.08], rot: a, color: C.gold }); }
  const D: V2[] = [[2.32, 1.55], [2.3, 1.72], [2.16, 2.3], [1.72, 2.95], [1.0, 3.45], [0.34, 3.7], [0.3, 3.9]]; b.add(lathe(D, 24, { bevel: 0, crease: 50 }), M.copper, { color: C.copper, jitter: 0 }); b.add(lathe([[2.3, 1.5], [2.4, 1.56], [2.4, 1.66], [2.3, 1.72]], 24, { bevel: 0 }), M.gold, { color: C.gold }); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; b.add(tube(D.slice(1).map(([r, y]): V3 => [Math.sin(a) * (r + 0.02), y, Math.cos(a) * (r + 0.02)]), 0.05, { around: 4 }), M.copper, { color: C.copper_l }); } b.add(lathe([[0.3, 3.85], [0.42, 3.95], [0.2, 4.1], [0.1, 4.5], [0.26, 4.68], [0.08, 4.86], [0, 5.3]], 10), M.gold, { color: C.gold });
  // the arm: two chords and a web, narrowing toward the hook, with a weight behind
  const top = (x: number): number => Y(x) + H(x) / 2, low = (x: number): number => Y(x) - H(x) / 2, N = 9; for (const e of [-1, 1]) { const z = (x: number): number => e * (0.62 - 0.36 * Math.max(0, x / X1)); b.add(beamed([X0, top(X0), z(0)], [X1, top(X1), z(X1)], 0.2, 0.26), M.bronze, { color: C.bronze }); b.add(beamed([X0, low(X0), z(0)], [X1, low(X1), z(X1)], 0.18, 0.22), M.bronze, { color: C.bronze });
    for (let i = 0; i < N; i++) { const a = X0 + ((X1 - X0) * i) / N, c = X0 + ((X1 - X0) * (i + 1)) / N; b.add(beamed([a, i % 2 ? low(a) : top(a), z(a)], [c, i % 2 ? top(c) : low(c), z(c)], 0.1, 0.13), M.gold, { color: C.gold }); b.add(beamed([c, low(c), z(c)], [c, top(c), z(c)], 0.09, 0.1), M.bronze, { color: C.bronze_d }); } }
  for (let i = 0; i <= N; i++) { const a = X0 + ((X1 - X0) * i) / N, w = 1.24 - 0.72 * Math.max(0, a / X1); b.add(box(0.1, 0.1, w, { bevel: 0 }), M.bronze, { at: [a, low(a), 0], color: C.bronze_d }); b.add(box(0.1, 0.1, w, { bevel: 0 }), M.bronze, { at: [a, top(a), 0], color: C.bronze_d }); }
  b.add(box(1.7, 1.5, 1.7, { bevel: 0.1 }), M.stone, { at: [X0 - 0.3, Y(X0) - 0.15, 0], color: C.lilac }); for (const x of [-0.5, 0.5]) b.add(box(0.2, 1.62, 1.82, { bevel: 0.03 }), M.gold, { at: [X0 - 0.3 + x, Y(X0) - 0.15, 0], color: C.gold }); emblem(b, [X0 - 0.3, Y(X0) - 0.1, 0.9], 0, 0.5);
  for (const e of [-1, 1]) b.add(tube([[0, 4.4, 0], [X1 - 0.3, top(X1) + 0.1, e * 0.2]], 0.05, { around: 5 }), M.gold, { color: C.gold }); b.add(tube([[0, 4.4, 0], [X0, top(X0) + 0.1, 0]], 0.05, { around: 5 }), M.gold, { color: C.gold });
  // wheel, chain, hook
  const hx = X1 - 0.15, hy = low(X1); b.add(cyl(0.46, 0.46, 0.2, 18).rot(Math.PI / 2, 0, 0), M.gold, { at: [hx, hy + 0.1, -0.1], color: C.gold }); b.add(chain([hx, hy - 0.15, 0], [hx, hy - 0.75, 0], { link: 0.34, r: 0.055 }), M.gold, { color: C.gold }); const y = hy - 0.8; b.add(lathe([[0, 0.1], [0.24, 0.06], [0.36, -0.14], [0.3, -0.3], [0, -0.32]], 10), M.gold, { at: [hx, y, 0], color: C.gold });
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.39, P: V3[] = [[0.24, -0.2, 0], [0.56, -0.55, 0], [0.52, -1.0, 0], [0.22, -1.26, 0]].map(([r, h]): V3 => [hx + Math.sin(a) * r, y + h, Math.cos(a) * r]); b.add(tube(P, (t) => 0.085 * (1 - 0.6 * t), { around: 5, seg: 8 }), M.gold, { color: C.gold }); }
  s.add(gem(0.34, 1.0, 6, { foot: 0.1, shoulder: 0.5 }), frame(hx, y - 1.25, 0), '#9fe0ff', 'glass', { k: 1.15 }); return s;
}
void merlons; void rose; void spire; void ball;
