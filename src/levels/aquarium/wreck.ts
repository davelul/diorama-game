/**
 * A ship of the sky, and how far it got. She came down through the top of the water one night, and the reef has had her since: fins torn on their spars, the keel of crystal cracked and still trying, the dragon at the bow looking a little surprised.
 * What flies comes out of the hole in her side.
 */
import * as THREE from 'three';
import { Batch, ball, beam, box, cyl, extrude, lathe, log, ring, rope, sheet, tube, type Built } from '@/kit';
import { Geo, type V2, type V3 } from '@/kit/geo';
import { clamp01, lerp, smooth } from '@/core/math';
import type { Engine } from '@/render/engine';
import { PLACES as P, height, roads } from './land';
import { arch, glyph, lin, mixV, twigs } from './shapes';

const L = 12.4, B = 2.15, WOOD = ['#8a5f8e', '#7e5686', '#956896', '#754e7c', '#8a5f8e'], GOLD_PAINT = '#f2c062', RED = '#d8506a';
const wide = (u: number): number => (u < 0.42 ? Math.pow(clamp01((u + 0.012) / 0.432), 0.55) : 1 - 0.30 * smooth(0.42, 1, u));
const keel = (u: number): number => 2.3 * Math.pow(clamp01(1 - u / 0.22), 2.2) + 0.5 * smooth(0.86, 1, u), sheer = (u: number): number => 2.55 + 1.5 * Math.pow(clamp01(1 - u / 0.36), 1.8) + 0.9 * smooth(0.5, 1, u);
/** u bow → stern, v keel → rail, s side */
const hull = (u: number, v: number, s: number, out = 0): V3 => { const w = wide(u) * B, fl = Math.pow(Math.sin(clamp01(v * 1.05) * Math.PI * 0.5), lerp(1.3, 0.62, smooth(0.0, 0.35, u))); return [(u - 0.5) * L - 0.9 * v * clamp01(1 - u / 0.12), lerp(keel(u), sheer(u), Math.pow(v, 1.25)), s * (w * fl * (1 - 0.12 * smooth(0.72, 1, v)) + out)]; };
/** a fin on ribs, like the wing of a flying fish: n rays from a root at the origin, in the xy plane, torn where `torn` says so */
function fin(b: Batch, rays: [number, number][], o: { color: string; edge: string; torn?: number[]; r?: number; bow?: number }): void {
  const A = lin(o.color), E = lin(o.edge), bow = o.bow ?? 0.35, at = (a: number, l: number, t: number): V3 => [Math.sin(a) * l * t, Math.cos(a) * l * t, Math.sin(t * Math.PI * 0.8) * bow * l * 0.3];
  rays.forEach(([a, l], i) => { const p: V3[] = []; for (let k = 0; k <= 6; k++) p.push(at(a, l, k / 6)); b.add(tube(p, (t) => (o.r ?? 0.08) * lerp(1.2, 0.4, t), { around: 6, seg: 8 }), 'gold', { color: GOLD_PAINT }); if (!i) return; const [a0, l0] = rays[i - 1], rip = o.torn?.includes(i);
    b.add(sheet(6, 10, (u, v) => { const e = lerp(l0, l, u) * (1 - 0.16 * Math.sin(u * Math.PI)) * (rip ? 1 - 0.55 * Math.pow(Math.abs(Math.sin(u * Math.PI * 1.5 + 0.4)), 0.7) : 1), q = at(lerp(a0, a, u), e, 0.04 + 0.96 * v); q[2] += 0.10 * Math.sin(u * Math.PI) * v * l * 0.5; return q; }, { sway: (u, v) => [0.02, 0.02, 0.12, smooth(0.1, 1, v) * Math.sin(u * Math.PI)] }).paint((x, y) => mixV(A, E, smooth(0.45, 1.0, Math.hypot(x, y) / Math.max(l, l0)))), 'silk', { color: '#ffffff', bucket: 'sheet', jitter: 0 }); });
}
function dragon(b: Batch): void { // the figurehead, looking down -x: a long neck in scales of gold and teal, an open mouth, horns like branches
  const A = lin('#2fa69c'), C = lin('#ffe2a0'), neck: V3[] = [[1.5, -1.5, 0], [0.5, -0.5, 0], [-0.15, 0.45, 0], [-0.25, 1.35, 0], [-0.75, 1.95, 0]];
  b.add(tube(neck, (t) => lerp(0.46, 0.30, t), { around: 12, seg: 22 }).paint((x, _y, z) => mixV(A, C, smooth(0.05, -0.28, x + 0.1) * smooth(0.3, 0.1, Math.abs(z)) * 0.0)), 'ceramic', { color: '#2fa69c', jitter: 0 }); for (let i = 1; i < 9; i++) { const t = i / 9, k = t * 4, j = Math.min(3, Math.floor(k)), f = k - j, p = neck[j].map((q, n) => lerp(q, neck[j + 1][n], f)) as V3, s = 0.34 * (1 - 0.3 * t); b.add(extrude([[0, -s], [s * 1.5, 0.1], [0, s]], 0.10, { bevel: 0.03 }), 'gold', { at: [p[0] + 0.40 - 0.12 * t, p[1] + 0.14, 0], rot: [0, 0, 0.5 - t * 1.1] }); }
  b.at([-0.95, 2.05, 0], [0, 0, 0.10], () => {
    b.add(ball(0.5, 18, 0.82).warp((p) => { if (p[0] < 0) { const k = -p[0] / 0.5; p[0] *= 1 + 0.9 * k; p[1] *= 1 - 0.30 * k; p[2] *= 1 - 0.32 * k; if (p[1] < 0) p[1] *= 0.35; } }).smooth(70), 'ceramic', { color: '#35b3a6', jitter: 0 }); b.add(ball(0.36, 14, 0.5).warp((p) => { if (p[0] < 0) { p[0] *= 1.9; p[2] *= 0.8; } }).smooth(70), 'ceramic', { at: [-0.05, -0.34, 0], rot: [0, 0, 0.42], color: '#f6e6c4', jitter: 0 }); b.add(ball(0.2, 10, 0.4).scale(2.2, 1, 0.9), 'ceramic', { at: [-0.45, -0.24, 0], rot: [0, 0, 0.3], color: '#e04a6a', jitter: 0 });
    for (const s of [-1, 1]) { b.add(ball(0.14, 12), 'ceramic', { at: [-0.20, 0.20, s * 0.33], color: '#fffaf0', jitter: 0 }); b.add(ball(0.085, 10), 'glow.always', { at: [-0.27, 0.19, s * 0.40], color: '#48e0ff', jitter: 0 }); b.add(tube([[0.05, 0.36, s * 0.22], [0.42, 0.78, s * 0.42], [1.0, 1.0, s * 0.52], [1.45, 1.35, s * 0.42]], (t) => lerp(0.11, 0.03, t), { around: 7, seg: 12 }), 'gold'); b.add(tube([[0.55, 0.86, s * 0.45], [0.62, 1.2, s * 0.66], [0.85, 1.45, s * 0.72]], (t) => lerp(0.07, 0.025, t), { around: 6, seg: 6 }), 'gold'); b.add(tube([[-0.85, 0.02, s * 0.20], [-1.25, -0.10, s * 0.55], [-1.15, -0.55, s * 0.85], [-0.75, -0.75, s * 0.95]], (t) => lerp(0.05, 0.015, t), { around: 5, seg: 12 }), 'gold'); for (let i = 0; i < 4; i++) b.add(cyl(0.045, 0.0, 0.14, 5).rot(Math.PI, 0, 0), 'ceramic', { at: [-0.88 + i * 0.17, -0.06, s * (0.14 + i * 0.03)], color: '#ffffff', jitter: 0 }); b.add(extrude([[0, 0], [0.55, 0.30], [0.75, 0.02], [0.48, -0.10], [0.62, -0.34], [0.1, -0.22]], 0.06, { bevel: 0.02 }), 'silk', { at: [0.22, 0.02, s * 0.40], rot: [0, s * -0.5, 0], color: '#ff8f8a', jitter: 0 }); }
  });
}

