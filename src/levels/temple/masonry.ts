/** Everything under your feet: causeways with their drowned steps, culverts, daises, the plaza and its stair into the lagoon. */
import { Batch, box, prism, ring, type V3 } from '@/kit';
import { lerp, smooth, noise2 } from '@/core/math';
import type { Rng } from '@/core/rng';
import type { P2 } from '@/sim/path';
import { ALGAE, JADE, JADE_TINT, LIME, LIME_COOL, LIME_DARK, VERDI, disc, drum, marker, ripple, slab, stela } from './carve';
import { COURT, CULVERTS, DAISES, DECK_Y, HALF, LEDGE, MOUTHS, PLAZA, PLAZA_S, RUIN, STAIR, STEP, WAY, damLocal, ground, inland, masonry, plots, roadY, roads, toLocal, toWorld } from './land';

const TONES = ['#d3c9ab', '#cbc3a5', '#c4bea2', '#cfc5a5', '#c2bda3'];
export const tone = (R: Rng): string => R.pick(TONES);
/** Two families of stone, so the eye knows where to walk: the ROAD is pale, dry and swept, a worn lane down the middle, a low kerb both sides. Everything else belongs to the moss. */
export const LANE = ['#f3ead0', '#efe5c9', '#f5edd6'], FLAG = ['#dcd1b2', '#d7ccac', '#e0d6b8'], KERB = ['#c9bd9a', '#c4b893'];
/** build sites: cooler and a step deeper than the road, so that the road is read first */
const SITE = ['#98a38f', '#a0ab96', '#929d8a'];
const OLD = ['#8b977d', '#949d85', '#828d75', '#99a18a', '#7d8a74'];
export const old = (R: Rng): string => R.pick(OLD);
/** half width of the worn lane, and where the kerb begins */
export const WORN = 0.52, KERB_IN = HALF - 0.3;
/** colour of stone by how long it has been under water */
export const drowned = (y: number, R: Rng): string => (y < -0.3 ? R.pick(['#8fae97', '#9db5a0', '#86a592']) : y < 0.16 ? R.pick(['#8c9a74', '#97a07e', '#7f926f', '#a3a685']) : tone(R));
/** split a width into n uneven parts: returns the joints, ends included */
export const split = (R: Rng, a: number, b: number, n: number, j = 0.16): number[] => { const o = [a]; for (let k = 1; k < n; k++) o.push(lerp(a, b, (k + R.range(-j, j)) / n)); o.push(b); return o; };
const inCulvert = (i: number, s: number, pad = 0): boolean => CULVERTS.some((c) => c.i === i && Math.abs(c.s - s) < c.hw + pad);

/** longest piece starting at s that still follows the bend */
const fitted = (p: (typeof roads)[0], s: number, L: number, turn = 0.24): number => { const c = Math.cos(turn); for (let k = 0; k < 6; k++) { const a = p.at(Math.max(0, s)), b = p.at(Math.max(0, s + L)); if (a.tx * b.tx + a.tz * b.tz > c) break; L *= 0.8; } return L; };
/** the half-round landing at the foot of the stair, in temple coordinates: < 1 inside */
const LAND = { z: STAIR.z1 - 0.35, rx: 4.6, rz: 2.86 };
const landing = (lx: number, lz: number): number => Math.hypot(lx / LAND.rx, (lz - LAND.z) / LAND.rz);
/** arc length where each road reaches the cheeks of the stair */
const ROAD_END = roads.map((p, i) => { let s = PLAZA_S[i]; while (s < p.length && Math.abs(toLocal(p.at(s).x, p.at(s).z)[0]) > 3.7) s += 0.05; return s; });
const roadTop = (i: number, s: number): number => roadY(i, Math.max(0, s)) + 0.035 * smooth(PLAZA_S[i] - 1, PLAZA_S[i], s);

