/**
 * The landmark. A triple-nave stave church after Borgund, squeezed a little so it fits the hand: gallery, aisle, nave, chancel, apse, ridge turret.
 * Every shingle is laid, every arch is cut. Local frame: floor terrace at y = 0, portal toward +Z.
 */
import * as THREE from 'three';
import { Batch, Geo, ball, beam, box, chain, cyl, extrude, lathe, log, ring, rrect, sheet, stone, sweep, tube, window, type Slope, type V2, type V3 } from '@/kit';
import { shingle } from './roofing';
import { GILT, HONEY, TAR, TAR_DARK, TAR_WARM, archHole, column, crest, dragon, interlace } from './carving';

const F = 0.55;                                   // floor on its boulders
const SV = { x: 4.05, z: 4.7 }, AI = { x: 2.8, z: 3.45 }, NA = { x: 1.75, z: 2.4 };   // half sizes: gallery, aisle, nave
const CH = { x: 2.8, z0: -4.4, z1: -8.8 }, CI = { x: 1.65, z1: -8.6 };                // chancel gallery, chancel
const Y = { sill: F + 0.8, arch: F + 2.1, g0: F + 2.32, g1: F + 3.58, a0: F + 4.3, a1: F + 5.85, n0: F + 6.75, ridge: F + 10.1 };
type Side = { a: V3; b: V3 };                      // left and right end seen from outside

const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dist = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** One sloping plane between an eave line and a head line, slightly hollow, boarded underneath, shingled on top. */
function plane(b: Batch, eave: Side, head: Side, o: { tw?: number; tl?: number; color?: string; accent?: string; hollow?: number; fascia?: boolean; rafters?: number; moss?: number; bleach?: number } = {}): void {
  const mid = (s: Side): V3 => lerp3(s.a, s.b, 0.5), L = dist(mid(eave), mid(head)), h0 = dist(eave.a, eave.b) / 2, h1 = dist(head.a, head.b) / 2, hol = o.hollow ?? 0.13;
  const at = (u: number, v: number): V3 => { const t = v / L, hw = h0 + (h1 - h0) * t, k = 0.5 + u / (2 * Math.max(hw, 1e-3)); const p = lerp3(lerp3(eave.a, eave.b, k), lerp3(head.a, head.b, k), t); p[1] -= hol * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 1.0; return p; };
  const s: Slope = { L, half: (v) => Math.max(0.01, h0 + (h1 - h0) * (v / L)), P: at };
  b.add(sheet(2, 5, (i, j) => { const v = j * L; return at((i * 2 - 1) * s.half(v), v); }, { thick: 0.08, map: 'tri' }), 'wood.rough', { color: TAR_DARK });
    shingle(b, s, { w: o.tw ?? 0.33, l: o.tl ?? 0.3, moss: o.moss ?? 0.15, bleach: o.bleach ?? 0.5 });
  const dn: V3 = [0, -0.1, 0]; if (o.fascia !== false) b.add(beam([eave.a[0], eave.a[1] + dn[1], eave.a[2]], [eave.b[0], eave.b[1] + dn[1], eave.b[2]], 0.09, 0.15, { rng: b.rng }), 'wood.tar', { color: TAR_WARM, wear: 0.05 });
  const n = o.rafters ?? Math.round(h0 / 0.42); for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * 2 * (h0 - 0.25), e = at(u, 0.02), f = at(u * (s.half(L * 0.45) / h0), L * 0.45); b.add(beam([e[0], e[1] - 0.14, e[2]], [f[0], f[1] - 0.14, f[2]], 0.09, 0.11, { rng: b.rng }), 'wood.tar', { color: TAR_DARK }); }
}
/** Lean-to roof all the way round a box: four planes and four hips. */
function skirt(b: Batch, ox: number, z0: number, z1: number, ix: number, iz0: number, iz1: number, y0: number, y1: number, o: Parameters<typeof plane>[3] & { sides?: string } = {}): void {
  const sd = o.sides ?? 'fblr', E = (x: number, z: number): V3 => [x, y0, z], H = (x: number, z: number): V3 => [x, y1, z];
  if (sd.includes('f')) plane(b, { a: E(-ox, z1), b: E(ox, z1) }, { a: H(-ix, iz1), b: H(ix, iz1) }, o);
  if (sd.includes('b')) plane(b, { a: E(ox, z0), b: E(-ox, z0) }, { a: H(ix, iz0), b: H(-ix, iz0) }, o);
  if (sd.includes('r')) plane(b, { a: E(ox, z1), b: E(ox, z0) }, { a: H(ix, iz1), b: H(ix, iz0) }, o);
  if (sd.includes('l')) plane(b, { a: E(-ox, z0), b: E(-ox, z1) }, { a: H(-ix, iz0), b: H(-ix, iz1) }, o);
  const hip = (sx: number, front: boolean): void => { const a = E(sx * ox, front ? z1 : z0), e = H(sx * ix, front ? iz1 : iz0), pts: V3[] = []; for (let k = 0; k <= 6; k++) { const p = lerp3(a, e, k / 6); p[1] += 0.12 - (o.hollow ?? 0.13) * Math.sin((k / 6) * Math.PI); pts.push(p); } b.add(sweep([[0.11, -0.05], [0.1, 0.04], [0, 0.1], [-0.1, 0.04], [-0.11, -0.05]], pts, { crease: 30, seg: 8 }), 'wood.tar', { color: TAR_WARM, wear: 0.06 }); };
  for (const sx of [1, -1]) { if (sd.includes('f')) hip(sx, true); if (sd.includes('b')) hip(sx, false); }
  // flashing where the roof meets the wall
  const W = (p: V3, q: V3): void => { b.add(beam(p, q, 0.1, 0.13, { rng: b.rng }), 'wood.tar', { color: TAR_WARM }); }; const yy = y1 + 0.06;
  if (sd.includes('f')) W([-ix, yy, iz1], [ix, yy, iz1]); if (sd.includes('r')) W([ix, yy, iz1], [ix, yy, iz0]); if (sd.includes('l')) W([-ix, yy, iz0], [-ix, yy, iz1]);
}
/** Upright tarred staves from a to b (seen from outside, left to right), y0..y1. Corner posts are separate. */
function staves(b: Batch, a: V2, e: V2, y0: number, y1: number | ((t: number) => number), o: { w?: number; color?: string; t?: number } = {}): void {
  const L = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(L / (o.w ?? 0.27))), w = L / n, yaw = Math.atan2(-(e[1] - a[1]), e[0] - a[0]), R = b.rng;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, top = typeof y1 === 'number' ? y1 : y1(t), h = top - y0; if (h < 0.06) continue; b.add(box(w - 0.008, h, o.t ?? 0.12, { grain: 'y', bevel: 0.028, wobble: 0.007, rng: R, skip: ['-z', '-y'] }), 'wood.tar', { at: [a[0] + (e[0] - a[0]) * t, y0 + h / 2, a[1] + (e[1] - a[1]) * t], rot: yaw, color: o.color ?? (i % 5 === 2 ? TAR_WARM : TAR), jitter: 0.16, wear: R.range(-0.06, 0.12) }); }
}
const post = (b: Batch, x: number, z: number, y0: number, y1: number, r: number, color = TAR_WARM): void => { b.add(lathe([[0, y0], [r * 1.35, y0], [r * 1.35, y0 + r * 0.8], [r, y0 + r * 1.5], [r * 0.94, y1], [0, y1]], 12, { bevel: 0.02 }), 'log.tar', { at: [x, 0, z], color, wear: 0.05 }); };

