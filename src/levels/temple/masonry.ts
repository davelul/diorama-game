/** Everything under your feet: causeways with their drowned steps, culverts, daises, the plaza and its stair into the lagoon. */
import { Batch, box, prism, ring, type V3 } from '@/kit';
import { lerp, smooth } from '@/core/math';
import type { Rng } from '@/core/rng';
import type { P2 } from '@/sim/path';
import { ALGAE, JADE, JADE_TINT, LIME, LIME_COOL, LIME_DARK, VERDI, disc, drum, marker, ripple, slab, stela } from './carve';
import { COURT, CULVERTS, DAISES, DECK_Y, HALF, PLAZA, PLAZA_S, RUIN, STAIR, STEP, WAY, damLocal, ground, inland, masonry, plots, roadY, roads, toLocal, toWorld } from './land';

const TONES = ['#d3c9ab', '#cbc3a5', '#c4bea2', '#cfc5a5', '#c2bda3'];
export const tone = (R: Rng): string => R.pick(TONES);
/** colour of stone by how long it has been under water */
export const drowned = (y: number, R: Rng): string => (y < -0.3 ? R.pick(['#8fae97', '#9db5a0', '#86a592']) : y < 0.16 ? R.pick(['#8c9a74', '#97a07e', '#7f926f', '#a3a685']) : tone(R));
/** split a width into n uneven parts: returns the joints, ends included */
export const split = (R: Rng, a: number, b: number, n: number, j = 0.16): number[] => { const o = [a]; for (let k = 1; k < n; k++) o.push(lerp(a, b, (k + R.range(-j, j)) / n)); o.push(b); return o; };
const inCulvert = (i: number, s: number, pad = 0): boolean => CULVERTS.some((c) => c.i === i && Math.abs(c.s - s) < c.hw + pad);

