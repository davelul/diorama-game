/** The Wild Hunt: a stag carved from birch, made of nothing but light. Drawn in the FX layer, one instanced draw (plus a depth pre-pass so that limbs never add up). */
import * as THREE from 'three';
import { lerp, smooth, TAU } from '@/core/math';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';
import { FigureBuilder, M, tube } from './builder';
import { BoneTexture, Rig, type BoneDef } from './rig';
import { blend, cone, ellipsoid, mesh, type SDF } from './sdf';

type P3 = [number, number, number];
const ROWS = 4, KNEE = 0.62, HY = 1.32, FY = 1.26;
const DEFS: BoneDef[] = [
  { name: 'body', at: [0, 1.45, 0] }, { name: 'neck', parent: 'body', at: [0, 1.62, 0.62] }, { name: 'head', parent: 'neck', at: [0, 2.32, 1.12] }, { name: 'tail', parent: 'body', at: [0, 1.66, -0.92] },
  ...(['HL', 'HR', 'FL', 'FR'] as const).flatMap((n): BoneDef[] => { const s = n[1] === 'L' ? 1 : -1, f = n[0] === 'F', y = f ? FY : HY, z = f ? 0.46 : -0.62; return [{ name: 'u' + n, parent: 'body', at: [s * 0.19, y, z] }, { name: 'l' + n, parent: 'u' + n, at: [s * 0.19, y - KNEE, z + (f ? 0.02 : -0.10)] }]; }),
];
function sculpt(): THREE.BufferGeometry {
  const b = new FigureBuilder(new Rig(DEFS)), o = { mat: M.birch, color: '#ffffff', ao: '' }, A = 0.135;
  // sizes are absolute; every bone's part is modelled around its pivot
  const body: SDF = blend(0.26, ellipsoid([0, 0.02, 0.42], [0.33, 0.44, 0.50]), ellipsoid([0, 0.06, -0.10], [0.27, 0.34, 0.60]), ellipsoid([0, 0.06, -0.62], [0.29, 0.38, 0.40]), cone([0, 0.12, 0.62], [0, 0.34, 0.80], 0.27, 0.20)); b.add(mesh(body, [-0.5, -0.6, -1.15], [0.5, 0.7, 1.1], A), { ...o, bone: 'body' });
  const neck: SDF = blend(0.14, cone([0, -0.02, 0.02], [0, 0.72, 0.52], 0.255, 0.140), cone([0, -0.12, 0.26], [0, 0.42, 0.52], 0.17, 0.075)); b.add(mesh(neck, [-0.36, -0.36, -0.32], [0.36, 0.95, 0.80], 0.100), { ...o, bone: 'neck' });
  const head: SDF = blend(0.08, ellipsoid([0, 0.02, 0.04], [0.135, 0.150, 0.180]), cone([0, 0.0, 0.14], [0, -0.13, 0.46], 0.110, 0.066)); b.add(mesh(head, [-0.2, -0.26, -0.2], [0.2, 0.22, 0.60], 0.058), { ...o, bone: 'head' });
  b.both((s) => {
    b.add(mesh(blend(0.03, cone([0, 0, 0], [s * 0.18, 0.05, -0.04], 0.040, 0.050), cone([s * 0.18, 0.05, -0.04], [s * 0.30, 0.06, -0.08], 0.050, 0.010)), [-0.36, -0.08, -0.16], [0.36, 0.14, 0.08], 0.036), { ...o, bone: 'head', at: [s * 0.09, 0.08, -0.05] });
    // antlers: a main beam sweeping out and forward, five tines
    const T = (p: P3[], r0: number, r1: number): void => { b.add(tube(p.map(([x, y, z]) => [s * x, y, z] as P3), (t) => lerp(r0, r1, t), 5, p.length * 5), { ...o, bone: 'head', uv: () => [-1, -1] }); };
    T([[0.07, 0.12, -0.02], [0.22, 0.34, -0.20], [0.50, 0.62, -0.28], [0.72, 0.98, -0.10], [0.66, 1.30, 0.16]], 0.046, 0.012); T([[0.10, 0.18, -0.06], [0.17, 0.26, 0.18], [0.20, 0.44, 0.34]], 0.030, 0.008); T([[0.34, 0.46, -0.25], [0.38, 0.62, 0.02], [0.36, 0.86, 0.14]], 0.030, 0.008); T([[0.60, 0.76, -0.24], [0.52, 1.00, -0.18], [0.44, 1.22, -0.06]], 0.027, 0.007); T([[0.71, 0.94, -0.13], [0.92, 1.10, -0.12], [1.00, 1.30, -0.02]], 0.025, 0.007); T([[0.54, 0.66, -0.28], [0.72, 0.72, -0.46], [0.80, 0.88, -0.56]], 0.024, 0.007);
  });
  b.add(mesh(cone([0, 0, 0], [0, -0.16, -0.14], 0.075, 0.030), [-0.12, -0.26, -0.24], [0.12, 0.1, 0.1], 0.05), { ...o, bone: 'tail' });
  for (const n of ['HL', 'HR', 'FL', 'FR']) {
    const f = n[0] === 'F', kz = f ? 0.02 : -0.10, h = f ? FY : HY; const up: SDF = f ? cone([0, 0.12, 0], [0, -KNEE, kz], 0.165, 0.068) : blend(0.10, cone([0, 0.14, 0.02], [0, -0.32, 0.10], 0.215, 0.110), cone([0, -0.30, 0.09], [0, -KNEE, kz], 0.105, 0.064)); b.add(mesh(up, [-0.26, -KNEE - 0.1, -0.28], [0.26, 0.38, 0.30], 0.078), { ...o, bone: 'u' + n });
    const L = h - KNEE; b.add(mesh(blend(0.03, cone([0, 0.02, 0], [0, -L + 0.15, 0.04], 0.062, 0.038), cone([0, -L + 0.14, 0.04], [0, -L + 0.03, 0.09], 0.042, 0.056)), [-0.1, -L - 0.05, -0.1], [0.1, 0.1, 0.2], 0.040), { ...o, bone: 'l' + n });
  }
  return b.build({ ao: false });
}

