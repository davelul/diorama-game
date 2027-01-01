/**
 * What makes this the Starwell and not any other well: the golden sun somebody left in a dune, the bones of what used to swim in the sand, two obelisks that know when it is coming, a cat with one ear, the post where the carpets are tied,
 * the quay of the sky caravans. And the star script (levels/temple/runes): the mosaic in the middle of the market tells how long the Sand Spirit will stay away.
 */
import * as THREE from 'three';
import { Batch, ball, box, convex, cyl, extrude, lathe, log, prism, ring, rope, sheet, tube, type V2, type V3 } from '@/kit';
import { lerp, smooth } from '@/core/math';
import type { Runes } from '../temple/runes';
import { COIN, FACADE, ground } from './land';
import { cap, egg, rbox, skin, smaxd, smin, type Sdf } from './sdf';
import { FLOOR } from './cliff';
import { brassLantern, jar } from './bazaar';
import type { Rugs } from './rugs';
import { GOLD, LAPIS, ROSE, SKY, crescent, star, starLamp } from './stars';

/** [x, z, radius, height]: standing things, their colliders are in def.ts */
export const WYRM: V3 = [-6.3, -21.2, 3.6], OBELISKS: [number, number, number, number][] = [[-26, -8.3, 0.9, 6.5], [-19.4, -8, 0.8, 5.5]], POST: V3 = [8.5, -9.5, 0.8], DOCK: V3 = [-24.5, -20.8, 2.4], MOSAIC: V3 = [-4, 1, 1.6], CAT: V3 = [27, 12.3, 1.1];
const T = 6.2832, STONE = '#e6b98c', PALE = '#f6dcb2';
/** The golden sun. It has its eyes shut, because it has seen it all before. Somebody dug it half out and then sat down in its shade */
function sun(b: Batch): void {
  const y = ground(COIN.x, COIN.z), G: [string, { rough: number }] = ['gold', { rough: 0.34 }], DARK = '#8a4a16', F = 0.98; b.at([COIN.x, y + 0.78, COIN.z - 0.1], [-0.58, -0.42, 0.16], () => b.within(new THREE.Matrix4().makeScale(1.1, 1.1, 1.1), () => {
    for (let i = 0; i < 16; i++) b.at([0, 0, -0.04], [0, 0, (i / 16) * T], () => { const k = i % 2; if (k) b.add(extrude([[-0.135, 0.94], [0.135, 0.94], [0.16, 1.10], [0.07, 1.26], [0.10, 1.40], [0.0, 1.62], [-0.06, 1.42], [-0.11, 1.26], [-0.06, 1.12]], 0.13, { bevel: 0.03 }), G, { color: '#e8a63c', jitter: 0 }); else b.add(convex([[-0.19, 0.94, 0], [0, 0.94, 0.12], [0.19, 0.94, 0], [0, 0.94, -0.10], [0, 1.78, 0]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]], { bevel: 0.01 }), G, { color: GOLD, jitter: 0 }); });
    b.at([0, 0, 0], [Math.PI / 2, 0, 0], () => { b.add(lathe([[0, -0.14], [F, -0.14], [F + 0.06, -0.08], [F + 0.06, 0.08], [F, 0.14], [F - 0.10, 0.14], [F - 0.13, 0.09], [0.74, 0.09], [0, 0.09]], 44, { bevel: 0.008, crease: 40 }), G, { color: GOLD, jitter: 0 }); b.add(ring(0.79, 0.035, 40, 6), G, { at: [0, 0.10, 0], color: '#d8862c', jitter: 0 }); });
    // the face: round cheeks, a long nose that grows out of the brows, lids down, a small smile
    const f: Sdf = (x0, yy, z) => { const x = Math.abs(x0); let d = egg(x, yy, z, [0, 0, 0], [0.72, 0.74, 0.30]); d = smin(d, egg(x, yy, z, [0.30, -0.16, 0.20], [0.20, 0.17, 0.12]), 0.10); d = smin(d, egg(x, yy, z, [0.27, 0.13, 0.22], [0.17, 0.095, 0.08]), 0.03); d = smin(d, cap(x, yy, z, [0, 0.20, 0.27], [0, -0.13, 0.40], 0.045, 0.075), 0.06); d = smin(d, cap(x, yy, z, [0.02, 0.22, 0.29], [0.44, 0.27, 0.19], 0.04, 0.03), 0.05); d = smin(d, egg(x, yy, z, [0, -0.34, 0.27], [0.17, 0.045, 0.06]), 0.03); return smin(d, egg(x, yy, z, [0, -0.54, 0.18], [0.16, 0.12, 0.1]), 0.10); };
    b.add(skin(f, [-0.85, -0.85, 0.02], [0.85, 0.85, 0.55], 0.045), G, { at: [0, 0, 0.06], color: '#ffd878', jitter: 0 });
    for (const s of [-1, 1]) { b.add(tube([[s * 0.11, 0.11, 0.375], [s * 0.19, 0.055, 0.385], [s * 0.30, 0.05, 0.37], [s * 0.42, 0.11, 0.30]], (t) => 0.014 + 0.014 * Math.sin(t * 3.1), { around: 6, seg: 10 }), 'matte', { color: DARK, jitter: 0 }); b.add(tube([[s * 0.42, 0.11, 0.30], [s * 0.50, 0.14, 0.24]], 0.012, { around: 5 }), 'matte', { color: DARK, jitter: 0 }); b.add(ball(0.085, 12).scale(1, 1, 0.3), 'copper', { at: [s * 0.36, -0.14, 0.365], rot: [0, s * 0.35, 0], color: '#ef7c4a', jitter: 0 }); }
    b.add(tube([[-0.17, -0.30, 0.345], [-0.08, -0.335, 0.385], [0, -0.335, 0.395], [0.08, -0.335, 0.385], [0.17, -0.30, 0.345]], 0.014, { around: 6 }), 'matte', { color: DARK, jitter: 0 });
    b.add(extrude(star(4, 0.15, 0.05), 0.06, { bevel: 0.015 }), ['glow', { emissive: 0.6, night: 0.9 }], { at: [0, 0.50, 0.31], rot: [-0.35, 0, 0], color: '#ff8ab0', jitter: 0 });
  }));
}

