/** The Wild Hunt: a stag drawn with light. Two flat tones of gold, a line of leaves along its flank, everything hard-edged; one instanced draw in the FX layer, solid, so that limbs never add up. */
import * as THREE from 'three';
import { lerp, smooth, TAU } from '@/core/math';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';
import { FigureBuilder, LOD, M, ball, loft, sheet, tube, type Ring } from './builder';
import { detail } from '@/core/detail';
import { SKIN_GLSL } from './material';
import { BoneTexture, Rig, type BoneDef } from './rig';

type P3 = [number, number, number];
const ROWS = 4, KNEE = 0.62, HY = 1.32, FY = 1.26;
const DEFS: BoneDef[] = [
  { name: 'body', at: [0, 1.45, 0] }, { name: 'neck', parent: 'body', at: [0, 1.62, 0.62] }, { name: 'head', parent: 'neck', at: [0, 2.32, 1.12] }, { name: 'tail', parent: 'body', at: [0, 1.66, -0.92] },
  ...(['HL', 'HR', 'FL', 'FR'] as const).flatMap((n): BoneDef[] => { const s = n[1] === 'L' ? 1 : -1, f = n[0] === 'F', y = f ? FY : HY, z = f ? 0.46 : -0.62; return [{ name: 'u' + n, parent: 'body', at: [s * 0.19, y, z] }, { name: 'l' + n, parent: 'u' + n, at: [s * 0.19, y - KNEE, z + (f ? 0.02 : -0.10)] }]; }),
];
/** the colour channel says which tone a part belongs to: r = darker parts, g = brightness of its own (antlers, eye), b = how far down a leg */
const GOLD = '#000000', DARK = '#ff0000', LIGHT = '#00ff00';
function sculpt(): THREE.BufferGeometry {
  LOD.k = detail.name === 'low' ? 1.5 : 1; const b = new FigureBuilder(new Rig(DEFS)), o = { mat: M.glow, color: GOLD, ao: '' }, along = (r: Ring[], seg: number): THREE.BufferGeometry => loft(r, { seg, sub: 2 }).rotateX(Math.PI / 2); // y of the rings runs toward the head, front = belly
  b.add(along([{ y: -1.00, w: 0 }, { y: -0.92, w: 0.18, f: 0.16, b: 0.18 }, { y: -0.68, w: 0.29, f: 0.27, b: 0.31 }, { y: -0.25, w: 0.25, f: 0.27, b: 0.27 }, { y: 0.15, w: 0.27, f: 0.38, b: 0.26 }, { y: 0.50, w: 0.31, f: 0.46, b: 0.34 }, { y: 0.82, w: 0.23, f: 0.30, b: 0.34 }, { y: 0.98, w: 0 }], 14), { ...o, bone: 'body' });
  b.add(loft([{ y: -0.26, w: 0 }, { y: -0.12, w: 0.24, f: 0.24, b: 0.24 }, { y: 0.20, w: 0.215, f: 0.27, b: 0.21 }, { y: 0.55, w: 0.160, f: 0.22, b: 0.165 }, { y: 0.86, w: 0.125, f: 0.13, b: 0.135 }, { y: 0.98, w: 0 }], { seg: 12, sub: 2 }).rotateX(0.62), { ...o, bone: 'neck' });
  // the mane: three big locks down the throat
  for (const [y, z, s] of [[0.42, 0.52, 0.30], [0.16, 0.40, 0.36], [-0.12, 0.24, 0.34]] as const) b.add(sheet((u, v, q) => { const w = 0.20 * Math.sqrt(Math.max(0, 1 - v)) * (0.7 + 0.6 * v), a = (u - 0.5) * 2; q.set(a * w, y - v * s, z + 0.06 + 0.10 * Math.sin(v * 2.4) - Math.abs(a) * w * 0.5); }, 4, 4, { thick: 0.05 }), { ...o, bone: 'neck', color: LIGHT });
  b.add(along([{ y: -0.18, w: 0 }, { y: -0.08, w: 0.135, f: 0.13, b: 0.13 }, { y: 0.08, w: 0.142, f: 0.13, b: 0.14 }, { y: 0.28, w: 0.090, f: 0.11, b: 0.06, z: 0.02 }, { y: 0.44, w: 0.078, f: 0.095, b: 0.035, z: 0.05 }, { y: 0.52, w: 0, z: 0.05 }], 12), { ...o, bone: 'head' }); b.add(ball(0.045, 8, 0.8), { ...o, bone: 'head', at: [0, -0.02, 0.50], color: DARK });
  b.both((s) => {
    b.add(sheet((u, v, q) => { const w = 0.085 * Math.sin(Math.min(1, v * 1.15 + 0.10) * Math.PI * 0.92); q.set(s * (0.10 + 0.27 * v), 0.10 + 0.05 * v + (u - 0.5) * 2 * w, -0.05 - 0.09 * v); }, 2, 5, { thick: 0.03 }), { ...o, bone: 'head' }); b.add(ball(0.030, 7, 1.25, 1.1), { ...o, bone: 'head', at: [s * 0.122, 0.055, 0.115], color: DARK });
    // antlers: a main beam sweeping out and forward, tines like drawn strokes
    const T = (p: P3[], r0: number, r1: number): void => { b.add(tube(p.map(([x, y, z]) => [s * x, y, z] as P3), (t) => lerp(r0, r1, t), 5, p.length * 3), { ...o, bone: 'head', color: LIGHT }); };
    T([[0.07, 0.10, -0.02], [0.22, 0.34, -0.20], [0.50, 0.62, -0.28], [0.72, 0.98, -0.10], [0.66, 1.32, 0.16]], 0.056, 0.008); T([[0.10, 0.18, -0.06], [0.17, 0.26, 0.18], [0.20, 0.46, 0.36]], 0.040, 0.006); T([[0.34, 0.46, -0.25], [0.38, 0.62, 0.02], [0.36, 0.90, 0.16]], 0.040, 0.006); T([[0.60, 0.76, -0.24], [0.52, 1.00, -0.18], [0.44, 1.26, -0.06]], 0.036, 0.006); T([[0.71, 0.94, -0.13], [0.92, 1.10, -0.12], [1.02, 1.34, -0.02]], 0.036, 0.006);
  });
  b.add(loft([{ y: -0.26, w: 0 }, { y: -0.16, w: 0.055 }, { y: -0.02, w: 0.08 }, { y: 0.06, w: 0 }], { seg: 7, sub: 1 }).rotateX(0.7), { ...o, bone: 'tail', color: LIGHT });
  for (const n of ['HL', 'HR', 'FL', 'FR']) {
    const f = n[0] === 'F', kz = f ? 0.02 : -0.10, h = f ? FY : HY, far = n[1] === 'R' ? GOLD : GOLD; b.add(loft(f ? [{ y: -KNEE - 0.05, w: 0, z: kz }, { y: -KNEE, w: 0.070, z: kz }, { y: -0.30, w: 0.095, z: 0.02 }, { y: 0.02, w: 0.15, f: 0.17 }, { y: 0.22, w: 0 }] : [{ y: -KNEE - 0.05, w: 0, z: kz }, { y: -KNEE, w: 0.068, z: kz }, { y: -0.34, w: 0.105, f: 0.12, z: 0.06 }, { y: -0.06, w: 0.17, f: 0.24, z: 0.03 }, { y: 0.24, w: 0 }], { seg: 9, sub: 1 }), { ...o, bone: 'u' + n, color: far });
    const L = h - KNEE; b.add(tube([[0, 0.03, 0], [0, -L * 0.5, 0.02], [0, -L + 0.13, 0.04], [0, -L + 0.07, 0.07]], (t) => 0.062 - 0.022 * t, 7, 5), { ...o, bone: 'l' + n, color: (p) => new THREE.Color(0, 0, Math.min(1, Math.max(0, -p.y / L))).getHex() }); b.add(loft([{ y: -L - 0.01, w: 0.066, f: 0.10, b: 0.05, z: 0.08 }, { y: -L + 0.10, w: 0.046, z: 0.055 }], { seg: 7, sub: 1, bot: true, top: true }), { ...o, bone: 'l' + n, color: DARK });
  }
  LOD.k = 1; return b.build({ ao: false });
}