/** Arcade wall between two points: boarded parapet, a row of cut arches on turned columns, plate beam. Lets the light out. */
function arcade(b: Batch, a: V2, e: V2, o: { skip?: [number, number]; bay?: number } = {}): void {
  const L = Math.hypot(e[0] - a[0], e[1] - a[1]), yaw = Math.atan2(-(e[1] - a[1]), e[0] - a[0]);
  b.at([(a[0] + e[0]) / 2, 0, (a[1] + e[1]) / 2], yaw, () => {
    const seg: [number, number][] = o.skip ? [[-L / 2, o.skip[0]], [o.skip[1], L / 2]] : [[-L / 2, L / 2]];
    for (const [x0, x1] of seg) {
      const len = x1 - x0; if (len < 0.3) continue; const n = Math.max(1, Math.round(len / (o.bay ?? 0.7))), u = len / n, c = (x0 + x1) / 2;
      staves(b, [x0, 0], [x1, 0], F - 0.02, Y.sill - 0.04, { w: 0.21 });
      b.add(box(len, 0.13, 0.24, { bevel: 0.03, rng: b.rng, wobble: 0.008 }), 'wood.tar', { at: [c, Y.sill, 0.02], color: TAR_WARM, wear: 0.12 }); b.add(box(len, 0.12, 0.2, { bevel: 0.03 }), 'wood.tar', { at: [c, F + 0.04, 0.02], color: TAR_WARM });
      const H = Y.g0 - Y.sill, holes = Array.from({ length: n }, (_, i) => archHole((i + 0.5 - n / 2) * u, 0.13, u * 0.7, H - 0.32));
      b.add(extrude([[-len / 2, 0.06], [len / 2, 0.06], [len / 2, H], [-len / 2, H]], 0.12, { bevel: 0.03, holes, smooth: 35 }), 'wood.tar', { at: [c, Y.sill, 0], color: TAR, wear: 0.1 });
      for (let i = 0; i <= n; i++) { const x = x0 + i * u; column(b, H - 0.42, 0.055, { at: [x, Y.sill + 0.06, 0.075], seg: 8, color: HONEY }); if (i < n) b.add(tube(Array.from({ length: 7 }, (_, k): V3 => { const q = (k / 6) * Math.PI; return [x + u / 2 + Math.cos(q) * u * 0.4, Y.sill + H - 0.19 - u * 0.35 + Math.sin(q) * u * 0.4, 0.07]; }), 0.022, { around: 5, smooth: false }), 'wood.tar', { color: HONEY, wear: 0.15 }); }
      b.add(box(len + 0.1, 0.17, 0.2, { bevel: 0.03, rng: b.rng, wobble: 0.008 }), 'wood.tar', { at: [c, Y.g0 + 0.04, 0], color: TAR_WARM });
    }
  });
}

/** where the gallery lanterns hang (church-local) */
export const GALLERY: V3[] = [[-3.4, F + 1.75, 3.4], [-3.4, F + 1.75, 0.6], [-3.4, F + 1.75, -2.6], [3.4, F + 1.75, 3.4], [3.4, F + 1.75, 0.6], [3.4, F + 1.75, -2.6], [2.2, F + 1.75, -6.4], [-2.2, F + 1.75, -6.4], [-2.0, F + 1.75, 4.1], [2.0, F + 1.75, 4.1]];
const GLOW: [string, object] = ['glow', { tex: 'plank', emissive: 2.6, night: 0.93, flicker: 0.1 }];
/** Boards that carry the lanterns' light as painted-in emission: the gallery glows without costing a single real light. */
function litBoards(b: Batch, nu: number, nv: number, fn: (u: number, v: number) => V3, n: V3, gain = 1, o: { from?: V3[]; color?: string; night?: number; tex?: string; reach?: number } = {}): void {
  const g = sheet(nu, nv, fn, { map: 'uv' }), wall = n[1] === 0; const hot: number[] = [];
  if (wall && !o.color) { // boards stand up, and a thin dark batten covers every joint
    for (let k = 0; k < g.l.length; k += 3) { const q = g.l[k]; g.l[k] = g.l[k + 1]; g.l[k + 1] = q; } const a = fn(0, 0), e = fn(1, 0), m = Math.max(1, Math.round(Math.hypot(e[0] - a[0], e[2] - a[2]) / 0.3)); for (let i = 1; i < m; i++) { const p = fn(i / m, 0), q = fn(i / m, 1); b.add(beam([p[0] + n[0] * 0.015, p[1], p[2] + n[2] * 0.015], [q[0] + n[0] * 0.015, q[1], q[2] + n[2] * 0.015], 0.055, 0.055, { bevel: 0 } as never), 'wood.tar', { color: TAR_WARM }); }
  }
  g.paint((x, y, z) => { let s = 0; for (const l of o.from ?? GALLERY) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz, c = Math.max(0.12, (dx * n[0] + dy * n[1] + dz * n[2]) / Math.sqrt(d2 + 1e-4)); s += (0.5 * c) / (0.18 + d2 * (o.reach ?? 1.1)); } s = Math.min(1, s * gain) ** 1.0; hot.push(s); return [s, s * (0.5 + 0.28 * s), s * (0.18 + 0.3 * s * s)]; });
  b.add(g, o.night !== undefined || o.tex ? ['glow', { tex: o.tex ?? 'plank', emissive: 2.6, night: o.night ?? 0.93, flicker: 0.1 }] : GLOW as [string, object], { color: o.color ?? '#ffb45c', jitter: 0, bucket: 'solid' });
}
function lantern(b: Batch, p: V3, s = 1): void {
  b.at(p, 0, () => { b.add(chain([0, 0.42 * s, 0], [0, 0.14 * s, 0], { link: 0.07 * s, r: 0.009 * s }), 'iron'); b.add(lathe([[0, 0.15], [0.035, 0.13], [0.1, 0.07], [0.115, 0.04], [0, 0.04]].map(([r, y]): V2 => [r * s, y * s]), 6, { bevel: 0.004 }), 'iron'); b.add(lathe([[0, -0.17], [0.09, -0.17], [0.1, -0.13], [0, -0.13]].map(([r, y]): V2 => [r * s, y * s]), 6, { bevel: 0.004 }), 'iron'); b.add(lathe([[0.078, -0.13], [0.09, -0.05], [0.078, 0.04]].map(([r, y]): V2 => [r * s, y * s]), 6, { bevel: 0 }), 'glow', { color: '#ffb24e' }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.add(cyl(0.008 * s, 0.008 * s, 0.18 * s, 4, { bevel: 0 }), 'iron', { at: [Math.sin(a) * 0.095 * s, -0.14 * s, Math.cos(a) * 0.095 * s] }); } });
}