/** Five pairs of ribs out of the slope, the head a little apart from the rest. It lies as it fell, on its way down to the water */
function wyrm(b: Batch): void {
  const R = b.rng, S = 'bone', C = '#f3e2c2', D = '#d9b98c', X = -4.75, g = (x: number, z: number): number => ground(x, z), base = Math.min(g(X + 1.9, -22.4), g(X + 1.7, -19.4));
  const spine = (t: number): V3 => [X - 0.5 * Math.sin(t * 2.6), base + lerp(3.9, 1.75, t * t) + 0.2 * Math.sin(t * 5), lerp(-24.1, -20.0, t)];
  for (let i = 0; i <= 12; i++) { const t = i / 12, p = spine(t), k = lerp(1, 0.66, t); b.add(ball(0.30 * k, 10).scale(1, 0.85, 0.82), S, { at: p, color: C, jitter: 0.04 }); b.add(convex([[-0.08 * k, 0, 0.16 * k], [0.08 * k, 0, 0.16 * k], [0.08 * k, 0, -0.14 * k], [-0.08 * k, 0, -0.14 * k], [0, 0.62 * k, -0.34 * k]], [[3, 2, 1, 0], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], { bevel: 0.01 }), S, { at: [p[0], p[1] + 0.16 * k, p[2]], color: C, jitter: 0 }); }
  for (let i = 0; i < 5; i++) { const t = 0.05 + i * 0.175, p = spine(t), k = [0.96, 1.08, 1.0, 0.84, 0.66][i], lean = -0.35 - 0.1 * i; for (const s of [-1, 1]) { const w = 2.0 * k, broken = i === 3 && s > 0, x1 = p[0] + s * w, z1 = p[2] + lean * 0.9, y1 = Math.min(g(x1, z1), p[1]) - 0.35; const P: V3[] = [[p[0] + s * 0.16, p[1], p[2]], [p[0] + s * w * 0.56, p[1] + 0.34 * k, p[2] + lean * 0.2], [p[0] + s * w * 1.04, lerp(y1, p[1], 0.66), p[2] + lean * 0.5], [x1 + s * 0.06, lerp(y1, p[1], 0.30), p[2] + lean * 0.8], [x1 - s * 0.32, y1, z1]]; b.add(tube(broken ? P.slice(0, 3) : P, (u) => 0.19 * k * (1.0 + 0.25 * Math.sin(u * 3.1)) * (1 - (broken ? 0.25 : 0.5) * u), { around: 8, seg: 16 }), S, { color: C, jitter: 0.04 }); if (broken) b.add(tube([[x1 + 0.1, g(x1, z1) + 0.1, z1 + 0.5], [x1 + 0.55, g(x1 + 0.5, z1 + 1) + 0.34, z1 + 0.9], [x1 + 1.0, g(x1 + 1, z1 + 1.1) + 0.08, z1 + 1.1]], (u) => 0.15 - 0.08 * u, { around: 7 }), S, { color: D }); } }
  // the head: a long low skull with a beak of bone, two horns swept back between the ribs, every tooth still there, and something rose-coloured that has not gone out far inside
  const [hx, hz] = [-5.35, -19.5], hy = g(hx, hz + 0.6) - 0.05; b.at([hx, hy, hz], [0.16, -0.12, 0.05], () => b.within(new THREE.Matrix4().makeScale(1.28, 1.28, 1.28), () => {
    const f: Sdf = (x0, y, z) => { const x = Math.abs(x0); let d = egg(x, y, z, [0, 0.86, -0.15], [0.56, 0.44, 0.58]); d = smin(d, cap(x, y, z, [0, 0.80, 0.1], [0, 0.50, 1.35], 0.34, 0.19), 0.20); d = smin(d, egg(x, y, z, [0, 0.50, 1.42], [0.21, 0.19, 0.24]), 0.10); d = smin(d, cap(x, y, z, [0.52, 1.10, -0.28], [0.20, 0.90, 0.66], 0.10, 0.07), 0.10); d = smin(d, cap(x, y, z, [0.52, 0.66, -0.35], [0.30, 0.46, 0.62], 0.13, 0.09), 0.09); d = smaxd(d, -egg(x, y, z, [0.46, 0.84, 0.20], [0.25, 0.155, 0.27]), 0.05); d = smaxd(d, -egg(x, y, z, [0.13, 0.64, 1.46], [0.06, 0.06, 0.15]), 0.04); d = smaxd(d, -rbox(x, y - 0.29, z - 0.95, 0.5, 0.085, 0.95, 0.04), 0.05); return smin(d, cap(x, y, z, [0.32, 0.15, -0.25], [0.09, 0.09, 1.32], 0.10, 0.08), 0.05); };
    b.add(skin(f, [-0.95, -0.1, -0.95], [0.95, 1.5, 1.8], 0.062), S, { color: C, jitter: 0 }); b.add(ball(0.30, 12).scale(1.35, 0.9, 1), 'matte', { at: [0, 0.80, 0.12], color: '#4c2338', jitter: 0 });
    for (const s of [-1, 1]) { b.add(tube([[s * 0.30, 1.10, -0.40], [s * 0.62, 1.42, -0.85], [s * 0.94, 1.50, -1.45], [s * 1.06, 1.86, -2.05]], (t) => 0.17 * Math.pow(1 - t, 0.75) + 0.004, { around: 10, seg: 24 }), S, { color: D, jitter: 0 }); b.add(tube([[s * 0.30, 0.78, -0.30], [s * 0.74, 0.84, -0.90], [s * 0.98, 1.04, -1.25]], (t) => 0.10 * Math.pow(1 - t, 0.8) + 0.004, { around: 8 }), S, { color: D, jitter: 0 });
      for (let k = 0; k < 6; k++) { const z = 0.42 + k * 0.19, x = lerp(0.30, 0.14, k / 5), q = k === 4 ? 1.5 : 1; b.add(lathe([[0, -0.19 * q], [0.03, -0.10 * q], [0.05, 0.0], [0.045, 0.05], [0, 0.05]], 7, { bevel: 0 }), S, { at: [s * x, 0.40, z], rot: [0.08, 0, s * 0.06], color: '#fff8e8', jitter: 0 }); }
      b.add(ball(0.10, 9), ['glow', { emissive: 0.35, night: 1, flicker: 0.1 }], { at: [s * 0.33, 0.83, 0.20], color: '#ff6a9c', jitter: 0 }); }
  })); void R;
}

