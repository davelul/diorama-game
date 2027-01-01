/**
 * The carving language of a people nobody has heard of. Three signs and a face:
 *   the ripple (half rings, one inside the other), the drop, the steps that go down into water,
 *   and somebody with closed eyes and full cheeks, holding their breath.
 */
import { Batch, Geo, box, convex, extrude, lathe, prism, type V2, type V3 } from '@/kit';
import { clamp01, lerp, smooth } from '@/core/math';
import type { P2 } from '@/sim/path';

export const LIME = '#cdc3a4', LIME_COOL = '#b3b196', LIME_DARK = '#8f907a', ALGAE = '#7f9a7c', VERDI = '#5f9484', OCHRE = '#c79a5c';
/** jade set into the stone. Dull green by day; after dark it remembers the sun (or something in it is alive) */
export const JADE: [string, { emissive: number; night: number; flicker: number }] = ['glow', { emissive: 2.6, night: 1, flicker: 0.05 }];
export const JADE_TINT = '#3fbfa6';
/** how finely the faces are cut: 1 on a good machine, less on a slow one. Set before building */
export const chisel = { fine: 1 };
const HEX = [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]];
/** paving stone from its four corners seen from above, counter-clockwise; ys = height of each corner */
export function slab(c: P2[], y: number | number[], depth: number, bevel = 0.045): Geo {
  const h = typeof y === 'number' ? [y, y, y, y] : y, lo = Math.min(...h) - depth; return convex([...c.map((p, i): V3 => [p[0], h[i], p[1]]), ...c.map((p): V3 => [p[0], lo, p[1]])], HEX, { bevel, skip: [1] });
}
/** wall stone: outer face from a to b (left to right seen from outside), n = outward normal of each end */
export function facing(a: P2, b: P2, na: P2, nb: P2, y0: number, y1: number, depth: number, out = 0, bevel = 0.05): Geo {
  const f = (p: P2, n: P2, k: number, y: number): V3 => [p[0] + n[0] * k, y, p[1] + n[1] * k];
  return convex([f(a, na, out, y0), f(b, nb, out, y0), f(b, nb, out, y1), f(a, na, out, y1), f(a, na, -depth, y0), f(b, nb, -depth, y0), f(b, nb, -depth, y1), f(a, na, -depth, y1)], HEX, { bevel, skip: [1] });
}
export interface Edge { x: number; z: number; nx: number; nz: number }
/** walk round a rounded box, left to right as seen from outside, starting at the left end of the front */
export function perimeter(hx: number, hz: number, r: number): { len: number; at(s: number): Edge } {
  const sx = 2 * (hx - r), sz = 2 * (hz - r), q = (Math.PI / 2) * r, len = 2 * (sx + sz) + 4 * q;
  return { len, at(s0) {
    let s = ((s0 % len) + len) % len; const side: [number, P2, P2][] = [[sx, [-hx + r, hz], [1, 0]], [sz, [hx, hz - r], [0, -1]], [sx, [hx - r, -hz], [-1, 0]], [sz, [-hx, -hz + r], [0, 1]]];
    for (let k = 0; k < 4; k++) { const [l, o, d] = side[k], n: P2 = [-d[1], d[0]]; if (s <= l) return { x: o[0] + d[0] * s, z: o[1] + d[1] * s, nx: n[0], nz: n[1] }; s -= l; const cx = o[0] + d[0] * l - n[0] * r, cz = o[1] + d[1] * l - n[1] * r; if (s <= q) { const a = s / r, ca = Math.cos(a), sa = Math.sin(a), nx = n[0] * ca + d[0] * sa, nz = n[1] * ca + d[1] * sa; return { x: cx + nx * r, z: cz + nz * r, nx, nz }; } s -= q; }
    return { x: -hx + r, z: hz, nx: 0, nz: 1 };
  } };
}

