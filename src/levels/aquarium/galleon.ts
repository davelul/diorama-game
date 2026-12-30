/** VASA II. Resin, hand-stained, sunk on purpose in 1911 and leaning ever since. The coins were extra. */
import * as THREE from 'three';
import { Batch, ball, beam, box, chain, cyl, extrude, lathe, log, ring, rope, sheet, tube, type Built } from '@/kit';
import type { V2, V3 } from '@/kit/geo';
import { clamp01, lerp, smooth } from '@/core/math';
import type { Engine } from '@/render/engine';
import { PLACES as P, height, roads } from './land';
import { arch } from './castle';

const L = 12.4, B = 2.15, WOOD = ['#8a6240', '#7a5436', '#96704a', '#6e4a30', '#845c3c'];
const wide = (u: number): number => (u < 0.42 ? Math.pow(clamp01((u + 0.012) / 0.432), 0.55) : 1 - 0.30 * smooth(0.42, 1, u));
const keel = (u: number): number => 2.3 * Math.pow(clamp01(1 - u / 0.22), 2.2) + 0.5 * smooth(0.86, 1, u), sheer = (u: number): number => 2.55 + 1.5 * Math.pow(clamp01(1 - u / 0.36), 1.8) + 0.9 * smooth(0.5, 1, u);
/** u bow → stern, v keel → rail, s side */
const hull = (u: number, v: number, s: number, out = 0): V3 => { const w = wide(u) * B, fl = Math.pow(Math.sin(clamp01(v * 1.05) * Math.PI * 0.5), lerp(1.3, 0.62, smooth(0.0, 0.35, u))); return [(u - 0.5) * L - 0.9 * v * clamp01(1 - u / 0.12), lerp(keel(u), sheer(u), Math.pow(v, 1.25)), s * (w * fl * (1 - 0.12 * smooth(0.72, 1, v)) + out)]; };

