/**
 * What people and others have put in this garden since the moon moved in: five gates up the hill, two foxes with a flame between them, a hare of bronze that never stops pounding rice, a dragon of stone that sleeps round its water, a pine with bells, a paper moon on a hook.
 * Everything here goes into the level's own batch; only the foxes' flame is a part of its own.
 */
import * as THREE from 'three';
import { ball, box, cyl, lathe, ring, rope, tube, type Batch, type V2, type V3 } from '@/kit';
import { lerp } from '@/core/math';
import { dragonHead, leaf, loft, serpentBody, type BeastColours, type Ring } from '../aurora/beasts';
import { runeSlab } from '../aurora/rune';
import { BELLPINE, FOXES, GATES5, GATE_ROW, HARE, SLEEPER, STAR } from './places';
import { LANTERN, ground } from './land';
import { MOON } from './moon';

export const RED = '#e2452f'; const none = { top: 'none' as const, jitter: 0.02 }, BLACK = '#2c2540', GOLD = '#f2c14e', on = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z];
/** a squared beam through places: [x, y, half height] */
const beam = (pts: [number, number, number][], d: number, n = 8): Ring[] => pts.map(([x, y, h]) => ({ p: [x, y, 0] as V3, w: d, h, q: n }));
/** a paper streamer of white, folded twice */
function shide(b: Batch, at: V3, k: number, yaw = 0): void { b.at(at, yaw, () => { const q: V2[] = [[0, 0], [0.16, 0], [0.16, -0.18], [0.27, -0.18], [0.27, -0.38], [0.38, -0.38], [0.30, -0.66], [0.19, -0.48], [0.13, -0.48], [0.13, -0.28], [0.02, -0.28]]; b.add(leaf(q.map(([x, y]) => [(x - 0.16) * k, y * k, 0] as V3), 0.03 * k), 'paper', { color: '#fffaf0', ...none }); }); }

