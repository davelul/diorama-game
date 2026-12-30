/** Breath and fire: chimney smoke and tub steam that carry the aurora's colour, the Lamp's flame, and what flies up when the ice goes. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { damp } from '@/core/math';
import type { V3 } from '@/kit';
import { AURORA_GLSL, AURORA_UNIFORMS } from './aurora';
import { CRACK, CRACK_HALF } from './land';

const quad = (): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const PRE = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

/** sources: [x, y, z, size, height, warmth]. Straight up in the cold, then it leans */
export function vapour(src: [number, number, number, number, number, number][], puffs = 16): THREE.Mesh {
  const g = quad(), n = src.length * puffs, a = new Float32Array(n * 4), s = new Float32Array(n * 4), R = new Rng('vapour'); src.forEach((p, i) => { for (let k = 0; k < puffs; k++) { const q = (i * puffs + k) * 4; a.set([p[0], p[1], p[2], (k + R.range(0, 0.7)) / puffs], q); s.set([p[3], p[4], R.next(), p[5]], q); } });
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ ...PRE, name: 'vapour', uniforms: { ...AURORA_UNIFORMS, uTime: U.uTime, uWind: U.uWind, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid, uSunDir: U.uSunDir, uNight: U.uNight },
    vertexShader: /* glsl */`uniform float uTime; ${AURORA_GLSL} attribute vec4 aO, aS; uniform vec4 uWind; varying vec2 vP; varying vec4 vK; varying vec3 vR, vA; void main(){ float r0 = aS.z, life = fract(aO.w + uTime*(.052 + .03*(1. - min(aS.y*.2, 1.)))*(.9 + .2*r0)); vP = position.xy; vec3 c = aO.xyz; float h = life*aS.y; c.y += h; c.xz += uWind.xy*uWind.z*pow(life, 1.7)*aS.y*1.1; c.xz += .10*aS.y*life*vec2(sin(uTime*.55 + r0*20. + h*1.1), cos(uTime*.45 + r0*31. + h*1.3));
      float r = aS.x*(.45 + 2.5*pow(life, .75)*(.8 + .4*r0)), ro = r0*6.283 + life*1.6*(r0 - .5); vec2 q = mat2(cos(ro), sin(ro), -sin(ro), cos(ro))*position.xy; vec4 mv = viewMatrix*vec4(c, 1.); mv.xy += q*r; vK = vec4(life, r0, aS.w, 0.); vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])*q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*q.y; vA = aurLight(c, vec3(0., .4, -.7)); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform vec3 uSunColor, uSkyMid, uSunDir; uniform float uNight; uniform sampler2D tNoiseA; uniform vec4 uAur; varying vec2 vP; varying vec4 vK; varying vec3 vR, vA; void main(){ float d = length(vP); if (d > 1.) discard; vec4 n = texture2D(tNoiseA, vP*.20 + vec2(vK.y*7., vK.y*3. - vK.x*.3)); float body = smoothstep(1., .1, d + (n.r - .5)*1.0); float a = body*.30*smoothstep(0., .08, vK.x)*pow(1. - vK.x, 1.5); float l = .55 + .45*dot(normalize(vR + 1e-3), uSunDir);
      vec3 c = vec3(.86, .89, .94)*(uSunColor*l*.24 + uSkyMid*.60 + vA*.22*uAur.z) + vec3(1., .5, .18)*vK.z*uNight*pow(1. - vK.x, 5.)*.9; gl_FragColor = vec4(c*a, a); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = 'vapour'; o.userData.noFit = true; return o;
}
/** the flame in the Lamp: a tongue and a halo on one quad */
export class Flame {
  readonly mesh: THREE.Mesh; private u = { uK: { value: new THREE.Vector4(1, 0, 0, 0) } }; private hp = 1; private hit = 9;
  constructor(at: V3) { const g = new THREE.PlaneGeometry(2, 2); const m = new THREE.ShaderMaterial({ ...PRE, name: 'lampflame', uniforms: { ...this.u, uTime: U.uTime, tN: U.tNoise, uO: { value: new THREE.Vector3(...at) }, uNight: U.uNight },
    vertexShader: 'uniform vec3 uO; varying vec2 vP; void main(){ vP = position.xy; vec4 mv = viewMatrix*vec4(uO, 1.); mv.xy += position.xy*1.7; mv.z += .30; gl_Position = projectionMatrix*mv; }',
    fragmentShader: /* glsl */`uniform vec4 uK; uniform float uTime, uNight; uniform sampler2D tN; varying vec2 vP; void main(){ vec2 p = vP*1.7; float hp = uK.x, hit = uK.y; float w = texture2D(tN, vec2(p.x*.3, p.y*.5 - uTime*.55)).g - .5; vec2 q = vec2(p.x + w*(.05 + hit*.22)*(p.y + .25), p.y + .16); float H = .22 + .22*hp; float t = clamp(q.y/H, 0., 1.); float wd = .085*sqrt(max(t, 0.))*pow(1. - t, .7)*2.1*(.6 + .4*hp); float f = smoothstep(wd + .02, wd - .03, abs(q.x))*step(0., q.y)*step(q.y, H); float core = smoothstep(wd*.6, 0., abs(q.x))*f*(1. - t*.6);
      vec3 c = mix(vec3(1., .34, .06), vec3(1., .86, .5), core)*f*(4.2 + 3.*core); c = mix(c, c.brg*.6 + c*.4, hit*.35); float r = length(p); float fl = .9 + .1*sin(uTime*11.) + .06*sin(uTime*23.7); vec3 halo = vec3(1., .55, .20)*(.42*exp(-r*5.5) + .055*exp(-r*2.4))*(.35 + .65*uNight)*(.4 + .6*hp)*fl*smoothstep(1.7, 1.0, r); gl_FragColor = vec4(c + halo, f*.8); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.name = 'lampflame'; this.mesh.userData.noFit = true; }
  set(hp: number, hit: number): void { this.hp = hp; this.hit = hit; }
  update(dt: number): void { const k = this.u.uK.value; k.x = damp(k.x, this.hp, 5, dt); k.y = Math.max(0, 1 - this.hit * 1.6); this.hit += dt; }
  get level(): number { return this.u.uK.value.x; }
}
/** shards and spray thrown up along the tide crack */
export class Outburst {
  readonly group = new THREE.Group(); private u = { uAge: { value: 99 } };
  constructor() {
    const R = new Rng('burst'), N = 210, a = new Float32Array(N * 4), v = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const l = CRACK[i % 2], k = Math.floor(R.next() * (l.length - 1)), t = R.next(), [ax, az] = l[k], [bx, bz] = l[k + 1], s = R.range(-1, 1) * CRACK_HALF * 0.8; const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; a.set([ax + (bx - ax) * t + nx * s, -0.05, az + (bz - az) * t + nz * s, R.next()], i * 4); v.set([nx * s * R.range(0.4, 1.6) + R.range(-0.7, 0.7), R.range(2.2, 6.4), nz * s * R.range(0.4, 1.6) + R.range(-0.7, 0.7), R.range(0.05, 0.19)], i * 4); }
    const g = new THREE.InstancedBufferGeometry(); g.copy(new THREE.OctahedronGeometry(1, 0) as never); (g as THREE.InstancedBufferGeometry).instanceCount = N; g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aV', new THREE.InstancedBufferAttribute(v, 4));
    const m = patchMaterial(new THREE.MeshStandardMaterial({ color: '#bfe2ee', roughness: 0.18, flatShading: true }), { key: 'aurShard', uniforms: this.u, vertexPars: 'attribute vec4 aO, aV; uniform float uAge;', vertexPos: /* glsl */`float T = max(uAge - aO.w*.18, 0.); float y = aV.y*T - 7.5*T*T; float land = step(y, -.08)*step(.1, T); float al = step(.0001, T)*(1. - smoothstep(1.4, 2.6, T)); vec3 ax = normalize(aO.www*vec3(7.1, 3.3, 5.7) - floor(aO.www*vec3(7.1, 3.3, 5.7)) - .5 + 1e-3); float an = T*(6. + aO.w*9.)*(1. - land); vec3 p = transformed*vec3(1., .38, .75); p = p*cos(an) + cross(ax, p)*sin(an) + ax*dot(ax, p)*(1. - cos(an)); transformed = p*aV.w*al + aO.xyz + vec3(aV.x*T*(1. - land*.6), max(y, .02), aV.z*T*(1. - land*.6)) + vec3(0., (1. - al)*-50., 0.);`,
      fragLight: 'reflectedLight.indirectDiffuse += vec3(.05, .30, .42)*(uSkyMid + uSunColor*.2)*.25;' }); m.userData.noWet = m.userData.noCaustics = m.userData.noSSR = true; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noFit = true; o.name = 'shards'; this.group.add(o);
    const q = quad(), M = 70, b = new Float32Array(M * 4); for (let i = 0; i < M; i++) { const k = i * 3 % N; b.set([a[k * 4], a[k * 4 + 1], a[k * 4 + 2], R.next()], i * 4); } q.setAttribute('aO', new THREE.InstancedBufferAttribute(b, 4)); q.instanceCount = M;
    const f = new THREE.ShaderMaterial({ ...PRE, name: 'icespray', uniforms: { ...AURORA_UNIFORMS, ...this.u, uTime: U.uTime, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid }, vertexShader: /* glsl */`uniform float uTime; ${AURORA_GLSL} attribute vec4 aO; uniform float uAge; varying vec2 vP; varying vec3 vQ, vA; void main(){ vP = position.xy; float T = max(uAge - aO.w*.12, 0.), l = clamp(T/(1.1 + aO.w*.9), 0., 1.); float on = step(1e-4, T)*step(l, .999); vec3 c = aO.xyz + vec3((aO.w - .5)*l*2., (1.9 + 2.2*aO.w)*(l - .75*l*l)*1.6, 0.); vQ = vec3(l, aO.w, on); vA = aurLight(c, vec3(0., 1., 0.)); vec4 mv = viewMatrix*vec4(c, 1.); float ro = aO.w*6.3; mv.xy += mat2(cos(ro), sin(ro), -sin(ro), cos(ro))*position.xy*(.35 + 1.25*sqrt(l))*on; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform vec3 uSunColor, uSkyMid; uniform vec4 uAur; uniform sampler2D tNoiseA; varying vec2 vP; varying vec3 vQ, vA; void main(){ float d = length(vP); if (d > 1. || vQ.z < .5) discard; float n = texture2D(tNoiseA, vP*.3 + vQ.y*5.).g, n2 = texture2D(tNoiseA, vP*.9 + vQ.y*9.).g; float a = smoothstep(1., .2, d + (n - .5)*1.1)*(.55 + .6*n2)*pow(1. - vQ.x, 1.4)*.62; gl_FragColor = vec4(vec3(.90, .95, 1.)*(uSunColor*.22 + uSkyMid*.7 + vA*.3*uAur.z)*a, a); }` });
    const s = new THREE.Mesh(q, f); s.frustumCulled = false; s.layers.set(LAYER.FX); s.name = 'icespray'; s.userData.noFit = true; this.group.add(s); this.group.visible = false;
  }
  fire(): void { this.u.uAge.value = 0; this.group.visible = true; }
  update(dt: number): void { if (!this.group.visible) return; this.u.uAge.value += dt; if (this.u.uAge.value > 3.2) this.group.visible = false; }
}