const VS = /* glsl */`
${SKIN_GLSL}
attribute vec3 color; uniform vec2 uLife[${ROWS}]; varying vec3 vT, vN, vK; varying float vL, vH;
void main(){ mat4 m = figM(gl_InstanceID); vL = uLife[gl_InstanceID].x; vec4 p = m * vec4(position, 1.0); vT = position; vH = p.y; vK = color; vN = normalize((modelMatrix * instanceMatrix * vec4(mat3(m) * normal, 0.0)).xyz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * p; if (vL < 0.001) gl_Position = vec4(0.0, 0.0, 9.0, 1.0); }`;
const FS = /* glsl */`
uniform float uTime, uInvExp; uniform vec3 uCamF; varying vec3 vT, vN, vK; varying float vL, vH;
float ln(float x, float h){ float w = max(fwidth(x), 1e-4); return 1.0 - smoothstep(h - w * 0.5, h + w * 0.5, abs(x)); }
void main(){
  // it comes and goes as brush strokes from tail to nose, not as dust
  float cut = vT.z * 0.30 + 0.42 + 0.10 * sin(vT.y * 9.0 + vT.x * 5.0), e = vL * 1.5 - cut; if (e < 0.0) discard;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; float k = dot(N, normalize(vec3(-0.45, 0.80, 0.35))), w = max(fwidth(k), 0.02);
  vec3 deep = vec3(0.86, 0.36, 0.06), gold = vec3(1.0, 0.64, 0.16), pale = vec3(1.0, 0.92, 0.62), c = mix(deep, gold, smoothstep(-0.12 - w, -0.12 + w, k)); c = mix(c, pale, smoothstep(0.62 - w, 0.62 + w, k));
  // leaves along the flank, light running through them
  float run = step(0.55, fract(vT.z * 0.45 - uTime * 1.1)), u = vT.z * 3.4, s = fract(u) - 0.5, y = vT.y - 1.52 - 0.05 * sin(vT.z * 4.0), leaf = 1.0 - smoothstep(0.0, 0.02, abs(abs(y) - 0.075 - s * 0.05) - 0.040 * sqrt(max(0.0, 1.0 - 4.4 * s * s))), body = step(0.17, abs(vT.x)) * step(-0.80, vT.z) * step(vT.z, 0.72);
  c = mix(c, mix(pale, vec3(1.0), run), max(leaf, ln(y, 0.012)) * body);
  if (vK.r > 0.5) c = vec3(0.50, 0.17, 0.04); if (vK.g > 0.5) c = mix(vec3(1.0, 0.80, 0.36), vec3(1.0, 0.97, 0.80), smoothstep(-w, w, k)) * 1.12;
  // hooves leave the picture in stripes
  c = mix(c, pale * 1.25, smoothstep(0.10, 0.06, e) * step(vL, 0.98)); if (vH < 0.55 && fract(vH * 9.0 + uTime * 2.0) > vH * 1.4 + 0.42) discard;
  gl_FragColor = vec4(c * uInvExp * 0.95, 1.0);
}`;

