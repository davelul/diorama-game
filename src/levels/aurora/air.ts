/** Breath and fire, drawn: chimney smoke and tub steam as round puffs, the Lamp's flame in three flat colours, and what flies up when the ice goes. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { PUFF_GLSL } from '@/render/water/puffs';
import { Rng } from '@/core/rng';
import { damp } from '@/core/math';
import type { V3 } from '@/kit';
import { AURORA_GLSL, AURORA_UNIFORMS } from './aurora';
import { CRACK, CRACK_HALF } from './land';

const quad = (): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const PRE = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

/** sources: [x, y, z, size, height, warmth]. Straight up in the cold, then it leans */
export function vapour(src: [number, number, number, number, number, number][], puffs = 9): THREE.Mesh {
  const g = quad(), n = src.length * puffs, a = new Float32Array(n * 4), s = new Float32Array(n * 4), R = new Rng('vapour'); src.forEach((p, i) => { for (let k = 0; k < puffs; k++) { const q = (i * puffs + k) * 4; a.set([p[0], p[1], p[2], (k + R.range(0, 0.5)) / puffs], q); s.set([p[3], p[4], R.next(), p[5]], q); } });
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ ...PRE, name: 'vapour', uniforms: { ...AURORA_UNIFORMS, ...CEL_UNIFORMS, uTime: U.uTime, uWind: U.uWind, uNight: U.uNight, uResolution: U.uResolution },
    vertexShader: /* glsl */`uniform float uTime; uniform vec3 uCelDir; uniform vec2 uResolution; ${AURORA_GLSL} attribute vec4 aO, aS; uniform vec4 uWind; varying vec2 vP; varying vec4 vK; varying vec3 vL, vA;
      void main(){ float r0 = aS.z, life = fract(aO.w + uTime*(.052 + .03*(1. - min(aS.y*.2, 1.)))); vP = position.xy; vec3 c = aO.xyz; float h = life*aS.y; c.y += h; c.xz += uWind.xy*uWind.z*pow(life, 1.7)*aS.y*1.1; c.xz += .10*aS.y*life*vec2(sin(uTime*.55 + r0*20. + h*1.1), cos(uTime*.45 + r0*31. + h*1.3));
      float r = aS.x*(.75 + 2.3*pow(life, .75)*(.8 + .4*r0)); vec4 mv = viewMatrix*vec4(c, 1.); mv.xy += position.xy*r; vK = vec4(life, r0, aS.w, r*projectionMatrix[1][1]*uResolution.y*.5/max(-mv.z, .1)); vL = vec3(normalize((viewMatrix*vec4(uCelDir, 0.)).xy + 1e-4), 0.); vA = aurLight(c, vec3(0., .6, 0.)); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`${CEL_GLSL} ${PUFF_GLSL} uniform float uNight; uniform vec4 uAur; varying vec2 vP; varying vec4 vK; varying vec3 vL, vA; void main(){ vec2 s = puffShape(vP, vK.y, vK.x, vK.w, vL.xy); float a = s.x*.80*smoothstep(1., .72, vK.x); if (a < .02) discard;
      vec3 p = vec3(.83, .87, .95), c = mix(celShade(p, 1.)*1.12, p*uCelKey, s.y) + p*vA*uAur.z*.8 + vec3(1., .46, .16)*vK.z*uNight*smoothstep(.30, .0, vK.x)*(.6 + .8*s.y); gl_FragColor = vec4(c*a, a); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = 'vapour'; o.userData.noFit = true; return o;
}
/** the flame in the Lamp: a tongue and a halo on one quad */
export class Flame {
  readonly mesh: THREE.Mesh; private u = { uK: { value: new THREE.Vector4(1, 0, 0, 0) } }; private hp = 1; private hit = 9;
  constructor(at: V3) { const g = new THREE.PlaneGeometry(2, 2); const m = new THREE.ShaderMaterial({ ...PRE, name: 'lampflame', uniforms: { ...this.u, uTime: U.uTime, tN: U.tNoise, uO: { value: new THREE.Vector3(...at) }, uNight: U.uNight },
    vertexShader: 'uniform vec3 uO; varying vec2 vP; void main(){ vP = position.xy; vec4 mv = viewMatrix*vec4(uO, 1.); mv.xy += position.xy*1.7; mv.z += .30; gl_Position = projectionMatrix*mv; }',
    fragmentShader: /* glsl */`uniform vec4 uK; uniform float uTime, uNight; uniform sampler2D tN; varying vec2 vP;
      float tongue(vec2 q, float H, float w){ float t = clamp(q.y/H, 0., 1.), wd = w*sqrt(t)*pow(1. - t, .7)*2.1, aa = fwidth(q.x) + .002; return smoothstep(wd + aa, wd - aa, abs(q.x))*step(0., q.y)*step(q.y, H); }
      void main(){ vec2 p = vP*1.7; float hp = uK.x, hit = uK.y, r = length(p); float w = texture2D(tN, vec2(p.x*.2, p.y*.35 - uTime*.45)).r - .5; vec2 q = vec2(p.x + w*(.10 + hit*.25)*(p.y + .22), p.y + .17); float H = .26 + .24*hp, W = .085*(.65 + .35*hp);
        float f0 = tongue(q, H, W), f1 = tongue(q - vec2(0., .012), H*.72, W*.68), f2 = tongue(q - vec2(0., .022), H*.42, W*.40); vec3 c = mix(mix(vec3(2.6, .62, .10), vec3(4.4, 2.2, .42), f1), vec3(5.4, 4.6, 2.6), f2)*f0; c = mix(c, c.brg*.6 + c*.4, hit*.35);
        // two flat rings of warm air round it, breathing slowly
        float br = 1. + .03*sin(uTime*2.3), aa = fwidth(r)*1.5; float h1 = smoothstep(.62*br + aa, .62*br - aa, r), h2 = smoothstep(1.15*br + aa, 1.15*br - aa, r); vec3 halo = vec3(1., .52, .18)*(h1*.13 + h2*.06)*(.25 + .75*uNight)*(.4 + .6*hp); gl_FragColor = vec4(c + halo*(1. - f0), f0); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.name = 'lampflame'; this.mesh.userData.noFit = true; }
  set(hp: number, hit: number): void { this.hp = hp; this.hit = hit; }
  update(dt: number): void { const k = this.u.uK.value; k.x = damp(k.x, this.hp, 5, dt); k.y = Math.max(0, 1 - this.hit * 1.6); this.hit += dt; }
  get level(): number { return this.u.uK.value.x; }
}
/** shards and spray thrown up along the tide crack */
export class Outburst {
  readonly group = new THREE.Group(); private u = { uAge: { value: 99 } };
  constructor() {
    const R = new Rng('burst'), N = 240, a = new Float32Array(N * 4), v = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const l = CRACK[i % CRACK.length], k = Math.floor(R.next() * (l.length - 1)), t = R.next(), [ax, az] = l[k], [bx, bz] = l[k + 1], s = R.range(-1, 1) * CRACK_HALF * 0.8; const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; a.set([ax + (bx - ax) * t + nx * s, -0.05, az + (bz - az) * t + nz * s, R.next()], i * 4); v.set([nx * s * R.range(0.4, 1.6) + R.range(-0.7, 0.7), R.range(2.2, 6.4), nz * s * R.range(0.4, 1.6) + R.range(-0.7, 0.7), R.range(0.09, 0.26)], i * 4); }
    const g = new THREE.InstancedBufferGeometry(); g.copy(new THREE.OctahedronGeometry(1, 0) as never); (g as THREE.InstancedBufferGeometry).instanceCount = N; g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aV', new THREE.InstancedBufferAttribute(v, 4));
    const m = patchMaterial(new THREE.MeshStandardMaterial({ color: '#b5e6ee', roughness: 0.6, flatShading: true }), { key: 'aurShard', uniforms: this.u, vertexPars: 'attribute vec4 aO, aV; uniform float uAge;', vertexPos: /* glsl */`float T = max(uAge - aO.w*.18, 0.); float y = aV.y*T - 7.5*T*T; float land = step(y, -.08)*step(.1, T); float al = step(.0001, T)*(1. - smoothstep(1.4, 2.6, T)); vec3 ax = normalize(aO.www*vec3(7.1, 3.3, 5.7) - floor(aO.www*vec3(7.1, 3.3, 5.7)) - .5 + 1e-3); float an = T*(6. + aO.w*9.)*(1. - land); vec3 p = transformed*vec3(1., .38, .75); p = p*cos(an) + cross(ax, p)*sin(an) + ax*dot(ax, p)*(1. - cos(an)); transformed = p*aV.w*al + aO.xyz + vec3(aV.x*T*(1. - land*.6), max(y, .02), aV.z*T*(1. - land*.6)) + vec3(0., (1. - al)*-50., 0.);`,
      fragLight: 'reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(.02, .13, .16);' }); m.userData.noWet = m.userData.noCaustics = m.userData.noSSR = true; m.userData.ink = 0; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noFit = true; o.name = 'shards'; this.group.add(o);
    const q = quad(), M = 70, b = new Float32Array(M * 4); for (let i = 0; i < M; i++) { const k = i * 3 % N; b.set([a[k * 4], a[k * 4 + 1], a[k * 4 + 2], R.next()], i * 4); } q.setAttribute('aO', new THREE.InstancedBufferAttribute(b, 4)); q.instanceCount = M;
    const f = new THREE.ShaderMaterial({ ...PRE, name: 'icespray', uniforms: { ...AURORA_UNIFORMS, ...CEL_UNIFORMS, ...this.u, uTime: U.uTime, uResolution: U.uResolution }, vertexShader: /* glsl */`uniform float uTime; uniform vec3 uCelDir; uniform vec2 uResolution; ${AURORA_GLSL} attribute vec4 aO; uniform float uAge; varying vec2 vP, vL; varying vec4 vQ; varying vec3 vA; void main(){ vP = position.xy; float T = max(uAge - aO.w*.12, 0.), l = clamp(T/(1.0 + aO.w*.8), 0., 1.); float on = step(1e-4, T)*step(l, .999); vec3 c = aO.xyz + vec3((aO.w - .5)*l*2., (1.9 + 2.2*aO.w)*(l - .75*l*l)*1.6, 0.); vA = aurLight(c, vec3(0., 1., 0.)); vec4 mv = viewMatrix*vec4(c, 1.); float r = (.45 + 1.15*sqrt(l))*on; mv.xy += position.xy*r; vQ = vec4(l, aO.w, on, r*projectionMatrix[1][1]*uResolution.y*.5/max(-mv.z, .1)); vL = normalize((viewMatrix*vec4(uCelDir, 0.)).xy + 1e-4); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`${CEL_GLSL} ${PUFF_GLSL} uniform vec4 uAur; varying vec2 vP, vL; varying vec4 vQ; varying vec3 vA; void main(){ if (vQ.z < .5) discard; vec2 s = puffShape(vP, vQ.y, vQ.x, vQ.w, vL); float a = s.x*.92; if (a < .02) discard; vec3 p = vec3(.86, .92, .98); gl_FragColor = vec4((mix(celShade(p, 1.)*1.12, p*uCelKey, s.y) + p*vA*uAur.z)*a, a); }` });
    const s = new THREE.Mesh(q, f); s.frustumCulled = false; s.layers.set(LAYER.FX); s.name = 'icespray'; s.userData.noFit = true; this.group.add(s); this.group.visible = false;
  }
  fire(): void { this.u.uAge.value = 0; this.group.visible = true; }
  update(dt: number): void { if (!this.group.visible) return; this.u.uAge.value += dt; if (this.u.uAge.value > 3.2) this.group.visible = false; }
}
