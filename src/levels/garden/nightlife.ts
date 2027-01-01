/**
 * What wakes when the moon does. Four things, one mesh and one draw call each, all of them moved by their own shader:
 *   Lotus         three flowers of crystal on the pond, shut by day, open from dusk
 *   LightKoi      six koi that are only light; they leap over the pond and never over the path
 *   Kindle        the light that runs from lantern to lantern when somebody lights the big one
 *   PaperDragon   folded out of three sheets of paper, on its way round the island with the night wind (well outside the edge and below it)
 */
import * as THREE from 'three';
import type { Water } from '@/render/water';
import { LAYER, U } from '@/render/shared';
import { HANG_FRAG, hangUniforms } from '@/kit/island';
import { damp, lerp } from '@/core/math';
import { LOTUS } from './places';
import { WATER_Y } from './land';

const drop = (o: THREE.Object3D): void => { const m = o as THREE.Mesh; m.geometry.dispose(); (m.material as THREE.Material).dispose(); };
type P3 = [number, number, number];

export class Lotus {
  readonly mesh: THREE.Mesh; private u = { uOpen: { value: 0 }, uHit: { value: 0 } };
  constructor() {
    const P: number[] = [], Q: number[] = [], C: number[] = [], K: number[] = []; const put = (open: P3[], shut: P3[], col: string[], kind: number, ph: number): void => { for (let i = 0; i < 3; i++) { P.push(...open[i]); Q.push(...shut[i]); const c = new THREE.Color(col[i]); C.push(c.r, c.g, c.b); K.push(kind, ph); } };
    // size, place, turn; ring by ring: how many, how long, how wide, lean from the stem when open / shut, where on the stem
    for (const [fx, fz, k, turn, ph] of [[-0.55, 0.25, 1.05, 0.2, 0], [1.35, -0.55, 0.78, 1.1, 0.35], [0.65, 1.45, 0.60, 2.3, 0.7]] as const) {
      const X = LOTUS.x + fx, Z = LOTUS.z + fz; for (const [n, len, wide, o, s, r0, y0, off, root, body, tip] of [[9, 1.02, 0.30, 1.30, 0.34, 0.16, 0.10, 0, '#c43f94', '#f58cc4', '#fff0fa'], [8, 0.92, 0.27, 0.92, 0.24, 0.12, 0.13, 0.5, '#d65aa6', '#ffa8d6', '#fff6fc'], [6, 0.74, 0.22, 0.50, 0.15, 0.07, 0.16, 0.2, '#e884c0', '#ffc8e6', '#ffffff']] as const) for (let i = 0; i < n; i++) {
        const a = turn + ((i + off) / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); const at = (lean: number, u: number, v: number, b: number): P3 => { const l = lean + b * 0.35 * v * v, r = r0 + Math.sin(l) * v * len, y = y0 + Math.cos(l) * v * len; return [X + (ca * r - sa * u) * k, WATER_Y + y * k, Z + (sa * r + ca * u) * k]; };
        // a petal: keel in the middle, two planes on each side, a hard tip
        const plane = (lean: number): Record<string, P3> => { const d = 0.055, keel = (v: number): P3 => { const p = at(lean, 0, v, -1), q: P3 = [ca * Math.cos(lean) * d * k, -Math.sin(lean) * d * k, sa * Math.cos(lean) * d * k]; return [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; }; return { b: at(lean, 0, 0, -1), l: at(lean, -wide, 0.48, -1), r: at(lean, wide, 0.48, -1), m: keel(0.50), t: at(lean, 0, 1, -1) }; };
        const A = plane(o), B = plane(s); for (const [x, y, z] of [['b', 'l', 'm'], ['b', 'm', 'r'], ['l', 't', 'm'], ['m', 't', 'r']]) { const c = (q: string): string => (q === 'b' ? root : q === 't' ? tip : body); put([A[x], A[y], A[z]], [B[x], B[y], B[z]], [c(x), c(y), c(z)], 0, ph); }
      }
      // the heart: a drop of light. And the leaves it all stands on: blue-green plates with a cut in them
      for (let i = 0; i < 6; i++) { const a0 = (i / 6) * 6.2832, a1 = ((i + 1) / 6) * 6.2832, e = (a: number, r: number, y: number): P3 => [X + Math.cos(a) * r * k, WATER_Y + y * k, Z + Math.sin(a) * r * k], top: P3 = [X, WATER_Y + 0.62 * k, Z]; const t: P3[] = [e(a0, 0.10, 0.30), top, e(a1, 0.10, 0.30)], u: P3[] = [e(a0, 0.10, 0.30), e(a1, 0.10, 0.30), [X, WATER_Y + 0.12 * k, Z]]; put(t, t, ['#ffe08a', '#fffbe0', '#ffe08a'], 1, ph); put(u, u, ['#ffe08a', '#ffe08a', '#ffb84a'], 1, ph); }
      for (const [lx, lz, lr] of [[0.72, 0.36, 0.60], [-0.66, 0.50, 0.54], [0.04, -0.78, 0.56]] as const) { const n = 14, cut = 0.35, c: P3 = [X + lx * k, WATER_Y + 0.045, Z + lz * k], e = (j: number): P3 => { const a = lx * 5 + cut / 2 + (j / n) * (6.2832 - cut); return [c[0] + Math.cos(a) * lr * k, WATER_Y + 0.025 + (j % 2) * 0.03, c[2] + Math.sin(a) * lr * k]; }; for (let j = 0; j < n; j++) { const t: P3[] = [c, e(j + 1), e(j)]; put(t, t, ['#8fd8a8', j % 2 ? '#3f9a7a' : '#57b088', j % 2 ? '#3f9a7a' : '#57b088'], 2, ph); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aShut', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(LOTUS.x, 0.4, LOTUS.z), 3.4);
    const m = new THREE.ShaderMaterial({ name: 'crystal-lotus', side: THREE.DoubleSide, uniforms: hangUniforms({ uTime: U.uTime, ...this.u }),
      vertexShader: /* glsl */`uniform float uTime, uOpen; attribute vec3 aShut, aC; attribute vec2 aK; varying vec3 vC, vW; varying vec2 vK; void main(){ float o = clamp(uOpen*1.7 - aK.y, 0., 1.); o = o*o*(3. - 2.*o); vec3 p = mix(aShut, position, aK.x < .5 ? o*(.97 + .03*sin(uTime*.8 + aK.y*9.)) : 0.); p.y += .022*sin(uTime*.9 + aK.y*7.); vC = aC; vK = vec2(aK.x, o); vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
      fragmentShader: /* glsl */`${HANG_FRAG} uniform float uHit; varying vec3 vC, vW; varying vec2 vK; void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, uCamPos - vW) < 0.) n = -n; float lit; vec3 c = hangPaint(vC, n, vW, 1., lit); if (vK.x < 1.5) { float e = vK.x > .5 ? vK.y*1.5 : .25 + .75*vK.y; c += vC*e*mix(.10, .62, uNight)*(1. + .8*uHit); vec3 V = normalize(uCamPos - vW); float f = pow(1. - abs(dot(n, V)), 3.); c += vec3(.75, .88, 1.)*f*.35; } gl_FragColor = vec4(hangFar(c, vW), 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'crystal-lotus'; this.mesh.layers.set(LAYER.OPAQUE); this.mesh.castShadow = false; this.mesh.userData.noContact = true;
  }
  update(dt: number, moon: number, hit: number): void { this.u.uOpen.value = damp(this.u.uOpen.value, lerp(0.12, 1, moon), 0.9, dt); this.u.uHit.value = hit; }
  dispose(): void { drop(this.mesh); }
}

/** where they leap: start, heading, how far, how high, how long between, when. All of it over deep water */
const LEAPS: [number, number, number, number, number, number, number][] = [[-13.6, 16.4, 1.571, 2.5, 1.05, 7.3, 0.0], [-9.5, 2.7, 1.571, 2.4, 0.95, 9.1, 2.7], [-8.2, -4.0, 3.142, 2.6, 1.10, 8.2, 5.1], [-7.3, 5.6, 0.0, 2.4, 0.90, 10.4, 1.4], [-7.0, 25.6, 4.712, 2.6, 1.05, 11.2, 6.6], [-12.2, 3.1, 4.712, 2.3, 0.95, 8.9, 3.9]], AIR = 1.25;
export class LightKoi {
  readonly mesh: THREE.Mesh; private u = { uOn: { value: 0 }, uT: { value: 0 } }; private was = LEAPS.map(() => 0); private warm = 3;
  constructor(private water: Water) {
    const P: number[] = [], A: number[] = [], B: number[] = [], I: number[] = [], S = 26, N = 8; LEAPS.forEach(([x, z, a, l, h, T, o]) => { const base = P.length / 3; for (let i = 0; i <= S; i++) { const s = i <= 14 ? i / 14 : 1 + ((i - 14) / (S - 14)) * 2.6; for (let k = 0; k <= N; k++) { P.push(s, (k / N) * Math.PI * 2, 0); A.push(x, z, a, l); B.push(h, T, o); } } for (let i = 0; i < S; i++) for (let k = 0; k < N; k++) { const p = base + i * (N + 1) + k, q = p + N + 1; I.push(p, q, p + 1, p + 1, q, q + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ name: 'light-koi', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: /* glsl */`uniform float uT; attribute vec4 aA; attribute vec3 aB; varying vec3 vQ; varying float vF;
        vec3 arc(float q){ return vec3(aA.x + sin(aA.z)*aA.w*q, ${WATER_Y.toFixed(2)} - .12 + 4.*(aB.x + .12)*q*(1. - q), aA.y + cos(aA.z)*aA.w*q); }
        void main(){ float s = position.x, a = position.y, u = mod(uT + aB.z, aB.y)/${AIR.toFixed(2)}, q = u*1.45 - s*.26, b = min(s, 1.); vec3 c = arc(q), t = normalize(arc(q + .01) - c), d = normalize(vec3(cos(aA.z), 0., -sin(aA.z))), n = cross(t, d);
          // a koi seen from any side: shoulders a third of the way back, a narrow wrist, a tail like a fan; behind it a thread of light
          float w = .115*pow(sin(3.1416*pow(b, .62)), .8)*(1. - .55*b) + .012, h = w*1.12; float fan = smoothstep(.80, 1., b)*(1. - smoothstep(1., 1.12, s)); h += fan*.15; w = mix(w, .012, fan); if (s > 1.) { float k = (s - 1.)/2.6; w = h = .055*(1. - k); } float wag = .10*sin(uT*17. - s*4.5)*s*step(s, 1.05);
          vec3 p = c + d*(cos(a)*w + wag) + n*sin(a)*h; float end = smoothstep(-.02, .06, q)*smoothstep(1.02, .94, q); vQ = vec3(s, sin(a), end); vF = fan; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
      fragmentShader: /* glsl */`uniform float uOn; varying vec3 vQ; varying float vF; void main(){ float s = vQ.x, k = vQ.z*uOn; if (k < .004) discard; vec3 hot = vec3(1., .97, .84), gold = vec3(1., .66, .26), rose = vec3(1., .48, .62); float patch_ = smoothstep(.1, -.1, sin(s*15. + 1.)*.6 + vQ.y*-.5 - .1); vec3 c = mix(hot*1.5, mix(gold, rose, .25)*1.5, patch_); c = mix(c, gold*1.25, vF); float body = smoothstep(1.06, .98, s), tail = (1. - body)*pow(max(0., 1. - (s - 1.)/2.6), 1.6); gl_FragColor = vec4((c*body + gold*tail*.8)*k, body*k*.9); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'light-koi'; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 2; this.mesh.frustumCulled = false; this.mesh.userData.noFit = this.mesh.userData.noContact = true;
  }
  update(dt: number, on: number): void {
    this.u.uOn.value = on; this.u.uT.value = (this.u.uT.value + dt) % 36000; this.mesh.visible = on > 0.01 || this.warm-- > 0; if (on < 0.3) return;
    // rings where one leaves the water and where it comes back
    LEAPS.forEach(([x, z, a, l, , T, o], i) => { const u = (((this.u.uT.value + o) % T) / AIR) * 1.45, w = this.was[i]; for (const [q, k] of [[0.03, 0.22], [1.0, 0.32]] as const) if (w < q && u >= q) this.water.splash(x + Math.sin(a) * l * q, z + Math.cos(a) * l * q, 0.28, k); this.was[i] = u < w ? 0 : u; });
  }
  dispose(): void { drop(this.mesh); }
}

/** half the length of the dragon, how far out it flies, how deep, seconds for a round */
const FLY = { r: 38.6, y: -9.5, sway: 1.0, lap: 128 };
export class PaperDragon {
  readonly mesh: THREE.Mesh;
  constructor() {
    const P: number[] = [], C: number[] = [], K: number[] = [], RED = '#f04a34', CREAM = '#fff3dc', GOLD = '#ffc23e'; const tri = (a: P3, b: P3, c: P3, col: string, k = 0): void => { const q = new THREE.Color(col); for (const p of [a, b, c]) { P.push(...p); C.push(q.r, q.g, q.b); K.push(k); } }, quad = (a: P3, b: P3, c: P3, d: P3, col: string, k = 0): void => { tri(a, b, c, col, k); tri(a, c, d, col, k); };
    // the body is one strip, folded back and forth: a roof on top, a keel under, every second fold drawn in
    const n = 22, X = (i: number): number => 2.5 - (i / n) * 6.0, W = (i: number): number => { const t = i / n; return (i % 2 ? 0.40 : 0.60) * Math.min(1, 0.55 + t * 2.2) * (1 - 0.80 * t ** 1.7); }, H = (i: number): number => W(i) * (i % 2 ? 0.95 : 0.72); for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = X(i), b = X(i + 1), t0: P3 = [a, H(i), 0], t1: P3 = [b, H(i + 1), 0], e0: P3 = [a, -0.06, s * W(i)], e1: P3 = [b, -0.06, s * W(i + 1)], k0: P3 = [a, -H(i) * 0.75, 0], k1: P3 = [b, -H(i + 1) * 0.75, 0]; quad(t0, t1, e1, e0, i % 4 < 2 ? RED : i % 2 ? '#d83a2c' : RED); quad(e0, e1, k1, k0, CREAM); }
    for (let i = 1; i < n - 1; i += 2) tri([X(i) + 0.14, H(i) * 0.9, 0], [X(i) - 0.16, H(i) + 0.30 * (1 - i / n) + 0.10, 0], [X(i) - 0.22, H(i) * 0.9, 0], GOLD);
    // head: two long folds for the jaws, a brow, horns like the corners of an envelope
    for (const s of [1, -1]) { const br: P3 = [3.15, 0.52, 0], no: P3 = [4.25, 0.20, 0], ck: P3 = [3.0, 0.10, s * 0.48], nk: P3 = [2.45, 0.40, 0], li: P3 = [4.15, 0.05, s * 0.13]; tri(nk, br, ck, RED); tri(br, no, li, RED); tri(br, li, ck, '#ff6a4a'); tri(ck, li, [3.05, 0.0, 0], CREAM); tri([3.0, -0.06, s * 0.36], [3.95, -0.34, 0], [2.7, -0.26, 0], CREAM); tri([3.0, -0.06, s * 0.36], [3.95, -0.34, 0], [3.1, -0.02, 0], RED); tri([2.98, 0.44, s * 0.10], [2.95, 0.34, s * 0.34], [1.75, 1.12, s * 0.62], GOLD); tri([2.98, 0.44, s * 0.10], [1.75, 1.12, s * 0.62], [2.75, 0.50, s * 0.08], '#ffdc7a'); tri([2.75, 0.02, s * 0.44], [2.1, 0.18, s * 0.92], [2.4, -0.14, s * 0.44], GOLD); tri([3.42, 0.30, s * 0.235], [3.22, 0.36, s * 0.30], [3.24, 0.24, s * 0.345], '#2c2540');
      // whisker ribbons, two pairs of wings in two folds, feet that are only corners
      tri([4.1, 0.04, s * 0.14], [3.3, -0.20, s * 0.95], [3.45, -0.14, s * 0.74], GOLD); for (const [x, L, B] of [[1.35, 1.75, 1.15], [-0.35, 1.25, 0.9]] as const) { const r0: P3 = [x + B * 0.5, 0.18, s * 0.34], r1: P3 = [x - B * 0.5, 0.14, s * 0.30], m0: P3 = [x + B * 0.30, 0.72, s * (0.34 + L * 0.5)], m1: P3 = [x - B * 0.62, 0.48, s * (0.34 + L * 0.48)], t: P3 = [x - B * 0.75, 0.38, s * (0.34 + L)]; quad(r0, r1, m1, m0, RED, s * 0.5); tri(m0, m1, t, GOLD, s); tri(r1, [x - B * 0.95, 0.10, s * 0.62], m1, CREAM, s * 0.4); } for (const x of [0.6, -1.5]) tri([x + 0.2, -0.16, s * 0.34], [x - 0.15, -0.16, s * 0.34], [x + 0.22, -0.66, s * 0.50], GOLD); }
    // tail: a square of paper on its corner, and two streamers
    for (const s of [1, -1]) { tri([-3.35, 0.0, 0], [-3.95, 0.05, s * 0.48], [-4.6, 0, 0], s > 0 ? GOLD : '#ffdc7a'); tri([-3.35, 0, 0], [-4.05, s * 0.44, 0], [-4.6, 0, 0], RED); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1));
    const m = new THREE.ShaderMaterial({ name: 'paper-dragon', side: THREE.DoubleSide, uniforms: hangUniforms({ uTime: U.uTime }),
      vertexShader: /* glsl */`uniform float uTime; attribute vec3 aC; attribute float aK; varying vec3 vC, vW;
        vec3 way(float l){ float a = uTime*${(-6.28319 / FLY.lap).toFixed(5)} - l/${FLY.r.toFixed(1)} + 2.1, r = ${FLY.r.toFixed(1)} + ${FLY.sway.toFixed(1)}*sin(a*3.); return vec3(sin(a)*r, ${FLY.y.toFixed(1)} + 3.2*sin(a*2. + .6) + .62*sin(l*.95 - uTime*1.25)*smoothstep(3.4, -3.5, l)*1.1, cos(a)*r); }
        void main(){ float l = position.x; vec3 c = way(l), f = normalize(way(l + .12) - way(l - .12)), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); float flap = sin(uTime*2.1 - l*.5); vec3 p = position; p.y += abs(aK)*(.55*flap + .12)*max(0., abs(p.z) - .3); p.z *= 1. - .10*abs(aK)*abs(flap);
          vW = c + r*p.z + u*p.y; vC = aC; gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.); }`,
      fragmentShader: /* glsl */`${HANG_FRAG} varying vec3 vC, vW; void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, uCamPos - vW) < 0.) n = -n; float lit; vec3 c = hangPaint(vC, n, vW, 1., lit); c += vC*mix(.05, .55, uNight); gl_FragColor = vec4(hangFar(c, vW), 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'paper-dragon'; this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.OPAQUE); this.mesh.castShadow = false; this.mesh.userData.noFit = this.mesh.userData.noContact = true;
  }
  dispose(): void { drop(this.mesh); }
}

/** One star of warm light for every lantern in the garden. spots: where, how big, and how many seconds the news takes to get there */
export class Kindle {
  readonly mesh: THREE.Mesh; private u = { uT: { value: -1 }, uOn: { value: 0 } }; private warm = 3;
  constructor(spots: { x: number; y: number; z: number; size: number; wait: number }[]) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => [s.x, s.y, s.z, s.size])), 4)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(new Float32Array(spots.map((s) => s.wait)), 1)); g.instanceCount = spots.length;
    const m = new THREE.ShaderMaterial({ name: 'kindle', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { ...this.u, uCamPos: U.uCamPos, uTime: U.uTime },
      vertexShader: /* glsl */`uniform float uT; uniform vec3 uCamPos; attribute vec4 aO; attribute float aW; varying vec2 vQ; varying vec2 vA; void main(){ float age = uT - aW, k = smoothstep(0., .22, age), pop = exp(-max(0., age)*2.4); vQ = position.xy; vA = vec2(k, pop); float s = aO.w*k*(1. + 1.1*pop); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vec3 w = aO.xyz + (X*position.x + Y*position.y)*s + normalize(uCamPos - aO.xyz)*(.5 + 1.6*s); /* out in front of its own lantern, or the lawn cuts it in half */ gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`,
      fragmentShader: /* glsl */`uniform float uOn, uTime; varying vec2 vQ; varying vec2 vA; void main(){ float r = length(vQ); if (r > 1.) discard; float f = 1. - r; vec2 q = abs(vQ); float star = smoothstep(.10, .0, q.x*q.y*9. + .10*r)*f; float ring_ = smoothstep(.05, .0, abs(r - (1. - vA.y)*.9))*vA.y; float g = f*f*(.38 + .22*smoothstep(.52, .56, f)) + star*(.35 + .9*vA.y) + ring_*.7; gl_FragColor = vec4(mix(vec3(1., .58, .24), vec3(1., .92, .70), f*f)*g*uOn*(.94 + .06*sin(uTime*5.)), 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'kindle'; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 4; this.mesh.frustumCulled = false; this.mesh.userData.noFit = this.mesh.userData.noContact = true;
  }
  /** t = seconds since the big lantern was lit, on = how much of it is left */
  update(t: number, on: number): void { this.u.uT.value = t; this.u.uOn.value = on; this.mesh.visible = on > 0.01 || this.warm-- > 0; }
  dispose(): void { drop(this.mesh); }
}
