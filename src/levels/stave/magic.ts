/**
 * What the sky islands added to the wood: a dragon's skull under moss, mushrooms with light in them, two carved guardians, seven stones and one that hovers, a wall of script, and will-o'-wisps round a stump.
 * Solid things go into the level's batch (no draw call of their own, except the stone that turns). Everything that glows is ONE mesh in the star crystal of view/hearth, and its `state.w` is how ready the bell is.
 */
import * as THREE from 'three';
import { Batch, ball, box, cyl, extrude, lathe, ring, sheet, stone, tube, type V2, type V3 } from '@/kit';
import { Crystals, GLYPHS, crystalMaterial } from '@/view/hearth';
import type { Engine } from '@/render/engine';
import { damp, smooth } from '@/core/math';
import { HONEY, TAR, TAR_DARK, TAR_WARM } from './carving';
import { CHURCH, ROPE, ground } from './land';
import { BEAR, CIRCLE, ELDER, OWL, RUNEWALL, SHROOMS, SKULL, WISPS } from './places';

const PI = Math.PI, TAU = PI * 2, MOSS = { top: 'moss' as const };
const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z];
const both = (b: Batch, c: Crystals, p: V3, yaw: number, f: () => void): void => { b.at(p, yaw, () => { c.at(p, f, [0, yaw, 0]); }); };
/** a sign cut into a face that looks along +Z */
const sign = (c: Crystals, n: number, x: number, y: number, z: number, s: number, t = 0, seed = -0.1): void => { c.stroke(GLYPHS[n % GLYPHS.length], s, s * 0.14, (u, v) => [x + u, y + v, z], t, seed); };
/** a ring of signs lying flat, read from outside. `fill`: they light up clockwise as the wonder gathers strength */
function dial(c: Crystals, r: number, y: number, n: number, s: number, fill: boolean, from = 0): void {
  for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU, X = Math.sin(a), Z = -Math.cos(a); c.stroke(GLYPHS[(i * 3 + 1) % GLYPHS.length], s, s * 0.15, (u, v) => [X * (r + v) - Z * u, y, Z * (r + v) + X * u], i / n, fill ? ((i + 0.6) / n) * 1.08 : -0.1); }
}
/** He flew in with a bad wing, lay down, and the wood has been kind to him. The moss is a hundred years deep and the children call him Grandfather */
function skull(b: Batch, c: Crystals): void {
  const R = b.rng, BONE = '#e6dcc6', OLD = '#cfc2ac', M = (k: number) => ({ ...MOSS, topAmount: k }); both(b, c, at(SKULL.x, SKULL.z, -0.1), SKULL.yaw, () => {
    const S = (w: number, h: number, d: number, p: V3, rot: V3 = [0, 0, 0], col = BONE, k = 0.45, round = 0.85): void => { b.add(stone(w, h, d, { rng: R, round, rough: 0.03, detail: 4, cuts: 2 }), 'bone', { at: p, rot, color: col, jitter: 0.03, ...M(k) }); };
    S(2.0, 1.5, 1.75, [0, 1.12, -0.75], [0, 0, 0], BONE, 0.8); S(1.5, 0.9, 1.3, [0, 1.3, 0.15], [0.24, 0, 0], BONE, 0.6);
    b.add(tube([[0, 1.0, 0.1], [0, 0.98, 0.9], [0, 0.82, 1.7], [0, 0.78, 2.3], [0, 0.74, 2.72], [0, 0.66, 2.95]], (t) => 0.66 - 0.44 * smooth(0, 0.62, t) * 0.62 + 0.13 * smooth(0.55, 0.85, t) - 0.34 * smooth(0.9, 1, t), { around: 14, seg: 18 }), 'bone', { scale: [1.14, 0.92, 1], color: BONE, ...M(0.45) });
    // a ridge down the snout that ends in a horn
    b.add(tube([[0, 1.72, -0.1], [0, 1.62, 0.7], [0, 1.28, 1.5], [0, 1.3, 2.1]], (t) => 0.17 - 0.03 * t, { around: 7 }), 'bone', { color: OLD, ...M(0.3) }); b.add(tube([[0, 1.15, 1.95], [0, 1.55, 2.2], [0, 1.95, 2.2], [0, 2.2, 2.0]], (t) => 0.19 * (1 - t) ** 0.8 + 0.015, { around: 8 }), 'bone', { color: '#a8927c' }); for (const [y, z, h] of [[1.9, -0.35, 0.5], [1.86, -0.85, 0.62], [1.72, -1.3, 0.5]]) b.add(extrude([[-0.2, -0.1], [0.24, -0.1], [-0.16, h]], 0.12, { bevel: 0.03 }), 'bone', { at: [0, y, z], rot: [0, PI / 2, 0], color: '#b7a48c', ...M(0.3) });
    for (const s of [1, -1]) {
      // the eye, its brow, the cheek that holds the jaw
      b.add(ball(0.38, 14), 'coal', { at: [s * 0.62, 1.22, 0.38], scale: [0.6, 0.78, 1.15], rot: [0.35, s * 0.42, 0], color: '#2a2338' }); b.add(tube([[s * 0.34, 1.34, 0.98], [s * 0.66, 1.62, 0.5], [s * 0.92, 1.78, -0.1], [s * 1.18, 2.0, -0.55]], (t) => 0.13 + 0.13 * Math.sin(t * PI * 0.8) - 0.1 * smooth(0.7, 1, t), { around: 8 }), 'bone', { color: BONE, ...M(0.6) }); b.add(tube([[s * 0.92, 1.0, -0.7], [s * 1.02, 0.82, 0.1], [s * 0.72, 0.8, 0.85]], (t) => 0.17 - 0.05 * t, { around: 7 }), 'bone', { color: OLD, ...M(0.3) });
      // horns with rings in them, swept back
      const H: V3[] = [[s * 0.62, 1.62, -0.95], [s * 1.02, 2.02, -1.4], [s * 1.5, 2.12, -1.95], [s * 1.86, 1.86, -2.5], [s * 1.95, 1.5, -2.8]]; b.add(tube(H, (t) => 0.25 * (1 - t) ** 0.8 + 0.02, { around: 10, seg: 16 }), 'bone', { color: '#a8927c', ...M(0.25) }); for (let i = 0; i < 6; i++) { const t = 0.08 + i * 0.11, q = t * 4, j = Math.floor(q), f = q - j, p = [0, 1, 2].map((k) => H[j][k] + (H[j + 1][k] - H[j][k]) * f) as V3; b.add(ball(0.265 * (1 - t) ** 0.8 + 0.03, 9, 0.28), 'bone', { at: p, rot: [0, s * -0.7, s * (1.0 - t)], color: '#8d7866' }); }
      b.add(tube([[s * 0.95, 1.3, -1.25], [s * 1.3, 1.34, -1.6], [s * 1.5, 1.2, -1.9]], (t) => 0.13 * (1 - t) + 0.015, { around: 7 }), 'bone', { color: '#a8927c' });
      // the upper teeth stand in the edge of the jaw: a ridge of gum-bone over their roots, each in a socket of its own
      const edge = (t: number): V3 => [s * (0.585 - 0.17 * t), 0.66 - 0.05 * t, 0.68 + t * 1.95]; b.add(tube([edge(-0.06), edge(0.2), edge(0.5), edge(0.8), edge(1.06)], (t) => 0.135 - 0.03 * t, { around: 8 }), 'bone', { color: OLD, ...M(0.15) });
      for (let i = 0; i < 7; i++) { const t = i / 6, [x, y, z] = edge(t), h = i === 5 ? 0.66 : 0.30 + 0.14 * (i % 2) + 0.05 * t; b.add(ball(0.118, 8, 0.7), 'bone', { at: [x * 1.02, y - 0.09, z], color: OLD }); b.add(tube([[x * 0.98, y + 0.04, z], [x * 1.05, y - h * 0.45, z + 0.03], [x * 1.0, y - h, z - 0.06]], (u) => 0.10 * (1 - u) ** 0.8 + 0.006, { around: 6, smooth: false }), 'bone', { color: '#f2e9d4' }); }
      b.add(extrude([[-0.19, -0.02], [-0.04, 0.07], [0.15, 0.05], [0.2, -0.03], [0.02, -0.07]], 0.1, { bevel: 0.012 }), 'matte', { at: [s * 0.395, 0.98, 2.42], rot: [0.1, s * (PI / 2 + 0.22), s * 0.18], color: '#1d1826' }); /* a slit, and no glint in it: one eye is enough */ b.add(tube([[s * 0.24, 1.07, 2.14], [s * 0.37, 1.09, 2.36], [s * 0.30, 0.99, 2.66]], (t) => 0.055 + 0.03 * Math.sin(t * PI), { around: 6 }), 'bone', { color: OLD, ...M(0.2) });
      // the lower jaw has sunk
      b.add(tube([[s * 1.0, 0.5, -0.75], [s * 0.96, 0.18, 0.1], [s * 0.72, 0.1, 1.2], [s * 0.34, 0.14, 2.3]], (t) => 0.22 - 0.07 * t, { around: 8 }), 'bone', { color: OLD, ...M(0.7) }); for (let i = 0; i < 4; i++) { const t = i / 3, z = 0.6 + t * 1.5, x = s * (0.82 - 0.36 * t); b.add(tube([[x * 0.97, 0.10, z], [x, 0.3, z + 0.02], [x * 0.97, 0.44, z - 0.04]], (u) => 0.095 * (1 - u) ** 0.8 + 0.006, { around: 5, smooth: false }), 'bone', { color: '#f6efdc' }); }
    }
    for (const [x, y, z, k] of [[0.05, 0.5, -1.85, 1], [0.3, 0.28, -2.55, 0.85], [0.75, 0.08, -3.1, 0.7]]) { S(0.95 * k, 0.8 * k, 0.6 * k, [x, y, z], [0, 0.3, 0], OLD, 0.9); S(0.2 * k, 0.55 * k, 0.3 * k, [x, y + 0.5 * k, z], [-0.3, 0.3, 0], BONE, 0.5); }
    // he sees green now: crystal grows where the eye was, and one on the brow
    for (const [x, y, z, h, r, rz, rx] of [[0.74, 1.22, 0.42, 0.62, 0.13, -1.15, 0.5], [0.7, 1.08, 0.5, 0.42, 0.09, -1.5, 0.7], [0.72, 1.4, 0.36, 0.44, 0.09, -0.7, 0.35], [-0.74, 1.22, 0.42, 0.3, 0.08, 1.2, 0.5]]) c.at([x, y, z], () => c.gem({ up: h, down: 0.06, r, n: 5 }), [rx, 0, rz]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; b.add(stone(R.range(0.4, 0.7), 0.35, R.range(0.35, 0.6), { rng: R, round: 0.6 }), 'rock', { at: [Math.sin(a) * 1.5, 0.08, Math.cos(a) * 1.7 - 0.2], rot: a, color: '#8b8c94', ...M(0.8) }); }
  });
}