// ------------------------------------------------------------------ signs
const arc = (r0: number, r1: number, a0 = 0, a1 = Math.PI, n = 9): V2[] => { const o: V2[] = []; for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; o.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let k = n; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / n; o.push([Math.cos(a) * r0, Math.sin(a) * r0]); } return o; };
export const dropShape = (w: number, h: number, n = 12): V2[] => { const o: V2[] = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 - Math.PI / 2, s = Math.sin(a), up = clamp01((s + 1) / 2); o.push([Math.cos(a) * (w / 2) * (1 - 0.86 * Math.pow(up, 1.7)) * (k ? 1 : 0.0001 + 1), -h * 0.32 + s * h * 0.32 + Math.pow(up, 2.2) * h * 0.62]); } return o; };
/** the ripple: rings opening upward from a still line, a drop at the centre. Local +Z faces out, foot at y = 0, w = full width */
export function ripple(b: Batch, w: number, o: { depth?: number; rings?: number; color?: string; surface?: string; drop?: boolean; seg?: number } = {}): void {
  const n = o.rings ?? 3, R = w / 2, d = o.depth ?? 0.09, t = R / (n + 0.55); for (let k = 0; k < n; k++) { const r1 = R - k * t; b.add(extrude(arc(r1 - t * 0.56, r1, 0, Math.PI, o.seg ?? 9), d, { bevel: 0.022, smooth: 50, skipBack: true }), o.surface ?? 'limestone', { color: o.color ?? LIME, jitter: 0.05 }); }
  if (o.drop !== false) b.add(extrude(dropShape(t * 0.95, t * 1.3, 8), d, { bevel: 0.02, skipBack: true }), o.surface ?? 'limestone', { at: [0, t * 0.62, 0], color: o.color ?? LIME });
}
/** a disc of rings, the way they carved the sun, wheels and earrings. Faces +Z */
export function disc(R: number, d: number, seg = 28, rings = 3): Geo { const p: V2[] = [[0, 0], [R, 0], [R, d * 0.75], [R * 0.95, d]]; const t = (R * 0.95) / (rings + 0.5); for (let k = 0; k < rings; k++) { const r = R * 0.95 - (k + 0.55) * t; p.push([r + t * 0.12, d], [r + t * 0.05, d * 0.62], [r - t * 0.28, d * 0.62], [r - t * 0.36, d]); } p.push([0, d * 1.05]); return lathe(p, seg, { bevel: 0.012 }).rot(Math.PI / 2, 0, 0); }

