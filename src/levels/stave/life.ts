/** What moves when nobody is fighting: a fox with an errand, crows with opinions, and the flame in the porch. Nothing here allocates per frame. */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial } from '@/render/patch';
import { Rng } from '@/core/rng';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { Batch, Geo, ball, chain, cyl, lathe, ring, tube, type Built, type V2, type V3 } from '@/kit';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import { turn } from '@/render/water';
import { churchPt, CHURCH, ground, LAMP } from './land';

/** merge kit shapes into one buffer with a colour and a moving-part id per vertex */
type Bit = { g: Geo; c: (x: number, y: number, z: number) => string | THREE.Color; part?: number };
function assemble(bits: Bit[]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], C: number[] = [], A: number[] = [], I: number[] = [], k = new THREE.Color(); let o = 0; for (const b of bits) { const { p, n, i } = b.g; for (let v = 0; v < p.length; v += 3) { P.push(p[v], p[v + 1], p[v + 2]); N.push(n[v], n[v + 1], n[v + 2]); k.set(b.c(p[v], p[v + 1], p[v + 2])); C.push(k.r, k.g, k.b); A.push(b.part ?? 0); } for (const q of i) I.push(q + o); o += p.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); return g;
}

const BIRD_VERT = /* glsl */`{ float s = sign(aPart), w = abs(aPart); if (w > 0.001) { float a1 = aFly.x*0.85*aFly.y + 0.1*aFly.y, a2 = (aFly.x*0.6 - 0.3)*aFly.y; float i = min(w, 0.4), o = max(0.0, w - 0.4); vec2 q = vec2(cos(a1), sin(a1))*i + vec2(cos(a1 + a2), sin(a1 + a2))*o; vec3 fly = vec3(s*(0.05 + q.x), transformed.y + q.y, transformed.z - o*0.3); vec3 fold = vec3(s*(0.09 - 0.03*w), transformed.y + 0.01, transformed.z*0.5 - w*0.55 + 0.1); transformed = mix(fold, fly, aFly.y); } }`;
const FOX_VERT = /* glsl */`{ float w = uGait.x, amp = uGait.y, sit = uPose.x; if (aPart > 0.5 && aPart < 4.5){ float diag = (aPart < 1.5 || aPart > 3.5) ? 0.0 : 3.1416; bool front = aPart < 2.5; float a = sin(w + diag)*0.62*amp; vec3 c = vec3(0.0, 0.4, front ? 0.27 : -0.29); transformed.y += max(0.0, cos(w + diag))*0.07*amp*smoothstep(0.3, 0.0, transformed.y); transformed = rx(transformed, c, -a); if (!front) transformed = rx(transformed, c, -sit*1.25); }
        if (aPart > 4.5 && aPart < 5.5){ transformed = ry(transformed, vec3(0.0, 0.5, 0.33), uPose.y); transformed = rx(transformed, vec3(0.0, 0.5, 0.33), uPose.z - sit*0.62); } if (aPart > 5.5){ float k = clamp((-transformed.z - 0.36)/0.7, 0.0, 1.0); transformed.x += sin(uGait.z*2.3 - k*2.5)*0.12*k; transformed.y += (sin(w*2.0 - k*3.0)*0.03*amp - 0.05*(1.0 - amp))*k; if (sit > 0.01){ transformed.y -= sit*0.05*k; transformed.x += sit*0.5*k*k; transformed.z += sit*0.35*k; } }
        if (aPart < 0.5 || aPart > 4.5 || (aPart > 0.5 && aPart < 2.5)) { transformed = rx(transformed, vec3(0.0, 0.34, 0.27), sit*0.62*(aPart > 0.5 && aPart < 2.5 ? 0.0 : 1.0)); } if (aPart > 2.5 && aPart < 4.5) { transformed.y -= sit*0.0; transformed.z += sit*0.13; transformed.y -= sit*0.26*smoothstep(0.1, 0.45, position.y); } transformed.y += abs(sin(w))*0.02*amp; }`;
