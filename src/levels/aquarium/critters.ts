/** Small tenants: a crab in the helmet of a knight, and two seahorses. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, extrude, lathe, sheet, tube, type Built } from '@/kit';
import type { V3 } from '@/kit/geo';
import { clamp01, lerp, smooth } from '@/core/math';
import { height } from './land';

export function buildCritters(): { group: THREE.Group; update(dt: number, t: number, night: number): void; dispose(): void } {
  const group = new THREE.Group(); group.name = 'critters'; const bin: Built[] = []; const make = (seed: string, f: (b: Batch) => void): Built => { const b = new Batch({ seed, ground: null, ao: 0.4, jitter: 0.04, castShadow: seed === 'crab' }); f(b); const q = b.build(); bin.push(q); group.add(q.group); return q; };
  // ---- crab
  const RED = '#e2502e', PALE = '#ffb890';
  const crab = make('crab', (b) => {
    b.add(ball(0.42, 16, 0.5).scale(1.25, 1, 0.9), 'lacquer', { at: [0, 0.34, 0], color: RED, wear: -0.4 }); for (const s of [-1, 1]) { b.add(tube([[s * 0.13, 0.45, 0.3], [s * 0.15, 0.68, 0.38]], 0.028, { around: 6 }), 'lacquer', { color: RED }); b.add(ball(0.085, 10), 'ceramic', { at: [s * 0.15, 0.73, 0.4], color: '#fffaf0' }); b.add(ball(0.05, 8), 'lacquer', { at: [s * 0.15, 0.735, 0.46], color: '#0c0a08' }); }
    // the helmet of a knight who took it off for a moment, worn at an angle, with what is left of the plume
    b.at([0, 0.66, -0.14], [-0.34, 0, 0.14], () => { const ST = '#b9c6e2'; b.add(lathe([[0.60, -0.10], [0.585, 0.14], [0.56, 0.34], [0.44, 0.60], [0.22, 0.76], [0, 0.80]], 28, { bevel: 0 }), 'brass', { color: ST }); b.add(lathe([[0.60, -0.14], [0.655, -0.11], [0.64, -0.02], [0.59, 0.0]], 28, { bevel: 0.01 }), 'gold'); b.add(tube([[0, 0.10, 0.62], [0, 0.42, 0.57], [0, 0.72, 0.30], [0, 0.84, -0.04], [0, 0.66, -0.38], [0, 0.20, -0.61]], 0.045, { around: 6, seg: 18 }), 'gold'); for (const s of [-1, 1]) b.add(box(0.26, 0.055, 0.05, { bevel: 0.01 }), 'matte', { at: [s * 0.20, 0.24, 0.545], rot: [0, s * 0.36, s * -0.12], color: '#18183c' }); for (let i = 0; i < 4; i++) b.add(cyl(0.022, 0.022, 0.03, 6).rot(Math.PI / 2, 0, 0), 'matte', { at: [0.15 + (i % 2) * 0.10, 0.10 - (i >> 1) * 0.09, 0.57 - (i % 2) * 0.03], color: '#18183c' });
      b.add(sheet(10, 3, (u, v) => { const a = u * 2.1, r = 0.84 + 0.06 * Math.sin(u * 9) + v * (0.34 - 0.10 * u); return [0.06 * Math.sin(u * 7 + v), Math.cos(a * 0.9 + 0.1) * r + 0.02, 0.10 - Math.sin(a * 0.9 + 0.1) * r]; }, { thick: 0.07 }), 'silk', { color: '#ff4f6e' }); });
    for (const s of [-1, 1]) { b.node(s < 0 ? 'clawL' : 'clawR', [s * 0.42, 0.36, 0.24], 0, (c) => { c.add(tube([[0, 0, 0], [s * 0.26, 0.02, 0.14], [s * 0.3, 0.12, 0.36]], 0.07, { around: 8 }), 'lacquer', { color: RED }); c.add(ball(0.2, 12, 0.8).scale(0.75, 1, 1.2), 'lacquer', { at: [s * 0.3, 0.2, 0.52], color: RED }); for (const k of [-1, 1]) c.add(lathe([[0.075, 0], [0.06, 0.14], [0, 0.32]], 8).rot(Math.PI / 2, 0, 0), 'lacquer', { at: [s * 0.3 + k * 0.075, 0.22, 0.62], rot: [0, -k * 0.25, 0], color: PALE }); });
      for (const g of [0, 1]) b.node(`leg${s}${g}`, [s * 0.4, 0.3, 0], 0, (l) => { for (let i = 0; i < 2; i++) { const z = -0.24 + (i * 2 + g) * 0.13, y = 0; l.add(tube([[0, y, z], [s * 0.34, 0.2, z * 1.7], [s * 0.6, -0.28, z * 2.2]], (t) => lerp(0.055, 0.02, t), { around: 6 }), 'lacquer', { color: i ? RED : '#c84022' }); } }); }
  });
  // ---- seahorses
  const horse = (seed: string, col: string, col2: string): Built => make(seed, (b) => {
    const pts: V3[] = [[0, 1.45, 0.02], [0, 1.2, -0.12], [0, 0.9, -0.05], [0, 0.6, 0.1], [0, 0.3, 0.06], [0, 0.05, -0.06], [0, -0.2, -0.08], [0, -0.42, 0.04], [0, -0.48, 0.2], [0, -0.38, 0.29], [0, -0.28, 0.22], [0, -0.3, 0.13]]; const rad = (t: number): number => (t < 0.32 ? lerp(0.12, 0.25, smooth(0.08, 0.32, t)) : lerp(0.25, 0.03, smooth(0.32, 0.72, t))) * (1 + 0.09 * Math.sin(t * 120));
    b.add(tube(pts, rad, { around: 9, seg: 80 }).paint((_x, y, z) => { const k = clamp01(z * 3); return [1 + 0.3 * k, 1 + 0.25 * k, 1 + 0.1 * k + 0.02 * y]; }), 'ceramic', { color: col }); b.add(ball(0.2, 12).scale(0.8, 0.95, 1.1), 'ceramic', { at: [0, 1.5, 0.08], color: col }); b.add(tube([[0, 1.47, 0.2], [0, 1.42, 0.4], [0, 1.40, 0.55]], (t) => 0.075 - 0.02 * Math.sin(t * 3.1), { around: 8 }), 'ceramic', { color: col }); for (const s of [-1, 1]) { b.add(ball(0.055, 9), 'ceramic', { at: [s * 0.145, 1.55, 0.17], color: '#fff6e0' }); b.add(ball(0.032, 7), 'lacquer', { at: [s * 0.185, 1.55, 0.19], color: '#0c0a08' }); } for (let i = 0; i < 5; i++) b.add(cyl(0.035, 0, 0.16, 6), 'ceramic', { at: [0, 1.63 - Math.abs(i - 1) * 0.02, 0.1 - i * 0.055], rot: [-i * 0.35, 0, 0], color: col2 });
    b.node('fin', [0, 0.86, -0.27], 0, (f) => { f.add(extrude([[0, -0.2], [0.26, -0.14], [0.3, 0.04], [0.24, 0.2], [0, 0.24]], 0.025, { bevel: 0.008 }), 'ceramic', { rot: Math.PI / 2, color: col2 }); });
  });
  const h1 = horse('horse1', '#ffb21e', '#ff7a3a'), h2 = horse('horse2', '#f08ab0', '#ffd0a0'), at: [Built, V3, number][] = [[h1, [-25.6, height(-25.6, -10.8) + 2.6, -10.8], 0.7], [h2, [16.6, height(16.6, -19.0) + 2.7, -19.0], -0.5]]; for (const [h] of at) h.group.scale.setScalar(1.25);
  let x = 7, dir = 1, wait = 2, walk = 0, will = 0, ph = 0;
  return {
    group,
    update(dt, t, night) {
      for (const q of bin) q.update(dt, t, night);
      wait -= dt; const go = wait < 0; will += ((go ? 1 : 0) - will) * Math.min(1, dt * 5); walk += (will - walk) * Math.min(1, dt * 5); x += dir * 0.9 * walk * dt; if (go && (dir > 0 ? x > 12.6 : x < 5.2) && wait < -1) { dir = -dir; wait = 5; } else if (go && wait < -3.4) wait = 2.2; ph += dt * 8 * walk; const z = 23.1 + Math.sin(x * 0.7) * 0.5;
      crab.group.position.set(x, height(x, z) + Math.sin(ph) ** 2 * 0.05, z); crab.group.rotation.set(0, 0.1 + 0.12 * Math.sin(t * 0.4), Math.sin(ph) * 0.03); for (const s of [-1, 1]) { for (const g of [0, 1]) { const l = crab.nodes[`leg${s}${g}`]; if (l) { l.rotation.z = s * Math.sin(ph + g * Math.PI) * 0.22 * walk; l.rotation.y = Math.cos(ph + g * Math.PI) * 0.25 * walk; } } } const up = (1 - walk) * smooth(0.55, 0.9, Math.sin(t * 0.9)); const cl = crab.nodes.clawL, cr = crab.nodes.clawR; if (cl) cl.rotation.x = -0.1 - up * 1.1 + Math.sin(t * 4.2) * 0.14 * up; if (cr) cr.rotation.x = -0.05 - walk * 0.3;
      at.forEach(([h, p, yaw], i) => { const a = t * 0.5 + i * 2.2; h.group.position.set(p[0] + Math.sin(a * 0.6) * 0.4, p[1] + Math.sin(a) * 0.28, p[2] + Math.cos(a * 0.47) * 0.3); h.group.rotation.set(0.12 * Math.sin(a * 0.9), yaw + 0.5 * Math.sin(a * 0.31), 0.05 * Math.sin(a)); const f = h.nodes.fin; if (f) f.rotation.y = Math.sin(t * 5.2 + i) * 0.42; });
    },
    dispose() { for (const q of bin) q.dispose(); },
  };
}
