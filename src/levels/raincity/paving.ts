/**
 * The ground of Rain City. Every sett is a real, slightly domed stone: about sixteen thousand of them, laid like a paviour would —
 * bowed rows across the streets, long stones beside the rails, rings round the clock tower, big slabs along the house fronts —
 * on a dark, wet bed that rises above the stones here and there. That is where the puddles are.
 */
import { Path } from '@/sim/path';
import { Rng } from '@/core/rng';
import { clamp, fbm2, noise2, smooth } from '@/core/math';
import { Geo, type V3 } from '@/kit';
import {  GAUGE, HOUSES, HX, HZ, PATHS, R as CR, RAIL_LEN, TERRACES, TOWER, canalSd, deckY, onBridge, pavement, railAt } from './plan';

type P2 = [number, number];
const paths = PATHS.map((p, i) => new Path(p.pts, p.width, i));
const INSET = 0.045;
/** ground height of the finished paving incl. bridge deck */
const topY = (x: number, z: number): number => pavement(x, z) + (onBridge(x, z, 0.2) ? deckY(x) : 0);

/** coarse lookup of distances to things, 0.25 u cells */
const ST = 0.25, NX = Math.round((2 * HX) / ST) + 1, NZ = Math.round((2 * HZ) / ST) + 1;
interface Maps { road: Float32Array; rail: Float32Array; house: Float32Array }
let maps: Maps | null = null;
function field(): Maps {
  if (maps) return maps; const road = new Float32Array(NX * NZ).fill(9), rail = new Float32Array(NX * NZ).fill(9), house = new Float32Array(NX * NZ).fill(9);
  const splat = (a: Float32Array, x: number, z: number, r: number): void => { const i0 = Math.max(0, Math.ceil((x - r + HX) / ST)), i1 = Math.min(NX - 1, Math.floor((x + r + HX) / ST)), j0 = Math.max(0, Math.ceil((z - r + HZ) / ST)), j1 = Math.min(NZ - 1, Math.floor((z + r + HZ) / ST)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * ST - HX - x, j * ST - HZ - z); if (d < a[j * NX + i]) a[j * NX + i] = d; } };
  for (const p of paths) for (let s = -3; s <= p.length + 0.6; s += 0.2) { const q = p.at(Math.max(0, s)); const e = Math.min(0, s); splat(road, q.x + q.tx * e, q.z + q.tz * e, 2.6); }
  for (let s = 10; s < RAIL_LEN - 10; s += 0.2) { const q = railAt(s); if (Math.abs(q.x) < HX + 1) splat(rail, q.x, q.z, 1.6); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i * ST - HX, z = j * ST - HZ; let d = 9; for (const h of HOUSES) { const flip = Math.abs(Math.sin(h.rot)) > 0.5, hx = (flip ? h.d : h.w) / 2, hz = (flip ? h.w : h.d) / 2; const a = Math.abs(x - h.x) - hx, b = Math.abs(z - h.z) - hz; d = Math.min(d, Math.max(a, b) < 0 ? Math.max(a, b) : Math.hypot(Math.max(a, 0), Math.max(b, 0))); } d = Math.min(d, Math.max(Math.abs(x - TOWER.x), Math.abs(z - TOWER.z)) - TOWER.w / 2 - 0.15); for (const t of TERRACES) { const a = Math.abs(x - t.x) - t.hx, b = Math.abs(z - t.z) - t.hz; d = Math.min(d, Math.max(a, b)); } house[j * NX + i] = d; }
  return (maps = { road, rail, house });
}
const look = (a: Float32Array, x: number, z: number): number => { const u = clamp((x + HX) / ST, 0, NX - 1.001), v = clamp((z + HZ) / ST, 0, NZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + NX] * (1 - f) + a[k + NX + 1] * f) * g; };
export const roadD = (x: number, z: number): number => look(field().road, x, z);
export const railD = (x: number, z: number): number => look(field().rail, x, z);
export const houseD = (x: number, z: number): number => look(field().house, x, z);
const inSlab = (x: number, z: number, m = 0): boolean => { const qx = Math.abs(x) - (HX - CR), qz = Math.abs(z) - (HZ - CR); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) < CR - m; };

