/** Small evidence of work: fences against the sand, footprints, the masons' yard, carpets out to air, dates on the roof. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, lathe, log, prism, sheet, tube, wanderers, type V2, type V3 } from '@/kit';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { lerp, noise2 } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { HOUSES, ground, pool, roads, rock } from './land';
import { PARAPET } from './town';
import { basket, jar } from './bazaar';
import type { Rugs } from './rugs';

/** Lines of palm fronds stuck in the sand to stop the dunes. The dunes have views on this. [from, to] */
const FENCES: [P2, P2][] = [[[16.0, -21.8], [21.2, -17.9]], [[19.4, -22.6], [24.4, -18.6]], [[21.4, -13.0], [22.0, -9.6]], [[28.9, -8.6], [24.9, -7.7]], [[-28.9, 11.6], [-27.2, 15.2]], [[-29.2, 14.6], [-27.4, 18.6]], [[1.6, -23.8], [6.2, -22.6]]];
export function fences(b: Batch): void {
  const R = b.rng, places: { at: V3; rot: V3; scale: V3 }[] = []; for (const [p, q] of FENCES) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 0.62), yaw = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = lerp(p[0], q[0], t) + R.range(-0.05, 0.05), z = lerp(p[1], q[1], t) + R.range(-0.05, 0.05); if (R.next() < 0.13 || roads.some((r) => near(r, x, z) < 2)) continue; places.push({ at: [x, ground(x, z) - R.range(0.02, 0.30), z], rot: [R.range(-0.14, 0.14), yaw + R.range(-0.08, 0.08), R.range(-0.12, 0.12)], scale: [1, R.range(0.75, 1.1), 1] }); } }
  b.instanced(places, (v) => { const r = v.rng; for (let k = 0; k < 15; k++) { const x = -0.33 + k * 0.047, h = 0.82 + 0.16 * Math.sin(k * 2.3) + r.range(-0.05, 0.05), l = r.range(-0.05, 0.05); v.add(tube([[x, -0.1, 0], [x + l * 0.4, h * 0.6, r.range(-0.02, 0.02)], [x + l, h, r.range(-0.04, 0.04)]], (t) => 0.023 * (1 - 0.5 * t), { seg: 3, around: 4 }), 'straw', { color: r.pick(['#c2a265', '#ae8d54', '#d2b678']) }); if (k % 2) for (const s of [-1, 1]) v.add(box(0.016, 0.26, 0.05, { bevel: 0 }), 'straw', { at: [x + l + s * 0.04, h - 0.02, 0], rot: [0, 0, -s * 0.5], color: '#b89a5c' }); } for (const y of [0.30, 0.58]) v.add(tube([[-0.36, y, 0.02], [0.36, y + 0.02, 0.02]], 0.014, { around: 4, seg: 2 }), 'rope', { color: '#8d6c3e' }); });
}
const near = (r: Path, x: number, z: number): number => { let d = 1e9; for (let s = 0; s < r.length; s += 0.8) { const p = r.at(s); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; };

/** Next column on its way to the front, on a sledge, on rollers. And a dove that is still mostly block. */
export function yard(b: Batch): void {
  const R = b.rng, S = 'sandstone', rose = '#d79a7c'; { const x = -20.7, z = -10.9, y = ground(x, z); b.at([x, y, z], 0.62, () => {
    for (let k = 0; k < 5; k++) b.add(log(1.5, 0.085, 0.08, { rng: R, around: 9 }), 'bark', { at: [0, 0.08, -1.25 + k * 0.62], rot: [0, R.range(-0.08, 0.08), 0], color: '#a88560' }); for (const s of [-1, 1]) b.add(box(0.16, 0.18, 2.5, { bevel: 0.03, grain: 'z', wobble: 0.01, rng: R }), 'wood.old', { at: [s * 0.46, 0.25, 0], color: '#a5835c' }); for (const q of [-0.95, 0, 0.95]) b.add(box(1.15, 0.10, 0.16, { bevel: 0.02, grain: 'x', rng: R }), 'wood.old', { at: [0, 0.38, q], color: '#96754f' });
    b.add(lathe([[0, -1.05], [0.40, -1.05], [0.42, -1.0], [0.40, -0.93], [0.37, -0.90], [0.36, 0.90], [0.39, 0.95], [0.40, 1.05], [0, 1.05]], 20, { bevel: 0.015, shape: (a) => 1 - 0.035 * Math.max(0, Math.cos(a * 12)) }).rot(Math.PI / 2, 0, 0), S, { at: [0, 0.83, 0], color: rose }); for (const q of [-0.55, 0.55]) b.add(tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * Math.PI * 1.36 - 0.18 * Math.PI; return [Math.cos(a) * 0.43, 0.83 + Math.sin(a) * 0.43, q]; }), 0.022, { around: 6, seg: 24 }), 'rope');
    for (const s of [-1, 1]) b.add(tube([[s * 0.46, 0.27, 1.25], [s * 0.35, 0.10, 2.1], [s * 0.6, 0.04, 3.0], [s * 0.75, 0.04, 3.7]], 0.028, { around: 6, seg: 16 }), 'rope'); }); }
  { const x = -12.7, z = -12.7, y = ground(x, z); b.at([x, y, z], -0.25, () => { b.add(box(1.0, 0.75, 0.62, { bevel: 0.035, wobble: 0.05, rng: R }), S, { at: [0, 0.36, 0], color: '#dba483' }); b.add(ball(1, 14).scale(0.30, 0.22, 0.42), S, { at: [0.02, 0.86, 0], rot: [0, 1.35, 0], color: '#e6b896' }); b.add(ball(1, 12).scale(0.14, 0.14, 0.16), S, { at: [0.36, 1.02, 0.08], color: '#e6b896' }); b.add(prism([[0, 0], [0.12, 0.03], [0, 0.07]] as V2[], 0.05), S, { at: [0.48, 1.0, 0.06], color: '#e6b896' }); b.add(box(0.36, 0.05, 0.30, { bevel: 0.01 }), S, { at: [-0.42, 0.84, -0.05], rot: [0, 0, 0.22], color: '#e6b896' });
    b.add(tube([[-0.52, 0.02, 0.5], [-0.20, 0.52, 0.36]], 0.02, { around: 6 }), 'wood'); b.add(cyl(0.055, 0.055, 0.16, 10), 'wood.old', { at: [0.30, 0.80, 0.24], rot: [0, 0, 1.4] }); for (let k = 0; k < 14; k++) b.add(box(R.range(0.04, 0.12), R.range(0.03, 0.07), R.range(0.04, 0.10), { bevel: 0.008 }), S, { at: [R.range(-0.9, 0.9), 0.02, R.range(0.4, 1.0)], rot: [R.range(-0.4, 0.4), R.range(0, 6), 0], color: '#e2b08c' }); }); }
}

