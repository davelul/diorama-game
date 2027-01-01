/** Breath, drawn: chimney smoke and tub steam as round puffs, and what flies up when the ice goes. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { lerp } from '@/core/math';
import { AURORA_GLSL, AURORA_UNIFORMS } from './aurora';
import { CRACK, CRACK_HALF, surface } from './land';

const quad = (): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const PRE = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

/** a round puff of four lobes that stays round until it is gone (nothing is torn off it): returns (coverage, 1 light .. 0 its own soft underside) */
const ROUND = /* glsl */`vec2 roundPuff(vec2 q, float seed, float px, vec2 L){ float best = -9., aa = 1.2/max(px, 1.); for (int i = 0; i < 4; i++){ float f = float(i), an = seed*6.2832 + f*2.05 + .5*sin(seed*40. + f*3.); vec2 c = i == 0 ? vec2(0.) : vec2(cos(an), sin(an))*.42; float r = i == 0 ? .60 : .32 + .16*fract(seed*7.3 + f*.37); best = max(best, r - length(q - c)); }
  float under = length(q - L*.34) - .78; return vec2(smoothstep(-aa, aa, best), smoothstep(.05 + aa*2., -.05 - aa*2., under)); }`;
/** sources: [x, y, z, size, height, warmth]. Straight up in the cold, then it leans */
export function vapour(src: [number, number, number, number, number, number][], puffs = 11): THREE.Mesh {
  const g = quad(), n = src.length * puffs, a = new Float32Array(n * 4), s = new Float32Array(n * 4), R = new Rng('vapour'); src.forEach((p, i) => { for (let k = 0; k < puffs; k++) { const q = (i * puffs + k) * 4; a.set([p[0], p[1], p[2], (k + R.range(0, 0.5)) / puffs], q); s.set([p[3], p[4], R.next(), p[5]], q); } });
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ ...PRE, name: 'vapour', uniforms: { ...AURORA_UNIFORMS, ...CEL_UNIFORMS, uTime: U.uTime, uWind: U.uWind, uNight: U.uNight, uResolution: U.uResolution },
    vertexShader: /* glsl */`uniform float uTime; uniform vec3 uCelDir; uniform vec2 uResolution; ${AURORA_GLSL} attribute vec4 aO, aS; uniform vec4 uWind; varying vec2 vP; varying vec4 vK; varying vec3 vL, vA;
      void main(){ float r0 = aS.z, life = fract(aO.w + uTime*(.052 + .03*(1. - min(aS.y*.2, 1.)))); vP = position.xy; vec3 c = aO.xyz; float h = life*aS.y; c.y += h; c.xz += uWind.xy*uWind.z*pow(life, 1.7)*aS.y*1.1; c.xz += .10*aS.y*life*vec2(sin(uTime*.55 + r0*20. + h*1.1), cos(uTime*.45 + r0*31. + h*1.3));
      float r = aS.x*(.80 + 2.9*pow(life, .7)*(.8 + .4*r0))*(1. - .80*smoothstep(.66, 1., life)); vec4 mv = viewMatrix*vec4(c, 1.); mv.xy += position.xy*r; vK = vec4(life, r0, aS.w, r*projectionMatrix[1][1]*uResolution.y*.5/max(-mv.z, .1)); vL = vec3(normalize((viewMatrix*vec4(uCelDir, 0.)).xy + 1e-4), 0.); vA = aurLight(c, vec3(0., .6, 0.)); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`${CEL_GLSL} ${ROUND} uniform float uNight; uniform vec4 uAur; varying vec2 vP; varying vec4 vK; varying vec3 vL, vA; void main(){ vec2 s = roundPuff(vP, vK.y, vK.w, vL.xy); s.y = .55 + .45*s.y; float a = s.x*.84*smoothstep(1., .88, vK.x)*smoothstep(0., .05, vK.x); if (a < .02) discard;
      vec3 p = vec3(.83, .87, .95), c = mix(celShade(p, 1.)*1.12, p*uCelKey, s.y) + p*vA*uAur.z*.8 + vec3(1., .46, .16)*vK.z*uNight*smoothstep(.30, .0, vK.x)*(.6 + .8*s.y); gl_FragColor = vec4(c*a, a); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = 'vapour'; o.userData.noFit = true; return o;
}
/** how long the spray stands in the air, seconds */
const SPRAY = '0.80';
/** where it shoots up: x, z, height, how many balls, how late. Two per crack line, 28 balls in all */
export const PLUMES: [number, number, number, number, number][] = [[-25.0, 9.1, 2.5, 4, 0.05], [-19.7, 1.5, 3.4, 5, 0], [-10.8, 3.5, 3.0, 5, 0.02], [-1.5, 6.2, 2.1, 4, 0.06], [13.4, -3.2, 2.6, 4, 0.05], [22.3, 4.4, 3.8, 6, 0]];
/** shards and spray thrown up along the tide crack */
export class Outburst {
  readonly group = new THREE.Group(); private u = { uAge: { value: 99 } };
  constructor() {
    const R = new Rng('burst'), N = 240, a = new Float32Array(N * 4), v = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const l = CRACK[i % CRACK.length], k = Math.floor(R.next() * (l.length - 1)), t = R.next(), [ax, az] = l[k], [bx, bz] = l[k + 1], s = R.range(-1, 1) * CRACK_HALF * 0.8; const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; a.set([ax + (bx - ax) * t + nx * s, -0.05, az + (bz - az) * t + nz * s, R.next()], i * 4); v.set([nx * s * R.range(0.4, 1.6) + R.range(-0.7, 0.7), R.range(2.2, 6.4), nz * s * R.range(0.4, 1.6) + R.range(-0.7, 0.7), R.range(0.09, 0.26)], i * 4); }
    const g = new THREE.InstancedBufferGeometry(); g.copy(new THREE.OctahedronGeometry(1, 0) as never); (g as THREE.InstancedBufferGeometry).instanceCount = N; g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aV', new THREE.InstancedBufferAttribute(v, 4));
    const m = patchMaterial(new THREE.MeshStandardMaterial({ color: '#b5e6ee', roughness: 0.6, flatShading: true }), { key: 'aurShard', uniforms: this.u, vertexPars: 'attribute vec4 aO, aV; uniform float uAge;', vertexPos: /* glsl */`float T = max(uAge - aO.w*.18, 0.); float y = aV.y*T - 7.5*T*T; float land = step(y, -.08)*step(.1, T); float al = step(.0001, T)*(1. - smoothstep(1.4, 2.6, T)); vec3 ax = normalize(aO.www*vec3(7.1, 3.3, 5.7) - floor(aO.www*vec3(7.1, 3.3, 5.7)) - .5 + 1e-3); float an = T*(6. + aO.w*9.)*(1. - land); vec3 p = transformed*vec3(1., .38, .75); p = p*cos(an) + cross(ax, p)*sin(an) + ax*dot(ax, p)*(1. - cos(an)); transformed = p*aV.w*al + aO.xyz + vec3(aV.x*T*(1. - land*.6), max(y, .02), aV.z*T*(1. - land*.6)) + vec3(0., (1. - al)*-50., 0.);`,
      fragLight: 'reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(.02, .13, .16);' }); m.userData.noWet = m.userData.noCaustics = m.userData.noSSR = true; m.userData.ink = 0; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noFit = true; o.name = 'shards'; this.group.add(o);
    // six plumes, two on every crack line, each on the far side of the road so that whoever walks there is seen in front of it. Uneven in height, never a wall
    const q = quad(), P: number[] = [], K: number[] = [], S = new Rng('plume'); PLUMES.forEach(([x, z, h, n, late]) => { for (let k = 0; k < n; k++) { const t = k / (n - 1), a = k * 2.4 + S.range(-0.3, 0.3), e = (1 - 0.75 * t) * 0.62; P.push(x + Math.cos(a) * e, surface(x, z) - 0.1, z + Math.sin(a) * e * 0.5, S.next()); K.push(t, h, late + 0.03 * k, lerp(0.98, 0.50, t ** 0.8) * lerp(0.85, 1.1, h / 3.8)); } });
    q.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); q.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(K), 4)); q.instanceCount = P.length / 4;
    const f = new THREE.ShaderMaterial({ ...PRE, name: 'icespray', uniforms: { ...AURORA_UNIFORMS, ...CEL_UNIFORMS, ...this.u, uTime: U.uTime, uResolution: U.uResolution }, vertexShader: /* glsl */`uniform float uTime; uniform vec3 uCelDir; uniform vec2 uResolution; ${AURORA_GLSL} attribute vec4 aO, aK; uniform float uAge; varying vec2 vP, vL; varying vec4 vQ; varying vec3 vA;
      // up like a fountain, open at the top, and each ball shrinks away by itself: all of it is over ${SPRAY} seconds after the blow
      void main(){ vP = position.xy; float T = max(uAge - aK.z, 0.), l = clamp(T/(${SPRAY} - .04 - aK.z), 0., 1.), on = step(1e-4, T)*step(l, .999), up = 1. - pow(1. - min(l*1.9, 1.), 3.); vec3 c = aO.xyz; c.y += aK.x*aK.y*up - .9*l*l*aK.x + aK.w*.35; c.x += (fract(aO.w*7.) - .5)*(.5 + aK.x)*l*1.3;
        float r = aK.w*(.45 + .55*smoothstep(0., .18, l))*(1. - smoothstep(.48, 1., l))*on; vA = aurLight(c, vec3(0., 1., 0.)); vec4 mv = viewMatrix*vec4(c, 1.); mv.xy += position.xy*r; vQ = vec4((c.y - aO.y + position.y*r)/aK.y, aO.w, on, r*projectionMatrix[1][1]*uResolution.y*.5/max(-mv.z, .1)); vL = normalize((viewMatrix*vec4(uCelDir, 0.)).xy + 1e-4); gl_Position = projectionMatrix*mv; }`,
      // one white mass with a blue foot: the shade belongs to the plume, not to the single ball
      fragmentShader: /* glsl */`${CEL_GLSL} ${ROUND} uniform vec4 uAur; varying vec2 vP, vL; varying vec4 vQ; varying vec3 vA; void main(){ if (vQ.z < .5) discard; vec2 s = roundPuff(vP, vQ.y, vQ.w, vL); float a = s.x*.94; if (a < .02) discard; float y = vQ.x + .05*sin(vP.x*4. + vQ.y*20.), w = max(fwidth(y), .01), lit = smoothstep(.33 - w, .33 + w, y)*(.86 + .14*s.y); vec3 p = vec3(.88, .94, 1.); gl_FragColor = vec4((mix(celShade(p, 1.)*1.18, p*uCelKey, lit) + p*vA*uAur.z)*a, a); }` });
    const s = new THREE.Mesh(q, f); s.frustumCulled = false; s.layers.set(LAYER.FX); s.name = 'icespray'; s.userData.noFit = true; this.group.add(s); this.group.visible = false;
  }
  fire(): void { this.u.uAge.value = 0; this.group.visible = true; }
  update(dt: number): void { if (!this.group.visible) return; this.u.uAge.value += dt; if (this.u.uAge.value > 3.2) this.group.visible = false; }
}