/** One is whole, one has lost its point and never noticed: it still hangs where it broke off. Signs up the front (see write) */
function obelisk(b: Batch, [x, z, r, h]: (typeof OBELISKS)[number], broken: boolean): void {
  const y = ground(x, z), w = r * 0.78; b.at([x, y, z], 0.12, () => {
    b.add(box(r * 2.1, 0.5, r * 2.1, { bevel: 0.05 }), 'sandstone', { at: [0, 0.05, 0], color: '#cf9a70' }); b.add(box(r * 1.7, 0.34, r * 1.7, { bevel: 0.05 }), 'sandstone', { at: [0, 0.44, 0], color: STONE }); b.add(box(w * 1.56, 0.12, w * 1.56, { bevel: 0.02 }), 'gold', { at: [0, 0.66, 0], color: GOLD, jitter: 0 });
    const top = broken ? h * 0.62 : h * 0.86, a = (q: number): number => w * 0.72 * (1 - 0.34 * (q / h)), P = (q: number, k = 1): V3[] => [[-a(q) * k, q, a(q) * k], [a(q) * k, q, a(q) * k], [a(q) * k, q, -a(q) * k], [-a(q) * k, q, -a(q) * k]];
    const A = P(0.68), B = P(top); if (broken) { B[0][1] += 0.18; B[1][1] -= 0.42; B[2][1] -= 0.16; B[3][1] += 0.40; } b.add(convex([...A, ...B], [[3, 2, 1, 0], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], ...(broken ? [[4, 5, 6], [4, 6, 7]] : [[4, 5, 6, 7]])], { bevel: broken ? 0 : 0.03, grain: 'y' }), 'sandstone', { color: STONE, jitter: 0 });
    if (!broken) { const c = a(top) * 1.1; b.add(box(c * 2.06, 0.13, c * 2.06, { bevel: 0.02 }), 'gold', { at: [0, top + 0.02, 0], color: GOLD, jitter: 0 }); tip(b, c, top + 0.08, h - top); } else for (const [q, k] of [[1.15, 0.30], [-0.95, 0.24], [0.4, 0.18]]) b.add(box(k, k * 0.8, k * 0.9, { bevel: 0.03 }), 'sandstone', { at: [q, 0.06, 1.15 - Math.abs(q) * 0.3], rot: [q, q * 3, 0.3], color: STONE });
  });
}
const tip = (b: Batch, c: number, y: number, h: number): void => { b.add(convex([[-c, y, c], [c, y, c], [c, y, -c], [-c, y, -c], [0, y + h, 0]], [[3, 2, 1, 0], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], { bevel: 0.015 }), 'gold', { color: '#ffd878', jitter: 0 }); };
function lostTip(b: Batch): void { const [, , r, h] = OBELISKS[0], w = r * 0.78, a = w * 0.72 * 0.78, c = a * 0.94; b.add(convex([[-a, 0.16, a], [a, -0.30, a], [a, -0.08, -a], [-a, 0.34, -a], [-c, 1.0, c], [c, 1.0, c], [c, 1.0, -c], [-c, 1.0, -c]], [[0, 2, 1], [0, 3, 2], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], {}), 'sandstone', { color: STONE, jitter: 0 }); b.add(box(c * 2.16, 0.13, c * 2.16, { bevel: 0.02 }), 'gold', { at: [0, 1.03, 0], color: GOLD, jitter: 0 }); tip(b, c * 1.06, 1.09, 0.95); for (const [x, y, z, k] of [[0.5, -0.66, 0.2, 0.17], [-0.35, -0.5, 0.35, 0.12], [0.05, -0.95, -0.1, 0.10]]) b.add(box(k, k, k * 0.8, { bevel: 0.02 }), 'sandstone', { at: [x, y, z], rot: [x * 2, y, z], color: PALE }); void h; }

