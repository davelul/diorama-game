/**
 * What the sky islands added to the hill: a giant asleep under moss, harps the wind plays, a knight of straw, stones with the star script, kites, a shrine with a captured wind, and old millstones that never came down again.
 * Solid things go into the level's batch (no draw call of their own, except what breathes or turns). Everything that glows is ONE mesh in the star crystal of view/hearth, and its `state.w` is how ready the wonder is.
 */
import * as THREE from 'three';
import { Batch, ball, beam, box, extrude, lathe, log, mixc, ring, rope, sheet, stone, tube, type V2, type V3 } from '@/kit';
import { Crystals, GLYPHS, crystalMaterial } from '@/view/hearth';
import type { Engine } from '@/render/engine';
import { damp, smooth } from '@/core/math';
import { GIANT, HARP, KITES, KNIGHT, MAST, RING, RUNE, WINDSHRINE } from './places';
import { MILL, P as ROADS, PLACES as Q, ground } from './land';

const PI = Math.PI, TAU = PI * 2;
export const INDIGO = '#3b4a9c', GOLDEN = '#e9b64e', TEAL = '#3f8a96', ROSE = '#c8484a', PALE = '#d8cfc8';
const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z];
/** middle of the floating millstones over the cap */
export const STACK: V3 = [MILL.x - 0.15, 17.3, MILL.z - 0.4];
const bothAt = (b: Batch, c: Crystals, p: V3, yaw: number, f: () => void): void => { b.at(p, yaw, () => { c.at(p, f, [0, yaw, 0]); }); };
/** a sign cut into a face that looks along +Z, at height y */
const sign = (c: Crystals, n: number, x: number, y: number, z: number, s: number, t = 0, seed = -0.1): void => { c.stroke(GLYPHS[n % GLYPHS.length], s, s * 0.14, (u, v) => [x + u, y + v, z], t, seed); };
/** a ring of signs lying flat, read from outside. `fill`: they light up clockwise as the wonder gathers strength */
function dial(c: Crystals, r: number, y: number, n: number, s: number, fill: boolean, from = 0): void {
  for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU, X = Math.sin(a), Z = -Math.cos(a); c.stroke(GLYPHS[(i * 3 + 1) % GLYPHS.length], s, s * 0.15, (u, v) => [X * (r + v) - Z * u, y, Z * (r + v) + X * u], i / n, fill ? ((i + 0.6) / n) * 1.08 : -0.1); }
}

/** a menhir: flat in front, where the script is, rough behind */
function menhir(b: Batch, c: Crystals, p: V3, yaw: number, w: number, h: number, signs: number[], o: { d?: number; color?: string; lean?: number } = {}): void {
  const R = b.rng, d = o.d ?? 0.55, k = (): number => R.range(-0.05, 0.05) * w; bothAt(b, c, p, yaw, () => {
    const P: V2[] = [[-w * 0.52, -0.4], [w * 0.52, -0.4], [w * 0.54 + k(), h * 0.3], [w * 0.50 + k(), h * 0.66], [w * 0.36 + k(), h * 0.90], [w * 0.10 + k(), h], [-w * 0.22 + k(), h * 0.95], [-w * 0.44 + k(), h * 0.78], [-w * 0.53 + k(), h * 0.4]];
    b.add(extrude(P, d, { bevel: 0.09, grain: 'y' }), 'rock', { color: o.color ?? '#a79fae', top: 'moss', topAmount: 0.75, jitter: 0.04 }); b.add(extrude(P.map(([x, y]): V2 => [x * 0.76, Math.max(-0.2, y * 0.86 + 0.04)]), d + 0.03, { bevel: 0.02, grain: 'y' }), 'rock', { color: '#8d86a0', jitter: 0.02 });
    const n = signs.length, s = Math.min(w * 0.62, (h * 0.74) / n); signs.forEach((g, i) => sign(c, g, 0, h * 0.13 + (h * 0.72 * (n - i - 0.5)) / n, d / 2 + 0.03, s * 0.86, 0.1 + i * 0.12));
    for (let i = 0; i < 5; i++) { const a = R.range(-0.9, 0.9) + (i % 2) * PI; b.add(stone(R.range(0.25, 0.5), R.range(0.2, 0.36), R.range(0.25, 0.45), { rng: R, round: 0.5 }), 'rock', { at: [Math.sin(a) * w * 0.66, 0.05, Math.cos(a) * (d * 0.7 + 0.12)], rot: R.next() * 6, color: '#9c94a4', top: 'moss', topAmount: 0.7 }); }
  });
}

