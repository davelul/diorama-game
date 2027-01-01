/** The temple: four stone basins stacked on each other, a stair, the niche in which two stone hands hold up the Hearth, the big face above it, and a crest of standing ripples. Built in its own frame, front along +Z, y in world units. */
import { Batch, ball, box, convex, extrude, lathe, prism, ring, sheet, tube, type V3 } from '@/kit';
import { lerp } from '@/core/math';
import type { Rng } from '@/core/rng';
import { JADE, JADE_TINT, LIME, LIME_COOL, LIME_DARK, disc, dropShape, face, facing, head, marker, perimeter, ripple, rr, type Edge } from './carve';
import { STAIR, TIERS } from './land';
import { LANE, split, tone } from './masonry';

/** where the fig has forced the walls: local x of the crack at height y (front face), and how far the stones have moved */
const crackX = (y: number): number => -4.55 + 0.55 * Math.sin(y * 1.3) + (y - 3) * 0.16;
const crack = (e: Edge, y: number): number => { if (e.nz < 0.3) return e.nx < -0.5 && e.z > -1.5 && e.z < 1.2 && y > 3.3 ? 0.35 : 0; return Math.max(0, 1 - Math.abs(e.x - crackX(y)) / 1.25); };

/** longest stone from s that still follows the corner */
const round = (P: { at(s: number): Edge }, s: number, L: number): number => { for (let k = 0; k < 6; k++) { const a = P.at(s), e = P.at(s + L); if (a.nx * e.nx + a.nz * e.nz > 0.72) break; L *= 0.8; } return L; };
/** the niche the Hearth burns in: half its width, and the wall behind it (the front of the third basin, run down to the terrace) */
export const NICHE = { hw: 3.0, z: 1.0 };
const inNiche = (k: number, m: Edge): boolean => k === 1 && m.nz > 0.9 && Math.abs(m.x) < NICHE.hw + 0.35;
function tier(b: Batch, k: number): void {
  const t = TIERS[k], R = b.rng, P = perimeter(t.hx, t.hz, t.r), H = t.y1 - t.y0, courses = 3, lip = 0.42;
  b.at([0, 0, t.cz], 0, () => {
    const fill = (w: number, d: number, h: number, x: number, y: number, z: number, surface: string, color: string): void => { b.add(box(w, h, d, { bevel: 0 }), surface, { at: [x, y + h / 2, z], color, top: surface === 'moss' ? 'moss' : 'none', topAmount: 0.4 }); };
    if (k === 1) { const back = -t.hz + 0.5, zn = NICHE.z - t.cz - 0.35, side = t.hx - 0.5 - NICHE.hw - 0.3; fill(2 * (t.hx - 0.5), zn - back, H - 0.12, 0, t.y0 - 0.1, (zn + back) / 2, 'limestone', '#5c5b48'); for (const s of [-1, 1]) fill(side, t.hz - 0.5 - zn, H - 0.12, s * (NICHE.hw + 0.3 + side / 2), t.y0 - 0.1, (t.hz - 0.5 + zn) / 2, 'limestone', '#5c5b48'); }
    else b.add(prism(rr(t.hx - 0.5, t.hz - 0.5, Math.max(0.3, t.r - 0.4)), H - 0.12, { bevel: 0 }), 'limestone', { at: [0, t.y0 - 0.1, 0], color: '#5c5b48' });
    const ys = split(R, t.y0 - (k ? 0.12 : 0.5), t.y1 - lip, courses, 0.1), lean = 0.05;
    for (let c = 0; c < courses; c++) for (let s = (c % 2) * 0.6; s < P.len + (c % 2) * 0.6 - 0.3; ) {
      const L = Math.min(round(P, s, R.range(1.35, 2.3)), P.len + (c % 2) * 0.6 - s), a = P.at(s + 0.014), e = P.at(s + L - 0.014), m = P.at(s + L / 2), back = m.nz < -0.6; s += L; if (back && k === 1 && c === 0) continue; if (inNiche(k, m)) continue; if (k === 0 && m.nz > 0.9 && Math.abs(m.x) < STAIR.hw - 0.4) continue;
      const q = crack({ ...m, z: m.z + t.cz }, (ys[c] + ys[c + 1]) / 2); if (q > 0.72 && R.chance(0.7)) continue; const push = q * R.range(-0.05, 0.3), out = (courses - 1 - c) * lean + R.range(-0.02, 0.025) + push, dy = q * R.range(-0.08, 0.06);
      b.add(facing([a.x, a.z], [e.x, e.z], [a.nx, a.nz], [e.nx, e.nz], ys[c] + 0.012 + dy, ys[c + 1] - 0.012 + dy, 0.55, out, 0.055), 'limestone', { color: c === 0 && k === 0 ? R.pick(['#a5a68a', '#b0ad90']) : tone(R), jitter: 0.11, top: 'moss', topAmount: 0.25 + q * 0.4 });
    }
    // what it stands on: two courses of undressed blocks, down into the rock, seen from the sky behind it
    if (k === 0) for (const [y0, y1, out] of [[-3.4, -1.25, 0.62], [-1.3, 1.02, 0.36]]) for (let s = 0.4; s < P.len; ) { const L = Math.min(round(P, s, R.range(1.7, 2.9)), P.len + 0.4 - s), a = P.at(s + 0.02), e = P.at(s + L - 0.02), m = P.at(s + L / 2); s += L; if (m.nz > -0.3 && !(Math.abs(m.nx) > 0.8 && m.z < 0.5)) continue; b.add(facing([a.x, a.z], [e.x, e.z], [a.nx, a.nz], [e.nx, e.nz], y0, y1, 1.0, out + R.range(-0.08, 0.10), 0.09), 'limestone', { color: R.pick(['#8f927c', '#9b9c84', '#84897a']), jitter: 0.08, top: 'moss', topAmount: 0.6 }); }
    // the basin's rolled lip
    for (let s = 0.3; s < P.len + 0.3 - 0.2; ) { const L = Math.min(round(P, s, R.range(1.9, 2.8)), P.len + 0.3 - s), a = P.at(s + 0.015), e = P.at(s + L - 0.015), m = P.at(s + L / 2); s += L; if (k === 0 && m.nz > 0.9 && Math.abs(m.x) < STAIR.hw + 0.35) continue; if (inNiche(k, m)) continue; const q = crack({ ...m, z: m.z + t.cz }, t.y1); if (q > 0.6 && R.chance(0.65)) continue; const o = 0.2 + R.range(-0.015, 0.02), dy = q * R.range(-0.2, 0.05);
      b.add(facing([a.x, a.z], [e.x, e.z], [a.nx, a.nz], [e.nx, e.nz], t.y1 - lip, t.y1 - lip * 0.55 + dy, 0.7, o - 0.1, 0.04), 'limestone', { color: tone(R), jitter: 0.08 }); b.add(facing([a.x, a.z], [e.x, e.z], [a.nx, a.nz], [e.nx, e.nz], t.y1 - lip * 0.55 + dy, t.y1 + 0.17 + dy, 0.62, o + 0.06, 0.1), 'limestone', { color: tone(R), jitter: 0.08, top: 'moss', topAmount: 0.45 }); }
    // floor of the basin: earth and moss now
    if (k === 1) { const back = -t.hz + 0.42, zn = NICHE.z - t.cz - 0.2, fr = t.hz - 0.42, side = t.hx - 0.42 - NICHE.hw - 0.3; fill(2 * (t.hx - 0.42), zn - back, 0.1, 0, t.y1 - 0.13, (zn + back) / 2, 'moss', '#6f8242'); for (const s of [-1, 1]) fill(side, fr - zn, 0.1, s * (NICHE.hw + 0.3 + side / 2), t.y1 - 0.13, (fr + zn) / 2, 'moss', '#6f8242'); }
    else b.add(prism(rr(t.hx - 0.42, t.hz - 0.42, Math.max(0.3, t.r - 0.35)), 0.1, { bevel: 0.02 }), k === 0 ? 'limestone' : 'moss', { at: [0, t.y1 - 0.13, 0], color: k === 0 ? LIME_COOL : '#6f8242', top: 'moss', topAmount: 0.4 });
  });
}
/** ripples cut into the walls under each lip */
function friezes(b: Batch): void {
  const places: { at: V3; rot: number; scale: number }[] = []; TIERS.forEach((t, k) => { if (k === 3) return; const P = perimeter(t.hx, t.hz, t.r), n = Math.round(P.len / 2.3); for (let i = 0; i < n; i++) { const e = P.at((i + 0.5) * (P.len / n) + 0.1); if (e.nz < -0.5 || (Math.abs(e.x) < (k === 0 ? 3.1 : k === 1 ? NICHE.hw + 1.0 : k === 2 ? 2.5 : 0) && e.nz > 0.9)) continue; if (crack({ ...e, z: e.z + t.cz }, t.y1 - 0.9) > 0.25) continue; places.push({ at: [e.x + e.nx * 0.09, t.y1 - 1.3, e.z + t.cz + e.nz * 0.09], rot: Math.atan2(e.nx, e.nz), scale: 1.35 }); } });
  b.instanced(places, (q) => ripple(q, 0.96, { depth: 0.14, color: '#d8cfb1' }), { ground: null });
}
function paveTerrace(b: Batch): void { const R = b.rng, t = TIERS[0], z0 = 2.35, z1 = t.hz - 0.5; let z = z0; for (let r = 0; z < z1 - 0.1; r++) { const L = Math.min(z1 - z, R.range(1.2, 1.5)); let x = -t.hx + 0.5 + (r % 2 ? 0.0 : 0.4); while (x < t.hx - 0.55) { const w = Math.min(R.range(1.7, 2.5), t.hx - 0.5 - x); const c: [number, number][] = [[x + 0.015, z + L - 0.015], [x + w - 0.015, z + L - 0.015], [x + w - 0.015, z + 0.015], [x + 0.015, z + 0.015]]; const y = t.y1 + R.range(-0.015, 0.008); b.add(convex([...c.map((p): V3 => [p[0], y, p[1]]), ...c.map((p): V3 => [p[0], y - 0.2, p[1]])], [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]], { bevel: 0.04, skip: [1] }), 'limestone', { color: tone(R), top: 'moss', topAmount: Math.abs(x + w / 2) > 3 ? 0.5 : 0.2 }); x += w; } z += L; } }