/** each smaller than the one before, so that the hill looks twice as high from below */
export function fiveGates(b: Batch): void {
  GATES5.forEach((g, i) => b.at([g.x, g.y, g.z], GATE_ROW.yaw, () => {
    const k = g.h / 3.4, w = g.w / 2, h = g.h; for (const s of [-1, 1]) { b.add(tube([[s * w, -0.5, 0], [s * w, 0.1, 0], [s * w * 0.93, h * 0.84, 0]], 0.15 * k, { around: 10, smooth: false }), 'lacquer', { color: RED, ...none }); b.add(lathe([[0.21 * k, -0.4], [0.21 * k, 0.30 * k], [0.17 * k, 0.36 * k], [0, 0.36 * k]], 10, { bevel: 0.02 }), 'lacquer', { at: [s * w, 0, 0], color: BLACK, ...none }); b.add(box(0.13 * k, 0.24 * k, 0.24 * k, { bevel: 0.02 }), 'lacquer', { at: [s * w * 1.17, h * 0.655, 0], color: GOLD, ...none }); }
    b.add(box(w * 2.5, 0.19 * k, 0.15 * k, { bevel: 0.02 }), 'lacquer', { at: [0, h * 0.655, 0], color: RED, ...none });
    // the two top beams rise at the ends, the upper one black with gold at its tips
    const bow = (y: number, L: number, t: number): [number, number, number][] => [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((u) => [u * L, h * y + 0.26 * k * u * u, t * (1 + 0.25 * u * u)]); b.add(loft(beam(bow(0.86, w * 1.36, 0.10 * k), 0.15 * k), 12, { crease: 30 }), 'lacquer', { color: RED, ...none }); b.add(loft(beam(bow(0.935, w * 1.50, 0.085 * k), 0.23 * k), 12, { crease: 30 }), 'lacquer', { color: BLACK, ...none }); for (const s of [-1, 1]) b.add(box(0.07 * k, 0.24 * k, 0.50 * k, { bevel: 0.015 }), 'lacquer', { at: [s * w * 1.505, h * 0.935 + 0.265 * k, 0], rot: [0, 0, s * 0.28], color: GOLD, ...none });
    // a crescent in the middle; nothing is written there, everybody knows whose hill this is
    b.at([0, h * 0.76, 0.14 * k], 0, () => { const q: V3[] = []; for (let j = 0; j <= 10; j++) { const a = lerp(-2.3, 2.3, j / 10) + 2.5; q.push([Math.cos(a) * 0.15 * k, Math.sin(a) * 0.15 * k, 0]); } b.add(tube(q, (t) => (0.012 + 0.052 * Math.sin(t * Math.PI)) * k, { around: 6 }), 'gold', { color: '#ffdf8a', ...none }); });
    if (i === 0) { b.add(rope([-w * 0.92, h * 0.615, 0.17], [w * 0.92, h * 0.615, 0.17], 0.055, 0.17, { seg: 14 }), 'rope', { color: '#f0dca6', ...none }); for (const u of [-0.55, 0, 0.55]) shide(b, [u * w, h * 0.575 - 0.13 * (1 - u * u), 0.20], 0.62, u); }
  }));
  // broad steps between them, one stone each
  for (let i = 0; i < 9; i++) { const d = 3.5 - i * 0.66, x = GATE_ROW.x + Math.sin(GATE_ROW.yaw) * d, z = GATE_ROW.z + Math.cos(GATE_ROW.yaw) * d, k = 1 - 0.07 * Math.max(0, i - 2); b.add(box(1.35 * k, 0.34, 0.50, { bevel: 0.05 }), 'granite', { at: [x, ground(x, z) - 0.08, z], rot: GATE_ROW.yaw + (i % 2 ? 0.05 : -0.04), color: i % 3 ? '#b6b4c2' : '#c4c0cc', top: 'moss', topAmount: 0.2 }); }
}
/** a sitting fox of white stone, looking along +z; 1.6 high with its ears */
function fox(b: Batch, side: number): void {
  const S = 'marble', C = { color: '#eeeaf6', top: 'moss' as const, topAmount: 0.12, jitter: 0.02 }; b.add(box(0.86, 0.56, 1.02, { bevel: 0.05 }), 'granite', { at: [0, 0.22, -0.06], color: '#9fa0b4', top: 'moss', topAmount: 0.4 }); b.add(box(0.96, 0.12, 1.12, { bevel: 0.03 }), 'granite', { at: [0, 0.52, -0.06], color: '#b9b8c8', top: 'moss', topAmount: 0.25 });
  b.at([0, 0.58, 0], 0, () => {
    b.add(loft([{ p: [0, 0.06, -0.30], w: 0.27, h: 0.26 }, { p: [0, 0.36, -0.22], w: 0.28, h: 0.29 }, { p: [0, 0.66, -0.06], w: 0.22, h: 0.23 }, { p: [0, 0.90, 0.02], w: 0.155, h: 0.17 }, { p: [0, 1.06, 0.03], w: 0.13, h: 0.14 }], 10, { up: [0, 0, 1], crease: 50 }), S, C); for (const s of [-1, 1]) { b.add(ball(0.20, 10, 1.15).scale(0.75, 1, 1.25), S, { at: [s * 0.20, 0.20, -0.20], ...C }); b.add(tube([[s * 0.12, 0.66, 0.08], [s * 0.125, 0.34, 0.19], [s * 0.12, 0.03, 0.22]], (t) => lerp(0.095, 0.065, t), { around: 7 }), S, C); b.add(ball(0.085, 8, 0.6).scale(1, 1, 1.5), S, { at: [s * 0.12, 0.04, 0.27], ...C }); }
    // head: a wedge, two tall ears with red inside, eyes that are two strokes
    b.add(loft([{ p: [0, 1.10, -0.13], w: 0.10, h: 0.10 }, { p: [0, 1.15, -0.02], w: 0.185, h: 0.165 }, { p: [0, 1.15, 0.11], w: 0.195, h: 0.155 }, { p: [0, 1.10, 0.24], w: 0.105, h: 0.095 }, { p: [0, 1.065, 0.40], w: 0.045, h: 0.045 }], 10, { crease: 45 }), S, C); b.add(ball(0.035, 6), 'lacquer', { at: [0, 1.085, 0.42], color: BLACK, ...none });
    for (const s of [-1, 1]) { b.add(leaf([[s * 0.05, 1.27, -0.02], [s * 0.19, 1.22, 0.0], [s * 0.185, 1.62, -0.06]], 0.09), S, { ...C, top: 'none' }); b.add(leaf([[s * 0.085, 1.29, 0.035], [s * 0.17, 1.26, 0.045], [s * 0.172, 1.50, 0.0]], 0.03), 'lacquer', { color: RED, ...none }); b.add(tube([[s * 0.17, 1.20, 0.145], [s * 0.12, 1.165, 0.205], [s * 0.065, 1.155, 0.232]], (t) => lerp(0.022, 0.01, t), { around: 5 }), 'lacquer', { color: RED, ...none }); }
    // tail: up along the back and a curl, its tip dipped in gold
    b.add(loft([{ p: [side * 0.05, 0.06, -0.48], w: 0.08, h: 0.08 }, { p: [side * 0.16, 0.24, -0.68], w: 0.17, h: 0.16 }, { p: [side * 0.24, 0.64, -0.72], w: 0.22, h: 0.20 }, { p: [side * 0.22, 1.02, -0.60], w: 0.17, h: 0.16 }, { p: [side * 0.14, 1.28, -0.46], w: 0.08, h: 0.08 }], 9, { up: [0, 0, 1], crease: 50 }), S, C); b.add(loft([{ p: [side * 0.175, 1.18, -0.52], w: 0.118, h: 0.112 }, { p: [side * 0.13, 1.31, -0.44], w: 0.072, h: 0.07 }, { p: [side * 0.08, 1.42, -0.34], w: 0.008, h: 0.008 }], 9, { up: [0, 0, 1] }), 'gold', { color: GOLD, ...none });
    // the bib, and a bell on it
    b.add(ring(0.165, 0.045, 16, 7), 'silk', { at: [0, 0.94, 0.03], rot: [0.16, 0, 0], color: RED, ...none }); b.add(leaf([[-0.19, 0.95, 0.15], [0.19, 0.95, 0.15], [0.21, 0.70, 0.235], [0.0, 0.56, 0.275], [-0.21, 0.70, 0.235]], 0.055, [0, 0.77, 0.26]), 'silk', { color: RED, ...none }); b.add(ball(0.058, 8), 'gold', { at: [0, 0.895, 0.235], color: GOLD, ...none });
  });
}
export function foxes(b: Batch): void {
  const { x, z } = FOXES, yaw = -0.42, c = Math.cos(yaw), s = Math.sin(yaw), P = (u: number, v = 0): V2 => [x + c * u + s * v, z - s * u + c * v]; for (const k of [-1, 1]) { const [px, pz] = P(k * 0.84); b.at(on(px, pz), yaw + k * -0.34, () => fox(b, k)); }
  const [fx, fz] = P(0, 0.30); b.at(on(fx, fz), yaw, () => { b.add(lathe([[0, -0.1], [0.30, -0.1], [0.24, 0.10], [0.12, 0.16], [0.10, 0.44], [0.25, 0.56], [0.28, 0.62], [0.22, 0.60], [0, 0.55]], 12, { bevel: 0.015 }), 'granite', { color: '#a9a8ba', top: 'moss', topAmount: 0.2 }); });
  const y = ground(fx, fz) + 0.60; b.node('foxfire', [fx, y, fz], 0, (q) => { q.add(lathe([[0, 0], [0.10, 0.02], [0.175, 0.16], [0.155, 0.32], [0.075, 0.54], [0, 0.78]], 10, { shape: (a, t) => 1 + 0.16 * Math.sin(a * 3 + t * 5) }), 'glow.always', { color: '#2f8dff', ...none }); q.add(lathe([[0, 0.03], [0.10, 0.12], [0.085, 0.24], [0, 0.44]], 8, {}).move(0, 0, 0.10), 'glow.always', { color: '#d6f4ff', ...none }); for (const [px, py, k] of [[-0.24, 0.52, 0.34], [0.22, 0.74, 0.26]] as const) q.add(lathe([[0, 0], [0.15 * k, 0.12 * k], [0.12 * k, 0.32 * k], [0, 0.72 * k]], 7, {}), 'glow.always', { at: [px, py, 0], color: '#69b8ff', ...none }); });
}
/** the foxes' flame: small and shy by day, as tall as they are at night */
export const foxfire = (o: { scale: { set(x: number, y: number, z: number): void }; rotation: { y: number } }, t: number, night: number): void => { const k = lerp(0.42, 1.15, night), f = 1 + 0.10 * Math.sin(t * 7.1) + 0.06 * Math.sin(t * 11.7 + 1); o.scale.set(k * (2 - f), k * f * 1.1, k * (2 - f)); o.rotation.y = 0.5 * Math.sin(t * 1.3); };

/** He has done this since before the garden. When the moon is full the mortar is full too, and nobody has ever seen him eat */
export function moonHare(b: Batch): void {
  b.at(on(HARE.x, HARE.z, -0.04), 0.30, () => {
    const S = 'copper.patina', C = { color: '#8fd0b4', top: 'none' as const, jitter: 0.03 }; b.add(lathe([[0, -0.3], [1.0, -0.3], [1.0, 0.12], [0.90, 0.20], [0, 0.20]], 24, { bevel: 0.03 }), 'granite', { color: '#b4b2c4', top: 'moss', topAmount: 0.3 }); { const q: V3[] = []; for (let j = 0; j <= 16; j++) { const a = lerp(0.5, 5.3, j / 16); q.push([Math.cos(a) * 0.72, 0.205, Math.sin(a) * 0.72]); } b.add(tube(q, (t) => 0.012 + 0.05 * Math.sin(t * Math.PI), { around: 6 }).scale(1, 0.5, 1).move(0, 0.1, 0), 'gold', { color: GOLD, ...none }); }
    b.at([0, 0.20, 0], 0, () => {
      // body bent over its work, big feet, round tail
      b.add(loft([{ p: [-0.34, 0.16, 0], w: 0.25, h: 0.24 }, { p: [-0.33, 0.44, 0], w: 0.285, h: 0.27 }, { p: [-0.26, 0.76, 0], w: 0.22, h: 0.20 }, { p: [-0.15, 1.00, 0], w: 0.15, h: 0.14 }], 11, { up: [1, 0, 0], crease: 50 }), S, C); b.add(ball(0.13, 9), S, { at: [-0.62, 0.30, 0], ...C }); for (const s of [-1, 1]) { b.add(ball(0.19, 10, 1.15).scale(1.15, 1, 0.72), S, { at: [-0.24, 0.26, s * 0.20], ...C }); b.add(ball(0.085, 8, 0.62).scale(2.3, 1, 1.1), S, { at: [-0.10, 0.055, s * 0.20], ...C }); }
      // head with a long soft face; ears thrown back, one of them bent
      b.add(loft([{ p: [-0.24, 1.17, 0], w: 0.12, h: 0.12 }, { p: [-0.11, 1.20, 0], w: 0.185, h: 0.185 }, { p: [0.03, 1.17, 0], w: 0.165, h: 0.165 }, { p: [0.15, 1.12, 0], w: 0.09, h: 0.095 }, { p: [0.20, 1.11, 0], w: 0.03, h: 0.03 }], 10, { crease: 50 }), S, C); for (const s of [-1, 1]) { b.add(ball(0.032, 6), 'gold', { at: [0.02, 1.225, s * 0.155], color: '#ffe08a', ...none }); const E: Ring[] = s > 0 ? [{ p: [-0.13, 1.33, 0.07], w: 0.04, h: 0.05 }, { p: [-0.20, 1.58, 0.12], w: 0.045, h: 0.095 }, { p: [-0.32, 1.84, 0.15], w: 0.04, h: 0.085 }, { p: [-0.42, 2.00, 0.16], w: 0.01, h: 0.02 }] : [{ p: [-0.13, 1.33, -0.07], w: 0.04, h: 0.05 }, { p: [-0.17, 1.60, -0.13], w: 0.045, h: 0.095 }, { p: [-0.26, 1.80, -0.17], w: 0.04, h: 0.085 }, { p: [-0.46, 1.82, -0.18], w: 0.03, h: 0.05 }, { p: [-0.58, 1.72, -0.18], w: 0.01, h: 0.02 }]; b.add(loft(E, 8, { up: [1, 0, 0], crease: 50 }), S, C); }
      // the mallet, held high over the mortar
      b.add(tube([[-0.10, 0.84, 0.02], [0.28, 1.26, 0.0], [0.50, 1.50, 0]], 0.035, { around: 7 }), 'wood', { color: '#a8703c', ...none }); b.add(cyl(0.125, 0.125, 0.56, 12, { bevel: 0.03 }).rot(0, 0, 0.72 + Math.PI).move(0.34, 1.86, 0), 'wood', { color: '#c48a4c', ...none }); for (const d of [0.10, 0.46]) b.add(ring(0.128, 0.022, 12, 5).rot(0, 0, 0.72).move(0.34 + Math.sin(0.72) * d, 1.86 - Math.cos(0.72) * d, 0), 'gold', { color: GOLD, ...none }); for (const [s, u] of [[1, 0.12], [-1, 0.34]] as const) b.add(tube([[-0.18, 0.86, s * 0.17], [-0.02 + u * 0.3, 0.84 + u * 0.3, s * 0.20], [-0.10 + u * 0.95, 0.84 + u * 1.05, s * 0.03]], (t) => lerp(0.07, 0.05, t), { around: 7 }), S, C);
      b.add(lathe([[0, 0], [0.24, 0], [0.21, 0.12], [0.24, 0.20], [0.34, 0.46], [0.32, 0.49], [0.25, 0.46], [0.18, 0.34], [0, 0.32]], 16, { bevel: 0.02 }), 'granite', { at: [0.52, 0, 0], color: '#c9c6d6', ...none }); b.add(ball(0.24, 12, 0.5), 'snow', { at: [0.52, 0.42, 0], ...none }); b.add(ring(0.262, 0.03, 18, 6), 'rope', { at: [0.52, 0.22, 0], color: '#f0dca6', ...none });
    });
  });
}
/** A dragon of the same stone as the lanterns. The bowl it sleeps round has never been dry, and the water has never been changed */
export function sleeper(b: Batch): void {
  const C: BeastColours = { back: '#a3a9c2', belly: '#c6cadb', fin: '#8087a8', trim: '#8f95b2', eye: '#ffffff', horn: '#c6cadb', tooth: '#c6cadb', tongue: '#8f95b2', surface: 'granite', metal: 'granite', top: 'moss', topAmount: 0.5 }; b.at(on(SLEEPER.x, SLEEPER.z, -0.05), 0.5, () => {
    const pts: V3[] = []; for (let i = 0; i <= 13; i++) { const t = i / 13, a = lerp(-0.55, 5.45, t), r = 1.10 + 0.05 * Math.sin(t * 9); pts.push([Math.cos(a) * r, 0.20 + 0.06 * Math.sin(t * 7), Math.sin(a) * r]); } pts.push([1.02, 0.60, -0.18], [0.86, 0.72, 0.30]); serpentBody(b, pts, (t) => (t < 0.72 ? lerp(0.05, 0.30, Math.min(1, t / 0.5) ** 0.8) : lerp(0.30, 0.21, (t - 0.72) / 0.28)), C, { n: 36, fin: 0.75, every: 2, around: 9, from: 0.06, to: 0.97, scutes: '#8f98ba' });
    b.at([0.84, 0.70, 0.36], [0.10, -1.75, -0.14], () => b.at([0, 0, 0], 0, () => { b.within(scale(0.62), () => dragonHead(b, C, { open: 0.03, asleep: true, whiskers: false, horns: 0.85 })); }));
    // claws folded under the chin, the bowl, and water that has a star in it
    for (const s of [0, 1]) b.add(loft([{ p: [0.95 - s * 0.45, 0.20, 0.62 + s * 0.26], w: 0.12, h: 0.11 }, { p: [0.82 - s * 0.42, 0.20, 0.86 + s * 0.20], w: 0.10, h: 0.10 }, { p: [0.72 - s * 0.40, 0.13, 1.02 + s * 0.16], w: 0.12, h: 0.06 }], 8, { crease: 50 }), 'granite', { color: C.back, top: 'moss', topAmount: 0.3 }); b.add(lathe([[0, -0.1], [0.34, -0.1], [0.42, 0.16], [0.50, 0.36], [0.46, 0.39], [0.38, 0.33], [0, 0.27]], 18, { bevel: 0.02 }), 'granite', { at: [-0.12, 0, 0.05], color: '#c3c1d2', top: 'moss', topAmount: 0.2 }); b.add(cyl(0.41, 0.41, 0.02, 20, { bevel: 0 }), 'ceramic', { at: [-0.12, 0.31, 0.05], color: '#4f9fc4', ...none });
    for (const [x, z, r] of [[1.15, 0.95, 0.22], [-1.35, 0.45, 0.28], [-0.5, -1.4, 0.24]] as const) b.add(ball(r, 9, 0.5), 'moss', { at: [x, 0.05, z], color: '#8fb85a', ...none });
  });
}
const scale = (k: number): THREE.Matrix4 => new THREE.Matrix4().makeScale(k, k, k);

/** seven bells of glass under the plates of a small pine; the sizes of the plates are those of `niwaki` in trees.ts */
const PADS: [number, number, number, number][] = [[1.35, 0.98, 0.35, 0.74], [0.0, 1.02, 0.82, 0.58], [-0.92, 1.5, 0.05, 0.74], [0.82, 1.78, -0.35, 0.60], [-0.62, 2.16, -0.3, 0.54], [0.14, 2.62, 0.05, 0.68]];
export const BELLPINE_K = 1.14;
export function bells(b: Batch): void {
  const tints = ['#ff9ec4', '#8fe4ff', '#ffe08a', '#c4a6ff', '#9af0c8', '#ffb48a', '#a8c8ff']; b.at(on(BELLPINE.x, BELLPINE.z), 0, () => b.within(scale(BELLPINE_K), () => ([[0, 0.5], [0, 2.2], [1, 1.4], [2, 2.5], [3, 0.3], [4, 2.9], [5, 1.1]] as const).forEach(([p, a], i) => { const [x, y, z, k] = PADS[p], c: V3 = [x + Math.cos(a) * k * 0.80, y - 0.12, z + Math.abs(Math.sin(a)) * k * 0.86]; b.at(c, a, () => b.within(scale(0.74), () => { b.add(tube([[0, 0.14, 0], [0, -0.16, 0]], 0.012, { around: 4 }), 'rope', { color: RED, ...none }); b.add(lathe([[0, 0], [0.07, -0.01], [0.125, -0.07], [0.135, -0.15], [0.105, -0.22], [0.085, -0.22], [0.10, -0.15], [0, -0.06]], 12, {}).move(0, -0.14, 0), 'glow.paper', { color: tints[i], ...none }); b.add(tube([[0, -0.30, 0], [0, -0.44, 0]], 0.008, { around: 4 }), 'rope', { color: '#ffffff', ...none }); b.add(box(0.085, 0.24, 0.012, { bevel: 0 }), 'paper', { at: [0, -0.56, 0], rot: [0.08, 0.3, 0.06 * (i % 3 - 1)], color: i % 2 ? '#fff6ea' : RED, ...none }); })); })));
}
/** a paper moon on a hook, for those who come along the lower road after dark */
export function starLantern(b: Batch): void {
  b.at(on(STAR.x, STAR.z, -0.04), Math.PI + 0.35, () => {
    b.add(lathe([[0, -0.2], [0.34, -0.2], [0.30, 0.12], [0.16, 0.20], [0, 0.20]], 10, { bevel: 0.02 }), 'granite', { color: '#b4b2c4', top: 'moss', topAmount: 0.4 }); b.add(tube([[0, 0.1, 0], [0.02, 1.5, 0], [0.06, 2.28, 0], [0.30, 2.62, 0], [0.62, 2.55, 0], [0.70, 2.34, 0]], (t) => lerp(0.075, 0.04, t), { around: 8, seg: 22 }), 'lacquer', { color: '#33306a', ...none }); b.add(ball(0.065, 8), 'gold', { at: [0.70, 2.31, 0], color: GOLD, ...none }); for (const y of [0.42, 1.52]) b.add(ring(0.085, 0.022, 12, 5), 'gold', { at: [0.01, y, 0], color: GOLD, ...none });
    // white paper over nine hoops, a crescent of gold that carries it, and a tassel: a small moon somebody has folded for those who cannot see the big one from here
    b.at([0.70, 1.78, 0], [0, -Math.PI - 0.15, 0], () => {
      const rib: V2[] = [[0.13, -0.33]]; for (let i = 0; i <= 18; i++) { const t = i / 18, y = -0.31 + 0.62 * t, r = 0.335 * Math.sqrt(Math.max(0, 1 - (y / 0.43) ** 2)); rib.push([r * (i % 2 ? 1 : 0.955), y]); } rib.push([0.13, 0.33]); b.add(lathe(rib, 18, {}), 'glow.paper', { color: '#fff0c8', ...none }); for (const s of [-1, 1]) b.add(lathe([[0, -0.035], [0.165, -0.035], [0.175, 0], [0.165, 0.035], [0, 0.035]], 14, { bevel: 0.006 }), 'lacquer', { at: [0, s * 0.335, 0], color: BLACK, ...none });
      { const c: V3[] = []; for (let j = 0; j <= 14; j++) { const a = lerp(-2.25, 2.25, j / 14) - Math.PI / 2; c.push([Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0]); } b.add(tube(c, (t) => 0.008 + 0.046 * Math.sin(t * Math.PI), { around: 7 }), 'gold', { color: GOLD, ...none }); }
      b.add(tube([[0, 0.34, 0], [0, 0.53, 0]], 0.014, { around: 5 }), 'rope', { color: RED, ...none }); b.add(ball(0.05, 8), 'gold', { at: [0, -0.49, 0], color: GOLD, ...none }); b.add(tube([[0, -0.52, 0], [0, -0.60, 0], [0, -0.86, 0]], (t) => lerp(0.028, 0.06, t), { around: 7 }), 'silk', { color: RED, ...none });
    });
  });
}
/** the post that holds the moon, and the stone in front of the big lantern that wakes the garden */
export function moonPost(b: Batch): void {
  const p = MOON.post, y = ground(p.x, p.z), h = p.y - y; b.at([p.x, y, p.z], 0.2, () => { b.add(lathe([[0, -0.3], [0.42, -0.3], [0.36, 0.22], [0.26, 0.30], [0, 0.30]], 8, { bevel: 0.02 }), 'granite', { color: '#b4b2c4', top: 'moss', topAmount: 0.4 }); b.add(tube([[0, -0.1, 0], [0, h - 0.1, 0]], 0.17, { around: 10, smooth: false }), 'lacquer', { color: RED, ...none }); b.add(lathe([[0.22, 0], [0.22, 0.10], [0.10, 0.22], [0.13, 0.32], [0, 0.46]], 12, { bevel: 0.01 }), 'gold', { at: [0, h - 0.12, 0], color: GOLD, ...none }); for (let i = 0; i < 4; i++) b.add(ring(0.205, 0.055, 14, 6).rot(0.06, i, 0), 'rope', { at: [0, h - 0.50 - i * 0.10, 0], color: '#d8342c', ...none }); for (const a of [-0.6, 0.6]) shide(b, [Math.sin(a) * 0.23, h - 0.88, Math.cos(a) * 0.23], 0.62, a); });
}
export const LANTERN_SLAB = { r: 1.22 };
export function lanternStone(b: Batch): void { b.at(on(LANTERN.x, LANTERN.z, -0.02), 0, () => runeSlab(b, { r: LANTERN_SLAB.r, stone: '#e6e2f2' })); }
