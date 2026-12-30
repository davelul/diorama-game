/** Things that burn, blink and roll: the Midsummer fire, fireflies over the long grass, and the bales when they come loose. Motion on the graphics card, nothing allocated per frame. */
import * as THREE from 'three';
import { Batch, type Built } from '@/kit';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { PUFF_GLSL } from '@/render/water/puffs';
import { Rng } from '@/core/rng';
import { clamp, smooth } from '@/core/math';
import { Motes } from '@/render/water';
import { HALF, POLE, TRAILS, ground, height, shoreZ } from './land';
import { bale, heap } from './props';

const PRE = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const quads = (n: number): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };
const fx = (g: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = name; o.userData.noFit = o.userData.noContact = true; return o; };

/** Seven flat tongues in three colours, a warm ring on the night around them, and sparks. */
export function bonfire(engine: Engine, x: number, z: number, size: number): THREE.Group {
  const G = new THREE.Group(), n = 7, g = quads(n + 1), a = new Float32Array((n + 1) * 4), R = new Rng('fire'), y = ground(x, z); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + 2, z), 7 * size);
  a.set([0, 0.9, 0, 9], 0); for (let i = 0; i < n; i++) { const an = (i / n) * 6.283, r = i ? 0.7 : 0; a.set([Math.sin(an) * r, 0.25 + (i ? R.range(0, 0.3) : 0.5), Math.cos(an) * r, i ? R.range(0.62, 0.9) : 1.25], (i + 1) * 4); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4));
  const m = new THREE.ShaderMaterial({ ...PRE, name: 'bonfire', uniforms: { uTime: U.uTime, uNight: U.uNight, tN: U.tNoise, uAt: { value: new THREE.Vector4(x, y, z, size) }, uWind: U.uWind },
    vertexShader: 'attribute vec4 aO; uniform vec4 uAt, uWind; varying vec2 vP; varying vec2 vI; void main(){ vP = position.xy; vI = vec2(aO.w, aO.x*3.0 + aO.z*7.0); vec4 mv = viewMatrix*vec4(uAt.xyz + aO.xyz*uAt.w, 1.0); if (aO.w > 5.0) { mv.xy += position.xy*5.4*uAt.w; mv.z += 4.4*uAt.w; } else { mv.xy += vec2(position.x*0.95, position.y*1.7 + 1.15)*aO.w*uAt.w; mv.z += 1.2; } gl_Position = projectionMatrix*mv; }',
    fragmentShader: /* glsl */`uniform float uTime, uNight; uniform sampler2D tN; varying vec2 vP, vI;
      float tongue(vec2 q, float w){ float t = clamp(q.y, 0.0, 1.0), wd = w*pow(t, 0.42)*pow(1.0 - t, 0.85)*2.0, e = fwidth(q.x) + 0.004; return smoothstep(wd + e, wd - e, abs(q.x))*step(0.0, q.y)*step(q.y, 1.0); }
      void main(){ if (vI.x > 5.0) { float r = length(vP), e = fwidth(r)*1.5, b = 1.0 + 0.025*sin(uTime*2.7), h1 = smoothstep(0.46*b + e, 0.46*b - e, r), h2 = smoothstep(0.78*b + e, 0.78*b - e, r); gl_FragColor = vec4(vec3(1.0, 0.46, 0.14)*(h1*0.12 + h2*0.055)*(0.2 + 0.8*uNight), 0.0); return; }
        float s = vI.y; vec2 p = vec2(vP.x, vP.y*0.5 + 0.5); float w = texture2D(tN, vec2(p.x*0.11 + s*0.13, p.y*0.22 - uTime*0.42 - s)).r - 0.5, w2 = texture2D(tN, vec2(p.x*0.3 + s*0.31, p.y*0.5 - uTime*0.9)).r - 0.5; vec2 q = p; q.x += (w*1.15 + w2*0.5)*p.y; float H = 0.80 + 0.2*sin(uTime*(5.0 + fract(s)*3.0) + s*4.0)*0.8; q.y /= H;
        float f0 = tongue(q, 0.46), f1 = tongue(q*vec2(1.0, 1.32), 0.30), f2 = tongue(q*vec2(1.0, 1.95), 0.17); if (f0 < 0.02) discard; vec3 c = mix(mix(vec3(2.3, 0.50, 0.12), vec3(3.4, 1.55, 0.26), f1), vec3(4.4, 3.5, 1.7), f2); gl_FragColor = vec4(c*f0, f0); }` });
  const f = fx(g, m, 'bonfire'); f.frustumCulled = true; f.renderOrder = 3; G.add(f); const e = new Motes(engine, { kind: 'embers', count: 60, from: [x, y + 2.4 * size, z], jitter: 0.8 * size, vel: [0.1, 2.0, 0], spread: 0.7, life: 3.6, size: 0.085 }); e.object.userData.noContact = true; G.add(e.object); return G;
}