/** How far the dark wet bed stands above (+) or below (−) the crowns of the stones. */
export function puddle(x: number, z: number): number {
  const slope = Math.abs(pavement(x, z + 0.5) - pavement(x, z - 0.5)); const n = noise2(x * 0.21 + 3.7, z * 0.23 + 1.1) * 0.65 + noise2(x * 0.55, z * 0.6 + 8) * 0.35;
  const rd = roadD(x, z), gutter = smooth(0.45, 0, Math.abs(rd - 1.95)) * 0.1; const wheel = railD(x, z) < 1.1 ? 0.05 : 0;
  return -0.06 + 0.085 * smooth(0.6, 0.78, n + gutter + wheel) * smooth(0.06, 0.02, slope) * smooth(1.35, 1.8, rd) * (onBridge(x, z, 0.8) ? 0 : 1);
}

let LITE: Geo | null = null;
/** one domed stone from four corners (any convex quad), sharing 8 vertices */
function sett(g: Geo, c: P2[], top: number, col: V3, dome = 0.24, inset = INSET, drop = 0.09): void { // the far side is only ever a shadow in a joint: left out; on low quality the yards (never the road) keep little but their crowns
  const mx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, mz = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4; const a = g.verts;
  let ar = 0; for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar > 0) c = [c[3], c[2], c[1], c[0]];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { let x = c[k][0], z = c[k][1]; const dx = x - mx, dz = z - mz, l = Math.hypot(dx, dz) || 1; if (r === 0) { const e = Math.min(0.4, inset * 1.4 / l); x -= dx * e; z -= dz * e; } const y = topY(x, z) + top - (r ? drop : 0); const n = r ? 1.5 : dome, ny = r ? 0.5 : 1, q = 1 / Math.hypot(n, ny); g.v(x, y, z, (dx / l) * n * q, ny * q, (dz / l) * n * q, x, z, y, (dx / l) * n * q, (dz / l) * n * q, ny * q, 2); g.c!.push(col[0], col[1], col[2]); }
  g.quad(a, a + 1, a + 2, a + 3); for (let k = 0; k < 4; k++) { const b = (k + 1) % 4, across = Math.abs(c[k][0] - c[b][0]) > Math.abs(c[k][1] - c[b][1]), near = c[k][1] + c[b][1] > 2 * mz; if (LITE === g ? !across || !near : across && !near) continue; g.quad(a + k, a + 4 + k, a + 4 + b, a + b); }
}
const lin = (r: number, g: number, b: number): V3 => [r, g, b];
// stone families, as multipliers on the granite surface
const STREET = [lin(2.05, 2.0, 1.9), lin(1.94, 1.92, 1.88), lin(2.12, 2.04, 1.9)];
const YARD = [lin(1.2, 0.66, 0.46), lin(1.06, 0.62, 0.47), lin(1.28, 0.75, 0.5), lin(0.98, 0.63, 0.52)];
const SLAB = [lin(1.66, 1.58, 1.46), lin(1.54, 1.5, 1.42), lin(1.74, 1.62, 1.46)];
const BAND = [lin(0.66, 0.7, 0.82), lin(0.74, 0.77, 0.86)];

