/** Water that leaves the island and never arrives: a pond, its fall, a few drips, and the mist they turn into. Also smoke, and the lamps somebody lost in the clouds. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Motes, createWater, createWaterfall } from '@/render/water';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { damp, lerp, smooth } from '@/core/math';
import { LAMP, POND_Y, ground, shore } from './land';
import type { Loop } from './isles';
import type { CloudSea } from './sea';

export class Falls {
  readonly group = new THREE.Group(); private water; private falls: ReturnType<typeof createWaterfall>[] = []; private motes: Motes[] = [];
  constructor(engine: Engine, loops: Loop[]) {
    this.group.name = 'falls'; this.water = createWater(engine, { kind: 'pond', bed: (x, z) => (shore(x, z) > -0.16 ? POND_Y + 0.5 : ground(x, z)), waterY: POND_Y, bounds: { type: 'circle', r: 29 }, rect: [20.2, 6.9, 25.2, 13.6], side: false, swell: null, global: false }); this.group.add(this.water.group);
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
  update(dt: number, t: number): void { this.water.update(dt, t); for (const f of this.falls) f.update(dt, t); }
  dispose(): void { this.water.dispose(); for (const f of this.falls) f.dispose(); for (const m of this.motes) m.dispose(); }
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
  private k = 0; private at: [number, number, number, string, number][] = [[-9.6, -3.0, 15.8, '#ffb35c', 0.9], [7.6, -3.1, 7.2, '#ffab5a', 0.8], [-12.6, -3.0, -3.0, '#ff9a5c', 0.75], [11.2, -3.2, -5.6, '#ffc27a', 0.75], [14.0, -3.0, 16.6, '#ffb05c', 0.85], [-24.8, -3.2, -12.5, '#ff9f5a', 0.7], [25.8, -3.1, 3.6, '#ffc07a', 0.7], [-24.6, -3.0, 15.6, '#7fa6ff', 0.6]];
  constructor(private sea: CloudSea) { this.at.forEach(([x, y, z, c, k], i) => { const g = sea.glows[i]; g.x = x; g.y = y; g.z = z; g.r = lerp(5, 7.5, k); g.color.set(c); }); const g = sea.glows[8]; g.x = LAMP.x + 0.6; g.y = -2.2; g.z = LAMP.z + 5.4; g.r = 9; g.color.set('#ffae55'); }
  update(dt: number, t: number, night: number, lamp: number): void { this.k = damp(this.k, smooth(0.12, 0.6, night), 2, dt); this.at.forEach(([, , , , k], i) => { this.sea.glows[i].k = this.k * k * 2.3 * (0.82 + 0.18 * Math.sin(t * 0.7 + i * 2.1) * Math.sin(t * 0.31 + i)); }); this.sea.glows[8].k = lerp(0.35, 2.6, this.k) * lamp; }
}