/** Mushrooms that keep the daylight. One can read under the big one, and somebody has made herself a seat */
function shrooms(b: Batch): void {
  const R = b.rng, CAP = ['#3fa79a', '#56b9a0', '#2f8f9a'], list: [number, number, number, number][] = [[0, 0, 1.85, 0.66], [0.95, 0.35, 1.2, 0.5], [-0.85, 0.45, 1.0, 0.44], [0.3, 1.0, 0.62, 0.32], [-0.35, -0.8, 1.35, 0.46], [1.15, -0.55, 0.72, 0.34], [-1.25, -0.25, 0.5, 0.25], [-0.55, 1.1, 0.4, 0.2]];
  list.forEach(([x, z, h, r], i) => b.at(at(SHROOMS.x + x, SHROOMS.z + z), [R.range(-0.09, 0.09), i, x * 0.07], () => {
    b.add(lathe([[0, -0.1], [r * 0.34, -0.1], [r * 0.27, h * 0.15], [r * 0.17, h * 0.55], [r * 0.2, h * 0.86], [0, h * 0.9]], 12, { bevel: 0 }), 'felt', { color: '#e9e4d2' }); b.add(lathe([[r * 0.18, h * 0.66], [r * 0.34, h * 0.60], [r * 0.38, h * 0.57], [r * 0.19, h * 0.70]], 14, { bevel: 0 }), 'felt', { color: '#fff6e2' });
    b.add(lathe([[r * 0.16, h * 0.86], [r * 0.6, h * 0.80], [r * 0.95, h * 0.76]], 22, { bevel: 0 }), ['glow', { emissive: 2.3, night: 0.66, flicker: 0.04 }], { color: '#5ff0d8' });
    b.add(lathe([[r * 0.95, h * 0.755], [r, h * 0.77], [r * 0.98, h * 0.77 + r * 0.16], [r * 0.8, h * 0.77 + r * 0.44], [r * 0.45, h * 0.77 + r * 0.64], [0, h * 0.77 + r * 0.70]], 22, { bevel: 0.006, crease: 60, shape: (a, t) => 1 + 0.03 * Math.sin(a * 3 + i) * (1 - t) }), 'felt', { color: CAP[i % 3] });
    const P: V2[] = [[0.98, 0.16], [0.8, 0.44], [0.45, 0.64], [0, 0.7]]; for (let k = 0; k < 7; k++) { const a = k * 2.4, t = ((k + 0.7) / 7) * 2.9, j = Math.min(2, Math.floor(t)), f = t - j, q = P[j][0] + (P[j + 1][0] - P[j][0]) * f, y = P[j][1] + (P[j + 1][1] - P[j][1]) * f, s = r * (0.17 - 0.06 * (k % 3) * 0.6); b.add(ball(s, 8, 0.35), ['glow', { emissive: 1.5, night: 0.7, flicker: 0 }], { at: [Math.sin(a) * q * r, h * 0.77 + y * r, Math.cos(a) * q * r], rot: [Math.cos(a) * q * 0.95, 0, -Math.sin(a) * q * 0.95], color: '#d8fff0' }); }
  }));
  b.light(at(SHROOMS.x + 0.2, SHROOMS.z + 0.9, 0.75), { color: '#3fe0cc', intensity: 7.5, radius: 5, night: 1, flicker: 0.03, priority: 1.2 }); // the light they spill on the moss at night
  b.at(at(SHROOMS.x + 1.75, SHROOMS.z + 0.75), 0.4, () => b.add(lathe([[0, 0], [0.3, 0], [0.27, 0.1], [0.3, 0.3], [0.33, 0.36], [0, 0.4]], 14, { bevel: 0.02 }), 'bark', { color: '#8a6f5c', ...MOSS, topAmount: 0.5 }));
}

