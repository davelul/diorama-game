/** Grey tiled roofs with the long shallow curve: skirt roofs, hip-and-gable, gables, ridges laid in courses and a demon tile at every end. */
import { Geo, beam, box, cyl, extrude, lathe, lay, lathe as turn, rrect, sheet, sweep, type Batch, type Slope, type V2, type V3 } from '@/kit';

export const TILE = '#66707c', TILE_DARK = '#4c545f';
export const CEDAR = '#7b5233', CEDAR_DARK = '#4e3323', KOFUN = '#efe9da';
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const TILES = { cover: 'tile', surface: 'slate', color: TILE, accent: TILE_DARK, accentAmount: 0.55, tileW: 0.33, tileL: 0.36, wear: 0.08 } as const;

/** one side of a hipped roof: `out`/`inn` half width and distance from the centre at the eave and at the top */
interface Side { sd: 0 | 1 | 2 | 3; cx: number; cz: number; outW: number; inW: number; outD: number; inD: number; y0: number; y1: number; k: number; lift: number; /** above this fraction the width stays `flatW` (gable part) */ flat?: number; flatW?: number }
const toWorld = (s: Side, u: number, y: number, d: number): V3 => (s.sd === 0 ? [s.cx + u, y, s.cz + d] : s.sd === 1 ? [s.cx + d, y, s.cz - u] : s.sd === 2 ? [s.cx - u, y, s.cz - d] : [s.cx - d, y, s.cz + u]);
const curve = (t: number, k: number): number => (1 - k) * t + k * t * t;
function sideSlope(s: Side): Slope & { t(v: number): number } {
  const L = Math.hypot(s.outD - s.inD, s.y1 - s.y0) * 1.015; const w = (t: number): number => (s.flat !== undefined ? (t < s.flat ? mix(s.outW, s.inW, t / s.flat) : s.flatW!) : mix(s.outW, s.inW, t));
  return { L, t: (v) => v / L, half: (v) => w(Math.min(1, v / L)), P: (u, v) => { const t = v / L, h = Math.max(0.01, w(Math.min(1, t))), e = Math.min(1.05, Math.abs(u) / h), up = s.flat !== undefined ? Math.max(0, 1 - t / s.flat) : 1 - t; return toWorld(s, u, mix(s.y0, s.y1, curve(t, s.k)) + s.lift * e ** 4 * up * up, mix(s.outD, s.inD, t)); } };
}
/** boards, rafters with white ends, fascia, tiles and the round end tiles of one side */
function side(b: Batch, s: Side, wallIn: number): void {
  const S = sideSlope(s), R = b.rng, nv = 7;
  b.add(sheet(12, nv, (i, j) => { const v = j * S.L; return add(S.P((i * 2 - 1) * S.half(v), v), [0, -0.055, 0]); }, { thick: 0.05, map: 'tri' }), 'wood.rough', { color: '#a27a50' });
  lay(b, S, TILES);
  const W = S.half(0), n = Math.round((W * 2 - 0.3) / 0.36), v1 = Math.min(S.L * 0.96, (wallIn / Math.abs(s.outD - s.inD)) * S.L);
  for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (W * 2 - 0.34), top = Math.max(0.12, Math.min(v1, (S.L * (W - Math.abs(u))) / Math.max(0.01, W - S.half(S.L)))); const a = add(S.P(u, 0.05), [0, -0.135, 0]), e = add(S.P(u, top), [0, -0.135, 0]); b.add(beam(a, e, 0.065, 0.085, { bevel: 0.008 }), 'wood', { color: CEDAR }); const d = [a[0] - e[0], a[1] - e[1], a[2] - e[2]], l = Math.hypot(d[0], d[1], d[2]); b.add(beam(a, add(a, [d[0] / l, d[1] / l, d[2] / l], 0.012), 0.067, 0.087, { bevel: 0.004 }), 'wood.paint.new', { color: KOFUN }); }
  const edge = (dy: number, v: number): V3[] => Array.from({ length: 13 }, (_, i) => add(S.P((i / 6 - 1) * W, v), [0, dy, 0])); b.add(sweep(rrect(0.05, 0.12), edge(-0.045, 0.02), { seg: 12, up: [0, 1, 0] }), 'wood', { color: CEDAR });
  // round end tiles, one per roll
  const m = Math.max(1, Math.round((W * 2) / TILES.tileW)), w = (W * 2) / m; for (let i = 0; i < m; i++) { const u = (i + 0.31) * w - W, p = S.P(u, -0.0), q = S.P(u, 0.1), yaw = [0, Math.PI / 2, Math.PI, -Math.PI / 2][s.sd]; b.add(turn([[0, 0.028], [0.03, 0.03], [0.045, 0.018], [0.06, 0.03], [0.072, 0.03], [0.075, 0.02], [0.075, -0.05]], 10, { bevel: 0 }), 'slate', { at: [p[0], p[1] + 0.065 + (p[1] - q[1]) * 0.1, p[2]], rot: [Math.PI / 2, yaw, 0], color: TILE, jitter: 0.12 }); }
  void R;
}
/** demon tile: the plate that closes a ridge, with horns and a boss. Faces +Z, stands on its origin */
export function onigawara(b: Batch, at: V3, yaw: number, k = 1): void {
  const o: V2[] = [[-0.2, -0.06], [0.2, -0.06], [0.25, 0.04], [0.2, 0.1], [0.19, 0.24], [0.27, 0.36], [0.2, 0.36], [0.12, 0.31], [0.06, 0.4], [0, 0.44], [-0.06, 0.4], [-0.12, 0.31], [-0.2, 0.36], [-0.27, 0.36], [-0.19, 0.24], [-0.2, 0.1], [-0.25, 0.04]];
  b.at(at, yaw, () => { b.add(extrude(o.map(([x, y]): V2 => [x * k, y * k]), 0.09 * k, { bevel: 0.025 * k }), 'slate', { color: TILE_DARK }); b.add(lathe([[0, 0.05 * k], [0.05 * k, 0.045 * k], [0.09 * k, 0.02 * k], [0.1 * k, 0]], 10, { bevel: 0 }), 'slate', { at: [0, 0.16 * k, 0.045 * k], rot: [Math.PI / 2, 0, 0], color: TILE }); });
}
/** ridge of stacked flat courses under a half-round cap, along points */
export function ridge(b: Batch, pts: V3[], k = 1, courses = 2): void {
  const prof: V2[] = []; const w = 0.15 * k, h = 0.055 * k; prof.push([w, -0.06 * k]); for (let c = 0; c < courses; c++) { const q = w - c * 0.018 * k; prof.push([q, c * h], [q, c * h + h * 0.72], [q - 0.022 * k, c * h + h * 0.8]); } const t = courses * h, r = 0.09 * k; for (let a = 0; a <= 5; a++) { const g = (a / 5) * Math.PI; prof.push([Math.cos(g) * r, t + Math.sin(g) * r]); } for (let c = courses - 1; c >= 0; c--) { const q = w - c * 0.018 * k; prof.push([-q + 0.022 * k, c * h + h * 0.8], [-q, c * h + h * 0.72], [-q, c * h]); } prof.push([-w, -0.06 * k]);
  b.add(sweep(prof, pts, { seg: Math.max(6, pts.length * 2), crease: 28 }), 'slate', { color: TILE_DARK, jitter: 0.03 });
}
function hips(b: Batch, S: Side[], t1: number, k = 0.8): void {
  for (const s of S) { if (s.sd % 2) continue; const sl = sideSlope(s); for (const e of [-1, 1]) { const pts: V3[] = []; for (let i = 0; i <= 8; i++) { const v = (i / 8) * t1 * sl.L; pts.push(add(sl.P(e * sl.half(v), v), [0, 0.09, 0])); } ridge(b, pts, k, 1); const a = pts[0], c = pts[1], dx = a[0] - c[0], dz = a[2] - c[2], l = Math.hypot(dx, dz); onigawara(b, [a[0] + (dx / l) * 0.02, a[1] - 0.02, a[2] + (dz / l) * 0.02], Math.atan2(dx, dz), 0.62 * k + 0.1); } }
}
export interface SkirtOpts { cx: number; cz: number; /** half sizes of the eave and of the storey above */ ox: number; oz: number; ix: number; iz: number; y0: number; y1: number; k?: number; lift?: number; /** how far the rafters run in from the eave */ reach: number }
/** roof round the foot of an upper storey */
export function skirt(b: Batch, o: SkirtOpts): void {
  const c = { cx: o.cx, cz: o.cz, y0: o.y0, y1: o.y1, k: o.k ?? 0.35, lift: o.lift ?? 0.2 }; const S: Side[] = [{ sd: 0, outW: o.ox, inW: o.ix, outD: o.oz, inD: o.iz, ...c }, { sd: 1, outW: o.oz, inW: o.iz, outD: o.ox, inD: o.ix, ...c }, { sd: 2, outW: o.ox, inW: o.ix, outD: o.oz, inD: o.iz, ...c }, { sd: 3, outW: o.oz, inW: o.iz, outD: o.ox, inD: o.ix, ...c }];
  for (const s of S) side(b, s, o.reach); hips(b, S, 1);
  // flashing course against the wall
  ridge(b, [[o.cx - o.ix - 0.02, o.y1, o.cz + o.iz + 0.04], [o.cx + o.ix + 0.02, o.y1, o.cz + o.iz + 0.04]], 0.7, 2); for (const e of [-1, 1]) ridge(b, [[o.cx + e * (o.ix + 0.04), o.y1, o.cz - o.iz], [o.cx + e * (o.ix + 0.04), o.y1, o.cz + o.iz]], 0.7, 2);
}
/** gable triangle: lattice, barge boards and the carved pendant. Origin = foot of the triangle, faces +Z; half width w, height h */
export function gableEnd(b: Batch, w: number, h: number, k: number, o: { over?: number; pendant?: boolean } = {}): void {
  const y = (x: number): number => h * curve(1 - Math.min(1, Math.abs(x) / w), k), over = o.over ?? 0.35;
  const tri: V2[] = []; for (let i = -6; i <= 6; i++) tri.push([(i / 6) * w, y((i / 6) * w)]); b.add(extrude([[-w, -0.02], [w, -0.02], ...tri.slice(1, -1).reverse()], 0.06, { bevel: 0 }), 'plaster', { color: '#d9c7a2' });
  for (let x = -w + 0.12; x < w - 0.05; x += 0.13) { const hh = y(x); if (hh > 0.12) b.add(box(0.035, hh, 0.04, { bevel: 0.006 }), 'wood', { at: [x, hh / 2, 0.05], color: CEDAR_DARK }); } for (const t of [0.25, 0.55]) { const hw = w * (1 - Math.sqrt(t)) ; if (hw > 0.1) b.add(box(hw * 2, 0.04, 0.05, { bevel: 0.006 }), 'wood', { at: [0, h * t, 0.06], color: CEDAR_DARK }); }
  for (const e of [-1, 1]) { const pts: V3[] = []; for (let i = 0; i <= 7; i++) { const x = (1 - i / 7) * (w + 0.26); pts.push([e * x, (x > w ? -(x - w) * (h / w) * (1 - k) : y(x)) + 0.0, over]); } b.add(sweep(rrect(0.075, 0.26, 0.02), pts, { seg: 12, up: [0, 0, 1] }), 'wood', { color: CEDAR }); }
  if (o.pendant !== false) b.add(extrude([[0, -0.34], [0.05, -0.27], [0.13, -0.25], [0.16, -0.16], [0.1, -0.1], [0.13, 0.02], [0.05, 0.08], [-0.05, 0.08], [-0.13, 0.02], [-0.1, -0.1], [-0.16, -0.16], [-0.13, -0.25], [-0.05, -0.27]], 0.06, { bevel: 0.018 }), 'wood', { at: [0, h - 0.12, over + 0.04], color: CEDAR_DARK });
}
export interface IrimoyaOpts { cx: number; cz: number; ox: number; oz: number; /** half length of the ridge */ gx: number; y0: number; y1: number; k?: number; lift?: number; reach: number; /** fraction of the slope where the gable starts */ tg?: number }
/** hip-and-gable, ridge along X */
export function irimoya(b: Batch, o: IrimoyaOpts): void {
  const k = o.k ?? 0.42, tg = o.tg ?? 0.45, lift = o.lift ?? 0.26, verge = 0.32, c = { cx: o.cx, cz: o.cz, k }; const yg = mix(o.y0, o.y1, curve(tg, k));
  const long = (sd: 0 | 2): Side => ({ sd, outW: o.ox, inW: o.gx, outD: o.oz, inD: 0, y0: o.y0, y1: o.y1, lift, flat: tg, flatW: o.gx + verge, ...c }); for (const sd of [0, 2] as const) side(b, long(sd), o.reach);
  // the short sides stop at the foot of the gable; same curve, so the hips meet
  const kk = (k * tg) / (1 - k + k * tg); for (const sd of [1, 3] as const) side(b, { sd, outW: o.oz, inW: o.oz * (1 - tg), outD: o.ox, inD: o.gx - 0.05, y0: o.y0, y1: yg, lift, ...c, k: kk }, o.reach);
  hips(b, [long(0), long(2)], tg); const S = sideSlope(long(0)), hg = o.y1 - yg;
  for (const e of [-1, 1]) { b.at([o.cx + e * (o.gx - 0.02), yg, o.cz], e > 0 ? Math.PI / 2 : -Math.PI / 2, () => gableEnd(b, o.oz * (1 - tg) - 0.04, hg - 0.04, k * 0.55, { over: verge - 0.03 })); for (const sd of [0, 2] as const) { const q = sideSlope(long(sd)); const pts: V3[] = []; for (let i = 0; i <= 6; i++) { const v = mix(tg + 0.02, 1, i / 6) * q.L; pts.push(add(q.P((sd ? -e : e) * (o.gx + verge - 0.08), v), [0, 0.1, 0])); } ridge(b, pts, 0.7, 1); onigawara(b, add(pts[0], [0, -0.03, 0]), sd ? Math.PI : 0, 0.5); } }
  const r: V3[] = []; for (let i = -4; i <= 4; i++) r.push([o.cx + (i / 4) * (o.gx + verge), o.y1 + 0.09 + 0.09 * (i / 4) ** 4, o.cz]); ridge(b, r, 1.25, 4); for (const e of [-1, 1]) onigawara(b, [o.cx + e * (o.gx + verge + 0.03), o.y1 + 0.14, o.cz], (e * Math.PI) / 2, 1.15); void S;
}
/** plain gable, ridge along Z from z0 (back) to z1 (front), front gable dressed. */
export function gableZ(b: Batch, o: { x: number; z0: number; z1: number; /** half width at the eave */ w: number; y0: number; y1: number; /** wall half width */ wall: number; k?: number }): void {
  const k = o.k ?? 0.3, L = (o.z1 - o.z0) / 2, zc = (o.z0 + o.z1) / 2; for (const sd of [1, 3] as const) side(b, { sd, cx: o.x, cz: zc, outW: L, inW: L, outD: o.w, inD: 0, y0: o.y0, y1: o.y1, k, lift: 0 }, o.w - o.wall);
  ridge(b, [[o.x, o.y1 + 0.08, o.z0], [o.x, o.y1 + 0.08, o.z1]], 1.05, 3); onigawara(b, [o.x, o.y1 + 0.1, o.z1 + 0.04], 0, 0.95);
  for (const e of [-1, 1]) { const s = sideSlope({ sd: e > 0 ? 1 : 3, cx: o.x, cz: zc, outW: L, inW: L, outD: o.w, inD: 0, y0: o.y0, y1: o.y1, k, lift: 0 }); const pts: V3[] = []; for (let i = 0; i <= 6; i++) pts.push(add(s.P((e > 0 ? -1 : 1) * (L - 0.08), (i / 6) * s.L), [0, 0.1, 0])); ridge(b, pts, 0.7, 1); }
  const yw = mix(o.y0, o.y1, curve(1 - o.wall / o.w, k)); b.at([o.x, yw - 0.06, o.z1 - 0.45], 0, () => gableEnd(b, o.wall + 0.02, o.y1 - yw - 0.02, k * 0.7, { over: 0.4 }));
}
void Geo; void cyl;