/** his head in the frame of the body, and how far it is turned and laid back */
const HEAD = { x: -2.9, y: 0.16, z: 0.45, turn: -0.66, up: -0.5 };
/** The sleeper. Hip, belly, shoulder and head are domes of moss; face, hands and feet are the stone he is made of. He breathes once in seven seconds and has one eye for the mill */
function giant(b: Batch, c: Crystals): void {
  const MOSS = '#8fb04a', DEEP = '#6f9544', STONE = '#a69ba6', G = GIANT;
  bothAt(b, c, [G.x, G.y, G.z], G.yaw, () => {
    b.node('sleeper', [0, 0, 0], 0, (q) => {
      const R = q.rng, dome = (x: number, y: number, z: number, rx: number, ry: number, rz: number, col = MOSS, top = true): void => { const ph = R.next() * 6; q.add(lathe(Array.from({ length: 10 }, (_, i): V2 => { const a = -PI / 2 + (i / 9) * PI; return [Math.max(0, Math.cos(a)), Math.sin(a)]; }), 20, { bevel: 0, crease: 170, shape: (a, t) => 1 + 0.035 * Math.sin(a * 3 + ph) + 0.03 * Math.sin(a * 5 + t * 7 + ph * 2) }), ['moss', { ink: 0.6 }], { at: [x, y, z], scale: [rx, ry, rz], color: col, top: top ? 'grass' : 'none', topAmount: 0.85, jitter: 0.02 }); };
      dome(1.75, 0.95, -0.15, 1.62, 1.75, 1.35); dome(0.15, 0.8, -0.2, 1.7, 1.4, 1.25); dome(-1.35, 1.0, -0.05, 1.12, 1.28, 1.08); dome(0.35, 0.55, 0.42, 1.35, 1.0, 0.95, '#c2bd86', false); // belly, paler
      // legs drawn up, feet of stone
      dome(1.75, 0.62, 0.95, 0.86, 0.8, 1.12, DEEP); q.add(tube([[1.6, 0.5, 1.75], [2.3, 0.36, 1.75], [2.95, 0.3, 1.45]], (t) => 0.46 - 0.1 * t, { around: 12 }), ['moss', { ink: 0.6 }], { color: MOSS, top: 'grass', topAmount: 0.6 }); q.add(stone(0.7, 0.62, 1.15, { rng: R, round: 0.6, detail: 3 }), 'rock', { at: [3.15, 0.3, 1.75], rot: 0.5, color: STONE }); for (let i = 0; i < 3; i++) q.add(stone(0.26, 0.28, 0.34, { rng: R, round: 0.8 }), 'rock', { at: [2.95 + i * 0.24, 0.2, 2.32 - i * 0.1], rot: 0.5, color: '#b9aeb4' });
      // the near arm lies across the grass, its hand open; the far one is his pillow and hangs in the brook
      q.add(tube([[-1.25, 1.25, 0.7], [-0.75, 0.75, 1.5], [-1.05, 0.34, 2.05], [-1.85, 0.22, 2.2]], (t) => 0.5 - 0.17 * t, { around: 12 }), ['moss', { ink: 0.6 }], { color: MOSS, top: 'grass', topAmount: 0.7 }); hand(q, [-2.25, 0.2, 2.22], 0.1, 1);
      q.add(tube([[-1.6, 0.15, -0.1], [-2.7, -0.1, 0.0], [-3.68, -0.55, 0.05], [-4.2, -1.2, 0.1], [-4.4, -1.78, 0.13]], (t) => 0.46 - 0.16 * t, { around: 12 }), ['moss', { ink: 0.6 }], { color: DEEP, top: 'grass', topAmount: 0.6 }); hand(q, [-4.5, -1.75, 0.15], 0.5, 0.9);
      // the head, chin on the arm. It is turned a little out of the body, towards us
      q.at([HEAD.x, HEAD.y, HEAD.z], [HEAD.up, HEAD.turn, 0], () => {
      dome(0.03, 0.98, 0.1, 1.06, 1.02, 0.98); q.add(stone(1.35, 1.15, 0.72, { rng: R, round: 0.85, detail: 3, rough: 0.03, cuts: 2 }), 'rock', { at: [0, 0.76, 0.74], color: STONE, jitter: 0.02 }); q.add(stone(0.48, 0.56, 0.56, { rng: R, round: 0.75, detail: 3, cuts: 2 }), 'rock', { at: [0, 0.74, 1.16], rot: [0.15, 0, 0], color: '#bdb0b2', jitter: 0.02 });
      for (const s of [1, -1]) { q.add(tube([[s * 0.22, 0.98, 1.10], [s * 0.37, 0.90, 1.11], [s * 0.55, 0.97, 1.03]], 0.036, { around: 5 }), 'coal', { color: '#3a3148' }); q.add(stone(0.52, 0.2, 0.34, { rng: R, round: 0.9 }), ['moss', { ink: 0.5 }], { at: [s * 0.4, 1.2, 1.02], rot: [0.2, 0, -s * 0.24], color: '#a9bf52' }); q.add(ball(0.16, 9, 0.5), 'rock', { at: [s * 0.52, 0.64, 0.98], color: '#d09a92' }); }
      q.add(tube([[-0.3, 0.43, 1.08], [-0.08, 0.37, 1.14], [0.16, 0.38, 1.13], [0.34, 0.46, 1.06]], 0.03, { around: 5 }), 'coal', { color: '#4a3e54' });
      // antlers of driftwood with leaves that are his own
      for (const s of [1, -1]) { const X = 0.03 + s * 0.52; q.add(tube([[X, 1.75, 0.15], [X + s * 0.28, 2.25, 0.05], [X + s * 0.3, 2.75, 0.12], [X + s * 0.58, 3.12, 0.1]], (t) => 0.085 - 0.055 * t, { around: 6 }), 'bark', { color: '#8d6a52' }); q.add(tube([[X + s * 0.27, 2.3, 0.05], [X + s * 0.66, 2.5, 0.22], [X + s * 0.82, 2.82, 0.2]], (t) => 0.06 - 0.04 * t, { around: 5 }), 'bark', { color: '#8d6a52' }); q.add(tube([[X + s * 0.3, 2.68, 0.1], [X + s * 0.08, 3.1, 0.0]], (t) => 0.045 - 0.03 * t, { around: 5 }), 'bark', { color: '#8d6a52' }); for (const [u, v, w] of [[0.58, 3.14, 0.1], [0.82, 2.84, 0.2], [0.08, 3.12, 0]] as V3[]) for (let i = 0; i < 3; i++) q.add(ball(0.13, 7, 0.42), ['moss', { ink: 0.5 }], { at: [X + s * u + 0.1 * Math.cos(i * 2.1), v + 0.05 * i, w + 0.1 * Math.sin(i * 2.1)], rot: [0.5 * Math.cos(i), i, 0.5], color: i ? '#c8cf5a' : '#9fb548' }); }
      });
    }, (o, t) => { const k = Math.sin(t * 0.9) * 0.5 + 0.5, e = k * k * (3 - 2 * k); o.scale.set(1 + 0.006 * e, 1 + 0.035 * e, 1 + 0.018 * e); });
    c.stroke([spiral(0.5, 1.75)], 1, 0.075, (u, v) => { const X = u * 0.95, Y = v * 0.95, z = 1.35 * Math.sqrt(Math.max(0.02, 1 - (X / 1.35) ** 2 - ((Y - 0.05) / 1.0) ** 2)); return [0.35 + X, 0.6 + Y, 0.42 + z * 0.72 + 0.03]; }, 0.2, -0.1);
  });
  // the eye: closed it is not there. It opens when the wind does (step 1)
  const hs = Math.sin(HEAD.turn), hk = Math.cos(HEAD.turn), us = Math.sin(HEAD.up), uk = Math.cos(HEAD.up), fy = 0.95 * uk - 1.17 * us, fz = 0.95 * us + 1.17 * uk, ex = HEAD.x + hk * 0.38 + hs * fz, ey = HEAD.y + fy, ez = HEAD.z - hs * 0.38 + hk * fz, s = Math.sin(G.yaw), k = Math.cos(G.yaw), w: V3 = [G.x + k * ex + s * ez, G.y + ey, G.z - s * ex + k * ez]; floating(c, w, 1, G.yaw + HEAD.turn, () => c.at([0, 0, 0], () => { const A = (r: number, h: number, z: number, t: number): void => { const P = Array.from({ length: 12 }, (_, i): V2 => { const a = (i / 12) * TAU; return [Math.cos(a) * r, Math.sin(a) * h * (1 - 0.25 * Math.cos(a) ** 2)]; }); c.fill(P.map((p, i): [V2, V2, V2] => [[0, 0], P[(i + 1) % 12], p]), (x, y) => [x, y, z], t, 0.3, -0.1); }; A(0.24, 0.16, 0, 0); c.ink(() => c.at([0, 0, 0.02], () => c.gem({ up: 0.13, down: 0.13, r: 0.045, n: 4, flat: 0.4 }))); }, [HEAD.up, 0, 0]));
}
/** the star of the islands: four points */
export const star = (r: number, q: number): V2[] => Array.from({ length: 8 }, (_, i): V2 => { const a = (i / 8) * TAU, k = i % 2 ? q : r; return [Math.sin(a) * k, Math.cos(a) * k]; });
const spiral = (r: number, turns: number): V2[] => Array.from({ length: 26 }, (_, i): V2 => { const t = i / 25, a = t * turns * TAU; return [Math.sin(a) * r * (0.1 + 0.9 * t), Math.cos(a) * r * (0.1 + 0.9 * t)]; });
/** something of light at a place in the world that can grow out of nothing: `step` is which of state.steps blows it up */
function floating(c: Crystals, w: V3, step: number, yaw: number, f: () => void): void { const x = w[0] - STACK[0], z = w[2] - STACK[2], a = Math.atan2(x, z); c.step(step, () => c.orbit({ r: Math.hypot(x, z), a, y: w[1] - STACK[1], speed: 0 }, () => c.at([0, 0, 0], f, [0, yaw - a, 0]))); }
function hand(b: Batch, p: V3, yaw: number, k: number): void { const R = b.rng; b.at(p, [0, yaw, 0.05], () => { b.add(stone(0.72 * k, 0.36 * k, 0.7 * k, { rng: R, round: 0.6, detail: 3 }), 'rock', { color: '#a69ba6' }); for (let i = 0; i < 4; i++) b.add(stone(0.5 * k, 0.24 * k, 0.18 * k, { rng: R, round: 0.75 }), 'rock', { at: [-0.5 * k - (i === 1 || i === 2 ? 0.06 : 0), -0.03, (i - 1.5) * 0.19 * k], rot: [0, (i - 1.5) * 0.12, 0.12], color: '#b4a8b0' }); b.add(stone(0.36 * k, 0.22 * k, 0.2 * k, { rng: R, round: 0.75 }), 'rock', { at: [-0.06, 0.03, 0.44 * k], rot: [0, -0.9, 0], color: '#b4a8b0' }); }); }