const VS = /* glsl */`
attribute vec3 aTex; attribute vec4 aBone; uniform highp sampler2D tBones; uniform vec2 uLife[${ROWS}]; varying vec3 vT, vV; varying vec2 vL; varying float vH;
mat4 bm(float b){ int c = int(b + 0.5) * 3, r = gl_InstanceID; return transpose(mat4(texelFetch(tBones, ivec2(c, r), 0), texelFetch(tBones, ivec2(c + 1, r), 0), texelFetch(tBones, ivec2(c + 2, r), 0), vec4(0.0, 0.0, 0.0, 1.0))); }
void main(){ vL = uLife[gl_InstanceID]; vec4 p = bm(aBone.x) * vec4(position, 1.0); vT = position; vH = p.y; vec4 v = modelViewMatrix * instanceMatrix * p; vV = v.xyz; gl_Position = projectionMatrix * v; if (vL.x < 0.001) gl_Position = vec4(0.0, 0.0, 9.0, 1.0); }`;
const FS = /* glsl */`
uniform float uTime, uInvExp; varying vec3 vT, vV; varying vec2 vL; varying float vH;
float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ns(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  float n = ns(vT * 5.0) * 0.65 + ns(vT * 13.0) * 0.35, e = n - (1.0 - vL.x) * 1.15; if (e < 0.0) discard;
  #ifdef PRE
    gl_FragColor = vec4(0.0);
  #else
    /* the knife left flat facets: normals come from the triangles */
    vec3 N = normalize(cross(dFdx(vV), dFdy(vV))), E = normalize(-vV); float nv = clamp(dot(N, E), 0.0, 1.0), rim = pow(1.0 - nv, 1.6);
    float key = 0.5 + 0.5 * dot(N, normalize(vec3(-0.45, 0.85, 0.25)));
    /* long grain that follows the body, with light running along it */
    float w = (vT.y * 1.0 + abs(vT.x) * 1.4) * 9.0 + ns(vT * vec3(2.2, 2.2, 0.9)) * 9.0, aa = fwidth(w), g = abs(fract(w) - 0.5) * 2.0; float grain = smoothstep(0.80 - aa, 0.98, g) * (1.0 - smoothstep(0.35, 0.8, aa)) * smoothstep(0.35, 0.7, ns(vT * 4.0 + 7.0));
    float run = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(vT.z * 3.0 + uTime * 9.0 + vT.y * 2.0), 2.0);
    vec3 deep = vec3(0.42, 0.20, 0.045), gold = vec3(1.0, 0.66, 0.24), ivory = vec3(1.0, 0.93, 0.70), pale = vec3(0.80, 1.0, 0.58);
    vec3 c = mix(deep, gold, smoothstep(0.25, 0.75, key)); c = mix(c, ivory * 1.15, smoothstep(0.78, 0.98, key)); c += gold * grain * run * 1.3; c = mix(c, pale * 1.6, rim * 0.9);
    c += vec3(1.0, 0.62, 0.22) * 2.4 * smoothstep(0.10, 0.0, e) * step(0.002, 1.0 - vL.x);
    float a = clamp(0.50 + rim * 0.40 + grain * 0.2, 0.0, 0.94) * smoothstep(-0.02, 0.45, vH + 0.12);
    gl_FragColor = vec4(c * a * uInvExp * 1.12, a * 0.80);
  #endif
}`;