/** Steep gable along local Z between z0 and z1 (ridge), eave half width hx + over, with bargeboards, crest and optional dragons. */
function gable(b: Batch, hx: number, z0: number, z1: number, y0: number, ridge: number, o: { over?: number; og?: number; dragons?: [boolean, boolean]; ds?: number; crest?: number; tw?: number; tl?: number; moss?: number } = {}): void {
  const ov = o.over ?? 0.5, og = o.og ?? 0.45, m = (ridge - y0) / hx, ex = hx + ov, ey = y0 - ov * m * 0.72, za = z0 - og, zb = z1 + og;
  for (const s of [1, -1]) plane(b, s > 0 ? { a: [ex, ey, zb], b: [ex, ey, za] } : { a: [-ex, ey, za], b: [-ex, ey, zb] }, s > 0 ? { a: [0.02, ridge, zb], b: [0.02, ridge, za] } : { a: [-0.02, ridge, za], b: [-0.02, ridge, zb] }, { hollow: 0.16, tw: o.tw, tl: o.tl, moss: o.moss });
  const L = zb - za, c = (za + zb) / 2; for (const s of [1, -1]) b.add(beam([s * 0.1, ridge + 0.02, za], [s * 0.1, ridge + 0.02, zb], 0.28, 0.06, { up: [s * Math.sin(Math.atan(m)), Math.cos(Math.atan(m)), 0], rng: b.rng }), 'wood.tar', { color: TAR_WARM });
  if (o.crest !== 0) crest(b, L - 0.3, { at: [0, ridge + 0.12, c], rot: Math.PI / 2, h: o.crest ?? 0.42 });
  for (const [k, z] of [[0, zb], [1, za]] as const) { const sg = k ? -1 : 1; for (const s of [1, -1]) { const pts: V3[] = []; for (let q = 0; q <= 7; q++) { const t = q / 7; pts.push([s * ex * (1 - t) * 1.02, ey + (ridge - ey) * t - 0.16 * Math.sin(Math.PI * t) + 0.02, z + sg * 0.05]); } b.add(sweep(rrect(0.09, 0.36, 0.025), pts, { seg: 8, up: [0, 1, 0] }), 'wood.tar', { color: TAR_WARM, wear: 0.12 }); b.add(sweep(rrect(0.05, 0.1, 0.015), pts.map((p): V3 => [p[0], p[1] + 0.02, p[2] + sg * 0.06]), { seg: 8, up: [0, 1, 0] }), 'wood.tar', { color: HONEY, wear: 0.15 }); } if (o.dragons?.[k]) dragon(b, { at: [0, ridge + 0.1, z - sg * 0.1], rot: -sg * Math.PI / 2, s: o.ds ?? 0.95 }); }
}
function cross(b: Batch, at: V3, s = 1, color = GILT): void { b.at(at, 0, () => { const S = 'gold'; b.add(lathe([[0, 0], [0.07, 0], [0.05, 0.1], [0.1, 0.17], [0.03, 0.24], [0, 0.24]].map(([r, y]): V2 => [r * s, y * s]), 8), S, { color }); b.add(box(0.055 * s, 0.72 * s, 0.05 * s, { bevel: 0.012 }), S, { at: [0, 0.55 * s, 0], color }); b.add(box(0.42 * s, 0.055 * s, 0.05 * s, { bevel: 0.012 }), S, { at: [0, 0.66 * s, 0], color }); for (const [x, y] of [[-0.22, 0.66], [0.22, 0.66], [0, 0.92]]) b.add(ball(0.05 * s, 7), S, { at: [x * s, y * s, 0], color }); }); }