/** Three birches that were bent when they were young and strung when they were old */
function harps(b: Batch, c: Crystals): void {
  const R = b.rng; for (const [dx, dz, yaw, k] of [[-0.9, -0.75, 0.55, 0.86], [0.25, 0.1, 0.18, 1.06], [1.15, 1.0, -0.2, 0.74]]) bothAt(b, c, at(HARP.x + dx, HARP.z + dz), yaw, () => {
    const H = 4.3 * k, W = 1.5 * k, neck: V3[] = [[-W * 0.42, -0.2, 0], [-W * 0.56, H * 0.34, 0], [-W * 0.36, H * 0.74, 0], [W * 0.05, H * 0.97, 0], [W * 0.50, H * 0.90, 0], [W * 0.66, H * 0.72, 0.02]], P = (t: number): V3 => { const i = Math.min(4, Math.floor(t * 5)), f = t * 5 - i; return [0, 1, 2].map((q) => neck[i][q] + (neck[i + 1][q] - neck[i][q]) * f) as V3; };
    b.add(tube(neck, (t) => (0.15 - 0.085 * t) * k, { around: 9, seg: 22 }), 'birch'); b.add(tube([[-W * 0.46, 0.25, 0], [W * 0.1, 0.34, 0.02], [W * 0.56, 0.62, 0]], (t) => (0.13 - 0.05 * t) * k, { around: 8, seg: 10 }), 'birch'); for (const [t, r] of [[0.12, 0.17], [0.55, 0.13], [0.93, 0.09]]) { const p = P(t); b.add(ring(r * k, 0.02, 12, 5).rot(0, 0, t < 0.3 ? 0 : 0.9), 'gold', { at: p }); }
    for (let i = 0; i < 6; i++) { const t = i / 5, x = W * (-0.26 + 0.78 * t), u = 0.46 + 0.5 * t, top = P(Math.min(0.97, u)), y0 = 0.36 + 0.24 * t; c.stroke([[[0, 0], [0, 1]]], 1, 0.042, (v, w) => [x + (top[0] - x) * w + v, y0 + (top[1] - y0) * w, 0.03], i * 0.13 + k, -0.1, 0.42); }
    for (let i = 0; i < 5; i++) { const a = R.next() * 6.28; b.add(ball(0.17 * k, 8, 0.5), ['moss', { ink: 0.5 }], { at: [W * 0.62 + Math.cos(a) * 0.22, H * 0.72 + R.range(-0.25, 0.1), Math.sin(a) * 0.2], rot: [R.range(-0.6, 0.6), a, 0.4], color: i % 2 ? '#c9cf58' : '#a0b848' }); } for (const s of [-0.42, 0.3]) b.add(stone(0.5, 0.34, 0.46, { rng: R, round: 0.6 }), 'rock', { at: [W * s, 0.06, 0.16], rot: R.next() * 6, color: '#a79fae', top: 'moss', topAmount: 0.7 });
  });
}