function stair(b: Batch): void {
  const R = b.rng, S = STAIR, n = S.n, run = (S.z1 - S.z0) / n, rise = (S.y1 - S.y0) / n; for (let k = 0; k < n; k++) { const y = S.y0 + rise * (k + 1) - 0.09, z = S.z1 - run * (k + 0.5), J = [-S.hw, -0.95 + R.range(-0.12, 0.12), 0.95 + R.range(-0.12, 0.12), S.hw]; for (let j = 0; j < J.length - 1; j++) b.add(box(J[j + 1] - J[j] - 0.02, 0.5, run + 0.16, { bevel: 0.045, wobble: 0.012, rng: R, skip: ['-y', '-z'] }), 'limestone', { at: [(J[j] + J[j + 1]) / 2, y - 0.25 + R.range(-0.012, 0.012), z - 0.05], color: j === 1 ? R.pick(LANE) : tone(R), jitter: 0.04, top: j === 1 ? 'none' : 'moss', topAmount: 0.3, wear: 0.15 }); }
  // cheeks of the stair: stepped blocks, each with a drop on its face
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) { const z = lerp(S.z1 - 0.35, S.z0 + 0.5, k / 3), h = lerp(0.62, 2.66, k / 3); b.add(box(0.72, h + 0.4, 1.12, { bevel: 0.06, wobble: 0.015, rng: R, skip: ['-y'] }), 'limestone', { at: [s * (S.hw + 0.38), S.y0 + (h - 0.4) / 2, z], color: tone(R), jitter: 0.09, top: 'moss', topAmount: 0.36 }); b.add(extrude(dropShape(0.26, 0.4), 0.12, { bevel: 0.03, skipBack: true }), 'limestone', { at: [s * (S.hw + 0.38), S.y0 + h - 0.36, z + 0.6], color: '#ddd4b6' }); } }
  for (const s of [-1, 1]) b.at([s * (S.hw + 0.42), S.y0, S.z1 + 0.62], s * 0.16, () => { b.add(box(1.0, 0.34, 0.9, { bevel: 0.05, skip: ['-y'] }), 'limestone', { at: [0, 0.14, 0], color: LIME_COOL }); b.at([0, 0.28, 0], 0, () => b.within(scaleM(0.44), () => head(b, { moss: 0.45, detail: [60, 46] }))); });
}
import * as THREE from 'three';
const scaleM = (k: number): THREE.Matrix4 => new THREE.Matrix4().makeScale(k, k, k);