/** Round apse: gallery, drum, conical roofs. Centre at (0, z). */
function apse(b: Batch, z: number): void {
  const R0 = CH.x, half = (r: (v: number) => number) => (v: number): number => (r(v) * Math.PI) / 2;
  const cone = (r0: number, y0: number, r1: number, y1: number, full = false, tl = 0.29): void => { const L = Math.hypot(r0 - r1, y1 - y0), rv = (v: number): number => Math.max(0.03, r0 + (r1 - r0) * (v / L)), arc = full ? Math.PI : Math.PI / 2; const P = (u: number, v: number): V3 => { const r = rv(v), a = u / r + Math.PI; return [Math.sin(a) * r, y0 + (y1 - y0) * (v / L) - 0.1 * Math.sin(Math.PI * Math.min(1, v / L)), z + Math.cos(a) * r]; };
    b.add(sheet(full ? 20 : 14, 3, (i, j) => P((i * 2 - 1) * rv(j * L) * arc, j * L), { thick: 0.07, map: 'tri' }), 'wood.rough', { color: TAR_DARK }); shingle(b, { L, radial: true, half: full ? (v) => rv(v) * Math.PI : half(rv), P }, { w: 0.32, l: tl, moss: full ? 0.1 : 0.45, bleach: 0.45 }); };
  const arcWall = (r: number, y0: number, y1: number, a0: number, a1: number, w: number, color?: string): void => { const n = Math.round(((a1 - a0) * r) / w); for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) / n) * (a1 - a0); b.add(box(((a1 - a0) * r) / n + 0.01, y1 - y0, 0.12, { grain: 'y', bevel: 0.026, wobble: 0.006, rng: b.rng, skip: ['-z', '-y'] }), 'wood.tar', { at: [Math.sin(a) * r, (y0 + y1) / 2, z + Math.cos(a) * r], rot: a, color: color ?? (i % 4 === 1 ? TAR_WARM : TAR), jitter: 0.15 }); } };
  const H = Math.PI / 2; arcWall(R0, F - 0.02, Y.sill, H, 3 * H, 0.22); b.add(ring(R0, 0.08, 20, 6, Math.PI).rot(0, H, 0), 'wood.tar', { at: [0, Y.sill + 0.02, z], color: TAR_WARM }); b.add(ring(R0, 0.1, 20, 6, Math.PI).rot(0, H, 0), 'wood.tar', { at: [0, Y.g0, z], color: TAR_WARM });
  const nb = 13; for (let i = 0; i <= nb; i++) { const a = H + (i / nb) * Math.PI, at: V3 = [Math.sin(a) * R0, Y.sill + 0.06, z + Math.cos(a) * R0]; column(b, Y.g0 - Y.sill - 0.1, 0.07, { at, seg: 8 }); }
  cone(R0 + 0.48, Y.g0 - 0.12, CI.x - 0.1, Y.g1 - 0.1); arcWall(CI.x - 0.12, Y.g1 - 0.4, Y.a0 - 0.1, H, 3 * H, 0.24); cone(CI.x + 0.3, Y.a0 - 0.2, 0.5, Y.a1 - 0.1);
  // little round turret on top
  arcWall(0.5, Y.a1 - 0.5, Y.a1 + 0.62, 0, 4 * H, 0.2); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; b.add(box(0.16, 0.34, 0.05, { bevel: 0.01 }), 'coal', { at: [Math.sin(a) * 0.54, Y.a1 + 0.28, z + Math.cos(a) * 0.54], rot: a }); } cone(0.82, Y.a1 + 0.5, 0.05, Y.a1 + 2.2, true, 0.25); cross(b, [0, Y.a1 + 2.12, z], 0.8);
}