/** Sir Sheaf: he was put here to frighten crows and has been promoted */
function knight(b: Batch, crow: (b: Batch, at: V3) => void): void {
  const R = b.rng, STEEL = '#b9c2d6'; b.at(at(KNIGHT.x, KNIGHT.z), 0.12, () => {
    b.add(log(2.0, 0.06, 0.05, { rng: R }), 'log.old', { at: [0, 0.7, 0], rot: [0, 0, PI / 2] }); const sheafy = (P: V2[], seg = 16, k = 0.1): ReturnType<typeof lathe> => { const ph = R.next() * 6; return lathe(P, seg, { bevel: 0, crease: 150, shape: (a, t) => 1 + k * Math.sin(a * 6 + ph) * (1 - 0.5 * t) + k * 0.6 * Math.sin(a * 11 + ph * 3) }); };
    b.add(sheafy([[0.0, 0.1], [0.52, 0.12], [0.44, 0.5], [0.24, 1.0], [0.2, 1.08]]), 'straw', { color: '#e6bb58' }); b.add(sheafy([[0.2, 1.05], [0.34, 1.3], [0.4, 1.62], [0.3, 1.86], [0.0, 1.95]], 16, 0.06), 'straw', { color: '#eec86a' });
    // tabard, belt, cloak
    b.add(sheet(6, 8, (u, v) => { const a = (u - 0.5) * 1.5, r = 0.43 - 0.16 * smooth(0, 0.55, v) + 0.26 * smooth(0.5, 1, v); return [Math.sin(a) * r, 1.78 - 1.25 * v, Math.cos(a) * r + 0.02]; }, { thick: 0.014, sway: (_u, v) => [0, 0, 0.05, smooth(0.6, 1, v)] }), 'silk', { color: ROSE }); b.add(ring(0.25, 0.045, 18, 6), 'leather', { at: [0, 1.06, 0], color: '#7a4a34' }); b.add(box(0.13, 0.13, 0.05), 'gold', { at: [0, 1.06, 0.28] });
    b.add(extrude(star(0.2, 0.055), 0.03, { bevel: 0.01 }), 'gold', { at: [0, 1.5, 0.45], rot: [-0.1, 0, 0] });
    b.add(sheet(8, 8, (u, v) => { const a = PI + (u - 0.5) * (1.9 + 0.3 * v), r = 0.38 + 0.22 * v + 0.03 * Math.sin(u * 14) * v; return [Math.sin(a) * r * 1.15, 1.84 - 1.45 * v, Math.cos(a) * r - 0.05 - 0.18 * v]; }, { thick: 0.014, sway: (_u, v) => [0.05, 0, 0.1, v * v] }), 'silk', { color: INDIGO });
    // arms of straw in plates of steel
    for (const s of [1, -1]) { b.add(lathe([[0.0, -0.05], [0.2, -0.04], [0.23, 0.06], [0.16, 0.19], [0, 0.24]], 14, { bevel: 0.01 }), 'steel', { at: [s * 0.42, 1.7, 0], rot: [0, 0, -s * 0.45], color: STEEL }); b.add(ring(0.215, 0.022, 16, 5), 'gold', { at: [s * 0.44, 1.69, 0], rot: [0, 0, -s * 0.45] }); }
    b.add(tube([[-0.42, 1.68, 0.02], [-0.72, 1.36, 0.16], [-0.66, 1.16, 0.46]], 0.1, { around: 8 }), 'straw', { color: '#e2b450' }); b.add(tube([[0.42, 1.68, 0.02], [0.74, 1.4, 0.1], [0.84, 1.3, 0.38]], 0.1, { around: 8 }), 'straw', { color: '#e2b450' });
    // shield: a round of blue with the star of the islands
    b.at([-0.62, 1.12, 0.56], [-0.08, -0.25, 0], () => { b.add(lathe([[0, 0.1], [0.3, 0.07], [0.5, 0], [0.5, -0.04], [0, -0.03]], 24, { bevel: 0.01 }).rot(PI / 2, 0, 0), 'enamel', { color: INDIGO }); b.add(ring(0.5, 0.045, 26, 6).rot(PI / 2, 0, 0), 'gold'); b.add(extrude(star(0.36, 0.1), 0.05, { bevel: 0.015 }), 'gold', { at: [0, 0, 0.1] }); });
    // helmet with a slit, and a plume that was somebody's tail
    b.add(lathe([[0.0, 0], [0.2, 0], [0.245, 0.06], [0.25, 0.26], [0.2, 0.43], [0.09, 0.53], [0, 0.55]], 18, { bevel: 0.012 }), 'steel', { at: [0, 1.9, 0.02], color: STEEL }); b.add(tube([[-0.19, 2.15, 0.19], [-0.1, 2.15, 0.262], [0, 2.15, 0.285], [0.1, 2.15, 0.262], [0.19, 2.15, 0.19]], 0.034, { around: 6 }), 'coal', { color: '#1d1a2c' }); b.add(box(0.05, 0.3, 0.06, { bevel: 0.012 }), 'gold', { at: [0, 2.12, 0.285] }); b.add(ring(0.255, 0.026, 20, 6), 'gold', { at: [0, 1.97, 0.02] }); for (let k = 0; k < 12; k++) { const a = R.next() * 6.28; b.add(tube([[Math.sin(a) * 0.16, 1.92, Math.cos(a) * 0.16], [Math.sin(a) * 0.34, 1.8 + R.range(-0.05, 0.05), Math.cos(a) * 0.34]], 0.014, { around: 3, smooth: false, caps: false }), 'straw'); }
    b.add(sheet(3, 10, (u, v) => { const a = v * 2.3; return [(u - 0.5) * (0.1 + 0.16 * Math.sin(v * PI)), 2.43 + 0.5 * Math.sin(a) * (1 - 0.35 * v), 0.02 - 0.75 * v - 0.1 * (1 - Math.cos(a))]; }, { thick: 0.05, sway: (_u, v) => [0.06, 0.03, 0.04, v * v] }), 'silk', { color: ROSE });
    // the lance is a besom. It has seen off more than one rat
    b.at([0.86, 1.28, 0.42], [0.1, 0, -0.13], () => { b.add(tube([[0, -1.2, 0], [0.01, 0.4, 0], [0, 1.35, 0]], 0.035, { around: 7 }), 'wood.light', { color: '#b98a5a' }); for (let k = 0; k < 20; k++) { const a = k * 2.4, r = 0.05 + 0.17 * Math.sqrt(k / 20); b.add(tube([[Math.cos(a) * 0.03, 1.25, Math.sin(a) * 0.03], [Math.cos(a) * r * 0.9, 1.62, Math.sin(a) * r * 0.9], [Math.cos(a) * r, 1.98 - r * 0.7, Math.sin(a) * r]], (t) => 0.024 * (1.15 - 0.8 * t), { around: 4, caps: false }), 'bark', { color: mixc('#9a6b44', '#c2935c', R.next()) }); } for (const y of [1.28, 1.36]) b.add(ring(0.062, 0.022, 12, 5), 'rope', { at: [0, y, 0], color: ROSE }); b.add(sheet(8, 3, (u, v) => [0.04 + 0.72 * u, 1.24 - 0.05 - 0.2 * v * (1 - 0.75 * u) - 0.06 * Math.sin(u * 5), 0.03 * Math.sin(u * 6)], { thick: 0.01, sway: (u) => [0, 0.03, 0.12, u] }), 'silk', { color: GOLDEN }); });
    crow(b, [0.46, 1.84, -0.02]);
  });
}

