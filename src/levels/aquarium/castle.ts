/**
 * The castle. Cast in one piece in 1908, painted by somebody who was paid per castle, and bought because it was on offer.
 * Everything about it is glazed: lumpy walls with a few painted bricks, coral roofs whose colour has run, gold where gold was cheap.
 */
import * as THREE from 'three';
import { Batch, ball, box, chain, cyl, extrude, lathe, ring, tube, type Built } from '@/kit';
import type { Geo, V2, V3 } from '@/kit/geo';
import { clamp01, damp, noise2, smooth } from '@/core/math';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import { LAYER } from '@/render/shared';
import { LAMP, PLACES, height } from './land';

const TAU = Math.PI * 2;
const WALL = '#ffdfca', WALL2 = '#f4a7a2', ROOF = '#ee5f4a', ROOF2 = '#f08a5e', TEAL = '#2fa79c', LEMON = '#ffd84a', LILAC = '#a98fc0', ROCK = '#a5ad98', BRICKS = ['#d98a70', '#c9705c', '#e0a27e', '#b98a94'];
const Y = height(0, -20.6) - 0.25, C = PLACES.castle;
/** arched outline, foot at y=0 */
export const arch = (w: number, h: number, n = 9, point = 0): V2[] => { const r = w / 2, p: V2[] = [[-r, 0], [r, 0]]; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([Math.cos(a) * r, h - r + Math.sin(a) * r * (1 + point * Math.sin(a) ** 3)]); } return p; };
/** the hand of the caster: nothing is quite round, and glaze collects low down */
const cast = (g: Geo, k = 0.05): Geo => g.warp((p) => { const a = noise2(p[0] * 0.7 + p[1] * 0.5, p[2] * 0.7 - p[1] * 0.3) * k; const l = Math.hypot(p[0], p[2]) || 1; p[0] += (p[0] / l) * a; p[2] += (p[2] / l) * a; }).smooth(48);
const foot = (y0: number, y1: number, c: V3 = [0.62, 0.78, 0.6]) => (_x: number, y: number, _z: number): V3 => { const k = smooth(y1, y0, y); return [1 + (c[0] - 1) * k, 1 + (c[1] - 1) * k, 1 + (c[2] - 1) * k]; };