function causeway(b: Batch, i: number): void {
  const R = b.rng, p = roads[i], end = PLAZA_S[i] + 0.35, wet = (x: number, z: number, y: number): boolean => ground(x, z) < y - 0.24; let s = -0.6, row = 0;
  const way = (q: number): boolean => i === 0 && q > WAY.s0 - 0.5 && q < WAY.s1 + 0.4;
  while (s < end) {
    const L = Math.min(end - s, R.range(0.66, 0.92)), g = 0.022, a = s + g, z1 = s + L - g, y0 = roadY(i, Math.max(0, s)), y1 = roadY(i, Math.max(0, s + L)); const n = R.chance(0.35) ? 4 : 3, J = split(R, -HALF, HALF, row % 2 && n === 3 ? 2 : n, 0.14); const mid = p.at(s + L / 2), over = wet(mid.x, mid.z, y0);
    const beads = way(s) && row % 5 === 2;
    for (let k = 0; k < J.length - 1; k++) {
      const l0 = J[k] + g, l1 = J[k + 1] - g, c: P2[] = ([[a, l0], [a, l1], [z1, l1], [z1, l0]] as P2[]).map(([u, v]) => { const q = ext(p, u, v); return [q.x, q.z]; }); const dy = R.range(-0.022, 0.012) - (R.chance(0.05) ? 0.05 : 0), t = R.range(-0.012, 0.012);
      b.add(slab(c, [y0 + dy + t, y0 + dy - t, y1 + dy - t, y1 + dy + t], 0.34, 0.05), 'limestone', { color: way(s) ? R.pick(['#d9cfb2', '#d5cbad', '#dcd3b8']) : tone(R), jitter: 0.07, top: 'moss', topAmount: Math.abs((l0 + l1) / 2) > 0.9 ? 0.34 : 0.16 });
    }
    if (beads) { const q = p.at(s + L / 2); b.at([q.x, (y0 + y1) / 2 - 0.1, q.z], [-Math.PI / 2, Math.atan2(q.tx, q.tz), 0], () => b.add(disc(0.62, 0.15, 26, 3), 'limestone', { color: VERDI, jitter: 0.03, top: 'none' })); b.add(ring(0.655, 0.035, 34, 5), JADE, { at: [q.x, (y0 + y1) / 2 + 0.012, q.z], color: JADE_TINT, jitter: 0 }); }
    // a vein of jade down the middle: this is where the water used to walk
    else if (way(s) && s > WAY.s0 && s + L < WAY.s1 + 0.4) { const v0 = row % 5 === 1 && (row + 1) % 5 === 2 ? 0 : 0, k = 0.055, c: P2[] = ([[s + 0.03 + v0, -k], [s + 0.03, k], [s + L - 0.03, k], [s + L - 0.03, -k]] as P2[]).map(([u, v]) => { const q = ext(p, u, v); return [q.x, q.z]; }); b.add(slab(c, [y0 + 0.02, y0 + 0.02, y1 + 0.02, y1 + 0.02], 0.12, 0.012), JADE, { color: JADE_TINT, jitter: 0.04 }); }
    s += L; row++; void over;
  }
  // body and steps
  for (let u = -0.4; u < end - 0.6; u += 1.18) {
    const um = u + 0.59, q = p.at(Math.max(0, um)), y = roadY(i, Math.max(0, um)); if (y > 0.72) continue; const hole = inCulvert(i, um, 0.35); const arc = (v0: number, v1: number, u0 = u, u1 = u + 1.18): P2[] => ([[u0, v0], [u0, v1], [u1, v1], [u1, v0]] as P2[]).map(([a, v]) => { const e = ext(p, a, v); return [e.x, e.z]; });
    if (!hole && wet(q.x, q.z, y)) b.add(slab(arc(-HALF + 0.1, HALF - 0.1), y - 0.3, 1.9, 0), 'limestone', { color: LIME_DARK });
    for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) {
      const v0 = HALF + 0.02 + k * 0.6, v1 = v0 + 0.58, a = arc(sd > 0 ? v0 : -v1, sd > 0 ? v1 : -v0, u + 0.02 + R.range(-0.05, 0.05), u + 1.16 + R.range(-0.05, 0.05)), m = ext(p, um, sd * (v0 + v1) / 2), top = y - STEP * (k + 1); if (hole || ground(m.x, m.z) > top - 0.1 || R.chance(0.07) || buried(m.x, m.z, top, i)) continue;
      const dr = R.chance(0.1) ? R.range(0.08, 0.2) : 0, tl = R.range(-0.03, 0.03); b.add(slab(a, [top - dr + tl, top - dr - tl, top - dr, top - dr + tl], k ? 1.35 : 0.8, 0.055), 'limestone', { color: drowned(top, R), jitter: 0.08, top: top > 0.1 ? 'moss' : 'none', topAmount: 0.36 });
    }
  }
  // kerbs, with a carved stone now and then; markers along the processional way
  for (const sd of [-1, 1]) for (let u = 0.4; u < end - 1.4; ) {
    const L = R.range(0.95, 1.45), m = ext(p, u + L / 2, sd * (HALF - 0.13)), y = roadY(i, u + L / 2), out = ext(p, u + L / 2, sd * (HALF + 0.5)), dais = DAISES.some((d) => Math.hypot(d.x - out.x, d.z - out.z) < d.r + 0.55), q = p.at(u + L / 2), lost = R.chance(way(u) ? 0.08 : 0.3), land = ground(out.x, out.z) > y - 0.1 && !way(u);
    const [gx, gz] = damLocal(out.x, out.z), spill = Math.abs(gx) < 2.6 && gz < 5, pinched = p.nearest(out.x, out.z).d < HALF + 0.38; if (!dais && !lost && !spill && !pinched && !(land && R.chance(0.55)) && u + L < end) {
      const h = way(u) ? 0.27 : 0.2, a = ([[u + 0.03, HALF - 0.28], [u + 0.03, HALF], [u + L - 0.03, HALF], [u + L - 0.03, HALF - 0.28]] as P2[]).map(([e, v]): P2 => { const w = ext(p, e, sd > 0 ? v : v - 2 * HALF + 0.28); return [w.x, w.z]; });
      b.add(slab(a, y + h + R.range(-0.03, 0.03), h + 0.42, 0.06), 'limestone', { color: tone(R), jitter: 0.08, top: 'moss', topAmount: 0.36 });
      if (way(u) && R.chance(0.6)) { const f = ext(p, u + L / 2, sd * (HALF - 0.005)); b.at([f.x, y - 0.14, f.z], Math.atan2(-q.tz * sd, q.tx * sd), () => ripple(b, 0.62, { rings: 2, depth: 0.07, seg: 7, color: LIME_COOL })); }
    }
    void m; u += L;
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
    const oct = d.sides === 8, n = oct ? 16 : 14, to = Math.atan2(d.to[0] - d.x, d.to[1] - d.z), rad = (a: number, r: number): number => (oct ? (r * Math.cos(Math.PI / 8)) / Math.cos((((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4)) - Math.PI / 8) : r); const P = (a: number, r: number): P2 => { const q = rad(a, r); return [Math.sin(a) * q, Math.cos(a) * q]; };
    const ringOf = (r0: number, r1: number, y: number, dep: number, m: number, off: number, col: () => string, miss: number, moss: number): void => { for (let k = 0; k < m; k++) { if (R.chance(miss)) continue; const a0 = ((k + off) / m) * 6.28318 + 0.012, a1 = ((k + 1 + off) / m) * 6.28318 - 0.012, [mx, mz] = P((a0 + a1) / 2, (r0 + r1) / 2); if (y < d.y - 0.1 && (masonryBut(d, mx + d.x, mz + d.z) > y + 0.12 || ground(mx + d.x, mz + d.z) > y)) continue; const t = R.range(-0.015, 0.015); b.add(slab([P(a0, r1), P(a1, r1), P(a1, r0), P(a0, r0)], [y + t, y - t, y - t, y + t], dep, 0.05), 'limestone', { color: col(), jitter: 0.07, top: moss ? 'moss' : 'none', topAmount: moss }); } };
    b.add(prism(Array.from({ length: 16 }, (_, k): P2 => P((k / 16) * 6.28318, d.r - 0.06)), 1.9, { bevel: 0 }), 'limestone', { at: [0, d.y - 2.14, 0], color: LIME_DARK });
    ringOf(1.18, d.r, d.y, 0.4, n, 0, () => tone(R), 0, 0.3); ringOf(0.02, 1.16, d.y - 0.01, 0.3, 7, 0.3, () => R.pick(['#c2bc9f', '#b7b49b']), 0, 0.3);
    ringOf(d.r + 0.02, d.r + 0.6, d.y - STEP, 0.8, n, 0.5, () => drowned(d.y - STEP, R), 0.06, 0.4); ringOf(d.r + 0.62, d.r + 1.2, d.y - 2 * STEP, 1.3, n + 2, 0.2, () => drowned(-0.4, R), 0.1, 0);
    // four markers, never on the side you come from
    for (let k = 0; k < 4; k++) { const a = to + Math.PI + (k - 1.5) * 1.15, [x, z] = P(a, d.r - 0.2); b.at([x, d.y - 0.02, z], a + R.range(-0.1, 0.1), () => marker(b, { h: 0.34, broken: R.chance(0.3) })); }
  });
  // short links to the road
  for (const d of DAISES) { const dx = d.to[0] - d.x, dz = d.to[1] - d.z, L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, a = d.r - 0.12, e = L - HALF + 0.06; if (e - a < 0.12) continue; const n = Math.max(1, Math.round((e - a) / 0.7)); for (let k = 0; k < n; k++) { const s0 = a + ((e - a) * k) / n + 0.015, s1 = a + ((e - a) * (k + 1)) / n - 0.015, J = split(R, -1, 1, 2, 0.1); for (let j = 0; j < 2; j++) { const f = (s: number, v: number): P2 => [d.x + tx * s - tz * v, d.z + tz * s + tx * v]; b.add(slab([f(s0, J[j] + 0.015), f(s0, J[j + 1] - 0.015), f(s1, J[j + 1] - 0.015), f(s1, J[j] + 0.015)], d.y - 0.02 + R.range(-0.02, 0.01), 1.6, 0.045), 'limestone', { color: tone(R), top: 'moss', topAmount: 0.22 }); } } }
}
const masonryBut = (d: (typeof DAISES)[0], x: number, z: number): number => { let h = -99; roads.forEach((p, i) => { const q = p.nearest(x, z); if (q.d < HALF + 0.1) h = Math.max(h, roadY(i, q.s)); }); for (const o of DAISES) if (o !== d && Math.hypot(x - o.x, z - o.z) < o.r) h = o.y; return h; };

