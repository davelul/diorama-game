/**
 * Many small, different, physically shaded objects in one draw call.
 * Shapes live in a float texture; every instance picks one by id (gl_VertexID → texelFetch), so buttons, splinters, arrows and pins share a mesh.
 * Users push() instances during their update; Vfx flushes once per frame.
 */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial } from '@/render/patch';

/** tint: 0 = own colour, 1 = × instance colour, 2 = × instance second colour */
export interface Look { color?: string; tint?: 0 | 1 | 2; rough?: number; metal?: number; glow?: number }
export class ShapeBuilder {
  readonly v: number[] = [];   // 12 floats per vertex: pos rough | nrm metal | rgb tint(+glow*10)
  private m = new THREE.Matrix4(); private n = new THREE.Matrix3();
  /** add a geometry, moved by (pos, euler, scale). `flat` recomputes facet normals. */
  add(g: THREE.BufferGeometry, look: Look, pos: [number, number, number] = [0, 0, 0], rot: [number, number, number] = [0, 0, 0], scale: number | [number, number, number] = 1, flat = false): this {
    const h = g.index ? g.toNonIndexed() : g.clone(); const s: [number, number, number] = typeof scale === 'number' ? [scale, scale, scale] : scale;
    this.m.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)); h.applyMatrix4(this.m); if (flat) { h.deleteAttribute('normal'); h.computeVertexNormals(); }
    const p = h.attributes.position, nr = h.attributes.normal, c = new THREE.Color(look.color ?? '#ffffff'); void this.n;
    for (let i = 0; i < p.count; i++) this.v.push(p.getX(i), p.getY(i), p.getZ(i), look.rough ?? 0.7, nr.getX(i), nr.getY(i), nr.getZ(i), look.metal ?? 0, c.r, c.g, c.b, (look.tint ?? 0) + (look.glow ?? 0) * 10);
    h.dispose(); return this;
  }
  get tris(): number { return this.v.length / 36; }
}