// ------------------------------------------------------------------ the face
const G = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
/** height and shade of the carving at (x, y): face about 2 wide, y from −1.18 (chin) to 1.18 */
function relief(x: number, y: number): [number, number] {
    const ax = Math.abs(x); let f = 0, k = 0;
    // forehead: three ripples spreading from the root of the nose
    const q = Math.hypot(x, y - 0.42); if (y > 0.46 && q < 0.72) { const m = smooth(0.46, 0.56, y - 0.12 * ax) * smooth(0.72, 0.68, q) * smooth(0.13, 0.17, q), w = 0.5 + 0.5 * Math.cos(((q - 0.2) / 0.165) * Math.PI * 2), e = smooth(0.25, 0.6, w); f += m * 0.02 * e; k += m * (1 - e) * 0.7; }
    // brows run into the nose in one line
    const yb = 0.34 + 0.13 * Math.sin(Math.min(1, ax / 0.62) * 1.5) - 0.16 * smooth(0.6, 0.95, ax), br = Math.exp(-(((y - yb) / 0.085) ** 2)) * smooth(0.96, 0.78, ax); f += 0.11 * br;
    const under = Math.exp(-(((y - yb + 0.12) / 0.05) ** 2)) * smooth(0.85, 0.7, ax) * smooth(0.1, 0.2, ax); k += under * 0.22;
    // eyes, shut
    const ex = ax - 0.43, ey = y - 0.1; f -= 0.07 * Math.exp(-((ex / 0.38) ** 2) - (ey / 0.26) ** 2); const l2 = (ex / 0.30) ** 2 + (ey / 0.19) ** 2; if (l2 < 1) f += 0.14 * Math.sqrt(1 - l2);
    // nose
    const t = clamp01((0.4 - y) / 0.56), wn = lerp(0.075, 0.165, t * t), nose = smooth(wn * 1.35, wn * 0.55, ax) * smooth(-0.26, -0.14, y) * smooth(0.5, 0.36, y); f = Math.max(f, f * (1 - nose) + nose * lerp(0.10, 0.27, t)); f += 0.06 * G(ax, y, 0.18, -0.09, 0.09, 0.08);
    // the breath they are holding
    f += 0.22 * G(ax, y, 0.56, -0.38, 0.34, 0.3);
    // full lips, shut
    f += 0.11 * G(x, y, 0, -0.48, 0.2, 0.12); f += 0.07 * G(x, y, 0, -0.9, 0.32, 0.14);
    return [f, Math.min(1, k)];
}
/** The lines of the face are strokes of their own, laid on the stone: crisp at any fineness of the carving. [from, to, half width, y(x)] */
const LINES: [number, number, number, (x: number) => number][] = [...[-1, 1].map((s): [number, number, number, (x: number) => number] => [s * 0.43 - 0.31, s * 0.43 + 0.31, 0.034, (x) => -0.025 + 0.135 * ((x - s * 0.43) / 0.31) ** 2]), [-0.2, 0.2, 0.027, (x) => -0.475 + 0.03 * Math.cos(x * 20) * Math.exp(-((x / 0.12) ** 2))], [-0.11, 0.11, 0.016, (x) => -0.66 - 0.9 * x * x]];
function strokes(g: Geo, dark: number[], lines: typeof LINES, at: (x: number, y: number) => V3): void {
  for (const [a, b, half, fy] of lines) { const n = 12; let q = -1; for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n), y = fy(x), h = half * Math.pow(Math.max(0, 1 - (2 * i / n - 1) ** 2), 0.6) + 0.002; for (const s of [-1, 1]) { const p = at(x, y + s * h), j = g.v(p[0], p[1], p[2], 0, 0, 1, p[0], p[1], p[2]); dark.push(1.12); if (s < 0) { if (q >= 0) { g.tri(q, j, j + 1); g.tri(q, j + 1, q + 1); } q = j; } } } }
}
/** a slab with eyes, brow and nose only, from the tip of the nose up; the mouth is somewhere else. w wide, foot at y = 0, faces +Z */
export function brow(w: number, h: number, d: number, nu = 90, nv = 50): Geo { nu = Math.round(nu * chisel.fine); nv = Math.round(nv * chisel.fine);
  const g = new Geo(), y0 = -0.24, y1 = 1.02, dark: number[] = []; for (let j = 0; j <= nv + 2; j++) for (let i = 0; i <= nu + 2; i++) { const ei = i === 0 || i === nu + 2, ej = j === 0 || j === nv + 2, u = Math.min(1, Math.max(0, (i - 1) / nu)), v = Math.min(1, Math.max(0, (j - 1) / nv)), x = u * 2 - 1, y = lerp(y0, y1, v); const edge = smooth(0, 0.07, Math.min(u, 1 - u)) * smooth(0, 0.06, 1 - v) * smooth(-0.01, 0.03, v), [f, k] = relief(x * 0.93, y); g.v(x * w / 2 + (i === 0 ? -0.02 : i === nu + 2 ? 0.02 : 0), v * h + (j === 0 ? -0.02 : j === nv + 2 ? 0.02 : 0), ei || ej ? -d : (f * 1.15 - 0.1 * x * x) * edge * d * 1.5 - 0.1 * (1 - edge), 0, 0, 1, x * w / 2, v * h, 0); dark.push(k * edge); }
  const W = nu + 3; for (let j = 0; j < nv + 2; j++) for (let i = 0; i < nu + 2; i++) { const p = j * W + i; g.tri(p, p + 1, p + W + 1); g.tri(p, p + W + 1, p + W); }
  strokes(g, dark, LINES.slice(0, 2), (x, y) => [x / 0.93 * w / 2, (y - y0) / (y1 - y0) * h, (relief(x, y)[0] * 1.15 - 0.1 * (x / 0.93) ** 2) * d * 1.5 + 0.024 * w / 2]);
  g.smooth(50).remap('y'); return g.paint((_x, _y, _z, i) => { const m = 1 - 0.62 * dark[i]; return [m, m, m * 0.98]; });
}
/** About 2 wide, 2.4 high, chin at y = 0, looking along +Z. Closed lids, a long nose, cheeks full of air. */
export function face(nu = 84, nv = 62): Geo { nu = Math.round(nu * chisel.fine); nv = Math.round(nv * chisel.fine);
  const g = new Geo(), HX = 1, HY = 1.18, HZ = 0.9, P = 3.1; const dark: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const s = (i / nu) * 2 - 1, a = Math.PI * (0.52 * s + 0.48 * s * s * s), e = ((j / nv) * 2 - 1) * Math.PI * 0.5, ce = Math.cos(e), dx = Math.sin(a) * ce, dy = Math.sin(e), dz = Math.cos(a) * ce;
    const r = 1 / Math.pow(Math.abs(dx) ** P + Math.abs(dy) ** P + Math.abs(dz) ** P, 1 / P); let x = dx * r * HX, y = dy * r * HY, z = dz * r * HZ; const w = smooth(0.05, 0.6, dz * r) * smooth(1.0, 0.86, Math.abs(x)); const [f, k] = w > 0 ? relief(x, y) : [0, 0];
    z += f * w; x += x * 0.12 * Math.max(0, f) * w; if (dz < 0) z *= 0.75; g.v(x, y + HY, z, 0, 0, 1, x, y, z); dark.push(k * w);
  }
  const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * W + i; if (j) g.tri(p, p + 1, p + W + 1); if (j < nv - 1) g.tri(p, p + W + 1, p + W); }
  strokes(g, dark, LINES, (x, y) => { const f = relief(x, y)[0]; return [x + x * 0.12 * f, y + HY, HZ * Math.pow(Math.max(0, 1 - Math.abs(x) ** P - Math.abs(y / HY) ** P), 1 / P) + f + 0.022]; });
  g.smooth().remap('y'); return g.paint((_x, y, _z, i) => { const d = 1 - 0.62 * dark[i], m = 1 - 0.16 * smooth(0.7, 0.0, y); return [d * m, d * m * (1 + 0.02 * (1 - m)), d * m * 0.98]; });
}
let faceCache: Geo | null = null, cachedAt = 0;
export interface HeadOpts { /** false = only hat and ears */ face?: boolean; cap?: boolean; ears?: boolean; color?: string; moss?: number; detail?: [number, number] }
/** the whole head: face, earrings, and the stepped hat. Chin at y = 0, about 3 high */
export function head(b: Batch, o: HeadOpts = {}): void {
  const c = o.color ?? LIME; if (o.face !== false) b.add(o.detail ? face(...o.detail) : (faceCache && cachedAt === chisel.fine ? faceCache : ((cachedAt = chisel.fine), (faceCache = face()))), 'limestone', { color: c, jitter: 0, top: 'none', wear: 0.05 });
  if (o.ears !== false) for (const s of [-1, 1]) { b.add(disc(0.4, 0.2, 22, 2).rot(0, (s * Math.PI) / 2, 0), 'limestone', { at: [s * 0.94, 1.12, -0.12], color: c, jitter: 0.04 }); b.add(extrude(dropShape(0.3, 0.5), 0.16, { bevel: 0.03 }).rot(0, (s * Math.PI) / 2, 0), 'limestone', { at: [s * 1.03, 0.42, -0.1], color: c }); }
  if (o.cap !== false) [[1.06, 0.8, 0.26], [0.82, 0.62, 0.24], [0.56, 0.44, 0.22]].reduce((y, [w, d, h]) => { b.add(prism(rr(w, d, 0.2), h, { bevel: 0.05, top: 0.96 }), 'limestone', { at: [0, y, -0.02], color: c, top: 'moss', topAmount: 0.45 + (o.moss ?? 0.5) * 0.6 }); return y + h - 0.01; }, 2.22);
}
export const rr = (hx: number, hz: number, r: number, n = 3): V2[] => { const o: V2[] = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= n; k++) { const a = (a0 + k / n) * (Math.PI / 2); o.push([sx * (hx - r) + Math.cos(a) * r, sz * (hz - r) + Math.sin(a) * r]); } return o; };