/** A roof on four posts over something that should not be let out. `wind`: a whirl of light turns in it; otherwise a small bell hangs there */
export function shrine(b: Batch, c: Crystals, p: V3, yaw: number, h: number, wind: boolean): void {
  const R = b.rng, w = h * 0.3; bothAt(b, c, p, yaw, () => {
    for (const [r, y, col] of [[w * 1.28, 0.0, '#9f97a8'], [w * 1.08, 0.2, '#bdb4bc']] as const) b.add(lathe([[0, -0.3], [r, -0.3], [r, 0.14], [r - 0.06, 0.2], [0, 0.2]], 8, { bevel: 0.03, crease: 10 }), 'rock', { at: [0, y, 0], rot: PI / 8, color: col, top: 'moss', topAmount: 0.4 }); const y0 = 0.4, y1 = h * 0.64;
    for (const sx of [1, -1]) for (const sz of [1, -1]) { b.add(beam([sx * w * 0.72, y0, sz * w * 0.72], [sx * w * 0.66, y1, sz * w * 0.66], 0.11, 0.11, { rng: R }), 'wood.paint', { color: '#a8433a' }); b.add(box(0.16, 0.08, 0.16), 'gold', { at: [sx * w * 0.72, y0 + 0.04, sz * w * 0.72] }); }
    for (const s of [1, -1]) { b.add(beam([-w * 0.95, y1, s * w * 0.66], [w * 0.95, y1, s * w * 0.66], 0.1, 0.12, { rng: R }), 'wood.paint', { color: '#a8433a' }); b.add(beam([s * w * 0.66, y1 + 0.06, -w * 0.9], [s * w * 0.66, y1 + 0.06, w * 0.9], 0.1, 0.1, { rng: R }), 'wood.paint', { color: '#a8433a' }); }
    // the roof: four curved leaves of tile with upturned corners
    const O = w * 1.42, rise = h * 0.3, N = 6; for (let q = 0; q < 4; q++) b.at([0, y1 + 0.1, 0], q * PI / 2, () => { b.add(sheet(8, N, (u, v) => { const k = 1 - v, x = (u * 2 - 1) * O * k, e = Math.abs(u * 2 - 1); return [x, rise * (v * 0.55 + v * v * 0.45) + 0.2 * e * e * e * k * k, O * k]; }, { thick: 0.07, map: 'tri' }), 'terracotta.glazed', { color: TEAL, jitter: 0.02 }); b.add(tube(Array.from({ length: 6 }, (_, i): V3 => { const v = i / 5, k = 1 - v; return [O * k, rise * (v * 0.55 + v * v * 0.45) + 0.2 * k * k + 0.03, O * k]; }), 0.045, { around: 6 }), 'gold'); for (let i = 1; i < 5; i++) { const v = i / 5.2, k = 1 - v; b.add(tube([-1, -0.5, 0, 0.5, 1].map((e): V3 => [e * O * k, rise * (v * 0.55 + v * v * 0.45) + 0.2 * Math.abs(e) ** 3 * k * k + 0.012, O * k]), 0.022, { around: 4 }), 'terracotta.glazed', { color: '#2f6c7c' }); } });
    b.add(lathe([[0, 0], [0.12, 0], [0.08, 0.09], [0.13, 0.2], [0.05, 0.34], [0, 0.48]], 10, { bevel: 0.01 }), 'gold', { at: [0, y1 + 0.06 + rise, 0] });
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.add(sheet(2, 7, (u, v) => [sx * O * 0.93 + (u - 0.5) * 0.1, y1 + 0.18 - v * 0.72, sz * O * 0.93 + 0.05 * Math.sin(v * 5 + sx)], { thick: 0.008, sway: (_u, v) => [0.1, 0, 0.16, v * v] }), 'silk', { color: sx * sz > 0 ? ROSE : '#fff0cc' });
    if (wind) { const H = y1 - y0 - 0.1; for (let k = 0; k < 3; k++) { const pts = Array.from({ length: 30 }, (_, i): V3 => { const t = i / 29, a = t * 9.5 + (k / 3) * TAU, r = w * (0.10 + 0.52 * Math.pow(t, 1.3)); return [Math.sin(a) * r, y0 + 0.08 + H * t, Math.cos(a) * r]; }); c.stroke([pts.map((_, i): V2 => [0, i])], 1, 0.085, (u, v) => { const i = Math.max(0, Math.min(28.999, v)), j = Math.floor(i), f = i - j, q = (n: 0 | 1 | 2): number => pts[j][n] + (pts[j + 1][n] - pts[j][n]) * f; return [q(0), q(1) + u, q(2)]; }, k / 3, -0.1, 0.5); } c.at([0, y0 + 0.16, 0], () => c.gem({ up: 0.28, down: 0.12, r: 0.11, n: 5 })); }
    else { b.add(lathe([[0.02, 0.3], [0.07, 0.28], [0.11, 0.12], [0.17, 0.0], [0.15, 0.0], [0.05, 0.22], [0, 0.24]], 14, { bevel: 0 }), 'gold', { at: [0, y1 - 0.42, 0] }); b.add(rope([0, y1 - 0.1, 0], [0, y1 - 0.14, 0], 0.016), 'rope'); b.add(sheet(2, 4, (u, v) => [(u - 0.5) * 0.12, y1 - 0.46 - v * 0.34, 0], { thick: 0.008, sway: (_u, v) => [0.05, 0, 0.12, v] }), 'silk', { color: '#fff0cc' }); }
  });
}

