/** What carries the Hearth: an eight-sided tower of white stone that opens like a cup, lit from within, and round the star three broken rings of a great armillary sphere. */
import type { Batch, V3 } from '@/kit';
import { GLYPHS } from '@/view/hearth';
import { LAMP } from './land';
import type { Shine } from './shine';
import { C, M, TAU, ball, banner, belt, box, emblem, facet, frame, paw, quads, windowed } from './stuff';

/** height the altar stands on */ export const FOOT = 3.525;
export function crown(b: Batch, s: Shine): void {
  b.at([LAMP.x, 0, LAMP.z], () => {
    b.add(facet([[2.62, -0.1], [2.62, 0.14], [2.5, 0.2], [2.3, 0.2], [2.3, 0.4], [2.18, 0.46]], 8), M.stone, { color: C.pale, jitter: 0 }); b.add(facet([[1.9, 0.44], [1.66, 0.72], [1.46, 1.5], [1.48, 2.2], [1.86, 2.74], [2.62, 3.08], [2.92, 3.14], [3.0, 3.24], [3.0, FOOT - 0.06], [2.92, FOOT]], 8), M.stone, { color: C.white, jitter: 0 });
    b.add(facet([[2.99, 3.16], [3.05, 3.2], [3.05, 3.26], [2.99, 3.3]], 8, { cap: false }), M.gold, { color: C.gold }); b.add(facet([[2.26, 0.43], [2.3, 0.46], [2.26, 0.5]], 8, { cap: false }), M.gold, { color: C.gold }); belt(b, 1.47, 2.12, 8, { h: 0.14, out: 0.09 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, r = 1.44; if (k % 2 === 0) windowed(b, s, [Math.sin(a) * r, 0.8, Math.cos(a) * r], a, 0.62, 1.12, { deep: 0.1, bars: false, color: '#bfe6ff' }); else { const q = r * 1.02; b.add(box(0.24, 2.0, 0.24, { bevel: 0.05 }), M.stone, { at: [Math.sin(a) * q, 1.3, Math.cos(a) * q], rot: a, color: C.pale }); banner(b, [Math.sin(a) * 2.6, 3.06, Math.cos(a) * 2.6], a, 0.62, 1.5, { free: 0.3 }); }
      const A = a, R = 3.0 * Math.cos(TAU / 16) + 0.02; for (const e of [-0.6, 0, 0.6]) s.stroke(GLYPHS[(k * 3 + Math.round(e * 2) + 2) % GLYPHS.length], 0.19, 0.035, (x, y) => b.point([Math.sin(A) * R + Math.cos(A) * (x + e), 3.38 + y, Math.cos(A) * R - Math.sin(A) * (x + e)]), [Math.sin(A), 0, Math.cos(A)], '#8fd8ff', 'rune', { k: -1, ph: k / 8 }); }
  });
}
/** part of a flat hoop round `c`: n = its axis, from angle a0 over `arc`; studs and a broken end at each side */
export function hoopPart(b: Batch, c: V3, n: V3, R: number, a0: number, arc: number, w = 0.34, t = 0.14, o: { color?: string; inner?: string; step?: number } = {}): void {
  const l = Math.hypot(...n), N: V3 = [n[0] / l, n[1] / l, n[2] / l], U0: V3 = Math.abs(N[1]) > 0.95 ? [1, 0, 0] : [N[2], 0, -N[0]], ul = Math.hypot(...U0), U: V3 = [U0[0] / ul, U0[1] / ul, U0[2] / ul], V: V3 = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]];
  const P = (a: number, r: number, h: number): V3 => [0, 1, 2].map((k) => c[k] + (U[k] * Math.cos(a) + V[k] * Math.sin(a)) * r + N[k] * h) as unknown as V3, m = Math.max(4, Math.round(arc / (o.step ?? 0.085))), gold: [V3, V3, V3, V3][] = [], white: [V3, V3, V3, V3][] = [];
  const bar = (out: [V3, V3, V3, V3][], r0: number, r1: number, h: number, a: number, e: number, ends: boolean): void => { const q = (x: number, r: number, z: number): V3 => P(x, r, z); out.push([q(a, r1, -h), q(e, r1, -h), q(e, r1, h), q(a, r1, h)], [q(a, r0, h), q(e, r0, h), q(e, r0, -h), q(a, r0, -h)], [q(a, r0, h), q(a, r1, h), q(e, r1, h), q(e, r0, h)], [q(a, r0, -h), q(e, r0, -h), q(e, r1, -h), q(a, r1, -h)]); if (ends) out.push([q(a, r0, -h), q(a, r1, -h), q(a, r1, h), q(a, r0, h)], [q(e, r0, h), q(e, r1, h), q(e, r1, -h), q(e, r0, -h)]); };
  for (let i = 0; i < m; i++) { const a = a0 + (arc * i) / m, e = a0 + (arc * (i + 1)) / m, end = i === 0 || i === m - 1; bar(gold, R - w / 2, R + w / 2, t / 2, a, e, end); if (!end) bar(white, R - w * 0.26, R + w * 0.26, t / 2 + 0.03, a, e, i === 1 || i === m - 2); }
  const gg = quads(gold), gw = quads(white); for (const g of [gg, gw]) for (let k = 0; k < g.m.length; k++) g.m[k] &= 7; b.add(gg, M.gold, { color: o.color ?? C.gold, jitter: 0 }); b.add(gw, M.stone, { color: o.inner ?? C.navy, jitter: 0 });
  for (let i = 0; i < Math.floor(arc / 0.44); i++) { const a = a0 + 0.22 + i * 0.44; b.add(ball(w * 0.24, 8), M.gold, { at: P(a, R, t / 2 + 0.03), color: C.pale_gold }); b.add(ball(w * 0.24, 8), M.gold, { at: P(a, R, -t / 2 - 0.03), color: C.pale_gold }); }
}
/** the three rings, centred on the star: none of them ever passes in front of it */
export function rings(b: Batch): void {
  const k = Math.sin(48 * Math.PI / 180), q = Math.cos(48 * Math.PI / 180); // one stands square to the eye and is a halo; its lowest part is gone
  hoopPart(b, [0, 0, 0], [0, k, q], 5.25, -0.95, 3.95, 0.42, 0.16); hoopPart(b, [0, 0, 0], [0.62, 0.30, 0.62], 6.0, 0.15, 2.5, 0.34, 0.14); hoopPart(b, [0, 0, 0], [-0.75, 0.52, 0.35], 6.5, 0.5, 1.75, 0.3, 0.14);
}
void emblem; void frame; void paw;
