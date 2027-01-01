/**
 * Clouds that carry. The rails leave the island on them at both ends and run into a bank that is taller than the gate, so the dragon comes out of a cloud and goes back into one; and there is a stair of them in the town that ends in the air.
 * Heaps of round billows, every one shaded by pkCloud like the clouds in the sky, so near and far are the same stuff. Solid (they hide what is inside them), dissolving in flakes where they come to an end. One mesh, one draw call.
 */
import * as THREE from 'three';
import { HANG_FRAG, HANG_VERT, bob, hangUniforms } from '@/kit/island';
import { LAYER } from '@/render/shared';
import { Rng } from '@/core/rng';
import { noise2 } from '@/core/math';
import { RAIL_N, RAIL_Z, UPPER, pavement } from './plan';

type V3 = [number, number, number];
interface Puff { c: V3; s: V3; /** 0 whole .. 1 gone */ fade: number; /** foot and top of the cloud it belongs to */ y0: number; y1: number; bob: number }
/** the stair in the air by the old wall: seven steps. Middle of each, for marvels.ts to lay a slab on */
export const STEPS: V3[] = Array.from({ length: 7 }, (_, k): V3 => { const t = k / 6, a = -0.9 + t * 2.5; return [22.4 + Math.cos(a) * 1.42 * (1 - 0.1 * t) - 0.1, pavement(22.5, -14) + 0.28 + t * 2.2, -14 - Math.sin(a) * 1.42]; });
export const STAIR_AT = { x: 22.5, z: -14, r: 2.2 };