/** Fur and feathers share one shader program; `uKind` tells it which set of joints to use. */
const hide = (kind: number, roughness: number, u: Record<string, THREE.IUniform>): THREE.MeshStandardMaterial => patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, side: THREE.DoubleSide, userData: { ink: 0.7, rim: 0.5 } }), { key: 'stave-critter', uniforms: { ...u, uKind: { value: kind } }, vertexPars: 'uniform float uKind; attribute vec2 aFly; attribute float aPart; uniform vec4 uGait, uPose; vec3 rx(vec3 p, vec3 c, float a){ p -= c; float s = sin(a), k = cos(a); return vec3(p.x, p.y*k - p.z*s, p.y*s + p.z*k) + c; } vec3 ry(vec3 p, vec3 c, float a){ p -= c; float s = sin(a), k = cos(a); return vec3(p.x*k + p.z*s, p.y, p.z*k - p.x*s) + c; }', vertexPos: `if (uKind > 0.5) ${FOX_VERT} else ${BIRD_VERT}` });

/** Fox: about 1.1 u from nose to tail tip, trots a loop between the trunks, stops to look at the church, and sometimes sits down to think about hens. */
export class Fox {
  readonly mesh: THREE.InstancedMesh; private u = { uGait: { value: new THREE.Vector4() }, uPose: { value: new THREE.Vector4() } }; private curve: THREE.CatmullRomCurve3; private len: number; private s = 0; private stop = 0; private sit = 0; private v = 0; private P = new THREE.Vector3(); private T = new THREE.Vector3(); private next = 0; private yaw = 0;
  /** loop points, and arc fractions where it pauses (seconds) */
  constructor(loop: [number, number][], private halts: { u: number; secs: number; sit: boolean; look: number }[]) {
    const RED = '#c9622a', DARK = '#3a2018', CREAM = '#efe2cb', body = (_x: number, y: number): string => (y < 0.27 ? CREAM : RED);
    const g = assemble([
      { g: tube([[0, 0.4, -0.3], [0, 0.42, -0.12], [0, 0.41, 0.1], [0, 0.44, 0.28]], (t) => 0.115 + 0.022 * Math.sin(t * 7), { around: 10, seg: 9 }), c: body }, { g: ball(0.118, 10).move(0, 0.4, -0.3), c: body }, { g: ball(0.13, 10).move(0, 0.44, 0.27), c: (_x, y, z) => (y < 0.4 && z > 0.25 ? CREAM : RED) },
      { g: tube([[0, 0.46, 0.27], [0, 0.6, 0.4], [0, 0.66, 0.47]], (t) => 0.105 - 0.025 * t, { around: 9, seg: 5 }), c: (_x, y, z) => (z > 0.36 + (y - 0.45) * 0.55 ? CREAM : RED), part: 5 }, { g: ball(0.115, 11, 0.88).move(0, 0.68, 0.5), c: (x, y) => (y < 0.655 && Math.abs(x) > 0.02 ? CREAM : RED), part: 5 }, { g: tube([[0, 0.655, 0.56], [0, 0.635, 0.68], [0, 0.63, 0.76]], (t) => 0.06 - 0.036 * t, { around: 8, seg: 4 }), c: (_x, y) => (y < 0.632 ? CREAM : RED), part: 5 }, { g: ball(0.024, 7).move(0, 0.638, 0.775), c: () => '#17100d', part: 5 },
      ...[-1, 1].flatMap((s): Bit[] => [{ g: tube([[s * 0.065, 0.74, 0.46], [s * 0.085, 0.86, 0.45]], (t) => 0.048 * (1 - t) + 0.004, { around: 6, smooth: false }), c: (_x, y) => (y > 0.81 ? DARK : RED), part: 5 }, { g: ball(0.017, 6).move(s * 0.062, 0.695, 0.592), c: () => '#120c0a', part: 5 }]),
      ...([[-0.065, 0.26, 1], [0.065, 0.26, 2], [-0.07, -0.28, 3], [0.07, -0.28, 4]] as const).flatMap(([x, z, p]): Bit[] => [{ g: tube([[x, 0.4, z], [x, 0.22, z + (p > 2 ? -0.035 : 0.01)], [x, 0.03, z]], (t) => 0.052 - 0.024 * t, { around: 7, seg: 5 }), c: (_x, y) => (y < 0.2 ? DARK : RED), part: p }, { g: ball(0.036, 7, 0.65).move(x, 0.024, z + 0.02), c: () => DARK, part: p }]),
      { g: tube([[0, 0.43, -0.36], [0, 0.4, -0.52], [0, 0.35, -0.72], [0, 0.36, -0.92], [0, 0.42, -1.05]], (t) => 0.035 + 0.085 * Math.sin(Math.PI * Math.pow(t, 0.8)) ** 1.1, { around: 9, seg: 10 }), c: (_x, _y, z) => (z < -0.9 ? CREAM : z < -0.82 ? DARK : RED), part: 6 },
    ]);
    const m = hide(1, 0.85, this.u);
    this.mesh = new THREE.InstancedMesh(g, m, 1); this.mesh.setMatrixAt(0, new THREE.Matrix4()); this.mesh.customDepthMaterial = depthMaterialFor(m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.scale.setScalar(1.12); this.mesh.name = 'fox'; this.mesh.frustumCulled = false;
    this.curve = new THREE.CatmullRomCurve3(loop.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); this.len = this.curve.getLength(); this.s = halts.length ? (halts[0].u - 0.03) * this.len : 0;
  }
  private startle = 0;
  /** the bell: everything with ears leaves */
  spook(): void { this.startle = 4; this.stop = 0; }
  update(dt: number, t: number): void {
    const h = this.halts[this.next]; let want = 1.35 + this.startle; if (this.startle > 0) this.startle = Math.max(0, this.startle - dt * 0.9);
    if (this.stop > 0) { this.stop -= dt; want = 0; if (this.stop <= 0) this.next = (this.next + 1) % this.halts.length; }
    else if (h && this.startle <= 0) { const d = ((h.u * this.len - this.s) % this.len + this.len) % this.len; if (d < 0.12) this.stop = h.secs; else if (d < 1.4) want = Math.min(want, 0.35 + d * 0.7); }
    this.v = damp(this.v, want, want < this.v ? 6 : 2.2, dt); this.s = (this.s + this.v * dt) % this.len; const halt = this.stop > 0 && h; this.sit = damp(this.sit, halt && h.sit && this.stop > 0.8 && this.stop < h.secs - 0.5 ? 1 : 0, 4, dt);
    this.curve.getPointAt(this.s / this.len, this.P); this.curve.getPointAt(((this.s + 0.15) % this.len) / this.len, this.T); this.T.sub(this.P).normalize(); const y = ground(this.P.x, this.P.z), f = 0.35, yf = ground(this.P.x + this.T.x * f, this.P.z + this.T.z * f), yb = ground(this.P.x - this.T.x * f, this.P.z - this.T.z * f); const yaw = Math.atan2(this.T.x, this.T.z); this.yaw = yaw;
    this.mesh.position.set(this.P.x, (y + yf + yb) / 3 + 0.02, this.P.z); this.mesh.rotation.set(-Math.atan2(yf - yb, 2 * f) * (1 - this.sit), yaw, 0, 'YXZ'); const k = clamp01(this.v / 1.1); this.u.uGait.value.set(this.s * 6.4, k, t, 0);
    let look = 0.25 * Math.sin(t * 0.7) * Math.max(0, Math.sin(t * 0.23)); if (halt) { let d = h.look - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); look = Math.max(-1.1, Math.min(1.1, d)) + 0.12 * Math.sin(t * 0.8); } this.u.uPose.value.set(this.sit, damp(this.u.uPose.value.y, look, 3, dt), halt ? -0.08 : 0.1 + 0.05 * Math.sin(this.s * 6.4), 0);
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

/** Crows on the ridges, thrushes in the crowns. The crowns stay quiet until the bell. */
const OLD_L = new THREE.Vector3();
export class Birds {
  readonly mesh: THREE.InstancedMesh; private a: THREE.InstancedBufferAttribute; private b: { home: V3; yaw: number; crow: boolean; ph: number; sp: number; r: number; h: number; delay: number; c: V2; dir: number; hop: number; at: { x: number; v: number } }[] = []; private bell = -99; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private P = new THREE.Vector3(); private S = new THREE.Vector3(); private last: THREE.Vector3[] = [];
  constructor(ridge: { at: V3; yaw: number }[], crowns: V3[], n: number, /** old ravens, each as long as a boat, that go round the island far outside and below */ private old = 0) {
    const R = new Rng('birds'), B = '#1f2136', SHEEN = '#454d92', DEEP = '#2b2c58'; const coat = (_x: number, y: number, z: number): string => (y > 0.075 ? SHEEN : y > 0.03 ? DEEP : z < -0.2 ? DEEP : B); const bits: Bit[] = [{ g: tube([[0, 0.02, -0.26], [0, 0.0, -0.12], [0, 0.01, 0.04], [0, 0.06, 0.17]], (t) => 0.02 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)), { around: 7, seg: 7 }), c: coat }, { g: ball(0.062, 8).move(0, 0.1, 0.19), c: (_x, y) => (y > 0.135 ? SHEEN : y > 0.11 ? DEEP : B) }, ...[-1, 1].map((s): Bit => ({ g: ball(0.0135, 5).move(s * 0.05, 0.118, 0.215), c: () => '#ffcf5a' })), { g: tube([[0, 0.1, 0.23], [0, 0.085, 0.34]], (t) => 0.024 * (1 - t) + 0.003, { around: 5, smooth: false }), c: () => '#4a453e' }, ...[-1, 1].map((s): Bit => ({ g: tube([[s * 0.03, -0.05, 0.02], [s * 0.035, -0.14, 0.03]], 0.009, { around: 4, smooth: false }), c: () => '#2c2722' }))];
    const g = assemble(bits); { // wings: two strips, folded by the shader
      const P = Array.from(g.attributes.position.array), N = Array.from(g.attributes.normal.array), C = Array.from(g.attributes.color.array), A = Array.from(g.attributes.aPart.array), I = Array.from(g.index!.array), c = new THREE.Color(B), c1 = new THREE.Color(SHEEN), c2 = new THREE.Color(DEEP); const sp = [0.0, 0.18, 0.4, 0.62, 0.8], ld = [0.1, 0.13, 0.13, 0.05, -0.08], ch = [0.2, 0.21, 0.19, 0.15, 0.03]; for (const s of [-1, 1]) { const base = A.length; sp.forEach((w, k) => { for (const z of [ld[k], ld[k] - ch[k]]) { P.push(s * w, 0.035, z); N.push(0, 1, 0); const q = z === ld[k] ? (k < 3 ? c1 : c2) : k % 2 ? c2 : c; C.push(q.r, q.g, q.b); A.push(s * Math.max(0.002, w)); } }); for (let k = 0; k < 4; k++) { const q = base + k * 2; I.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); }
    const N = ridge.length + n + old; this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('aFly', this.a); const m = hide(0, 0.8, { uGait: { value: new THREE.Vector4() }, uPose: { value: new THREE.Vector4() } });
    this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.customDepthMaterial = depthMaterialFor(m); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.name = 'birds'; this.mesh.userData.noFit = true;
    for (let i = 0; i < N - old; i++) { const p = ridge[i], home = p?.at ?? (crowns[i % crowns.length].map((v, k) => v + R.range(-1.6, 1.6) * (k === 1 ? 1.4 : 1)) as V3); this.b.push({ home, yaw: p?.yaw ?? 0, crow: !!p, ph: R.range(0, 6.28), sp: R.range(0.75, 1.15), r: R.range(5, 13), h: R.range(11, 18), delay: 0.1 + R.next() * 1.1, c: [R.range(-3, 7), R.range(-9, -2)], dir: R.next() < 0.75 ? 1 : -1, hop: R.range(20, 60), at: { x: p?.yaw ?? 0, v: 0 } }); this.last.push(new THREE.Vector3(...home)); }
  }
  ring(t: number): void { if (t - this.bell > 12) this.bell = t; }
  update(dt: number, t: number): void {
    const FLY = 11; for (let i = 0; i < this.b.length; i++) {
      const b = this.b[i], e = t - this.bell - b.delay; let sit = 1; if (e > 0 && e < FLY) sit = 1 - smooth(0, 1.3, e) * smooth(FLY, FLY - 3, e);
      // between bells a crow now and then flies one lap, to see whether anything has improved
      if (b.crow && sit === 1) { const c = ((t + b.ph * 9) % b.hop) / b.hop; sit = 1 - smooth(0.0, 0.05, c) * smooth(0.2, 0.13, c); }
      const a = b.ph + t * b.sp * 0.72 * b.dir, x = b.c[0] + Math.cos(a) * b.r, z = b.c[1] + Math.sin(a) * b.r * 0.8, y = b.h + Math.sin(a * 2 + b.ph) * 1.2; this.P.set(lerp(x, b.home[0], sit), lerp(y, b.home[1], sit) + Math.sin(Math.PI * sit) * 1.2, lerp(z, b.home[2], sit));
      const L = this.last[i], vx = this.P.x - L.x, vz = this.P.z - L.z; const air = sit < 0.995, goal = !air ? b.yaw + 0.6 * Math.sin(Math.floor(t * 0.4 + b.ph) * 2.4) : vx * vx + vz * vz > 1e-7 ? Math.atan2(vx, vz) : b.at.x, yaw = turn(b.at, goal, air ? 7 : 12, dt); L.copy(this.P);
      const down = smooth(0.8, 0.99, sit); this.E.set(lerp(-0.1, -0.32 + 0.12 * Math.sin(t * 1.3 + b.ph), down), yaw, -0.35 * b.dir * (1 - down), 'YXZ'); this.S.setScalar(b.crow ? 1.15 : (1 - smooth(0.9, 1, sit)) * 0.8); this.mesh.setMatrixAt(i, this.M.compose(this.P, this.Q.setFromEuler(this.E), this.S)); this.a.setXY(i, Math.sin(t * (13 + (i % 4)) + b.ph) * (0.55 + 0.45 * Math.sin(t * 0.8 + b.ph)), damp(this.a.getY(i), air ? 1 : 0, 9, dt || 1));
    }
    for (let q = 0; q < this.old; q++) { const i = this.b.length + q, w = (a: number, o: THREE.Vector3): THREE.Vector3 => o.set(Math.sin(a) * (56 + 3 * q), -7.5 - 2.2 * q + 1.6 * Math.sin(a * 2 + q * 2), -4 + Math.cos(a) * (46 + 2 * q)), a = t * 0.042 + 2.3 - q * 0.17; w(a, this.P); const L = w(a + 0.02, OLD_L), yaw = Math.atan2(L.x - this.P.x, L.z - this.P.z), soar = smooth(-0.2, 0.3, Math.sin(t * 0.17 + q * 2)); this.E.set(0, yaw, 0.16 + 0.05 * Math.sin(t * 0.4 + q), 'YXZ'); this.S.setScalar(8.5 - 1.5 * q); this.mesh.setMatrixAt(i, this.M.compose(this.P, this.Q.setFromEuler(this.E), this.S)); this.a.setXY(i, soar * 0.12 + (1 - soar) * Math.sin(t * 2.9 + q * 1.3) * 0.8, 1); }
    this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