// ------------------------------------------------------------------ furniture
/** a post with a drop on top and a ring round its neck: they marked every edge of the water with these. ~1.15 high */
export function marker(b: Batch, o: { h?: number; color?: string; broken?: boolean } = {}): void {
  const h = o.h ?? 0.72, c = o.color ?? LIME; b.add(prism(rr(0.2, 0.2, 0.06, 2), h, { bevel: 0.03, top: 0.86 }), 'limestone', { color: c, top: 'moss', topAmount: 0.4 }); if (o.broken) return;
  b.add(lathe([[0, 0], [0.21, 0], [0.24, 0.05], [0.21, 0.1], [0.13, 0.12]], 12), 'limestone', { at: [0, h - 0.02, 0], color: c }); b.add(lathe([[0, 0], [0.1, 0.02], [0.175, 0.12], [0.18, 0.2], [0.13, 0.32], [0.055, 0.43], [0, 0.5]], 12, { bevel: 0, crease: 60 }), 'limestone', { at: [0, h + 0.07, 0], color: c, top: 'moss', topAmount: 0.3 });
}
/** standing slab with the story of the place: a face, steps, ripples. ~2 high, faces +Z */
export function stela(b: Batch, h = 1.9, w = 0.95): void {
  const o: V2[] = [[-w / 2, 0], [w / 2, 0], [w / 2 * 0.94, h * 0.78]]; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; o.push([Math.cos(a) * (w / 2) * 0.94, h * 0.78 + Math.sin(a) * h * 0.22]); } o.push([-w / 2 * 0.94, h * 0.78]);
  b.add(extrude(o, 0.3, { bevel: 0.05, smooth: 35, grain: 'y' }), 'limestone', { color: LIME_COOL, top: 'moss', topAmount: 0.6 }); b.at([0, h * 0.62, 0.15], 0, () => ripple(b, w * 0.72, { depth: 0.1, color: LIME }));
  for (let k = 0; k < 3; k++) b.add(box(w * (0.72 - 0.2 * k), 0.1, 0.1, { bevel: 0.02, skip: ['-z'] }), 'limestone', { at: [-w * 0.1 * k, h * (0.5 - 0.1 * k), 0.17], color: LIME }); b.add(extrude(dropShape(0.2, 0.3), 0.1, { bevel: 0.025, skipBack: true }), 'limestone', { at: [w * 0.2, h * 0.22, 0.17], color: LIME });
}
/** drum of a fallen column, lying along X or standing */
export function drum(b: Batch, r: number, len: number, o: { stand?: boolean; color?: string } = {}): void {
  const p: V2[] = [[0, 0], [r * 0.93, 0], [r, 0.06], [r, len - 0.06], [r * 0.93, len], [0, len]]; const g = lathe(p, 16, { bevel: 0.02 }); g.warp((q) => { const a = Math.atan2(q[2], q[0]), k = 1 - 0.045 * Math.pow(Math.abs(Math.sin(a * 6)), 0.6) * (Math.hypot(q[0], q[2]) > r * 0.9 ? 1 : 0); q[0] *= k; q[2] *= k; }); if (!o.stand) g.move(0, -len / 2, 0).rot(0, 0, Math.PI / 2); b.add(g, 'limestone', { color: o.color ?? LIME_COOL, top: 'moss', topAmount: 0.45 });
}