/** Posts of tarred pine. One looks after the dead, one after the bell. Gold eyes: they see best at night */
function guardian(b: Batch, c: Crystals, p: V3, yaw: number, owl: boolean): void {
  const R = b.rng, EYE: [string, object] = ['glow', { emissive: 2.4, night: 0.8, flicker: 0.05 }]; both(b, c, p, yaw, () => {
    const T = (pts: V3[], r: number | ((t: number) => number), color = TAR_WARM, around = 8): void => { b.add(tube(pts, r, { around }), 'wood.tar', { color, wear: 0.08 }); };
    b.add(lathe([[0, -0.3], [0.44, -0.3], [0.42, 0.5], [0.38, 1.3], [0.41, 2.2], [0.46, 2.9], [0.4, 3.35], [0, 3.4]], 16, { bevel: 0.01 }), 'wood.tar', { color: TAR, wear: 0.06 }); for (const [y, r] of [[0.42, 0.44], [0.62, 0.435], [1.5, 0.41]]) b.add(ring(r, 0.045, 22, 6), 'wood.tar', { at: [0, y, 0], color: HONEY, wear: 0.15 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.add(box(0.2, 0.2, 0.04, { bevel: 0.012 }), 'wood.tar', { at: [Math.sin(a) * 0.405, 1.05, Math.cos(a) * 0.405], rot: [0, a, PI / 4], color: i % 2 ? HONEY : TAR_WARM, wear: 0.1 }); }
    for (let i = 0; i < 5; i++) { const a = i * 1.26; b.add(stone(0.46, 0.36, 0.4, { rng: R, round: 0.6 }), 'granite', { at: [Math.sin(a) * 0.56, 0.02, Math.cos(a) * 0.56], rot: a, color: '#8d8b92', ...MOSS, topAmount: 0.7 }); }
    // what he holds: a round shield with a sign
    b.at([0, 2.02, 0.45], [-0.06, 0, 0], () => { b.add(lathe([[0, 0.09], [0.2, 0.07], [0.33, 0.02], [0.33, -0.05], [0, -0.05]], 20, { bevel: 0.01 }).rot(PI / 2, 0, 0), 'wood.paint', { color: owl ? '#2f5f6e' : '#8a3a34' }); b.add(ring(0.33, 0.032, 22, 6).rot(PI / 2, 0, 0), 'gold'); }); sign(c, owl ? 6 : 2, 0, 2.02, 0.57, 0.42);
    if (owl) {
      for (const s of [1, -1]) for (let k = 0; k < 5; k++) b.add(extrude([[-0.11, 0.2], [0.11, 0.2], [0.12, -0.12], [0, -0.3], [-0.12, -0.12]], 0.05, { bevel: 0.015 }), 'wood.tar', { at: [s * (0.47 - 0.01 * k), 2.86 - k * 0.24, 0.14 - 0.03 * k], rot: [0, s * 1.15, -s * 0.06], color: k % 2 ? TAR_WARM : HONEY, wear: 0.1 });
      b.add(lathe([[0.3, 3.0], [0.52, 3.22], [0.58, 3.55], [0.5, 3.9], [0.28, 4.1], [0, 4.16]], 18, { bevel: 0 }), 'wood.tar', { color: TAR_WARM, wear: 0.06 }); for (const s of [1, -1]) { b.at([s * 0.235, 3.58, 0.47], [-0.05, s * 0.3, 0], () => { b.add(lathe([[0, 0.05], [0.16, 0.07], [0.27, 0.03], [0.28, -0.05], [0, -0.05]], 18, { bevel: 0 }).rot(PI / 2, 0, 0), 'wood.tar', { color: HONEY, wear: 0.15 }); b.add(ring(0.27, 0.025, 20, 5).rot(PI / 2, 0, 0), 'gold'); b.add(ball(0.12, 12, 0.5).rot(PI / 2, 0, 0), EYE, { at: [0, 0, 0.07], color: '#ffc23a' }); b.add(ball(0.05, 8, 0.5).rot(PI / 2, 0, 0), 'coal', { at: [0, 0, 0.13] }); }); T([[s * 0.28, 3.95, 0.14], [s * 0.42, 4.25, 0.1], [s * 0.5, 4.48, 0.02]], (t) => 0.12 * (1 - t) + 0.012, TAR); }
      b.add(tube([[0, 3.56, 0.52], [0, 3.42, 0.7], [0, 3.24, 0.66]], (t) => 0.1 * (1 - t) + 0.012, { around: 7 }), 'gold'); for (const s of [1, -1]) for (let k = 0; k < 3; k++) T([[s * (0.1 + k * 0.07), 1.72, 0.4], [s * (0.1 + k * 0.07), 1.68, 0.56], [s * (0.1 + k * 0.07), 1.58, 0.57]], 0.032, '#d8b878', 5);
    } else {
      b.add(stone(1.06, 0.95, 0.95, { rng: R, round: 0.9, rough: 0.02, detail: 4, cuts: 0 }), 'wood.tar', { at: [0, 3.62, 0.04], color: TAR_WARM, wear: 0.06 }); b.add(tube([[0, 3.5, 0.35], [0, 3.46, 0.62], [0, 3.42, 0.86]], (t) => 0.27 - 0.08 * t, { around: 12 }), 'wood.tar', { color: HONEY, wear: 0.15 }); b.add(ball(0.11, 9, 0.75), 'coal', { at: [0, 3.55, 0.94] }); b.add(tube([[-0.19, 3.3, 0.74], [0, 3.25, 0.88], [0.19, 3.3, 0.74]], 0.025, { around: 5 }), 'coal');
      for (const s of [1, -1]) { b.add(lathe([[0, 0.1], [0.14, 0.08], [0.2, 0], [0.14, -0.06], [0, -0.06]], 14, { bevel: 0 }).rot(PI / 2, 0, 0), 'wood.tar', { at: [s * 0.4, 4.02, 0.0], color: TAR_WARM, wear: 0.06 }); b.add(ball(0.1, 9, 0.4).rot(PI / 2, 0, 0), 'wood.tar', { at: [s * 0.4, 4.01, 0.07], color: HONEY }); b.add(ball(0.075, 10), EYE, { at: [s * 0.24, 3.72, 0.44], color: '#ffc23a' }); T([[s * 0.12, 3.92, 0.44], [s * 0.3, 3.88, 0.43], [s * 0.42, 3.76, 0.34]], 0.055, TAR_DARK, 6); b.add(tube([[s * 0.1, 3.3, 0.84], [s * 0.1, 3.16, 0.85]], (t) => 0.035 * (1 - t) + 0.004, { around: 5, smooth: false }), 'bone', { color: '#f6efdc' });
        T([[s * 0.42, 2.95, 0.05], [s * 0.6, 2.5, 0.24], [s * 0.4, 2.1, 0.5]], (t) => 0.17 - 0.03 * t); for (let k = 0; k < 3; k++) b.add(tube([[s * (0.42 - k * 0.07), 2.14 - k * 0.05, 0.58], [s * (0.34 - k * 0.07), 2.06 - k * 0.05, 0.64]], (t) => 0.035 * (1 - t) + 0.005, { around: 5, smooth: false }), 'bone', { color: '#e9dcc0' }); }
    }
  });
}

/** Seven stones. They were eight, but the eighth took it up with the sky */
function circle(b: Batch, c: Crystals): void {
  const R = b.rng, { x, z, r } = CIRCLE; for (let i = 0; i < 7; i++) { const a = 0.22 + (i / 7) * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, h = [0.85, 1.35, 1.1, 1.6, 1.45, 1.15, 1.3][i], w = [0.62, 0.66, 0.58, 0.72, 0.66, 0.6, 0.64][i], yaw = a + (Math.cos(a) < 0 ? PI : 0); both(b, c, at(px, pz), yaw, () => { const k = (): number => R.range(-0.05, 0.05); b.add(extrude([[-w * 0.5, -0.3], [w * 0.5, -0.3], [w * 0.54 + k(), h * 0.5], [w * 0.34 + k(), h * 0.92], [k(), h], [-w * 0.36 + k(), h * 0.9], [-w * 0.53 + k(), h * 0.45]], 0.4, { bevel: 0.09, grain: 'y' }), 'granite', { rot: [R.range(-0.07, 0.07), 0, R.range(-0.06, 0.06)], color: '#8f9098', ...MOSS, topAmount: 0.75 }); if (h > 0.9) sign(c, i * 3 + 1, 0, h * 0.55, 0.235, 0.34, i / 7); b.add(stone(0.5, 0.3, 0.42, { rng: R, round: 0.7 }), 'granite', { at: [w * 0.5, 0.03, 0.2], rot: i, color: '#85868e', ...MOSS, topAmount: 0.8 }); }); }
  const y0 = ground(x, z) + 1.78; b.node('capstone', [x, y0, z], 0.4, (q) => { q.add(lathe([[0, -0.3], [0.5, -0.26], [0.92, -0.08], [1.0, 0.06], [0.86, 0.22], [0, 0.3]], 11, { bevel: 0.05, crease: 20, shape: (a) => 1 + 0.07 * Math.sin(a * 2 + 1) + 0.05 * Math.sin(a * 5) }), 'granite', { color: '#9a9aa4', top: 'moss', topAmount: 0.9 }); q.add(ring(1.0, 0.04, 30, 5), 'gold', { at: [0, 0.0, 0] }); for (const [u, v, w, k] of [[0.5, -0.5, 0.2, 0.2], [-0.36, -0.62, 0.3, 0.15], [0.05, -0.55, -0.45, 0.17]]) q.add(stone(k, k * 1.3, k, { rng: q.rng, round: 0.3 }), 'granite', { at: [u, v, w], color: '#84858e' }); }, (o, t) => { o.position.y = y0 + 0.09 * Math.sin(t * 0.7); o.rotation.y = 0.4 + t * 0.12; o.rotation.x = 0.05 * Math.sin(t * 0.5); });
  c.at([x, ground(x, z) + 0.07, z], () => { c.ring(1.18, 0.06, 0, { seg: 44 }); dial(c, 0.86, 0, 7, 0.36, false); c.ring(0.55, 0.045, 0, { seg: 30, t: 0.4 }); });
}

/** The wall of script. Nobody can read all of it. What they can read is a recipe */
function wall(b: Batch, c: Crystals): void {
  const R = b.rng; both(b, c, at(RUNEWALL.x, RUNEWALL.z), 0.12, () => {
    const P: V2[] = [[-1.3, -0.4], [1.3, -0.4], [1.34, 0.9], [1.22, 1.9], [1.02, 2.7], [0.5, 3.16], [-0.1, 3.05], [-0.72, 2.6], [-1.16, 1.7], [-1.36, 0.8]]; b.add(extrude(P, 0.62, { bevel: 0.13, grain: 'y' }), 'granite', { color: '#858892', ...MOSS, topAmount: 0.85 }); b.add(extrude(P.map(([x, y]): V2 => [x * 0.84, Math.max(-0.1, y * 0.89 + 0.1)]), 0.67, { bevel: 0.02, grain: 'y' }), 'granite', { color: '#6f7488', jitter: 0.02 });
    // a serpent round the edge, biting its own tail
    const S: V3[] = Array.from({ length: 25 }, (_, i): V3 => { const a = 0.35 + (i / 24) * TAU * 0.95, w = 0.05 * Math.sin(i * 1.9); return [Math.sin(a) * (0.9 + w) + 0.02, 1.42 + Math.cos(a) * (1.22 + w), 0.35]; }); b.add(tube(S, (t) => 0.1 * (1 - 0.75 * t) + 0.01, { around: 7, seg: 60 }), 'granite', { color: '#a9b0b8' }); b.add(ball(0.15, 9, 0.7), 'granite', { at: [S[0][0], S[0][1], 0.38], scale: [1.3, 1, 1], color: '#a9b0b8' });
    const G = [[0, 2.14, 0.5, 3], [-0.36, 1.66, 0.38, 1], [0.05, 1.62, 0.38, 7], [0.44, 1.66, 0.38, 5], [-0.4, 1.18, 0.38, 4], [0.02, 1.14, 0.38, 9], [0.43, 1.18, 0.38, 2], [-0.24, 0.7, 0.36, 8], [0.22, 0.7, 0.36, 6]]; G.forEach(([x, y, s, n], i) => sign(c, n, x, y, 0.36, s, i / 9));
    for (let i = 0; i < 7; i++) b.add(stone(R.range(0.4, 0.7), R.range(0.3, 0.5), R.range(0.35, 0.5), { rng: R, round: 0.6 }), 'granite', { at: [-1.5 + i * 0.5, 0.04, 0.5 + R.range(-0.1, 0.15)], rot: i, color: '#8b8c94', ...MOSS, topAmount: 0.8 });
  });
}

/** A stump with visitors */
function wisps(b: Batch, c: Crystals): void {
  const r = 0.55, h = 0.62, K = '#7f6c5e'; b.at(at(WISPS.x, WISPS.z), 0.3, () => { b.add(lathe([[r * 1.5, -0.12], [r * 1.16, h * 0.25], [r, h * 0.7], [r * 0.98, h], [r * 0.8, h], [r * 0.7, h * 0.8], [0, h * 0.74]], 20, { shape: (a) => 1 + 0.08 * Math.sin(a * 5) + 0.05 * Math.sin(a * 9 + 1) }), 'bark.dark', { color: K, ...MOSS, topAmount: 0.5 }); b.add(cyl(r * 0.76, r * 0.76, 0.05, 18), ['glow', { emissive: 1.3, night: 1, flicker: 0.05 }], { at: [0, h * 0.78, 0], color: '#2f9a78' }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; b.add(tube([[Math.cos(a) * r * 0.9, h * 0.34, Math.sin(a) * r * 0.9], [Math.cos(a) * r * 1.6, 0.08, Math.sin(a) * r * 1.6], [Math.cos(a) * r * 2.1, -0.12, Math.sin(a) * r * 2.1]], (t) => r * 0.24 * (1 - 0.7 * t), { around: 6 }), 'bark.dark', { color: K, ...MOSS, topAmount: 0.6 }); } });
  // four lights that go round it: a round head, and behind it a tail of sparks that gets thinner. All on one path, so the tail follows the bend
  for (let i = 0; i < 4; i++) { const way = i % 2 ? 1 : -1, R0 = 0.62 + 0.2 * (i % 2), sp = way > 0 ? 0.7 : 0.85; for (let k = 0; k < 7; k++) { const q = 1 - k / 7.5, h = (k ? 0.125 : 0.2) * q; c.orbit({ r: R0 + 0.02 * k, a: i * 1.57 - way * (k ? 0.14 + 0.19 * k : 0), y: 0.16 + 0.24 * (i % 3) + 0.03 * k, speed: way * sp, bob: 0.16, spin: k ? 2 : 0.5 }, () => c.gem({ up: h * 1.15, down: h * 0.95, r: h * (k ? 0.62 : 0.86), n: k ? 5 : 8, belt: 0, t0: k ? 0.25 : 0, t1: k ? 0.7 : 0.35 })); } }
}

/** The house in the old pine: a round door between the roots, a window, and a rope of straw with lights of paper */
function elder(b: Batch): void {
  const p = at(ELDER.x, ELDER.z), R = b.rng, yaw = 0.3; b.at(p, yaw, () => {
    const z = 1.62; b.add(lathe([[0, 0.02], [0.66, 0.02], [0.66, -0.24], [0, -0.24]], 22, { bevel: 0.01 }).rot(PI / 2, 0, 0), 'wood.dark', { at: [0, 0.86, z], scale: [1, 1.16, 1], color: '#33261f' }); b.add(ring(0.66, 0.1, 24, 7).rot(PI / 2, 0, 0), 'bark', { at: [0, 0.86, z + 0.02], scale: [1, 1.16, 1], color: '#a98a6c' }); for (let k = 0; k < 4; k++) b.add(box(0.27, [1.1, 1.34, 1.34, 1.1][k], 0.06, { grain: 'y', bevel: 0.02 }), 'wood.paint.worn', { at: [-0.42 + k * 0.28, 0.84, z + 0.05], color: '#b4533c' }); for (const y of [0.55, 1.16]) b.add(box(0.86, 0.06, 0.03), 'iron', { at: [0, y, z + 0.1] }); b.add(ball(0.055, 8), 'gold', { at: [0.3, 0.86, z + 0.14] }); b.add(lathe([[0, 0], [0.13, 0], [0.13, 0.03], [0, 0.03]], 12, { bevel: 0 }).rot(PI / 2, 0, 0), ['glow', { emissive: 2.4, night: 0.85 }], { at: [0, 1.2, z + 0.09], color: '#ffc46a' });
    for (const [x, y, zz, w] of [[0.72, 2.55, 1.02, 0.26], [-0.62, 3.5, 0.92, 0.2]]) { const a = Math.atan2(x, zz); b.at([x, y, zz], a, () => { b.add(lathe([[0, 0], [w, 0], [w, 0.04], [0, 0.04]], 16, { bevel: 0 }).rot(PI / 2, 0, 0), ['glow', { emissive: 2.2, night: 0.85 }], { color: '#ffc46a' }); b.add(ring(w, 0.055, 18, 6).rot(PI / 2, 0, 0), 'bark', { at: [0, 0, 0.04], color: '#a98a6c' }); for (const q of [0, PI / 2]) b.add(box(w * 2, 0.035, 0.03), 'wood.dark', { at: [0, 0, 0.05], rot: [0, 0, q] }); }); }
    for (let i = 0; i < 3; i++) b.add(stone(1.2 - i * 0.1, 0.2, 0.5, { rng: R, round: 0.4 }), 'granite', { at: [0, -0.02 - i * 0.1, z + 0.5 + i * 0.42], rot: R.range(-0.1, 0.1), color: '#94949c', ...MOSS, topAmount: 0.3 });
  });
  // the straw rope goes round all three trunks; paper lights and strips hang from it
  const N = 22, rr = 1.3, y = (a: number): number => p[1] + 2.05 + 0.1 * Math.sin(a * 3), P = (a: number, d = 0, dy = 0): V3 => { const r = rr + d + 0.1 * Math.cos(3 * (a - 1.5)); return [p[0] + Math.sin(a) * r, y(a) + dy, p[2] + Math.cos(a) * r]; }; b.add(tube(Array.from({ length: N + 1 }, (_, i) => P((i / N) * TAU)), 0.12, { around: 7, rope: true }), 'straw', { color: '#e2bd62' });
  for (let i = 0; i < 9; i++) { const a = -1.35 + i * 0.34; if (i % 2) b.add(sheet(2, 5, (u, v) => { const q = P(a, 0.14, -0.1 - v * 0.46), w = (u - 0.5) * 0.16 + (v * 5 % 2 > 1 ? 0.05 : -0.03); return [q[0] + Math.cos(a) * w, q[1], q[2] - Math.sin(a) * w]; }, { thick: 0.008, sway: (_u, v) => [0.03, 0, 0.08, v] }), 'silk', { color: '#fff6e2' }); else { const q = P(a, 0.17, -0.34); b.add(lathe([[0.04, 0.2], [0.13, 0.15], [0.165, 0.02], [0.13, -0.13], [0.04, -0.18]], 12, { bevel: 0 }), 'glow.paper', { at: q, color: '#ffca7a' }); for (const d of [0.2, -0.19]) b.add(cyl(0.055, 0.055, 0.03, 8), 'coal', { at: [q[0], q[1] + d, q[2]] }); } }
}

/** Where one stands to ring: the stone has signs that fill as the bell gathers its breath */
function summons(b: Batch, c: Crystals): void { const { x, z } = ROPE, y = ground(x, z); b.at([x, y, z + 0.1], 0, () => { b.add(lathe([[0, -0.3], [1.1, -0.3], [1.1, 0.08], [1.04, 0.13], [0, 0.13]], 30, { bevel: 0.02 }), 'granite', { color: '#8f9098', jitter: 0.02 }); b.add(lathe([[0.5, 0.13], [0.98, 0.13], [0.98, 0.145], [0.5, 0.145]], 30, { bevel: 0 }), 'granite', { color: '#5c6078' }); for (const r of [1.0, 0.48]) b.add(ring(r, 0.022, 36, 5), 'gold', { at: [0, 0.14, 0] }); for (let i = 0; i < 6; i++) b.add(stone(0.42, 0.24, 0.36, { rng: b.rng, round: 0.7 }), 'granite', { at: [Math.sin(i * 1.05) * 1.2, 0.0, Math.cos(i * 1.05) * 1.2], rot: i, color: '#85868e', ...MOSS, topAmount: 0.8 }); }); c.at([x, y + 0.165, z + 0.1], () => dial(c, 0.74, 0, 10, 0.34, true, 0.2)); }

/** The dragons' answer: a ring of gold that runs out over the wood from the roof. One unit wide here, forty when it is gone */
class Answer {
  readonly mesh: THREE.Mesh; private m = crystalMaterial(1, 0); private k = 9;
  constructor() {
    const c = new Crystals(); for (const [r, w] of [[0.99, 0.011], [0.945, 0.0045], [0.8, 0.003]]) c.ring(r, w, 0, { seg: 120, t: 1 - r }); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, X = Math.sin(a), Z = -Math.cos(a), r = 0.862; c.stroke(GLYPHS[(i * 3) % GLYPHS.length], 0.062, 0.0065, (u, v) => [X * (r + v) - Z * u, 0, Z * (r + v) + X * u], i / 28, -0.1); }
    const T = this.m.tint; for (const [i, h] of ['#fffef4', '#fff4cc', '#ffe08a', '#ffce5c'].entries()) T.c[i].set(h); T.hot = 1.55; this.m.material.uniforms.uHot.value = 1.55; this.mesh = new THREE.Mesh(c.build(), this.m.material); this.mesh.name = 'dragon answer'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.position.set(CHURCH.x, CHURCH.y + 4.2, CHURCH.z);
  }
  go(): void { this.k = 0; }
  update(engine: Engine, dt: number): void { if (this.k > 1) { this.mesh.visible = false; return; } this.k += dt / 0.95; const k = Math.min(1, this.k), r = 41 * (1 - (1 - k) ** 1.6); this.mesh.visible = k < 1; this.mesh.scale.set(Math.max(0.01, r), 1, Math.max(0.01, r)); this.mesh.position.y = CHURCH.y + 4.2 - 2.4 * k; this.m.tick(engine, dt); }
  dispose(): void { this.mesh.geometry.dispose(); this.m.material.dispose(); }
}

