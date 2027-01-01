/**
 * The palace of the reef. Nobody built it: three screw shells, each the size of a church, stood up on a hill of coral and somebody moved in. Light comes out of them through windows of pearl.
 * In front, where the gate would be, half a scallop twice as high as a knight stands open like a fan, and before it burns the Hearth.
 */
import * as THREE from 'three';
import { Batch, ball, box, cyl, extrude, lathe, ring, tube, type Built } from '@/kit';
import type { V2, V3 } from '@/kit/geo';
import { lerp, noise2, smooth } from '@/core/math';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { Hearth } from '@/view/hearth';
import { LAMP, PLACES, height } from './land';
import { AQUA, CORAL, INDIGO, LILAC, PEARL, ROSE, TAU, arch, girth, glyph, lin, mixV, pearl, ramp, scallop, screw, twigs } from './shapes';

const C = PLACES.castle, Y = height(0, -20.6) - 0.25;
/** a window of pearl: a low round dome of light in a ring of gold, with a lid of shell over it */
function oculus(b: Batch, p: V3, yaw: number, r: number, lean = 0): void { b.at(p, [-lean, yaw, 0], () => { b.add(ball(r, 16).scale(1, 1, 0.42), 'glow', { color: '#ffd68a', jitter: 0 }); b.add(ring(r * 1.06, r * 0.20, 22, 7).rot(Math.PI / 2, 0, 0), 'gold', { at: [0, 0, 0.02] }); b.add(scallop(r * 1.25, { ribs: 5, open: 1.2, n: 15, thick: r * 0.16 }), 'ceramic', { at: [0, r * 0.62, 0.0], rot: [0.9, 0, 0], color: '#ffffff', jitter: 0 }); }); }
/** a tall lit window: a pane of light in a thick frame of pearl, a gold sill, a shell over it. It stands out of the wall on a box of its own, so it is whole whatever the wall does behind it */
function lancet(b: Batch, p: V3, yaw: number, w: number, h: number): void { b.at(p, yaw, () => { b.add(extrude(arch(w, h, 7, 0.4), 0.06, { bevel: 0.01 }), 'glow', { at: [0, 0, 0.16], color: '#ffe0a0', jitter: 0 }); b.add(extrude(arch(w + 0.26, h + 0.30, 7, 0.4).map(([x, y]): V2 => [x, y - 0.16]), 0.7, { bevel: 0.04, holes: [arch(w, h, 7, 0.4)] }), 'ceramic', { at: [0, 0, -0.12], color: '#fff7ee', jitter: 0 }); b.add(box(0.05, h * 0.92, 0.05), 'gold', { at: [0, h * 0.46, 0.20] }); b.add(box(w + 0.42, 0.10, 0.34, { bevel: 0.03 }), 'gold', { at: [0, -0.12, 0.12] }); b.add(scallop(w * 0.80, { ribs: 5, open: 1.25, n: 15, thick: w * 0.12 }), 'ceramic', { at: [0, h * 0.94, 0.14], rot: [0.55, 0, 0], color: '#ffffff', jitter: 0 }); }); }
/** a gallery round a shell: a wide lip like the mouth of a bell, scalloped, with a row of pearls */
function gallery(b: Batch, y: number, r: number, color: string, under: string, n: number): void {
  const A = lin(under), B = lin(color); b.add(lathe([[r * 0.80, -r * 0.50], [r * 0.98, -r * 0.26], [r * 1.26, -r * 0.04], [r * 1.38, 0.10], [r * 1.30, 0.14], [r * 1.05, 0.02], [0, 0.0]], n * 6, { bevel: 0, crease: 50, shape: (a, t) => 1 + 0.075 * Math.abs(Math.cos((a * n) / 2)) * smooth(0.1, 0.7, t) }).paint((_x, py) => mixV(A, B, smooth(-r * 0.4, 0.05, py))), 'ceramic', { at: [0, y, 0], color: '#ffffff', jitter: 0 });
  b.add(ring(r * 1.37, 0.055, n * 4, 6), 'gold', { at: [0, y + 0.12, 0] }); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; b.add(ball(r * 0.115, 10), 'ceramic', { at: [Math.sin(a) * r * 1.26, y + 0.20, Math.cos(a) * r * 1.26], color: '#fff8f2', jitter: 0 }); }
}

