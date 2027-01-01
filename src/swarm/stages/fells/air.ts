/** The giant's breath: a front of blown snow that crosses the plain once in a while. Puffs and long streaks in one instanced draw call that sleeps (hidden) between two. `quiet` = it only looks like one: what comes out of his mouth before it. */
import * as THREE from 'three';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { PUFF_GLSL } from '@/render/water/puffs';
import { Rng } from '@/core/rng';
import { clamp01, smooth } from '@/core/math';
import { height } from './land';
import { uFells } from './snow';

export class Squall {
  readonly mesh: THREE.Mesh; private g = { x: 0, z: 0, dir: Math.PI / 2, r: 9, len: 90, dur: 5, t: -1 }; private u = { uA: { value: new THREE.Vector4(0, 0, 0, 0) }, uD: { value: new THREE.Vector4(1, 0, 9, 0) } };
  constructor(low: boolean, private quiet = false) {
    const n = low ? 90 : 190, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4), R = new Rng('squall'); for (let i = 0; i < n; i++) { const curl = i % 11 === 5, streak = i % 3 === 0 && !curl, back = R.next() ** 1.5 * (curl ? 13 : 17); a.set([R.range(-1, 1) * (curl ? 0.8 : 1), back, curl ? R.range(1.2, 2.6) : streak ? R.range(0.3, 2.6) : R.range(0.0, 1.5) * (1 - back / 24), R.next()], i * 4); b.set(curl ? [R.range(3.0, 4.6), 0, 2, R.range(0, 1)] : streak ? [R.range(2.4, 5), R.range(0.05, 0.11), 1, R.range(0.2, 1.4)] : [R.range(1.4, 3.2), R.range(0.7, 1.35), 0, R.range(-0.4, 0.8)], i * 4); if (curl) b[i * 4 + 1] = b[i * 4] * 0.5; }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ name: 'squall', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, ...this.u, uTime: U.uTime, uNight: U.uNight, uResolution: U.uResolution },
      vertexShader: /* glsl */`uniform vec4 uA, uD; uniform float uTime; uniform vec2 uResolution; uniform vec3 uCelDir; attribute vec4 aA, aB; varying vec2 vP; varying vec4 vK; varying vec2 vL;
        void main(){ vP = position.xy; vec2 d = uD.xy, s = vec2(d.y, -d.x); float run = uA.w + aB.w*2.*sin(uTime*1.7 + aA.w*20.), lat = aA.x*uD.z + .9*sin(uTime*2.1 + aA.w*31. + aA.y*.4); vec2 xz = uA.xy + d*(run - aA.y) + s*lat; float y = uA.z + aA.z + .35 + .5*sin(uTime*2.6 + aA.w*17.);
          float e = smoothstep(1., .75, abs(aA.x)); vec4 mv = viewMatrix*vec4(xz.x, y, xz.y, 1.); vec2 ax = normalize((viewMatrix*vec4(d.x, 0., d.y, 0.)).xy + 1e-5), ay = vec2(-ax.y, ax.x); float k = .6 + .4*e; mv.xy += ax*position.x*aB.x*k + ay*position.y*aB.y*k; mv.z += .8;
          vK = vec4(aA.w, aB.z, uD.w*mix(.35, 1., e)*smoothstep(18., 9., aA.y), aB.y*projectionMatrix[1][1]*uResolution.y*.5/max(-mv.z, .1)); vec2 l = (viewMatrix*vec4(uCelDir, 0.)).xy + 1e-4; vL = normalize(vec2(dot(l, ax), dot(l, ay))); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`${CEL_GLSL} ${PUFF_GLSL} uniform float uTime, uNight; varying vec2 vP, vL; varying vec4 vK;
        void main(){ vec3 p = mix(vec3(.90, .94, 1.), vec3(.62, .74, .98), uNight*.55); float a, s;
          if (vK.y > 1.5){ // the pen stroke of the wind: a long line that rolls itself up at the end
            vec2 q = vec2(vP.x*2., vP.y*(vK.x > .5 ? 1. : -1.)) - vec2(.95, .05); float R0 = .78, aw = .02 + 1.6/max(vK.w, 8.), d = 9., l = 0.; if (q.x < 0.){ d = abs(q.y + R0 + .05*sin(q.x*2.4)*q.x); l = q.x + 2.95; }
            float th = atan(q.x, -q.y); th += th < 0. ? 6.2832 : 0.; float r = length(q); for (int i = 0; i < 2; i++){ float t2 = th + 6.2832*float(i), rr = R0*(1. - t2*.088), e = abs(r - rr); if (rr > .08 && e < d){ d = e; l = 2.95 + t2*.56; } }
            float go = fract(uTime*.55 + vK.x*7.3)*13., w = .075*smoothstep(9.2, 6., l)*smoothstep(go - 6., go - 3., l)*smoothstep(go, go - .6, l); a = smoothstep(w + aw, w - aw*.5, d)*smoothstep(.01, .03, w)*.95*vK.z; if (a < .012) discard; gl_FragColor = vec4(mix(p*1.12, celShade(p, 1.)*1.2, .8)*a, a); return; }
          if (vK.y > .5){ float w = 1. - vP.x*vP.x; a = smoothstep(1., .5, abs(vP.y)/max(w, .02))*.55*w; s = 1.; } else { vec2 q = puffShape(vP, vK.x, fract(vK.x + uTime*.25), vK.w, vL); a = q.x*.46; s = q.y; }
          a *= vK.z; if (a < .012) discard; vec3 c = mix(p*uCelKey*1.05, celShade(p, 1.)*1.05, s); gl_FragColor = vec4(c*a, a); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.name = 'squall'; this.mesh.userData.noFit = true; this.mesh.visible = false;
  }
  blow(e: { x: number; z: number; r: number; dur: number; dir?: number; len?: number }): void { Object.assign(this.g, { x: e.x, z: e.z, r: e.r, dur: Math.max(0.5, e.dur), dir: e.dir ?? Math.PI / 2, len: e.len ?? 90, t: 0 }); }
  /** 0..1 how hard it blows just now */
  update(dt: number): number {
    const g = this.g; if (g.t < 0) { if (!this.quiet) uFells.uGust.value.w = 0; this.mesh.visible = false; return 0; }
    g.t += dt; const k = g.t / g.dur; if (k > 1.25) { g.t = -1; return 0; } const f = smooth(0, 0.08, k) * smooth(1.25, 1, k), way = clamp01(k) * g.len + Math.max(0, k - 1) * g.len * 0.6, dx = Math.sin(g.dir), dz = Math.cos(g.dir), x = g.x + dx * way, z = g.z + dz * way;
    this.u.uA.value.set(g.x, g.z, height(Math.max(-55, Math.min(55, x)), Math.max(-55, Math.min(55, z))), way); this.u.uD.value.set(dx, dz, g.r, f); if (!this.quiet) { uFells.uGust.value.set(x, z, g.dir, f); uFells.uGustR.value = g.r; } this.mesh.visible = true; return f;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); uFells.uGust.value.w = 0; }
}