/** the signs along the processional way: where, on which side, in what order the light comes to them (0 at the sluice, 1 at the far end), and how high the face of the stone lies. Where a platform or the other road opens on to it, the stone lies flush */
export const SIGNS: { s: number; side: number; t: number; i: number; y: number; raised: boolean }[] = (() => { const o: typeof SIGNS = [], S0 = WAY.s0 + 0.7, S1 = WAY.s1 - 0.5, n = Math.round((S1 - S0) / 2.35); for (const side of [-1, 1]) for (let i = 0; i <= n; i++) { const s = S1 - ((S1 - S0) * i) / n, e = roads[0].at(s, side * (HALF + 0.5)), [gx, gz] = damLocal(e.x, e.z), open = DAISES.some((d) => Math.hypot(d.x - e.x, d.z - e.z) < d.r + 0.4) || (Math.abs(gx) < 2.4 && gz < 5) || roads[1].nearest(e.x, e.z).d < HALF + 0.3; o.push({ s, side, t: i / n, i, raised: !open, y: roadTop(0, s) + (open ? 0.035 : 0.30) }); } return o; })();
function causeway(b: Batch, i: number): void {
  const R = b.rng, p = roads[i], end = PLAZA_S[i] + 0.35, stop = ROAD_END[i], start = MOUTHS[i].s; const wet = (x: number, z: number, y: number): boolean => ground(x, z) < y - 0.24;
  const way = (q: number): boolean => i === 0 && q > WAY.s0 - 0.5 && q < WAY.s1 + 0.4;
  // three bands running the whole way: flags, worn lane, flags. Long joints along the road, few across it
  for (const [l0, l1, lo, hi, cols, moss] of [[-WORN, WORN, 1.7, 2.5, LANE, 0], [WORN, KERB_IN, 1.35, 2.2, FLAG, 0.07], [-KERB_IN, -WORN, 1.35, 2.2, FLAG, 0.07]] as const) {
    let s = start - 1.5 - R.range(0, 0.5); while (s < stop - 0.05) { let L = fitted(p, s, R.range(lo, hi)); if (stop - s - L < 0.6) L = stop - s; const g = 0.018, n = Math.max(1, Math.ceil(L / 1.3)), a: P2[] = [], c: P2[] = [], ya: number[] = []; void n; for (const u of [s + g, s + L - g]) { const q = ext(p, u, l0 + g), w = ext(p, u, l1 - g); a.push([q.x, q.z]); c.push([w.x, w.z]); ya.push(roadTop(i, u)); } const dy = R.range(-0.012, 0.006) - (l0 === -WORN ? 0.022 : 0);
      b.add(slab([a[0], c[0], c[1], a[1]], [ya[0] + dy, ya[0] + dy, ya[1] + dy, ya[1] + dy], 0.34, 0.04), 'limestone', { color: R.pick([...cols]), jitter: 0.035, top: moss && (R.next(), noise2(a[0][0] * 0.16 + 3.1, a[0][1] * 0.16) > 0.56) ? 'moss' : 'none', topAmount: moss * 0.8 }); /* moss comes in patches that run over the joints, not slab by slab */ s += L; }
  }
  // the processional way is opened and closed by a carved disc let into the paving, a smaller one lies halfway. Between them nothing but flags: what shines here runs along the kerbs (wonders.ts)
  if (i === 0) for (const [s, r] of [[WAY.s0 + 1.3, 0.92], [(WAY.s0 + WAY.s1) / 2, 0.62], [WAY.s1 - 1.2, 0.92]]) { const q = p.at(s), y = roadTop(0, s); b.at([q.x, y - 0.1, q.z], [-Math.PI / 2, Math.atan2(q.tx, q.tz), 0], () => b.add(disc(r, 0.13, 30, 3), 'limestone', { color: VERDI, jitter: 0.03, top: 'none' })); b.add(ring(r + 0.035, 0.035, 38, 5), JADE, { at: [q.x, y + 0.008, q.z], color: JADE_TINT, jitter: 0 }); }
  // and in the kerbs, every two and a half steps, a dark stone with a sign on it
  if (i === 0) for (const k of SIGNS) { const c = ([[k.s - 0.36, KERB_IN - 0.16], [k.s - 0.36, HALF + 0.20], [k.s + 0.36, HALF + 0.20], [k.s + 0.36, KERB_IN - 0.16]] as P2[]).map(([a, v]): P2 => { const e = ext(p, a, k.side * v); return [e.x, e.z]; }); b.add(slab(k.side > 0 ? c : c.reverse(), k.y - 0.03, k.raised ? 0.9 : 0.3, k.raised ? 0.06 : 0.02), 'limestone', { color: '#63756c', jitter: 0.03, top: 'none' }); }
  // body, and one drowned ledge along the foot of it: beyond that it is all lagoon
  for (let u = start + 0.3; u < end - 0.6; u += 1.18) { const um = u + 0.59, q = p.at(Math.max(0, um)), y = roadY(i, Math.max(0, um)); if (y > 0.72 || inCulvert(i, um, 0.35) || !wet(q.x, q.z, y)) continue; const c = ([[u, -HALF + 0.1], [u, HALF - 0.1], [u + 1.18, HALF - 0.1], [u + 1.18, -HALF + 0.1]] as P2[]).map(([a, v]): P2 => { const e = ext(p, a, v); return [e.x, e.z]; }); b.add(slab(c, y - 0.3, 1.9, 0), 'limestone', { color: LIME_DARK }); }
  for (const sd of [-1, 1]) for (let u = start + 0.9; u < end - 0.6; ) { const L = fitted(p, u, R.range(1.7, 2.6)), um = u + L / 2, y = roadY(i, Math.max(0, um)), v0 = HALF - 0.04, v1 = HALF + LEDGE - 0.03, m = ext(p, um, sd * (v0 + v1) / 2), top = y - 2 * STEP, u0 = u + 0.02, u1 = u + L - 0.02; u += L; if (y > 0.72 || inCulvert(i, um, L / 2) || ground(m.x, m.z) > top - 0.1 || R.chance(0.1) || buried(m.x, m.z, top, i)) continue;
    const c = ([[u0, v0], [u0, v1], [u1, v1], [u1, v0]] as P2[]).map(([a, v]): P2 => { const e = ext(p, a, sd * v); return [e.x, e.z]; }), tl = R.range(-0.04, 0.03); b.add(slab(sd > 0 ? c : c.reverse(), [top + tl, top, top - tl, top], 1.2, 0.06), 'limestone', { color: drowned(top, R), jitter: 0.06, top: 'none' }); }
  // the kerb: low, long stones, unbroken except where a platform or another road opens on to it; a carved one now and then along the processional way
  for (const sd of [-1, 1]) for (let u = start + 1.6; u < stop - 0.9; ) {
    const L = fitted(p, u, R.range(1.5, 2.3), 0.2), um = u + L / 2, y0 = roadTop(i, u), y1 = roadTop(i, u + L), out = ext(p, um, sd * (HALF + 0.5)), dais = DAISES.some((d) => Math.hypot(d.x - out.x, d.z - out.z) < d.r + 0.4), q = p.at(Math.max(0, um)), [gx, gz] = damLocal(out.x, out.z), spill = Math.abs(gx) < 2.4 && gz < 5, other = roads[1 - i].nearest(out.x, out.z).d < HALF + 0.3, [lx, lz] = toLocal(out.x, out.z);
    const v = u; u += L; if (dais || spill || other || p.nearest(out.x, out.z).d < HALF + 0.3 || landing(lx, lz) < 1.05 || R.chance(way(um) ? 0 : 0.07)) continue; const h = way(um) ? 0.2 : 0.12, c = ([[v + 0.02, KERB_IN + 0.015], [v + 0.02, HALF], [v + L - 0.02, HALF], [v + L - 0.02, KERB_IN + 0.015]] as P2[]).map(([e, w]): P2 => { const k = ext(p, e, sd * w); return [k.x, k.z]; }), d = R.range(-0.012, 0.012);
    b.add(slab(sd > 0 ? c : c.reverse(), sd > 0 ? [y0 + h + d, y0 + h + d, y1 + h + d, y1 + h + d] : [y1 + h + d, y1 + h + d, y0 + h + d, y0 + h + d], h + 0.42, 0.055), 'limestone', { color: R.pick(KERB), jitter: 0.05, top: 'moss', topAmount: 0.16 });
    if (way(um) && R.chance(0.5)) { const f = ext(p, um, sd * (HALF - 0.005)); b.at([f.x, roadY(i, um) - 0.16, f.z], Math.atan2(-q.tz * sd, q.tx * sd), () => ripple(b, 0.62, { rings: 2, depth: 0.07, seg: 7, color: LIME_COOL })); }
  }
  // arches where the water goes under
  for (const c of CULVERTS) if (c.i === i) { const q = p.at(c.s), y = roadY(i, c.s); for (const sd of [-1, 1]) { const e = ext(p, c.s, sd * (HALF - 0.05)); b.at([e.x, y - 0.3, e.z], Math.atan2(-q.tz * sd, q.tx * sd), () => { for (let k = 0; k < 5; k++) { const a = Math.PI * (k + 0.5) / 5, r = c.hw + 0.1; b.add(box(0.34, 0.42, 0.4, { bevel: 0.04, wobble: 0.015, rng: R }), 'limestone', { at: [Math.cos(a) * r, -0.62 + Math.sin(a) * 0.62, -0.02], rot: [0, 0, a - Math.PI / 2], color: drowned(-0.1, R) }); } for (const t of [-1, 1]) b.add(box(0.36, 1.5, 0.5, { bevel: 0.04 }), 'limestone', { at: [t * (c.hw + 0.12), -1.35, 0], color: drowned(-0.5, R) }); }); } }
}
/** path point with the ends run on in a straight line */
function ext(p: (typeof roads)[0], s: number, lane: number): { x: number; z: number } { if (s >= 0) return p.at(s, lane); const q = p.at(0, lane); return { x: q.x + q.tx * s, z: q.z + q.tz * s }; }
/** is there already higher masonry here (another road, a dais, the plaza)? */
const buried = (x: number, z: number, top: number, own: number): boolean => masonry(x, z) > top + 0.12 || (own === 1 && roads[0].nearest(x, z).d < HALF);

