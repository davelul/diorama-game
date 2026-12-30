/** The temple: four stone basins stacked on each other, a stair, the big face that keeps its breath away from the Lamp, and a crest of standing ripples. Built in its own frame, front along +Z, y in world units. */
import { Batch, box, convex, extrude, lathe, prism, type V3 } from '@/kit';
import { lerp } from '@/core/math';
import type { Rng } from '@/core/rng';
import { JADE, JADE_TINT, LIME, LIME_COOL, LIME_DARK, disc, dropShape, face, facing, head, marker, perimeter, ripple, rr, type Edge } from './carve';
import { STAIR, TIERS, toLocal, LAMP } from './land';
import { LANE, split, tone } from './masonry';

/** where the fig has forced the walls: local x of the crack at height y (front face), and how far the stones have moved */
const crackX = (y: number): number => -4.55 + 0.55 * Math.sin(y * 1.3) + (y - 3) * 0.16;
const crack = (e: Edge, y: number): number => { if (e.nz < 0.3) return e.nx < -0.5 && e.z > -1.5 && e.z < 1.2 && y > 3.3 ? 0.35 : 0; return Math.max(0, 1 - Math.abs(e.x - crackX(y)) / 1.25); };

/** longest stone from s that still follows the corner */
const round = (P: { at(s: number): Edge }, s: number, L: number): number => { for (let k = 0; k < 6; k++) { const a = P.at(s), e = P.at(s + L); if (a.nx * e.nx + a.nz * e.nz > 0.72) break; L *= 0.8; } return L; };
function tier(b: Batch, k: number): void {
  const t = TIERS[k], R = b.rng, P = perimeter(t.hx, t.hz, t.r), H = t.y1 - t.y0, courses = 3, lip = 0.42;
  b.at([0, 0, t.cz], 0, () => {
    b.add(prism(rr(t.hx - 0.5, t.hz - 0.5, Math.max(0.3, t.r - 0.4)), H - 0.12, { bevel: 0 }), 'limestone', { at: [0, t.y0 - 0.1, 0], color: '#5c5b48' });
    const ys = split(R, t.y0 - (k ? 0.12 : 0.5), t.y1 - lip, courses, 0.1), lean = 0.05;
    for (let c = 0; c < courses; c++) for (let s = (c % 2) * 0.6; s < P.len + (c % 2) * 0.6 - 0.3; ) {
      const L = Math.min(round(P, s, R.range(1.35, 2.3)), P.len + (c % 2) * 0.6 - s), a = P.at(s + 0.014), e = P.at(s + L - 0.014), m = P.at(s + L / 2), back = m.nz < -0.6; s += L; if (back && k < 2) continue; if (k === 0 && m.nz > 0.9 && Math.abs(m.x) < STAIR.hw - 0.4) continue;
      const q = crack({ ...m, z: m.z + t.cz }, (ys[c] + ys[c + 1]) / 2); if (q > 0.72 && R.chance(0.7)) continue; const push = q * R.range(-0.05, 0.3), out = (courses - 1 - c) * lean + R.range(-0.02, 0.025) + push, dy = q * R.range(-0.08, 0.06);
      b.add(facing([a.x, a.z], [e.x, e.z], [a.nx, a.nz], [e.nx, e.nz], ys[c] + 0.012 + dy, ys[c + 1] - 0.012 + dy, 0.55, out, 0.055), 'limestone', { color: c === 0 && k === 0 ? R.pick(['#a5a68a', '#b0ad90']) : tone(R), jitter: 0.11, top: 'moss', topAmount: 0.25 + q * 0.4 });
    }
    // the basin's rolled lip
    for (let s = 0.3; s < P.len + 0.3 - 0.2; ) { const L = Math.min(round(P, s, R.range(1.9, 2.8)), P.len + 0.3 - s), a = P.at(s + 0.015), e = P.at(s + L - 0.015), m = P.at(s + L / 2); s += L; if (k === 0 && m.nz > 0.9 && Math.abs(m.x) < STAIR.hw + 0.35) continue; const q = crack({ ...m, z: m.z + t.cz }, t.y1); if (q > 0.6 && R.chance(0.65)) continue; const o = 0.2 + R.range(-0.015, 0.02), dy = q * R.range(-0.2, 0.05);
      b.add(facing([a.x, a.z], [e.x, e.z], [a.nx, a.nz], [e.nx, e.nz], t.y1 - lip, t.y1 - lip * 0.55 + dy, 0.7, o - 0.1, 0.04), 'limestone', { color: tone(R), jitter: 0.08 }); b.add(facing([a.x, a.z], [e.x, e.z], [a.nx, a.nz], [e.nx, e.nz], t.y1 - lip * 0.55 + dy, t.y1 + 0.17 + dy, 0.62, o + 0.06, 0.1), 'limestone', { color: tone(R), jitter: 0.08, top: 'moss', topAmount: 0.45 }); }
    // floor of the basin: earth and moss now
    b.add(prism(rr(t.hx - 0.42, t.hz - 0.42, Math.max(0.3, t.r - 0.35)), 0.1, { bevel: 0.02 }), k === 0 ? 'limestone' : 'moss', { at: [0, t.y1 - 0.13, 0], color: k === 0 ? LIME_COOL : '#6f8242', top: 'moss', topAmount: 0.4 });
  });
}
/** ripples cut into the walls under each lip */
function friezes(b: Batch): void {
  const places: { at: V3; rot: number; scale: number }[] = []; TIERS.forEach((t, k) => { if (k === 3) return; const P = perimeter(t.hx, t.hz, t.r), n = Math.round(P.len / 2.3); for (let i = 0; i < n; i++) { const e = P.at((i + 0.5) * (P.len / n) + 0.1); if (e.nz < -0.5 || (Math.abs(e.x) < (k === 0 ? 3.1 : k === 1 ? 2.6 : k === 2 ? 1.6 : 0) && e.nz > 0.9)) continue; if (crack({ ...e, z: e.z + t.cz }, t.y1 - 0.9) > 0.25) continue; places.push({ at: [e.x + e.nx * 0.09, t.y1 - 1.3, e.z + t.cz + e.nz * 0.09], rot: Math.atan2(e.nx, e.nz), scale: 1.35 }); } });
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

/** the altar: a low bowl on a stem, right under the nose of the big face */
export const BOWL_Y = TIERS[0].y1 + 0.84;
function altar(b: Batch): void {
  const [lx, lz] = toLocal(LAMP.x, LAMP.z), y = TIERS[0].y1; b.at([lx, y, lz], 0, () => {
    b.add(prism(rr(0.78, 0.7, 0.2), 0.16, { bevel: 0.04 }), 'limestone', { color: LIME_COOL }); b.add(prism(rr(0.6, 0.54, 0.16), 0.16, { bevel: 0.04 }), 'limestone', { at: [0, 0.15, 0], color: LIME });
    b.add(lathe([[0, 0.3], [0.36, 0.3], [0.3, 0.4], [0.2, 0.5], [0.19, 0.5], [0.24, 0.52], [0.2, 0.56]], 20), 'limestone', { color: LIME }); b.add(lathe([[0.2, 0.5], [0.42, 0.55], [0.66, 0.68], [0.74, 0.82], [0.7, 0.87], [0.62, 0.84], [0.42, 0.74], [0, 0.7]], 28), 'brass', { color: '#c0924a', wear: 0.2 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; b.add(extrude(dropShape(0.13, 0.2, 8), 0.05, { bevel: 0.015 }), 'gold', { at: [Math.sin(a) * 0.62, 0.54, Math.cos(a) * 0.62], rot: [-0.5, a, 0] }); }
  });
  // the face is as tall as the wall and then some: it has to look over the flame. It holds its breath so as not to blow it out
  b.at([0, y, 2.0], 0, () => { b.add(box(4.3, 0.42, 1.2, { bevel: 0.07 }), 'limestone', { at: [0, 0.18, 0.1], color: '#bdb596', top: 'moss', topAmount: 0.29 }); b.at([0, 0.34, 0.1], 0, () => { b.within(new THREE.Matrix4().makeScale(1.7, 1.36, 1.1), () => b.add(face(132, 96), 'limestone', { color: '#d8ceb0', jitter: 0, top: 'moss', topAmount: 0.25 })); for (const s of [-1, 1]) { b.at([s * 1.78, 1.62, 0.15], [0, s * 0.35, 0], () => b.add(disc(0.62, 0.34, 28, 3), 'limestone', { color: '#d5cbad' })); b.at([s * 1.84, 0.62, 0.2], [0, s * 0.35, 0], () => b.add(extrude(dropShape(0.46, 0.78, 14), 0.24, { bevel: 0.05 }), 'limestone', { color: '#d5cbad' })); }
    [[1.86, 0.84, 0.36], [1.42, 0.66, 0.34], [0.96, 0.5, 0.32]].reduce((h, [w, d, k]) => { b.add(prism(rr(w, d, 0.22), k, { bevel: 0.07 }), 'limestone', { at: [0, h, -0.05], color: tone(b.rng), top: 'moss', topAmount: 0.43 }); return h + k - 0.01; }, 2.98); b.at([0, 3.02, 0.8], 0, () => ripple(b, 0.7, { rings: 2, depth: 0.09 })); }); });
  for (const s of [-1, 1]) { b.at([s * 2.9, y, 4.7], 0, () => marker(b, { h: 0.6 })); b.at([s * 5.6, y, 4.6], 0, () => marker(b, { h: 0.55, broken: s < 0 })); }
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