export interface Palace { group: THREE.Group; built: Built; hearth: Hearth; vent: V3; update(dt: number, t: number, night: number): void; dispose(): void }
export function buildPalace(engine: Engine, def: LevelDef): Palace {
  const b = new Batch({ seed: 'palace', ground: (x, z) => height(x, z), ao: 0.8, jitter: 0.02 }), low = engine.quality.name === 'low', N = low ? 20 : 34; let vent: V3 = [0, 0, 0]; const R = b.rng;
  b.at([C.x, Y, C.z], 0, () => {
    // ---- the hill of old coral it stands on: three low steps, open in front
    for (const [r, y, c] of [[6.9, 0.55, '#c98ab0'], [6.0, 1.15, '#d99cba'], [4.9, 1.7, '#e9b4c4']] as const) b.add(lathe([[r + 0.25, -0.6], [r + 0.15, y - 0.5], [r, y - 0.12], [r - 0.28, y], [0, y]], 48, { bevel: 0, crease: 60, shape: (a) => 1 + 0.05 * Math.sin(a * 5 + r) + 0.035 * Math.sin(a * 11 + 2 * r) }).warp((p) => { p[2] *= 0.56; p[2] -= 0.5; if (p[2] > -0.4) { const k = smooth(3.4, 2.5, Math.abs(p[0])); p[1] = lerp(p[1], Math.min(p[1], 0.05), k); } p[1] += (noise2(p[0] * 0.7, p[2] * 0.7) - 0.5) * 0.16; }).smooth(62), 'rock', { color: c, jitter: 0.01 });
    // ---- the great shell in the middle
    b.at([0, 0, -1.9], 0, () => {
      b.add(screw(2.55, 11.9, { turns: 7, n: N, bulge: 0.22, a: '#f2808f', b: '#fff3e6', c: '#ffd27a', ribs: 16 }), 'ceramic', { at: [0, 0.3, 0], rot: 2.2, color: '#ffffff', jitter: 0 });
      gallery(b, 4.75, 1.72, '#fff6ec', '#f58ba0', 11); gallery(b, 8.35, 0.92, '#ffe9d2', LILAC, 8);
      const O = { turns: 7, bulge: 0.22 }, on = (y: number, a: number, k: number): V3 => { const r = Math.max(girth(2.55, 11.9, O, y - 0.3, a, 2.2), girth(2.55, 11.9, O, y + k - 0.3, a, 2.2)) - 0.04; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
      for (const [a, y, w, h] of [[-0.62, 5.0, 0.40, 0.95], [0.62, 5.0, 0.40, 0.95], [0, 5.0, 0.56, 1.35], [0, 8.55, 0.34, 0.75]] as const) lancet(b, on(y, a, 0.3), a, w, h); oculus(b, on(7.55, 0, 0), 0, 0.24, 0.16);
      pearl(b, [0, 12.35, 0], 0.34); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; b.add(tube([[0, 11.75, 0], [Math.sin(a) * 0.42, 11.95, Math.cos(a) * 0.42], [Math.sin(a) * 0.5, 12.5, Math.cos(a) * 0.5]], (t) => lerp(0.09, 0.03, t), { around: 6, seg: 6 }), 'gold'); }
    });
    // ---- its two sisters, in lilac, and a bridge of shell from each to the middle
    for (const s of [-1, 1]) {
      b.at([s * 4.55, 0, -0.95], 0, () => {
        b.add(screw(1.78, 8.9, { turns: 6, n: low ? 18 : 28, bulge: 0.21, a: s < 0 ? '#8d6ce0' : '#5f7fe8', b: s < 0 ? '#f0e2ff' : '#dff0ff', c: '#ffcf6e', ribs: 13 }), 'ceramic', { at: [0, 0.3, 0], rot: s * 1.2 + 2, color: '#ffffff', jitter: 0 });
        gallery(b, 4.35, 1.10, s < 0 ? '#f6e9ff' : '#e6f5ff', s < 0 ? '#9a78e8' : '#6a8cee', 9);
        const O = { turns: 6, bulge: 0.21 }, on = (y: number, a: number, k: number): V3 => { const r = Math.max(girth(1.78, 8.9, O, y - 0.3, a, s * 1.2 + 2), girth(1.78, 8.9, O, y + k - 0.3, a, s * 1.2 + 2)) - 0.03; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
        for (const [a, y] of [[-0.35 * s, 1.9], [0.5 * s, 2.6]] as const) oculus(b, on(y, a, 0), a, 0.27, 0.14); lancet(b, on(4.6, -0.1 * s, 0.3), -0.1 * s, 0.42, 0.98);
        pearl(b, [0, 9.42, 0], 0.26);
      });
      // a flying bridge with a string of pearls under it
      b.add(tube([[s * 3.7, 3.9, -1.1], [s * 2.6, 4.45, -1.4], [s * 1.5, 4.7, -1.7]], 0.30, { around: 8, seg: 8 }).warp((p) => { p[1] = p[1] * 0.999 + 0.0; }), 'ceramic', { color: '#ffe6dc', jitter: 0 }); for (let i = 1; i < 6; i++) { const t = i / 6; b.add(ball(0.10, 8), 'ceramic', { at: [s * lerp(3.7, 1.5, t), lerp(3.9, 4.7, t) + 0.10 * Math.sin(t * Math.PI) - 0.42, lerp(-1.1, -1.7, t) + 0.1], color: '#ffffff', jitter: 0 }); }
      // the youngest stand in front like candlesticks
      b.at([s * 5.75, 0, 1.55], 0, () => { b.add(screw(0.86, 4.3, { turns: 5, n: low ? 14 : 22, bulge: 0.22, a: '#ff7f86', b: '#ffe8d6', c: '#ffd27a' }), 'ceramic', { at: [0, 0.0, 0], rot: s * 2.4, color: '#ffffff', jitter: 0 }); oculus(b, [0, 1.35, 0.68], 0, 0.20, 0.14); pearl(b, [0, 4.5, 0], 0.19, { glow: '#ffe2a8' }); });
    }
    // ---- the fan behind the Hearth: half a pearl shell on a foot of gold, rune by rune along its hinge
    b.at([0, 0.62, 0.55], [-0.24, 0, 0], () => {
      b.add(scallop(4.35, { ribs: 11, open: 1.36, cup: 0.20, thick: 0.20, n: low ? 44 : 77, color: ramp([0, '#ff6f9a'], [0.28, '#ff9fb8'], [0.5, '#ffd0cf'], [0.72, '#fff0e4'], [0.9, '#e6f4ff'], [1, '#c9e6ff']) }), 'ceramic', { color: '#ffffff', jitter: 0 });
      // gold along the lip, one bead where each rib ends
      const lip: V3[] = []; for (let i = 0; i <= 44; i++) { const a = ((i / 44) * 2 - 1) * 1.36, r = 4.42 * (1 - 0.10 * (a / 1.36) ** 2); lip.push([Math.sin(a) * r, Math.cos(a) * r + 0.06, 4.35 * 0.20 * (0.9 + 0.25 * (a / 1.36) ** 2) - 0.05]); } b.add(tube(lip, 0.085, { around: 7, seg: 60 }), 'gold'); for (let i = 0; i <= 11; i++) { const a = ((i / 11) * 2 - 1) * 1.33, r = 4.55 * (1 - 0.10 * (a / 1.36) ** 2); b.add(ball(i % 11 ? 0.15 : 0.24, 10), 'ceramic', { at: [Math.sin(a) * r, Math.cos(a) * r + 0.06, 0.84], color: '#ffffff', jitter: 0 }); }
      b.add(lathe([[1.25, -0.5], [1.15, -0.15], [0.86, 0.12], [0.4, 0.26], [0, 0.28]], 24, { bevel: 0.03 }).scale(1, 1, 0.5), 'gold', { at: [0, 0, 0.12] });
    });
    // two arms of coral come round it, and bear lamps of pearl
    for (const s of [-1, 1]) { const p: V3[] = [[s * 3.1, 0.2, 1.1], [s * 3.55, 1.6, 1.5], [s * 3.2, 2.9, 2.0], [s * 3.5, 3.9, 2.1]], A = lin('#e0506e'), B = lin('#ffc0ae'); b.add(tube(p, (t) => lerp(0.34, 0.15, t), { around: 10, seg: 18 }).paint((_x, y) => mixV(A, B, smooth(0.4, 3.8, y))), 'coral', { color: '#ffffff', jitter: 0 }); b.add(tube([p[1], [s * 4.1, 2.2, 1.8], [s * 4.3, 2.9, 1.9]], (t) => lerp(0.2, 0.11, t), { around: 8, seg: 8 }).paint((_x, y) => mixV(A, B, smooth(0.4, 3.2, y))), 'coral', { color: '#ffffff', jitter: 0 }); pearl(b, [s * 3.5, 4.2, 2.1], 0.27, { glow: '#ffe2a8' }); pearl(b, [s * 4.3, 3.1, 1.9], 0.17, { glow: '#ffe2a8' }); }
    // what has grown up round the foot
    for (const [x, z, s, c, t] of [[-6.4, 0.1, 1.5, CORAL, '#ffe3d0'], [6.5, -0.4, 1.4, '#c86ae0', '#f6d6ff'], [-2.55, 1.75, 0.8, '#ff9a5a', '#ffe9b0'], [2.6, 1.65, 0.75, CORAL, '#ffe3d0'], [-6.2, -2.4, 1.7, '#c86ae0', '#f6d6ff'], [6.1, -2.7, 1.6, CORAL, '#ffe3d0'], [-4.4, 2.5, 0.75, AQUA, '#e4fff6'], [4.5, 2.6, 0.7, '#ffb35c', '#fff0b8']] as const) twigs(b, [x, 0.35, z], s, c, t, 6);
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, x = s * R.range(3.2, 6.3), z = R.range(1.9, 3.0) - Math.abs(x) * 0.12; b.add(ball(R.range(0.28, 0.5), 12, 0.8), 'coral', { at: [x, 0.25, z], color: R.pick(['#ff8f8a', '#ffb35c', '#c86ae0', '#4fd8c8']), jitter: 0.03 }); }
    // ---- the floor before it: one round stone of marble with a hoop of gold and the script of the stars
    b.at([0, 0.16, 2.8], 0, () => { b.add(cyl(2.35, 2.28, 0.14, 40), 'marble', { color: '#efeaf8', jitter: 0 }); b.add(ring(2.1, 0.035, 48, 5), 'gold', { at: [0, 0.14, 0] }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; b.add(glyph(i, 0.34, 0.022).rot(-Math.PI / 2, 0, 0), 'glow', { at: [Math.sin(a) * 1.8, 0.145, Math.cos(a) * 1.8], rot: a, color: '#6fd8ff', jitter: 0 }); } });
    vent = b.point([0, 9.0, -0.4]); b.light([0, 5.6, 1.6], { color: '#ffc46a', intensity: 20, radius: 9, night: 1, priority: 2 });
  });
  void INDIGO; void PEARL; void ROSE; void LAMP;
  const built = b.build(); built.group.name = 'palace'; built.install(engine); const group = new THREE.Group(); group.name = 'palace'; group.add(built.group);
  const hearth = Hearth.for(engine, def, height(0, LAMP.z - 1.4) + 0.05); group.add(hearth.group);
  return { group, built, hearth, vent, update(dt, t, night) { built.update(dt, t, night); hearth.update(dt); }, dispose() { built.dispose(); hearth.dispose(); } };
}