export function buildGalleon(engine: Engine): { group: THREE.Group; built: Built; update(dt: number, t: number, night: number): void; dispose(): void } {
  const q = P.galleon, base = height(q.x, q.z), b = new Batch({ seed: 'vasa2', ground: height, ao: 0.9, jitter: 0.08 }), R = b.rng;
  const nameTex = ((): THREE.CanvasTexture => { const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d')!; g.fillStyle = '#23404a'; g.fillRect(0, 0, 256, 48); g.strokeStyle = '#e0b255'; g.lineWidth = 4; g.strokeRect(3, 3, 250, 42); g.fillStyle = '#f0c668'; g.font = 'bold 32px Georgia, serif'; g.textAlign = 'center'; g.fillText('V A S A  II', 128, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const root = new THREE.Matrix4().makeTranslation(q.x, base - 0.55, q.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.22, q.rot, -0.085, 'YXZ')));
  b.within(root, () => {
    // ---- planking, one strake at a time, with a hole somebody would have to explain
    const N = 11;
    for (const s of [-1, 1]) for (let k = 1; k < N; k++) {
      const v0 = k / N - 0.004, v1 = (k + 1) / N + 0.006; const cuts: [number, number][] = [[0, 0.985]];
      if (s > 0 && k >= 5 && k <= 8) { const m = 0.335 + (k - 6) * 0.012, h = [0.055, 0.115, 0.105, 0.05][k - 5]; cuts.splice(0, 1, [0, m - h + R.range(-0.02, 0.02)], [m + h + R.range(-0.02, 0.02), 0.985]); }
      if (s > 0 && k === 9) cuts.splice(0, 1, [0, 0.60], [0.71, 0.985]);
      for (const [a, z] of cuts) { const n = Math.max(3, Math.round((z - a) * 26)), lap = 0.02 + 0.035 * (k % 2); b.add(sheet(n, 1, (u, v) => hull(lerp(a, z, u), lerp(v0, v1, v), s, lap), { thick: 0.1 * s }), 'wood.old', { color: k === 9 ? '#a8493a' : k === 7 ? '#c09a5a' : WOOD[(k * 3 + (s > 0 ? 1 : 0)) % 5], wear: 0.2 }); }
    }
    for (let i = 0; i <= 15; i++) { const u = 0.04 + (i / 15) * 0.92; for (const s of [-1, 1]) { const pts: V3[] = []; for (let k = 1; k <= 7; k++) pts.push(hull(u, k / 7, s, -0.12)); b.add(tube(pts, 0.085, { around: 5 }), 'wood.dark'); } }
    b.add(sheet(10, 6, (u, v) => { const w = hull(0.2 + 0.75 * u, 0.5, 1)[2] * 0.92; return [(0.2 + 0.75 * u - 0.5) * L, 1.0, (v * 2 - 1) * w]; }), 'wood.dark', { color: '#1c1410' });
    // keel, stem and a beak with a figurehead: a goldfish, gilded, looking surprised
    const st: V3[] = [[0.5 * L, 0.5, 0], [0.3 * L, -0.02, 0], [-0.2 * L, 0, 0], [-0.38 * L, 0.55, 0], [-0.485 * L, 1.8, 0], [-0.55 * L, 3.3, 0], [-0.60 * L, 4.3, 0]]; b.add(tube(st, 0.17, { around: 8 }), 'wood.dark');
    b.add(beam([-0.52 * L, 3.75, 0], [-0.52 * L - 3.4, 5.2, 0], 0.2), 'wood.old', { color: '#7a5436' }); b.at([-0.615 * L, 4.15, 0], [0, -Math.PI / 2, 0.3], () => { b.add(ball(0.46, 14, 1.05).scale(0.62, 1, 1.25), 'gold'); for (const s of [-1, 1]) { b.add(ball(0.13, 8), 'ceramic', { at: [s * 0.24, 0.16, 0.34], color: '#fbf6ea' }); b.add(ball(0.07, 7), 'lacquer', { at: [s * 0.31, 0.16, 0.42], color: '#141210' }); } b.add(ring(0.12, 0.045, 12, 6), 'gold', { at: [0, -0.06, 0.6] }); b.add(extrude([[0, -0.1], [0.7, -0.5], [0.5, 0], [0.75, 0.45], [0, 0.12]], 0.09, { bevel: 0.03 }), 'gold', { at: [0, 0, -0.45], rot: Math.PI / 2 }); });
    // ---- deck, bulwark, hatch
    const dk = (u: number): number => lerp(keel(u), sheer(u), Math.pow(0.80, 1.25)); for (let i = -6; i <= 6; i++) { const z = i * 0.31; let a = 0.05, e = 0.63; while (wide(a) * B * 0.93 < Math.abs(z) + 0.16 && a < 0.5) a += 0.01; if (a > 0.45) continue; if (i > 1 && i < 5) { b.add(sheet(6, 1, (u, v) => { const k = lerp(a, 0.25, u); return [(k - 0.5) * L, dk(k), z + (0.5 - v) * 0.29]; }, { thick: 0.09 }), 'wood.old'); a = 0.41; } b.add(sheet(12, 1, (u, v) => { const k = lerp(a, e, u); return [(k - 0.5) * L, dk(k), z + (0.5 - v) * 0.29]; }, { thick: 0.09 }), 'wood.old', { color: R.pick(['#a58a68', '#9a7f5e', '#b09470']) }); }
    for (const s of [-1, 1]) { const r: V3[] = []; for (let k = 0; k <= 18; k++) r.push(hull(0.02 + (k / 18) * 0.62, 1.0, s, 0.05)); b.add(tube(r, 0.11, { around: 7 }), 'wood.paint.worn', { color: '#c8a050' }); }
    b.at([0.6, dk(0.55) + 0.12, -0.2], 0, () => { b.add(box(1.7, 0.3, 1.3), 'wood.dark'); for (let i = 0; i < 5; i++) { b.add(box(1.5, 0.1, 0.1), 'wood.old', { at: [0, 0.18, -0.44 + i * 0.22] }); b.add(box(0.1, 0.1, 1.1), 'wood.old', { at: [-0.6 + i * 0.3, 0.21, 0] }); } });
    // ---- stern castle: two storeys of overconfidence
    b.at([0.31 * L, 0, 0], 0, () => { const w = B * 0.80, y0 = dk(0.72);
      for (const [y, h, d, c] of [[y0 - 0.2, 1.5, 4.0, '#8a4a38'], [y0 + 1.3, 1.25, 2.7, '#3f6d72']] as const) { const x0 = 2.05 - d; b.add(extrude([[x0, 0], [2.0, 0], [2.35, h], [x0 - 0.05, h]], w * 2 * (h > 1.4 ? 1 : 0.9), { bevel: 0.05 }), 'wood.paint.worn', { at: [0, y, 0], color: c }); b.add(box(d + 0.45, 0.14, w * 2.12 * (h > 1.4 ? 1 : 0.9), { bevel: 0.04 }), 'gold', { at: [2.2 - d / 2, y + h, 0], color: '#d8a648' });
        for (let i = 0; i < Math.floor(d / 0.95); i++) for (const s of [-1, 1]) { const x = x0 + 0.7 + i * 0.95; b.at([x, y + 0.45, s * w * (h > 1.4 ? 1.0 : 0.9)], s > 0 ? 0 : Math.PI, () => { b.add(extrude(arch(0.42, 0.68), 0.06, { bevel: 0.01 }), 'glow', { color: '#a8ffd8' }); b.add(extrude(arch(0.58, 0.78), 0.14, { bevel: 0.03, holes: [arch(0.42, 0.68).map(([a, c2]): V2 => [a, c2 + 0.03])] }), 'gold', { at: [0, -0.04, 0.02] }); }); } 
        for (let i = -1; i <= 1; i++) b.at([2.2 + (y > y0 ? 0.12 : 0), y + 0.4, i * 1.0 * (h > 1.4 ? 1 : 0.85)], Math.PI / 2, () => { b.add(extrude(arch(0.62, 0.86), 0.06, { bevel: 0.01 }), 'glow', { color: '#a8ffd8' }); b.add(extrude(arch(0.78, 0.98), 0.16, { bevel: 0.03, holes: [arch(0.62, 0.86).map(([a, c2]): V2 => [a, c2 + 0.03])] }), 'gold', { at: [0, -0.05, 0.02] }); }); }
      for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) if (!(s > 0 && i === 2)) b.add(lathe([[0.05, 0], [0.09, 0.14], [0.045, 0.4], [0.07, 0.46]], 7, { bevel: 0 }), 'gold', { at: [-0.5 + i * 0.4, y0 + 2.62, s * w * 0.86], color: '#c9953e' }); for (const s of [-1, 1]) b.add(beam([-0.6, y0 + 3.1, s * w * 0.86], [2.45, y0 + 3.16, s * w * 0.86], 0.1), 'wood.dark');
      b.at([2.62, y0 + 3.15, 0], 0, () => { b.add(tube([[-0.3, -0.4, 0], [0, -0.2, 0], [0, 0.1, 0]], 0.05), 'iron.rusty'); b.add(cyl(0.2, 0.26, 0.5, 8), 'glow', { at: [0, 0.12, 0], color: '#9affc8' }); b.add(lathe([[0.32, 0], [0.3, 0.08], [0.08, 0.26], [0, 0.4]], 8), 'gold', { at: [0, 0.6, 0] }); b.add(cyl(0.24, 0.2, 0.08, 8), 'gold', { at: [0, 0.06, 0] }); });
    });
    // ---- cannon, one with a tenant (see life)
    for (const [u, s] of [[0.47, 1], [0.58, 1], [0.47, -1]] as const) { const p = hull(u, 0.86, s); b.at([p[0], p[1] - 0.05, p[2] - s * 0.5], s > 0 ? 0.12 : Math.PI, () => { b.add(lathe([[0, 0], [0.17, 0], [0.19, 0.12], [0.15, 0.5], [0.12, 1.15], [0.17, 1.2], [0.16, 1.32], [0.09, 1.32], [0.09, 1.0], [0, 1.0]], 12, { bevel: 0.01 }).rot(Math.PI / 2, 0, 0), 'copper.patina', { at: [0, 0.22, 0] }); b.add(box(0.42, 0.22, 0.7), 'wood.dark', { at: [0, 0, 0.1] }); }); }
    // ---- masts: one whole, one that gave up
    const m1: V3 = [-0.17 * L, dk(0.33) - 0.3, 0]; b.at(m1, 0, () => {
      b.add(log(8.4, 0.2, 0.1), 'wood.old', { at: [0, 4.2, 0], rot: [0, 0, Math.PI / 2], color: '#8b6b4a' }); b.add(lathe([[0.2, 0], [0.56, 0.12], [0.62, 0.5], [0.54, 0.5], [0.46, 0.18], [0, 0.18]], 14, { bevel: 0.02 }), 'wood.dark', { at: [0, 6.2, 0] });
      for (const [y, w, dr, sag] of [[5.6, 2.2, 2.5, 0.55], [7.7, 1.5, 1.35, 0.35]] as const) { b.add(log(w * 2 + 0.5, 0.09, 0.06), 'wood.old', { at: [0.12, y, 0], rot: [0, Math.PI / 2 + 0.25, 0.05] });
        b.add(sheet(12, 9, (u, v) => { const x = (u * 2 - 1) * w, ho = v * dr * (1 - 0.28 * smooth(0.55, 1, v) * (0.5 + 0.5 * Math.sin(u * 19 + 1) * Math.sin(u * 7.0))); const be = Math.sin(v * Math.PI * 0.8) * sag; const c = Math.cos(0.25), s2 = Math.sin(0.25); return [-(be + 0.16) * c - x * s2 * -1, y - 0.08 - ho, x * c + be * s2]; }, { sway: (u, v) => [0.10, 0.02, 0.05, smooth(0, 0.6, v) * (0.5 + 0.5 * Math.abs(u - 0.5))] }), 'canvas', { color: '#cdbf9c', bucket: 'sheet' }); }
      b.add(rope([0, 8.1, 0], [-0.36 * L - 3.2, 5.2 - m1[1], 0], 0.03, 0.5), 'rope.dark'); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b.add(rope([0, 6.2, s * 0.15], [-0.7 + i * 0.5, sheer(0.33) - m1[1], s * wide(0.33) * B * 0.9], 0.028), 'rope.dark'); for (let k = 1; k < 7; k++) { const f = k / 8; b.add(rope([lerp(-0.7, 0, f), lerp(sheer(0.33) - m1[1], 6.2, f), s * lerp(wide(0.33) * B * 0.9, 0.15, f)], [lerp(0.8, 0, f), lerp(sheer(0.33) - m1[1], 6.2, f), s * lerp(wide(0.33) * B * 0.9, 0.15, f)], 0.016), 'rope.dark'); } }
      b.add(extrude([[0, 0], [-1.3, 0.12], [-1.0, 0.32], [-1.35, 0.56], [0, 0.66]], 0.03, { bevel: 0.01 }).warp((p) => { p[2] += Math.sin(p[0] * 4) * 0.08; }).smooth(60), 'felt', { at: [0, 7.9, 0], rot: 0.6, color: '#d8483c' });
    });
    const m2: V3 = [0.10 * L, dk(0.6) - 0.3, -0.1]; b.at(m2, 0, () => { b.add(log(3.2, 0.21, 0.19), 'wood.old', { at: [0, 1.6, 0], rot: [0, 0, Math.PI / 2] }); for (let i = 0; i < 6; i++) b.add(box(0.07, R.range(0.25, 0.6), 0.06), 'wood.light', { at: [R.range(-0.12, 0.12), 3.35, R.range(-0.12, 0.12)], rot: [R.range(-0.2, 0.2), 0, R.range(-0.2, 0.2)] });
      b.at([0.05, 3.1, 0.1], [0.25, 0.5, -2.02], () => { b.add(log(4.6, 0.18, 0.1), 'wood.old', { at: [0, 2.3, 0], rot: [0, 0, Math.PI / 2] }); b.add(log(2.8, 0.08, 0.06), 'wood.old', { at: [0, 3.2, 0], rot: [0, 0.3, 0] }); }); b.add(rope([0, 3.1, 0], [1.6, 2.2, 1.9], 0.026, 0.4), 'rope.dark'); });
    b.add(chain([-0.46 * L, 3.2, 1.0], [-0.52 * L, 1.0, 2.2], { link: 0.22, r: 0.04, sag: 0.5 }), 'iron.rusty');
    // weed that has made itself at home
    for (let i = 0; i < 70; i++) { const u = R.range(0.05, 0.95), v = R.range(0.35, 0.9), s = R.chance(0.7) ? 1 : -1, p = hull(u, v, s, 0.06); b.add(ball(R.range(0.08, 0.24), 6, 0.6), 'moss', { at: p, color: R.pick(['#3f6a4a', '#5f8a4a', '#2f5a50']) }); }
    for (let i = 0; i < 34; i++) { const p = hull(R.range(0.1, 0.9), R.range(0.4, 0.75), 1, 0.08); b.add(lathe([[0.11, 0], [0.06, 0.12], [0.035, 0.12], [0.03, 0.05]], 7, { bevel: 0 }).rot(Math.PI / 2, 0, 0), 'bone', { at: p, scale: R.range(0.6, 1.3) }); }
  });
  // ---- the coins: out through the hole, down the bank, as far as the road and no further
  const hole = new THREE.Vector3(...hull(0.335, 0.45, 1, 0.3)).applyMatrix4(root), M: THREE.Matrix4[] = [], M2: THREE.Matrix4[] = []; const near = roads[0];
  for (let i = 0; i < 260; i++) { const t = Math.pow(R.next(), 1.5), a = 1.0 + R.gauss() * 0.42, x = hole.x + Math.cos(a) * t * 6.8 + R.gauss() * 0.35, z = hole.z + Math.sin(a) * t * 5.6 + R.gauss() * 0.3 - 0.2; if (near.nearest?.(x, z) && near.nearest(x, z).d < 1.7) continue; const heap = 0.55 * Math.exp(-t * t * 26), tilt = R.range(0.05, 0.5) + heap * 0.4; const m = new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) + 0.03 + heap * R.next(), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt * Math.sin(i), R.range(0, 6.3), tilt * Math.cos(i * 1.7), 'YXZ')), new THREE.Vector3().setScalar(R.range(0.85, 1.25))); (i % 7 === 0 ? M2 : M).push(m); }
  b.instanced(M, (c) => { c.add(lathe([[0, 0], [0.17, 0], [0.17, 0.045], [0.145, 0.045], [0.135, 0.032], [0, 0.032]], 14, { bevel: 0.006 }), 'gold', { color: '#ffce6a', wear: -0.3 }); }); b.instanced(M2, (c) => { c.add(lathe([[0, 0], [0.15, 0], [0.15, 0.04], [0.125, 0.04], [0.12, 0.03], [0, 0.03]], 14, { bevel: 0.006 }), 'steel', { color: '#e0e4e8', wear: -0.3 }); });
  b.at([hole.x + 1.4, height(hole.x + 1.4, hole.z + 1.9) + 0.02, hole.z + 1.9], 0.5, () => { b.add(lathe([[0, 0], [0.12, 0], [0.13, 0.04], [0.05, 0.1], [0.05, 0.26], [0.2, 0.4], [0.24, 0.62], [0.2, 0.62], [0.16, 0.42], [0, 0.36]], 14, { bevel: 0.008 }).rot(0, 0, 1.2), 'gold', { at: [0, 0.18, 0] }); b.add(ball(0.09, 10), 'lacquer', { at: [0.5, 0.07, 0.3], color: '#c0203a' }); b.add(ball(0.08, 10), 'ceramic', { at: [0.2, 0.06, 0.55], color: '#fbf4ea' }); b.add(ball(0.08, 10), 'lacquer', { at: [-0.4, 0.06, 0.5], color: '#1f8a5a' }); });
  const built = b.build(); built.install(engine); built.group.name = 'galleon';
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.32), new THREE.MeshStandardMaterial({ map: nameTex, roughness: 0.6 })); const np = hull(0.13, 0.94, 1, 0.16), n2 = hull(0.22, 0.94, 1, 0.16); plate.position.set((np[0] + n2[0]) / 2, (np[1] + n2[1]) / 2, (np[2] + n2[2]) / 2 + 0.02); plate.rotation.y = -Math.atan2(n2[2] - np[2], n2[0] - np[0]); plate.rotation.z = Math.atan2(n2[1] - np[1], n2[0] - np[0]); const pg = new THREE.Group(); pg.matrixAutoUpdate = false; pg.matrix.copy(root); pg.add(plate); built.group.add(pg);
  const light = engine.lights.add({ ...new THREE.Vector3(0.31 * L, 4.2, 2.8).applyMatrix4(root), color: '#7fffc4', intensity: 16, radius: 8, night: 1, priority: 2 } as never);
  void light;
  return { group: built.group, built, update(dt, t, night) { built.update(dt, t, night); }, dispose() { built.dispose(); nameTex.dispose(); plate.geometry.dispose(); (plate.material as THREE.Material).dispose(); } };
}
