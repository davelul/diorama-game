/** Cloud drakes asleep, small and white, and the whales that pass outside with the weather. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { Batch, ball, extrude, lathe, sheet, sweep, tube, type V2, type V3 } from './kit';
import { lerp, smooth } from '@/core/math';
import { FROST, GOLD, PI, fan, gem } from './craft';

const SNOW = '#f4f7ff', SHADE = '#c9d8f6', BLUE = '#7fb4ea';
const HIDE = '#7fbcf2';
/** a drake curled nose to tail, k = its radius; its tail hangs over an edge in the direction `over` (radians, local) */
export function drake(b: Batch, at: V3, yaw: number, k: number, o: { tail?: number; seed?: number } = {}): void {
  const ph = o.seed ?? 0; b.node('drake', at, yaw, (d) => {
    // one long body laid in a ring: neck, chest, flank, hips, tail
    const ring = (a: number, r: number, y: number): V3 => [Math.sin(a) * r * k, y * k, Math.cos(a) * r * k], P: V3[] = [ring(0.95, 0.50, 0.58), ring(0.55, 0.66, 0.62), ring(-0.05, 0.70, 0.44), ring(-0.9, 0.66, 0.38), ring(-1.9, 0.62, 0.42), ring(-2.9, 0.64, 0.36), ring(-3.7, 0.76, 0.26), ring(-4.25, 1.04, 0.17), ring(-4.62, 1.45, 0.13), ring(-4.80, 1.90, 0.12), ring(-5.02, 2.32, 0.02 - (o.tail ?? 0) * 0.3), ring(-5.12, 2.62, -0.25 - (o.tail ?? 0) * 1.1)];
    const rad = [0.20, 0.22, 0.30, 0.40, 0.42, 0.38, 0.27, 0.19, 0.145, 0.11, 0.08, 0.04], rr = (t: number): number => { const f = t * (rad.length - 1), i = Math.min(rad.length - 2, Math.floor(f)); return lerp(rad[i], rad[i + 1], f - i) * k; };
    d.add(tube(P, rr, { around: 12, seg: 48 }), 'enamel', { color: HIDE, jitter: 0 });
    const cu = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), p = new THREE.Vector3(), t = new THREE.Vector3(); for (let i = 0; i < 19; i++) { const f = 0.05 + i * 0.049; cu.getPoint(f, p); cu.getTangent(f, t); const h = (0.30 - 0.010 * i) * k; d.at([p.x, p.y + rr(f) * 0.93, p.z], [0, Math.atan2(-t.z, t.x), 0], () => d.add(extrude([[0.13 * k, 0], [-0.13 * k, 0], [-0.02, h * 0.55], [0.14 * k, h]], 0.045 * k + 0.01, { bevel: 0.01 }), 'enamel', { color: i % 2 ? '#2f62c4' : GOLD, jitter: 0 })); }
    { const e = P[P.length - 1]; fan(d, e, [[e[0] - 0.34 * k, e[1] - 0.34 * k, e[2] + 0.10 * k], [e[0] - 0.12 * k, e[1] - 0.52 * k, e[2] + 0.14 * k], [e[0] + 0.14 * k, e[1] - 0.50 * k, e[2] + 0.10 * k], [e[0] + 0.34 * k, e[1] - 0.30 * k, e[2] + 0.04 * k]], { colors: [BLUE], r: 0.03 * k, scallop: 0.2, rows: 3, cols: 3, ribSurf: 'enamel', rib: SNOW }); }
    // the head lies on the hips, eyes shut, one ear up
    d.at(ring(1.35, 0.52, 0.60), [0.10, 2.55, 0], () => {
      d.add(ball(0.27 * k, 14, 0.86), 'enamel', { scale: [0.95, 1, 1.12], color: SNOW, jitter: 0 }); d.add(sweep([[-0.5, -0.4], [0.5, -0.4], [0.42, 0.28], [0.15, 0.5], [-0.15, 0.5], [-0.42, 0.28]], [[0, -0.02 * k, 0.12 * k], [0, -0.05 * k, 0.36 * k], [0, -0.09 * k, 0.55 * k]], { smooth: true, seg: 7, up: [0, 1, 0], scale: (q) => (0.40 - 0.15 * q) * k, crease: 40 }), 'enamel', { color: SNOW, jitter: 0 });
      for (const s of [-1, 1]) { d.add(tube([[s * 0.13 * k, 0.16 * k, -0.06 * k], [s * 0.22 * k, 0.34 * k, -0.24 * k], [s * 0.25 * k, 0.40 * k, -0.50 * k]], (q) => 0.060 * k * (1 - 0.85 * q), { around: 7 }), 'brass.polished', { color: GOLD }); d.add(tube([[s * 0.135 * k, 0.075 * k, 0.245 * k], [s * 0.20 * k, 0.045 * k, 0.19 * k], [s * 0.245 * k, 0.07 * k, 0.10 * k]], 0.016 * k + 0.003, { around: 5 }), 'matte', { color: '#3a4672' }); d.add(extrude([[0, 0], [0.24 * k, 0.05 * k], [0.32 * k, 0.20 * k], [0.06 * k, 0.13 * k]], 0.04 * k, { bevel: 0.01 }), 'enamel', { at: [s * 0.2 * k, 0.05 * k, -0.1 * k], rot: [0, s > 0 ? 0.5 : PI - 0.5, 0], color: BLUE }); d.add(ball(0.022 * k, 6), 'matte', { at: [s * 0.055 * k, -0.01 * k, 0.60 * k], color: '#3a4672' }); }
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.5; d.add(ball((0.13 - 0.008 * Math.abs(i - 3)) * k, 9), 'enamel', { at: [Math.sin(a) * 0.20 * k, (0.04 + Math.cos(a) * 0.17) * k, -0.20 * k], color: i % 2 ? '#ffffff' : SHADE, jitter: 0 }); }
    });
    // a wing folded over the back like a blanket, a paw under the chin
    for (const s of [0, 1]) { const q = ring(-1.1 - s * 1.25, 0.56, 0.74), e = ring(-2.1 - s * 1.2, 1.02, 0.30); fan(d, q, [[lerp(q[0], e[0], 1.0) * 0.72, 0.84 * k, lerp(q[2], e[2], 1.0) * 0.72], [e[0] * 0.95, 0.62 * k, e[2] * 0.95], [e[0] * 1.02 + 0.18 * k, 0.34 * k, e[2] * 1.02 + 0.1 * k], [q[0] * 1.5 + 0.1 * k, 0.26 * k, q[2] * 1.5]], { colors: ['#dbe8ff', '#b9d4fa'], rib: SNOW, ribSurf: 'enamel', r: 0.045 * k, bow: [0, 0.16 * k, 0], scallop: 0.18, rows: 5, cols: 4 }); }
    for (const a of [0.15, -0.35]) d.add(sweep([[-0.5, -0.4], [0.5, -0.4], [0.5, 0.4], [-0.5, 0.4]].map(([x, y]): V2 => [x, y]), [ring(a, 0.86, 0.20), ring(a + 0.08, 1.05, 0.10), ring(a + 0.12, 1.20, 0.07)], { smooth: true, seg: 5, scale: (q) => (0.24 - 0.04 * q) * k }), 'enamel', { color: SNOW, jitter: 0 }); gem(d, ring(0.3, 0.72, 0.36), 0.07 * k, 0.1 * k, 0.1 * k, FROST);
  }, (n, t) => { const q = Math.sin(t * 0.85 + ph); n.scale.set(1 + 0.008 * q, 1 + 0.032 * q, 1 + 0.008 * q); });
}
void lathe; void sheet; void smooth;