/**
 * The niche: three courses of stone behind the star, jambs with jade let into them, and a sill. The Hearth itself (view/hearth) brings its own altar and stands in the middle; here is what the builders put round it.
 * Everything is laid out round its heart: a ball of 2.5 is free.
 */
export const HEART = { x: 0.12, z: 2.96, y: 5.7 };
function niche(b: Batch): void {
  const R = b.rng, y0 = TIERS[1].y0, y1 = TIERS[1].y1, w = NICHE.hw, z = NICHE.z; const ys = split(R, y0 - 0.1, y1 + 0.1, 3, 0.1);
  for (let c = 0; c < 3; c++) { const J = split(R, -w - 0.3, w + 0.3, c % 2 ? 4 : 5, 0.12); for (let i = 0; i < J.length - 1; i++) b.add(facing([J[i] + 0.014, z], [J[i + 1] - 0.014, z], [0, 1], [0, 1], ys[c] + 0.012, ys[c + 1] - 0.012, 0.4, R.range(-0.02, 0.03), 0.055), 'limestone', { color: R.pick(['#a9aa92', '#b3b198', '#9ea38e']), jitter: 0.08 }); }
  for (const s of [-1, 1]) {
    // the jamb: two courses deep, a pillar at its front edge with a band of jade and a drop on top
    for (let c = 0; c < 3; c++) b.add(box(0.5, ys[c + 1] - ys[c] - 0.02, 1.3, { bevel: 0.05, wobble: 0.01, rng: R }), 'limestone', { at: [s * (w + 0.25), (ys[c] + ys[c + 1]) / 2, z + 0.62], color: tone(R), top: 'moss', topAmount: 0.3 });
    b.at([s * (w + 0.2), y0, 2.55], 0, () => { b.add(prism(rr(0.46, 0.46, 0.12), 0.36, { bevel: 0.05 }), 'limestone', { color: LIME_COOL }); b.add(prism(rr(0.36, 0.36, 0.1), 2.5, { bevel: 0.05, top: 0.9 }), 'limestone', { at: [0, 0.34, 0], color: '#d9cfb1', top: 'moss', topAmount: 0.2 }); for (const h of [0.95, 1.9]) b.add(prism(rr(0.375, 0.375, 0.1), 0.13, { bevel: 0.02 }), JADE, { at: [0, h, 0], color: JADE_TINT, jitter: 0 }); b.add(prism(rr(0.52, 0.52, 0.14), 0.26, { bevel: 0.06 }), 'limestone', { at: [0, 2.82, 0], color: LIME, top: 'moss', topAmount: 0.3 }); b.add(lathe([[0, 0], [0.2, 0.03], [0.33, 0.2], [0.33, 0.36], [0.24, 0.6], [0.1, 0.82], [0, 0.94]], 16, { crease: 60 }), JADE, { at: [0, 3.04, 0], color: JADE_TINT, jitter: 0 }); });
  }
}
/** one of the two hands: it has come up through the terrace, palm to the sky, and lifts. Fingers of stone with the last joint of jade. s = -1 left, 1 right (as seen from the front) */
function hand(b: Batch, s: number): void {
  const St = 'limestone', c = '#ddd3b6', J = '#46c9ae'; b.at([HEART.x + s * 2.46, TIERS[0].y1 - 0.1, 2.15], [0, -s * 0.30, -s * 0.10], () => b.within(new THREE.Matrix4().makeScale(1.16, 1.2, 1.16), () => {
    // the sleeve: three rings like the basins, then the wrist
    b.add(prism(rr(0.74, 0.62, 0.22), 0.34, { bevel: 0.06 }), St, { color: LIME_COOL, top: 'moss', topAmount: 0.35 }); b.add(prism(rr(0.6, 0.5, 0.2), 0.3, { bevel: 0.06 }), St, { at: [0, 0.32, 0], color: LIME, top: 'moss', topAmount: 0.25 }); b.add(prism(rr(0.47, 0.39, 0.16), 0.12, { bevel: 0.03 }), JADE, { at: [0, 0.61, 0], color: JADE_TINT, jitter: 0 });
    b.add(lathe([[0, 0], [0.38, 0], [0.33, 0.3], [0.32, 0.55], [0.37, 0.8], [0, 0.95]], 16, { crease: 70 }), St, { at: [0, 0.7, 0], scale: [1.12, 1, 0.86], color: c, jitter: 0 });
    // the palm leans back and a little outward, hollow toward the star
    b.at([0, 1.5, 0], [-0.34, 0, s * 0.20], () => {
      b.add(sheet(10, 10, (u, v): V3 => { const x = (u - 0.5) * (0.84 + 0.34 * v), q = (u - 0.5) * 2; return [x, v * 1.02 - 0.06 * q * q * v, 0.10 * (q * q) - 0.12 * Math.sin(v * 3.1) + 0.10 * v]; }, { thick: 0.30, map: 'tri' }), St, { color: c, jitter: 0 });
      b.add(ball(0.30, 16).scale(0.9, 1.15, 0.55), St, { at: [-s * 0.30, 0.3, 0.02], color: c, jitter: 0 }); b.add(ball(0.22, 14).scale(0.9, 1.3, 0.6), St, { at: [s * 0.36, 0.34, 0.02], color: c, jitter: 0 });
      // four fingers, then the thumb on the side of the star
      for (let i = 0; i < 4; i++) { const x = (-0.46 + i * 0.31) * s, L = [0.94, 1.16, 1.08, 0.82][i], lean = (i - 1.5) * 0.10 * s, r = 0.155 - 0.01 * Math.abs(i - 1.5); const p = (t: number): V3 => [x + lean * t * 1.8, 0.96 + L * (t - 0.24 * t * t), 0.10 - 0.16 * Math.sin(t * 2.4) + 0.52 * t * t]; b.add(tube([p(0), p(0.3), p(0.62)], (t) => r * (1 - 0.12 * t) * (1 + 0.10 * Math.cos(t * 12.6)), { around: 10 }), St, { color: c, jitter: 0 }); b.add(tube([p(0.60), p(0.66), p(0.84), p(1)], (t) => r * (1.10 - 0.55 * t * t), { around: 10 }), JADE, { color: J, jitter: 0 }); b.add(ring(r * 1.05, 0.035, 14, 6), 'gold', { at: p(0.60), rot: [0.5, 0, 0] }); }
      { const p = (t: number): V3 => [-s * (0.42 + 0.50 * Math.sin(t * 1.7)), 0.34 + 0.82 * t, 0.10 + 0.42 * t * t]; b.add(tube([p(0), p(0.3), p(0.6)], (t) => 0.175 - 0.02 * t, { around: 10 }), St, { color: c, jitter: 0 }); b.add(tube([p(0.58), p(0.64), p(0.84), p(1)], (t) => 0.175 * (1.05 - 0.55 * t * t), { around: 10 }), JADE, { color: J, jitter: 0 }); b.add(ring(0.175, 0.035, 14, 6), 'gold', { at: p(0.58), rot: [0.4, 0, s * 0.5] }); }
      // an eye of jade in the palm
      b.at([0, 0.52, 0.16], [0.12, 0, 0], () => { b.add(disc(0.19, 0.06, 18, 1), 'gold', { jitter: 0 }); b.add(ball(0.10, 12).scale(1, 1, 0.5), JADE, { at: [0, 0, 0.05], color: J, jitter: 0 }); });
    });
  }));
}
/** the big face now looks out over the star from the wall above it. It holds its breath so as not to blow it out */
function altar(b: Batch): void {
  niche(b); for (const s of [-1, 1]) hand(b, s); const y = TIERS[0].y1;
  b.at([0, TIERS[1].y1 + 0.02, NICHE.z], 0, () => { b.add(box(3.9, 0.36, 1.1, { bevel: 0.07 }), 'limestone', { at: [0, 0.16, 0.25], color: '#c6bd9e', top: 'moss', topAmount: 0.29 }); b.at([0, 0.30, 0.12], 0, () => { b.within(new THREE.Matrix4().makeScale(1.52, 1.24, 1.05), () => b.add(face(132, 96), 'limestone', { color: '#d8ceb0', jitter: 0, top: 'moss', topAmount: 0.25 })); for (const s of [-1, 1]) { b.at([s * 1.62, 1.48, 0.1], [0, s * 0.35, 0], () => b.add(disc(0.56, 0.32, 28, 3), 'gold', { color: '#e9c063', jitter: 0 })); b.at([s * 1.68, 0.56, 0.16], [0, s * 0.35, 0], () => b.add(extrude(dropShape(0.42, 0.72, 14), 0.22, { bevel: 0.05 }), JADE, { color: JADE_TINT, jitter: 0 })); }
    [[1.66, 0.8, 0.34], [1.26, 0.62, 0.32], [0.86, 0.48, 0.3]].reduce((h, [w, d, k]) => { b.add(prism(rr(w, d, 0.2), k, { bevel: 0.07 }), 'limestone', { at: [0, h, -0.05], color: tone(b.rng), top: 'moss', topAmount: 0.43 }); return h + k - 0.01; }, 2.72); b.at([0, 2.75, 0.76], 0, () => ripple(b, 0.64, { rings: 2, depth: 0.09, surface: 'gold', color: '#f0c560' })); }); });
  for (const s of [-1, 1]) { b.at([s * 3.1, y, 4.7], 0, () => marker(b, { h: 0.6 })); b.at([s * 5.6, y, 4.6], 0, () => marker(b, { h: 0.55, broken: s < 0 })); }
}

