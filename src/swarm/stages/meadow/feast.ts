/** Midsummer: the pole, the tables, the lights over the grass, the floor by the brook where nobody dances any more, and a swing. */
import { Batch, ball, beam, bench, box, bunting, catenary, cyl, extrude, flag, lantern, lathe, leanRoof, plankBridge, rope, sheet, stool, table, tube, type V3 } from '@/kit';
import { BRIDGE, BRIDGE_Y, DANCE, LIGHTPOLES, POLE, STAGE, STONES, TABLES, brookY, ground, lampPosts } from './land';
import { WHITE, at, garland, wreath } from './props';
import type { Quarter } from './farm';

const FLOWERS = ['#fff6ea', '#f2b8cc', '#8fb4f4', '#ffe08a', '#e06a7c'], T = Math.PI * 2;
const RIBBONS = ['#e2574c', '#f6eee0', '#4f7fc0', '#f2c45c', '#e79ab4', '#f6eee0', '#6fb08a', '#b78ad8'];

export function maypole(b: Batch): void {
  const R = b.rng, H = 10.4; b.at(at(POLE.x, POLE.z), 0, () => {
    for (let k = 0; k < 9; k++) { const a = (k / 9) * T; b.add(ball(R.range(0.26, 0.36), 7, 0.75), 'rock', { at: [Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62], color: '#b9bcc8', jitter: 0.1 }); }
    b.add(tube([[0, 0, 0], [0, H, 0]], (t) => 0.24 - 0.1 * t, { around: 9 }), 'wood.paint', { color: '#f1ead9' });
    garland(b, Array.from({ length: 60 }, (_, i): V3 => { const t = i / 59, a = t * T * 6; return [Math.sin(a) * (0.31 - 0.09 * t), 0.3 + t * (H - 1), Math.cos(a) * (0.31 - 0.09 * t)]; }), 0.17, FLOWERS, 2.2);
    // the arm and its two wreaths, a third one lying flat where the ribbons begin
    b.at([0, 0, 0], 0.18, () => {
      b.add(beam([-2.9, 7.5, 0], [2.9, 7.5, 0], 0.17, 0.17), 'wood.paint', { color: '#f1ead9' }); garland(b, [[-2.9, 7.55, 0], [2.9, 7.55, 0]], 0.27, FLOWERS, 5); for (const s of [-1, 1]) { garland(b, [[s * 2.75, 7.6, 0], [s * 1.4, 8.5, 0], [0, 9.3, 0]], 0.2, FLOWERS, 4); b.node('wreath' + s, [s * 2.55, 7.35, 0], 0, (n) => { n.add(rope([0, 0, 0], [0, -0.42, 0], 0.04), 'rope'); n.at([0, -1.55, 0], 0, () => wreath(n, 1.0, 0.28, FLOWERS)); for (const x of [-0.16, 0.1]) n.add(sheet(1, 5, (u, v) => [x + (u - 0.5) * 0.2, -2.7 - v * 1.1, 0.05 * Math.sin(v * 5)], { sway: (_u, v) => [0.5, 0, 0.6, v] }), 'silk', { color: x < 0 ? '#e2574c' : '#f6eee0' }); }, (o, t) => { o.rotation.z = Math.sin(t * 0.9 + s) * 0.05; o.rotation.y = Math.sin(t * 0.5 + s * 2) * 0.2; }); }
    });
    b.at([0, 8.35, 0], [Math.PI / 2, 0, 0], () => wreath(b, 0.75, 0.25, FLOWERS));
    RIBBONS.forEach((c, i) => { const a = (i / RIBBONS.length) * T + 0.2, L = 1.9 + 0.5 * ((i * 7) % 3) / 2, x = Math.sin(a), z = Math.cos(a); b.add(sheet(1, 9, (u, v) => { const r = 0.6 + L * Math.pow(v, 1.35), w = (u - 0.5) * 0.3, y = 8.3 - v * (4.9 + 0.5 * (i % 2)); return [x * r + z * w, y, z * r - x * w]; }, { sway: (_u, v) => [x * 0.5 + z * 0.5, 0.12, z * 0.5 - x * 0.5, v * v] }), 'silk', { color: c }); });
    flag(b, { at: [0, H, 0], kind: 'pennant', color: '#b8322c', color2: '#efe6d2', w: 2.2, fh: 0.5, h: 1.1 }); b.add(ball(0.17, 10), 'gold', { at: [0, H, 0] });
  });
  // lights over the grass, from the pole outward
  const top: V3 = at(POLE.x, POLE.z, 6.6); for (const [x, z] of LIGHTPOLES) { const p = at(x, z); b.add(tube([p, [p[0], p[1] + 3.7, p[2]]], 0.085, { around: 6 }), 'wood.paint.worn', { color: WHITE }); b.add(ball(0.14, 8), 'gold', { at: [p[0], p[1] + 3.75, p[2]] }); bunting(b, top, [p[0], p[1] + 3.6, p[2]], { kind: 'bulbs', sag: 1.5, every: 1.15 }); }
  b.light(at(POLE.x, POLE.z, 4.6), { color: '#ffce8a', intensity: 30, radius: 17, priority: 3, flicker: 0.05 });
  for (const [x, z, rot] of TABLES) feast(b, x, z, rot);
}
/** A long table laid for sixteen. What is left is a cake nobody dared to start on. */
function feast(b: Batch, x: number, z: number, rot: number): void {
  const R = b.rng; b.at(at(x, z), rot, () => {
    table(b, { w: 4.6, d: 1.05, h: 0.86, cloth: '#f4efe4' }); for (const s of [-1, 1]) bench(b, { at: [0, 0, s * 1.0], w: 4.2, color: '#5f8fb4' }); b.add(sheet(8, 1, (u, v) => [(u - 0.5) * 4.7, 0.895, (v - 0.5) * 0.34]), 'silk', { color: '#c4473e' });
    for (let k = 0; k < 7; k++) b.add(cyl(0.36 - k * 0.045, 0.36 - k * 0.045, 0.1, 14), 'cork', { at: [0.1, 0.9 + k * 0.095, 0], color: '#e8c48a' }); b.add(ball(0.05, 6), 'gold', { at: [0.1, 1.6, 0] });
    for (const [u, w] of [[-1.7, 0], [-0.8, 0.1], [1.0, -0.08], [1.8, 0.05]]) { b.add(cyl(0.05, 0.05, 0.3, 7), 'linen', { at: [u, 0.89, w], color: '#fff4dc' }); b.add(lathe([[0.05, 0], [0.075, 0.08], [0, 0.22]], 7), 'glow.fire', { at: [u, 1.2, w] }); }
    for (let k = 0; k < 10; k++) { const u = (k % 5) * 0.86 - 1.75, s = k < 5 ? 1 : -1; b.add(cyl(0.15, 0.17, 0.03, 12), 'ceramic', { at: [u, 0.9, s * 0.36], color: '#f7f4ee' }); if (R.chance(0.6)) b.add(cyl(0.05, 0.065, 0.17, 8), 'enamel', { at: [u + 0.24, 0.9, s * 0.3], color: '#d8e4ec' }); }
    b.add(lathe([[0, 0], [0.17, 0], [0.13, 0.2], [0.08, 0.32], [0.11, 0.4]], 10), 'ceramic', { at: [-1.25, 0.9, 0], color: '#5b83b0' }); for (let k = 0; k < 7; k++) b.add(ball(R.range(0.09, 0.13), 6), 'silk', { at: [-1.25 + R.range(-0.2, 0.2), 1.42 + R.range(-0.08, 0.2), R.range(-0.2, 0.2)], color: R.pick(FLOWERS) });
    b.light([0, 1.7, 0], { color: '#ffc06a', intensity: 11, radius: 7, flicker: 0.25 });
  });
}
export function lamps(q: Quarter): void { for (const [x, z, r] of lampPosts) { const b = q(x, z); lantern(b, { at: at(x, z), rot: r, kind: 'post', h: 2.3, light: 0 }); b.light(at(x, z, 2.0), { color: '#ffb860', intensity: 27, radius: 10.5, flicker: 0.08 }); } }

