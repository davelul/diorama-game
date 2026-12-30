/** Small living flames (Flint's crown, his arrow tips, the lampkeeper's lantern). One draw call per figure, FX layer. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';

const VS = /* glsl */`
uniform vec4 uF[4]; uniform vec4 uG[4]; varying vec2 vQ; varying vec2 vS;
void main(){
  vec4 f = uF[gl_InstanceID], g = uG[gl_InstanceID]; vec4 c = viewMatrix * modelMatrix * vec4(f.xyz, 1.0);
  vec3 up = (viewMatrix * vec4(g.z, 1.0, g.w, 0.0)).xyz; up.z *= 0.35; up = normalize(up); vec3 rt = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
  vQ = position.xy; vS = g.xy; float s = f.w * smoothstep(0.0, 0.12, g.x); c.xyz += (rt * position.x * 0.60 + up * (position.y - 0.16) * mix(1.0, 1.35, g.x)) * s; c.z += s * 0.35; gl_Position = projectionMatrix * c;
}`;
const FS = /* glsl */`
varying vec2 vQ; varying vec2 vS; uniform sampler2D tNoise; uniform float uTime, uInvExp;
void main(){
  float y = vQ.y, x = vQ.x, t = uTime * (0.9 + vS.x * 0.35) + vS.y; float a = texture2D(tNoise, vec2(x * 0.22 + vS.y, y * 0.42 - t * 0.85)).r, b = texture2D(tNoise, vec2(x * 0.55 - vS.y, y * 0.95 - t * 1.55)).g;
  x += (a - 0.5) * 1.5 * y * y + (b - 0.5) * 0.45 * y; float w = 0.72 * pow(max(y, 0.0), 0.42) * pow(max(1.0 - y, 0.0), 0.85) * 1.55 + 1e-3; float d = abs(x) / w + (b - 0.5) * 1.25 * (0.15 + y) + (a - 0.5) * 0.5;
  float body = 1.0 - smoothstep(0.62, 0.98, d), core = 1.0 - smoothstep(0.15, 0.72, d + y * 0.55), hot = 1.0 - smoothstep(0.0, 0.42, d + y * 1.2); if (body < 0.004) discard;
  vec3 c = mix(vec3(1.30, 0.20, 0.018), vec3(1.9, 0.72, 0.085), core); c = mix(c, vec3(2.3, 1.75, 0.78), hot); c += vec3(0.05, 0.14, 0.6) * smoothstep(0.22, 0.05, y) * body; float al = body * smoothstep(0.0, 0.07, y);
  gl_FragColor = vec4(c * al * uInvExp * (0.8 + 0.5 * vS.x), al * 0.55);
}`;
let quad: THREE.BufferGeometry | null = null;
export class Flames {
  readonly mesh: THREE.InstancedMesh; readonly f: THREE.Vector4[]; readonly g: THREE.Vector4[];
  constructor(readonly n: number) {
    if (!quad) { quad = new THREE.PlaneGeometry(2, 1, 1, 1); quad.translate(0, 0.5, 0); }
    this.f = Array.from({ length: 4 }, () => new THREE.Vector4()); this.g = Array.from({ length: 4 }, (_, i) => new THREE.Vector4(0, i * 3.7 + 0.31, 0, 0));
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uF: { value: this.f }, uG: { value: this.g }, tNoise: U.tNoise, uTime: U.uTime, uInvExp: FX.uInvExp }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.mesh = new THREE.InstancedMesh(quad, m, n); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, new THREE.Matrix4()); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 5;
  }
  /** p in the figure's pivot space; power 0..~1.4; lean = world-space drift */
  set(i: number, p: THREE.Vector3, size: number, power: number, lx = 0, lz = 0): void { this.f[i].set(p.x, p.y, p.z, size); const g = this.g[i]; g.x = power; g.z = lx; g.w = lz; }
  update(): void { let on = false; for (let i = 0; i < this.n; i++) if (this.g[i].x > 0.02) on = true; this.mesh.visible = on; }
  dispose(): void { (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