export function buildWreck(engine: Engine): { group: THREE.Group; built: Built; update(dt: number, t: number, night: number): void; dispose(): void } {
  const q = P.galleon, base = height(q.x, q.z), low = engine.quality.name === 'low', b = new Batch({ seed: 'vasa2', ground: height, ao: 0.9, jitter: 0.03 }), R = b.rng;
  const root = new THREE.Matrix4().makeTranslation(q.x, base - 0.55, q.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.22, q.rot, -0.085, 'YXZ')));
  b.within(root, () => {
    // ---- planking, one strake at a time, and the hole she went down with
    const N = 11;
    for (const s of [-1, 1]) for (let k = 1; k < N; k++) {
      const v0 = k / N - 0.004, v1 = (k + 1) / N + 0.006; const cuts: [number, number][] = [[0, 0.985]];
      if (s > 0 && k >= 5 && k <= 8) { const m = 0.335 + (k - 6) * 0.012, h = [0.055, 0.115, 0.105, 0.05][k - 5]; cuts.splice(0, 1, [0, m - h + R.range(-0.02, 0.02)], [m + h + R.range(-0.02, 0.02), 0.985]); }
      if (s > 0 && k === 9) cuts.splice(0, 1, [0, 0.60], [0.71, 0.985]);
      for (const [a, z] of cuts) { const n = Math.max(3, Math.round((z - a) * (low ? 16 : 26))), lap = 0.02 + 0.035 * (k % 2); b.add(sheet(n, 1, (u, v) => hull(lerp(a, z, u), lerp(v0, v1, v), s, lap), { thick: 0.1 * s }), 'wood.paint', { color: k === 9 ? RED : k === 7 ? GOLD_PAINT : WOOD[(k * 3 + (s > 0 ? 1 : 0)) % 5], wear: 0.1 }); }
    }
    for (let i = 0; i <= 15; i++) { const u = 0.04 + (i / 15) * 0.92; for (const s of [-1, 1]) { const pts: V3[] = []; for (let k = 1; k <= 7; k++) pts.push(hull(u, k / 7, s, -0.12)); b.add(tube(pts, 0.085, { around: 5 }), 'wood.dark', { color: '#4a3a66' }); } }
    b.add(sheet(10, 6, (u, v) => { const w = hull(0.2 + 0.75 * u, 0.5, 1)[2] * 0.92; return [(0.2 + 0.75 * u - 0.5) * L, 1.0, (v * 2 - 1) * w]; }), 'wood.dark', { color: '#1c1428' });
    // ---- the keel: one long crystal in claws of gold. It broke under the bow, and light runs out of the crack
    { const g = (x0: number, x1: number, y0: number, y1: number, r: number, lean: number): void => { const c = new Geo(), ax = new THREE.Vector3(x1 - x0, y1 - y0, lean).normalize(), up = new THREE.Vector3(0, 1, 0).addScaledVector(ax, -ax.y).normalize(), si = new THREE.Vector3().crossVectors(ax, up), ring2 = (x: number, y: number, z: number, k: number): V3[] => Array.from({ length: 6 }, (_, i): V3 => { const a = (i / 6) * Math.PI * 2; return [x + (up.x * Math.cos(a) + si.x * Math.sin(a)) * k, y + (up.y * Math.cos(a) + si.y * Math.sin(a)) * k, z + (up.z * Math.cos(a) + si.z * Math.sin(a)) * k]; });
        const a = ring2(x0, y0, 0, r * 0.55), m = ring2(lerp(x0, x1, 0.12), lerp(y0, y1, 0.12), 0, r), n = ring2(lerp(x0, x1, 0.86), lerp(y0, y1, 0.86), lean * 0.86, r * 0.92), z: V3 = [x1, y1, lean]; const tri = (p: V3, q2: V3, s: V3): void => { const u = new THREE.Vector3(q2[0] - p[0], q2[1] - p[1], q2[2] - p[2]), v = new THREE.Vector3(s[0] - p[0], s[1] - p[1], s[2] - p[2]), nn = u.cross(v).normalize(); const i = c.verts; for (const e of [p, q2, s]) c.v(...e, nn.x, nn.y, nn.z, ...e, nn.x, nn.y, nn.z); c.tri(i, i + 1, i + 2); };
        for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(a[i], m[j], m[i]); tri(a[i], a[j], m[j]); tri(m[i], n[j], n[i]); tri(m[i], m[j], n[j]); tri(n[i], n[j], z); } b.add(c, 'glow.always', { color: '#3fc4f0', jitter: 0 }); };
      g(5.6, -1.2, 0.15, -0.10, 0.34, 0); g(-3.2, -1.4, 0.35, 0.05, 0.34, 0.1); g(-3.2, -6.4, 0.35, 2.3, 0.30, 0); for (const u of [0.62, 0.78, 0.92, 0.18]) for (const s of [-1, 1]) b.add(tube([[(u - 0.5) * L, keel(u) - 0.25, s * 0.30], [(u - 0.5) * L, keel(u) + 0.10, s * 0.44], hull(u, 0.20, s, 0.06)], 0.09, { around: 6 }), 'gold', { color: GOLD_PAINT }); b.anchor('crack', [-1.3, 0.4, 0.9]); }
    b.at([-0.56 * L, 3.6, 0], [0, 0, -0.06], () => dragon(b));
    // ---- deck, bulwark, a round hatch with a rune of lift on it
    const dk = (u: number): number => lerp(keel(u), sheer(u), Math.pow(0.80, 1.25)); for (let i = -6; i <= 6; i++) { const z = i * 0.31; let a = 0.05, e = 0.63; while (wide(a) * B * 0.93 < Math.abs(z) + 0.16 && a < 0.5) a += 0.01; if (a > 0.45) continue; if (i > 1 && i < 5) { b.add(sheet(6, 1, (u, v) => { const k = lerp(a, 0.25, u); return [(k - 0.5) * L, dk(k), z + (0.5 - v) * 0.29]; }, { thick: 0.09 }), 'wood.old'); a = 0.41; } b.add(sheet(12, 1, (u, v) => { const k = lerp(a, e, u); return [(k - 0.5) * L, dk(k), z + (0.5 - v) * 0.29]; }, { thick: 0.09 }), 'wood.old', { color: R.pick(['#c9a98a', '#bd9b7e', '#d4b596']) }); }
    for (const s of [-1, 1]) { const r: V3[] = []; for (let k = 0; k <= 18; k++) r.push(hull(0.02 + (k / 18) * 0.62, 1.0, s, 0.05)); b.add(tube(r, 0.13, { around: 7 }), 'gold', { color: GOLD_PAINT }); }
    b.at([0.6, dk(0.55) + 0.06, -0.2], 0, () => { b.add(cyl(0.95, 0.88, 0.22, 24), 'marble', { color: '#e8e4f4' }); b.add(ring(0.84, 0.05, 30, 6), 'gold', { at: [0, 0.22, 0] }); b.add(glyph(4, 1.15, 0.06).rot(-Math.PI / 2, 0, 0), 'glow.always', { at: [0, 0.24, 0], rot: -0.6, color: '#5fd6ff', jitter: 0 }); });
    // ---- stern castle: two storeys with a roof like a turned-up shell, and the last lantern
    b.at([0.31 * L, 0, 0], 0, () => { const w = B * 0.80, y0 = dk(0.72);
      for (const [y, h, d, c] of [[y0 - 0.2, 1.5, 4.0, '#4a4fa8'], [y0 + 1.3, 1.25, 2.7, '#c8506e']] as const) { const x0 = 2.05 - d, ww = w * (h > 1.4 ? 1 : 0.9); b.add(extrude([[x0, 0], [2.0, 0], [2.35, h], [x0 - 0.05, h]], ww * 2, { bevel: 0.05 }), 'wood.paint', { at: [0, y, 0], color: c }); b.add(box(d + 0.45, 0.16, ww * 2.16, { bevel: 0.05 }), 'gold', { at: [2.2 - d / 2, y + h, 0], color: GOLD_PAINT });
        const win = (p: V3, yaw: number, ww2: number, hh: number): void => { b.at(p, yaw, () => { b.add(extrude(arch(ww2, hh, 8, 0.4), 0.06, { bevel: 0.01 }), 'glow', { color: '#9ff4e0', jitter: 0 }); b.add(extrude(arch(ww2 + 0.18, hh + 0.22, 8, 0.4).map(([a, c2]): V2 => [a, c2 - 0.12]), 0.16, { bevel: 0.03, holes: [arch(ww2, hh, 8, 0.4)] }), 'gold', { at: [0, 0, 0.02] }); }); };
        for (let i = 0; i < Math.floor(d / 0.95); i++) for (const s of [-1, 1]) win([x0 + 0.7 + i * 0.95, y + 0.42, s * ww], s > 0 ? 0 : Math.PI, 0.42, 0.72); for (let i = -1; i <= 1; i++) win([2.2 + (y > y0 ? 0.12 : 0), y + 0.4, i * 1.0 * (h > 1.4 ? 1 : 0.85)], Math.PI / 2, 0.60, 0.82); }
      // the roof
      b.at([0.95, y0 + 2.62, 0], 0, () => { b.add(sheet(14, 10, (u, v) => { const x = (u * 2 - 1) * 1.75, a = (v * 2 - 1), e = Math.abs(u * 2 - 1); return [x, 0.95 * Math.pow(1 - Math.abs(a), 0.75) * (1 - 0.1 * e) + 0.32 * e * e * (0.4 + 0.6 * Math.abs(a)), a * 1.95]; }, { thick: 0.12 }), 'lacquer', { color: '#3f6fd0', jitter: 0 }); const r: V3[] = []; for (let i = 0; i <= 10; i++) { const u = i / 10, e = Math.abs(u * 2 - 1); r.push([(u * 2 - 1) * 1.95, 0.98 * (1 - 0.1 * e) + 0.16 * e * e + 0.05, 0]); } b.add(tube(r, 0.10, { around: 7 }), 'gold', { color: GOLD_PAINT }); b.add(ball(0.17, 12), 'gold', { at: [1.98, 1.14, 0] }); });
      b.at([2.75, y0 + 2.3, 0], 0, () => { b.add(tube([[-0.5, 0.5, 0], [0, 0.72, 0], [0.18, 0.5, 0]], 0.06), 'gold'); b.add(ball(0.26, 14, 1.15), 'glow', { at: [0.18, 0.12, 0], color: '#ffd68a', jitter: 0 }); b.add(lathe([[0.30, 0], [0.26, 0.08], [0.08, 0.22], [0, 0.26]], 10), 'gold', { at: [0.18, 0.30, 0] }); });
      // the tail: three rays, the lowest in rags
      b.at([2.35, y0 + 0.2, 0], [0, 0.0, 0], () => fin(b, [[0.35, 2.9], [0.95, 3.1], [1.5, 2.7], [2.05, 2.2]], { color: '#e05a7a', edge: '#ffd08a', torn: [2, 3], r: 0.09 }));
    });
    // ---- masts with fins for sails: one spread, one broken and hanging over the side
    const m1: V3 = [-0.17 * L, dk(0.33) - 0.3, 0]; b.at(m1, 0, () => {
      b.add(log(8.2, 0.22, 0.10), 'wood.old', { at: [0, 4.1, 0], rot: [0, 0, Math.PI / 2], color: '#c9a98a' }); for (const y of [2.2, 4.9]) b.add(ring(0.24, 0.07, 14, 7), 'gold', { at: [0, y, 0] }); b.add(ball(0.26, 14), 'glow', { at: [0, 8.35, 0], color: '#9ff4ff', jitter: 0 }); b.add(ring(0.42, 0.045, 24, 6).rot(0.5, 0, 0.3), 'gold', { at: [0, 8.35, 0] });
      b.at([0, 5.0, 0.05], [0, 0.35, 0], () => { fin(b, [[-0.25, 3.1], [-0.72, 3.5], [-1.18, 3.5], [-1.62, 3.0], [-2.05, 2.3]], { color: '#4f6fe0', edge: '#8ff0f0', torn: [4] }); fin(b, [[0.25, 2.8], [0.74, 3.3], [1.22, 3.2], [1.70, 2.6]], { color: '#4f6fe0', edge: '#8ff0f0', torn: [1, 3] }); });
      b.at([0, 2.5, 0.05], [0, 0.35, 0], () => { fin(b, [[-0.9, 2.4], [-1.4, 2.5], [-1.9, 2.0]], { color: '#7a58d8', edge: '#ffb6e0', torn: [2], r: 0.06 }); });
      b.add(rope([0, 7.8, 0], [-0.36 * L - 2.2, 4.0 - m1[1], 0], 0.05, 0.5), 'rope'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(rope([0, 5.0, s * 0.15], [-0.7 + i * 0.7, sheer(0.33) - m1[1], s * wide(0.33) * B * 0.9], 0.045), 'rope');
    });
    const m2: V3 = [0.10 * L, dk(0.6) - 0.3, -0.1]; b.at(m2, 0, () => { b.add(log(3.0, 0.21, 0.19), 'wood.old', { at: [0, 1.5, 0], rot: [0, 0, Math.PI / 2], color: '#c9a98a' }); for (let i = 0; i < 6; i++) b.add(box(0.07, R.range(0.25, 0.6), 0.06), 'wood.light', { at: [R.range(-0.12, 0.12), 3.1, R.range(-0.12, 0.12)], rot: [R.range(-0.2, 0.2), 0, R.range(-0.2, 0.2)] });
      b.at([0.05, 2.9, 0.1], [0.25, 0.5, -2.02], () => { b.add(log(4.2, 0.18, 0.1), 'wood.old', { at: [0, 2.1, 0], rot: [0, 0, Math.PI / 2], color: '#c9a98a' }); b.at([0, 2.6, 0], [0, 0, 0], () => fin(b, [[0.5, 1.9], [1.1, 2.1], [1.7, 1.7]], { color: '#7a58d8', edge: '#ffb6e0', torn: [1], r: 0.06 })); }); });
    // two side fins that once steered her
    for (const s of [1]) b.at([1.9, 1.7, s * 1.9], [0.0, 0, 0], () => b.at([0, 0, 0], [1.05 * s, 0, 0], () => fin(b, [[-0.5, 1.7], [0.1, 2.1], [0.7, 1.9]], { color: '#e05a7a', edge: '#ffd08a', torn: [2], r: 0.07 })));
    // the reef moves in
    for (const [u, v, s, c, t] of [[0.66, 1.0, 1, '#ff7f76', '#ffe3d0'], [0.20, 0.96, 1, '#c86ae0', '#f6d6ff'], [0.50, 1.0, 1, '#4fd8c8', '#e4fff6'], [0.9, 0.55, 1, '#ffb35c', '#fff0b8']] as const) { const p = hull(u, v, s, 0.02); twigs(b, [p[0], p[1] - 0.05, p[2]], 0.75, c, t, 5); }
  });
  // ---- the treasure: out through the hole, down the bank, as far as the road and no further
  const hole = new THREE.Vector3(...hull(0.335, 0.45, 1, 0.3)).applyMatrix4(root), M: THREE.Matrix4[] = []; const near = roads[0];
  for (let i = 0; i < 46; i++) { const t = Math.pow(R.next(), 1.5), a = 1.0 + R.gauss() * 0.42, x = hole.x + Math.cos(a) * t * 6.8 + R.gauss() * 0.35, z = hole.z + Math.sin(a) * t * 5.6 + R.gauss() * 0.3 - 0.2; if (near.nearest?.(x, z) && near.nearest(x, z).d < 1.7) continue; const heap = 0.55 * Math.exp(-t * t * 26), tilt = R.range(0.05, 0.5) + heap * 0.4; M.push(new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) + 0.03 + heap * R.next(), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt * Math.sin(i), R.range(0, 6.3), tilt * Math.cos(i * 1.7), 'YXZ')), new THREE.Vector3().setScalar(R.range(1.9, 2.7)))); }
  b.instanced(M, (c) => { c.add(lathe([[0, 0], [0.17, 0], [0.17, 0.045], [0.145, 0.045], [0.135, 0.032], [0, 0.032]], 12, { bevel: 0.006 }), 'gold', { color: '#ffab34', wear: -0.3 }); c.add(lathe([[0, -0.03], [0.19, -0.03], [0.19, 0.004], [0, 0.004]], 12, {}), 'matte', { color: '#7a3a1c' }); });
  b.at([hole.x + 1.4, height(hole.x + 1.4, hole.z + 1.9) + 0.02, hole.z + 1.9], 0.5, () => { b.add(lathe([[0, 0], [0.16, 0], [0.18, 0.05], [0.07, 0.13], [0.07, 0.34], [0.26, 0.52], [0.31, 0.8], [0.26, 0.8], [0.2, 0.54], [0, 0.46]], 14, { bevel: 0.008 }).rot(0, 0, 1.2), 'gold', { at: [0, 0.22, 0] }); b.add(ball(0.14, 10), 'ceramic', { at: [0.3, 0.08, 0.6], color: '#ffffff' }); b.add(ball(0.12, 10), 'glow.always', { at: [-0.5, 0.08, 0.5], color: '#58c8ff' }); });
  const built = b.build(); built.install(engine); built.group.name = 'wreck'; const c = new THREE.Vector3(...built.anchors.crack[0]); // anchors are already in the batch's space
  engine.lights.add({ x: c.x, y: c.y + 0.4, z: c.z + 0.6, color: '#58d0ff', intensity: 18, radius: 8, night: 0.8, flicker: 0.25, priority: 2 } as never);
  return { group: built.group, built, update(dt, t, night) { built.update(dt, t, night); }, dispose() { built.dispose(); } };
}