/** She sits with her back to the dunes and looks at the market. The ear came off in a storm; nobody has dared to offer her a new one */
function cat(b: Batch): void {
  const [x, z] = CAT, y = ground(x, z); b.at([x, y - 0.05, z], -0.72, () => {
    b.add(prism(Array.from({ length: 8 }, (_, i): V2 => [Math.cos((i + 0.5) * 0.7854) * 1.08, Math.sin((i + 0.5) * 0.7854) * 1.2]), 0.34, { bevel: 0.06 }), 'sandstone', { color: '#cf9a70' }); b.add(prism(Array.from({ length: 8 }, (_, i): V2 => [Math.cos((i + 0.5) * 0.7854) * 0.94, Math.sin((i + 0.5) * 0.7854) * 1.06]), 0.10, { bevel: 0.02 }), 'terracotta.glazed', { at: [0, 0.32, 0], color: LAPIS, jitter: 0 });
    const f: Sdf = (x0, q, w) => { const u = Math.abs(x0); let d = egg(u, q, w, [0, 0.62, -0.14], [0.40, 0.56, 0.44]); d = smin(d, egg(u, q, w, [0, 1.02, 0.10], [0.28, 0.38, 0.27]), 0.16); d = smin(d, egg(u, q, w, [0.27, 0.30, -0.10], [0.20, 0.32, 0.42]), 0.10); d = smin(d, cap(u, q, w, [0.13, 0.95, 0.24], [0.14, 0.06, 0.40], 0.115, 0.085), 0.06); d = smin(d, egg(u, q, w, [0.145, 0.06, 0.50], [0.10, 0.07, 0.16]), 0.04); d = smin(d, cap(u, q, w, [0, 1.20, 0.12], [0, 1.46, 0.18], 0.17, 0.15), 0.08);
      d = smin(d, egg(u, q, w, [0, 1.62, 0.20], [0.27, 0.235, 0.25]), 0.05); d = smin(d, egg(u, q, w, [0.06, 1.545, 0.42], [0.085, 0.065, 0.08]), 0.04); d = smin(d, egg(u, q, w, [0.13, 1.66, 0.38], [0.09, 0.075, 0.06]), 0.03); const e = x0 > 0 ? cap(u, q, w, [0.15, 1.76, 0.14], [0.215, 2.10, 0.10], 0.115, 0.018) : cap(u, q, w, [0.15, 1.76, 0.14], [0.17, 1.86, 0.13], 0.11, 0.08); d = smin(d, e, 0.05); d = smin(d, cap(x0, q, w, [0.30, 0.10, -0.46], [0.58, 0.09, 0.02], 0.10, 0.09), 0.08); return smin(d, cap(x0, q, w, [0.58, 0.09, 0.02], [0.40, 0.09, 0.52], 0.09, 0.055), 0.06); };
    b.at([0, 0.40, 0], 0, () => { b.add(skin(f, [-0.75, -0.02, -0.75], [0.75, 2.2, 0.75], 0.055), 'sandstone', { color: '#eec295', jitter: 0 });
      b.add(ring(0.205, 0.045, 24, 7), 'gold', { at: [0, 1.30, 0.15], rot: [0.22, 0, 0], color: GOLD, jitter: 0 }); b.add(ball(0.065, 10), 'gold', { at: [0, 1.20, 0.37], color: GOLD, jitter: 0 }); b.add(ring(0.055, 0.016, 12, 5), 'gold', { at: [0.25, 1.90, 0.13], rot: [1.57, 0, 0.3], color: GOLD, jitter: 0 });
      for (const s of [-1, 1]) { b.add(ball(0.055, 10).scale(1.25, 0.72, 0.5), ['glow', { emissive: 0.5, night: 1, flicker: 0.03 }], { at: [s * 0.125, 1.655, 0.425], rot: [0, s * 0.3, s * 0.2], color: '#ff86b4', jitter: 0 }); b.add(tube([[s * 0.06, 1.645, 0.452], [s * 0.125, 1.70, 0.447], [s * 0.20, 1.69, 0.40], [s * 0.26, 1.72, 0.35]], 0.014, { around: 5 }), 'matte', { color: '#6a3a1c', jitter: 0 }); } b.add(convex([[-0.032, 1.585, 0.49], [0.032, 1.585, 0.49], [0, 1.55, 0.515], [0, 1.575, 0.46]], [[0, 2, 1], [0, 3, 2], [1, 2, 3], [0, 1, 3]], { bevel: 0 }), 'matte', { color: '#a8524a', jitter: 0 }); });
  });
}