/** The whole building. Returns nothing; nodes: 'cock', 'ridgebell'. */
export function church(b: Batch): void {
  const R = b.rng;
  // --- footing: rounded boulders under a heavy sill, a dry plinth course in front
  const foot = (a: V2, e: V2): void => { const L = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.round(L / 0.72); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.add(stone((L / n) * 1.06, R.range(0.6, 0.78), R.range(0.55, 0.8), { rng: R, round: 0.7, rough: 0.07, detail: 3 }), 'granite', { at: [a[0] + (e[0] - a[0]) * t, 0.18, a[1] + (e[1] - a[1]) * t], rot: Math.atan2(-(e[1] - a[1]), e[0] - a[0]) + R.range(-0.1, 0.1), color: R.pick(['#8f8c87', '#7e7d7c', '#9a958b']), top: 'moss', topAmount: 0.55 }); } };
  foot([-SV.x, SV.z], [-1.6, SV.z]); foot([1.6, SV.z], [SV.x, SV.z]); foot([SV.x, SV.z], [SV.x, -SV.z]); foot([-SV.x, -SV.z], [-SV.x, SV.z]); foot([SV.x, -SV.z], [CH.x, -SV.z]); foot([-CH.x, -SV.z], [-SV.x, -SV.z]); foot([CH.x, -SV.z], [CH.x, CH.z1]); foot([-CH.x, CH.z1], [-CH.x, -SV.z]);
  for (let i = 0; i < 12; i++) { const a = Math.PI / 2 + ((i + 0.5) / 12) * Math.PI; b.add(stone(0.78, 0.7, 0.66, { rng: R, round: 0.7, detail: 2 }), 'granite', { at: [Math.sin(a) * CH.x, 0.18, CH.z1 + Math.cos(a) * CH.x], rot: a, top: 'moss', topAmount: 0.6 }); }
  // floors
  b.add(box(SV.x * 2, 0.1, SV.z * 2, { grain: 'z' }), 'wood.tar', { at: [0, F - 0.06, 0], color: TAR_WARM }); b.add(box(CH.x * 2, 0.1, 4.6, { grain: 'z' }), 'wood.tar', { at: [0, F - 0.06, -6.8], color: TAR_WARM });
  // --- gallery
  arcade(b, [-SV.x, SV.z], [SV.x, SV.z], { skip: [-1.55, 1.55] }); arcade(b, [SV.x, SV.z], [SV.x, -SV.z]); arcade(b, [-SV.x, -SV.z], [-SV.x, SV.z]);
  arcade(b, [SV.x, -SV.z], [CH.x, -SV.z]); arcade(b, [-CH.x, -SV.z], [-SV.x, -SV.z]); arcade(b, [CH.x, -SV.z], [CH.x, CH.z1]); arcade(b, [-CH.x, CH.z1], [-CH.x, -SV.z]);
  for (const [x, z] of [[-SV.x, SV.z], [SV.x, SV.z], [SV.x, -SV.z], [-SV.x, -SV.z], [CH.x, CH.z1], [-CH.x, CH.z1]]) post(b, x, z, F - 0.1, Y.g0 + 0.1, 0.17);
  for (const p of GALLERY) lantern(b, p);
  // glowing inner walls, floor and soffit
  const fr = (p: V3, q: V3, y0: number, y1: number): ((u: number, v: number) => V3) => (u, v) => [p[0] + (q[0] - p[0]) * u, y0 + (y1 - y0) * v, p[2] + (q[2] - p[2]) * u]; const top = Y.g1 - 0.1;
  litBoards(b, 26, 6, fr([AI.x + 0.02, 0, AI.z], [AI.x + 0.02, 0, -SV.z], F, top), [1, 0, 0]); litBoards(b, 26, 6, fr([-AI.x - 0.02, 0, -SV.z], [-AI.x - 0.02, 0, AI.z], F, top), [-1, 0, 0]); for (const s of [-1, 1]) litBoards(b, 7, 6, fr([s < 0 ? -AI.x : 0.98, 0, AI.z + 0.02], [s < 0 ? -0.98 : AI.x, 0, AI.z + 0.02], F, top), [0, 0, 1]); litBoards(b, 7, 3, fr([-0.98, 0, AI.z + 0.02], [0.98, 0, AI.z + 0.02], F + 2.3, top), [0, 0, 1]);
  litBoards(b, 14, 6, fr([CI.x + 0.1, 0, -SV.z + 0.2], [CI.x + 0.1, 0, CH.z1], F, top), [1, 0, 0]); litBoards(b, 14, 6, fr([-CI.x - 0.1, 0, CH.z1], [-CI.x - 0.1, 0, -SV.z + 0.2], F, top), [-1, 0, 0]);
  for (const s of [1, -1]) litBoards(b, 22, 4, (u, v) => { const x = AI.x + (SV.x - AI.x) * v; return [s * x, F + 0.02, s > 0 ? SV.z - u * 2 * SV.z : -SV.z + u * 2 * SV.z]; }, [0, 1, 0], 0.8);
  litBoards(b, 18, 4, (u, v) => [(u * 2 - 1) * SV.x, F + 0.021, SV.z - v * 1.25], [0, 1, 0], 0.8);
  // --- roofs and walls, from the ground up
  skirt(b, SV.x + 0.5, -SV.z - 0.5, SV.z + 0.5, AI.x, -AI.z, AI.z, Y.g0 - 0.12, Y.g1, { moss: 0.62 });
  for (const s of [1, -1]) plane(b, s > 0 ? { a: [CH.x + 0.48, Y.g0 - 0.12, -SV.z], b: [CH.x + 0.48, Y.g0 - 0.12, CH.z1] } : { a: [-CH.x - 0.48, Y.g0 - 0.12, CH.z1], b: [-CH.x - 0.48, Y.g0 - 0.12, -SV.z] }, s > 0 ? { a: [CI.x, Y.g1, -SV.z], b: [CI.x, Y.g1, CH.z1] } : { a: [-CI.x, Y.g1, CH.z1], b: [-CI.x, Y.g1, -SV.z] }, { moss: 0.62 });
  const box4 = (hx: number, z0: number, z1: number, y0: number, y1: number): void => { staves(b, [-hx, z1], [hx, z1], y0, y1); staves(b, [hx, z1], [hx, z0], y0, y1); staves(b, [hx, z0], [-hx, z0], y0, y1); staves(b, [-hx, z0], [-hx, z1], y0, y1); };
  box4(AI.x, -AI.z, AI.z, Y.g1 - 0.25, Y.a0 + 0.1); for (const sx of [1, -1]) for (const sz of [1, -1]) post(b, sx * AI.x, sz * AI.z, Y.g1 - 0.35, Y.a0 + 0.15, 0.14);
  const ports = (hx: number, z0: number, z1: number, y: number, n: number, r: number): void => { for (const s of [1, -1]) for (let i = 0; i < n; i++) window(b, { at: [s * (hx + 0.05), y, z0 + ((i + 0.5) / n) * (z1 - z0)], rot: (s * Math.PI) / 2, w: r, h: r, round: true, style: 'church', lit: 1, frame: HONEY, surface: 'wood.tar', proud: true }); };
  ports(AI.x, -AI.z + 0.3, AI.z - 0.3, Y.g1 + 0.2, 4, 0.36);
  for (const s of [-1, 1]) window(b, { at: [s * 1.7, Y.g1 + 0.2, AI.z + 0.05], w: 0.36, h: 0.36, round: true, style: 'church', lit: 1, frame: HONEY, surface: 'wood.tar', proud: true });
  skirt(b, AI.x + 0.42, -AI.z - 0.42, AI.z + 0.42, NA.x, -NA.z, NA.z, Y.a0 - 0.06, Y.a1, { moss: 0.45 });
  box4(NA.x, -NA.z, NA.z, Y.a1 - 0.25, Y.n0 + 0.1); for (const sx of [1, -1]) for (const sz of [1, -1]) post(b, sx * NA.x, sz * NA.z, Y.a1 - 0.35, Y.n0 + 0.15, 0.13);
  // St Andrew's crosses and portholes round the clerestory
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const z = -NA.z + ((i + 0.5) / 4) * 2 * NA.z, x = s * (NA.x + 0.09), d = 0.5; for (const q of [1, -1]) b.add(beam([x, Y.a1 + 0.1, z - q * d], [x, Y.n0 - 0.02, z + q * d], 0.05, 0.1), 'wood.tar', { color: TAR_WARM, wear: 0.1 }); }
  ports(NA.x + 0.03, -NA.z, NA.z, Y.a1 + 0.28, 4, 0.34);
  gable(b, NA.x, -NA.z, NA.z, Y.n0, Y.ridge, { dragons: [true, true], ds: 1.12, og: 0.5, moss: 0.42 });
  // front and back gable walls
  for (const s of [1, -1]) { const w = NA.x, z = s * NA.z, tri = (t: number): number => Y.n0 + 0.02 + (Y.ridge - Y.n0 - 0.2) * (1 - Math.abs(t * 2 - 1)); if (s > 0) staves(b, [-w, z], [w, z], Y.n0 - 0.1, tri); else staves(b, [w, z], [-w, z], Y.n0 - 0.1, tri); b.add(box(w * 2 + 0.2, 0.16, 0.2, { bevel: 0.03 }), 'wood.tar', { at: [0, Y.n0 + 0.02, z + s * 0.05], color: HONEY, wear: 0.1 }); }
  window(b, { at: [0, Y.n0 + 0.55, NA.z + 0.07], w: 0.72, h: 0.72, round: true, style: 'church', lit: 1.1, frame: HONEY, surface: 'wood.tar', proud: true }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, r = 0.52; b.add(ball(0.045, 7), 'gold', { at: [Math.cos(a) * r, Y.n0 + 0.91 + Math.sin(a) * r, NA.z + 0.09] }); }
  for (const s of [1, -1]) window(b, { at: [s * 0.95, Y.a1 + 0.26, NA.z + 0.06], w: 0.34, h: 0.34, round: true, style: 'church', lit: 1, frame: HONEY, surface: 'wood.tar', proud: true });
  // --- chancel
  box4(CI.x, CI.z1, -NA.z, Y.g1 - 0.25, Y.a1 - 0.4); gable(b, CI.x, CI.z1, -NA.z - 0.6, Y.a1 - 0.55, Y.a1 + 2.35, { over: 0.42, og: 0.4, dragons: [false, true], ds: 0.8, crest: 0.36 }); ports(CI.x, CI.z1 + 0.3, -AI.z - 0.6, Y.a0 + 0.2, 3, 0.32);
  { const tri = (t: number): number => Y.a1 - 0.5 + 2.6 * (1 - Math.abs(t * 2 - 1)); staves(b, [CI.x, CI.z1], [-CI.x, CI.z1], Y.a1 - 0.5, tri); }
  apse(b, CH.z1);
  turret(b); porch(b);
}