/** the little house on top, its dark door, and the crest: three rings of standing stones, broken where the tree came through */
function crown(b: Batch, R: Rng): void {
  const t = TIERS[3], y = t.y1; b.at([0, 0, t.cz], 0, () => {
    const z = t.hz, d = t.y0; b.add(box(1.5, 1.72, 0.3, { bevel: 0.02 }), 'matte', { at: [0, d + 0.8, z - 0.02], color: '#11130f' }); for (const s of [-1, 1]) { b.add(box(0.42, 1.86, 0.5, { bevel: 0.05, grain: 'y' }), 'limestone', { at: [s * 0.9, d + 0.85, z + 0.12], color: LIME, top: 'moss', topAmount: 0.29 }); b.at([s * 2.05, d + 0.5, z + 0.03], 0, () => b.add(disc(0.44, 0.16, 22, 2), 'limestone', { at: [0, 0.35, 0], color: '#d8cfb1' })); }
    b.add(box(2.7, 0.4, 0.62, { bevel: 0.06 }), 'limestone', { at: [0, d + 1.94, z + 0.14], color: '#d6cdaf', top: 'moss', topAmount: 0.36 }); b.at([0, d + 1.74, z + 0.45], 0, () => ripple(b, 0.8, { rings: 2, depth: 0.1 }));
    // plinth of the crest
    b.add(prism(rr(2.75, 0.85, 0.25), 0.34, { bevel: 0.06 }), 'limestone', { at: [0, y - 0.02, -0.15], color: LIME_COOL, top: 'moss', topAmount: 0.5 });
    const ring = (r0: number, r1: number, n: number, depth: number, gone: (a: number) => boolean): void => { for (let k = 0; k < n; k++) { const a0 = (k / n) * Math.PI + 0.012, a1 = ((k + 1) / n) * Math.PI - 0.012, am = (a0 + a1) / 2; if (gone(am)) continue; const o = R.range(-0.03, 0.03), sl = am > 2 ? R.range(-0.05, 0.09) : 0, q0 = r0 + sl, q1 = r1 + sl, z0 = depth / 2 + o, zb = -depth / 2 + o; const c = (a: number, q: number, zz: number): V3 => [Math.cos(a) * q, Math.sin(a) * q, zz]; b.add(convex([c(a0, q0, z0), c(a0, q1, z0), c(a1, q1, z0), c(a1, q0, z0), c(a0, q0, zb), c(a0, q1, zb), c(a1, q1, zb), c(a1, q0, zb)], [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]], { bevel: 0.05 }), 'limestone', { at: [0, y + 0.3, -0.15], color: tone(R), jitter: 0.1, top: 'moss', topAmount: 0.32 }); } };
    ring(2.18, 2.72, 13, 0.62, (a) => a > 2.05 && a < 2.75); ring(1.42, 1.94, 9, 0.74, (a) => a > 2.35 && a < 2.7); ring(0.72, 1.18, 6, 0.86, () => false);
    b.add(extrude(dropShape(0.72, 0.98, 14), 0.3, { bevel: 0.05 }), JADE, { at: [0, y + 0.68, -0.15], color: JADE_TINT, jitter: 0 });
  });
  // stones that let go, resting one floor down
  for (const [x, yy, z, a, k] of [[-3.3, 8.45, 0.2, 0.5, 0.7], [-2.2, 6.15, 1.9, 1.2, 0.62], [-5.4, 3.55, 3.4, 0.3, 0.66], [-6.6, 3.55, 2.9, 2.0, 0.5]] as const) b.add(box(k * 1.3, k * 0.85, k * 0.8, { bevel: 0.07, wobble: 0.03, rng: R }), 'limestone', { at: [x, yy + k * 0.35, z], rot: [0.18, a, 0.22], color: tone(R), top: 'moss', topAmount: 0.43 });
  void LIME_DARK;
}
export function temple(b: Batch): void { for (let k = 0; k < 4; k++) tier(b, k); friezes(b); paveTerrace(b); stair(b); altar(b); crown(b, b.rng); }