/** Where you leave your carpet while you are at the market. Three are rolled and asleep; the fourth is not the kind that sleeps (its cloth, and the rolls', are in rugs.ts) */
function post(b: Batch, rugs: Rugs): void {
  const [x, z] = POST, y = ground(x, z), W = (p: V3): V3 => [x + p[0], y + p[1], z + p[2]];
  b.at([x, y, z], 0, () => { b.add(cyl(0.62, 0.56, 0.26, 8, { bevel: 0.05 }), 'sandstone', { at: [0, 0.02, 0], color: STONE }); b.add(tube([[0, 0, 0], [0.02, 1.5, 0], [0, 2.75, 0]], (t) => 0.10 - 0.03 * t, { around: 9, seg: 4 }), 'wood', { color: '#a3653c' }); for (const q of [0.55, 1.5, 2.5]) b.add(ring(0.105, 0.03, 14, 6), 'gold', { at: [0.01, q, 0], color: GOLD }); crescent(b, 0.24, [0, 2.72, 0]); b.add(tube([[-0.62, 2.30, 0], [0, 2.38, 0], [0.62, 2.30, 0]], 0.04, { around: 7 }), 'wood', { color: '#a3653c' }); starLamp(b, 0.17, [-0.60, 2.30, 0], 0.14); starLamp(b, 0.17, [0.60, 2.30, 0], 0.14); });
  for (const [i, a, l, r, d] of [[0, 2.5, 1.75, 0.17, 0], [1, 3.6, 1.95, 0.155, 3], [2, 1.25, 1.55, 0.18, 2]]) { const foot: V3 = [Math.sin(a) * 0.60, 0.16, -Math.cos(a) * 0.60], top: V3 = [Math.sin(a) * 0.20, l, -Math.cos(a) * 0.20], ax = new THREE.Vector3(top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]).normalize(), u = new THREE.Vector3(1, 0, 0).addScaledVector(ax, -ax.x).normalize(), v = new THREE.Vector3().crossVectors(ax, u), on = (t: number, an: number, q: number): V3 => [0, 1, 2].map((k) => lerp(foot[k], top[k], t) + (u.getComponent(k) * Math.cos(an) + v.getComponent(k) * Math.sin(an)) * q) as V3;
    rugs.add(d, (p, q) => W(on(q, p * T + i, r)), 14, 2); b.at([x, y, z], 0, () => { for (const e of [0, 1]) b.add(sheet(14, 1, (p, q) => { const c = on(e, e ? p * T : -p * T, r * (1 - q) * 0.98); return c; }), 'knit', { color: ['#7c2230', '#22356f', '#b7652f'][i], jitter: 0 }); for (const e of [0.3, 0.72]) b.add(tube(Array.from({ length: 11 }, (_, k) => on(e, (k / 10) * T, r + 0.012)), 0.018, { around: 5, seg: 20 }), 'gold', { color: GOLD }); }); }
  // it has pulled its rope as far as it goes
  const c: V3 = [1.95, 1.55, 0.55]; rugs.add(4, (p, q) => { const t = (q - 0.5) * 2.5, s = (p - 0.5) * 1.35; return W([c[0] + t * 0.86 + s * 0.2, c[1] + 0.16 * t + 0.10 * Math.sin(q * 6), c[2] - t * 0.16 + s * 0.98]); }, 8, 18, (_p, q) => 2 + q); b.add(rope(W([0.06, 1.5, 0]), W([c[0] - 1.05, c[1] - 0.16, c[2] + 0.2]), 0.02, 0.10), 'rope', { color: '#f0d9a0' });
}