/** Ridge turret: bell chamber under four small gables with four small dragons, a second storey, a spire, a cock. */
function turret(b: Batch): void {
  const y0 = Y.ridge - 0.9, w = 0.78, y1 = Y.ridge + 1.05, ring4 = (f: (yaw: number) => void): void => { for (let i = 0; i < 4; i++) f((i * Math.PI) / 2); };
  ring4((yaw) => b.at([0, 0, 0], yaw, () => { staves(b, [-w, w], [w, w], y0, y0 + 1.15, { w: 0.22 }); b.add(box(w * 2 + 0.16, 0.12, 0.16), 'wood.tar', { at: [0, y0 + 1.2, w], color: HONEY, wear: 0.1 }); const H = y1 - y0 - 1.2; b.add(extrude([[-w, 0], [w, 0], [w, H], [-w, H]], 0.1, { bevel: 0.025, holes: [archHole(-w * 0.48, 0.06, 0.5, H - 0.16), archHole(w * 0.48, 0.06, 0.5, H - 0.16)] }), 'wood.tar', { at: [0, y0 + 1.24, w - 0.02], color: TAR_WARM, wear: 0.1 }); }));
  for (const sx of [1, -1]) for (const sz of [1, -1]) post(b, sx * w, sz * w, y0, y1 + 0.1, 0.1);
  b.node('ridgebell', [0, y1 - 0.12, 0], 0, (n) => { bell(n, 0.34); });
  // cross-gabled roof
  const rise = 1.25, og = 0.32, ov = 0.26, m = rise / w, ex = w + ov, ey = y1 - ov * m * 0.7, zz = w + og;
  ring4((yaw) => b.at([0, 0, 0], yaw, () => { for (const s of [1, -1]) { const eave: Side = s > 0 ? { a: [ex, ey, zz], b: [ex, ey, ex * 0.92] } : { a: [-ex, ey, ex * 0.92], b: [-ex, ey, zz] }, head: Side = s > 0 ? { a: [0.01, y1 + rise, zz], b: [0.01, y1 + rise, 0] } : { a: [-0.01, y1 + rise, 0], b: [-0.01, y1 + rise, zz] }; valley(b, eave, head, s); }
    const tri = (t: number): number => y1 + (rise - 0.12) * (1 - Math.abs(t * 2 - 1)); staves(b, [-w, w], [w, w], y1 - 0.05, tri, { w: 0.2, color: TAR_WARM });
    for (const s of [1, -1]) b.add(beam([s * ex, ey, zz + 0.04], [0, y1 + rise + 0.02, zz + 0.04], 0.07, 0.24, { rng: b.rng }), 'wood.tar', { color: HONEY, wear: 0.12 }); dragon(b, { at: [0, y1 + rise + 0.04, zz - 0.12], rot: -Math.PI / 2, s: 0.6, lod: 1 }); }));
  // second storey and spire
  const y2 = y1 + rise - 0.25, w2 = 0.5, h2 = 1.0; ring4((yaw) => b.at([0, 0, 0], yaw, () => { staves(b, [-w2, w2], [w2, w2], y2 - 0.35, y2 + h2, { w: 0.2 }); b.add(box(0.26, 0.4, 0.04, { bevel: 0.01 }), 'coal', { at: [0, y2 + h2 - 0.42, w2 + 0.06] }); for (let k = 0; k < 4; k++) b.add(box(0.28, 0.035, 0.09), 'wood.tar', { at: [0, y2 + h2 - 0.57 + k * 0.1, w2 + 0.08], rot: [0.5, 0, 0], color: HONEY }); b.add(box(w2 * 2 + 0.14, 0.1, 0.12), 'wood.tar', { at: [0, y2 + h2, w2], color: HONEY }); }));
  const y3 = y2 + h2 - 0.04, e = w2 + 0.3, tip = y3 + 2.9;
  ring4((yaw) => b.at([0, 0, 0], yaw, () => { const pts = (t: number): [number, number] => { const r = e * (1 - t) ** 1.0 * (1 - 0.42 * Math.sin(Math.PI * t) * (1 - 0.35 * t)); return [Math.max(0.035, r), y3 + (tip - y3) * t]; }; const L = Math.hypot(e, tip - y3); const s: Slope = { L, half: (v) => pts(v / L)[0], P: (u, v) => { const [r, y] = pts(v / L); return [u, y, r]; } }; shingle(b, s, { w: 0.25, l: 0.24, point: 0.8, moss: 0.05, bleach: 0.5, seg: 5, pads: false }); const hip: V3[] = []; for (let k = 0; k <= 10; k++) { const [r, y] = pts(k / 10); hip.push([r, y + 0.03, r]); } b.add(tube(hip, (t) => 0.055 * (1 - 0.6 * t), { around: 5, map: 'tri' }), 'wood.tar', { color: TAR_WARM }); }));
  b.add(lathe([[0, 0], [0.09, 0], [0.05, 0.12], [0.12, 0.24], [0.12, 0.32], [0.04, 0.44], [0.022, 1.1], [0, 1.12]], 10), 'gold', { at: [0, tip - 0.1, 0] });
  b.node('cock', [0, tip + 1.0, 0], 0, (n) => { const c: V2[] = [[-0.5, 0.34], [-0.44, 0.12], [-0.28, 0.04], [-0.2, -0.12], [0.02, -0.2], [0.2, -0.12], [0.28, 0.06], [0.3, 0.26], [0.42, 0.28], [0.32, 0.36], [0.36, 0.46], [0.28, 0.44], [0.24, 0.54], [0.18, 0.44], [0.12, 0.46], [0.14, 0.24], [0.0, 0.12], [-0.14, 0.18], [-0.2, 0.34], [-0.34, 0.46], [-0.3, 0.3], [-0.42, 0.42]]; n.add(extrude(c, 0.05, { bevel: 0.015, smooth: 30 }), 'gold', { at: [0, 0.22, 0] }); n.add(ball(0.05, 8), 'gold', { at: [0, -0.02, 0] }); }, (o, t) => { o.rotation.y = 0.5 + Math.sin(t * 0.31) * 0.35 + Math.sin(t * 1.1) * 0.08; });
}
/** One slope of a small gable that dies into its neighbour along a valley: shingles, clipped to the diagonal. */
function valley(b: Batch, eave: Side, head: Side, s: number): void {
  const L = dist(eave.a, head.a), out = s > 0 ? 'a' : 'b'; const outE = eave[out], outH = head[out], inE = s > 0 ? eave.b : eave.a, inH = s > 0 ? head.b : head.a; const w0 = dist(outE, inE) / 2, w1 = dist(outH, inH) / 2;
  const P = (u: number, v: number): V3 => { const t = v / L, o = lerp3(outE, outH, t), i = lerp3(inE, inH, t), h = w0 + (w1 - w0) * t, k = 0.5 + (u / (2 * h)); return s > 0 ? lerp3(o, i, k) : lerp3(i, o, k); };
  b.add(sheet(1, 1, (i, j) => { const v = j * L, h = w0 + (w1 - w0) * j; return P((i * 2 - 1) * h, v); }, { thick: 0.06, map: 'tri' }), 'wood.rough', { color: TAR_DARK });
  shingle(b, { L, half: (v) => w0 + (w1 - w0) * (v / L), P }, { w: 0.26, l: 0.25, point: 0.6, moss: 0.08, bleach: 0.45, seg: 5, pads: false });
}
export function bell(b: Batch, r: number): void { // hangs from its origin
  b.add(lathe([[0, -r * 0.25], [r * 0.34, -r * 0.27], [r * 0.5, -r * 0.42], [r * 0.56, -r * 0.8], [r * 0.66, -r * 1.35], [r * 0.9, -r * 1.75], [r, -r * 1.86], [r * 0.98, -r * 1.95], [r * 0.88, -r * 1.94], [r * 0.6, -r * 1.3], [r * 0.46, -r * 0.6], [0, -r * 0.42]], 20, { bevel: 0.01, crease: 50 }), 'brass', { color: '#9a7a42' }); for (const y of [0.72, 1.5]) b.add(ring(r * (y < 1 ? 0.56 : 0.78), r * 0.035, 20, 5), 'brass', { at: [0, -r * y, 0] }); b.add(cyl(r * 0.05, r * 0.07, r * 1.3, 6), 'iron', { at: [0, -r * 1.95, 0] }); b.add(ball(r * 0.17, 8), 'iron', { at: [0, -r * 1.98, 0] }); b.add(box(r * 0.3, r * 0.4, r * 0.3), 'iron', { at: [0, -r * 0.1, 0] });
}

