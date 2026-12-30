/** Water that leaves the island and never arrives: a pond, its fall, a few drips, and the mist they turn into. Also smoke, and the lamps somebody lost in the clouds. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Motes, createWaterfall } from '@/render/water';
import { LAYER, U } from '@/render/shared';
import { SKY_GLSL, SKY_UNIFORMS } from '@/render/sky';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { Rng } from '@/core/rng';
import { damp, lerp, smooth } from '@/core/math';
import { LAMP, PLACES, POND_Y, pondSd, shore } from './land';
import type { Loop } from './isles';
import type { CloudSea } from './sea';

/** the pond: one flat pane over a real bowl. It looks down into what has been drawn already, so the bottom is the bottom */
class Pond {
  readonly mesh: THREE.Mesh; private mat: THREE.ShaderMaterial;
  constructor() {
    const s = 0.14, x0 = 20, z0 = 6.6, nx = 40, nz = 52, id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), pos: number[] = [], idx: number[] = []; const v = (i: number, j: number): number => { const k = j * (nx + 1) + i; if (id[k] < 0) { id[k] = pos.length / 3; pos.push(x0 + i * s, POND_Y, z0 + j * s); } return id[k]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * s, z = z0 + (j + 0.5) * s; if (pondSd(x, z) > 0.3 || shore(x, z) > 0.02) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere();
    this.mat = new THREE.ShaderMaterial({
      name: 'cloudPond', glslVersion: THREE.GLSL3, toneMapped: false, uniforms: { ...SKY_UNIFORMS, ...SUN_SHADOW_UNIFORMS, tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uCamPos: U.uCamPos, uSunDir: U.uSunDir, uSunColor: U.uSunColor, tNoise: U.tNoise, uTime: U.uTime, uWind: U.uWind, uLip: { value: new THREE.Vector2(PLACES.lip.x, PLACES.lip.z) } },
      vertexShader: 'out vec3 p; out float vz; void main(){ p = position; vec4 v = viewMatrix*vec4(p, 1.0); vz = -v.z; gl_Position = projectionMatrix*v; }',
      fragmentShader: /* glsl */`precision highp float; layout(location = 0) out vec4 o; in vec3 p; in float vz; uniform sampler2D tOpaque, tOpaqueDepth; uniform vec2 uResolution, uCamNearFar, uLip; uniform vec3 uCamPos, uSunColor;
        ${SKY_GLSL}${SUN_SHADOW_GLSL}
        float lin(vec2 u){ float z = textureLod(tOpaqueDepth, u, 0.0).r, n = uCamNearFar.x, f = uCamNearFar.y; return n*f/(f - z*(f - n)); }
        float hgt(vec2 q, float run){ vec2 fl = (uLip - p.xz)*0.02; float a = textureLod(tNoise, q*0.21 + uWind.xy*uTime*0.02, 0.0).r + textureLod(tNoise, q*0.33 - uWind.yx*uTime*0.017, 0.0).g*0.6; float t = fract(uTime*0.35), b = mix(textureLod(tNoise, q*0.5 - fl*t*6.0, 0.0).g, textureLod(tNoise, q*0.5 - fl*(t - 1.0)*6.0, 0.0).g, t); return mix(a*0.030, b*0.09, run); }
        void main(){
          vec2 u = gl_FragCoord.xy/uResolution; vec3 V = normalize(uCamPos - p); float run = smoothstep(2.6, 0.2, length(p.xz - uLip)), e = 0.05;
          float h0 = hgt(p.xz, run); vec3 N = normalize(vec3(h0 - hgt(p.xz + vec2(e, 0.0), run), e, h0 - hgt(p.xz + vec2(0.0, e), run)));
          float d0 = lin(u) - vz; if (d0 < 0.0) discard; vec2 u2 = u + N.xz*vec2(1.0, -1.0)*0.05*min(d0*2.0, 1.0); float d = lin(u2) - vz; if (d < 0.0) { d = d0; u2 = u; }
          float len = d*length(uCamPos - p)/vz, deep = len*V.y; vec3 c = textureLod(tOpaque, u2, 0.0).rgb; float sh = sunShadow(p);
          vec3 day = uSunColor*0.3183*sh*uSunDir.y + skyIrradiance(vec3(0.0, 1.0, 0.0))*0.3183; c = c*exp(-len*vec3(1.35, 0.42, 0.36)) + vec3(0.10, 0.34, 0.38)*day*(1.0 - exp(-len*0.9));
          float F = 0.02 + 0.98*pow(1.0 - max(dot(N, V), 0.0), 5.0); c = mix(c, skyRadiance(reflect(-V, N), 0.06), F); vec3 H = normalize(V + uSunDir); float q = max(dot(N, H), 0.0); c += uSunColor*sh*2.6*pow(q, 700.0);
          float fo = smoothstep(0.52, 0.72, textureLod(tNoise, p.xz*0.7 + (p.xz - uLip)*0.05*fract(uTime*0.4), 0.0).g + run*0.35 - 0.18)*run*0.55 + 0.35*smoothstep(0.05, 0.0, deep)*smoothstep(0.35, 0.6, textureLod(tNoise, p.xz*1.3, 0.0).r); c = mix(c, day*0.92, fo);
          o = vec4(mix(textureLod(tOpaque, u, 0.0).rgb, c, smoothstep(0.0, 0.035, d0)), 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'pond'; this.mesh.layers.set(LAYER.REFRACT);
  }
  dispose(): void { this.mat.dispose(); this.mesh.geometry.dispose(); }
}

export class Falls {
  readonly group = new THREE.Group(); private pond = new Pond(); private falls: ReturnType<typeof createWaterfall>[] = []; private motes: Motes[] = [];
  constructor(engine: Engine, loops: Loop[]) {
    this.group.name = 'falls'; this.group.add(this.pond.mesh);
    // where the channel meets the rim
    let x = 23.3, z = 12.4; for (let i = 0; i < 40 && shore(x, z) < -0.05; i++) { x += 0.012; z += 0.03; } const e = 0.06, gx = shore(x + e, z) - shore(x - e, z), gz = shore(x, z + e) - shore(x, z - e);
    this.fall(engine, { x, y: POND_Y - 0.03, z, dir: Math.atan2(gx, gz) * 180 / Math.PI, width: 1.05, bottomY: -3.4, speed: 0.85, flow: 0.95, breakup: 0.72, mist: 1 });
    // threads that come out between the courses
    const thread = (isle: string, tx: number, tz: number, down: number, w: number, bottom: number): void => { const l = loops.find((q) => q.isle?.id === isle); if (!l) return; let best = l.pts[0], d = 1e9; for (const p of l.pts) { const q = (p.x - tx) ** 2 + (p.z - tz) ** 2; if (q < d) { d = q; best = p; } } this.fall(engine, { x: best.x + best.nx * 0.18, y: best.y - down, z: best.z + best.nz * 0.18, dir: Math.atan2(best.nx, best.nz) * 180 / Math.PI, width: w, bottomY: bottom, speed: 0.4, flow: 0.55, breakup: 0.95, mist: 0.6 }); };
    thread('hub', 5.4, 8.4, 0.85, 0.34, -2.9); thread('obs', -4.6, -11.2, 1.1, 0.42, -2.2); if (engine.quality.name !== 'low') thread('dock', -22.6, 0.8, 0.8, 0.3, -2.8);
    // drops from the roots
    if (engine.quality.name !== 'low') for (const [a, n] of [['hub', 26], ['front', 20], ['sheep', 20]] as const) { const l = loops.find((q) => q.isle?.id === a); if (!l) continue; const p = l.pts.reduce((m, q) => (q.z > m.z ? q : m), l.pts[0]); const m = new Motes(engine, { kind: 'drops', count: n, from: [p.x - 3, p.y - 2.4, p.z - 1.0], to: [p.x + 3, p.y - 2.4, p.z - 1.0], size: 0.03 }); this.motes.push(m); this.group.add(m.object); }
  }
  private fall(engine: Engine, o: Parameters<typeof createWaterfall>[1]): void { const f = createWaterfall(engine, { pool: false, fade: true, ...o }); this.falls.push(f); this.group.add(f.group); }
  update(dt: number, t: number): void { for (const f of this.falls) f.update(dt, t); }
  dispose(): void { this.pond.dispose(); for (const f of this.falls) f.dispose(); for (const m of this.motes) m.dispose(); }
}

/** thin chimney smoke, leaning with the wind */
export function smoke(at: [number, number, number][]): THREE.Mesh {
  const n = 14, R = new Rng('cloudsmoke'), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(at.length * n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = at.length * n; at.forEach((p, i) => { for (let k = 0; k < n; k++) a.set([p[0], p[1], p[2], (k + R.range(0, 0.6)) / n], (i * n + k) * 4); }); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'cloudsmoke', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uWind: U.uWind, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid, tNoise: U.tNoise },
    vertexShader: `attribute vec4 aO; uniform float uTime; uniform vec4 uWind; varying vec2 q, k; void main(){ float s = fract(aO.w*37.7), l = fract(aO.w + uTime*0.075); k = vec2(l, s); q = position.xy; vec3 c = aO.xyz; float h = l*(2.6 - uWind.z); c.y += h; c.xz += uWind.xy*uWind.z*pow(l, 1.4)*4.0 + 0.16*l*vec2(sin(uTime*0.8 + s*19.0 + h), cos(uTime*0.7 + s*29.0 + h)); float r = 0.07 + 0.46*pow(l, 0.8)*(0.8 + 0.4*s); vec4 v = viewMatrix*vec4(c, 1.0); v.xy += q*r; gl_Position = projectionMatrix*v; }`,
    fragmentShader: `uniform vec3 uSunColor, uSkyMid; uniform sampler2D tNoise; varying vec2 q, k; void main(){ float d = length(q); if (d > 1.0) discard; float t = texture2D(tNoise, q*0.2 + vec2(k.y*7.0, k.y*3.0 - k.x*0.4)).r, a = smoothstep(1.0, 0.15, d + (t - 0.5)*0.9)*0.28*smoothstep(0.0, 0.08, k.x)*pow(1.0 - k.x, 1.6); gl_FragColor = vec4((uSunColor*0.16 + uSkyMid*0.6)*a, a); }` }));
  m.frustumCulled = false; m.layers.set(LAYER.FX); m.name = 'smoke'; m.userData.noFit = true; return m;
}

/** Lamps drowned in the cloud: they come on at dusk. Slots 0..8 of the sea's glows; 9..11 belong to the storm */
export class Drowned {
  private k = 0; private at: [number, number, number, string, number][] = [[-7.8, -3.0, 11.2, '#ffb35c', 0.95], [7.6, -3.1, 7.6, '#ffab5a', 0.8], [-12.6, -3.0, -3.0, '#ff9a5c', 0.8], [11.2, -3.2, -5.6, '#ffc27a', 0.8], [13.2, -3.0, 14.6, '#ffb05c', 0.85], [-14.6, -3.2, -13.4, '#ff9f5a', 0.7], [23.4, -3.1, -1.4, '#ffc07a', 0.7], [-22.4, -3.0, 2.2, '#7fa6ff', 0.65]];
  constructor(private sea: CloudSea) { this.at.forEach(([x, y, z, c, k], i) => { const g = sea.glows[i]; g.x = x; g.y = y; g.z = z; g.r = lerp(5, 7.5, k); g.color.set(c); }); const g = sea.glows[8]; g.x = LAMP.x + 0.6; g.y = -2.2; g.z = LAMP.z + 5.4; g.r = 9; g.color.set('#ffae55'); }
  update(dt: number, t: number, night: number, lamp: number): void { this.k = damp(this.k, smooth(0.12, 0.6, night), 2, dt); this.at.forEach(([, , , , k], i) => { this.sea.glows[i].k = this.k * k * 2.3 * (0.82 + 0.18 * Math.sin(t * 0.7 + i * 2.1) * Math.sin(t * 0.31 + i)); }); this.sea.glows[8].k = lerp(0.35, 2.6, this.k) * lamp; }
}