/** building sites on dry land: a ring of old paving the moss has nearly finished with */
function pads(b: Batch): void {
  const R = b.rng; for (const p of plots) { if (p.kind !== 'std' || DAISES.some((d) => d.x === p.x && d.z === p.z) || p.x === RUIN.x) continue; for (const [r0, r1, n, miss] of [[0.02, 0.62, 5, 0], [0.66, 1.26, 9, 0.05], [1.3, 1.84, 13, 0.16]] as const) { const off = R.next(); for (let k = 0; k < n; k++) { if (R.chance(miss)) continue; const a0 = ((k + off) / n) * 6.28318 + 0.02, a1 = ((k + 1 + off) / n) * 6.28318 - 0.02, f = (a: number, q: number): P2 => [p.x + Math.sin(a) * q, p.z + Math.cos(a) * q], c = [f(a0, r1), f(a1, r1), f(a1, r0), f(a0, r0)], e = r1 > 1.5 ? R.range(-0.05, 0.03) : 0; b.add(slab(c, c.map(([x, z]) => ground(x, z) + 0.05 + e), 0.3, 0.04), 'limestone', { color: R.pick(['#c4bea2', '#b9b699', '#cbc3a5']), jitter: 0.08, top: 'moss', topAmount: 0.26 }); } } }
}
/** the plaza before the temple, in the temple's own frame, and the long steps that go down into the lagoon */
function plaza(b: Batch): void {
  const R = b.rng, P = PLAZA; const W = (lx: number, lz: number): P2 => toWorld(lx, lz); const lay = (x0: number, x1: number, z0: number, z1: number, y: number, dep: number, col: string, moss: number, tl = 0): void => { b.add(slab([W(x0, z1), W(x1, z1), W(x1, z0), W(x0, z0)], [y + tl, y - tl, y - tl, y + tl], dep, 0.05), 'limestone', { color: col, jitter: 0.07, top: moss ? 'moss' : 'none', topAmount: moss }); };
  let z = P.z0 - 0.1; for (let r = 0; z < P.z1 - 0.2; r++) { const L = Math.min(P.z1 - z, R.range(0.86, 1.08)); let x = -P.hx - (r % 2 ? 0 : 0.0); const first = r % 2 ? 0.7 : 1.2; let k = 0; while (x < P.hx - 0.05) { let w = k++ ? R.range(1.05, 1.5) : first; if (P.hx - x - w < 0.5) w = P.hx - x; if (!(Math.abs(x + w / 2) < STAIR.hw - 0.3 && z + L / 2 < STAIR.z1 - 0.5)) lay(x + 0.018, x + w - 0.018, z + 0.018, z + L - 0.018, P.y + R.range(-0.02, 0.01), 0.45, tone(R), Math.abs(x) > 6 ? 0.45 : 0.22, R.range(-0.012, 0.012)); x += w; } z += L; }
  // rings spreading from the foot of the stair
  for (const [r, w, n] of [[1.05, 0.34, 9], [1.75, 0.34, 13], [2.42, 0.3, 17]] as const) for (let k = 0; k < n; k++) { if (R.chance(0.06)) continue; const a0 = -Math.PI / 2 + (k / n) * Math.PI + 0.012, a1 = -Math.PI / 2 + ((k + 1) / n) * Math.PI - 0.012, c = (a: number, q: number): P2 => W(Math.sin(a) * q * 1.6, STAIR.z1 - 0.35 + Math.cos(a) * q); b.add(slab([c(a0, r + w), c(a1, r + w), c(a1, r), c(a0, r)], P.y + 0.028, 0.2, 0.02), r === 1.75 ? JADE : 'limestone', { color: r === 1.75 ? '#3a9d8a' : k % 3 ? VERDI : '#6da08e', jitter: 0.08, top: 'none' }); }
  // four steps going down; the last two are for fish
  for (let k = 0; k < 4; k++) { const y = P.y - 0.36 * (k + 1), z0 = P.z1 + 0.7 * k + 0.015, z1 = z0 + 0.68; let x = -P.hx - 0.2 + R.range(0, 0.6); while (x < P.hx + 0.2) { const w = R.range(1.15, 1.95), sunk = R.chance(0.1) ? R.range(0.06, 0.2) : 0, [mx, mz] = W(x + w / 2, (z0 + z1) / 2); if (!R.chance(0.035) && ground(mx, mz) < y + 0.05 && roads[0].nearest(mx, mz).d > HALF + 0.2) lay(x + 0.02, x + w - 0.02, z0, z1, y - sunk, 1.0, drowned(y, R), y > 0.1 ? 0.45 : 0, R.range(-0.025, 0.025)); x += w; } }
  // side steps to the grass
  for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) for (let zz = P.z0 + 0.2; zz < P.z1; zz += 1.15) { const x0 = sd * (P.hx + 0.6 * k + 0.02), x1 = sd * (P.hx + 0.6 * k + 0.6), [mx, mz] = W((x0 + x1) / 2, zz + 0.5); if (R.chance(0.12) || roads.some((p) => p.nearest(mx, mz).d < HALF + 0.05)) continue; lay(Math.min(x0, x1), Math.max(x0, x1), zz + 0.02, zz + 1.13, P.y - 0.3 * (k + 1), 0.7, tone(R), 0.5); }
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
  for (const [x, z, h] of [[-9.8, 6.0, 0.9], [-7.3, 4.6, 1.5], [-3.6, 10.6, -0.3], [-10.9, 9.6, -0.35], [-4.8, 5.3, 0.35], [7.2, 4.0, 0.8], [6.4, -2.0, 1.35], [10.6, -3.4, 0.5], [13.4, 1.2, -0.25], [12.9, 3.8, 1.2]]) col(x, z, h);
  for (const [x, z, a, r] of [[-2.7, 12.4, 0.5, 0.42], [-8.9, 10.9, -0.7, 0.42], [9.0, -4.4, 1.1, 0.4], [6.9, 6.7, 0.2, 0.42], [12.2, -0.9, -0.5, 0.42], [2.2, 23.2, 0.35, 0.46], [-12.4, 22.3, -0.4, 0.44], [14.6, 21.8, 1.0, 0.44], [6.0, 24.9, 1.4, 0.46]]) b.at([x, ground(x, z) + r * 0.72, z], [R.range(-0.08, 0.08), a, R.range(-0.12, 0.12)], () => drum(b, r, R.range(1.1, 1.9), { color: drowned(-0.9, R) }));
}

