/** Bones, two-bone IK, spring bones. Everything lives in figure space (metres of the diorama, y up, +Z forward, +X = the figure's left). */
import * as THREE from 'three';

export interface BoneDef { name: string; parent?: string; at: [number, number, number] /* rest position, figure space */ }
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), e1 = new THREE.Euler();
const ONE = new THREE.Vector3(1, 1, 1);

export class Rig {
  readonly n: number; readonly names: string[]; readonly parent: Int16Array; readonly rest: Float32Array;
  /** figure-space bone frames */
  readonly world: THREE.Matrix4[]; readonly quat: THREE.Quaternion[]; readonly pos: THREE.Vector3[]; readonly scale: THREE.Vector3[];
  private map = new Map<string, number>();
  constructor(readonly defs: BoneDef[]) {
    this.n = defs.length; this.names = defs.map((d) => d.name); defs.forEach((d, i) => this.map.set(d.name, i));
    this.parent = Int16Array.from(defs, (d) => (d.parent ? this.index(d.parent) : -1)); this.rest = Float32Array.from(defs.flatMap((d) => d.at));
    this.world = defs.map((d) => new THREE.Matrix4().makeTranslation(...d.at)); this.quat = defs.map(() => new THREE.Quaternion()); this.pos = defs.map((d) => new THREE.Vector3(...d.at)); this.scale = defs.map(() => new THREE.Vector3(1, 1, 1));
  }
  index(name: string): number { const i = this.map.get(name); if (i === undefined) throw new Error('no bone ' + name); return i; }
  has(name: string): boolean { return this.map.has(name); }
  set(i: number, p: THREE.Vector3, q: THREE.Quaternion, s: THREE.Vector3 = ONE): void { this.pos[i].copy(p); this.quat[i].copy(q); this.scale[i].copy(s); this.world[i].compose(p, q, s); }
  /** Attach rigidly to its parent with an optional local rotation (euler YXZ) and scale. */
  fk(i: number, rx = 0, ry = 0, rz = 0, s = 1): void {
    const p = this.parent[i], r = this.rest; v1.set(r[i * 3] - r[p * 3], r[i * 3 + 1] - r[p * 3 + 1], r[i * 3 + 2] - r[p * 3 + 2]).applyMatrix4(this.world[p]);
    q1.setFromEuler(e1.set(rx, ry, rz, 'YXZ')).premultiply(this.quat[p]); this.set(i, v1, q1, s === 1 ? this.scale[p] : v2.setScalar(s));
  }
  /** Rest position of bone i carried by its parent, in figure space. */
  anchor(i: number, out: THREE.Vector3): THREE.Vector3 { const p = this.parent[i], r = this.rest; return out.set(r[i * 3] - r[p * 3], r[i * 3 + 1] - r[p * 3 + 1], r[i * 3 + 2] - r[p * 3 + 2]).applyMatrix4(this.world[p]); }
  /** Two-bone IK. Limbs are modelled hanging along -Y, joint bending so that the lower bone swings toward `fwd`*(sign). Returns the actual end position. */
  limb(up: number, lo: number, root: THREE.Vector3, target: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, bendFwd: 1 | -1, out: THREE.Vector3, sx = 1): THREE.Vector3 {
    v1.subVectors(target, root); let d = v1.length(); const mx = (l1 + l2) * 0.999; let st = 1; if (d > mx) { st = Math.min(1.12, d / mx); d = Math.min(d, mx * st); } if (d < 0.02) d = 0.02; if (v1.lengthSq() < 1e-8) v1.set(0, -1, 0); v1.normalize();
    const a = l1 * st, b = l2 * st, c = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), s = Math.sqrt(1 - c * c);
    v2.copy(pole).addScaledVector(v1, -pole.dot(v1)); if (v2.lengthSq() < 1e-6) v2.set(1, 0, 0); v2.normalize();
    v3.copy(root).addScaledVector(v1, a * c).addScaledVector(v2, a * s); out.copy(root).addScaledVector(v1, d);
    v4.copy(v2).multiplyScalar(bendFwd); // bone +Z
    this.aim(up, root, v3, v4, sx, st); this.aim(lo, v3, out, v4, sx, st); return out;
  }
  /** Orient bone so -Y points from `a` to `b`, +Z close to `fwd`; y-stretch st. */
  aim(i: number, a: THREE.Vector3, b: THREE.Vector3, fwd: THREE.Vector3, sx = 1, st = 1): void {
    const X = AX, Y = AY, Z = AZ; Y.subVectors(a, b).normalize(); Z.copy(fwd).addScaledVector(Y, -fwd.dot(Y)); if (Z.lengthSq() < 1e-7) Z.set(0, 0, 1).addScaledVector(Y, -Y.z); Z.normalize(); X.crossVectors(Y, Z);
    q1.setFromRotationMatrix(m1.makeBasis(X, Y, Z)); SC.set(sx, st, sx); this.set(i, a, q1, SC);
  }
  /** Stretch a unit-length (y: 0 → 1) piece between two points. */
  span(i: number, a: THREE.Vector3, b: THREE.Vector3): void { const d = a.distanceTo(b); AY.subVectors(b, a).divideScalar(d || 1); AZ.set(0, 0, 1); if (Math.abs(AY.z) > 0.95) AZ.set(1, 0, 0); AZ.addScaledVector(AY, -AZ.dot(AY)).normalize(); AX.crossVectors(AY, AZ); q1.setFromRotationMatrix(m1.makeBasis(AX, AY, AZ)); this.set(i, a, q1, SC.set(1, d, 1)); }
  hide(i: number): void { this.world[i].makeScale(0, 0, 0); }
  /** Write skin matrices (world × rest⁻¹) as rows of 3 texels per bone. */
  write(out: Float32Array, row: number, stride: number): void {
    let o = row * stride * 4; const r = this.rest;
    for (let i = 0; i < this.n; i++) { const e = this.world[i].elements, x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2]; for (let k = 0; k < 3; k++) { out[o++] = e[k]; out[o++] = e[4 + k]; out[o++] = e[8 + k]; out[o++] = e[12 + k] - e[k] * x - e[4 + k] * y - e[8 + k] * z; } }
  }
}
const AX = new THREE.Vector3(), AY = new THREE.Vector3(), AZ = new THREE.Vector3(), SC = new THREE.Vector3();