export interface Paving { streets: Geo; stones: Geo; kerbs: Geo; /** what shows in the joints */ bed: Geo; /** where water stands over the stones */ pools: Geo; rails: Geo; count: number }
/** builds all ground geometry in world space */
export function pave(lite = false): Paving {
  const R = new Rng('paviour'), g = new Geo(), st = new Geo(); g.c = []; st.c = []; LITE = lite ? g : null; const kerbs = new Geo(); kerbs.c = []; let count = 0;
  const tone = (fam: V3[], x: number, z: number): V3 => { const quiet = fam === STREET, c = R.pick(fam), big = fbm2(x * 0.09, z * 0.09, 2), k = (quiet ? 0.965 + 0.07 * R.next() : 0.92 + 0.16 * R.next()) * (1 + (quiet ? 0.06 : 0.3) * big), warm = quiet ? 0 : 0.07 * fbm2(x * 0.07 + 9, z * 0.07, 2); return [c[0] * k * (1 + warm), c[1] * k, c[2] * k * (1 - warm)]; };
  const wob = (x: number, z: number): P2 => [x + (noise2(x * 3.1, z * 3.3) - 0.5) * 0.05, z + (noise2(x * 2.9 + 7, z * 3.5) - 0.5) * 0.05];
  const put = (c: P2[], fam: V3[], o: { top?: number; dome?: number; inset?: number; to?: Geo } = {}): void => { const x = (c[0][0] + c[2][0]) / 2, z = (c[0][1] + c[2][1]) / 2; if (!inSlab(x, z, 0.03)) return; for (const p of c) { p[0] = clamp(p[0], -HX, HX); p[1] = clamp(p[1], -HZ, HZ); } sett(o.to ?? (fam === STREET ? st : g), c, (o.top ?? 0) + (R.next() - 0.5) * 0.022, tone(fam, x, z), o.dome, o.inset); count++; };
  const dry = (x: number, z: number): boolean => canalSd(x, z) > 0.5 || onBridge(x, z, -0.25);
  const lineFree = (x: number, z: number): boolean => dry(x, z) && houseD(x, z) > 0.02;

  // ---- the streets: bowed rows between two kerbs
  paths.forEach((p, pi) => {
    const other = pi === 0 ? null : paths[0]; const half = 1.55, sz = 0.31; const q = { x: 0, z: 0, tx: 0, tz: 0 };
    const at = (s: number, l: number): P2 => { const e = s < 0 ? s : 0; p.at(Math.max(0, s), 0, q); return [q.x + q.tx * e - q.tz * l, q.z + q.tz * e + q.tx * l]; };
    for (let s = -0.9, r = 0; s < p.length + 0.4; s += sz, r++) {
      let l = -half; const bow = (u: number): number => 0.26 * (1 - (u / half) ** 2);
      while (l < half - 0.05) { let w = R.range(0.27, 0.42); if (half - l - w < 0.16) w = half - l; const l1 = l + w, m = (l + l1) / 2; const c = at(s + bow(m) + sz / 2, m);
        if (railD(c[0], c[1]) > 0.98 && lineFree(c[0], c[1]) && !(other && other.nearest(c[0], c[1]).d < half + 0.1)) put([at(s + bow(l), l), at(s + bow(l1), l1), at(s + bow(l1) + sz * 0.95, l1), at(s + bow(l) + sz * 0.95, l)].map((v) => wob(v[0], v[1])), STREET, { dome: 0.14, inset: 0.034 }); l = l1; }
    }
    for (const sd of [-1, 1]) { let s = -0.4; while (s < p.length - 0.2) { const L = R.range(0.85, 1.35), m = at(s + L / 2, sd * 1.72); const clash = other ? other.nearest(m[0], m[1]).d < 1.95 : paths[1].nearest(m[0], m[1]).d < 1.6; if (railD(m[0], m[1]) > 1.25 && lineFree(m[0], m[1]) && !onBridge(m[0], m[1], 0.3) && !clash) { const l0 = sd * 1.6, l1 = sd * 1.84; put([at(s, l0), at(s + L * 0.98, l0), at(s + L * 0.98, l1), at(s, l1)], SLAB, { top: 0.075, dome: 0.12, inset: 0.035, to: kerbs }); } s += L; } }
  });

  // ---- beside and between the rails
  { const at = (s: number, l: number): P2 => { const q = railAt(s); return [q.x - q.tz * l, q.z + q.tx * l]; }; const G = GAUGE / 2; const lanes: P2[] = [[-0.98, -G - 0.07], [-G + 0.07, -0.16], [-0.16, 0.16], [0.16, G - 0.07], [G + 0.07, 0.98]];
    for (let s = 12, r = 0; s < RAIL_LEN - 12; s += 0.42, r++) lanes.forEach(([a, b], k) => { const o = (k % 2) * 0.21; const c = at(s + o + 0.2, (a + b) / 2); if (Math.abs(c[0]) > HX || !dry(c[0], c[1])) return; put([at(s + o, a), at(s + o, b), at(s + o + 0.405, b), at(s + o + 0.405, a)], STREET, { dome: 0.12, inset: 0.034 }); }); }

  // ---- slabs along the house fronts
  const slabs: { a: P2; b: P2; n: P2; w: number }[] = [
    { a: [-29.6, -21.2], b: [2.0, -21.2], n: [0, 1], w: 1.3 }, { a: [13.4, -21.2], b: [29.4, -21.2], n: [0, 1], w: 1.3 }, { a: [27.2, -19.8], b: [27.2, 2.1], n: [-1, 0], w: 1.1 },
    { a: [6.2, 1.8], b: [17, 1.8], n: [0, 1], w: 2.0 }, { a: [6.2, -5], b: [6.2, 1.8], n: [-1, 0], w: 1.1 }, { a: [17, -5], b: [17, 1.8], n: [1, 0], w: 1.1 }, { a: [-27.45, 3.4], b: [-27.45, 15.4], n: [1, 0], w: 0.8 },
  ];
  const slabHit = (x: number, z: number): boolean => slabs.some((q) => { const dx = x - q.a[0], dz = z - q.a[1], L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), tx = (q.b[0] - q.a[0]) / L, tz = (q.b[1] - q.a[1]) / L; const u = dx * tx + dz * tz, v = dx * q.n[0] + dz * q.n[1]; return u > -0.05 && u < L + 0.05 && v > -0.1 && v < q.w; });
  for (const q of slabs) { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), tx = (q.b[0] - q.a[0]) / L, tz = (q.b[1] - q.a[1]) / L, rows = Math.round(q.w / 0.65), rw = q.w / rows; const at = (u: number, v: number): P2 => [q.a[0] + tx * u + q.n[0] * v, q.a[1] + tz * u + q.n[1] * v];
    for (let r = 0; r < rows; r++) { let u = 0; while (u < L - 0.05) { let w = R.range(0.75, 1.3); if (L - u - w < 0.5) w = L - u; const c = at(u + w / 2, (r + 0.5) * rw); if (railD(c[0], c[1]) > 1 && roadD(c[0], c[1]) > 1.7) put([at(u, r * rw), at(u + w * 0.985, r * rw), at(u + w * 0.985, (r + 0.97) * rw), at(u, (r + 0.97) * rw)], SLAB, { top: 0.03, dome: 0.07, inset: 0.03 }); u += w; } } }

  // ---- rings on the clock-tower square
  const RC: P2 = [TOWER.x, TOWER.z + 4.6], RR = 6.9; const free = (x: number, z: number): boolean => lineFree(x, z) && roadD(x, z) > 1.92 && railD(x, z) > 1.12 && !slabHit(x, z);
  for (let r = 0.55, k = 0; r < RR; r += 0.34, k++) { const n = Math.max(5, Math.round((Math.PI * 2 * r) / 0.4)), band = k % 6 === 4, off = R.next(); for (let i = 0; i < n; i++) { const a0 = ((i + off) / n) * Math.PI * 2, a1 = a0 + ((Math.PI * 2) / n) * 0.96; const P = (a: number, q: number): P2 => [RC[0] + Math.sin(a) * q, RC[1] + Math.cos(a) * q]; const c = P((a0 + a1) / 2, r + 0.17); if (!free(c[0], c[1])) continue; const star = Math.abs(((((a0 + a1) / 2) * 8) / (Math.PI * 2)) % 1 - 0.5) < 0.12 && !band; put([P(a0, r), P(a1, r), P(a1, r + 0.325), P(a0, r + 0.325)], band || star ? BAND : YARD, { dome: 0.26 }); } }

  // ---- everything else: small setts in drifting courses
  for (let v = -44; v < 44; v += 0.335) { let u = -52 + R.next(); while (u < 52) { const w = R.range(0.3, 0.46); const cu = u + w / 2, cv = v + 0.16; // invert the drift with two fixed-point steps
      const inv = (a: number, b: number, isl: number): P2 => { let U = a, V = b; for (let k = 0; k < 3; k++) { const nu = a - 0.35 * Math.sin(V * 0.5), nv = b - 0.4 * Math.sin(U * 0.37) - 0.3 * Math.sin(U * 0.19 + 2); U = nu; V = nv; } const c = Math.cos(isl), s = Math.sin(isl); return [U * c + V * s, -U * s + V * c]; };
      for (const [isl, test] of [[0, (x: number, z: number) => !(x < -12 && z > 2) && z <= 17], [0.42, (x: number, z: number) => x < -12 && z > 2], [-0.1, (x: number, z: number) => !(x < -12 && z > 2) && z > 17]] as [number, (x: number, z: number) => boolean][]) { const m = inv(cu, cv, isl); if (Math.abs(m[0]) > HX || Math.abs(m[1]) > HZ || !test(m[0], m[1]) || !free(m[0], m[1]) || Math.hypot(m[0] - RC[0], m[1] - RC[1]) < RR + 0.1) continue; put([inv(u, v, isl), inv(u + w * 0.96, v, isl), inv(u + w * 0.96, v + 0.32, isl), inv(u, v + 0.32, isl)], YARD, { dome: 0.27 }); }
      u += w; } }
 

  // ---- coping along the canal
  const cope = (a: P2, b: P2, n: P2): void => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; let u = 0; while (u < L - 0.05) { let w = R.range(1.1, 1.9); if (L - u - w < 0.8) w = L - u; const m: P2 = [a[0] + tx * (u + w / 2) + n[0] * 0.25, a[1] + tz * (u + w / 2) + n[1] * 0.25]; if (!onBridge(m[0], m[1], 0.12)) { const at = (s: number, v: number): P2 => [a[0] + tx * s + n[0] * v, a[1] + tz * s + n[1] * v]; put([at(u, -0.08), at(u + w * 0.99, -0.08), at(u + w * 0.99, 0.52), at(u, 0.52)], SLAB, { top: 0.09, dome: 0.1, inset: 0.05, to: kerbs }); } u += w; } };
  cope([-6.5, -3.5], [-6.5, 26], [1, 0]); cope([-12.5, 4.1], [-12.5, 26], [-1, 0]); cope([-30, 2.5], [-14.1, 2.5], [0, 1]);
  for (let k = 0; k < 3; k++) { const a0 = (k / 3) * (Math.PI / 2), a1 = ((k + 1) / 3) * (Math.PI / 2) - 0.012; const P = (a: number, r: number): P2 => [-14.1 + Math.sin(a) * r, 4.1 - Math.cos(a) * r]; put([P(a0, 1.68), P(a1, 1.68), P(a1, 1.08), P(a0, 1.08)], SLAB, { top: 0.09, dome: 0.1, to: kerbs }); }

  // ---- bed: dark, wet, sometimes higher than the stones
  const bed = new Geo(), pools = new Geo(), bs = 0.5, bx = Math.round((2 * HX) / bs), bz = Math.round((2 * HZ) / bs), ids = new Map([bed, pools].map((g) => [g, new Int32Array((bx + 1) * (bz + 1)).fill(-1)]));
  const bv = (bed: Geo, i: number, j: number): number => { const k = j * (bx + 1) + i, id = ids.get(bed)!; if (id[k] >= 0) return id[k]; const x = i * bs - HX, z = j * bs - HZ; const y = topY(x, z) + puddle(x, z); return (id[k] = bed.v(x, y, z, 0, 1, 0, x, z, 0, 0, 0, 1, 2)); };
  for (let j = 0; j < bz; j++) for (let i = 0; i < bx; i++) { const x = (i + 0.5) * bs - HX, z = (j + 0.5) * bs - HZ; if ((canalSd(x, z) < 0.02 && !onBridge(x, z, 0.0)) || !inSlab(x, z, 0.02) || houseD(x, z) < -0.35) continue; let up = -1; for (const a of [-0.25, 0.25]) for (const c of [-0.25, 0.25]) up = Math.max(up, puddle(x + a, z + c)); const g = up > -0.035 ? pools : bed; g.quad(bv(g, i, j), bv(g, i, j + 1), bv(g, i + 1, j + 1), bv(g, i + 1, j)); }
  for (const g of [bed, pools]) { g.smooth(); for (let k = 0; k < g.n.length; k += 3) { g.ln[k] = g.n[k]; g.ln[k + 1] = g.n[k + 2]; g.ln[k + 2] = g.n[k + 1]; } }

  // ---- grooved rails
  const rails = new Geo(); const prof: P2[] = [[-0.07, -0.12], [-0.07, 0.016], [-0.06, 0.026], [-0.005, 0.03], [0.005, 0.022], [0.012, -0.03], [0.034, -0.03], [0.04, 0.012], [0.05, 0.02], [0.06, 0.012], [0.065, -0.12]];
  for (const sd of [-1, 1]) { const base = rails.verts; let n = 0; for (let s = 13.98; s <= RAIL_LEN - 13.97; s += 0.5) { const q = railAt(s); prof.forEach(([a, y], k) => { const l = sd * (GAUGE / 2 - a); const x = clamp(q.x - q.tz * l, -HX, HX), z = q.z + q.tx * l; const p0 = prof[Math.max(0, k - 1)], p1 = prof[Math.min(prof.length - 1, k + 1)]; let na = -(p1[1] - p0[1]), ny = p1[0] - p0[0]; const L = Math.hypot(na, ny); na /= L; ny /= L; rails.v(x, topY(x, z) + y + 0.012, z, q.tz * sd * na * 1, ny, -q.tx * sd * na, s, a, y, 0, ny, na, 2); }); n++; }
    const w = prof.length; for (let k = 0; k < n - 1; k++) for (let j = 0; j < w - 1; j++) { const a = base + k * w + j; if (sd > 0) rails.quad(a, a + 1, a + w + 1, a + w); else rails.quad(a, a + w, a + w + 1, a + 1); } }
  return { streets: st, stones: g, kerbs, bed, pools, rails, count };
}

