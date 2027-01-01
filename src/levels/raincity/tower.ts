/** The clock tower: granite foot, a shaft of indigo stone, a dial of moon glass with the twelve signs, and on top no roof at all: an open crown of two great horns in which the Hearth of the rain city burns. */
import * as THREE from 'three';
import { ball, box, cyl, extrude, lathe, ring, shade, tube, type Batch, type V2, type V3 } from '@/kit';
import type { Engine } from '@/render/engine';
import type { Patch } from '@/render/patch';
import { GLYPHS, Hearth } from '@/view/hearth';
import type { LevelDef } from '../types';
import { TOWER, UPPER } from './plan';
import { gasLamp, loft, plan4 } from './parts';
import { win } from './facade';
import type { Panes } from './rooms';
import type { Glow } from './glow';
import { ink, runeBoard } from './runes';
import { signPaint, type Signs } from './signs';

const R1 = 1.62, W = TOWER.w, BRICK = '#4c5a98', TRIM = '#e4dccb', COP = '#58b8a6', HORN = '#3d6aa6';
const dial = (g: CanvasRenderingContext2D, w: number, h: number): void => {
  const r = w / 2; g.translate(r, h / 2); const q = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); q.addColorStop(0, '#fffdf2'); q.addColorStop(0.72, '#ffeec4'); q.addColorStop(1, '#ffcf8c'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#2b2a5c';
  g.lineWidth = r * 0.025; for (const k of [0.95, 0.83]) { g.beginPath(); g.arc(0, 0, r * k, 0, 7); g.stroke(); } for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.lineWidth = r * (i % 5 ? 0.012 : 0.045); g.beginPath(); g.moveTo(Math.sin(a) * r * 0.84, -Math.cos(a) * r * 0.84); g.lineTo(Math.sin(a) * r * 0.94, -Math.cos(a) * r * 0.94); g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ink(g, i % 10, Math.sin(a) * r * 0.67, -Math.cos(a) * r * 0.67, r * (i % 3 ? 0.17 : 0.25), 0.14); } ink(g, 'drop', 0, r * 0.34, r * 0.2, 0.12); ink(g, 'moon', 0, -r * 0.34, r * 0.2, 0.12);
};
export function tower(b: Batch, P: Panes, S: Signs, glow: Glow[]): void {
  const R = b.rng; b.at([TOWER.x, UPPER, TOWER.z], 0, () => {
    const w = W / 2, f = (k: number) => (g: number): V2[] => plan4(w * k + g, w * k + g, 0.06 + Math.max(0, g) * 0.3, 1);
    // granite foot, rusticated blocks with a deep portal toward the square
    for (const [yaw, front] of [[0, true], [Math.PI / 2, false], [-Math.PI / 2, false], [Math.PI, true]] as [number, boolean][]) b.at([0, 0, 0], yaw, () => { let y = 0; for (let r = 0; r < 7; r++) { const h = r === 0 ? 0.56 : 0.47, off = r % 2 ? 0.5 : 0; for (let k = -1; k < 5; k++) { let a = -w - 0.1 + (k + off) * 1.06, c = a + 1.045; a = Math.max(a, -w - 0.1); c = Math.min(c, w + 0.1); if (c - a < 0.12) continue; if (front && y < 2.6) { const hole = y + h * 0.5 > 1.75 ? Math.sqrt(Math.max(0, 1.0 - (y + h * 0.5 - 1.75) ** 2)) + 0.14 : 1.1; if (a < hole && c > -hole) { if (a < -hole) c = Math.min(c, -hole); else if (c > hole) a = Math.max(a, hole); else continue; if (c - a < 0.1) continue; } } b.add(box(c - a - 0.03, h - 0.03, 0.44, { bevel: 0.055, skip: ['-z'], wobble: 0.012, rng: R }), 'granite', { at: [(a + c) / 2, y + h / 2, w - 0.12], color: '#8288a6', jitter: 0.09 }); } y += h; } });
    b.add(box(W - 0.2, 3.4, W - 0.6, { bevel: 0 }), 'mortar', { at: [0, 1.7, -0.25], color: '#4a4642' }); b.add(loft(f(1), [[0.1, 3.36], [0.22, 3.42], [0.24, 3.55], [0.12, 3.62], [0.02, 3.72]], { cap: true }), 'limestone', { color: TRIM });
    // the portal: two leaves, a fanlight, voussoirs, a keystone with a raindrop
    b.at([0, 0, w - 0.42], 0, () => { for (const s of [-1, 1]) { b.add(box(0.92, 1.78, 0.09, { bevel: 0.012 }), 'wood.paint.new', { at: [s * 0.47, 0.98, 0], color: '#7a2c46' }); for (const [y, ph] of [[0.5, 0.6], [1.35, 0.78]]) b.add(box(0.62, ph, 0.05, { bevel: 0.018, skip: ['-z'] }), 'wood.paint.new', { at: [s * 0.47, y, 0.05], color: '#96405a' }); b.add(ring(0.075, 0.016, 14, 6).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [s * 0.14, 1.02, 0.07] }); }
      b.at([0, 1.86, 0.02], 0, () => { P.add(b, { w: 1.9, h: 0.93, arch: true, tint: '#ffbf6a', curtain: null, lit: 1.3 }); for (let k = 1; k < 6; k++) { const a = (k / 6) * Math.PI; b.add(tube([[Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.02], [Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0.02]], 0.022, { around: 5, smooth: false }), 'iron'); } b.add(ring(0.2, 0.025, 14, 5, Math.PI).rot(-Math.PI / 2, 0, 0), 'iron', { at: [0, 0, 0.02] }); }); });
    for (let k = 0; k < 11; k++) { const a = ((k + 0.5) / 11) * Math.PI, key = k === 5; b.add(box(key ? 0.62 : 0.48, 0.3, 0.52, { bevel: 0.035 }), 'limestone', { at: [Math.cos(a) * 1.26, 1.76 + Math.sin(a) * 1.26, w - 0.08], rot: [0, 0, a], color: key ? '#ddd3bd' : TRIM, jitter: 0.06 }); } for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.add(box(0.46, 0.42, 0.5, { bevel: 0.035 }), 'limestone', { at: [s * 1.24, 0.22 + k * 0.43, w - 0.08], color: TRIM, jitter: 0.06 }); b.add(lathe([[0, -0.13], [0.09, -0.1], [0.12, -0.02], [0.07, 0.1], [0, 0.24]], 12), 'brass.polished', { at: [0, 3.06, w + 0.22] });
    for (let k = 0; k < 2; k++) b.add(box(3.3 - k * 0.7, 0.15, 1.15 - k * 0.45, { bevel: 0.03 }), 'granite', { at: [0, 0.07 + k * 0.14, w + 0.35 - k * 0.18], color: '#93908b' });
    rear(b, P, glow);
    // brick shaft with pale corner stones
    b.add(loft(f(0.93), [[0, 3.6], [0, 5.5]]), 'wall.brick', { color: BRICK }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 5; k++) { const q = k % 2 ? 0.34 : 0.56, p = k % 2 ? 0.56 : 0.34; b.add(box(q, 0.35, p, { bevel: 0.025 }), 'limestone', { at: [sx * (w * 0.93 + 0.035 - q / 2), 3.9 + k * 0.38, sz * (w * 0.93 + 0.035 - p / 2)], color: TRIM, jitter: 0.06 }); }
    b.at([0, 0, w * 0.93], 0, () => { for (const x of [-1.15, 1.15]) win(b, P, { x, y: 3.98, w: 0.5, h: 1.15, arch: true, panes: [2, 3], tint: '#ffb45e', curtain: null, scene: x < 0 ? 'books' : 'none' }, { frame: '#d9cfb8', trim: TRIM, brick: '#5a66a4' }); b.add(box(1.25, 0.62, 0.09, { bevel: 0.03 }), 'gold', { at: [0, 4.55, 0.05] }); S.add(b, 'anno', 1.05, 0.44, runeBoard([3, 0, 7], '#2b3468', '#ffe2a0', false), { at: [0, 4.55, 0.1], glow: 0.4 }); });
    // clock floor
    const cy = TOWER.dial; b.add(loft(f(1), [[-0.12, 5.42], [0.1, 5.5], [0.14, 5.62], [0.02, 5.7]], { cap: true }), 'limestone', { color: TRIM }); b.add(loft(f(0.97), [[0, 5.6], [0, 9.45]]), 'wall.brick', { color: shade(BRICK, 0.94) });
    for (const [yaw, main] of [[0, 1], [Math.PI / 2, 0], [-Math.PI / 2, 0]] as [number, number][]) b.at([0, cy, 0], yaw, () => { const z = w * 0.97; b.add(extrude(sq(2.16, R1 + 0.06), 0.16, { bevel: 0.04, holes: [circle(R1 + 0.02)] }), 'limestone', { at: [0, 0, z + 0.03], color: TRIM }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(ball(0.17, 10, 1), 'gold', { at: [s * 1.78, t * 1.78, z + 0.1] }); b.add(ring(R1 + 0.02, 0.1, 48, 8).rot(Math.PI / 2, 0, 0), 'gold', { at: [0, 0, z + 0.12] }); b.add(ring(R1 + 0.2, 0.05, 48, 6).rot(Math.PI / 2, 0, 0), 'copper.patina', { at: [0, 0, z + 0.12], color: COP }); if (!main) { S.add(b, 'dial', R1 * 2, R1 * 2, dial, { at: [0, 0, z + 0.03], glow: 0.55, px: 150 }); for (const [a, l, q] of [[1.1, 0.85, 0.09], [-0.5, 1.2, 0.06]]) b.add(box(q, l, 0.03, { bevel: 0.01 }).move(0, l / 2 - 0.15, 0), 'iron', { at: [0, 0, z + 0.1], rot: [0, 0, a] }); } });
    glow.push({ x: TOWER.x, y: UPPER + cy, z: TOWER.z + w + 1.0, color: '#ffd38c', i: 15, r: 17, halo: 2.3, n: [0, -0.35, 0.94] });
    b.add(loft(f(1), [[-0.14, 9.3], [0.12, 9.42], [0.2, 9.6], [0.36, 9.72], [0.38, 9.86], [0.1, 9.95]], { cap: true }), 'limestone', { color: TRIM }); for (const yaw of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) b.at([0, 9.46, 0], yaw, () => { for (let k = 0; k < 9; k++) b.add(box(0.2, 0.3, 0.3, { bevel: 0.03 }), 'limestone', { at: [(k / 8 - 0.5) * (W - 0.3), 0, w + 0.1], color: shade(TRIM, 0.95) }); });
    // the open crown. A floor of star signs, a low wall, and two horns of blue slate that hold the Hearth between them like a pearl (view/hearth, SPOTS.raincity: its own claws stand on this floor)
    const y = 9.94; b.add(box(W + 0.3, 0.12, W + 0.3, { bevel: 0.04 }), 'slate', { at: [0, y + 0.02, 0], color: '#6f86b4' }); b.add(ring(1.9, 0.05, 40, 5), 'gold', { at: [0, y + 0.08, 1.15] });
    for (const [sx, sz, h] of [[-1, 1, 0.55], [1, 1, 0.55], [-1, 0, 0.8], [1, 0, 0.8]] as V3[]) { const at: V3 = [sx * (w + 0.06), y, sz * (w + 0.06)]; b.add(box(0.5, h, 0.5, { bevel: 0.05 }), 'limestone', { at: [at[0], y + h / 2, at[2]], color: TRIM }); b.add(lathe([[0, 0], [0.19, 0], [0.24, 0.12], [0.1, 0.3], [0.03, 0.56], [0, 0.6]], 8), 'gold', { at: [at[0], y + h, at[2]] }); }
    for (const [x, z, lx, lz] of [[-w - 0.06, 0, 0.24, W - 0.4], [w + 0.06, 0, 0.24, W - 0.4], [0, w + 0.06, W - 0.4, 0.24], [0, -w - 0.06, W - 0.4, 0.24]]) { b.add(box(lx, 0.34, lz, { bevel: 0.04 }), 'limestone', { at: [x, y + 0.17, z], color: shade(TRIM, 0.94) }); b.add(box(lx + 0.1, 0.07, lz, { bevel: 0.02 }), 'gold', { at: [x, y + 0.36, z] }); }
    for (const s of [-1, 1]) {
      const P: V3[] = [[s * 2.0, y - 0.2, -2.0], [s * 2.55, y + 1.3, -2.15], [s * 3.0, y + 3.0, -2.25], [s * 2.85, y + 4.9, -2.2], [s * 2.05, y + 6.5, -2.0], [s * 1.5, y + 7.3, -1.75]]; b.add(tube(P, (t) => 0.72 * Math.pow(1 - t, 0.62) + 0.03, { around: 8, seg: 22 }), 'slate', { color: HORN });
      for (const [t, k] of [[0.5, 0.75], [1.5, 0.66], [2.4, 0.56], [3.3, 0.44]]) { const i = Math.floor(t), f = t - i, q = P[i], p = P[i + 1], d: V3 = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], L = Math.hypot(...d); b.add(ring(k, 0.075, 16, 6).rot(d[2] / L, 0, -d[0] / L), 'gold', { at: [q[0] + d[0] * f, q[1] + d[1] * f, q[2] + d[2] * f] }); }
      // a smaller pair in front of them, and a crest of tiles down the back
      b.add(tube([[s * 2.5, y - 0.1, -1.0], [s * 3.15, y + 0.9, -1.1], [s * 3.35, y + 2.0, -1.15], [s * 3.1, y + 3.0, -1.1]], (t) => 0.36 * Math.pow(1 - t, 0.7) + 0.02, { around: 7, seg: 12 }), 'slate', { color: shade(HORN, 1.12) }); b.add(ring(0.34, 0.05, 14, 5).rot(0, 0, -s * 0.5), 'gold', { at: [s * 2.78, y + 0.35, -1.05] });
      for (let k = 0; k < 7; k++) { const t = 0.6 + k * 0.55, i = Math.floor(t), f = t - i, q = P[i], p = P[i + 1], h = 0.62 - k * 0.05, r = 0.55 - k * 0.06; b.add(extrude([[0, 0], [h, 0.34], [h * 0.55, -0.12], [0, -0.3]], 0.09, { bevel: 0.02 }), 'slate', { at: [q[0] + (p[0] - q[0]) * f + s * r * 0.9, q[1] + (p[1] - q[1]) * f, q[2] + (p[2] - q[2]) * f], rot: [0, s > 0 ? 0 : Math.PI, 0], color: '#7fb0d8' }); }
    }
    for (const s of [-1, 1]) { b.add(tube([[s * 2.72, 9.7, w + 0.1], [s * 3.0, 9.9, w + 0.5], [s * 3.1, 10.2, w + 0.75], [s * 2.95, 10.45, w + 0.8]], (t) => 0.13 * (1 - t * 0.75), { around: 6, seg: 8 }), 'gold'); }
    const p = b.point([0, y + 1.75, 1.15]); glow.push({ x: p[0], y: p[1] + 0.2, z: p[2] + 0.6, color: '#9fdcff', i: 16, r: 15, haloOnly: false });
  });
}
/** the side that faces the sky: a shut door of bronze with a star in it under two lamps, slits up the shaft, and behind the clock a rose window with the sign of rain */
function rear(b: Batch, P: Panes, glow: Glow[]): void {
  const w = W / 2; b.at([0, 0, 0], Math.PI, () => {
    b.at([0, 0, w - 0.02], 0, () => { const A: V2[] = [[-1.06, 0], [1.06, 0], ...Array.from({ length: 13 }, (_, k): V2 => [Math.cos((k / 12) * Math.PI) * 1.06, 1.76 + Math.sin((k / 12) * Math.PI) * 1.06])]; b.add(extrude(A, 0.1, { bevel: 0.02 }), 'copper.patina', { at: [0, 0, 0.0], color: '#3d8f96' }); b.add(box(0.05, 2.8, 0.05, { bevel: 0.01 }), 'gold', { at: [0, 1.4, 0.06] }); for (const s of [-1, 1]) { for (const y of [0.3, 1.0]) b.add(box(0.72, 0.52, 0.05, { bevel: 0.02, skip: ['-z'] }), 'copper.patina', { at: [s * 0.52, y + 0.02, 0.07], color: '#57aab0' }); b.add(ring(0.085, 0.02, 14, 6).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [s * 0.16, 1.32, 0.1] }); }
      b.add(ring(0.56, 0.045, 28, 6).rot(Math.PI / 2, 0, 0), 'gold', { at: [0, 1.95, 0.08] }); b.add(extrude(Array.from({ length: 16 }, (_, k): V2 => { const a = (k / 16) * Math.PI * 2, r = k % 2 ? 0.17 : k % 4 ? 0.34 : 0.5; return [Math.sin(a) * r, Math.cos(a) * r]; }), 0.05, { bevel: 0.015 }), 'gold', { at: [0, 1.95, 0.08] }); });
    for (let k = 0; k < 11; k++) { const a = ((k + 0.5) / 11) * Math.PI, key = k === 5; b.add(box(key ? 0.62 : 0.48, 0.3, 0.5, { bevel: 0.035 }), 'limestone', { at: [Math.cos(a) * 1.26, 1.76 + Math.sin(a) * 1.26, w - 0.06], rot: [0, 0, a], color: TRIM, jitter: 0.06 }); } for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.add(box(0.46, 0.42, 0.48, { bevel: 0.035 }), 'limestone', { at: [s * 1.24, 0.22 + k * 0.43, w - 0.06], color: TRIM, jitter: 0.06 }); b.add(box(3.0, 0.16, 0.7, { bevel: 0.03 }), 'granite', { at: [0, 0.06, w + 0.3], color: '#93908b' });
    for (const s of [-1, 1]) gasLamp(b, glow, [s * 1.98, 1.95, w + 0.1], { wall: true, real: false, power: 0.8, hue: 2 });
    for (const x of [-1.2, 0, 1.2]) b.at([x, 3.98, w * 0.93], 0, () => win(b, P, { x: 0, y: 0, w: 0.46, h: 1.12, arch: true, panes: [2, 3], tint: '#ffb45e', curtain: null, z: 0.03, dark: true }, { frame: '#d9cfb8', trim: TRIM }));
    b.at([0, TOWER.dial, w * 0.97], 0, () => { b.add(extrude(sq(1.86, 0), 0.12, { bevel: 0.04, holes: [circle(1.3)] }), 'limestone', { at: [0, 0, 0.03], color: TRIM }); b.at([0, -1.32, 0], 0, () => P.add(b, { w: 2.64, h: 2.64, round: true, tint: '#8fd8ff', curtain: null, lit: 1.0, dark: true }, 0.03)); b.add(ring(1.32, 0.1, 40, 7).rot(Math.PI / 2, 0, 0), 'gold', { at: [0, 0, 0.1] }); b.add(ring(0.42, 0.05, 24, 6).rot(Math.PI / 2, 0, 0), 'limestone', { at: [0, 0, 0.08], color: TRIM });
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); b.add(tube([[c * 0.42, q * 0.42, 0.08], [c * 1.3, q * 1.3, 0.08]], 0.045, { around: 5, smooth: false }), 'limestone', { color: TRIM }); const a1 = a + Math.PI / 8; b.add(ring(0.25, 0.035, 14, 5).rot(Math.PI / 2, 0, 0), 'limestone', { at: [Math.cos(a1) * 0.98, Math.sin(a1) * 0.98, 0.07], color: TRIM }); } for (const l of GLYPHS[2] as V2[][]) b.add(tube(l.map(([u, v]): V3 => [u * 0.5, v * 0.5, 0.1]), 0.04, { around: 5, smooth: false }), 'gold'); for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(ball(0.15, 9, 1), 'gold', { at: [s * 1.56, t * 1.56, 0.1] }); });
  });
}
const circle = (r: number): V2[] => Array.from({ length: 40 }, (_, k): V2 => [Math.cos((k / 40) * 6.28319) * r, Math.sin((k / 40) * 6.28319) * r]);
const sq = (s: number, _r: number): V2[] => [[-s, -s], [s, -s], [s, s], [-s, s]];