/** the ruined watch-terrace on the right, with its little stair */
function ruin(b: Batch): void {
  const R = b.rng, { x, z, r, y } = RUIN, f = (a: number, q: number): P2 => [x + Math.sin(a) * q, z + Math.cos(a) * q]; let k = 0;
  for (let c = 0; c < 4; c++) { const y0 = lerp(-0.4, y - 0.32, c / 4), y1 = lerp(-0.4, y - 0.32, (c + 1) / 4), n = 12; for (let j = 0; j < n; j++) { const a0 = ((j + (c % 2) * 0.5) / n) * 6.28318 + 0.01, a1 = a0 + 6.28318 / n - 0.02, o = r - 0.08 - c * 0.02 + R.range(-0.03, 0.03); b.add(slab([f(a0, o), f(a1, o), f(a1, o - 0.7), f(a0, o - 0.7)], y1 - 0.01, y1 - y0 - 0.03, 0.05), 'limestone', { color: tone(R), jitter: 0.1, top: 'moss', topAmount: 0.29 }); k++; } }
  for (let j = 0; j < 13; j++) { const a0 = (j / 13) * 6.28318 + 0.01, a1 = ((j + 1) / 13) * 6.28318 - 0.01; b.add(slab([f(a0, r + 0.1), f(a1, r + 0.1), f(a1, 1.1), f(a0, 1.1)], y + R.range(-0.015, 0.01), 0.32, 0.06), 'limestone', { color: tone(R), top: 'moss', topAmount: 0.29 }); } for (let j = 0; j < 6; j++) { const a0 = (j / 6) * 6.28318, a1 = ((j + 1) / 6) * 6.28318 - 0.02; b.add(slab([f(a0, 1.08), f(a1, 1.08), f(a1, 0.02), f(a0, 0.02)], y - 0.01, 0.3, 0.04), 'limestone', { color: LIME_COOL, top: 'moss', topAmount: 0.29 }); }
  const S = RUIN.stair, zt = z + r - 0.1, n = 6; for (let j = 0; j < n; j++) { const z0 = lerp(S.z, zt, j / n), z1 = lerp(S.z, zt, (j + 1) / n) - 0.03, h = lerp(0.6, y, (j + 0.75) / n); b.add(slab([[S.x - 0.95, z0], [S.x + 0.95, z0], [S.x + 0.95, z1], [S.x - 0.95, z1]], h, h + 0.3, 0.05), 'limestone', { color: tone(R), top: 'moss', topAmount: 0.25 }); }
  for (const a of [2.2, 3.4, 4.5]) { const [px, pz] = f(a, r - 0.25), h = [1.5, 2.3, 0.8][Math.round((a - 2.2) / 1.15)]; let t = y; while (t < y + h - 0.1) { const l = R.range(0.5, 0.8); b.at([px + R.range(-0.03, 0.03), t, pz], R.range(0, 6), () => drum(b, 0.3, l, { stand: true, color: tone(R) })); t += l; } }
}

export function paving(b: Batch): V3[] { const ob: V3[] = []; causeway(b, 0); causeway(b, 1); daises(b); pads(b); plaza(b); court(b, ob); ruin(b);
  // two standing stones where the straight begins, one where the jungle ends
  const p = roads[0]; for (const [s, l, h] of [[WAY.s0 + 1.2, 2.35, 1.7], [WAY.s0 + 1.2, -2.35, 1.5], [WAY.s1 - 1.6, 2.4, 1.9]] as const) { const q = p.at(s, l), t = p.at(s); if (DAISES.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < d.r + 0.6)) continue; b.add(box(1.25, 1.6, 0.8, { bevel: 0.06 }), 'limestone', { at: [q.x, DECK_Y - 0.85, q.z], rot: Math.atan2(-t.tx, -t.tz), color: LIME_COOL, top: 'moss', topAmount: 0.29 }); b.at([q.x, DECK_Y - 0.08, q.z], Math.atan2(-t.tx, -t.tz) + 0.25 * Math.sign(l), () => stela(b, h)); ob.push([q.x, q.z, 0.6]); }
  return ob; }
export const nearWater = (x: number, z: number): number => smooth(1.5, 0, Math.abs(inland(x, z)));
export const local = toLocal;