const GREEN = new THREE.Color('#4fe29a'), HOT = new THREE.Color('#eafff2');
/** Everything of this file */
export class Magic {
  readonly group = new THREE.Group(); private mesh: THREE.Mesh; private answer = new Answer(); private was = 'idle'; private m = crystalMaterial(1, 0.5); private ready = 1; private cool = 0;
  /** 0..1: how far the dragons have lifted their heads */
  open = 0;
  constructor(b: Batch, private cd: number) {
    const c = new Crystals(); skull(b, c); shrooms(b); guardian(b, c, at(BEAR.x, BEAR.z), 0.1, false); guardian(b, c, at(OWL.x, OWL.z), -0.2, true); circle(b, c); wall(b, c); wisps(b, c); elder(b); summons(b, c);
    const T = this.m.tint; T.c[0].set('#f4fff6'); T.c[1].set('#b8ffd2'); T.c[2].copy(GREEN); T.c[3].set('#1f9a78'); T.light.set('#6dffb4'); T.hot = 1.3; this.m.material.uniforms.uHot.value = 1.3; this.m.heart.set(WISPS.x, ground(WISPS.x, WISPS.z) + 0.85, WISPS.z);
    this.mesh = new THREE.Mesh(c.build(), this.m.material); this.mesh.name = 'star script'; this.mesh.frustumCulled = false; this.group.add(this.mesh, this.answer.mesh);
  }
  /** phase of the wonder; `p` 0..1 while idle = how ready it is, if the game tells us, otherwise it is counted here */
  update(engine: Engine, dt: number, phase: 'warn' | 'active' | 'idle', p: number): void {
    if (phase === 'active' && this.was !== 'active') this.answer.go(); this.was = phase; this.answer.update(engine, dt); const busy = phase !== 'idle'; if (phase === 'active') this.cool = this.cd; else if (!busy) this.cool = Math.max(0, this.cool - dt); const want = busy ? (phase === 'warn' ? 1 : 1 - Math.max(0, p)) : p >= 0 ? p : 1 - this.cool / this.cd; this.ready = damp(this.ready, want, 6, dt);
    this.open = damp(this.open, busy ? 1 : 0, busy ? 6 : 1.4, dt); const m = this.m; m.state.w = this.ready; m.tint.c[2].copy(GREEN).lerp(HOT, 0.8 * this.open); m.move.y += dt * (1 + 5 * this.open); m.tick(engine, dt);
  }
  dispose(): void { this.mesh.geometry.dispose(); this.m.material.dispose(); this.answer.dispose(); }
}