export class Solids {
  readonly mesh: THREE.InstancedMesh; readonly cap: number;
  private n = 0; /** vertices of each shape, and of the largest one asked for this frame: nothing beyond it is drawn */ private size: number[]; private most = 0; private mt: Float32Array; private a: Float32Array; private b: Float32Array; private aa: THREE.InstancedBufferAttribute; private bb: THREE.InstancedBufferAttribute; private tex: THREE.DataTexture;
  constructor(scene: THREE.Scene, shapes: ShapeBuilder[], cap: number, name: string, shadow = true) {
    this.cap = cap; this.size = shapes.map((s) => s.v.length / 12); const V = Math.max(...shapes.map((s) => s.v.length / 12)), H = shapes.length * 3, d = new Float32Array(V * H * 4);
    shapes.forEach((s, k) => { for (let i = 0; i < s.v.length / 12; i++) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d[((k * 3 + r) * V + i) * 4 + c] = s.v[i * 12 + r * 4 + c]; });
    this.tex = new THREE.DataTexture(d, V, H, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    this.a = new Float32Array(cap * 4); this.b = new Float32Array(cap * 4); this.aa = new THREE.InstancedBufferAttribute(this.a, 4); this.bb = new THREE.InstancedBufferAttribute(this.b, 4);
    for (const x of [this.aa, this.bb]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.aa); g.setAttribute('iB', this.bb);
    const uni = { tShape: { value: this.tex } };
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0 }), {
      key: 'fxsolid', uniforms: uni,
      vertexPars: /* glsl */`uniform highp sampler2D tShape; attribute vec4 iA, iB; varying vec4 vSCol; varying vec2 vSMat; varying vec3 vSLoc;
        vec4 shp(int r){ return texelFetch(tShape, ivec2(gl_VertexID, int(iB.w + .5) * 3 + r), 0); }`,
      vertexNormal: 'objectNormal = shp(1).xyz;',
      vertexPos: /* glsl */`vec4 q0 = shp(0), q1 = shp(1), q2 = shp(2); transformed = q0.xyz; vSLoc = q0.xyz; float gl = floor(q2.a / 10. + .001), tn = q2.a - gl * 10.; vec3 cc = q2.rgb * (tn > 1.5 ? iB.rgb : tn > .5 ? iA.rgb : vec3(1.)); vSCol = vec4(cc, iA.a * gl); vSMat = vec2(q0.a, q1.a);`,
      fragPars: 'varying vec4 vSCol; varying vec2 vSMat; varying vec3 vSLoc; float hs3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      fragColor: 'diffuseColor.rgb = vSCol.rgb * (.9 + .2 * hs3(floor(vSLoc * 46.)));',
      fragRough: 'roughnessFactor = clamp(vSMat.x + .12 * (hs3(floor(vSLoc * 31.)) - .5), .05, 1.); metalnessFactor = vSMat.y;',
      fragEmissive: 'totalEmissiveRadiance += vSCol.rgb * vSCol.a;',
    });
    mat.name = name;
    this.mesh = new THREE.InstancedMesh(g, mat, cap); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mt = this.mesh.instanceMatrix.array as Float32Array;
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = depthMaterialFor(mat); this.mesh.name = name; scene.add(this.mesh);
  }
  /** queue one instance for this frame: quaternion + non-uniform scale. `glow` drives the emissive parts of the shape. */
  push(shape: number, x: number, y: number, z: number, qx: number, qy: number, qz: number, qw: number, sx: number, sy: number, sz: number, c1: THREE.Color, c2: THREE.Color = c1, glow = 1): void {
    if (this.n >= this.cap) return; if (this.size[shape] > this.most) this.most = this.size[shape]; const i = this.n++, m = this.mt, o = i * 16, k = i * 4;
    const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
    m[o] = (1 - yy - zz) * sx; m[o + 1] = (xy + wz) * sx; m[o + 2] = (xz - wy) * sx; m[o + 3] = 0; m[o + 4] = (xy - wz) * sy; m[o + 5] = (1 - xx - zz) * sy; m[o + 6] = (yz + wx) * sy; m[o + 7] = 0;
    m[o + 8] = (xz + wy) * sz; m[o + 9] = (yz - wx) * sz; m[o + 10] = (1 - xx - yy) * sz; m[o + 11] = 0; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    this.a[k] = c1.r; this.a[k + 1] = c1.g; this.a[k + 2] = c1.b; this.a[k + 3] = glow; this.b[k] = c2.r; this.b[k + 1] = c2.g; this.b[k + 2] = c2.b; this.b[k + 3] = shape;
  }
  flush(): void {
    const n = this.n; this.mesh.count = n; this.n = 0; if (!n) return; this.mesh.geometry.setDrawRange(0, this.most); this.most = 0;
    const im = this.mesh.instanceMatrix; im.clearUpdateRanges(); im.addUpdateRange(0, n * 16); im.needsUpdate = true;
    for (const x of [this.aa, this.bb]) { x.clearUpdateRanges(); x.addUpdateRange(0, n * 4); x.needsUpdate = true; }
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.customDepthMaterial?.dispose(); this.tex.dispose(); this.mesh.dispose(); }
}

/** scratch quaternion helpers, results in `Q` */
export const Q = { x: 0, y: 0, z: 0, w: 1 };
/** orientation whose +Z points along (dx,dy,dz), with roll around it */
export function lookQ(dx: number, dy: number, dz: number, roll = 0): typeof Q {
  const l = Math.hypot(dx, dy, dz) || 1, yaw = Math.atan2(dx, dz), pitch = -Math.asin(Math.max(-1, Math.min(1, dy / l)));
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), cr = Math.cos(roll / 2), sr = Math.sin(roll / 2);
  // yaw(Y) * pitch(X) * roll(Z)
  const ax = cy * sp, ay = sy * cp, az = -sy * sp, aw = cy * cp; Q.x = ax * cr + ay * sr; Q.y = ay * cr - ax * sr; Q.z = az * cr + aw * sr; Q.w = aw * cr - az * sr; return Q;
}
/** yaw about Y */
export function yawQ(a: number): typeof Q { Q.x = 0; Q.y = Math.sin(a / 2); Q.z = 0; Q.w = Math.cos(a / 2); return Q; }
/** a * b into Q */
export function mulQ(ax: number, ay: number, az: number, aw: number, bx: number, by: number, bz: number, bw: number): typeof Q {
  Q.x = aw * bx + ax * bw + ay * bz - az * by; Q.y = aw * by - ax * bz + ay * bw + az * bx; Q.z = aw * bz + ax * by - ay * bx + az * bw; Q.w = aw * bw - ax * bx - ay * by - az * bz; return Q;
}
