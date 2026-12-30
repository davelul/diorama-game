/** Sparks and the ring of dust that eleven tonnes make. Fixed pools, one draw call each, nothing allocated while they fly. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U, setLayer } from '@/render/shared';

const SLOTS = 4;
export class Sparks {
  readonly object: THREE.Mesh; private mat: THREE.ShaderMaterial; private at: THREE.Vector4[]; private pw: THREE.Vector4[]; private i = 0; private g: THREE.InstancedBufferGeometry;
  constructor(engine: Engine, per = 130) {
    const n = Math.round(per * Math.max(0.4, engine.quality.particles)); const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n * SLOTS; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 80);
    this.at = Array.from({ length: SLOTS }, () => new THREE.Vector4(0, -50, 0, -99)); this.pw = Array.from({ length: SLOTS }, () => new THREE.Vector4(1, 0, 0, 0));
    this.mat = new THREE.ShaderMaterial({ name: 'forge-sparks', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uTime: U.uTime, uAt: { value: this.at }, uPw: { value: this.pw } },
      vertexShader: /* glsl */`uniform vec4 uAt[${SLOTS}], uPw[${SLOTS}]; uniform float uTime; varying vec2 q; varying vec3 vC;
        vec4 h4(float n){ vec4 p = fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)); p += dot(p, p.wzxy + 33.33); return fract((p.xxyz + p.yzzw)*p.zywx); }
        void main(){ int s = gl_InstanceID % ${SLOTS}; vec4 A = uAt[s], P = uPw[s]; float t = uTime - A.w; vec4 r = h4(float(gl_InstanceID)*1.713 + fract(A.w)*91.0), r2 = h4(float(gl_InstanceID)*3.31 + 7.0 + fract(A.w)*53.0); float life = mix(0.35, 1.7, r.x*r.x)*mix(0.45, 1.0, P.x);
          if (t < 0.0 || t > life || r2.w > 0.15 + 0.85*P.x) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float a = r.y*6.2832; float sp = mix(2.0, 11.5, r.z*r.z)*mix(0.4, 1.0, P.x); vec3 v = vec3(cos(a)*sp, mix(0.6, 7.2, r.w*r.w)*mix(0.45, 1.0, P.x), sin(a)*sp*0.85 + 1.2); float dr = 0.9; float e = (1.0 - exp(-dr*t))/dr;
          vec3 p = A.xyz + vec3(cos(a), 0.0, sin(a))*vec3(1.15, 0.0, 0.7) + v*e - vec3(0.0, 4.9*t*t, 0.0); vec3 w = v*exp(-dr*t) - vec3(0.0, 9.8*t, 0.0); float fl = P.y + 0.06; if (p.y < fl){ p.y = fl + abs(sin(t*9.0 + r.y*20.0))*0.18*(1.0 - t/life); w.y = 0.0; w *= 0.3; }
          vec4 m = viewMatrix*vec4(p, 1.0); vec3 vw = (viewMatrix*vec4(w, 0.0)).xyz; vec2 d = length(vw.xy) > 0.05 ? normalize(vw.xy) : vec2(0.0, 1.0); float size = 0.030 + 0.034*r2.x; float st = 1.0 + min(7.0, length(vw.xy)*0.55); m.xy += (d*position.y*st + vec2(d.y, -d.x)*position.x)*size;
          gl_Position = projectionMatrix*m; q = position.xy; float k = 1.0 - t/life; vC = mix(vec3(3.0, 0.35, 0.03), vec3(16.0, 9.5, 3.6), k*k)*smoothstep(0.0, 0.2, k)*(0.7 + 0.6*r2.y); }`,
      fragmentShader: 'varying vec2 q; varying vec3 vC; void main(){ float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(vC*(1.0 - r)*(1.0 - r), 0.0); }' });
    this.object = new THREE.Mesh(g, this.mat); this.object.frustumCulled = false; this.object.userData.noFit = true; setLayer(this.object, LAYER.FX);
  }
  /** power 0..1, floor = height the sparks bounce on */
  burst(x: number, y: number, z: number, power: number, floor: number): void { this.at[this.i].set(x, y, z, U.uTime.value); this.pw[this.i].set(power, floor, 0, 0); this.i = (this.i + 1) % SLOTS; }
  dispose(): void { this.g.dispose(); this.mat.dispose(); }
}

/** Dust leaving the anvil in a ring, close to the ground, lit by whatever is there. */
export class DustRing {
  readonly object: THREE.Mesh; private mat: THREE.ShaderMaterial; private g: THREE.InstancedBufferGeometry; private uT = { value: -99 }; private uP = { value: 1 };
  constructor(engine: Engine, at: [number, number, number], radius: number, n = 110) {
    const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = Math.round(n * Math.max(0.5, engine.quality.particles));
    this.mat = new THREE.ShaderMaterial({ name: 'forge-dust', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uT: this.uT, uP: this.uP, uAt: { value: new THREE.Vector3(...at) }, uR: { value: radius }, uN: { value: g.instanceCount }, tNoise: U.tNoise, uSky: U.uSkyMid },
      vertexShader: /* glsl */`uniform vec3 uAt; uniform float uTime, uT, uR, uN; varying vec2 q; varying float vK, vS; void main(){ float t = uTime - uT, id = float(gl_InstanceID); if (t > 2.6 || t < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 r = fract(sin(vec3(id, id + 17.0, id + 41.0)*12.9898)*43758.5453); float a = (id + r.x)/uN*6.2832; float R = 1.4 + (uR - 1.4)*(1.0 - exp(-t*3.4))*(0.72 + 0.38*r.y);
        vec3 p = uAt + vec3(cos(a)*R, 0.22 + 0.55*t*r.z, sin(a)*R*0.9); vec4 m = viewMatrix*vec4(p, 1.0); float s = (0.35 + 0.65*r.z)*(0.5 + 1.0*(1.0 - exp(-t*2.2))); m.xy += position.xy*vec2(1.25, 0.85)*s; m.z += 0.3; gl_Position = projectionMatrix*m; q = position.xy; vK = t/2.6; vS = r.y*7.0; }`,
      fragmentShader: /* glsl */`uniform sampler2D tNoise; uniform vec3 uSky; uniform float uP; varying vec2 q; varying float vK, vS; void main(){ float r = dot(q, q); if (r > 1.0) discard; float n = texture2D(tNoise, q*0.09 + vS*0.37 + vK*0.05).r; float a = (1.0 - r)*(1.0 - r)*smoothstep(0.2, 0.75, n + 0.25)*smoothstep(1.0, 0.25, vK)*smoothstep(0.0, 0.06, vK)*0.17*uP; vec3 c = mix(vec3(0.9, 0.42, 0.20), uSky*0.9 + vec3(0.16, 0.11, 0.09), smoothstep(0.0, 0.3, vK)); gl_FragColor = vec4(c*a, a); }` });
    this.object = new THREE.Mesh(g, this.mat); this.object.frustumCulled = false; this.object.userData.noFit = true; setLayer(this.object, LAYER.FX);
  }
  go(power = 1): void { this.uT.value = U.uTime.value; this.uP.value = power; }
  dispose(): void { this.g.dispose(); this.mat.dispose(); }
}