/** Behind the saffron house: airing day. On the roofs: dates and washing. */
export function airing(b: Batch, rugs: Rugs): void {
  const R = b.rng; { const A: P2 = [0.4, -6.5], B: P2 = [4.6, -6.0], h = 1.72, pt = (t: number): V3 => { const x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t); return [x, lerp(ground(...A), ground(...B), t) + h - 0.20 * (1 - (2 * t - 1) ** 2), z]; }; for (const p of [A, B]) b.add(log(h + 0.25, 0.055, 0.045, { rng: R, around: 8 }).rot(0, 0, Math.PI / 2), 'wood.old', { at: [p[0], ground(...p) + h / 2, p[1]], rot: [0, R.range(0, 3), 0], color: '#a5835c' }); b.add(tube(Array.from({ length: 9 }, (_, i) => pt(i / 8)), 0.014, { around: 5, seg: 16 }), 'rope');
    [[0.05, 0.30, 0, 1.15], [0.36, 0.62, 4, 1.35], [0.69, 0.94, 2, 1.05]].forEach(([t0, t1, d, l]) => rugs.add(d, (u, v) => { const p = pt(lerp(t0, t1, u)), s = (v - 0.36) * l * 1.55, f = s < 0 ? -1 : 1; return [p[0], p[1] + 0.02 - Math.abs(s), p[2] + f * Math.min(0.045, Math.abs(s)) + 0.03 * Math.sin(u * 9) * Math.abs(s)]; }, 8, 14, (_u, v) => Math.max(0, Math.abs(v - 0.36) - 0.06) * 1.1)); }
  // [x, z, r] trays of dates and apricots, a line of washing that is all one colour (the dyer's)
  const tray = (x: number, y: number, z: number, r: number, c: string): void => { b.add(lathe([[0, 0], [r, 0], [r, 0.05], [r - 0.03, 0.05], [r - 0.05, 0.02], [0, 0.02]], 18, { bevel: 0.004 }), 'wicker', { at: [x, y, z] }); for (let k = 0; k < 26; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 26) * (r - 0.09); b.add(ball(0.042, 6, 0.75), 'leather', { at: [x + Math.cos(a) * q, y + 0.04, z + Math.sin(a) * q], rot: [0, a, 0], color: c }); } };
  { const h = HOUSES.saffron, Y = 2.0 - PARAPET; b.at([h.x, 0.36, h.z], h.rot, () => { tray(0.95, Y, 0.95, 0.34, '#7a3b1c'); tray(1.72, Y, 0.80, 0.34, '#e08a34'); tray(0.98, Y, 0.16, 0.30, '#5c2a16'); tray(1.75, Y, 0.02, 0.32, '#7a3b1c'); b.add(box(0.8, 0.05, 1.3, { bevel: 0.02 }), 'canvas', { at: [1.36, Y + 0.02, -0.85], color: '#e9dcc0' }); }); }
  { const h = HOUSES.dyer, Y = 2.45 - PARAPET; b.at([h.x, 0.52, h.z], h.rot, () => { for (const x of [-1.0, 1.65]) b.add(tube([[x, Y - 0.05, -0.5], [x, Y + 1.25, -0.5]], 0.03, { around: 6, seg: 2 }), 'wood.old'); const L = (t: number): V3 => [lerp(-1.0, 1.65, t), Y + 1.2 - 0.13 * (1 - (2 * t - 1) ** 2), -0.5]; b.add(tube(Array.from({ length: 7 }, (_, i) => L(i / 6)), 0.01, { around: 4, seg: 10 }), 'rope'); ([[0.06, 0.24, 0.55], [0.28, 0.40, 0.42], [0.45, 0.66, 0.62], [0.71, 0.78, 0.30], [0.80, 0.87, 0.30]] as const).forEach(([t0, t1, l], k) => b.add(sheet(6, 6, (u, v) => { const p = L(lerp(t0, t1, u)); return [p[0], p[1] - v * l, p[2] + 0.05 * v * Math.sin(u * 7 + k)]; }, { sway: (_u, v) => [0.02, 0, 0.09, v] }), 'linen', { color: ['#3450a0', '#f1e9d6', '#2c3f82', '#4a66b4', '#4a66b4'][k] })); }); }
  basket(b, 0.24, 0.26, [5.0, ground(5.0, -5.5), -5.5]); jar(b, 'oil', 0.42, { at: [-0.2, ground(-0.2, -5.7), -5.7], color: '#b5623e' });
  wanderers(b, { at: [-1.6, 0, -6.6], kind: 'hen', n: 4, r: 1.5, ground });
}