/** The big front dial: its own material (the Lamp breathes, reddens, flutters) and two hands that tell the island's time. */
export class Dial {
  readonly group = new THREE.Group(); private shine = new THREE.Color('#ffe2b0'); private color = new THREE.Color('#ffe2b0'); private hour: THREE.Group; private minute: THREE.Group; private hp = 1; private age = 99; private lvl = 1; private spin = 0; private warm = new THREE.Color('#ffe2b0'); private red = new THREE.Color('#ff5a38');
  constructor(tex: THREE.Texture, uv: number[], hands: { hour: THREE.Group; minute: THREE.Group }, ...patches: Patch[]) {
    const g = new THREE.CircleGeometry(R1, 56), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + (uv[2] - uv[0]) * a.getX(i), uv[3] + (uv[1] - uv[3]) * a.getY(i)); g.setAttribute('aGlowS', new THREE.Float32BufferAttribute(new Float32Array(a.count).fill(1), 1)); const m = new THREE.Mesh(g, signPaint(tex, this.shine, 0.25, ...patches)); m.position.set(TOWER.x, UPPER + TOWER.dial, TOWER.z + (W / 2) * 0.97 + 0.05); this.group.add(m); this.hour = hands.hour; this.minute = hands.minute;
  }
  lamp(hp: number, age: number): void { this.hp = hp; this.age = age; }
  /** returns the strength of the light, for the real lamp behind it */
  update(dt: number, t: number, day: number, night: number): { k: number; color: THREE.Color } {
    const hurt = this.age < 0.9; const want = hurt ? 0.3 + 0.7 * Math.abs(Math.sin(t * 29) * Math.sin(t * 17)) : (0.45 + 0.55 * this.hp) * (this.hp < 0.4 ? 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3) : 1); this.lvl += (want - this.lvl) * (1 - Math.exp(-14 * dt)); this.color.copy(this.warm).lerp(this.red, Math.max(0, 0.85 - this.hp) * 0.8 + (hurt ? 0.25 : 0)); this.shine.copy(this.color).multiplyScalar(((0.7 + 0.42 * night) * this.lvl) / (0.12 + 2.4 * night));
    if (hurt) this.spin += dt * 5; const h = 15 + day * 15; /* three in the afternoon until six in the morning */ this.hour.rotation.z = -((h % 12) / 12) * Math.PI * 2; this.minute.rotation.z = -(h % 1) * Math.PI * 2 - this.spin; return { k: this.lvl, color: this.color };
  }
}
/** The Hearth over the clock, with a clock of its own: twelve marks of light in a ring that faces the street, one going out for every twelfth of its health that is lost, and a hand that takes a minute round */
export function hearth(engine: Engine, def: LevelDef): Hearth {
  return Hearth.for(engine, def, undefined, { reach: 13, extra: (c) => {
    const tilt = 0.62, r = 2.72; c.orbit({ r: 0, speed: 0.02, tilt }, () => c.ring(r, 0.05, 0, { seg: 60, deep: 0.3, gaps: 5 }));
    for (let i = 0; i < 12; i++) c.lives(0.02 + (i / 12) * 0.94, () => c.orbit({ r, a: (i / 12) * Math.PI * 2, speed: 0.02, tilt }, () => (i % 3 ? c.at([0, 0, 0], () => c.gem({ up: 0.2, down: 0.2, r: 0.1, n: 4 }), [Math.PI / 2, 0, 0]) : c.stroke(GLYPHS[[0, 3, 7, 5][i / 3]], 0.62, 0.1, (x, y) => [x, 0, -y], 0, i / 12, 0))));
    c.orbit({ r: 0, speed: 0.1047, tilt }, () => c.at([0, 0, r - 0.36], () => c.gem({ up: 0.34, down: 0.5, r: 0.085, n: 4, hull: 0.03 }), [Math.PI / 2, 0, 0]));
  } });
}
export function hands(b: Batch): void {
  const at: V3 = [TOWER.x, UPPER + TOWER.dial, TOWER.z + (W / 2) * 0.97 + 0.13]; const blade = (l: number, w: number): V2[] => [[-w * 0.35, -l * 0.22], [w * 0.35, -l * 0.22], [w * 0.4, l * 0.5], [w, l * 0.68], [0, l], [-w, l * 0.68], [-w * 0.4, l * 0.5]];
  b.node('hour', at, 0, (q) => { q.add(extrude(blade(0.92, 0.11), 0.03, { bevel: 0.008 }), 'iron', { color: '#2b2a5c' }); }); b.node('minute', [at[0], at[1], at[2] + 0.05], 0, (q) => { q.add(extrude(blade(1.36, 0.075), 0.03, { bevel: 0.008 }), 'iron', { color: '#2b2a5c' }); q.add(cyl(0.11, 0.09, 0.07, 14).rot(Math.PI / 2, 0, 0), 'brass.polished'); });
}