/** Bone texture for `rows` instances of a rig. */
export class BoneTexture {
  readonly tex: THREE.DataTexture; readonly data: Float32Array; readonly stride: number;
  constructor(bones: number, readonly rows: number) { this.stride = bones * 3; this.data = new Float32Array(this.stride * 4 * rows); this.tex = new THREE.DataTexture(this.data, this.stride, rows, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.needsUpdate = true; }
  put(rig: Rig, row: number): void { rig.write(this.data, row, this.stride); this.tex.needsUpdate = true; }
  copyRow(from: BoneTexture, a: number, b: number): void { const n = this.stride * 4; this.data.set(from.data.subarray(a * n, a * n + n), b * n); this.tex.needsUpdate = true; }
}

/** Pendulum-like spring for a dangling bone (braid, plume, hood tip). Simulated in world orientation via figure-space frame deltas. */
export class Spring {
  readonly tip = new THREE.Vector3(); private vel = new THREE.Vector3(); private live = false;
  constructor(readonly bone: number, readonly dir: THREE.Vector3 /* rest direction in parent space */, readonly len: number, public k = 90, public damp = 9, public grav = 3, public maxBend = 1.1) {}
  update(rig: Rig, dt: number, frame: FrameDelta, wind: THREE.Vector3): void {
    const b = this.bone, p = rig.parent[b], base = rig.anchor(b, S1), rest = S2.copy(this.dir).applyQuaternion(rig.quat[p]);
    if (!this.live || frame.teleport) { this.tip.copy(base).addScaledVector(rest, this.len); this.vel.set(0, 0, 0); this.live = true; } else { this.tip.applyMatrix4(frame.m); this.vel.applyQuaternion(frame.q); }
    const n = dt > 0.02 ? 3 : 2, h = Math.min(dt, 0.05) / n;
    for (let i = 0; i < n; i++) {
      S3.copy(base).addScaledVector(rest, this.len).sub(this.tip).multiplyScalar(this.k); S3.y -= this.grav; S3.addScaledVector(wind, 1); this.vel.addScaledVector(S3, h).multiplyScalar(Math.exp(-this.damp * h)); this.tip.addScaledVector(this.vel, h);
      S3.subVectors(this.tip, base); const l = S3.length() || 1; S3.divideScalar(l); const c = S3.dot(rest), cm = Math.cos(this.maxBend); if (c < cm) { S4.copy(S3).addScaledVector(rest, -c).normalize(); S3.copy(rest).multiplyScalar(cm).addScaledVector(S4, Math.sin(this.maxBend)); this.vel.multiplyScalar(0.8); }
      this.tip.copy(base).addScaledVector(S3, this.len);
    }
    Q1.setFromUnitVectors(rest, S3); Q1.multiply(rig.quat[p]); rig.set(b, base, Q1, rig.scale[p]);
  }
}
/** How the root frame moved since last frame: old figure space → new figure space. */
export interface FrameDelta { m: THREE.Matrix4; q: THREE.Quaternion; teleport: boolean }
const S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), S3 = new THREE.Vector3(), S4 = new THREE.Vector3(), Q1 = new THREE.Quaternion();