/** Five stones in a circle. One of them has not come down yet */
function circle(b: Batch, c: Crystals): void {
  const R = b.rng, { x, z, r } = RING; for (let i = 0; i < 5; i++) { const a = 0.35 + (i / 5) * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, h = [2.3, 1.7, 2.1, 1.6, 2.0][i], yaw = Math.atan2(0.2 * (x - px), 1) * 0.6; if (i === 4) { const y0 = ground(px, pz) + 1.15; b.node('lifted', [px, y0, pz], yaw + 0.3, (q) => { const P: V2[] = [[-0.34, 0.1], [0.05, -0.28], [0.4, 0.2], [0.42, 1.1], [0.2, 1.62], [-0.2, 1.66], [-0.42, 1.0]]; q.add(extrude(P, 0.48, { bevel: 0.1, grain: 'y' }), 'rock', { color: '#a79fae', top: 'moss', topAmount: 0.8 }); for (const [u, v, k] of [[0.1, -0.55, 0.22], [-0.25, -0.35, 0.15], [0.3, -0.25, 0.13]]) q.add(stone(k, k * 1.2, k, { rng: q.rng, round: 0.3 }), 'rock', { at: [u, v, 0], color: '#948c9e' }); }, (o, t) => { o.position.y = y0 + 0.12 * Math.sin(t * 0.8); o.rotation.y = yaw + 0.3 + 0.16 * Math.sin(t * 0.31); }); for (let k = 0; k < 5; k++) b.add(stone(R.range(0.3, 0.5), 0.3, R.range(0.3, 0.5), { rng: R, round: 0.4 }), 'rock', { at: at(px + Math.cos(k * 1.26) * 0.42, pz + Math.sin(k * 1.26) * 0.36, 0.04), rot: k, color: '#948c9e', top: 'moss', topAmount: 0.6 }); continue; } menhir(b, c, at(px, pz), yaw, [0.86, 0.74, 0.8, 0.7, 0.78][i], h, [[3, 8], [1], [5, 2], [7], [0]][i], { d: 0.5 }); }
  const y = ground(x, z) + 0.05; c.at([x, y, z], () => { c.ring(1.05, 0.06, 0.03, { seg: 44 }); dial(c, 0.78, 0.03, 6, 0.34, false); c.ring(0.5, 0.045, 0.03, { seg: 30, t: 0.4 }); });
}

/** Dragons of silk on one mast. They have been up since the spring and do not want to come in */
function kites(b: Batch): void {
  const m = at(MAST.x, MAST.z), R = b.rng; b.at(m, 0, () => { b.add(tube([[0, -0.3, 0], [0.03, 2.8, 0], [-0.04, 5.3, 0]], (t) => 0.11 - 0.05 * t, { around: 8 }), 'wood.paint', { color: '#a8433a' }); for (const [y, r] of [[0.5, 0.13], [2.6, 0.11], [5.2, 0.09]]) b.add(ring(r, 0.028, 14, 5), 'gold', { at: [0, y, 0] }); b.add(lathe([[0, 0], [0.13, 0.04], [0.16, 0.16], [0.08, 0.3], [0, 0.42]], 12, { bevel: 0 }), 'gold', { at: [-0.04, 5.25, 0] }); for (let k = 0; k < 6; k++) { const a = k * 1.05; b.add(stone(0.4, 0.34, 0.36, { rng: R, round: 0.5 }), 'rock', { at: [Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.34], rot: a, color: '#a79fae', top: 'moss', topAmount: 0.6 }); } });
  const top: V3 = [m[0] - 0.04, m[1] + 5.2, m[2]], COL = [[ROSE, '#ffd88a'], [TEAL, '#ffe9b8'], ['#e59a3a', '#fff2cf']];
  KITES.forEach((k, i) => { const d = Math.atan2(k[0] - top[0], k[2] - top[2]); b.add(rope(top, [k[0], k[1] - 0.25, k[2]], 0.012, 0.9), 'rope', { color: '#fff3d8' }); b.at(k, [0.15, d + PI, 0], () => {
    const sw = (v: number): [number, number, number, number] => [0.12, 0.16, 0.05, 0.15 + 0.85 * v]; // head: a diamond with two horns and an eye; body: a ribbon that goes up and down behind it
    b.add(sheet(4, 4, (u, v) => { const e = v < 0.45 ? v / 0.45 : 1 - (v - 0.45) / 0.55 * 0.72; return [(u - 0.5) * 0.95 * e, 0.42 - 0.85 * v, 0.08 * Math.cos((u - 0.5) * PI) + 0.02]; }, { thick: 0.012, sway: () => [0.12, 0.16, 0.05, 0.15] }), 'silk', { color: COL[i][0] }); for (const s of [1, -1]) { b.add(sheet(2, 4, (u, v) => [s * (0.12 + 0.24 * v) + (u - 0.5) * 0.14 * (1 - v), 0.28 + 0.42 * v, -0.02 - 0.12 * v * v], { thick: 0.01, sway: () => [0.12, 0.16, 0.05, 0.15] }), 'silk', { color: COL[i][1] }); b.add(sheet(1, 1, (u, v) => [s * 0.16 + (u - 0.5) * 0.15, 0.02 + v * 0.13, 0.115], { sway: () => [0.12, 0.16, 0.05, 0.15] }), 'silk', { color: '#2a2440' }); b.add(sheet(1, 1, (u, v) => [s * 0.16 + (u - 0.5) * 0.06, 0.05 + v * 0.07, 0.125], { sway: () => [0.12, 0.16, 0.05, 0.15] }), 'silk', { color: '#fff6d8' }); }
    const L = 4.4 - i * 0.4; for (const [w0, col, z] of [[0.46, COL[i][0], 0], [0.16, COL[i][1], 0.02]] as const) b.add(sheet(2, 22, (u, v) => [(u - 0.5) * w0 * (1 - 0.72 * v) + 0.34 * Math.sin(v * 7.5 + i) * v, -0.34 - 0.1 * v * L * 0.5 + 0.3 * Math.sin(v * 8 + i * 2) * v + z, -0.1 - v * L * 0.92], { thick: z ? 0 : 0.01, sway: (_u, v) => sw(v) }), 'silk', { color: col }); });
  });
}

/** Where one stands to call the wind: a round stone with signs that fill as the wind gathers its breath */
function summons(b: Batch, c: Crystals): void { const { x, z } = Q.brake, y = MILL.y - 0.04; b.at([x, y, z], 0, () => { b.add(lathe([[0, -0.3], [1.16, -0.3], [1.16, 0.05], [1.1, 0.10], [0, 0.10]], 32, { bevel: 0.02 }), 'granite', { color: '#a79fae' }); b.add(lathe([[0.55, 0.1], [1.04, 0.1], [1.04, 0.118], [0.55, 0.118]], 32, { bevel: 0 }), 'rock', { color: '#6f6a92' }); for (const r of [1.07, 0.52]) b.add(ring(r, 0.022, 40, 5), 'gold', { at: [0, 0.112, 0] }); }); c.at([x, y + 0.13, z], () => dial(c, 0.79, 0, 10, 0.36, true, 0.2)); }