export class Clouds {
  private list: Puff[] = []; private R = new Rng('clouds that carry');
  puff(c: V3, s: V3 | number, o: { fade?: number; y0?: number; y1?: number; bob?: number } = {}): this { const q: V3 = typeof s === 'number' ? [s, s * 0.86, s] : s; this.list.push({ c, s: q, fade: o.fade ?? 0, y0: o.y0 ?? c[1] - q[1], y1: o.y1 ?? c[1] + q[1], bob: o.bob ?? 0 }); return this; }
  /** a heap: a few great billows, smaller ones on their shoulders, low ones round the foot. `fade` by place */
  bank(c: V3, w: number, h: number, d: number, o: { n?: number; fade?: (x: number) => number; seed?: number } = {}): this {
    const R = this.R, n = o.n ?? 7, f = o.fade ?? ((): number => 0), y0 = c[1] - h * 0.35, y1 = c[1] + h; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R.range(-0.3, 0.3), q = i === 0 ? 0 : R.range(0.45, 0.8), x = c[0] + Math.cos(a) * w * 0.5 * q, z = c[2] + Math.sin(a) * d * 0.5 * q, r = (i === 0 ? 0.50 : R.range(0.26, 0.38)) * Math.min(w, h * 1.3), y = c[1] + (i === 0 ? h * 0.5 : h * R.range(0.05, 0.42)); this.puff([x, y, z], [r * 1.08, r * 0.92, r], { fade: f(x), y0, y1, bob: bob(0.07, R.next()) });
      const m = i === 0 ? 5 : 3; for (let k = 0; k < m; k++) { const b = R.next() * 6.283, e = R.range(0.1, 0.95), s = r * R.range(0.34, 0.55), px = x + Math.cos(b) * Math.cos(e) * r * 0.86, pz = z + Math.sin(b) * Math.cos(e) * r * 0.86; this.puff([px, y + Math.sin(e) * r * 0.78, pz], s, { fade: f(px), y0, y1, bob: bob(0.05, R.next()) }); } } return this;
  }
  /** a long low head, as they lie on the sea: one crest and its shoulders, for what is only seen from far */
  heap(c: V3, w: number, h: number, d: number): this { const R = this.R, y0 = c[1] - 1.5, y1 = c[1] + h; for (let k = 0; k < 9; k++) { const u = k ? R.range(-0.5, 0.5) : 0, v = k ? R.range(-0.5, 0.5) : 0, q = 1 - 0.75 * (u * u + v * v) * 2, r = Math.max(1.2, h * (k ? R.range(0.42, 0.72) : 0.85) * q); this.puff([c[0] + u * w, c[1] + r * 0.2 + (k ? 0 : h * 0.12), c[2] + v * d], [r * R.range(1.25, 1.6), r, r * 1.2], { y0, y1, bob: bob(0.12, R.next()) }); } return this; }
  /** a causeway along x from a to b whose top lies at y: broad low billows, one row in the middle and broken ones at the sides */
  way(a: number, b: number, y: number, z: number, half: number, fade: (x: number) => number): this {
    const R = this.R, L = Math.abs(b - a), dir = Math.sign(b - a), y0 = y - 2.6, y1 = y + 0.9; for (let u = 0; u <= L; u += 1.15) { const x = a + dir * u, r = R.range(1.15, 1.45); this.puff([x, y - 0.12 - r * 0.62, z + R.range(-0.25, 0.25)], [r * 1.15, r * 0.62, half * R.range(0.92, 1.05)], { fade: fade(x), y0, y1, bob: 0 }); }
    for (let u = 0.3; u <= L; u += 0.95) for (const s of [-1, 1]) { const x = a + dir * (u + R.range(-0.3, 0.3)), r = R.range(0.5, 0.95), out = half * R.range(0.92, 1.22); this.puff([x, y - R.range(0.25, 0.7), z + s * out], [r * 1.15, r * 0.8, r], { fade: fade(x), y0, y1, bob: bob(0.06, R.next()) }); if (R.chance(0.55)) { const q = R.range(0.7, 1.15); this.puff([x + R.range(-0.4, 0.4), y - R.range(1.2, 2.3), z + s * half * R.range(0.3, 0.9)], [q * 1.2, q * 0.85, q], { fade: fade(x), y0, y1, bob: bob(0.08, R.next()) }); } } return this;
  }
  build(lite: boolean): THREE.Mesh {
    const pos: number[] = [], nor: number[] = [], a: number[] = [], ball = [2, 3, 5].map((d) => new THREE.IcosahedronGeometry(1, lite ? d - 1 : d).attributes.position.array as Float32Array);
    for (const p of this.list) { const g = ball[p.s[0] < 0.55 ? 0 : p.s[0] < 1.2 ? 1 : 2], ph = p.c[0] * 1.7 + p.c[2] * 2.3; for (let i = 0; i < g.length; i += 3) { const x = g[i], y = g[i + 1], z = g[i + 2], k = 1 + 0.16 * (noise2(x * 1.7 + ph, z * 1.7 + y * 2.1) - 0.5); pos.push(p.c[0] + x * p.s[0] * k, p.c[1] + y * p.s[1] * k, p.c[2] + z * p.s[2] * k); const nx = x / p.s[0], ny = y / p.s[1], nz = z / p.s[2], l = Math.hypot(nx, ny, nz); nor.push(nx / l, ny / l, nz / l); a.push(p.fade, p.bob, p.y0, p.y1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(a, 4)); g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({ name: 'raincity-clouds', toneMapped: false, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: hangUniforms(),
      vertexShader: /* glsl */`${HANG_VERT} attribute vec4 aC; varying vec3 vW, vN; varying vec4 vC; void main(){ vec3 p = hang(position, aC.y); vW = p; vN = normal; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`${HANG_FRAG} varying vec3 vW, vN; varying vec4 vC;
        float lump(vec3 p){ return sin(p.x * 2.1 + 1.3 * sin(p.z * 1.7)) * sin(p.y * 2.7 + sin(p.x * 1.9)) * sin(p.z * 2.3 + 1.1 * sin(p.y * 2.1)); }
        void main(){ float l = lump(vW * 0.9 + 3.0) * 0.5 + 0.28 * lump(vW * 2.3); if (vC.x > 0.001 && 0.5 + 0.62 * l < vC.x) discard;
          vec3 n = normalize(vN), V = normalize(uCamPos - vW); n = normalize(n + 0.20 * vec3(lump(vW * 1.5), lump(vW.zxy * 1.5 + 4.0), lump(vW.yzx * 1.5 + 9.0))); float h = clamp((vW.y - vC.z) / max(0.1, vC.w - vC.z), 0.0, 1.0);
          vec3 c = pkCloud(n, normalize(hangLight(vW) + vec3(0.0, 0.45, 0.0)), h, mix(0.62, 1.0, hangSun(vW))); float e = dot(normalize(vN), V), a = smoothstep(0.02, 0.30, e); a *= 1.0 - smoothstep(0.55, 1.0, vC.x); gl_FragColor = vec4(hangFar(c, vW) * a, a); }` });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'clouds that carry'; mesh.layers.set(LAYER.FX); mesh.renderOrder = 1; mesh.castShadow = false; mesh.userData.noFit = true; mesh.userData.noContact = true; return mesh;
  }
}
/** the dragon is drawn no further out than this: here it is deep inside the bank */
export const INSIDE = 38.2;
export function clouds(lite: boolean): THREE.Mesh {
  const c = new Clouds(); for (const [s, y, z] of [[1, pavement(29, RAIL_Z), RAIL_Z], [-1, UPPER, RAIL_N]] as [number, number, number][]) {
    const fade = (x: number): number => Math.min(1, Math.max(0, (Math.abs(x) - 40.5) / 6)) * 0.85; c.way(s * 30.3, s * 45, y, z, 1.9, fade);
    c.bank([s * 38.4, y + 0.2, z], 7.4, 6.6, 7.0, { n: 9 }); c.bank([s * 42.6, y - 0.4, z + 0.8], 5.5, 3.6, 5.5, { n: 5, fade }); c.bank([s * 36.2, y - 1.3, z + 3.4], 4.2, 2.4, 3.2, { n: 4 }); c.bank([s * 36.6, y - 1.0, z - 3.6], 4.4, 3.2, 3.2, { n: 4 });
    // the gate has its feet in it
    for (const e of [-1, 1]) c.bank([s * 31.0, y - 0.5, z + e * 2.9], 2.2, 1.5, 2.0, { n: 4 });
  }
  // the root stands in cloud: a collar of great soft heads round the keel, lower in front where the homes hang, broken on its outside
  const R = new Rng('collar'), N = lite ? 10 : 13; for (let i = 0; i < N; i++) { const a = (i / N) * 6.283 + R.range(-0.12, 0.12), sn = Math.sin(a), cs = Math.cos(a), far = R.range(0.9, 1.12), h = sn > 0.3 ? R.range(3.4, 4.6) : R.range(5, 8), x = cs * (sn > 0.3 ? 33 : 37) * far, z = sn * 36 * far; c.heap([x, sn > 0.3 ? -15.6 : -14.4, z], R.range(13, 18), h, R.range(7, 9)); }
  // and close against the rock, so that stone ends in white and not in blue
  for (const [x, z, w, h] of [[-21, 23, 12, 3.2], [-2.5, 21.5, 13, 3.4], [10, 21, 12, 3.0], [22, 22, 12, 3.2], [29, 6, 9, 3.4], [-29, 10, 9, 3.4]]) c.heap([x, -14.2, z], w, h, 5);
  // where the canal goes: three heaps that take the whole fall
  for (const [x, z, w, h] of [[-9.5, 28.6, 9, 2.6], [-32.6, -0.5, 7, 2.6], [32, 20, 5, 1.8]]) c.heap([x, -13.2, z], w, h, 4.5);
  STEPS.forEach((p, k) => { const o = { y0: p[1] - 0.8, y1: p[1] + 0.35 }; c.puff([p[0], p[1] - 0.24, p[2]], [0.62, 0.26, 0.5], o).puff([p[0] - 0.42, p[1] - 0.30, p[2] + 0.16], [0.34, 0.24, 0.32], o).puff([p[0] + 0.40, p[1] - 0.32, p[2] + 0.10], [0.36, 0.25, 0.32], o).puff([p[0] + 0.05, p[1] - 0.42, p[2] + 0.22], [0.40, 0.24, 0.30], o); if (k === 0) c.puff([p[0] + 0.1, p[1] - 0.34, p[2] + 0.5], [0.5, 0.2, 0.34], o); });
  const z = STEPS[6]; c.puff([z[0] - 0.55, z[1] + 0.02, z[2] - 0.3], 0.26, {}).puff([z[0] - 0.95, z[1] + 0.22, z[2] - 0.25], 0.15, {}).puff([z[0] - 1.2, z[1] + 0.42, z[2] - 0.2], 0.08, {});
  return c.build(lite);
}
