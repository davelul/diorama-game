/** Sheep, clouds that have been mistaken for sheep, sheep that have been mistaken for clouds, and geese passing underneath. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { Batch, ball, lathe, mat, ring, rope, tube, cyl, type V2, type V3 } from './kit';
import { clamp01, lerp, smooth } from '@/core/math';
import { ground } from './land';

const PI = Math.PI, WOOL = '#fff8ec', DARK = '#54435a';
type Pose = 'graze' | 'stand' | 'lie';
/** wool the way a cloud is made: small curls laid in a spiral over a round one */
function wool(b: Batch, k: number, y: number, long = 1, n = 20): void { const R = b.rng; b.add(ball(0.3 * k, 14, 0.86), 'matte', { at: [0, y, 0], scale: [0.86, 1, 1.32 * long], color: WOOL, jitter: 0.02 }); for (let i = 0; i < n; i++) { const v = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - v * v), a = i * 2.39996 + R.range(-0.2, 0.2), r = R.range(0.13, 0.18) * k; b.add(ball(r, 8), 'matte', { at: [Math.cos(a) * q * 0.23 * k, y + v * 0.21 * k, Math.sin(a) * q * 0.36 * k * long], color: WOOL, jitter: 0.04 }); } }
const head = (h: Batch, k: number, o: { horns?: boolean } = {}): void => {
  h.add(lathe([[0, -0.05], [0.082, 0], [0.092, 0.1], [0.06, 0.24], [0.035, 0.285], [0, 0.29]].map(([r, y]): V2 => [r * k, y * k]), 12, { bevel: 0, crease: 150 }).rot(PI / 2 + 0.55, 0, 0), 'matte', { color: DARK }); h.add(ball(0.1 * k, 10, 0.75), 'matte', { at: [0, 0.075 * k, -0.01], color: WOOL }); for (let i = 0; i < 5; i++) h.add(ball(0.05 * k, 7), 'matte', { at: [Math.sin(i * 1.3) * 0.06 * k, (0.12 + 0.02 * (i % 2)) * k, Math.cos(i * 1.3) * 0.05 * k], color: WOOL });
  for (const s of [1, -1]) { h.add(ball(0.052 * k, 8, 0.4), 'matte', { at: [s * 0.125 * k, 0.03 * k, 0.02 * k], rot: [0, 0, -s * 0.45], scale: [1.5, 1, 0.8], color: DARK }); h.add(ball(0.014 * k, 6), 'lacquer', { at: [s * 0.06 * k, 0.015 * k, 0.12 * k], color: '#0c0a08' }); if (o.horns) h.add(tube(Array.from({ length: 12 }, (_, i): V3 => { const a = 0.4 + (i / 11) * 5.2, r = (0.13 - 0.006 * i) * k; return [s * (0.09 + 0.008 * i) * k, 0.03 * k + Math.cos(a) * r, -0.05 * k + -Math.sin(a) * r + 0.02 * k]; }), (t) => 0.038 * k * (1 - 0.75 * t), { around: 7 }), 'brass.polished', { color: '#ffcf5c' }); }
};
function legs(b: Batch, k: number): void { for (const s of [1, -1]) for (const q of [1, -1]) { b.add(tube([[s * 0.13 * k, 0.46 * k, q * 0.25 * k], [s * 0.135 * k, 0.05 * k, q * 0.26 * k]], (t) => (0.042 - 0.012 * t) * k, { around: 7 }), 'matte', { color: DARK }); b.add(cyl(0.034 * k, 0.03 * k, 0.05 * k, 7), 'brass.polished', { at: [s * 0.135 * k, 0, q * 0.26 * k], color: '#e9b64e' }); } }
export function sheepOne(b: Batch, pose: Pose, k = 1, o: { horns?: boolean; live?: number } = {}): void {
  const y = pose === 'lie' ? 0.26 * k : 0.6 * k; wool(b, k, y); b.add(ball(0.06 * k, 7), 'matte', { at: [0, y + 0.02 * k, -0.45 * k], color: WOOL }); if (pose !== 'lie') legs(b, k); else for (const s of [1, -1]) b.add(tube([[s * 0.16 * k, 0.05 * k, 0.2 * k], [s * 0.18 * k, 0.04 * k, 0.42 * k]], 0.032 * k, { around: 6 }), 'matte', { color: DARK });
  const hy = pose === 'lie' ? 0.4 * k : 0.74 * k, hz = 0.44 * k; if (o.live === undefined) { b.at([0, pose === 'graze' ? hy - 0.36 * k : hy, hz + (pose === 'graze' ? 0.12 * k : 0)], [pose === 'graze' ? 0.95 : 0, 0.15, 0], () => head(b, k, o)); if (pose === 'graze') b.add(ball(0.13 * k, 9, 1.2), 'matte', { at: [0, y - 0.03 * k, 0.4 * k], color: WOOL }); return; }
  const ph = o.live; b.add(ball(0.12 * k, 9), 'matte', { at: [0, y + 0.06 * k, 0.36 * k], color: WOOL }); b.node('sheep', [0, hy, hz], 0, (q) => head(q, k, o), (n, t) => { const g = pose === 'graze' ? smooth(-0.35, 0.15, Math.sin(t * 0.21 + ph)) : 0; n.rotation.x = 1.05 * g + 0.07 * Math.sin(t * 5.4 + ph) * g + (pose === 'lie' ? 0.06 * Math.sin(t * 0.9 + ph) : 0); n.rotation.y = (1 - g) * 0.55 * Math.sin(t * 0.37 + ph * 2) * smooth(0.1, 0.5, Math.sin(t * 0.19 + ph)); n.position.y = hy - 0.36 * k * g; n.position.z = hz + 0.1 * k * g; });
}
/** a small cloud, the size of a sheep */
export function puff(b: Batch, k = 1, n = 11): void { const R = b.rng; for (let i = 0; i < n; i++) { const a = i * 2.39996, q = Math.sqrt(i / n), r = lerp(0.27, 0.13, q) * R.range(0.85, 1.15) * k; b.add(ball(r, 12, 0.92), 'matte', { at: [Math.cos(a) * q * 0.46 * k, r * 0.72 + (1 - q) * 0.10 * k, Math.sin(a) * q * 0.27 * k], color: '#f8f5ee', jitter: 0.02 }); } }