/** Three millstones that went up in the great wind. They turn slowly, each its own way; the signs of the hill go round them */
function stack(b: Batch, c: Crystals, spin: { a: number; b: number }): void {
  const one = (q: Batch, r: number, y: number, tilt: number): void => { q.at([0, y, 0], [tilt, 0, tilt * 0.6], () => { const h = r * 0.2; q.add(lathe([[r * 0.2, -h], [r - 0.05, -h], [r, -h + 0.05], [r, h - 0.05], [r - 0.05, h], [r * 0.2, h], [r * 0.2, -h]], 30, { bevel: 0.03, shape: (a) => 1 + 0.012 * Math.sin(a * 5) + 0.01 * Math.sin(a * 9) }), 'granite', { color: '#b2a8ac', top: 'moss', topAmount: 0.3 }); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; for (const s of [1, -1]) q.add(box(r * 0.62, 0.02, 0.05, { bevel: 0 }), 'stone.dark', { at: [Math.sin(a) * r * 0.6, s * (h + 0.004), Math.cos(a) * r * 0.6], rot: a + 1.15, color: '#6d6684' }); } q.add(ring(r + 0.01, 0.035, 34, 5), 'gold'); }); };
  b.node('stonesA', STACK, 0, (q) => { one(q, 1.15, -1.25, 0.09); one(q, 0.62, 1.0, -0.12); }, (o, t) => { o.rotation.y = spin.a; o.position.y = STACK[1] + 0.1 * Math.sin(t * 0.6); }); b.node('stonesB', STACK, 0, (q) => { one(q, 0.9, -0.05, -0.1); }, (o, t) => { o.rotation.y = spin.b; o.position.y = STACK[1] + 0.13 * Math.sin(t * 0.6 + 1.4); });
  c.wheel(0.35, () => { c.ring(1.72, 0.05, -0.62, { seg: 56 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, s = 0.5; c.stroke(GLYPHS[(i * 3 + 2) % GLYPHS.length], s, 0.075, (u, v) => { const q = a + u / 1.62; return [Math.sin(q) * 1.62, -0.62 + 0.36 + v, Math.cos(q) * 1.62]; }, i / 12, -0.1); } });
  for (let i = 0; i < 5; i++) c.orbit({ r: 1.3 + 0.3 * (i % 2), a: i * 1.26, y: 0.55 + 0.35 * (i % 3), speed: -0.5, bob: 0.12, spin: 0.9 }, () => c.gem({ up: 0.26, down: 0.18, r: 0.085, n: 4 }));
}

/**
 * The wind that lives in the mill, when it has been woken: a face drawn with one brush, nine units wide and in a bad mood. Two of them leave the mill, one down the road it knows, one over the brook to the other road.
 * Only lines, so that road, monsters and towers stay readable through it; over in two seconds.
 */
class WindFace {
  readonly group = new THREE.Group(); private m = crystalMaterial(1, 0); private k = 9;
  constructor() {
    const c = new Crystals(), arc = (x: number, y: number, r: number, a0: number, a1: number, n = 10, ky = 1): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.sin(a) * r, y + Math.cos(a) * r * ky]; }), curl = (x: number, y: number, r: number, turns: number, a0: number, s = 1): V2[] => Array.from({ length: 20 }, (_, i): V2 => { const t = i / 19, a = a0 + s * t * turns * TAU, q = r * (1 - 0.86 * t); return [x + Math.sin(a) * q, y + Math.cos(a) * q]; });
    const L: [V2[], number][] = [[arc(0, 0, 2.35, 2.5, 5.9, 22, 0.94), 0.3], [[...arc(0, 0, 2.35, -0.38, 0.9, 9, 0.94)], 0.3], // the round of the face, open where the breath goes out
      [curl(2.55, 1.75, 1.05, 1.5, -1.9), 0.26], [curl(-0.2, 2.9, 0.85, 1.4, 2.6, -1), 0.24], [curl(-2.5, 1.9, 0.95, 1.5, 1.7, -1), 0.26], [[[-3.3, 0.4], [-4.1, 0.7], [-4.6, 0.25]], 0.2], [[[-3.2, -0.5], [-3.9, -0.35], [-4.3, -0.8]], 0.18], // hair of wind
      [[[-1.35, 1.05], [-0.75, 0.82], [-0.28, 0.5]], 0.34], [[[1.45, 1.0], [0.95, 0.8], [0.52, 0.5]], 0.34], [arc(-0.86, 0.28, 0.38, 1.7, 4.6, 6, 0.6), 0.2], [arc(1.0, 0.28, 0.38, 1.7, 4.6, 6, 0.6), 0.2], // brows, eyes screwed up
      [arc(-1.45, -0.62, 0.62, 2.0, 5.2, 8), 0.2], [arc(1.55, -0.62, 0.62, 1.1, 4.3, 8), 0.2], [arc(0.12, -0.95, 0.4, 0, TAU, 12), 0.26], // cheeks, a mouth that blows
      [[[0.5, -1.4], [1.5, -2.3], [2.7, -2.6], [4.1, -2.35]], 0.22], [[[0.1, -1.6], [0.5, -2.8], [1.5, -3.5], [2.9, -3.55]], 0.24], [[[-0.3, -1.45], [-0.7, -2.5], [-0.4, -3.5], [0.5, -4.1]], 0.2]];
    const smoothed = (l: V2[]): V2[] => { if (l.length > 5) return l; const o: V2[] = []; for (let i = 0; i < l.length - 1; i++) { const p = [l[Math.max(0, i - 1)], l[i], l[i + 1], l[Math.min(l.length - 1, i + 2)]]; for (let k = 0; k < 5; k++) { const t = k / 5; o.push([0, 1].map((q) => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t * t * t)) as V2); } } o.push(l[l.length - 1]); return o; };
    L.forEach(([l, w], i) => brush(c, smoothed(l), w * 1.25, (i % 3) * 0.05));
    const T = this.m.tint; T.hot = 1.5; for (const [k, h] of ['#ffffff', '#ffffff', '#eef7ff', '#c4dcff'].entries()) T.c[k].set(h); const g = c.build(); for (let i = 0; i < 2; i++) { const o = new THREE.Mesh(g, this.m.material); o.frustumCulled = false; o.name = 'wind face'; o.renderOrder = 2; this.group.add(o); } this.group.visible = false;
  }
  blow(): void { this.k = 0; }
  update(engine: Engine, dt: number): void {
    if (this.k > 1) { this.group.visible = false; return; } this.k += dt / 2.3; const k = Math.min(1, this.k), e = 1 - (1 - k) * (1 - k), s = smooth(0, 0.16, k) * smooth(1, 0.72, k); this.group.visible = s > 0.01; this.m.tick(engine, dt);
    this.group.children.forEach((o, i) => { const q = i ? null : ROADS[0].at(ROADS[0].length - 9 - 34 * e); if (q) o.position.set(q.x, 5.2 + 1.2 * Math.sin(k * 7), q.z); else o.position.set(MILL.x + 3.5 + 5.5 * e, 6.0 - 1.5 * e + Math.sin(k * 6), MILL.z + 7 + 21 * e); o.quaternion.copy(engine.camera.quaternion); o.rotateZ((i ? -0.5 : 0.35) * (1 - 0.6 * k) + 0.08 * Math.sin(k * 15)); o.scale.set((i ? 1 : -1) * s, s * (0.9 + 0.1 * Math.sin(k * 19)), s); });
  }
  dispose(): void { (this.group.children[0] as THREE.Mesh).geometry.dispose(); this.m.material.dispose(); }
}
/** one stroke of the brush, thin where it starts and ends, with its ink under it */
function brush(c: Crystals, l: V2[], w: number, t: number): void {
  const n = l.length, e: [boolean, boolean, boolean] = [false, false, false], shut = Math.hypot(l[0][0] - l[n - 1][0], l[0][1] - l[n - 1][1]) < 1e-3, N = l.map((_, i): V2 => { const p = l[i ? i - 1 : shut ? n - 2 : 0], q = l[i < n - 1 ? i + 1 : shut ? 1 : n - 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; }), W = l.map((_, i) => (shut ? w * 0.42 : w * (0.1 + 0.5 * Math.pow(Math.sin(PI * (0.06 + 0.88 * (i / (n - 1)))), 0.7))));
  const P = (i: number, s: number, g: number): V2 => { const end = shut ? 0 : i === 0 ? -1 : i === n - 1 ? 1 : 0, h = W[i] + g; return [l[i][0] + N[i][0] * s * h + N[i][1] * end * g * 1.4, l[i][1] + N[i][1] * s * h - N[i][0] * end * g * 1.4]; };
  c.ink(() => { for (let i = 0; i < n - 1; i++) { const q = [P(i, 1, 0.085), P(i + 1, 1, 0.085), P(i + 1, -1, 0.085), P(i, -1, 0.085)].map(([x, y]): V3 => [x, y, -0.02]); c.tri(q[0], q[1], q[2], 0, 0, 0, e, 0); c.tri(q[0], q[2], q[3], 0, 0, 0, e, 0); } });
  const T: [V2, V2, V2][] = []; for (let i = 0; i < n - 1; i++) { const q = [P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, -1, 0), P(i, -1, 0)]; T.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); } c.fill(T, (x, y) => [x, y, 0.02], t, 0.04, -0.1);
}

