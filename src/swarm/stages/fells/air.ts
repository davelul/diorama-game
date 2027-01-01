/**
 * The giant's breath: a front of blown snow that crosses the plain once in a while, pushing whatever it meets. Everything in it says which way: a wave of snow with curls on its crest and a bowed front edge, long low streaks that overtake it along the ground, thin drifts behind.
 * One instanced draw call that sleeps (hidden) between two. The ground does the rest (snow.ts, uLane): snow that runs along the lane before he blows, and along both its sides while he does. `quiet` = it only looks like one: what comes out of his mouth before it.
 */
import * as THREE from 'three';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { PUFF_GLSL } from '@/render/water/puffs';
import { Rng } from '@/core/rng';
import { clamp01, smooth } from '@/core/math';
import { height } from './land';
import { uFells } from './snow';

const CREST = 0, STREAK = 1, CURL = 2, DRIFT = 3, on = (x: number, z: number): number => height(Math.max(-55, Math.min(55, x)), Math.max(-55, Math.min(55, z)));
type Lane = { x: number; z: number; r: number; dur?: number; dir?: number; len?: number };
export class Squall {
  readonly mesh: THREE.Mesh; private g = { x: 0, z: 0, dir: Math.PI / 2, r: 9, len: 90, dur: 5, t: -1 }; private told = -1; private tell = 2.2;
  private u = { uA: { value: new THREE.Vector4(0, 0, 0, 0) }, uD: { value: new THREE.Vector4(1, 0, 9, 0) }, /** how the ground leans under it: along, across */ uLean: { value: new THREE.Vector2() } };
  constructor(low: boolean, private quiet = false) {
    const n = low ? 96 : 190, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const crest = low ? 20 : 34, curls = low ? 4 : 7, a = new Float32Array(n * 4), b = new Float32Array(n * 4), R = new Rng('squall'); for (let i = 0; i < n; i++) {
      const k = i < crest ? CREST : i < crest + curls ? CURL : i % 5 < 3 ? STREAK : DRIFT, j = k === CREST ? i : i - crest, across = k === CREST ? ((j + R.range(0.2, 0.8)) / crest) * 2 - 1 : k === CURL ? ((j + 0.5) / curls) * 1.7 - 0.85 + R.range(-0.06, 0.06) : R.range(-1, 1);
      a.set([across, k === CREST ? (j % 2) * 1.5 + R.range(0, 0.7) : k === CURL ? R.range(-0.5, 0.7) : k === DRIFT ? 2.5 + 15 * R.next() ** 1.3 : 0, k === CREST ? R.range(0.35, 0.85) + (j % 2) * 0.45 : k === CURL ? R.range(1.9, 2.7) : k === DRIFT ? R.range(0.1, 0.5) : R.range(0.25, 1.5), R.next()], i * 4);
      b.set(k === CREST ? [R.range(1.5, 2.1), R.range(1.15, 1.6), CREST, 0] : k === CURL ? [R.range(2.4, 3.4), 0, CURL, 0] : k === DRIFT ? [R.range(1.3, 2.4), R.range(0.45, 0.8), DRIFT, 0] : [R.range(2.0, 4.6), R.range(0.10, 0.24), STREAK, R.range(0.6, 1.2)], i * 4); if (k === CURL) b[i * 4 + 1] = b[i * 4] * 0.5; }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ name: 'squall', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, ...this.u, uTime: U.uTime, uNight: U.uNight, uResolution: U.uResolution },
      // uA: where it began, the ground there, how far the front has come · uD: heading, half width, strength · aA: across -1..1, how far behind the crest, height, chance · aB: half length, half height, what, pace
      vertexShader: /* glsl */`uniform vec4 uA, uD; uniform vec2 uLean; uniform float uTime; uniform vec2 uResolution; uniform vec3 uCelDir; attribute vec4 aA, aB; varying vec2 vP; varying vec4 vK; varying vec2 vL;
        void main(){ vP = position.xy; vec2 d = uD.xy, s = vec2(d.y, -d.x); float r = uD.z, big = r/9., ty = aB.z, on = 1., bow = 3.4*big*aA.x*aA.x, lat = aA.x*r, run = r*.9 - bow - aA.y*big; vec4 mv;
          if (ty > .5 && ty < 1.5){ // along the ground, faster than the front: each comes from behind, runs through the crest and a little out in front of it
            float c = fract(uTime*.62*aB.w + aA.w*7.); run = mix(-r*1.25, r*.9 - bow + 3.2, c); on = smoothstep(0., .22, c)*smoothstep(1., .86, c); lat = aA.x*r*.96 + .25*sin(aA.w*40. + uTime);
            vec2 xz = uA.xy + d*(uA.w + run + position.x*aB.x*big) + s*(lat + position.y*aB.y); mv = viewMatrix*vec4(xz.x, uA.z + uLean.x*(run + position.x*aB.x*big) + uLean.y*lat + aA.z, xz.y, 1.); vL = vec2(0., 1.);
          } else { float roll = sin(uTime*3.1 + aA.w*17.); lat += .35*sin(uTime*2.1 + aA.w*31.); vec2 xz = uA.xy + d*(uA.w + run + .3*roll) + s*lat; mv = viewMatrix*vec4(xz.x, uA.z + uLean.x*run + uLean.y*lat + aA.z*mix(1., big, .6) + .22*roll*step(ty, 2.5), xz.y, 1.);
            vec2 ax = normalize((viewMatrix*vec4(d.x, 0., d.y, 0.)).xy + 1e-5), ay = vec2(-ax.y, ax.x); if (ay.y < 0.) ay = -ay; float k = mix(.45, 1., big)*(ty < .5 ? .85 + .15*(1. - aA.x*aA.x) : 1.); mv.xy += ax*position.x*aB.x*k + ay*position.y*aB.y*k; mv.z += .6; vec2 l = (viewMatrix*vec4(uCelDir, 0.)).xy + 1e-4; vL = normalize(vec2(dot(l, ax), dot(l, ay))); on = ty > 2.5 ? smoothstep(18., 6., aA.y) : 1.; }
          vK = vec4(aA.w, ty, uD.w*on*smoothstep(1.02, .86, abs(aA.x)*.94), aB.y*projectionMatrix[1][1]*uResolution.y*.5/max(-mv.z, .1)); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`${CEL_GLSL} ${PUFF_GLSL} uniform float uTime, uNight; varying vec2 vP, vL; varying vec4 vK;
        void main(){ vec3 p = mix(vec3(.92, .96, 1.), vec3(.60, .73, .98), uNight*.55); float a, s;
          if (vK.y > 2.5){ vec2 q = puffShape(vP, vK.x, fract(vK.x + uTime*.25), vK.w, vL); a = q.x*.34; s = q.y; }
          else if (vK.y > 1.5){ // the pen stroke of the wind: a long line that rolls itself up at its front end
            vec2 q = vec2(vP.x*2., vP.y) - vec2(.95, .05); float R0 = .78, aw = .02 + 1.6/max(vK.w, 8.), d = 9., l = 0.; if (q.x < 0.){ d = abs(q.y + R0 + .05*sin(q.x*2.4)*q.x); l = q.x + 2.95; }
            float th = atan(q.x, -q.y); th += th < 0. ? 6.2832 : 0.; float r = length(q); for (int i = 0; i < 2; i++){ float t2 = th + 6.2832*float(i), rr = R0*(1. - t2*.088), e = abs(r - rr); if (rr > .08 && e < d){ d = e; l = 2.95 + t2*.56; } }
            float w = .085*smoothstep(9.4, 6., l)*smoothstep(0., 2.2, l)*(.72 + .28*sin(uTime*2.3 + vK.x*20.)); a = smoothstep(w + aw, w - aw*.5, d)*smoothstep(.01, .03, w)*.95*vK.z; if (a < .012) discard; gl_FragColor = vec4(mix(p*1.12, celShade(p, 1.)*1.25, .8)*a, a); return; }
          else if (vK.y > .5){ // a brush stroke: thick where it goes, thin where it came from
            float x = vP.x, w = smoothstep(-1., .62, x)*sqrt(max(0., 1. - pow(max(0., (x - .62)/.38), 2.))), aa = 1.5/max(vK.w, 1.); a = smoothstep(w + aa, w - aa, abs(vP.y))*smoothstep(0., .08, w)*(.20 + .75*smoothstep(-1., .5, x))*min(1., vK.w*.9); s = 1.; p *= 1.06; }
          else { vec2 q = puffShape(vP, vK.x, fract(vK.x + uTime*.25), vK.w, vL); a = q.x*.74; s = q.y; }
          a *= vK.z; if (a < .012) discard; vec3 c = mix(p*uCelKey*1.05, celShade(p, 1.)*1.08, s); gl_FragColor = vec4(c*a, a); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.name = 'squall'; this.mesh.userData.noFit = true; this.mesh.visible = false;
  }
  /** he draws breath: the snow on the ground begins to run where it will blow */
  warn(e: Lane): void { uFells.uLane.value.set(e.x, e.z, 0, 0); uFells.uLaneD.value.set(e.dir ?? Math.PI / 2, e.len ?? 90); uFells.uGustR.value = e.r; this.tell = Math.max(0.3, e.dur ?? 2.2); this.told = 0; }
  blow(e: Lane): void { Object.assign(this.g, { x: e.x, z: e.z, r: e.r, dur: Math.max(0.5, e.dur ?? 5), dir: e.dir ?? Math.PI / 2, len: e.len ?? 90, t: 0 }); if (this.quiet) return; uFells.uLane.value.x = e.x; uFells.uLane.value.y = e.z; uFells.uLaneD.value.set(this.g.dir, this.g.len); uFells.uGustR.value = e.r; }
  /** 0..1 how hard it blows just now */
  update(dt: number): number {
    const g = this.g, L = uFells.uLane.value; if (!this.quiet && this.told >= 0) { this.told += dt; L.z = smooth(0, 0.35 * this.tell, this.told) * smooth(this.tell + 1.4, this.tell + 0.2, this.told); if (this.told > this.tell + 1.5) this.told = -1; }
    if (g.t < 0) { if (!this.quiet) uFells.uGust.value.w = L.w = 0; this.mesh.visible = false; return 0; }
    g.t += dt; const k = g.t / g.dur; if (k > 1.25) { g.t = -1; return 0; } const f = smooth(0, 0.06, k) * smooth(1.25, 1, k), way = clamp01(k) * g.len + Math.max(0, k - 1) * g.len * 0.6, dx = Math.sin(g.dir), dz = Math.cos(g.dir), x = g.x + dx * way, z = g.z + dz * way, r = g.r, h = (u: number, v: number): number => on(x + dx * u + dz * v, z + dz * u - dx * v), h0 = (h(0, 0) * 2 + h(r, 0) + h(-r, 0) + h(0, r * 0.7) + h(0, -r * 0.7)) / 6;
    this.u.uA.value.set(g.x, g.z, h0, way); this.u.uD.value.set(dx, dz, r, f); this.u.uLean.value.set((h(r, 0) - h(-r, 0)) / (2 * r), (h(0, r) - h(0, -r)) / (2 * r)); if (!this.quiet) { uFells.uGust.value.set(x, z, g.dir, f); L.w = f; } this.mesh.visible = true; return f;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); uFells.uGust.value.w = 0; uFells.uLane.value.set(0, 0, 0, 0); }
}