/** [x, z, heading, pose, size, live phase] on the sheep isle and a few who went for a walk */
const FLOCK: [number, number, number, Pose, number, number?][] = [
  [-18.6, 6.6, 0.6, 'graze', 1.0, 0.4], [-22.6, 7.6, 2.4, 'stand', 0.95, 1.9], [-22.0, 11.6, -0.8, 'lie', 1.0, 3.3], [-17.6, 14.6, 1.9, 'graze', 1.05, 5.1], [-15.2, 14.7, -2.2, 'graze', 0.95], [-11.0, 8.6, 0.9, 'lie', 0.9], [-18.9, 11.2, -1.4, 'stand', 0.72, 2.6], [-19.6, 11.9, 0.4, 'graze', 1.0], [-11.2, 6.6, 2.9, 'lie', 0.95],
];
export function flock(b: Batch): void {
  for (const [x, z, a, p, k, l] of FLOCK) b.at([x, ground(x, z) - 0.01, z], a, () => sheepOne(b, p, k, { live: l }));
  // three that are in fact clouds. They have not been told
  for (const [x, z, k] of [[-16.9, 6.0, 1.0], [-21.0, 5.8, 0.85], [-15.0, 14.9, 0.9]] as const) { const y = ground(x, z); b.node('stray', [x, y + 0.16, z], x, (q) => puff(q, k), (n, t) => { n.position.y = y + 0.13 + 0.07 * Math.sin(t * 0.6 + x); n.rotation.y = x + 0.2 * Math.sin(t * 0.23 + z); }); }
  // one asleep on a cloud of its own, tied to a peg like a boat
  const px = -10.9, pz = 7.9, py = ground(px, pz); b.add(cyl(0.05, 0.035, 0.42, 8), 'wood.dark', { at: [px, py - 0.08, pz] }); b.add(ring(0.055, 0.016, 12, 5), 'rope', { at: [px, py + 0.24, pz] });
  b.node('sleeper', [px + 0.4, py + 1.75, pz + 1.3], 0.5, (q) => { puff(q, 1.65, 15); q.at([0, 0.5, 0], 0.4, () => sheepOne(q, 'lie', 0.92, { live: 7.7 })); }, (n, t) => { n.position.y = py + 1.75 + 0.18 * Math.sin(t * 0.47); n.rotation.z = 0.05 * Math.sin(t * 0.39 + 1); n.rotation.y = 0.5 + 0.16 * Math.sin(t * 0.21); }); b.add(rope([px, py + 0.26, pz], [px + 0.4, py + 1.85, pz + 1.25], 0.018, 0.25), 'rope');
}