const AMBER = new THREE.Color('#ffb638'), WHITE_HOT = new THREE.Color('#fff4c8');
/** Everything of this file. `crow` comes from the fields: he moved with the job */
export class Magic {
  readonly group = new THREE.Group(); private mesh: THREE.Mesh; private face = new WindFace(); private was = 'idle'; private m = crystalMaterial(1, 0.5); private spin = { a: 0, b: 1, v: 0.16 }; private ready = 1; private open = 0; private cool = 0;
  constructor(b: Batch, crow: (b: Batch, at: V3) => void, private cd: number) {
    const c = new Crystals(), on = (x: { x: number; z: number }, dx = 0, dz = 0): V3 => at(x.x + dx, x.z + dz);
    giant(b, c); harps(b, c); knight(b, crow); shrine(b, c, on(WINDSHRINE), -0.12, 3.1, true); shrine(b, c, at(Q.privy.x, Q.privy.z), 0.75, 2.35, false); menhir(b, c, on(RUNE), 0.16, 1.15, 2.35, [3, 7, 4]); circle(b, c); kites(b); summons(b, c); stack(b, c, this.spin);
    const T = this.m.tint; T.c[0].set('#fffdf0'); T.c[1].set('#ffeaa0'); T.c[2].set('#ffb638'); T.c[3].set('#e07a1c'); T.light.set('#ffc23e'); T.hot = 1.4; this.m.material.uniforms.uHot.value = 1.4; this.m.heart.set(...STACK);
    this.mesh = new THREE.Mesh(c.build(), this.m.material); this.mesh.name = 'star script'; this.mesh.frustumCulled = false; this.group.add(this.mesh, this.face.group);
  }
  /** phase of the wonder; `p` 0..1 while idle = how ready it is, if the game tells us, otherwise it is counted here */
  update(engine: Engine, dt: number, phase: 'warn' | 'active' | 'idle', p: number): void {
    if (phase === 'active' && this.was !== 'active') this.face.blow(); this.was = phase; this.face.update(engine, dt); const busy = phase !== 'idle'; if (phase === 'active') this.cool = this.cd; else if (!busy) this.cool = Math.max(0, this.cool - dt); const want = busy ? (phase === 'warn' ? 1 : 1 - Math.max(0, p)) : p >= 0 ? p : 1 - this.cool / this.cd; this.ready = damp(this.ready, want, 6, dt);
    this.open = damp(this.open, busy ? 1 : 0, busy ? 7 : 1.6, dt); this.spin.v = damp(this.spin.v, phase === 'active' ? 7.5 : phase === 'warn' ? 2.4 : 0.16, busy ? 2.2 : 0.8, dt); this.spin.a += this.spin.v * dt; this.spin.b -= this.spin.v * 0.8 * dt;
    const m = this.m; m.state.w = this.ready; m.tint.c[2].copy(AMBER).lerp(WHITE_HOT, 0.8 * this.open); m.steps.x = this.open; m.move.y += dt * (1 + 9 * this.open); m.tick(engine, dt);
  }
  dispose(): void { this.mesh.geometry.dispose(); this.m.material.dispose(); this.face.dispose(); }
}
