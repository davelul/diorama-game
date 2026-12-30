/** Water that leaves the island and never arrives: a pond, its fall, and two springs that come out of the bare rock. Also smoke, and the lamps somebody lost in the clouds. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { createWaterfall } from '@/render/water';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { PUFF_GLSL } from '@/render/water/puffs';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { Rng } from '@/core/rng';
import { damp, lerp, smooth } from '@/core/math';
import { LAMP, PLACES, POND_Y, pondSd, shore } from './land';
import type { Loop } from './isles';
import type { CloudSea } from './sea';

/** The pond: one flat pane of paint, light at the shore and deeper in the middle, a few drawn rings, and streaks that gather speed toward the lip. */
class Pond {
  readonly mesh: THREE.Mesh; private mat: THREE.ShaderMaterial;
  constructor() {
    const s = 0.14, x0 = 20, z0 = 6.6, nx = 40, nz = 52, id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), pos: number[] = [], sd: number[] = [], idx: number[] = []; const v = (i: number, j: number): number => { const k = j * (nx + 1) + i; if (id[k] < 0) { id[k] = pos.length / 3; const x = x0 + i * s, z = z0 + j * s; pos.push(x, POND_Y, z); sd.push(pondSd(x, z)); } return id[k]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * s, z = z0 + (j + 0.5) * s; if (pondSd(x, z) > 0.3 || shore(x, z) > 0.02) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSd', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx); g.computeBoundingSphere();
    this.mat = new THREE.ShaderMaterial({
      name: 'cloudPond', toneMapped: false, uniforms: { ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS, uLip: { value: new THREE.Vector2(PLACES.lip.x, PLACES.lip.z) }, uMid: { value: new THREE.Vector2(PLACES.pond.x, PLACES.pond.z) } },
      vertexShader: 'attribute float aSd; varying vec3 p; varying float d; void main(){ p = position; d = aSd; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }',
      fragmentShader: /* glsl */`precision highp float; varying vec3 p; varying float d; uniform vec2 uLip, uMid; ${CEL_GLSL}${SUN_SHADOW_GLSL}
        void main(){
          float w = max(fwidth(d), 0.004), n = textureLod(tNoise, p.xz*0.10 + uTime*0.004, 1.0).r - 0.5, e = d + n*0.20, sh = sunShadow(p); vec2 q = p.xz - uLip; float r = length(q), run = smoothstep(2.8, 0.4, r);
          vec3 a = mix(vec3(0.15, 0.47, 0.88), vec3(0.24, 0.66, 0.95), smoothstep(-0.95 - w, -0.95 + w, e)); a = mix(a, vec3(0.52, 0.86, 0.98), smoothstep(-0.38 - w, -0.38 + w, e));
          // two rings that widen and thin out, one after the other, always from the same spring
          float ink = 0.0, rr = length(p.xz - uMid + vec2(0.35, 0.2)); for (int i = 0; i < 2; i++) { float t = fract(uTime*0.11 + float(i)*0.5), k = 0.045*(1.0 - t)*smoothstep(0.0, 0.1, t); ink = max(ink, smoothstep(k + w, k - w, abs(rr - 0.25 - 1.7*t))*step(0.003, k)); }
          // streaks run to the edge
          float an = atan(q.x, -q.y), st = textureLod(tNoise, vec2(an*0.55, log(r + 0.25)*0.35 + uTime*0.16), 0.0).g; ink = max(ink, run*smoothstep(0.58, 0.61, st));
          ink = max(ink, smoothstep(-0.10 - w, -0.10 + w, d + 0.04*sin(p.x*7.0 + uTime*0.8) + 0.03*sin(p.z*9.0 - uTime*0.6)));
          vec3 c = celPaint(mix(a, vec3(0.94, 1.0, 1.0), 0.85*ink), celRamp(sh), 1.0);
          // the sky lies on it as one slanted pane
          float gl = (p.x + p.z*0.6)*0.42 + 0.3*n; c = mix(c, uCelSky, 0.28*(smoothstep(0.42, 0.45, fract(gl)) - smoothstep(0.66, 0.69, fract(gl)))*(1.0 - run)*smoothstep(-0.3, -0.6, d));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'pond';
  }
  dispose(): void { this.mat.dispose(); this.mesh.geometry.dispose(); }
}

export class Falls {
  readonly group = new THREE.Group(); private pond = new Pond(); private falls: ReturnType<typeof createWaterfall>[] = [];
  constructor(engine: Engine, loops: Loop[]) {
    this.group.name = 'falls'; this.group.add(this.pond.mesh);
    // where the channel meets the rim
    let x = 23.3, z = 12.4; for (let i = 0; i < 40 && shore(x, z) < -0.05; i++) { x += 0.012; z += 0.03; } const e = 0.06, gx = shore(x + e, z) - shore(x - e, z), gz = shore(x, z + e) - shore(x, z - e);
    this.fall(engine, { x, y: POND_Y - 0.03, z, dir: Math.atan2(gx, gz) * 180 / Math.PI, width: 1.25, bottomY: -4.2, speed: 0.85, flow: 1, breakup: 0.28, mist: 1 });
    // threads that come out between the courses
    const thread = (isle: string, tx: number, tz: number, down: number, w: number, bottom: number): void => { const l = loops.find((q) => q.isle?.id === isle); if (!l) return; let best = l.pts[0], d = 1e9; for (const p of l.pts) { const q = (p.x - tx) ** 2 + (p.z - tz) ** 2; if (q < d) { d = q; best = p; } } this.fall(engine, { x: best.x + best.nx * 0.18, y: best.y - down, z: best.z + best.nz * 0.18, dir: Math.atan2(best.nx, best.nz) * 180 / Math.PI, width: w, bottomY: bottom, speed: 0.4, flow: 0.55, breakup: 0.95, mist: 0.6 }); };
    thread('hub', 5.4, 8.4, 0.95, 0.55, -4.0); thread('obs', -4.6, -11.2, 1.1, 0.7, -3.4);
  }
  private fall(engine: Engine, o: Parameters<typeof createWaterfall>[1]): void { const f = createWaterfall(engine, { pool: false, fade: true, kind: 'fjord', ...o }); this.falls.push(f); this.group.add(f.group); }
  update(dt: number, t: number): void { for (const f of this.falls) f.update(dt, t); }
  dispose(): void { this.pond.dispose(); for (const f of this.falls) f.dispose(); }
}

/** chimney smoke: a few drawn puffs with a light and a shade side, leaning with the wind */
export function smoke(at: [number, number, number][]): THREE.Mesh {
  const n = 7, R = new Rng('cloudsmoke'), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(at.length * n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = at.length * n; at.forEach((p, i) => { for (let k = 0; k < n; k++) a.set([p[0], p[1], p[2], (k + R.range(0.2, 0.8)) / n], (i * n + k) * 4); }); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'cloudsmoke', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, uTime: U.uTime, uResolution: U.uResolution },
    vertexShader: `attribute vec4 aO; uniform float uTime; uniform vec2 uResolution; varying vec2 q, L; varying vec3 k; uniform vec3 uCelDir; void main(){ float s = fract(aO.w*37.7), l = fract(aO.w + uTime*0.07); q = position.xy; vec3 c = aO.xyz; c.y += l*2.3; c.xz += vec2(0.940, 0.342)*pow(l, 1.4)*1.9 + 0.12*l*vec2(sin(uTime*0.5 + s*19.0), cos(uTime*0.43 + s*29.0)); float r = (0.13 + 0.34*pow(l, 0.7))*(0.85 + 0.3*s); vec4 v = viewMatrix*vec4(c, 1.0); k = vec3(l, s, r*projectionMatrix[1][1]*uResolution.y*0.5/max(0.1, -v.z)); L = normalize((viewMatrix*vec4(uCelDir, 0.0)).xy + 1e-4); v.xy += q*r; gl_Position = projectionMatrix*v; }`,
    fragmentShader: `${CEL_GLSL}${PUFF_GLSL} varying vec2 q, L; varying vec3 k; void main(){ vec2 t = puffShape(q, k.y, k.x, k.z, L); if (t.x < 0.01) discard; vec3 a = vec3(0.93, 0.91, 0.95); float o = t.x*0.92*smoothstep(1.0, 0.8, k.x); gl_FragColor = vec4(mix(celShade(a, 0.5), a*uCelKey, t.y)*o, o); }` }));
  m.frustumCulled = false; m.layers.set(LAYER.FX); m.name = 'smoke'; m.userData.noFit = true; return m;
}

/** Lamps drowned in the cloud: they come on at dusk. Slots 0..8 of the sea's glows; 9..11 belong to the storm */
export class Drowned {
  private k = 0; private at: [number, number, number, string, number][] = [[-7.8, -3.0, 11.2, '#ffb35c', 0.95], [7.6, -3.1, 7.6, '#ffab5a', 0.8], [-12.6, -3.0, -3.0, '#ff9a5c', 0.8], [11.2, -3.2, -5.6, '#ffc27a', 0.8], [13.2, -3.0, 14.6, '#ffb05c', 0.85], [-14.6, -3.2, -13.4, '#ff9f5a', 0.7], [23.4, -3.1, -1.4, '#ffc07a', 0.7], [-22.4, -3.0, 2.2, '#7fa6ff', 0.65]];
  constructor(private sea: CloudSea) { this.at.forEach(([x, y, z, c, k], i) => { const g = sea.glows[i]; g.x = x; g.y = y; g.z = z; g.r = lerp(5, 7.5, k); g.color.set(c); }); const g = sea.glows[8]; g.x = LAMP.x + 0.6; g.y = -2.2; g.z = LAMP.z + 5.4; g.r = 9; g.color.set('#ffae55'); }
  update(dt: number, t: number, night: number, lamp: number): void { this.k = damp(this.k, smooth(0.12, 0.6, night), 2, dt); this.at.forEach(([, , , , k], i) => { this.sea.glows[i].k = this.k * k * 2.3 * (0.82 + 0.18 * Math.sin(t * 0.7 + i * 2.1) * Math.sin(t * 0.31 + i)); }); this.sea.glows[8].k = 2.6 * this.k * lamp; }
}