/** scalloped tiles, row over row, and the glaze that ran down between them */
function roof(b: Batch, y: number, r: number, h: number, color: string, o: { rows?: number; ball?: number; flag?: boolean; seg?: number } = {}): void {
  const rows = o.rows ?? Math.max(5, Math.round(h * 1.9)), n = o.seg ?? Math.max(9, Math.round(r * 7));
  for (let i = 0; i < rows; i++) {
    const t0 = i / rows, t1 = (i + 1.45) / rows, prof = (t: number): number => r * Math.pow(1 - Math.min(1, t), 1.12) + 0.05 + 0.10 * r * Math.pow(1 - Math.min(1, t), 5); const m = Math.max(6, Math.round(n * (1 - t0 * 0.72))), ph = i % 2 ? Math.PI / m : 0;
    const R0 = prof(t0) + 0.09, R1 = prof(t1), y0 = t0 * h, y1 = Math.min(1, t1) * h;
    const g = lathe([[R0 - 0.10, y0 + 0.02], [R0, y0], [R0 + 0.015, y0 + 0.07], [R1, y1]], m * 6, { bevel: 0, crease: 40, shape: (a, t) => 1 - (0.035 + 0.05 * Math.abs(Math.sin(((a + ph) * m) / 2)) ** 0.7 * -1) * (1 - t) });
    g.warp((p) => { const a = Math.atan2(p[0], p[2]) + ph, s = Math.abs(Math.sin((a * m) / 2)); p[1] += (1 - Math.sqrt(s)) * 0.17 * (1 - clamp01((p[1] - y0) / (y1 - y0))); }).smooth(50);
    b.add(g, 'ceramic', { at: [0, y, 0], color, jitter: 0.09, wear: -0.1 });
  }
  b.add(lathe([[0, -0.1], [0.13, -0.1], [0.10, 0.12], [0.16, 0.2], [0.07, 0.34], [0, 0.34]], 10), 'gold', { at: [0, y + h - 0.12, 0] }); b.add(ball(o.ball ?? 0.17, 12), 'gold', { at: [0, y + h + 0.34, 0] });
  if (o.flag) { b.add(cyl(0.03, 0.02, 1.35, 6), 'gold', { at: [0, y + h + 0.45, 0] }); b.add(extrude([[0, 0], [1.15, 0.22], [0.86, 0.34], [1.2, 0.56], [0, 0.72]], 0.07, { bevel: 0.03 }).warp((p) => { p[2] += Math.sin(p[0] * 4.2) * 0.09; }).smooth(50), 'ceramic', { at: [0.02, y + h + 1.02, 0], rot: -0.35, color: LEMON }); }
}
function windowAt(b: Batch, p: V3, yaw: number, w = 0.7, h = 1.25, trim = LEMON): void {
  b.at(p, yaw, () => { b.add(extrude(arch(w, h, 8, 0.25), 0.1, { bevel: 0.02 }), 'glow', { at: [0, 0, 0.02], color: '#ffc05c' }); b.add(extrude(arch(w + 0.34, h + 0.2, 8, 0.25).map(([x, y]): V2 => [x, y - 0.05]), 0.28, { bevel: 0.06, holes: [arch(w, h, 8, 0.25)] }), 'ceramic', { at: [0, 0, 0.04], color: trim, wear: 0.1 });
    b.add(box(0.07, h - 0.05, 0.1), 'ceramic', { at: [0, h / 2, 0.09], color: trim }); b.add(box(w, 0.07, 0.1), 'ceramic', { at: [0, h * 0.55, 0.09], color: trim }); b.add(box(w + 0.5, 0.15, 0.42, { bevel: 0.05 }), 'ceramic', { at: [0, -0.1, 0.1], color: trim }); });
}
/** a handful of painted bricks where the painter remembered to */
function bricks(b: Batch, r: number, y0: number, y1: number, a0: number, a1: number, n: number): void { const R = b.rng; for (let i = 0; i < n; i++) { const a = R.range(a0, a1), y = Math.round(R.range(y0, y1) / 0.46) * 0.46; for (let k = 0; k < R.int(1, 3); k++) { const q = a + (k * 0.86) / r + (Math.round(y / 0.46) % 2) * (0.42 / r); b.add(box(0.76, 0.36, 0.2, { bevel: 0.09 }), 'ceramic', { at: [Math.sin(q) * r, y, Math.cos(q) * r], rot: q, color: R.pick(BRICKS), jitter: 0.12 }); } } }
function tower(b: Batch, r: number, h: number, o: { wall?: string; cren?: boolean; band?: string; drip?: string; taper?: number } = {}): void {
  const t = o.taper ?? 0.1, R = b.rng, top = r * (1 - t), wall = o.wall ?? WALL;
  b.add(cast(lathe([[r * 1.10, 0], [r * 1.05, 0.7], [r, 1.3], [top + 0.02, h * 0.55], [top, h - 0.8], [top + 0.05, h - 0.5]], 30, { bevel: 0 }), 0.10).paint(foot(0.2, 3.2)), 'ceramic', { color: wall, wear: 0.05 });
  // corbels, and a deck with teeth
  b.add(lathe([[top, h - 0.62], [top + 0.14, h - 0.5], [top + 0.34, h - 0.22], [top + 0.4, h - 0.02], [top + 0.4, h + 0.18], [top + 0.3, h + 0.24], [0, h + 0.24]], 30, { bevel: 0.05 }), 'ceramic', { color: o.band ?? WALL2 });
  const m = Math.round(r * 7); for (let i = 0; i < m; i++) { const a = (i / m) * TAU; b.add(ball(0.13, 8, 1.3), 'ceramic', { at: [Math.sin(a) * (top + 0.2), h - 0.46, Math.cos(a) * (top + 0.2)], color: o.band ?? WALL2 }); }
  if (o.cren !== false) { const k = Math.max(6, Math.round(r * 4.2)); for (let i = 0; i < k; i++) { const a = ((i + 0.5) / k) * TAU, w = ((top + 0.3) * TAU) / k; const chip = i === 2; b.add(box(w * 0.62, chip ? 0.3 : 0.62, 0.3, { bevel: 0.09 }), chip ? 'terracotta' : 'ceramic', { at: [Math.sin(a) * (top + 0.24), h + 0.24 + (chip ? 0.13 : 0.3), Math.cos(a) * (top + 0.24)], rot: a, color: chip ? undefined : wall }); } }
  if (o.drip) for (let i = 0; i < Math.round(r * 9); i++) { const a = R.range(0, TAU), l = R.range(0.25, 1.15) * (R.chance(0.2) ? 1.6 : 1); const q: V3 = [Math.sin(a) * (top + 0.05), 0, Math.cos(a) * (top + 0.05)]; b.add(tube([[q[0], h - 0.4, q[2]], [q[0], h - 0.5 - l * 0.6, q[2]], [q[0], h - 0.5 - l, q[2]]], (t2) => 0.075 + 0.05 * t2 * t2, { around: 7 }), 'ceramic', { color: o.drip }); b.add(ball(0.13, 8, 1.2), 'ceramic', { at: [q[0], h - 0.52 - l, q[2]], color: o.drip }); }
}
const sticker = (): THREE.CanvasTexture => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d')!; g.clearRect(0, 0, 256, 160); g.fillStyle = '#f4e3a0'; g.beginPath(); g.ellipse(128, 80, 122, 74, 0, 0, 7); g.fill(); g.strokeStyle = '#b3402e'; g.lineWidth = 7; g.beginPath(); g.ellipse(128, 80, 108, 61, 0, 0, 7); g.stroke(); g.fillStyle = '#b3402e'; g.textAlign = 'center'; g.font = 'bold 62px Georgia, serif'; g.fillText('2,50', 128, 92); g.font = '22px Georgia, serif'; g.fillText('TILBUD', 128, 122); g.fillText('kr', 128, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export interface Castle { group: THREE.Group; built: Built; update(dt: number, t: number, night: number): void; onLamp(hp: number, age: number): void; vent: V3; dispose(): void }
export function buildCastle(engine: Engine): Castle {
  const b = new Batch({ seed: 'castle', ground: (x, z) => height(x, z), ao: 0.85, jitter: 0.03 }); let vent: V3 = [0, 0, 0];
  b.at([C.x, Y, C.z], 0, () => {
    const R = b.rng;
    // the rock it was cast on
    b.add(lathe([[7.0, -0.5], [6.7, 0.25], [6.1, 0.75], [5.2, 1.05], [3.2, 1.2], [0, 1.2]], 44, { bevel: 0, shape: (a) => 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11) }).warp((p) => { p[2] *= 0.62; if (p[2] > 2.0 && Math.abs(p[0]) < 2.3) p[1] = Math.min(p[1], 0.12); p[1] += noise2(p[0] * 0.8, p[2] * 0.8) * 0.22; }).smooth(70).paint((x, y, z) => { const k = 0.5 + 0.5 * noise2(x * 0.5 + 9, z * 0.5); return [0.8 + 0.3 * k, 0.95, 0.8 + 0.35 * (1 - k)]; }), 'ceramic', { color: ROCK });
    for (let i = 0; i < 26; i++) { const a = R.range(-1.9, 1.9) + (i % 2 ? 0 : Math.PI), x = Math.sin(a) * R.range(4.6, 6.9), z = Math.cos(a) * R.range(2.6, 4.2); if (Math.abs(x) < 2.6 && z > 1.4) continue; b.add(ball(R.range(0.45, 1.0), 12, R.range(0.6, 0.95)).warp((p) => { const n = noise2(p[0] * 2 + i, p[2] * 2 + p[1]) * 0.22; p[0] *= 1 + n; p[2] *= 1 + n; }).smooth(70), 'ceramic', { at: [x, R.range(0.1, 0.8), z], color: R.pick([ROCK, '#7f8f86', '#a59a94', '#7a8078']) }); }

    // the gatehouse: one slab with a hole in it
    const gz = 2.0, gw = 5.4, gh = 5.5; b.add(cast(extrude([[-gw / 2, 0], [gw / 2, 0], [gw / 2 - 0.12, gh], [-gw / 2 + 0.12, gh]], 3.0, { bevel: 0.14, holes: [arch(3.0, 3.75, 14, 0.12).map(([x, y]): V2 => [x, y + 0.02])] }), 0.0).paint(foot(0, 2.6)), 'ceramic', { at: [0, 0, gz], color: WALL });
    b.add(box(3.1, 4, 0.2), 'ceramic', { at: [0, 2, gz - 1.3], color: '#3a2a30' });
    // voussoirs, alternately pink and cream, because the mould had them
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI, r = 1.78, pt = 1 + 0.12 * Math.sin(a) ** 3; b.add(box(0.42, 0.62, 0.42, { bevel: 0.09 }), 'ceramic', { at: [Math.cos(a) * r, 2.27 + Math.sin(a) * r * pt, gz + 1.56], rot: [0, 0, a - Math.PI / 2], color: i % 2 ? TEAL : LEMON }); }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.add(box(0.5, 0.5, 0.42, { bevel: 0.09 }), 'ceramic', { at: [s * 1.78, 0.3 + k * 0.54, gz + 1.56], color: (k + (s > 0 ? 1 : 0)) % 2 ? TEAL : LEMON });
    // portcullis, half up for ever
    for (let i = -3; i <= 3; i++) { b.add(cyl(0.06, 0.06, 1.0, 6), 'brass', { at: [i * 0.42, 2.95 - Math.abs(i) * 0.12, gz + 1.1] }); b.add(cyl(0.0, 0.09, 0.22, 6), 'brass', { at: [i * 0.42, 2.74 - Math.abs(i) * 0.12, gz + 1.1] }); } b.add(box(2.8, 0.1, 0.08), 'brass', { at: [0, 3.2, gz + 1.1] });
    for (const s of [-1, 1]) b.at([s * 1.46, 0.04, gz + 1.5], s * 1.95, () => { const w = 1.45; b.add(extrude([[0, 0], [w * s * -1, 0], [w * s * -1, 3.1], [w * 0.55 * s * -1, 2.85], [0, 2.3]].map((q) => q as V2), 0.16, { bevel: 0.05 }), 'ceramic', { color: '#7d4a3a' }); for (const y of [0.55, 1.55]) b.add(box(w, 0.16, 0.24, { bevel: 0.05 }), 'gold', { at: [(-s * w) / 2, y, 0] }); });
    b.add(box(gw + 0.4, 0.34, 3.4, { bevel: 0.1 }), 'ceramic', { at: [0, gh + 0.1, gz], color: WALL2 }); for (let i = 0; i < 7; i++) { const x = -gw / 2 + 0.25 + (i * (gw - 0.5)) / 6; b.add(box(0.5, 0.62, 0.36, { bevel: 0.1 }), 'ceramic', { at: [x, gh + 0.56, gz + 1.5], color: WALL }); }
    for (let i = 0; i < 22; i++) { const x = R.range(-2.5, 2.5), y = Math.round(R.range(0.4, 5) / 0.46) * 0.46; if (Math.hypot(x, Math.max(0, y - 2.2)) < 2.25) continue; b.add(box(0.76, 0.36, 0.2, { bevel: 0.09 }), 'ceramic', { at: [x, y, gz + 1.5], color: R.pick(BRICKS), jitter: 0.12 }); }
    b.add(extrude([[0, 0], [0.55, 0.7], [0.48, 1.05], [0.2, 1.12], [0, 0.9], [-0.2, 1.12], [-0.48, 1.05], [-0.55, 0.7]], 0.22, { bevel: 0.08 }), 'gold', { at: [0, 4.35, gz + 1.56] });    // a heart. The mould also had a heart.
    // three broad steps
    for (let i = 0; i < 3; i++) b.add(box(3.7 + i * 0.5, 0.22, 0.75, { bevel: 0.07 }), 'ceramic', { at: [0, -0.02 - i * 0.13, gz + 1.85 + i * 0.42], color: i % 2 ? WALL2 : WALL });

    // left: the fat one, with a repaired crack
    b.at([-4.35, 0.3, 1.0], 0, () => { tower(b, 1.95, 6.6, { drip: ROOF, band: WALL2 }); roof(b, 6.9, 2.0, 3.6, ROOF, { flag: true }); windowAt(b, [0.35, 3.7, 1.84], 0.2, 0.8, 1.4); windowAt(b, [-1.48, 2.2, 1.18], -0.9, 0.6, 1.1); windowAt(b, [1.62, 5.0, 0.9], 1.05, 0.5, 0.9); bricks(b, 1.86, 1.2, 5.4, -1.6, 1.5, 11);
      const cr: V3[] = []; for (let i = 0; i <= 11; i++) { const t = i / 11, a = -0.62 + t * 0.5 + (i % 2 ? 0.07 : -0.07), y = 1.0 + t * 3.4; const r = 1.95 - 0.02 * y + 0.0; cr.push([Math.sin(a) * r, y, Math.cos(a) * r]); } b.add(tube(cr, 0.045, { around: 5, smooth: false }), 'gold'); b.add(tube([cr[5], [cr[5][0] - 0.35, cr[5][1] + 0.35, cr[5][2] - 0.14], [cr[5][0] - 0.5, cr[5][1] + 0.85, cr[5][2] - 0.28]], 0.035, { around: 5, smooth: false }), 'gold'); });
    // right: thin, tall and leaning a little, as they all do
    b.at([4.55, 0.25, 1.35], [0.0, 0, -0.035], () => { tower(b, 1.35, 7.9, { wall: WALL2, drip: TEAL, band: WALL }); roof(b, 8.2, 1.42, 3.4, TEAL); windowAt(b, [0.1, 2.4, 1.32], 0.08, 0.6, 1.2); windowAt(b, [-0.2, 5.2, 1.24], -0.16, 0.6, 1.2); windowAt(b, [1.2, 3.9, 0.35], 1.3, 0.5, 1.0); bricks(b, 1.27, 1.0, 6.8, -1.5, 1.6, 10);
      b.at([1.18, 4.9, 0.5], 0, () => { b.add(lathe([[0, -0.9], [0.14, -0.8], [0.5, -0.15], [0.62, 0], [0.6, 1.3], [0.72, 1.42], [0.72, 1.55], [0, 1.55]], 18, { bevel: 0.05 }), 'ceramic', { color: WALL }); roof(b, 1.5, 0.72, 1.7, ROOF2, { rows: 5, seg: 8, ball: 0.1 }); windowAt(b, [0.2, 0.35, 0.56], 0.35, 0.3, 0.6); }); });
    // behind: the keep, which has ideas
    b.at([-0.9, 0.6, -1.35], 0, () => { tower(b, 2.15, 9.3, { band: WALL2, drip: ROOF2 }); windowAt(b, [0.0, 6.6, 2.0], 0, 0.95, 1.7); windowAt(b, [1.55, 5.4, 1.35], 0.85, 0.6, 1.2); windowAt(b, [-1.6, 7.0, 1.2], -0.95, 0.6, 1.1); bricks(b, 2.03, 5.8, 8.2, -1.6, 1.6, 10);
      b.at([0, 9.4, 0], 0, () => { b.add(cast(lathe([[1.42, 0], [1.38, 1.7], [1.62, 1.95], [1.62, 2.12], [0, 2.12]], 24, { bevel: 0.05 }), 0.04), 'ceramic', { color: WALL }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; windowAt(b, [Math.sin(a) * 1.36, 0.42, Math.cos(a) * 1.36], a, 0.45, 0.95, i % 2 ? TEAL : LEMON); } roof(b, 2.05, 1.68, 4.3, ROOF, { flag: true, ball: 0.24 }); });
      // a balcony for announcements
      b.add(lathe([[0.2, -0.75], [0.7, -0.2], [0.98, 0], [0.98, 0.14], [0, 0.14]], 20, { arc: Math.PI, start: -Math.PI / 2, bevel: 0.04 }), 'ceramic', { at: [0, 6.45, 1.95], color: WALL2 }); for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; b.add(lathe([[0.05, 0], [0.09, 0.18], [0.05, 0.42], [0.08, 0.48]], 7, { bevel: 0 }), 'ceramic', { at: [Math.sin(a) * 0.88, 6.59, 1.95 + Math.cos(a) * 0.88], color: LEMON }); } b.add(ring(0.88, 0.07, 18, 7, Math.PI).rot(0, -Math.PI / 2, 0), 'ceramic', { at: [0, 7.1, 1.95], color: WALL });
      b.anchor('vent', [1.0, 9.9, 0.4]); vent = b.point([1.0, 9.9, 0.4]); });
    // back right: a stump of a tower that a goldfish knocked the hat off in 1954
    b.at([2.7, 0.5, -1.7], 0, () => { tower(b, 1.35, 5.6, { wall: WALL2, drip: LILAC, band: LILAC }); windowAt(b, [0.5, 3.6, 1.15], 0.4, 0.5, 1.0); });
    // the bridge between them, too thin to be of any use
    b.add(extrude([[-1.8, 0], [-1.4, 0], [-1.0, 0.55], [0, 0.85], [1.0, 0.55], [1.4, 0], [1.8, 0], [1.8, 1.25], [-1.8, 1.25]], 0.9, { bevel: 0.08 }), 'ceramic', { at: [2.95, 6.0, 0.1], rot: 0.55, color: WALL }); for (let i = 0; i < 5; i++) b.add(box(0.36, 0.36, 0.2, { bevel: 0.07 }), 'ceramic', { at: [1.75 + i * 0.6, 7.42, 1.15 - i * 0.37], rot: 0.55, color: LEMON });
    // moss that has moved in
    for (let i = 0; i < 60; i++) { const a = R.range(0, TAU), x = Math.sin(a) * R.range(5.2, 6.6), z = Math.cos(a) * R.range(3.0, 4.0); if (Math.abs(x) < 2.6 && z > 1) continue; b.add(ball(R.range(0.14, 0.34), 7, 0.55), 'moss', { at: [x, R.range(0.35, 0.95), z], color: R.pick(['#4f7a4a', '#6f8f4a', '#3f6a55']) }); }
  });
  const built = b.build(); const group = built.group; group.name = 'castle'; built.install(engine);

  // the sticker nobody peeled off
  const st = sticker(), sm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.0, 10, 1, true, -0.42, 0.84), new THREE.MeshStandardMaterial({ map: st, transparent: false, alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide })); sm.scale.set(1.99, 1.0, 1.99); sm.position.set(C.x - 4.35, Y + 1.35, C.z + 1.0); sm.rotation.y = 0.62; sm.receiveShadow = true; group.add(sm);

  // ---- the Lamp: a diver's bell of brass and glass with a flame that has no business burning down here
  const lb = new Batch({ seed: 'lamp', ground: null, ao: 0 }); const at = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
  lb.add(chain([0, 1.35, 0], [0, 0.74, 0], { link: 0.12, r: 0.022 }), 'brass'); lb.add(ring(0.1, 0.028, 14, 6).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, 0.7, 0] });
  lb.add(lathe([[0.42, 0.24], [0.46, 0.3], [0.4, 0.4], [0.26, 0.5], [0.14, 0.56], [0.12, 0.62], [0, 0.64]], 20, { bevel: 0.012 }), 'brass.polished'); lb.add(lathe([[0, -0.52], [0.3, -0.5], [0.42, -0.42], [0.44, -0.34], [0.38, -0.3], [0, -0.3]], 20, { bevel: 0.012 }), 'brass.polished');
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; lb.add(tube([at(a, 0.42, -0.36), at(a, 0.5, -0.05), at(a, 0.43, 0.26)], 0.022, { around: 6 }), 'brass'); lb.add(ball(0.035, 7), 'brass.polished', { at: at(a, 0.45, 0.3) }); lb.add(ball(0.035, 7), 'brass.polished', { at: at(a, 0.45, -0.38) }); } lb.add(ring(0.5, 0.02, 24, 6), 'brass', { at: [0, -0.05, 0] }); lb.add(cyl(0.08, 0.07, 0.16, 10), 'paper', { at: [0, -0.3, 0], color: '#f3e4c0' });
  const lamp = lb.build(); lamp.group.name = 'lamp'; lamp.group.position.set(LAMP.x, LAMP.y, LAMP.z); group.add(lamp.group);
  // the bracket it hangs from
  const bb = new Batch({ seed: 'bracket', ground: null }); bb.add(tube([[0, LAMP.y + 1.65, C.z + 3.45], [0, LAMP.y + 1.72, LAMP.z - 0.25], [0, LAMP.y + 1.62, LAMP.z + 0.05], [0, LAMP.y + 1.42, LAMP.z + 0.02]], 0.07, { around: 8 }), 'brass'); bb.add(ball(0.12, 10), 'brass.polished', { at: [0, LAMP.y + 1.7, LAMP.z - 0.1] }); const bracket = bb.build(); group.add(bracket.group);
  const glass = new THREE.MeshStandardMaterial({ color: '#120a04', emissive: '#ffa345', transparent: true, opacity: 0.4, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.44, 20, 12, 0, TAU, 0.8, 1.6).scale(1, 0.95, 1), glass); gl.position.y = -0.03; gl.layers.set(LAYER.FX); gl.renderOrder = 6; lamp.group.add(gl);
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color() }, uK: { value: 1 } },
    vertexShader: 'varying vec2 q; void main(){ q = position.xy; vec4 mv = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); mv.xyz *= 1.0 - 0.7/length(mv.xyz); mv.xy += position.xy*3.0; gl_Position = projectionMatrix*mv; }',
    fragmentShader: /* glsl */`varying vec2 q; uniform float uT, uK; uniform vec3 uCol; void main(){ float d = length(q); if (d > 1.0) discard; vec2 p = q*3.0; p.y += 0.05; p.x += (sin(uT*5.0 + p.y*7.0)*0.022 + sin(uT*9.3)*0.010)*smoothstep(-0.1, 0.4, p.y);
      float h = clamp((p.y + 0.16)/0.50, 0.0, 1.0), w = 0.115*sqrt(h)*(1.0 - h)*2.6*uK + 0.003, f = smoothstep(w, w*0.35, abs(p.x))*step(0.001, h)*step(h, 0.999), core = smoothstep(w*0.6, 0.0, abs(p.x))*smoothstep(0.7, 0.1, h)*step(0.001, h);
      float halo = pow(1.0 - d, 3.0)*0.30 + 0.75*exp(-dot(p, p)*9.0)*(1.0 - d); gl_FragColor = vec4(uCol*(f*7.0 + halo*uK) + vec3(1.0, 0.86, 0.6)*core*9.0*uK, 1.0); }` });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fm); flame.layers.set(LAYER.FX); flame.renderOrder = 8; flame.frustumCulled = false; lamp.group.add(flame);
  const L: LogicalLight = engine.lights.add({ x: LAMP.x, y: LAMP.y - 0.1, z: LAMP.z + 0.55, color: '#ffa850', intensity: 60, radius: 17, night: 0.4, priority: 6 }), L2: LogicalLight = engine.lights.add({ x: 0, y: LAMP.y - 1.0, z: C.z + 2.4, color: '#ff9440', intensity: 24, radius: 6, night: 0.3, priority: 5 });
  let hp = 1, age = 99, amp = 0.05; const hot = new THREE.Color('#ffb35a'), sick = new THREE.Color('#ff4a1c'), c = new THREE.Color();
  return {
    group, built, vent,
    onLamp(h, a) { hp = h; age = a; },
    update(dt, t, night) {
      built.update(dt, t, night); const hit = Math.exp(-Math.max(0, age) * 3.2), low = 1 - hp, gut = Math.max(0, Math.sin(t * 13.1) * Math.sin(t * 7.7) + Math.sin(t * 23.3) * 0.3) * smooth(0.45, 1, low);
      const k = (0.45 + 0.55 * hp) * (1 + 0.05 * Math.sin(t * 1.7) + 0.035 * Math.sin(t * 7.7) * Math.sin(t * 5.1)) * (1 - 0.6 * gut) * (1 - 0.35 * hit) + 0.9 * hit;
      c.copy(hot).lerp(sick, clamp01(low * 0.8 + hit * 0.6)); fm.uniforms.uT.value = t; fm.uniforms.uK.value = k; (fm.uniforms.uCol.value as THREE.Color).copy(c).multiplyScalar(0.5 + 0.4 * night); glass.emissive.copy(c); glass.emissiveIntensity = k * (0.7 + 0.6 * night); L.color.copy(c); L2.color.copy(c); L.intensity = 60 * k; L2.intensity = 24 * k;
      amp = damp(amp, 0.05 + 0.45 * hit, hit > 0.3 ? 9 : 0.9, dt); lamp.group.rotation.z = Math.sin(t * 1.35) * amp; lamp.group.rotation.x = Math.sin(t * 1.1 + 1) * amp * 0.6;
    },
    dispose() { built.dispose(); lamp.dispose(); bracket.dispose(); st.dispose(); fm.dispose(); glass.dispose(); flame.geometry.dispose(); gl.geometry.dispose(); sm.geometry.dispose(); (sm.material as THREE.Material).dispose(); },
  };
}