/** Mosaic of a star, flat in the middle of the market, and round it the ten signs: how long until the Sand Spirit wakes (write) */
const mosaicY = (): number => { let y = -9; for (let i = 0; i < 24; i++) for (const r of [0, 0.8, 1.6]) y = Math.max(y, ground(MOSAIC[0] + Math.cos(i * 0.2618) * r, MOSAIC[1] + Math.sin(i * 0.2618) * r)); return y + 0.02; };
function mosaic(b: Batch): void {
  const y = mosaicY(); b.at([MOSAIC[0], y, MOSAIC[1]], 0, () => {
    const flat = (o: V2[], h: number, s: Parameters<Batch['add']>[1], c: string, rot = 0): void => { b.at([0, h, 0], [-Math.PI / 2, 0, rot], () => b.add(extrude(o, 0.03, { bevel: 0 }), s, { color: c, jitter: 0.02 })); }, circle = (r: number, n = 40): V2[] => Array.from({ length: n }, (_, i): V2 => [Math.cos((i / n) * T) * r, Math.sin((i / n) * T) * r]);
    b.add(cyl(1.74, 1.68, 0.30, 32, { bevel: 0.04 }), 'sandstone', { at: [0, -0.24, 0], color: '#cf9a70', jitter: 0 }); b.add(ring(1.62, 0.045, 48, 6), 'gold', { at: [0, 0.06, 0], color: '#a8834c', jitter: 0 }); flat(circle(1.58), 0.065, 'terracotta', '#6d7390');   // quiet colours: whoever looks for a monster must not find a carpet
    for (let i = 0; i < 20; i++) flat([[-0.13, 1.56], [0, 1.38], [0.13, 1.56]], 0.082, 'terracotta', i % 2 ? '#dcc49a' : '#8f9fae', (i / 20) * T);
    flat(circle(0.66, 32), 0.082, 'terracotta', '#e2cda6'); flat(star(8, 0.62, 0.30), 0.095, 'terracotta', '#63719a'); flat(star(8, 0.44, 0.20, 0.3927), 0.108, 'terracotta', '#b9867c'); flat(star(4, 0.34, 0.10), 0.121, 'gold', '#cfa75e');
  });
}

