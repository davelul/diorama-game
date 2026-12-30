/** Light that is alive: the Lamp behind the round window, and the paper lanterns that go up when somebody lights the big one. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { clamp01, lerp, smooth } from '@/core/math';
import { MARUMADO } from './teahouse';
import { HOUSE, LAMP } from './land';

/** The Lamp is seen as people see lamps: as a glow on paper, with a flame's shadow-less heart that leans when it is hurt */
export class RoundWindow {
  readonly mesh: THREE.Mesh; private u = { uHp: { value: 1 }, uHit: { value: 9 }, uTime: U.uTime, tNz: U.tNoise, uNight: U.uNight }; private light; private hp = 1; private age = 99;
  constructor(engine: Engine) {
    const m = new THREE.ShaderMaterial({ name: 'marumado', uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
      fragmentShader: /* glsl */`uniform float uHp, uHit, uTime, uNight; uniform sampler2D tNz; varying vec2 vP; void main(){ float t = uTime, low = 1.0 - uHp; float fl = texture(tNz, vec2(t*0.11, 0.37)).r - 0.5, fl2 = texture(tNz, vec2(t*0.37, 0.71)).r - 0.5; float jit = exp(-uHit*3.0); vec2 c = vec2(0.10*fl*(0.5 + low) + 0.13*jit*sin(t*31.0), -0.16);
        vec2 q = vP - c; float h = 0.50*mix(0.55, 1.0, uHp)*(1.0 + 0.25*fl2); q.x += 0.10*fl*(q.y + 0.2)*(1.0 + low*2.0); float y = (q.y + 0.18)/h; float w = 0.155*sqrt(clamp(y, 0.0, 1.0))*(1.0 - smoothstep(0.25, 1.05, y))*1.75 + 0.001; float body = smoothstep(1.0, 0.25, abs(q.x)/w)*step(0.0, y)*step(y, 1.05);
        float glow = exp(-dot(q, q)*mix(4.2, 1.9, uHp)); float fib = texture(tNz, vP*vec2(0.9, 0.35)).g; vec3 warm = mix(vec3(1.0, 0.30, 0.07), vec3(1.0, 0.63, 0.27), uHp); float k = (0.55 + 1.15*glow)*(1.0 + 0.16*fl + 0.10*fl2*(1.0 + low*2.0))*mix(0.45, 1.0, uHp); vec3 col = warm*k*(0.90 + 0.2*fib)*mix(1.15, 1.45, uNight); col += vec3(1.0, 0.82, 0.5)*body*2.2*mix(0.7, 1.0, uHp); col = mix(col, vec3(1.0, 0.25, 0.12)*1.6, jit*0.4); gl_FragColor = vec4(col, 1.0); }` });
    this.mesh = new THREE.Mesh(new THREE.CircleGeometry(MARUMADO.r + 0.05, 48), m); this.mesh.position.set(HOUSE.x + MARUMADO.x, HOUSE.y - 0.04 + MARUMADO.y, HOUSE.z + MARUMADO.z - 0.1); this.mesh.name = 'lampwindow';
    this.light = engine.lights.add({ x: LAMP.x, y: LAMP.y, z: LAMP.z + 0.9, color: '#ffa850', intensity: 26, radius: 9, night: 0, flicker: 0.25, priority: 5 });
  }
  onLamp(hp: number, age: number): void { this.hp = hp; this.age = age; }
  update(dt: number, night: number, flare: number): void { this.age += dt; this.u.uHp.value += (this.hp - this.u.uHp.value) * Math.min(1, dt * 4); this.u.uHit.value = this.age; this.light.intensity = 26 * lerp(0.35, 1, this.hp) * lerp(0.55, 1, night) * (1 + 0.6 * flare + 0.8 * Math.exp(-this.age * 4)); }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

const LIFE = 13;
/** Tōrō: folded paper lanterns with a flame in them. They leave the ground in a slow crowd and are gone above the frame. */
export class SkyLanterns {
  readonly mesh: THREE.InstancedMesh; private u = { uAge: { value: LIFE - 0.02 }, uTime: U.uTime, uWind: U.uWind, tNz: U.tNoise }; private lights: { l: ReturnType<Engine['lights']['add']>; p: THREE.Vector4 }[] = [];
  constructor(engine: Engine, places: [number, number, number][], count: number) {
    const g = new THREE.CylinderGeometry(0.19, 0.145, 0.46, 12, 5, true).toNonIndexed(); const cap = new THREE.SphereGeometry(0.19, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1).translate(0, 0.23, 0).toNonIndexed(); const join = (n: string, k: number): THREE.Float32BufferAttribute => { const a = g.getAttribute(n).array, c = cap.getAttribute(n).array, o = new Float32Array(a.length + c.length); o.set(a); o.set(c, a.length); return new THREE.Float32BufferAttribute(o, k); };
    const q = new THREE.BufferGeometry(); q.setAttribute('position', join('position', 3)); q.setAttribute('normal', join('normal', 3)); const R = new Rng('toro'), at = new Float32Array(count * 4), ex = new Float32Array(count * 4); for (let i = 0; i < count; i++) { const [x, y, z] = places[i % places.length]; at.set([x + R.range(-1.3, 1.3), y, z + R.range(-1.0, 1.0), R.next()], i * 4); ex.set([R.range(0, 2.6), R.range(0.85, 1.35), R.range(0.8, 1.25), R.next() * 6.28], i * 4); } q.setAttribute('aT', new THREE.InstancedBufferAttribute(at, 4)); q.setAttribute('aX', new THREE.InstancedBufferAttribute(ex, 4)); g.dispose(); cap.dispose();
    const m = new THREE.ShaderMaterial({ name: 'toro', side: THREE.DoubleSide, uniforms: this.u, vertexShader: /* glsl */`attribute vec4 aT, aX; uniform float uAge, uTime; uniform vec4 uWind; varying vec3 vL, vN, vV; varying float vA; void main(){ float a = uAge - aX.x; float on = smoothstep(0.0, 0.5, a)*(1.0 - smoothstep(${(LIFE - 3).toFixed(1)}, ${LIFE.toFixed(1)}, uAge)); float up = max(a - 0.35, 0.0); float h = (0.62*up + 0.055*up*up)*aX.y; float s = aX.z*on; vec3 p = position*s; float tl = 0.12*sin(uTime*1.1 + aX.w); p.x += p.y*tl; float c = cos(aX.w + up*0.2), k = sin(aX.w + up*0.2); p.xz = mat2(c, -k, k, c)*p.xz; vec3 w = aT.xyz + p + vec3(uWind.x*up*0.32 + 0.35*sin(up*0.6 + aX.w)*min(up, 1.5), h, uWind.y*up*0.32 + 0.3*cos(up*0.5 + aX.w*2.0)*min(up, 1.5)); vL = position; vN = normal; vA = on*smoothstep(0.0, 1.2, a); vec4 v = viewMatrix*vec4(w, 1.0); vV = v.xyz; gl_Position = projectionMatrix*v; }`,
      fragmentShader: /* glsl */`uniform sampler2D tNz; uniform float uTime; varying vec3 vL, vN, vV; varying float vA; void main(){ if (vA < 0.01) discard; float y = (vL.y + 0.23)/0.54; float glow = mix(1.5, 0.45, smoothstep(0.0, 1.0, y)) + 0.7*exp(-pow((y - 0.18)*4.5, 2.0)); float rib = 1.0 - 0.22*smoothstep(0.86, 1.0, abs(fract(atan(vL.x, vL.z)*0.955 + 0.5) - 0.5)*2.0); float fib = texture(tNz, vec2(atan(vL.x, vL.z)*0.2, vL.y*0.6)).g; vec3 c = mix(vec3(1.0, 0.36, 0.09), vec3(1.0, 0.70, 0.34), clamp(glow*0.6, 0.0, 1.0)); gl_FragColor = vec4(c*glow*rib*(0.85 + 0.3*fib)*vA*1.5, 1.0); }` });
    this.mesh = new THREE.InstancedMesh(q, m, count); const I4 = new THREE.Matrix4(); for (let i = 0; i < count; i++) this.mesh.setMatrixAt(i, I4); this.mesh.frustumCulled = false; this.mesh.name = 'toro';   // seen (burnt out) for one frame, so that the first real flight does not have to wait for its shader
    for (let i = 0; i < 3; i++) { const p = new THREE.Vector4(at[i * 28], at[i * 28 + 1], at[i * 28 + 2], ex[i * 28 + 1]); this.lights.push({ p, l: engine.lights.add({ x: p.x, y: p.y, z: p.z, color: '#ff9c48', intensity: 0, radius: 7, night: 0, flicker: 0.1, priority: 3 }) }); }
  }
  fire(): void { this.u.uAge.value = 0; this.mesh.visible = true; }
  update(dt: number, night: number): void {
    if (!this.mesh.visible) return; const a = (this.u.uAge.value += dt); if (a > LIFE) { this.mesh.visible = false; for (const { l } of this.lights) l.intensity = 0; return; }
    for (const { l, p } of this.lights) { const up = Math.max(0, a - 1.2); l.pos.set(p.x, p.y + (0.62 * up + 0.055 * up * up) * p.w, p.z); l.intensity = 16 * smooth(0, 1.2, a) * clamp01(1 - (a - 6) / 5) * lerp(0.35, 1, night); }
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
