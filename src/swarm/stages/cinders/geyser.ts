/**
 * The dragon's breath. A tell makes the hot skin over that nostril swell; the burst sends up a column of hot ash and steam, a skirt of dust out to where it hurts, and leaves the hole glowing for a while.
 * Twelve vents, two instanced draw calls that sleep when nothing happens.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { PUFF_GLSL } from '@/render/water/puffs';
import { Batch, lathe, sheet, tube, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { smooth } from '@/core/math';
import { VENTS, height } from './land';

const N = VENTS.length, HOT = new THREE.Color('#ff9040');
export class Geysers {
  readonly group = new THREE.Group(); /** seconds until the burst, or since it (negative = swelling); 99 = asleep */ private t = new Float32Array(N).fill(99); private warn = new Float32Array(N).fill(1.5); private puffs: THREE.Mesh; private lungs: THREE.InstancedMesh; private uV = { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 99)) }; private m = new THREE.Matrix4(); private built: ReturnType<Batch['build']>; private live = true;
  constructor(low: boolean) {
    const b = new Batch({ seed: 'lungs', ground: null }); b.instanced(VENTS.map(([x, z], i) => ({ at: [x, height(x, z) + 0.30, z] as V3, rot: [0, i, 0] as V3, scale: [1, 1, 1] as V3 })), (q) => { q.add(lathe([[0.86, 0], [0.90, 0.10], [0.80, 0.34], [0.60, 0.52], [0.34, 0.62], [0, 0.66]], 18), ['matte', { emissive: 0.25, night: 0.3 }], { color: '#63304f', top: 'none' }); const dome = (r: number): number => 0.68 * Math.sqrt(Math.max(0, 1 - (r / 0.93) ** 2.2)); // a slit, like a nostril or an eye: hot in the middle, with the skin torn a little beside it
      for (const [w, l, up, c] of [[0.25, 1.50, 0.015, '#ff7a2a'], [0.13, 1.16, 0.035, '#ffd27a']] as const) q.add(sheet(3, 10, (u, v) => { const z = (v - 0.5) * l, x = (0.5 - u) * 2 * w * Math.sin(Math.PI * (0.02 + 0.96 * v)) ** 0.8 + 0.05 * Math.sin(v * 6.283); return [x, dome(Math.hypot(x, z)) + up, z]; }), 'glow.always', { color: c, top: 'none' });
      for (const s of [-1, 1]) q.add(tube(Array.from({ length: 9 }, (_, i): V3 => { const v = i / 8, z = (v - 0.5) * 1.56, x = s * (0.05 + 0.27 * Math.sin(Math.PI * v) ** 0.8) + 0.05 * Math.sin(v * 6.283); return [x, dome(Math.hypot(x, z)) + 0.02, z]; }), (t) => 0.02 + 0.075 * Math.sin(t * Math.PI), { around: 6, seg: 14 }), ['matte', { emissive: 0.2, night: 0.3 }], { color: '#8a4464', top: 'none' });
      for (const [x, z, a, l] of [[0.36, 0.22, 1.2, 0.34], [-0.34, -0.20, 4.4, 0.36], [0.30, -0.30, 2.0, 0.28], [-0.24, 0.34, 5.2, 0.26]] as const) { const on = (k: number): V3 => { const X = x + Math.sin(a + 0.5 * k) * l * k, Z = z + Math.cos(a + 0.5 * k) * l * k; return [X, dome(Math.hypot(X, Z)) + 0.012, Z]; }; q.add(tube([on(0), on(0.4), on(0.7), on(1)], (t) => 0.045 * (1 - 0.8 * t), { around: 5, seg: 6 }), 'glow.always', { color: '#ff7a2a', top: 'none' }); } }, { ground: null }); this.built = b.build(); this.group.add(this.built.group); let l!: THREE.InstancedMesh; this.built.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) { o.userData.keep = o.userData.noContact = true; o.castShadow = false; l ??= o as THREE.InstancedMesh; } }); this.lungs = l; l.instanceMatrix.setUsage(THREE.DynamicDrawUsage); l.frustumCulled = false;
    const per = low ? 18 : 34, n = N * per, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), c = new Float32Array(n * 4), R = new Rng('geyser'); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < N; i++) for (let k = 0; k < per; k++) { const o = (i * per + k) * 4, kind = k % 6 === 5 ? 2 : k % 3 === 1 ? 1 : 0, w = (k + R.next()) / per; a.set([i, kind, R.next(), w], o); c.set(kind === 0 ? [R.range(0, 6.28), R.range(0.0, 0.75), R.range(4.6, 8.6), R.range(0.75, 1.4)] : kind === 1 ? [w * 6.28 * 3, R.range(2.2, 3.1), R.range(0.2, 0.8), R.range(0.6, 1.0)] : [R.range(0, 6.28), R.range(1.2, 3.6), R.range(4, 9), R.range(0.07, 0.12)], o); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ name: 'geyser', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, uV: this.uV, uNight: U.uNight, uResolution: U.uResolution },
      vertexShader: /* glsl */`uniform vec4 uV[${N}]; uniform vec2 uResolution; uniform vec3 uCelDir; attribute vec4 aA, aB; varying vec2 vP, vL; varying vec4 vK; varying float vH;
        void main(){ vP = position.xy; vec4 v = uV[int(aA.x + .5)]; float born = aA.y > 1.5 ? aA.w*.8 : aA.y > .5 ? aA.w*.10 : aA.w*.95, life = aA.y > 1.5 ? 1.1 : aA.y > .5 ? .85 : .95, k = (v.w - born)/life;
          if (v.w > 40. || k <= 0. || k >= 1.){ gl_Position = vec4(2., 2., 2., 1.); return; }
          float e = 1. - pow(1. - k, 2.6), r = aA.y > .5 ? aB.y*e : aB.y*(.25 + 1.9*k*k), y = aA.y < .5 ? aB.z*e : aA.y < 1.5 ? .25 + aB.z*sin(k*3.1) : aB.z*e - 5.*k*k; vec3 p = v.xyz + vec3(sin(aB.x)*r, max(y, .05), cos(aB.x)*r); float s = aB.w*(aA.y < .5 ? .55 + 1.15*k : aA.y < 1.5 ? .7 + .7*k : 1. - k*.6);
          vec4 mv = viewMatrix*vec4(p, 1.); mv.xy += position.xy*s; vK = vec4(aA.z, aA.y, k, s*projectionMatrix[1][1]*uResolution.y*.5/max(-mv.z, .1)); vH = aA.y < .5 ? e : 1.; vL = normalize((viewMatrix*vec4(uCelDir, 0.)).xy + 1e-4); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`${CEL_GLSL} ${PUFF_GLSL} uniform float uNight; varying vec2 vP, vL; varying vec4 vK; varying float vH;
        void main(){ if (vK.y > 1.5){ float d = length(vP), f = smoothstep(1., .7, d); if (f < .02) discard; gl_FragColor = vec4(mix(vec3(2.6, .8, .16), vec3(3.4, 2.2, .8), step(d, .5))*f, f); return; }
          vec2 q = puffShape(vP, vK.x, vK.z, vK.w, vL); float a = q.x*smoothstep(1., .62, vK.z)*(vK.y < .5 ? .92 : .85); if (a < .015) discard; vec3 ash = mix(vec3(.80, .78, .90), vec3(.56, .56, .76), uNight*.7), c = mix(celShade(ash, 1.)*1.05, ash*uCelKey, q.y);
          // hot at the root: yellow, orange, then ash
          if (vK.y < .5){ float h = vH + (q.y - .5)*.16; c = mix(vec3(2.7, 1.5, .5), mix(vec3(1.9, .62, .22), c, step(.62, h)), step(.34, h)); } gl_FragColor = vec4(c*a, a); }` });
    this.puffs = new THREE.Mesh(g, m); this.puffs.frustumCulled = false; this.puffs.layers.set(LAYER.FX); this.puffs.name = 'geyser'; this.puffs.userData.noFit = true; this.group.add(this.puffs); VENTS.forEach(([x, z], i) => this.uV.value[i].set(x, height(x, z) + 0.2, z, 99));
  }
  private near(x: number, z: number): number { let b = -1, d = 2.2; VENTS.forEach(([a, c], i) => { const q = Math.hypot(a - x, c - z); if (q < d) { d = q; b = i; } }); return b; }
  tell(x: number, z: number, dur: number): void { const i = this.near(x, z); if (i >= 0 && Math.hypot(VENTS[i][0] - x, VENTS[i][1] - z) < 0.7) { this.t[i] = -Math.max(0.2, dur); this.warn[i] = Math.max(0.2, dur); this.live = true; } }
  burst(x: number, z: number): number { const i = this.near(x, z); if (i >= 0) { this.t[i] = 0; this.live = true; } return i; }
  /** returns how hard it blows just now, 0..1 */
  update(e: Engine, dt: number, time: number): number {
    if (!this.live) { this.puffs.visible = false; return 0; } let on = 0, any = false; const M = this.m;
    for (let i = 0; i < N; i++) { let t = this.t[i]; if (t < 90) { t += dt; if (t > 5) t = 99; else any = true; this.t[i] = t; } const v = this.uV.value[i]; v.w = t >= 0 ? t : 99; const [x, z] = VENTS[i];
      // the leather: slack, drawn tight and trembling, gone, and slowly back
      const k = t < 0 ? 1 + t / this.warn[i] : 0, s = t < 0 ? 0.42 + 1.35 * smooth(0, 1, k) + 0.07 * k * Math.sin(time * 38 + i) : t < 90 ? 0.42 * smooth(2.8, 4.6, t) : 0.42, w = t < 0 ? 1 + 0.20 * k : 1; M.makeRotationY(i).scale(new THREE.Vector3(w, Math.max(0.001, s), w)).setPosition(x, height(x, z) + 0.30, z); this.lungs.setMatrixAt(i, M);
      if (t >= 0 && t < 1.5) { const f = smooth(1.5, 0.2, t) * smooth(-0.02, 0.08, t); on = Math.max(on, f); e.lights.flash(x, v.y + 1.6, z, HOT, 46 * f, 10, 2.6); } }
    this.lungs.instanceMatrix.needsUpdate = true; this.puffs.visible = on > 0 || this.t.some((t) => t >= 0 && t < 2.4); if (!any) this.live = false; return on;
  }
  dispose(): void { this.built.dispose(); this.puffs.geometry.dispose(); (this.puffs.material as THREE.Material).dispose(); }
}
