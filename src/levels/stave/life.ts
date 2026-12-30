/** What moves when nobody is fighting: a fox with an errand, crows with opinions, an owl that never blinks first, and the flame in the porch. Nothing here allocates per frame. */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial } from '@/render/patch';
import { Rng } from '@/core/rng';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { Batch, Geo, ball, chain, cyl, lathe, ring, tube, type Built, type V2, type V3 } from '@/kit';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import { churchPt, CHURCH, ground, LAMP } from './land';

/** merge kit shapes into one buffer with a colour and a moving-part id per vertex */
type Bit = { g: Geo; c: (x: number, y: number, z: number) => string | THREE.Color; part?: number };
function assemble(bits: Bit[]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], C: number[] = [], A: number[] = [], I: number[] = [], k = new THREE.Color(); let o = 0; for (const b of bits) { const { p, n, i } = b.g; for (let v = 0; v < p.length; v += 3) { P.push(p[v], p[v + 1], p[v + 2]); N.push(n[v], n[v + 1], n[v + 2]); k.set(b.c(p[v], p[v + 1], p[v + 2])); C.push(k.r, k.g, k.b); A.push(b.part ?? 0); } for (const q of i) I.push(q + o); o += p.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); return g;
}

/** Fox: about 1.1 u from nose to tail tip, trots a loop between the trunks, stops to look at the church, and sometimes sits down to think about hens. */
export class Fox {
  readonly mesh: THREE.Mesh; private u = { uGait: { value: new THREE.Vector4() }, uPose: { value: new THREE.Vector4() } }; private curve: THREE.CatmullRomCurve3; private len: number; private s = 0; private stop = 0; private sit = 0; private v = 0; private P = new THREE.Vector3(); private T = new THREE.Vector3(); private next = 0; private yaw = 0;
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
    const m = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { key: 'stave-fox', uniforms: this.u, vertexPars: 'attribute float aPart; uniform vec4 uGait, uPose; vec3 rx(vec3 p, vec3 c, float a){ p -= c; float s = sin(a), k = cos(a); return vec3(p.x, p.y*k - p.z*s, p.y*s + p.z*k) + c; } vec3 ry(vec3 p, vec3 c, float a){ p -= c; float s = sin(a), k = cos(a); return vec3(p.x*k + p.z*s, p.y, p.z*k - p.x*s) + c; }',
      vertexPos: /* glsl */`{ float w = uGait.x, amp = uGait.y, sit = uPose.x; if (aPart > 0.5 && aPart < 4.5){ float diag = (aPart < 1.5 || aPart > 3.5) ? 0.0 : 3.1416; bool front = aPart < 2.5; float a = sin(w + diag)*0.62*amp; vec3 c = vec3(0.0, 0.4, front ? 0.27 : -0.29); transformed.y += max(0.0, cos(w + diag))*0.07*amp*smoothstep(0.3, 0.0, transformed.y); transformed = rx(transformed, c, -a); if (!front) transformed = rx(transformed, c, -sit*1.25); }
        if (aPart > 4.5 && aPart < 5.5){ transformed = ry(transformed, vec3(0.0, 0.5, 0.33), uPose.y); transformed = rx(transformed, vec3(0.0, 0.5, 0.33), uPose.z - sit*0.62); } if (aPart > 5.5){ float k = clamp((-transformed.z - 0.36)/0.7, 0.0, 1.0); transformed.x += sin(uGait.z*2.3 - k*2.5)*0.12*k; transformed.y += (sin(w*2.0 - k*3.0)*0.03*amp - 0.05*(1.0 - amp))*k; if (sit > 0.01){ transformed.y -= sit*0.05*k; transformed.x += sit*0.5*k*k; transformed.z += sit*0.35*k; } }
        if (aPart < 0.5 || aPart > 4.5 || (aPart > 0.5 && aPart < 2.5)) { transformed = rx(transformed, vec3(0.0, 0.34, 0.27), sit*0.62*(aPart > 0.5 && aPart < 2.5 ? 0.0 : 1.0)); } if (aPart > 2.5 && aPart < 4.5) { transformed.y -= sit*0.0; transformed.z += sit*0.13; transformed.y -= sit*0.26*smoothstep(0.1, 0.45, position.y); } transformed.y += abs(sin(w))*0.02*amp; }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.customDepthMaterial = depthMaterialFor(m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.scale.setScalar(1.12); this.mesh.name = 'fox'; this.mesh.frustumCulled = false;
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
    this.curve.getPointAt(this.s / this.len, this.P); this.curve.getTangentAt(this.s / this.len, this.T); const y = ground(this.P.x, this.P.z), f = 0.35, yf = ground(this.P.x + this.T.x * f, this.P.z + this.T.z * f), yb = ground(this.P.x - this.T.x * f, this.P.z - this.T.z * f); const yaw = Math.atan2(this.T.x, this.T.z); this.yaw = yaw;
    this.mesh.position.set(this.P.x, (y + yf + yb) / 3 + 0.02, this.P.z); this.mesh.rotation.set(-Math.atan2(yf - yb, 2 * f) * (1 - this.sit), yaw, 0, 'YXZ'); const k = clamp01(this.v / 1.1); this.u.uGait.value.set(this.s * 6.4, k, t, 0);
    let look = 0.25 * Math.sin(t * 0.7) * Math.max(0, Math.sin(t * 0.23)); if (halt) { let d = h.look - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); look = Math.max(-1.1, Math.min(1.1, d)) + 0.12 * Math.sin(t * 0.8); } this.u.uPose.value.set(this.sit, damp(this.u.uPose.value.y, look, 3, dt), halt ? -0.08 : 0.1 + 0.05 * Math.sin(this.s * 6.4), 0);
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

const BIRD_VERT = /* glsl */`{ float s = sign(aPart), w = abs(aPart); if (w > 0.001) { float a1 = aFly.x*0.85*aFly.y + 0.1*aFly.y, a2 = (aFly.x*0.6 - 0.3)*aFly.y; float i = min(w, 0.4), o = max(0.0, w - 0.4); vec2 q = vec2(cos(a1), sin(a1))*i + vec2(cos(a1 + a2), sin(a1 + a2))*o; vec3 fly = vec3(s*(0.05 + q.x), transformed.y + q.y, transformed.z - o*0.3); vec3 fold = vec3(s*(0.09 - 0.03*w), transformed.y + 0.01, transformed.z*0.5 - w*0.55 + 0.1); transformed = mix(fold, fly, aFly.y); } }`;
/** Crows on the ridges, thrushes in the crowns. The crowns stay quiet until the bell. */
export class Birds {
  readonly mesh: THREE.InstancedMesh; private a: THREE.InstancedBufferAttribute; private b: { home: V3; yaw: number; crow: boolean; ph: number; sp: number; r: number; h: number; delay: number; c: V2; dir: number; hop: number }[] = []; private bell = -99; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private P = new THREE.Vector3(); private S = new THREE.Vector3(); private last: THREE.Vector3[] = [];
  constructor(ridge: { at: V3; yaw: number }[], crowns: V3[], n: number) {
    const R = new Rng('birds'), B = '#1c1d22'; const bits: Bit[] = [{ g: tube([[0, 0.02, -0.26], [0, 0.0, -0.12], [0, 0.01, 0.04], [0, 0.06, 0.17]], (t) => 0.02 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)), { around: 7, seg: 7 }), c: () => B }, { g: ball(0.062, 8).move(0, 0.1, 0.19), c: () => B }, { g: tube([[0, 0.1, 0.23], [0, 0.085, 0.34]], (t) => 0.024 * (1 - t) + 0.003, { around: 5, smooth: false }), c: () => '#4a453e' }, ...[-1, 1].map((s): Bit => ({ g: tube([[s * 0.03, -0.05, 0.02], [s * 0.035, -0.14, 0.03]], 0.009, { around: 4, smooth: false }), c: () => '#2c2722' }))];
    const g = assemble(bits); { // wings: two strips, folded by the shader
      const P = Array.from(g.attributes.position.array), N = Array.from(g.attributes.normal.array), C = Array.from(g.attributes.color.array), A = Array.from(g.attributes.aPart.array), I = Array.from(g.index!.array), c = new THREE.Color(B); const sp = [0.0, 0.18, 0.4, 0.62, 0.8], ld = [0.1, 0.13, 0.13, 0.05, -0.08], ch = [0.2, 0.21, 0.19, 0.15, 0.03]; for (const s of [-1, 1]) { const base = A.length; sp.forEach((w, k) => { for (const z of [ld[k], ld[k] - ch[k]]) { P.push(s * w, 0.035, z); N.push(0, 1, 0); C.push(c.r, c.g, c.b); A.push(s * Math.max(0.002, w)); } }); for (let k = 0; k < 4; k++) { const q = base + k * 2; I.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); }
    const N = ridge.length + n; this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('aFly', this.a); const m = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }), { key: 'stave-bird', vertexPars: 'attribute vec2 aFly; attribute float aPart;', vertexPos: BIRD_VERT });
    this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.customDepthMaterial = depthMaterialFor(m); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.name = 'birds';
    for (let i = 0; i < N; i++) { const p = ridge[i], home = p?.at ?? (crowns[i % crowns.length].map((v, k) => v + R.range(-1.6, 1.6) * (k === 1 ? 1.4 : 1)) as V3); this.b.push({ home, yaw: p?.yaw ?? 0, crow: !!p, ph: R.range(0, 6.28), sp: R.range(0.75, 1.15), r: R.range(5, 13), h: R.range(11, 18), delay: 0.1 + R.next() * 1.1, c: [R.range(-3, 7), R.range(-9, -2)], dir: R.next() < 0.75 ? 1 : -1, hop: R.range(20, 60) }); this.last.push(new THREE.Vector3(...home)); }
  }
  ring(t: number): void { if (t - this.bell > 12) this.bell = t; }
  update(dt: number, t: number): void {
    const FLY = 11; for (let i = 0; i < this.b.length; i++) {
      const b = this.b[i], e = t - this.bell - b.delay; let sit = 1; if (e > 0 && e < FLY) sit = 1 - smooth(0, 1.3, e) * smooth(FLY, FLY - 3, e);
      // between bells a crow now and then flies one lap, to see whether anything has improved
      if (b.crow && sit === 1) { const c = ((t + b.ph * 9) % b.hop) / b.hop; sit = 1 - smooth(0.0, 0.05, c) * smooth(0.2, 0.13, c); }
      const a = b.ph + t * b.sp * 0.72 * b.dir, x = b.c[0] + Math.cos(a) * b.r, z = b.c[1] + Math.sin(a) * b.r * 0.8, y = b.h + Math.sin(a * 2 + b.ph) * 1.2; this.P.set(lerp(x, b.home[0], sit), lerp(y, b.home[1], sit) + Math.sin(Math.PI * sit) * 1.2, lerp(z, b.home[2], sit));
      const L = this.last[i], vx = this.P.x - L.x, vz = this.P.z - L.z; const air = sit < 0.995; const yaw = air && vx * vx + vz * vz > 1e-7 ? Math.atan2(vx, vz) : b.yaw + 0.6 * Math.sin(Math.floor(t * 0.4 + b.ph) * 2.4); L.copy(this.P);
      this.E.set(air ? -0.1 : -0.32 + 0.12 * Math.sin(t * 1.3 + b.ph), yaw, air ? -0.35 * b.dir : 0, 'YXZ'); this.S.setScalar(b.crow ? 1.15 : (1 - smooth(0.9, 1, sit)) * 0.8); this.mesh.setMatrixAt(i, this.M.compose(this.P, this.Q.setFromEuler(this.E), this.S)); this.a.setXY(i, Math.sin(t * (13 + (i % 4)) + b.ph) * (0.55 + 0.45 * Math.sin(t * 0.8 + b.ph)), damp(this.a.getY(i), air ? 1 : 0, 9, dt || 1));
    } this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

/** Pairs of eyes in the dark: the owl in the hollow giant, and one boulder that ought not to have any. */
export class Eyes {
  readonly mesh: THREE.InstancedMesh; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private P = new THREE.Vector3(); private S = new THREE.Vector3(); private mat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }); private base = new THREE.Color('#ffc23a');
  constructor(private list: { at: V3; r: number; every: number; shy?: boolean }[]) { this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), this.mat, list.length); this.mesh.name = 'eyes'; this.mesh.frustumCulled = false; }
  update(t: number, night: number): void { this.mat.color.copy(this.base).multiplyScalar(0.05 + 4.5 * smooth(0.45, 1, night)); this.list.forEach((e, i) => { const c = (t + (i >> 1) * 3.7) % e.every, blink = Math.min(1, Math.abs(c - 0.12) / 0.09) * (c > 0.32 && c < 0.55 ? Math.min(1, Math.abs(c - 0.43) / 0.09) : 1); const open = e.shy ? smooth(0.5, 0.95, night) * smooth(0.2, 0.34, c / e.every) * smooth(0.96, 0.9, c / e.every) : 1; this.P.set(...e.at); this.S.set(e.r, Math.max(0.0001, e.r * blink * open), e.r * 0.5); this.mesh.setMatrixAt(i, this.M.compose(this.P, this.Q, this.S)); }); this.mesh.instanceMatrix.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.dispose(); }
}

/** The Lamp: a big eight-sided church lantern in the mouth of the porch. What everything in this forest is walking toward. */
export class Lamp {
  readonly built: Built; readonly group: THREE.Group; private flame: THREE.Mesh; private fm: THREE.ShaderMaterial; private glass: THREE.MeshStandardMaterial; private light: LogicalLight; private floor: LogicalLight; private hp = 1; private age = 99; private hot = new THREE.Color('#ffb35a'); private sick = new THREE.Color('#ff4a1c'); private c = new THREE.Color(); private amp = 0.05;
  constructor(engine: Engine) {
    const b = new Batch({ seed: 'lamp', ground: null, ao: 0 }), H: V3 = [0, 0, 0], n = 8; void H; const at = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
    b.add(chain([0, 1.0, 0], [0, 0.52, 0], { link: 0.09, r: 0.014 }), 'iron'); b.add(ring(0.07, 0.016, 12, 6).rot(Math.PI / 2, 0, 0), 'gold', { at: [0, 0.5, 0] });
    b.add(lathe([[0, 0.46], [0.05, 0.45], [0.07, 0.4], [0.05, 0.36], [0.13, 0.31], [0.24, 0.25], [0.33, 0.2], [0.35, 0.16], [0.3, 0.15], [0, 0.15]], n, { bevel: 0.008 }), 'gold', { color: '#c98f3a', wear: 0.05 }); b.add(lathe([[0, -0.44], [0.04, -0.43], [0.06, -0.38], [0.04, -0.34], [0.16, -0.32], [0.29, -0.28], [0.31, -0.23], [0.27, -0.2], [0, -0.2]], n, { bevel: 0.008 }), 'gold', { color: '#c98f3a', wear: 0.05 });
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.2832; b.add(tube([at(a, 0.265, -0.21), at(a, 0.3, 0.0), at(a, 0.29, 0.16)], 0.014, { around: 5, smooth: false }), 'gold', { color: '#c98f3a' }); b.add(ball(0.026, 7), 'gold', { at: at(a, 0.345, 0.2) }); const k = (i / n) * 6.2832; b.add(ring(0.062, 0.01, 14, 5).rot(Math.PI / 2, 0, 0), 'gold', { at: at(k, 0.283, 0.07), rot: k }); }
    b.add(cyl(0.055, 0.05, 0.15, 12), 'paper', { at: [0, -0.2, 0], color: '#f3e4c0' }); this.built = b.build(); this.group = this.built.group; this.group.position.set(LAMP.x, LAMP.y, LAMP.z); this.group.rotation.y = CHURCH.rot; this.group.name = 'lamp';
    this.glass = new THREE.MeshStandardMaterial({ color: '#120a04', emissive: '#ffa345', emissiveIntensity: 1.2, transparent: true, opacity: 0.5, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false }); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.25, 0.37, n, 1, true), this.glass); gl.position.y = -0.025; gl.layers.set(2); this.group.add(gl);
    // flame: a camera-facing teardrop with a white heart and a wide soft halo
    this.fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color() }, uK: { value: 1 } }, vertexShader: 'varying vec2 q; uniform float uK; void main(){ q = position.xy; vec4 mv = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); mv.xyz *= 1.0 - 0.45/length(mv.xyz); mv.xy += position.xy*1.5; gl_Position = projectionMatrix*mv; }',
      fragmentShader: /* glsl */`varying vec2 q; uniform float uT, uK; uniform vec3 uCol; void main(){ float d = length(q); if (d > 1.0) discard; vec2 p = q*1.5; p.y += 0.02; float sw = sin(uT*7.0 + p.y*9.0)*0.012 + sin(uT*11.3)*0.006; p.x += sw*smoothstep(-0.05, 0.25, p.y); float h = clamp((p.y + 0.09)/0.34, 0.0, 1.0); float w = 0.075*sqrt(h)*(1.0 - h)*2.6*uK + 0.002; float f = smoothstep(w, w*0.35, abs(p.x))*step(0.001, h)*step(h, 0.999); float core = smoothstep(w*0.6, 0.0, abs(p.x))*smoothstep(0.7, 0.1, h)*step(0.001, h); float halo = pow(1.0 - d, 3.0)*0.36 + 0.7*exp(-dot(p, p)*22.0)*(1.0 - d); gl_FragColor = vec4(uCol*(f*7.0 + halo*uK) + vec3(1.0, 0.86, 0.6)*core*9.0*uK, 1.0); }` });
    this.flame = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fm); this.flame.layers.set(2); this.flame.renderOrder = 8; this.flame.position.y = -0.02; this.flame.frustumCulled = false; this.group.add(this.flame);
    const [fx, fz] = churchPt(0, 6.35); this.light = engine.lights.add({ x: fx, y: LAMP.y - 0.05, z: fz, color: '#ffa850', intensity: 26, radius: 13, night: 0.4, priority: 6 }); const [ix, iz] = churchPt(0, 4.9); this.floor = engine.lights.add({ x: ix, y: LAMP.y - 0.5, z: iz, color: '#ff9c40', intensity: 9, radius: 5.5, night: 0.3, priority: 4 });
  }
  set(hp: number, age: number): void { this.hp = hp; this.age = age; }
  update(t: number, dt: number, night: number): void {
    const hit = Math.exp(-Math.max(0, this.age) * 3.2), low = 1 - this.hp, gut = Math.max(0, Math.sin(t * 13.1) * Math.sin(t * 7.7) + Math.sin(t * 23.3) * 0.3) * smooth(0.45, 1, low); const breathe = 1 + 0.05 * Math.sin(t * 2.1) + 0.035 * Math.sin(t * 9.7) * Math.sin(t * 6.1), k = (0.45 + 0.55 * this.hp) * breathe * (1 - 0.6 * gut) * (1 - 0.35 * hit) + 0.9 * hit;
    this.c.copy(this.hot).lerp(this.sick, clamp01(low * 0.8 + hit * 0.6)); this.fm.uniforms.uT.value = t; this.fm.uniforms.uK.value = k; (this.fm.uniforms.uCol.value as THREE.Color).copy(this.c).multiplyScalar(0.55 + 0.35 * night); this.glass.emissive.copy(this.c); this.glass.emissiveIntensity = k * (0.9 + 0.7 * night); this.light.color.copy(this.c); this.floor.color.copy(this.c); this.light.intensity = 26 * k; this.floor.intensity = 9 * k;
    this.amp = damp(this.amp, 0.04 + 0.5 * hit, hit > 0.3 ? 9 : 1.1, dt); this.group.rotation.z = Math.sin(t * 2.3) * this.amp; this.group.rotation.x = Math.sin(t * 1.9 + 1) * this.amp * 0.6;
  }
  dispose(): void { this.built.dispose(); this.fm.dispose(); this.glass.dispose(); this.flame.geometry.dispose(); }
}