const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mt = new THREE.Matrix4();
export class Stags {
  readonly group = new THREE.Group(); readonly rows = ROWS; readonly tris: number; private rig = new Rig(DEFS); private bt = new BoneTexture(DEFS.length, ROWS); private life = Array.from({ length: ROWS }, () => new THREE.Vector2()); private a: THREE.InstancedMesh; private b: THREE.InstancedMesh; private ix: Record<string, number>;
  constructor() {
    const g = sculpt(); this.tris = g.userData.tris as number; this.ix = Object.fromEntries(this.rig.names.map((n, i) => [n, i]));
    const mk = (pre: boolean): THREE.ShaderMaterial => new THREE.ShaderMaterial({ defines: pre ? { PRE: '' } : {}, uniforms: { tBones: { value: this.bt.tex }, uLife: { value: this.life }, uTime: U.uTime, uInvExp: FX.uInvExp }, vertexShader: VS, fragmentShader: FS, colorWrite: !pre, depthWrite: pre, depthFunc: THREE.LessEqualDepth, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.a = new THREE.InstancedMesh(g, mk(true), ROWS); this.b = new THREE.InstancedMesh(g, mk(false), ROWS); this.a.renderOrder = -21; this.b.renderOrder = -20; for (const m of [this.a, this.b]) { m.frustumCulled = false; m.layers.set(LAYER.FX); this.group.add(m); } this.group.visible = false;
  }
  /** life 0..1: carved out of the air / burnt away */
  put(row: number, x: number, y: number, z: number, yaw: number, size: number, phase: number, life: number, buck: number): void {
    const r = this.rig, B = this.ix, w = phase * TAU, s1 = Math.sin(w), c1 = Math.cos(w); this.life[row].x = life;
    r.set(B.body, v.set(0, 1.45 + 0.17 * Math.max(-0.4, Math.sin(w + 0.6)), 0), q.setFromEuler(e.set(-0.13 * c1 + buck * 0.12, 0, 0)));
    r.fk(B.neck, 0.20 + 0.15 * s1 + buck * 0.55, 0, 0); r.fk(B.head, -0.10 - 0.13 * s1 + buck * 0.35, 0, 0); r.fk(B.tail, 0.75 + 0.35 * c1, 0, 0);
    // a rotary gallop: hind pair, then front pair, then a moment with nothing on the ground
    const leg = (n: string, off: number, hind: boolean): void => { const p = (phase + off) % 1, st = p < 0.34, k = st ? p / 0.34 : (p - 0.34) / 0.66, amp = hind ? 0.86 : 0.80, sw = st ? lerp(-amp, amp, k) : lerp(amp, -amp, smooth(0, 1, k)), fold = st ? 0.10 : Math.sin(Math.min(1, k * 1.15) * Math.PI) * (hind ? 1.25 : 1.75); r.fk(B['u' + n], sw - (hind ? fold * 0.25 : fold * 0.40) + 0.05, 0, 0); r.fk(B['l' + n], (hind ? 0.16 : 0.0) + fold, 0, 0); };
    leg('HL', 0, true); leg('HR', 0.90, true); leg('FL', 0.50, false); leg('FR', 0.40, false);
    this.bt.put(r, row); mt.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), sc.setScalar(size)); this.a.setMatrixAt(row, mt); this.b.setMatrixAt(row, mt); this.a.instanceMatrix.needsUpdate = this.b.instanceMatrix.needsUpdate = true;
  }
  clear(row: number): void { this.life[row].x = 0; }
  sync(): void { this.group.visible = this.life.some((l) => l.x > 0.001); }
  dispose(): void { this.group.removeFromParent(); this.a.geometry.dispose(); for (const m of [this.a, this.b]) { (m.material as THREE.Material).dispose(); m.dispose(); } this.bt.tex.dispose(); }
}