/** Planks, a gangway and a bell, on the top of the mountain. The caravan that ties up here has no camels of its own */
export const DECK = 0.55;
function dock(b: Batch, rugs: Rugs): void {
  const R = b.rng, [x, z] = DOCK, y = ground(x, z), D = DECK, wood = (c = '#b9825a') => ({ color: c, jitter: 0.12 }); b.at([x, y, z], 0, () => {
    for (let i = 0; i < 9; i++) b.add(box(4.3 + R.range(-0.15, 0.2), 0.12, 0.40, { bevel: 0.02, grain: 'x', wobble: 0.01, rng: R }), 'wood.old', { at: [0, D, -1.75 + i * 0.44], ...wood() }); for (const q of [-1.7, 0, 1.7]) b.add(box(0.22, 0.2, 4.0, { bevel: 0.03, grain: 'z' }), 'wood.old', { at: [q, D - 0.15, 0], ...wood('#94623f') }); for (const q of [-1.9, 1.9]) for (const w of [-1.6, 1.6]) b.add(tube([[q, -0.9, w], [q, D + 0.9, w]], 0.11, { around: 8 }), 'wood.old', wood('#94623f'));
    // the gangway: six lengths out over the edge, each a little higher than the last, held up by two struts from the cliff
    for (let i = 0; i < 15; i++) b.add(box(1.25 + R.range(-0.05, 0.08), 0.09, 0.40, { bevel: 0.02, grain: 'x', rng: R }), 'wood.old', { at: [0, D + 0.02 + i * 0.045, -2.1 - i * 0.44], rot: [0.10, 0, R.range(-0.02, 0.02)], ...wood('#c68f62') }); for (const s of [-1, 1]) { b.add(tube([[s * 0.5, D - 0.14, -1.6], [s * 0.5, D + 0.5, -8.4]], 0.085, { around: 7 }), 'wood.old', wood('#94623f')); b.add(tube([[s * 0.5, -2.6, -2.6], [s * 0.5, D + 0.2, -5.6]], 0.08, { around: 7 }), 'wood.old', wood('#94623f')); const P = (k: number): V3 => [s * 0.62, D + 0.95 + k * 0.17, -2.1 - k * 2.0]; for (let k = 0; k < 4; k++) { const p = P(k); b.add(tube([[p[0], p[1] - 0.95, p[2]], p], 0.055, { around: 7 }), 'wood.old', wood('#94623f')); b.add(ball(0.08, 8), 'gold', { at: [p[0], p[1] + 0.05, p[2]], color: GOLD }); if (k) b.add(rope(P(k - 1), p, 0.025, 0.16), 'rope', { color: '#f0d9a0' }); } }
    // two tall lights to steer by, a bollard with the rope of somebody who will be back, a bell, cargo marked with stars
    for (const s of [-1, 1]) { b.add(tube([[s * 1.9, D + 0.8, 1.6], [s * 1.9, 3.9, 1.6], [s * 1.6, 4.35, 1.6], [s * 1.2, 4.2, 1.6]], (t) => 0.10 - 0.04 * t, { around: 8, seg: 10 }), 'wood.old', wood('#94623f')); starLamp(b, 0.36, [s * 1.2, 4.2, 1.6], 0.3); } b.add(ring(0.20, 0.07, 16, 7), 'rope', { at: [-1.9, D + 0.55, -1.6], color: '#f0d9a0' });
    for (const [q, w, s, c] of [[1.35, 1.0, 0.62, '#c98a54'], [1.15, 0.25, 0.48, '#b97a4a'], [1.38, 0.95, 0.42, '#d9a064']] as const) { const h = s === 0.42 ? 0.62 + 0.27 : s / 2 + 0.06; b.at([q, D + h, w], q, () => { b.add(box(s, s, s, { bevel: 0.03 }), 'wood.old', { color: c }); for (const f of [0, 1]) b.at([0, 0, 0], f * 1.5708, () => b.add(extrude(star(4, s * 0.34, s * 0.11), 0.03, { bevel: 0 }), 'gold', { at: [0, 0, s / 2 + 0.01], color: GOLD })); }); }
    silks(b, [-0.55, D + 0.06, 1.2], 1.5708); brassLantern(b, 0.5, [-1.9, D + 0.92, -1.6]);
  });
  // their carpet: as big as a boat, loaded, and tied so that it does not leave without them
  const c: V3 = [x - 4.7, y + D + 0.35, z - 0.2], L = 2.3, W = 1.5; rugs.add(1, (p, q) => { const s = (p - 0.5) * 2 * W, t = (q - 0.5) * 2 * L, e = Math.abs(t / L) ** 4; return [c[0] + s, c[1] + 0.34 * e, c[2] + t]; }, 8, 20, () => 1.8); b.at([c[0], c[1] + 0.16, c[2]], 0.1, () => { chest(b, 1.15, [0.05, 0.02, 0.75], 0.1); chest(b, 0.7, [-0.62, 0.02, -0.15], 1.3); silks(b, [0.35, 0.02, -0.7], 0.2); starLamp(b, 0.24, [0.1, 1.5, 1.5], 0.1); b.add(tube([[0.1, 0.0, 1.75], [0.12, 1.1, 1.85], [0.1, 1.52, 1.5]], 0.035, { around: 6 }), 'wood', { color: '#94623f' }); }); b.add(rope([x - 1.9, y + D + 0.55, z - 1.6], [c[0] + W * 0.9, c[1] + 0.05, c[2] - 1.5], 0.03, 0.2), 'rope', { color: '#f0d9a0' });
}