/** Two-toed prints from the pass to the camp, and from the camp to the water. A storm takes them; the caravan puts them back. */
export class Tracks {
  readonly mesh: THREE.Mesh; readonly power = { value: 1 };
  constructor() {
    const R = new Rng('tracks'), P: number[] = [], Q: number[] = [], I: number[] = []; const lines: { c: P2[]; w: number; k: number }[] = [
      { c: [[29.6, 14.6], [26.8, 14.8], [24.6, 15.6], [22.2, 15.6]], w: 0.55, k: 3 }, { c: [[17.2, 17.2], [13.4, 17.6], [8.4, 18.6], [3.6, 18.4], [0.2, 17.0], [-2.6, 17.6]], w: 0.8, k: 3 }, { c: [[29.4, -12.6], [26.4, -14.0], [22.6, -17.4], [18.0, -20.4], [13.4, -21.4], [8.6, -19.4]], w: 0.35, k: 2 }, { c: [[-9.6, 6.6], [-10.4, 9.0], [-12.0, 10.2]], w: 0.4, k: 2 }, { c: [[-16.8, -4.2], [-12.8, -2.0], [-9.8, 1.6]], w: 0.4, k: 1 }, { c: [[21.8, 24.9], [16.4, 24.2], [9.0, 25.2]], w: 0.6, k: 2 },
    ];
    const quad = (x: number, z: number, a: number, s: number, toe: number): void => { if (pool(x, z) < 1.02 || rock(x, z) > -0.6) return; const c = Math.cos(a), n = Math.sin(a), o = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + (u * c + v * n) * s, pz = z + (-u * n + v * c) * s; P.push(px, ground(px, pz) + 0.045, pz); Q.push(u, v, toe); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); };
    for (const l of lines) { const path = new Path(l.c, 1, 9); for (let k = 0; k < l.k; k++) { const off = (k - (l.k - 1) / 2) * l.w + R.range(-0.1, 0.1), ph = R.next(); let i = 0; for (let s = ph * 0.4; s < path.length; s += 0.40 + R.range(-0.04, 0.04)) { const p = path.at(s), a = Math.atan2(p.tx, p.tz), side = (i++ % 2 ? 1 : -1) * 0.13 + off + 0.16 * (noise2(s * 0.3, k * 7) - 0.5) * 2; quad(p.x + Math.cos(a) * side, p.z - Math.sin(a) * side, a + R.range(-0.12, 0.12), 0.125, 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, uniforms: { uPow: this.power, uSunDir: U.uSunDir }, vertexShader: 'attribute vec3 aQ; varying vec2 vQ; void main(){ vQ = aQ.xy; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.0); }',
      // a dent: dark on the side toward the sun, a bright lip opposite
      fragmentShader: 'uniform float uPow; varying vec2 vQ; void main(){ vec2 q = vQ*vec2(1.25, 1.05); float r = length(q); float split = smoothstep(0.02, 0.13, abs(q.x) + 0.10*smoothstep(0.3, -0.5, q.y)); float d = smoothstep(0.95, 0.62, r)*mix(0.45, 1.0, split); float lip = smoothstep(1.25, 0.98, r)*smoothstep(0.80, 0.98, r); gl_FragColor = vec4(vec3(1.0 - 0.30*d*uPow + 0.14*lip*uPow)*mix(vec3(1.0), vec3(1.02, 1.0, 1.03), d), 1.0); }' }));
    this.mesh.layers.set(LAYER.REFRACT); this.mesh.renderOrder = -5; this.mesh.name = 'tracks';
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