/** A cloud whale and her calf: wings for fins, a sea of air for a sea. One mesh, two bodies, the swimming in the vertex shader. */
export class Whales {
  readonly mesh: THREE.InstancedMesh; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private V = new THREE.Vector3(); private S = new THREE.Vector3();
  constructor() {
    const p: number[] = [], c: number[] = [], w: number[] = [], idx: number[] = []; const back = [0.22, 0.42, 0.80], side = [0.42, 0.66, 0.95], pale = [0.96, 0.97, 1.0], gold = [1.0, 0.78, 0.36], v = (x: number, y: number, z: number, k: number[], f: number): number => { p.push(x, y, z); c.push(...k); w.push(f); return p.length / 3 - 1; };
    // body along z, nose at +4.6: rings of ten
    const rows: [number, number, number, number][] = [[4.6, 0.25, 0.20, -0.05], [4.2, 0.85, 0.62, -0.05], [3.3, 1.28, 1.02, 0], [2.0, 1.48, 1.22, 0.05], [0.6, 1.38, 1.16, 0.08], [-0.9, 1.05, 0.90, 0.12], [-2.3, 0.62, 0.56, 0.2], [-3.5, 0.30, 0.30, 0.28], [-4.3, 0.16, 0.17, 0.32]], n = 12, B: number[][] = rows.map(([z, rx, ry, y]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, s = Math.sin(a), q = Math.cos(a); return v(s * rx, y + q * ry * (q < 0 ? 0.92 : 1), z, q < -0.25 ? pale : q < 0.35 ? side : back, 0); }));
    for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; idx.push(B[j][i], B[j][k], B[j + 1][i], B[j][k], B[j + 1][k], B[j + 1][i]); } const nose = v(0, -0.05, 4.78, side, 0); for (let i = 0; i < n; i++) idx.push(nose, B[0][(i + 1) % n], B[0][i]);
    // wings, flukes, a low fin; thin, seen from both sides
    const blade = (pts: [number, number, number, number, number[]][]): void => { const q = pts.map(([x, y, z, f, k]) => v(x, y, z, k, f)); for (let i = 1; i < q.length - 1; i++) idx.push(q[0], q[i], q[i + 1]); }; for (const s of [-1, 1]) { blade([[s * 1.1, -0.35, 2.3, 0, side], [s * 2.4, -0.3, 2.2, 0.35, side], [s * 4.3, -0.2, 0.9, 0.85, back], [s * 5.2, -0.15, -0.3, 1, pale], [s * 3.6, -0.25, 0.1, 0.7, side], [s * 2.2, -0.35, 0.5, 0.35, side], [s * 1.1, -0.4, 0.9, 0, side]]); blade([[0, 0.32, -4.0, 0, side], [s * 0.9, 0.34, -4.5, 0, back], [s * 1.9, 0.38, -5.5, 0, pale], [s * 0.9, 0.34, -5.15, 0, side], [0, 0.32, -4.9, 0, side]]); for (let i = 0; i < 4; i++) { const z = 3.3 - i * 1.15; blade([[s * 0.16, 1.16 - i * 0.05, z + 0.28, 0, gold], [s * 0.30, 1.14 - i * 0.05, z, 0, gold], [s * 0.16, 1.16 - i * 0.05, z - 0.28, 0, gold], [s * 0.04, 1.20 - i * 0.05, z, 0, gold]]); } const e = v(s * 1.16, 0.12, 3.42, [0.08, 0.10, 0.26], 0), e2 = v(s * 1.24, 0.28, 3.28, [0.08, 0.10, 0.26], 0), e3 = v(s * 1.27, 0.1, 3.14, [0.08, 0.10, 0.26], 0); idx.push(e, e2, e3); }
    blade([[0, 1.1, -0.6, 0, back], [0, 1.75, -1.5, 0, back], [0, 0.85, -1.7, 0, back]]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array([0, 1.7]), 1));
    const m = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { key: 'cloudwhale', vertexPars: 'attribute float aW, aPh;', vertexPos: /* glsl */`float sw = uTime*0.95 - aPh, tl = clamp((1.5 - position.z)/6.0, 0.0, 1.0); transformed.y += sin(sw - tl*1.9)*tl*tl*1.15 + aW*aW*1.5*sin(sw*0.8 + 0.6) + 0.25*aW; transformed.x *= 1.0 - 0.10*aW*abs(sin(sw*0.8 + 0.6));` }); m.name = 'cloudwhale';
    this.mesh = new THREE.InstancedMesh(g, m, 2); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.userData.noFit = this.mesh.userData.noContact = true; this.mesh.name = 'whales'; this.update(0);
  }
  /** once round the islands in two minutes, high behind them, low in front */
  update(t: number): void {
    for (let i = 0; i < 2; i++) { const a = t * 0.050 + 2.35 - i * 0.16, r = 1 - i * 0.045, x = Math.sin(a) * 47 * r, z = -7 + Math.cos(a) * 42 * r, y = -10.5 - 5.5 * Math.cos(a) + 1.1 * Math.sin(t * 0.23 - i) - i * 1.2; const vx = Math.cos(a) * 47, vz = -Math.sin(a) * 42; this.E.set(-0.10 * Math.sin(a) + 0.06 * Math.cos(t * 0.23 - i), Math.atan2(vx, vz), 0.16); this.mesh.setMatrixAt(i, this.M.compose(this.V.set(x, y, z), this.Q.setFromEuler(this.E), this.S.setScalar(i ? 0.48 : 1.15))); } this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