/** Fireflies over the long grass at the rim, where there is somebody to signal to. They stay away from the middle: there enough things blink already. */
export function fireflies(count: number): THREE.Mesh {
  const R = new Rng('fireflies'), a = new Float32Array(count * 4); let n = 0; for (let guard = 0; n < count && guard < count * 40; guard++) { const x = R.range(-HALF + 1.5, HALF - 1.5), z = R.range(-HALF + 1.5, HALF - 1.5), d = Math.hypot(x - POLE.x, z - POLE.z); if (d < 23 || z > shoreZ(x) + 1 || 0.5 + 0.5 * Math.sin(x * 0.16 + 2) * Math.cos(z * 0.19 + x * 0.05) < R.next() * 0.9) continue; if (TRAILS.some((t) => t.pts.some(([u, v]) => Math.hypot(u - x, v - z) < 1.2))) continue; a.set([x, ground(x, z) + R.range(0.7, 2.2), z, R.next()], n++ * 4); }
  const g = quads(n); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4));
  const m = new THREE.ShaderMaterial({ ...PRE, name: 'fireflies', uniforms: { uTime: U.uTime, uNight: U.uNight }, vertexShader: /* glsl */`attribute vec4 aO; uniform float uTime, uNight; varying vec2 vP; varying float vK; void main(){ float r = aO.w, t = uTime*(0.35 + r*0.25) + r*61.0; vec3 c = aO.xyz + vec3(sin(t*1.1) + 0.5*sin(t*2.3 + 1.0), 0.45*sin(t*1.7 + r*9.0), cos(t*0.9 + 2.0) + 0.5*cos(t*2.1))*0.9; float b = sin(uTime*(0.9 + r*0.7) + r*40.0); vK = smoothstep(0.1, 0.55, b)*smoothstep(0.55, 0.9, uNight); vP = position.xy; if (vK < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 mv = viewMatrix*vec4(c, 1.0); mv.xy += position.xy*0.42; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: 'varying vec2 vP; varying float vK; void main(){ float d = length(vP), e = fwidth(d)*1.2, a = smoothstep(0.24 + e, 0.24 - e, d), h = smoothstep(0.95, 0.2, d); gl_FragColor = vec4((vec3(2.4, 2.5, 0.9)*a + vec3(0.62, 0.72, 0.16)*h*h*0.5)*vK, 0.0); }' });
  return fx(g, m, 'fireflies');
}

const STRAW = 170, DUST = 26, LANES = 3;
interface Lane { t: number; dur: number; x: number; z: number; dir: number; len: number; ys: Float32Array; ball: THREE.Object3D; pile: THREE.Object3D; straw: THREE.Mesh; dust: THREE.Mesh; u: { uAge: { value: number }; uDur: { value: number }; uAt: { value: THREE.Vector4 }; uY: { value: Float32Array } }; spin: number; hop: number }
/** The arena's trick: a bale comes down a lane, straw off its back, and at the bottom it remembers that it is only hay. */
export class Rolling {
  readonly group = new THREE.Group(); private built: Built; private lanes: Lane[] = []; private axle = new THREE.Quaternion(); private turn = new THREE.Quaternion(); private Y = new THREE.Vector3(0, 1, 0); private X = new THREE.Vector3(1, 0, 0);
  constructor(engine: Engine) {
    const b = new Batch({ seed: 'rolling', ground: null }); for (let i = 0; i < LANES; i++) { b.node('ball' + i, [0, -60, 0], 0, (n) => bale(n, 1.3, 2.7)); b.node('pile' + i, [0, -60, 0], 0, (n) => heap(n, 1.7, 0.95)); } this.built = b.build(); this.built.group.traverse((o) => { o.userData.noContact = true; }); this.group.add(this.built.group); const R = new Rng('straw');
    for (let i = 0; i < LANES; i++) {
      const u = { uAge: { value: 99 }, uDur: { value: 3 }, uAt: { value: new THREE.Vector4() }, uY: { value: new Float32Array(9) } }, uniforms = { ...CEL_UNIFORMS, ...u, uTime: U.uTime, uResolution: U.uResolution };
      const pars = 'uniform float uAge, uDur; uniform vec4 uAt; uniform float uY[9]; attribute vec4 aO, aV; float hAt(float k){ float f = clamp(k, 0.0, 0.9999)*8.0; int i = int(f); return mix(uY[i], uY[i + 1], fract(f)); } vec3 on(float k, float s){ vec2 d = vec2(sin(uAt.z), cos(uAt.z)); return vec3(uAt.x + d.x*uAt.w*k + d.y*s, hAt(k), uAt.y + d.y*uAt.w*k - d.x*s); }';
      const fill = (n: number): THREE.InstancedBufferGeometry => { const g = quads(n), a = new Float32Array(n * 4), v = new Float32Array(n * 4); for (let k = 0; k < n; k++) { const last = k > n * 0.66, q = last ? 0.985 : k / (n * 0.66); a.set([q, R.range(-1, 1), R.next(), R.next()], k * 4); const an = R.range(0, 6.283), s = last ? R.range(1.5, 5) : R.range(0.4, 2); v.set([Math.sin(an) * s, R.range(1.5, last ? 5.5 : 3.6), Math.cos(an) * s, R.range(0.7, 1.3)], k * 4); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aV', new THREE.InstancedBufferAttribute(v, 4)); return g; };
      const straw = fx(fill(Math.round(STRAW * Math.max(0.4, Math.min(1, engine.quality.particles)))), new THREE.ShaderMaterial({ side: THREE.DoubleSide, name: 'loose-straw', uniforms, vertexShader: /* glsl */`${pars} varying float vL, vS; void main(){ float T = uAge - aO.x*uDur - aO.w*0.12, life = 1.6 + aO.z*1.2; if (T < 0.0 || T > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 c = on(aO.x, aO.y*1.2); float y = 1.1 + aO.z + aV.y*T - 5.5*T*T; float down = step(y, 0.06); float e = min(T, (aV.y + sqrt(aV.y*aV.y + 22.0*(1.05 + aO.z)))/11.0); c += vec3(aV.x*e, max(y, 0.06), aV.z*e);
        float an = aO.w*50.0 + e*(6.0 + aO.z*8.0), sh = smoothstep(life, life - 0.35, T); vec3 ax = normalize(vec3(sin(aO.z*40.0), 0.35*(1.0 - down)*sin(an), cos(aO.z*40.0))), up = normalize(cross(ax, vec3(sin(an)*(1.0 - down), 0.2 + down, cos(an)*(1.0 - down)))); vec3 p = c + ax*position.x*0.36*aV.w*sh + up*position.y*0.05*sh; vL = 0.75 + 0.25*sin(an); vS = aO.z; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
        fragmentShader: `${CEL_GLSL} varying float vL, vS; void main(){ gl_FragColor = vec4(celShade(mix(vec3(0.80, 0.62, 0.30), vec3(0.93, 0.80, 0.48), vS), 1.0)*vL*1.15, 1.0); }` }), 'loose-straw');
      const dust = fx(fill(DUST), new THREE.ShaderMaterial({ ...PRE, name: 'hay-dust', uniforms, vertexShader: /* glsl */`${pars} uniform vec3 uCelDir; uniform vec2 uResolution; varying vec2 vP, vL; varying vec4 vQ; void main(){ float T = uAge - aO.x*uDur, l = T/(0.9 + aO.z*0.7); if (l < 0.0 || l > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 c = on(aO.x, aO.y*1.0) + vec3(aV.x*0.3*l, 0.25 + 0.9*l, aV.z*0.3*l); float r = (0.35 + 0.75*sqrt(l))*aV.w; vec4 mv = viewMatrix*vec4(c, 1.0); mv.xy += position.xy*r; vP = position.xy; vQ = vec4(l, aO.w, 0.0, r*projectionMatrix[1][1]*uResolution.y*0.5/max(-mv.z, 0.1)); vL = normalize((viewMatrix*vec4(uCelDir, 0.0)).xy + 1e-4); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `${CEL_GLSL} ${PUFF_GLSL} varying vec2 vP, vL; varying vec4 vQ; void main(){ vec2 s = puffShape(vP, vQ.y, vQ.x, vQ.w, vL); float a = s.x*0.62*smoothstep(1.0, 0.6, vQ.x); if (a < 0.02) discard; vec3 p = vec3(0.86, 0.78, 0.60); gl_FragColor = vec4(mix(celShade(p, 1.0)*1.1, p*uCelKey, s.y)*a, a); }` }), 'hay-dust');
      this.group.add(straw, dust); this.lanes.push({ t: 99, dur: 3, x: 0, z: 0, dir: 0, len: 40, ys: u.uY.value, ball: this.built.nodes['ball' + i], pile: this.built.nodes['pile' + i], straw, dust, u, spin: 0, hop: 0 });
    }
    for (const l of this.lanes) this.show(l, false);
  }
  private show(l: Lane, on: boolean): void { l.ball.visible = l.pile.visible = l.straw.visible = l.dust.visible = on; }
  go(e: { x: number; z: number; dur: number; dir?: number; len?: number }): void {
    let l = this.lanes[0]; for (const q of this.lanes) if (q.t - q.dur > l.t - l.dur) l = q; l.t = 0; l.dur = e.dur; l.x = e.x; l.z = e.z; l.dir = e.dir ?? 0; l.len = e.len ?? 40; const sx = Math.sin(l.dir), sz = Math.cos(l.dir), c = (v: number): number => clamp(v, -HALF + 0.5, HALF - 0.5);
    for (let i = 0; i < 9; i++) l.ys[i] = Math.max(0, height(c(l.x + (sx * l.len * i) / 8), c(l.z + (sz * l.len * i) / 8))); l.u.uDur.value = l.dur; l.u.uAt.value.set(l.x, l.z, l.dir, l.len); this.show(l, true);
  }
  update(dt: number): void {
    for (const l of this.lanes) { if (!l.ball.visible && !l.straw.visible) continue; l.t += dt; l.u.uAge.value = l.t; const k = l.t / l.dur, r = 1.3; if (l.t > l.dur + 4.5) { this.show(l, false); continue; }
      const q = Math.min(1, k), x = l.x + Math.sin(l.dir) * l.len * q, z = l.z + Math.cos(l.dir) * l.len * q, inX = clamp(x, -HALF, HALF), inZ = clamp(z, -HALF, HALF), y = Math.max(0, height(inX, inZ)), s = smooth(0, 0.04, k) * (k < 1 ? 1 : 0), hop = Math.abs(Math.sin(l.t * 5.2)) * 0.32 * (1 - 0.4 * q);
      l.ball.visible = k < 1; l.ball.position.set(x, y + r * 0.97 + hop, z); l.ball.scale.setScalar(Math.max(0.01, s)); this.axle.setFromAxisAngle(this.Y, l.dir + Math.sin(l.t * 3.1) * 0.05); this.turn.setFromAxisAngle(this.X, (l.len * q) / r); l.ball.quaternion.copy(this.axle).multiply(this.turn);
      const a = l.t - l.dur; l.pile.visible = a > 0; if (a > 0) { const p = smooth(0, 0.16, a) * (1 + 0.18 * Math.sin(Math.min(1, a / 0.4) * Math.PI)); l.pile.position.set(x, y - 0.05 - smooth(3, 4.4, a) * 1.3, z); l.pile.scale.set(p, Math.max(0.01, p * (1 - 0.25 * smooth(0.1, 0.8, a))), p); l.pile.rotation.y = l.dir; }
    }
  }
  dispose(): void { this.built.dispose(); for (const l of this.lanes) for (const m of [l.straw, l.dust]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