/** the lane between the islands, under the bridges */
const LANE: [number, number][] = [[0, 9.6], [4.2, 9.7], [8.2, 8.0], [10.0, 5.4], [10.4, 3.2], [9.9, 0.8], [9.6, -1.2], [9.5, -3.6], [8.8, -6.6], [5, -8], [0, -7.9], [-4.5, -8.2], [-8.6, -7.9], [-10.9, -4.5], [-11.6, -1.4], [-10.3, 1.6], [-9, 3.9], [-7.2, 6.8], [-4.3, 9.3]];
/** n wild geese in one mesh, seven tones of grey, the wing beat in the vertex shader */
export function gooseMesh(n: number): THREE.InstancedMesh {
  const p: number[] = [], w: number[] = [], c: number[] = [], idx: number[] = []; const tri = (a: V3, b: V3, d: V3, wa: number[], col: number[]): void => { for (const [q, i] of [[a, 0], [b, 1], [d, 2]] as [V3, number][]) { idx.push(p.length / 3); p.push(...q); w.push(wa[i]); c.push(...col); } }; const GR = [0.86, 0.86, 0.92], LT = [0.95, 0.94, 0.96], BK = [0.16, 0.18, 0.34];
    const seg: [number, number, number[]][] = [[0.95, 0.012, BK], [0.84, 0.035, BK], [0.5, 0.045, BK], [0.36, 0.12, GR], [0.05, 0.17, GR], [-0.3, 0.1, LT], [-0.52, 0.09, LT]]; for (let i = 0; i < seg.length - 1; i++) { const [z0, r0, k] = seg[i], [z1, r1] = seg[i + 1]; const R0: V3[] = [], R1: V3[] = []; for (let j = 0; j < 6; j++) { const a = (j / 6) * 2 * PI; R0.push([Math.cos(a) * r0, Math.sin(a) * r0 * 0.85, z0]); R1.push([Math.cos(a) * r1, Math.sin(a) * r1 * 0.85, z1]); } for (let j = 0; j < 6; j++) { const e = (j + 1) % 6; tri(R0[j], R1[e], R1[j], [0, 0, 0], k); tri(R0[j], R0[e], R1[e], [0, 0, 0], k); } }
    for (const s of [1, -1]) { const A: V3 = [s * 0.1, 0.05, 0.26], B: V3 = [s * 0.1, 0.05, -0.2], C: V3 = [s * 0.62, 0.05, 0.3], D: V3 = [s * 0.62, 0.05, -0.12], T: V3 = [s * 1.3, 0.05, -0.12]; for (const f of [0, 1]) { const o = (a: V3, b: V3, d: V3, k: number[], col: number[]): void => ((s > 0) === (f === 0) ? tri(a, b, d, k, col) : tri(a, d, b, [k[0], k[2], k[1]], col)); o(A, C, B, [0, 0.5, 0], GR); o(B, C, D, [0, 0.5, 0.5], GR); o(C, T, D, [0.5, 1, 0.5], BK.map((v) => v * 2.2)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(n).map((_, i) => i * 0.7), 1));
    const m = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { key: 'geese', vertexPars: 'attribute float aW, aPh;', vertexPos: 'float fl = sin(uTime*5.2 - aPh - aW*1.1); transformed.y += aW*aW*0.55*fl + aW*0.12*fl; transformed.x *= 1.0 - 0.12*abs(fl)*aW;' }); m.name = 'geese'; const mesh = new THREE.InstancedMesh(g, m, n); mesh.frustumCulled = false; mesh.castShadow = false; mesh.userData.noFit = true; mesh.name = 'geese'; return mesh;
}
/** Geese in line, seen from above, which is how one sees geese here. They keep to the lane and pass under the bridges. */
export class Geese {
  readonly mesh: THREE.InstancedMesh; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private V = new THREE.Vector3(); private S = new THREE.Vector3(0.78, 0.78, 0.78); private n = 7; private lane: THREE.Vector3[]; private len: number;
  constructor() {
    const cu = new THREE.CatmullRomCurve3(LANE.map(([x, z]) => new THREE.Vector3(x, 0, z)), true); this.len = cu.getLength(); this.lane = cu.getSpacedPoints(256); this.mesh = gooseMesh(this.n);
  }
  update(t: number, night: number): void {
    // a cubic B-spline through the table: position, heading and bank all without a kink
    const L = this.lane; for (let i = 0; i < this.n; i++) {
      const f = ((((t * 2.1 - i * 1.45) / this.len) % 1) + 1) % 1 * 256, k = Math.floor(f), u = f - k, a = L[(k + 255) % 256], b = L[k % 256], c = L[(k + 1) % 256], d = L[(k + 2) % 256], v = 1 - u, w0 = v * v * v / 6, w1 = (3 * u * u * u - 6 * u * u + 4) / 6, w3 = u * u * u / 6, w2 = 1 - w0 - w1 - w3;
      const d0 = -v * v / 2, d1 = (3 * u * u - 4 * u) / 2, d3 = u * u / 2, d2 = -d0 - d1 - d3, tx = a.x * d0 + b.x * d1 + c.x * d2 + d.x * d3, tz = a.z * d0 + b.z * d1 + c.z * d2 + d.z * d3, ax = a.x * v + b.x * (3 * u - 2) + c.x * (1 - 3 * u) + d.x * u, az = a.z * v + b.z * (3 * u - 2) + c.z * (1 - 3 * u) + d.z * u, bend = (ax * tz - az * tx) / Math.max(1e-9, tx * tx + tz * tz);
      this.E.set(0, Math.atan2(tx, tz), Math.max(-0.7, Math.min(0.7, -bend * 8))); this.mesh.setMatrixAt(i, this.M.compose(this.V.set(a.x * w0 + b.x * w1 + c.x * w2 + d.x * w3, 0.2 + 0.16 * Math.sin(t * 0.9 - i * 0.7) + 0.1 * Math.sin(t * 0.31), a.z * w0 + b.z * w1 + c.z * w2 + d.z * w3), this.Q.setFromEuler(this.E), this.S));
    } this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = night < 0.75;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
void mat; void clamp01;