export function dance(b: Batch): void {
  const D = DANCE, y = ground(D.x, D.z), R = b.rng, n = 26, w = (D.r * 2) / n; b.at([D.x, y, D.z], 0, () => {
    for (let i = 0; i < n; i++) { const z = ((i + 0.5) / n) * 2 * D.r - D.r, half = Math.min(D.r, D.r * 1.4142 - Math.abs(z)); b.add(box(half * 2 - 0.02, 0.09, w * 0.97, { rng: R, wobble: 0.006 }), 'wood', { at: [0, D.up - 0.045, z], color: '#c49a6c', jitter: 0.11 }); }
    const c: [number, number][] = Array.from({ length: 8 }, (_, k) => { const a = ((k + 0.5) / 8) * T, r = D.r / Math.cos(T / 16); return [Math.sin(a) * r, Math.cos(a) * r]; });
    c.forEach(([x, z], k) => { const [u, v] = c[(k + 1) % 8]; b.add(beam([x, D.up - 0.24, z], [u, D.up - 0.24, v], 0.14, 0.42), 'wood.old'); b.add(tube([[x * 1.02, -0.2, z * 1.02], [x * 1.02, 3.5, z * 1.02]], 0.085, { around: 6 }), 'wood.paint.worn', { color: WHITE }); garland(b, [[x * 1.02, 2.9, z * 1.02], [x * 1.02, 3.5, z * 1.02]], 0.17, FLOWERS, 7); bunting(b, [x * 1.02, 3.45, z * 1.02], [u * 1.02, 3.45, v * 1.02], { kind: k % 2 ? 'bulbs' : 'flags', sag: 0.45, every: k % 2 ? 0.8 : 0.55, colors: ['#d8564a', '#f3ead8', '#5b88bc', '#eec468'] }); });
    b.light([0, 3.2, 0], { color: '#ffc676', intensity: 44, radius: 15, priority: 2.8 });
  });
  // the band has gone; the fiddle has stayed to see how it ends
  b.at(at(STAGE.x, STAGE.z), 0, () => {
    const W = STAGE.hx * 2 - 0.2, Z = STAGE.hz * 2; b.add(box(W, 0.55, Z), 'wood.old', { at: [0, 0.27, 0] }); for (let i = 0; i < 12; i++) b.add(box(W / 12 - 0.02, 0.05, Z + 0.1), 'wood', { at: [((i + 0.5) / 12 - 0.5) * W, 0.57, 0], jitter: 0.1 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(box(0.16, 3 - (z > 0 ? 0 : -0.7), 0.16, { grain: 'y' }), 'wood.paint', { at: [x * (W / 2 - 0.12), 0.55 + (z > 0 ? 1.5 : 1.85), z * (Z / 2 - 0.12)], color: WHITE }); leanRoof(b, { at: [0, 4.25, -Z / 2 - 0.2], w: W + 0.8, d: Z + 0.9, drop: 0.75, cover: 'shingle', color: '#8a7a78' });
    garland(b, catenary([-W / 2, 3.4, Z / 2], [0, 3.4, Z / 2 + 0.05], 0.4, 7), 0.16, FLOWERS, 5); garland(b, catenary([0, 3.4, Z / 2 + 0.05], [W / 2, 3.4, Z / 2], 0.4, 7), 0.16, FLOWERS, 5); stool(b, { at: [-1.2, 0.6, 0.3], h: 0.6, r: 0.28 }); stool(b, { at: [1.1, 0.6, 0.1], h: 0.6, r: 0.28 });
    b.at([-1.2, 1.24, 0.3], [-Math.PI / 2 + 0.25, 0.3, 0], () => { b.add(extrude([[-0.2, -0.32], [0.2, -0.32], [0.23, -0.12], [0.12, 0.02], [0.17, 0.22], [0, 0.3], [-0.17, 0.22], [-0.12, 0.02], [-0.23, -0.12]], 0.1), 'wood.varnish', { color: '#b0622c' }); b.add(box(0.07, 0.62, 0.06), 'wood.dark', { at: [0, 0.56, 0.05] }); });
    b.add(box(0.75, 0.5, 0.35), 'lacquer', { at: [1.1, 1.45, 0.1], color: '#b53a30' }); b.add(box(0.5, 0.42, 0.37), 'felt', { at: [1.1, 1.45, 0.1], color: '#26304a' }); lantern(b, { at: [0, 3.55, 0.2], kind: 'hang', light: 1.6 });
  });
  plankBridge(b, { at: [BRIDGE.x, BRIDGE_Y, BRIDGE.z], rot: BRIDGE.rot, len: BRIDGE.half * 2 + 0.5, w: BRIDGE.w, rise: BRIDGE.up, color: '#b9b2a4' });
}
/** The glade in the north: lanterns from birch to birch, and a swing. */
export function glade(b: Batch): void {
  const s = [[-10, -48.6], [-0.8, -49.2], [8.4, -49.4], [15.4, -47.6]]; for (let k = 1; k < s.length; k++) bunting(b, at(s[k - 1][0], s[k - 1][1], 3.7), at(s[k][0], s[k][1], 3.7), { kind: 'lanterns', sag: 0.9, every: 1.5, colors: ['#ffd9a0', '#ffc4b8', '#fff0c8'] });
  b.light(at(3.8, -47.6, 3), { color: '#ffcb8c', intensity: 24, radius: 13, priority: 1.8 }); b.light(at(-5.4, -47.8, 3), { color: '#ffcb8c', intensity: 12, radius: 9 });
  b.at(at(-5.4, -46.6), 0.1, () => { for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) b.add(tube([[x + Math.sign(x) * 0.25, -0.1, z * 0.95], [x, 3.5, 0]], 0.1, { around: 7 }), 'birch'); b.add(tube([[-1.9, 3.48, 0], [1.9, 3.52, 0]], 0.11, { around: 7 }), 'birch'); garland(b, [[-1.5, 3.55, 0], [1.5, 3.58, 0]], 0.17, FLOWERS, 6);
    b.node('swing', [0, 3.4, 0], 0, (n) => { for (const x of [-0.55, 0.55]) n.add(rope([x, 0, 0], [x, -2.75, 0], 0.045), 'rope'); n.add(box(1.35, 0.09, 0.42), 'wood.paint', { at: [0, -2.77, 0], color: '#c4473e' }); for (const x of [-0.55, 0.55]) garland(n, [[x, -0.3, 0], [x, -1.7, 0]], 0.12, FLOWERS, 5); }, (o, t) => { o.rotation.x = 0.26 * Math.sin(t * 1.55); }); });
  bench(b, { at: at(12.4, -45.8), rot: -0.4, w: 2.2, kind: 'log' });
}
/** flat stones across the brook, for whoever has good shoes */
export function crossing(b: Batch): void { for (const [x, z, r] of STONES) b.add(cyl(r * 1.02, r * 0.93, 0.5, 9).warp((p) => { p[0] *= 1 + 0.12 * Math.sin(x * 9 + p[2] * 3); }), 'rock', { at: [x, brookY(z) - 0.37, z], color: '#c3c6d0', jitter: 0.08 }); }