/** round or eight-sided platforms for the machines, one step above the lagoon, two below */
function daises(b: Batch): void {
  const R = b.rng;
  for (const d of DAISES) b.at([d.x, 0, d.z], 0, () => {
    const oct = d.sides === 8, n = 8, to = Math.atan2(d.to[0] - d.x, d.to[1] - d.z), rad = (a: number, r: number): number => (oct ? (r * Math.cos(Math.PI / 8)) / Math.cos((((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4)) - Math.PI / 8) : r); const P = (a: number, r: number): P2 => { const q = rad(a, r); return [Math.sin(a) * q, Math.cos(a) * q]; };
    const ringOf = (r0: number, r1: number, y: number, dep: number, m: number, off: number, col: () => string, miss: number, moss: number, some = 1): void => { for (let k = 0; k < m; k++) { if (R.chance(miss)) continue; const a0 = ((k + off) / m) * 6.28318 + 0.012, a1 = ((k + 1 + off) / m) * 6.28318 - 0.012, [mx, mz] = P((a0 + a1) / 2, (r0 + r1) / 2); if (y < d.y - 0.2 && (masonryBut(d, mx + d.x, mz + d.z) > y + 0.12 || ground(mx + d.x, mz + d.z) > y)) continue; const t = R.range(-0.015, 0.015); b.add(slab([P(a0, r1), P(a1, r1), P(a1, r0), P(a0, r0)], [y + t, y - t, y - t, y + t], dep, 0.05), 'limestone', { color: col(), jitter: 0.05, top: moss && (some === 1 || R.chance(some)) ? 'moss' : 'none', topAmount: moss }); } };
    b.add(prism(Array.from({ length: 16 }, (_, k): P2 => P((k / 16) * 6.28318, d.r - 0.06)), 1.9, { bevel: 0 }), 'limestone', { at: [0, d.y - 2.14, 0], color: LIME_DARK });
    ringOf(1.18, d.r, d.y, 0.4, n, oct ? 0 : 0.35, () => R.pick(SITE), 0.06, 0.3, 0.4);
    // one quiet stone in the middle with a pale ring let into it: this is where a machine goes
    b.add(prism(Array.from({ length: 16 }, (_, k): P2 => P((k / 16) * 6.28318, 1.15)), 0.3, { bevel: 0.04 }), 'limestone', { at: [0, d.y - 0.32, 0], color: '#a5af9b', jitter: 0.03, top: 'none' }); b.add(ring(0.94, 0.045, 32, 5), 'limestone', { at: [0, d.y - 0.03, 0], color: '#e2dcc0', jitter: 0, top: 'none' });
    ringOf(d.r - 0.04, d.r + LEDGE, d.y - 2 * STEP, 1.2, 9, 0.2, () => drowned(-0.4, R), 0.14, 0);
    // three markers, never on the side you come from
    for (let k = 0; k < 3; k++) { const a = to + Math.PI + (k - 1) * 1.5, [x, z] = P(a, d.r - 0.2); b.at([x, d.y - 0.02, z], a + R.range(-0.1, 0.1), () => marker(b, { h: 0.34, broken: R.chance(0.3) })); }
  });
  // short links to the road
  for (const d of DAISES) { const dx = d.to[0] - d.x, dz = d.to[1] - d.z, L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, a = d.r - 0.12, e = L - HALF + 0.06; if (e - a < 0.12) continue; const n = Math.max(1, Math.round((e - a) / 1.1)); for (let k = 0; k < n; k++) { const s0 = a + ((e - a) * k) / n + 0.015, s1 = a + ((e - a) * (k + 1)) / n - 0.015, J = split(R, -1, 1, 2, 0.1); for (let j = 0; j < 2; j++) { const f = (s: number, v: number): P2 => [d.x + tx * s - tz * v, d.z + tz * s + tx * v]; b.add(slab([f(s0, J[j] + 0.015), f(s0, J[j + 1] - 0.015), f(s1, J[j + 1] - 0.015), f(s1, J[j] + 0.015)], d.y - 0.02 + R.range(-0.02, 0.01), 1.6, 0.045), 'limestone', { color: old(R), top: 'moss', topAmount: 0.26 }); } } }
}
const masonryBut = (d: (typeof DAISES)[0], x: number, z: number): number => { let h = -99; roads.forEach((p, i) => { const q = p.nearest(x, z); if (q.d < HALF + 0.1) h = Math.max(h, roadY(i, q.s)); }); for (const o of DAISES) if (o !== d && Math.hypot(x - o.x, z - o.z) < o.r) h = o.y; return h; };

/** building sites on dry land: a ring of old paving the moss has nearly finished with */
function pads(b: Batch): void {
  const R = b.rng; for (const p of plots) { if (p.kind !== 'std' || DAISES.some((d) => d.x === p.x && d.z === p.z) || p.x === RUIN.x) continue; for (const [r0, r1, n, miss] of [[0.02, 1.02, 4, 0], [1.08, 1.86, 8, 0.2]] as const) { const off = R.next(); for (let k = 0; k < n; k++) { if (R.chance(miss)) continue; const a0 = ((k + off) / n) * 6.28318 + 0.02, a1 = ((k + 1 + off) / n) * 6.28318 - 0.02, f = (a: number, q: number): P2 => [p.x + Math.sin(a) * q, p.z + Math.cos(a) * q], c = [f(a0, r1), f(a1, r1), f(a1, r0), f(a0, r0)], e = r1 > 1.5 ? R.range(-0.05, 0.03) : 0; b.add(slab(c, c.map(([x, z]) => ground(x, z) + 0.05 + e), 0.3, 0.04), 'limestone', { color: old(R), jitter: 0.07, top: 'moss', topAmount: r1 > 1.5 ? 0.36 : 0.16 }); } } }
}
/** the plaza before the temple, in the temple's own frame, and the long steps that go down into the lagoon */
function plaza(b: Batch): void {
  const R = b.rng, P = PLAZA; const W = (lx: number, lz: number): P2 => toWorld(lx, lz); const lay = (x0: number, x1: number, z0: number, z1: number, y: number, dep: number, col: string, moss: number, tl = 0): void => { b.add(slab([W(x0, z1), W(x1, z1), W(x1, z0), W(x0, z0)], [y + tl, y - tl, y - tl, y + tl], dep, 0.05), 'limestone', { color: col, jitter: 0.07, top: moss ? 'moss' : 'none', topAmount: moss }); };
  // old paving, heaved and mossed over; the two roads cross it as if it were not there
  const onRoad = (x: number, z: number, m: number): boolean => { const [wx, wz] = W(x, z); return roads.some((p, i) => { const q = p.nearest(wx, wz); return q.d < HALF - m && q.s < ROAD_END[i]; }); };
  let z = P.z0 - 0.1; for (let r = 0; z < P.z1 - 0.2; r++) { let L = R.range(1.35, 1.75); if (P.z1 - z - L < 0.8) L = P.z1 - z; let x = -P.hx, k = 0; while (x < P.hx - 0.05) { let w = k++ ? R.range(1.7, 2.6) : r % 2 ? 1.1 : 1.9; if (P.hx - x - w < 0.9) w = P.hx - x; const cx = x + w / 2, cz = z + L / 2, hid = [[0, 0], [-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].every(([u, v]) => onRoad(cx + u * w, cz + v * L, 0.1) || landing(cx + u * w, cz + v * L) < 0.95); if (!hid && !(Math.abs(cx) < STAIR.hw - 0.3 && cz < STAIR.z1 - 0.5) && !R.chance(Math.abs(cx) > 5 ? 0.12 : 0.03)) { const sink = R.chance(0.16) ? R.range(0.03, 0.08) : 0; lay(x + 0.025, x + w - 0.025, z + 0.025, z + L - 0.025, P.y - sink + R.range(-0.02, 0.005), 0.45, old(R), 0.55, R.range(-0.02, 0.02)); } x += w; } z += L; }
  // the landing: a half-round of pale stone with one ring of jade, where both roads and the stair meet
  for (const [r0, r1, n, col, dy] of [[0.02, 0.4, 3, LANE, 0], [0.42, 0.5, 9, null, 0.004], [0.52, 0.84, 7, FLAG, 0], [0.86, 0.99, 9, KERB, 0.05]] as const) for (let k = 0; k < n; k++) { const a0 = -Math.PI / 2 + (k / n) * Math.PI + 0.008 / r1, a1 = -Math.PI / 2 + ((k + 1) / n) * Math.PI - 0.008 / r1, c = (a: number, q: number): P2 => W(Math.sin(a) * q * LAND.rx, LAND.z + Math.cos(a) * q * LAND.rz); if (r0 > 0.85 && onRoad(...toLocal(...c((a0 + a1) / 2, r1 + 0.02)), 0.2)) continue; const m = Math.max(1, Math.ceil((a1 - a0) / 0.4)); for (let q = 0; q < m; q++) { const b0 = lerp(a0, a1, q / m), b1 = lerp(a0, a1, (q + 1) / m); b.add(slab([c(b0, r1), c(b1, r1), c(b1, r0), c(b0, r0)], P.y + 0.06 + dy, 0.26, m > 1 ? 0.012 : 0.03), col ? 'limestone' : JADE, { color: col ? col[(k * 7) % col.length] : '#3a9d8a', jitter: 0.02, top: 'none' }); } }
  // four steps going down; the last two are for fish
  for (let k = 0; k < 4; k++) { const y = P.y - 0.36 * (k + 1), z0 = P.z1 + 0.7 * k + 0.015, z1 = z0 + 0.68; let x = -P.hx - 0.2 + R.range(0, 0.6); while (x < P.hx + 0.2) { const w = R.range(2.2, 3.4), sunk = R.chance(0.1) ? R.range(0.06, 0.2) : 0, [mx, mz] = W(x + w / 2, (z0 + z1) / 2); if (!R.chance(0.035) && ground(mx, mz) < y + 0.05 && roads[0].nearest(mx, mz).d > HALF + 0.2) lay(x + 0.02, x + w - 0.02, z0, z1, y - sunk, 1.0, y > 0.1 ? old(R) : drowned(y, R), y > 0.1 ? 0.5 : 0, R.range(-0.025, 0.025)); x += w; } }
  // side steps to the grass
  for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) for (let zz = P.z0 + 0.2; zz < P.z1 - 1; zz += 2.2) { const x0 = sd * (P.hx + 0.6 * k + 0.02), x1 = sd * (P.hx + 0.6 * k + 0.6), [mx, mz] = W((x0 + x1) / 2, zz + 0.5); if (R.chance(0.12) || roads.some((p) => p.nearest(mx, mz).d < HALF + 0.05)) continue; lay(Math.min(x0, x1), Math.max(x0, x1), zz + 0.02, zz + 2.17, P.y - 0.3 * (k + 1), 0.7, old(R), 0.6); }
  // markers at the corners of the steps, and two standing stones where the processional way meets the plaza
  for (const lx of [-9.0, -4.6, 4.6, 9.0]) { const [x, q] = W(lx, P.z1 - 0.3); b.at([x, P.y, q], 0.2, () => marker(b, { h: 0.62, broken: lx === 4.6 })); }
}

/** mosaic of rings on the lagoon floor, and the furniture that fell in */
function court(b: Batch, obstacles: V3[]): void {
  const R = b.rng, C = COURT; b.at([C.x, 0, C.z], 0, () => {
    for (let k = 0; k < 6; k++) { const r0 = 0.45 + k * 0.56, r1 = r0 + 0.53, n = Math.round(6 + r0 * 6.4), dark = k % 2 === 1; for (let j = 0; j < n; j++) { if (R.chance(0.05 + 0.02 * k)) continue; const a0 = (j / n) * 6.28318 + 0.01 + k, a1 = ((j + 1) / n) * 6.28318 - 0.01 + k, f = (a: number, r: number): P2 => [Math.sin(a) * r, Math.cos(a) * r]; b.add(slab([f(a0, r1), f(a1, r1), f(a1, r0), f(a0, r0)], C.y + R.range(-0.03, 0.02), 0.3, 0.035), 'limestone', { color: dark ? R.pick(['#3f7f7a', '#4a8c84', '#397370']) : R.pick(['#e6dfc6', '#ddd6bb', '#d2ceb4']), jitter: 0.06, top: 'none' }); } }
    b.add(disc(0.42, 0.2, 22, 2), 'limestone', { at: [0, C.y - 0.1, 0], rot: [-Math.PI / 2, 0, 0], color: '#c79a4a', top: 'none' });
  });
  // columns: some still standing in the shallows, more lying down
  const col = (x: number, z: number, h: number, r = 0.42): void => { const y = Math.min(ground(x, z), masonry(x, z) > -50 ? masonry(x, z) : 99) - 0.1; b.at([x, 0, z], R.range(0, 6), () => { let t = y; while (t < h) { const l = Math.min(R.range(0.65, 0.95), h - t + 0.2); b.at([R.range(-0.03, 0.03), t, R.range(-0.03, 0.03)], [0, R.range(0, 1), 0], () => drum(b, r, l, { stand: true, color: drowned(t + l * 0.5, R) })); t += l; } }); obstacles.push([x, z, r + 0.05]); };
  for (const [x, z, h] of [[-9.8, 6.0, 0.9], [-7.3, 4.6, 1.5], [-4.8, 5.3, 0.35], [6.4, -2.0, 1.35], [10.6, -3.4, 0.5], [12.9, 3.8, 1.2]]) col(x, z, h);
  for (const [x, z, a, r] of [[9.0, -4.4, 1.1, 0.4], [12.2, -0.9, -0.5, 0.42], [-12.4, 22.3, -0.4, 0.44], [14.6, 21.8, 1.0, 0.44]]) b.at([x, ground(x, z) + r * 0.72, z], [R.range(-0.08, 0.08), a, R.range(-0.12, 0.12)], () => drum(b, r, R.range(1.1, 1.9), { color: drowned(-0.9, R) }));
}

/** the ruined watch-terrace on the right, with its little stair */
function ruin(b: Batch): void {
  const R = b.rng, { x, z, r, y } = RUIN, f = (a: number, q: number): P2 => [x + Math.sin(a) * q, z + Math.cos(a) * q]; let k = 0;
  for (let c = 0; c < 4; c++) { const y0 = lerp(-0.4, y - 0.32, c / 4), y1 = lerp(-0.4, y - 0.32, (c + 1) / 4), n = 8; for (let j = 0; j < n; j++) { const a0 = ((j + (c % 2) * 0.5) / n) * 6.28318 + 0.01, a1 = a0 + 6.28318 / n - 0.02, o = r - 0.08 - c * 0.02 + R.range(-0.03, 0.03); b.add(slab([f(a0, o), f(a1, o), f(a1, o - 0.7), f(a0, o - 0.7)], y1 - 0.01, y1 - y0 - 0.03, 0.05), 'limestone', { color: old(R), jitter: 0.1, top: 'moss', topAmount: 0.5 }); k++; } }
  for (let j = 0; j < 8; j++) { const a0 = (j / 8) * 6.28318 + 0.01, a1 = ((j + 1) / 8) * 6.28318 - 0.01; b.add(slab([f(a0, r + 0.1), f(a1, r + 0.1), f(a1, 1.1), f(a0, 1.1)], y + R.range(-0.015, 0.01), 0.32, 0.06), 'limestone', { color: old(R), top: 'moss', topAmount: 0.5 }); } for (let j = 0; j < 4; j++) { const a0 = (j / 4) * 6.28318, a1 = ((j + 1) / 4) * 6.28318 - 0.02; b.add(slab([f(a0, 1.08), f(a1, 1.08), f(a1, 0.02), f(a0, 0.02)], y - 0.01, 0.3, 0.04), 'limestone', { color: '#8f9a84', top: 'moss', topAmount: 0.5 }); }
  const S = RUIN.stair, zt = z + r - 0.1, n = 6; for (let j = 0; j < n; j++) { const z0 = lerp(S.z, zt, j / n), z1 = lerp(S.z, zt, (j + 1) / n) - 0.03, h = lerp(0.6, y, (j + 0.75) / n); b.add(slab([[S.x - 0.95, z0], [S.x + 0.95, z0], [S.x + 0.95, z1], [S.x - 0.95, z1]], h, h + 0.3, 0.05), 'limestone', { color: old(R), top: 'moss', topAmount: 0.25 }); }
  for (const a of [2.2, 3.4, 4.5]) { const [px, pz] = f(a, r - 0.25), h = [1.5, 2.3, 0.8][Math.round((a - 2.2) / 1.15)]; let t = y; while (t < y + h - 0.1) { const l = R.range(0.5, 0.8); b.at([px + R.range(-0.03, 0.03), t, pz], R.range(0, 6), () => drum(b, 0.3, l, { stand: true, color: old(R) })); t += l; } }
}

export function paving(b: Batch): V3[] { const ob: V3[] = []; causeway(b, 0); causeway(b, 1); daises(b); pads(b); plaza(b); court(b, ob); ruin(b);
  // two standing stones where the straight begins, one where the jungle ends
  const p = roads[0]; for (const [s, l, h] of [[WAY.s0 + 1.2, 2.35, 1.7], [WAY.s0 + 1.2, -2.35, 1.5], [WAY.s1 - 1.6, 2.4, 1.9]] as const) { const q = p.at(s, l), t = p.at(s); if (DAISES.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < d.r + 0.6)) continue; b.add(box(1.25, 1.6, 0.8, { bevel: 0.06 }), 'limestone', { at: [q.x, DECK_Y - 0.85, q.z], rot: Math.atan2(-t.tx, -t.tz), color: LIME_COOL, top: 'moss', topAmount: 0.29 }); b.at([q.x, DECK_Y - 0.08, q.z], Math.atan2(-t.tx, -t.tz) + 0.25 * Math.sign(l), () => stela(b, h)); ob.push([q.x, q.z, 0.6]); }
  return ob; }
export const nearWater = (x: number, z: number): number => smooth(1.5, 0, Math.abs(inland(x, z)));
export const local = toLocal;