const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mt = new THREE.Matrix4();
export class Stags {
  readonly group = new THREE.Group(); readonly rows = ROWS; readonly tris: number; private rig = new Rig(DEFS); private bt = new BoneTexture(DEFS.length, ROWS); private life = Array.from({ length: ROWS }, () => new THREE.Vector2()); private a: THREE.InstancedMesh; private ix: Record<string, number>;
  constructor() {
    const g = sculpt(); this.tris = g.userData.tris as number; this.ix = Object.fromEntries(this.rig.names.map((n, i) => [n, i]));
    this.a = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { tBones: { value: this.bt.tex }, uLife: { value: this.life }, uTime: U.uTime, uInvExp: FX.uInvExp }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }), ROWS); this.a.renderOrder = -20; this.a.frustumCulled = false; this.a.layers.set(LAYER.FX); this.a.name = 'stags'; this.group.add(this.a); this.group.visible = false;
  }
  /** life 0..1: drawn into the air / wiped away */
  put(row: number, x: number, y: number, z: number, yaw: number, size: number, phase: number, life: number, buck: number): void {
    const r = this.rig, B = this.ix, w = phase * TAU, s1 = Math.sin(w), c1 = Math.cos(w); this.life[row].x = life;
    r.set(B.body, v.set(0, 1.45 + 0.17 * Math.max(-0.4, Math.sin(w + 0.6)), 0), q.setFromEuler(e.set(-0.13 * c1 + buck * 0.12, 0, 0)));
    r.fk(B.neck, 0.20 + 0.15 * s1 + buck * 0.55, 0, 0); r.fk(B.head, -0.10 - 0.13 * s1 + buck * 0.35, 0, 0); r.fk(B.tail, 0.75 + 0.35 * c1, 0, 0);
    // a rotary gallop: hind pair, then front pair, then a moment with nothing on the ground
    this.leg('HL', 0, true, phase); this.leg('HR', 0.90, true, phase); this.leg('FL', 0.50, false, phase); this.leg('FR', 0.40, false, phase);
    this.bt.put(r, row); mt.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), sc.setScalar(size)); this.a.setMatrixAt(row, mt); this.a.instanceMatrix.needsUpdate = true;
  }
  private leg(n: string, off: number, hind: boolean, phase: number): void { const B = this.ix, p = (phase + off) % 1, st = p < 0.34, k = st ? p / 0.34 : (p - 0.34) / 0.66, amp = hind ? 0.86 : 0.80, sw = st ? lerp(-amp, amp, k) : lerp(amp, -amp, smooth(0, 1, k)), fold = st ? 0.10 : Math.sin(Math.min(1, k * 1.15) * Math.PI) * (hind ? 1.25 : 1.75); this.rig.fk(B['u' + n], sw - (hind ? fold * 0.25 : fold * 0.40) + 0.05, 0, 0); this.rig.fk(B['l' + n], (hind ? 0.16 : 0.0) + fold, 0, 0); }
  clear(row: number): void { this.life[row].x = 0; }
  sync(): void { this.group.visible = this.life.some((l) => l.x > 0.001); }
  dispose(): void { this.group.removeFromParent(); this.a.geometry.dispose(); (this.a.material as THREE.Material).dispose(); this.a.dispose(); this.bt.tex.dispose(); }
}