/** What you see through the open door: a red runner, candles in rows, and an altar somebody has polished. Lit by paint; the only cost is a second look. */
function sanctuary(b: Batch): void {
  const z1 = AI.z, z0 = -1.7, w = 1.28, h = 3.0, L = z1 - z0, C: V3[] = []; for (const z of [2.5, 1.2, -0.1]) for (const s of [-1, 1]) C.push([s * 0.98, F + 1.25, z]); for (const x of [-0.5, -0.25, 0.25, 0.5]) C.push([x, F + 1.22, z0 + 0.5]); const O = { from: C, night: 0.45, reach: 1.5 };
  for (const s of [-1, 1]) litBoards(b, 16, 8, (u, v) => [s * w, F + v * h, s > 0 ? z1 - u * L : z0 + u * L], [-s, 0, 0], 0.8, O); litBoards(b, 10, 10, (u, v) => [(u * 2 - 1) * w, F + v * h, z0], [0, 0, 1], 1.0, O); litBoards(b, 8, 16, (u, v) => [(u * 2 - 1) * w, F + 0.03, z1 - v * L], [0, 1, 0], 0.7, O); litBoards(b, 4, 16, (u, v) => [(u * 2 - 1) * 0.36, F + 0.045, z1 + 1.6 - v * (L + 0.9)], [0, 1, 0], 1.1, { ...O, color: '#e04024', tex: 'linen' });
  for (const c of C) { const y = c[1] - 0.18; b.add(cyl(0.026, 0.024, 0.2, 7), 'paper', { at: [c[0], y - 0.08, c[2]], color: '#f4e6c4' }); b.add(lathe([[0, 0], [0.02, 0.025], [0.022, 0.05], [0.007, 0.11], [0, 0.13]], 7, { bevel: 0 }), 'glow.always', { at: [c[0], y + 0.13, c[2]], color: '#ffc46a' }); if (Math.abs(c[0]) > 0.9) { b.add(lathe([[0, 0], [0.13, 0], [0.05, 0.05], [0.03, 0.5], [0.05, 0.9], [0.09, 0.94], [0, 0.94]], 9), 'gold', { at: [c[0], F + 0.02, c[2]], color: '#b8862f' }); } }
  b.add(box(1.3, 0.92, 0.5, { bevel: 0.03 }), 'wood.paint', { at: [0, F + 0.48, z0 + 0.42], color: '#7a2418' }); b.add(box(1.4, 0.07, 0.6, { bevel: 0.02 }), 'linen', { at: [0, F + 0.97, z0 + 0.42] }); b.add(extrude([[-0.62, 0], [0.62, 0], [0.62, 0.95], [0.4, 1.3], [0, 1.5], [-0.4, 1.3], [-0.62, 0.95]], 0.08, { bevel: 0.025 }), 'gold', { at: [0, F + 1.02, z0 + 0.1], color: '#a87a2c' }); b.add(extrude([[-0.5, 0.08], [0.5, 0.08], [0.5, 0.9], [0.32, 1.18], [0, 1.34], [-0.32, 1.18], [-0.5, 0.9]], 0.05, { bevel: 0.01 }), ['glow', { tex: 'paintwood', emissive: 0.7, night: 0.4 }], { at: [0, F + 1.02, z0 + 0.15], color: '#3a62a0' }); cross(b, [0, F + 1.05, z0 + 0.28], 1.05);
}
/** Porch with the carved portal: the road ends here, and so does patience. */
function porch(b: Batch): void {
  const z = SV.z, zf = 5.95, w = 1.62, R = b.rng, hIn = 2.75;
  // steps: three broad slabs, worn in the middle
  for (let i = 0; i < 3; i++) b.add(stone(3.5 + i * 0.5, 0.26, 0.95, { rng: R, round: 0.25, rough: 0.03, detail: 3 }), 'granite', { at: [R.range(-0.06, 0.06), F - 0.2 - i * 0.19, zf + 0.1 + i * 0.42], color: ['#a39d94', '#96918a', '#8c8984'][i], top: 'moss', topAmount: 0.18 });
  b.add(box(w * 2 + 0.3, 0.12, zf - z + 0.6, { grain: 'x' }), 'wood.tar', { at: [0, F - 0.05, (z + zf) / 2 - 0.1], color: TAR_WARM });
  for (const s of [-1, 1]) { b.at([s * w, 0, (z + zf) / 2], (s * Math.PI) / 2, () => staves(b, [-(zf - z) / 2, 0], [(zf - z) / 2, 0], F, F + hIn, { w: 0.24 })); post(b, s * w, zf, F - 0.1, F + hIn + 0.1, 0.16, HONEY); }
  // the portal: two carved planks and a round-arched head piece, one slab of dragons
  const op = 0.92; for (const s of [-1, 1]) interlace(b, w - op - 0.1, hIn - 0.62, { at: [s * (op + (w - op) / 2 - 0.05), F, zf - 0.02], flip: s < 0 });
  const r = op, head: V2[] = [[-w + 0.05, 0], ...Array.from({ length: 13 }, (_, k): V2 => [-Math.cos((k / 12) * Math.PI) * r, Math.sin((k / 12) * Math.PI) * r * 0.86]), [w - 0.05, 0], [w - 0.05, 1.05], [-w + 0.05, 1.05]]; b.add(extrude(head, 0.18, { bevel: 0.03, smooth: 30 }), 'wood.tar', { at: [0, F + hIn - 0.64, zf - 0.09], color: TAR_DARK });
  for (const s of [-1, 1]) { const c: V3[] = []; for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI * 0.5, q = 1 + 0.07 * Math.sin(k * 1.55); c.push([s * Math.cos(a) * (r + 0.17) * q, F + hIn - 0.62 + Math.sin(a) * (r * 0.86 + 0.15) * q, zf + 0.03 + 0.02 * Math.cos(k * 1.55)]); } b.add(tube(c, (t) => 0.062 - 0.02 * t, { around: 6, seg: 28 }), 'wood.tar', { color: HONEY, wear: 0.2 }); const e = c[16]; b.add(ball(0.1, 9, 0.8), 'wood.tar', { at: [e[0] + s * 0.1, e[1] + 0.05, zf + 0.05], color: HONEY, wear: 0.2 }); b.add(ball(0.028, 6), 'gold', { at: [e[0] + s * 0.13, e[1] + 0.09, zf + 0.13] });
    for (let k = 0; k < 3; k++) { const a = 0.3 + k * 0.4, q: V3[] = []; for (let j = 0; j <= 8; j++) { const t = j / 8, an = a + s * t * 4.5, rr = 0.13 * (1 - 0.7 * t); q.push([s * (Math.cos(a) * (r + 0.42)) + Math.cos(an) * rr, F + hIn - 0.6 + Math.sin(a) * (r * 0.86 + 0.28) + Math.sin(an) * rr, zf + 0.02]); } b.add(tube(q, (t) => 0.03 - 0.012 * t, { around: 5, seg: 10 }), 'wood.tar', { color: HONEY, wear: 0.25 }); } }
  for (const s of [-1, 1]) column(b, hIn - 0.62, 0.1, { at: [s * (op - 0.02), F, zf + 0.06], seg: 12, color: HONEY });
  // gable
  gable(b, w - 0.05, z - 1.1, zf - 0.1, F + hIn + 0.05, F + hIn + 1.85, { over: 0.42, og: 0.42, dragons: [true, false], ds: 0.82, crest: 0.34, tw: 0.3, tl: 0.27 });
  const tri = (t: number): number => F + hIn + 0.1 + 1.6 * (1 - Math.abs(t * 2 - 1)); staves(b, [-w + 0.05, zf - 0.08], [w - 0.05, zf - 0.08], F + hIn - 0.1, tri, { w: 0.22, color: TAR_WARM }); b.add(box(w * 2 + 0.24, 0.17, 0.22, { bevel: 0.035 }), 'wood.tar', { at: [0, F + hIn + 0.06, zf - 0.04], color: HONEY, wear: 0.12 });
  cross(b, [0, F + hIn + 0.42, zf + 0.06], 0.62);
  // inner walls and the church door, standing open
  sanctuary(b);
  for (const s of [-1, 1]) { b.at([s * 0.98, F, AI.z + 0.16], s * 1.5, () => { for (let i = 0; i < 4; i++) b.add(box(0.22, 2.2, 0.07, { grain: 'y', bevel: 0.015 }), 'wood.tar', { at: [-s * (0.12 + i * 0.225), 1.12, 0], color: HONEY }); for (const y of [0.4, 1.7]) b.add(tube([[0, y, 0.05], [-s * 0.5, y, 0.05], [-s * 0.66, y + 0.14, 0.05], [-s * 0.56, y + 0.22, 0.05]], 0.022, { around: 5, seg: 8 }), 'iron'); }); }
}
export { F as FLOOR, SV, cross, lantern, staves, skirt, gable, post, plane };
void THREE; void Geo; void log;