/** a caravan chest: dark wood, a round lid, bands of old gold and a star for a lock */
function chest(b: Batch, s: number, at: V3, rot: number): void { b.at(at, rot, () => { b.add(box(0.86 * s, 0.42 * s, 0.54 * s, { bevel: 0.03 * s }), 'wood.old', { at: [0, 0.21 * s, 0], color: '#8a5236' }); b.add(cyl(0.27 * s, 0.27 * s, 0.84 * s, 14, { bevel: 0.02 * s }).rot(0, 0, Math.PI / 2).scale(1, 0.72, 1), 'wood.old', { at: [0, 0.42 * s, 0], color: '#9c6040' }); for (const q of [-0.3, 0, 0.3]) { b.add(cyl(0.285 * s, 0.285 * s, 0.08 * s, 14, { bevel: 0 }).rot(0, 0, Math.PI / 2).scale(1, 0.74, 1), 'gold', { at: [q * s, 0.42 * s, 0], color: '#d8a850', jitter: 0 }); b.add(box(0.08 * s, 0.42 * s, 0.57 * s, { bevel: 0 }), 'gold', { at: [q * s, 0.21 * s, 0], color: '#d8a850', jitter: 0 }); } for (const f of [1, -1]) b.add(extrude(star(4, 0.15 * s, 0.05 * s), 0.05 * s, { bevel: 0 }), 'gold', { at: [0, 0.40 * s, f * 0.30 * s], color: '#ffe09a', jitter: 0 }); }); }
/** five bolts of silk, rolled, tied twice */
function silks(b: Batch, at: V3, rot: number): void { b.at(at, rot, () => { ([[-0.27, 0.14, '#b8405e'], [0.02, 0.14, '#33509a'], [0.31, 0.14, '#d99a48'], [-0.12, 0.385, '#3f8f8c'], [0.17, 0.385, '#7c4c94']] as const).forEach(([x, y, c], i) => { const l = 1.15 - 0.08 * (i % 3); b.add(cyl(0.138, 0.138, l, 14, { bevel: 0.015 }).rot(Math.PI / 2, 0, 0), 'silk', { at: [x, y, 0], color: c, jitter: 0 }); for (const e of [-1, 1]) { b.add(cyl(0.05, 0.05, 0.03, 8, { bevel: 0 }).rot(Math.PI / 2, 0, 0), 'gold', { at: [x, y, e * (l / 2 + 0.01)], color: GOLD, jitter: 0 }); b.add(ring(0.142, 0.014, 14, 5).rot(Math.PI / 2, 0, 0), 'gold', { at: [x, y, e * l * 0.3], color: GOLD, jitter: 0 }); } }); }); }

export function wonders(b: Batch, rugs: Rugs): void {
  sun(b); wyrm(b); cat(b); post(b, rugs); mosaic(b); dock(b, rugs); OBELISKS.forEach((o, i) => obelisk(b, o, i === 0));
  const [x, z, , h] = OBELISKS[0], y = ground(x, z) + h * 0.62 + 0.75; b.node('lost tip', [x, y, z], [0.05, 0.3, -0.16], lostTip, (o, t) => { o.position.y = y + 0.13 * Math.sin(t * 0.9); o.rotation.y = 0.3 + 0.25 * Math.sin(t * 0.31); });
}
/** Everything that is written. Channels: 0 how near the Sand Spirit is (the mosaic) · 1 the obelisks: they fill from the foot while it gathers itself, and glow at night · 2 the front of the mountain, at night */
export function write(r: Runes): void {
  r.ring(MOSAIC[0], mosaicY() + 0.10, MOSAIC[1], 1.42, 0);
  OBELISKS.forEach(([x, z, q, h], k) => { const y = ground(x, z), c = Math.cos(0.12), s = Math.sin(0.12), w = q * 0.78, top = k ? 0.78 : 0.5, n = k ? 5 : 4; for (const face of [0, 1]) for (let i = 0; i < n; i++) { const a = 0.12 + face * (k ? -1.5708 : 1.5708), ca = Math.cos(a), sa = Math.sin(a), yy = 1.15 + (i / (n - 1)) * (h * top - 1.25); r.glyph(i * 2 + k * 3 + face, 0.40, (u, v) => { const d = w * 0.72 * (1 - 0.34 * ((yy + v) / h)) + 0.015; return [x + ca * u + sa * d, y + yy + v, z - sa * u + ca * d]; }, { ch: 1, t: (i + 0.5) / n * 0.9, w: 0.055 }); } void c; void s; });
  // ten signs on the rings over the door of the mountain
  { const c = Math.cos(FACADE.rot), s = Math.sin(FACADE.rot), P = (x: number, y: number, z: number): V3 => [FACADE.x + x * c + z * s, FLOOR + y, FACADE.z - x * s + z * c]; for (let i = 0; i < 10; i++) { const a = (i / 10) * T, q = Math.sin(a), k = Math.cos(a), R = 0.95; r.glyph(i, 0.42, (u, v) => P(q * (R + v) + k * u, 6.72 + k * (R + v) - q * u, -0.18), { ch: 2, t: 0.1 + 0.07 * i, w: 0.06 }); } }
  void smooth; void log;
}
