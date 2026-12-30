/** The moon is paper on a brass arm. Its twin in the pond is not paper at all: it is worked out from where you stand and how the water lies. */
import * as THREE from 'three';
import type { Water } from '@/render/water';
import { LAYER, U } from '@/render/shared';
import { clamp01, lerp, smooth } from '@/core/math';
import { mat, tube } from '@/kit';

/** place at night and by day (waiting behind the garden wall) */
export const MOON = { r: 3.7, night: new THREE.Vector3(-13, 22, -13.5), day: new THREE.Vector3(-24.5, 2.2, -33.5), foot: new THREE.Vector3(-20, -6.4, -36) };
/** 0 parked … 1 risen */
export const moonRise = (day: number): number => smooth(0.5, 0.675, day) * (1 - smooth(0.945, 0.995, day));

/** face of the moon by unit disc coordinates: the seas, with a hare in them pounding rice, as everybody knows who has looked */
const FACE = /* glsl */`
float el(vec2 p, vec2 c, vec2 r, float a){ vec2 q = p - c; float s = sin(a), k = cos(a); q = vec2(k*q.x + s*q.y, -s*q.x + k*q.y)/r; return length(q) - 1.0; }
float hare(vec2 p){ float d = el(p, vec2(0.10, -0.02), vec2(0.30, 0.25), 0.35); d = min(d, el(p, vec2(0.30, -0.24), vec2(0.21, 0.19), 0.0)); d = min(d, el(p, vec2(-0.13, 0.25), vec2(0.17, 0.145), 0.2)); d = min(d, el(p, vec2(0.03, 0.55), vec2(0.065, 0.25), -0.30)); d = min(d, el(p, vec2(0.17, 0.46), vec2(0.06, 0.24), -0.72)); d = min(d, el(p, vec2(-0.20, -0.08), vec2(0.17, 0.055), -0.25)); d = min(d, el(p, vec2(-0.46, -0.30), vec2(0.17, 0.12), 0.0)); d = min(d, el(p, vec2(-0.45, -0.46), vec2(0.10, 0.12), 0.0)); return d; }
vec3 moonFace(vec2 p, sampler2D nz){ float r2 = dot(p, p), z = sqrt(max(0.0, 1.0 - r2)); vec2 q = p/(0.55 + 0.45*z); float n = texture(nz, q*0.17 + 0.31).r, f = texture(nz, q*0.52 + 0.13).g; float sea = smoothstep(0.16, -0.30, hare(p) + (n - 0.5)*0.55 + (f - 0.5)*0.35); float cr = smoothstep(0.55, 0.8, texture(nz, q*0.33).a); float k = 1.0 - 0.34*sea + 0.10*cr*(1.0 - sea) + (f - 0.5)*0.12; return mix(vec3(1.0, 0.93, 0.78), vec3(1.0, 0.97, 0.90), z)*k*mix(0.72, 1.0, pow(z, 0.45)); }
`;
export class Moon {
  readonly group = new THREE.Group(); private ball: THREE.Mesh; private rod: THREE.Mesh; private pool: THREE.Mesh; readonly pos = new THREE.Vector3(); private u = { uLit: { value: 0 }, uMoon: { value: new THREE.Vector4() }, uGain: { value: 0 }, tNz: U.tNoise };
  constructor(water: Water, bridge: { x: number; z: number; len: number; y: number; rise: number }) {
    this.group.name = 'moon';
    const m = new THREE.ShaderMaterial({ name: 'papermoon', uniforms: { ...this.u, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid }, vertexShader: /* glsl */`varying vec3 vN, vV; varying vec2 vP; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vN = normalize(mat3(modelMatrix)*normal); vV = cameraPosition - w.xyz; vP = position.xy; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`uniform float uLit; uniform vec3 uSunDir, uSunColor, uSkyMid; uniform sampler2D tNz; varying vec3 vN, vV; varying vec2 vP; ${FACE}
        void main(){ vec3 N = normalize(vN), V = normalize(vV); vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), V)), Y = cross(V, X); vec2 p = vec2(dot(N, X), dot(N, Y)); vec3 f = moonFace(p, tNz);
          // paper over hoops: thin shadow lines, a seam, the lamp sits a little low
          float h = vP.y*2.6, hoop = abs(fract(h) - 0.5)*2.0, w = fwidth(h)*2.0; float rib = 1.0 - 0.16*smoothstep(0.86 - w, 0.98, hoop)*(1.0 - smoothstep(0.25, 0.7, w)); float puff = 0.94 + 0.06*cos(fract(h)*6.2832);
          vec3 paper = vec3(0.86, 0.83, 0.76)*f*rib; vec3 day = paper*(uSunColor*(max(dot(N, uSunDir), 0.0)*0.8 + 0.12)/3.14159 + uSkyMid*(0.35 + 0.25*N.y)); gl_FragColor = vec4(mix(day, pow(f, vec3(1.7))*vec3(1.0, 0.955, 0.85)*rib*puff*1.3, uLit), 1.0); }` });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); this.ball.scale.setScalar(MOON.r); this.ball.name = 'papermoon';
    this.rod = new THREE.Mesh(tube([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], 0.085, { around: 10 }).toBuffer(), mat('brass', {})); this.rod.castShadow = false;
    const cap = new THREE.Mesh(tube([[0, 0, 0], [0, 0, -0.12]], 0.42, { around: 20 }).toBuffer(), mat('brass', {})); cap.position.z = -1.0; cap.scale.setScalar(1 / MOON.r); this.ball.add(cap);
    // the reflection
    const top = (water.group.children[0] as THREE.Mesh).geometry; const p = new THREE.ShaderMaterial({ name: 'moonpool', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...this.u, tWater: U.tWater, uCausticsRect: U.uCausticsRect, uTime: U.uTime, uWind: U.uWind, uBr: { value: new THREE.Vector4(bridge.x, bridge.z, bridge.len / 2, bridge.rise) }, uBy: { value: bridge.y }, uWy: U.uWaterY },
      vertexShader: /* glsl */`uniform sampler2D tWater; uniform vec4 uCausticsRect; uniform float uWy; varying vec3 vW; void main(){ vec3 q = (modelMatrix*vec4(position, 1.0)).xyz; float h = textureLod(tWater, (q.xz - uCausticsRect.xy)/uCausticsRect.zw, 0.0).r; q.y = abs(h - uWy) < 1.0 ? h : uWy; vW = q; vec4 v = viewMatrix*vec4(q, 1.0); v.xyz *= 0.9993; gl_Position = projectionMatrix*v; }`,
      fragmentShader: /* glsl */`uniform sampler2D tWater, tNz; uniform vec4 uCausticsRect, uMoon, uBr, uWind; uniform float uGain, uTime, uBy; varying vec3 vW; ${FACE}
        float H(vec2 p){ return textureLod(tWater, (p - uCausticsRect.xy)/uCausticsRect.zw, 0.0).r; }
        void main(){ vec2 p = vW.xz; vec4 w0 = texture(tWater, (p - uCausticsRect.xy)/uCausticsRect.zw); if (w0.g < 0.02) discard; const float e = 0.22; vec2 s = vec2(H(p + vec2(e, 0.0)) - H(p - vec2(e, 0.0)), H(p + vec2(0.0, e)) - H(p - vec2(0.0, e)))/(2.0*e);
          float t = uTime; vec4 a = texture(tNz, p*0.075 + t*vec2(0.011, 0.007)), b = texture(tNz, p*0.19 - t*vec2(0.017, -0.013)), c = texture(tNz, p*0.47 + t*vec2(-0.03, 0.022)); s = s*0.10/(1.0 + 8.0*length(s)); s += (a.rg - 0.5)*0.016 + (b.rg - 0.5)*0.010 + (c.gr - 0.5)*0.004;
          vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), V = normalize(vW - cameraPosition), R = reflect(V, N); if (R.y < 0.02) discard; vec3 d = uMoon.xyz - vW; float L = length(d); d /= L; vec3 X = normalize(cross(d, vec3(0.0, 1.0, 0.0))), Y = cross(X, d); float k = dot(R, d); if (k < 0.2) discard; vec2 q = vec2(dot(R, X), dot(R, Y))/k*L/uMoon.w; float r = length(q);
          float disc = smoothstep(1.06, 0.90, r), halo = exp(-max(r - 1.0, 0.0)*2.6)*0.11*(1.0 - disc);
          // the bridge stands in front of it from some places
          float tb = (uBr.y - vW.z)/R.z; if (tb > 0.0) { vec2 h = vec2(vW.x + R.x*tb - uBr.x, vW.y + R.y*tb); float dk = uBy + uBr.w*max(0.0, 1.0 - (h.x*h.x)/(uBr.z*uBr.z)); if (abs(h.x) < uBr.z) { float o = smoothstep(dk - 0.62, dk - 0.5, h.y)*smoothstep(dk + 0.22, dk + 0.1, h.y); o = max(o, smoothstep(0.09, 0.05, abs(h.y - dk - 0.79))); disc *= 1.0 - 0.94*o; } }
          vec3 col = pow(moonFace(clamp(q, -1.0, 1.0), tNz), vec3(2.0))*vec3(1.0, 0.95, 0.84)*disc*0.40 + vec3(0.72, 0.80, 1.0)*halo*0.7; float sh = smoothstep(0.02, 0.2, w0.g); gl_FragColor = vec4(col*uGain*sh, 1.0); }` });
    this.pool = new THREE.Mesh(top, p); this.pool.layers.set(LAYER.FX); this.pool.renderOrder = -5; this.pool.name = 'moonpool'; this.pool.frustumCulled = false; this.pool.position.copy((water.group.children[0] as THREE.Mesh).position); this.group.add(this.ball, this.rod, this.pool); this.update(0, 0);
  }
  private warm = 3; private a = new THREE.Vector3(); private q = new THREE.Vector3(0, 1, 0);
  update(day: number, t: number, flare = 0): void {
    const k = moonRise(day), s = Math.sin(k * Math.PI * 0.5); this.pos.lerpVectors(MOON.day, MOON.night, k); this.pos.y = lerp(MOON.day.y, MOON.night.y, s) + 0.12 * Math.sin(t * 0.4) * k; this.pos.x += Math.sin(k * Math.PI) * -3; this.ball.position.copy(this.pos); this.ball.rotation.set(0, 0.35 + 0.05 * Math.sin(t * 0.3), 0.02 * Math.sin(t * 0.5));
    this.a.copy(this.pos).sub(MOON.foot); this.a.z -= MOON.r * 0.9; const L = this.a.length(); this.rod.position.copy(MOON.foot); this.rod.quaternion.setFromUnitVectors(this.q, this.a.multiplyScalar(1 / L)); this.rod.scale.set(1, L, 1);
    this.u.uLit.value = clamp01(k * 1.25 + 0.0); this.u.uMoon.value.set(this.pos.x, this.pos.y, this.pos.z, MOON.r); this.u.uGain.value = smooth(0.6, 1, k) * (1 + 0.25 * flare); this.pool.visible = k > 0.55 || this.warm-- > 0;
  }
  dispose(): void { this.ball.geometry.dispose(); (this.ball.material as THREE.Material).dispose(); this.rod.geometry.dispose(); (this.pool.material as THREE.Material).dispose(); }
}
