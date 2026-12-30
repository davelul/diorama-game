/** What lives in the pond: koi with proper names for their patterns, and the petals that sail on it. */
import * as THREE from 'three';
import type { Water } from '@/render/water';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { clamp } from '@/core/math';
import type { P2 } from '@/sim/path';
import { inland } from './land';

/** kohaku, sanke, showa, ogon, tancho, asagi */
const KIND = { kohaku: 0, sanke: 1, showa: 2, ogon: 3, tancho: 4, asagi: 5 } as const;
const SCHOOL: (keyof typeof KIND)[] = ['kohaku', 'tancho', 'ogon', 'sanke', 'showa', 'kohaku', 'asagi', 'sanke', 'kohaku', 'ogon', 'showa', 'kohaku', 'tancho', 'sanke', 'kohaku', 'asagi'];

function koiGeometry(): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], K: number[] = [], I: number[] = []; const v = (x: number, y: number, z: number, nx: number, ny: number, nz: number, s: number, f: number): number => { P.push(x, y, z); N.push(nx, ny, nz); K.push(s, f); return P.length / 3 - 1; };
  const W: [number, number, number][] = [[0, 0.012, 0.012], [0.02, 0.042, 0.034], [0.06, 0.064, 0.058], [0.13, 0.084, 0.082], [0.22, 0.097, 0.1], [0.33, 0.1, 0.108], [0.45, 0.09, 0.1], [0.57, 0.07, 0.082], [0.68, 0.047, 0.062], [0.77, 0.027, 0.047], [0.83, 0.014, 0.043]]; const m = 12;
  W.forEach(([s, w, h], i) => { for (let k = 0; k <= m; k++) { const a = (k / m) * Math.PI * 2, x = Math.sin(a) * w, y = Math.cos(a) * h * (Math.cos(a) > 0 ? 1.06 : 0.94); const nx = Math.sin(a) / w, ny = Math.cos(a) / h, l = Math.hypot(nx, ny); v(x, y, 0.5 - s, nx / l, ny / l, i < 2 ? 0.7 : i > 7 ? -0.2 : 0, s, 0); } if (i) for (let k = 0; k < m; k++) { const a = (i - 1) * (m + 1) + k, b = i * (m + 1) + k; I.push(a, b, b + 1, a, b + 1, a + 1); } });
  const fin = (pts: [number, number, number][], s0: number, n: [number, number, number], sOf: (p: [number, number, number]) => number): void => { const base = pts.map((p) => v(p[0], p[1], p[2], ...n, sOf(p), 1)); for (let i = 1; i < base.length - 1; i++) I.push(base[0], base[i], base[i + 1]); void s0; }; const sz = (p: [number, number, number]): number => 0.5 - p[2];
  // tail: a soft fork lying a little on its side, so it shows from above
  for (const e of [1, -1]) { fin([[0, 0, -0.31], [0.006 * e, 0.045 * e, -0.34], [0.045 * e, 0.125 * e, -0.47], [0.052 * e, 0.128 * e, -0.55], [0.028 * e, 0.07 * e, -0.5], [0, 0.0, -0.43]], 0.8, [0.9, 0.3, 0], sz); }
  fin([[0, 0.1, 0.2], [0, 0.165, 0.12], [0, 0.15, -0.02], [0, 0.085, -0.12], [0, 0.08, 0.05]], 0.4, [1, 0.2, 0], sz);   // dorsal
  for (const e of [1, -1]) { fin([[0.075 * e, -0.035, 0.33], [0.15 * e, -0.05, 0.3], [0.205 * e, -0.055, 0.22], [0.19 * e, -0.052, 0.16], [0.12 * e, -0.045, 0.2], [0.08 * e, -0.04, 0.27]], 0.2, [0, 1, 0], () => 0.2); fin([[0.05 * e, -0.06, 0.02], [0.1 * e, -0.075, -0.03], [0.1 * e, -0.075, -0.09], [0.055 * e, -0.065, -0.04]], 0.5, [0, 1, 0], () => 0.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); return g;
}
/** Where they swim: long closed curves, each drawn by hand through deep water and then ironed smooth. Nobody hunts for a target and nobody brakes for a bank, so nothing can ever twitch. */
const WAYS: Record<'isle' | 'bridge' | 'bay' | 'front', { pts: P2[]; dir: 1 | -1; wide: number; deep: number }> = {
  isle: { pts: [[-12.4, 3.4], [-15.3, 4.6], [-15.9, 7.8], [-15.2, 11.2], [-12.4, 12.6], [-9.2, 12.2], [-7.9, 9.4], [-8.1, 6.2], [-9.7, 3.9]], dir: 1, wide: 0.2, deep: 0.36 },
  bridge: { pts: [[-9.4, -9.2], [-7.3, -6.6], [-7.2, -2.2], [-6.9, 2.0], [-8.9, 3.6], [-11.6, 2.8], [-12.4, -0.4], [-12.0, -4.6], [-11.2, -7.6]], dir: -1, wide: 0.5, deep: 0.62 },
  bay: { pts: [[-7.6, -0.6], [-5.8, 1.2], [-5.6, 4.0], [-4.4, 6.8], [-5.8, 9.4], [-8.0, 8.6], [-8.2, 5.6], [-9.6, 3.2], [-9.8, 0.4]], dir: 1, wide: 0.2, deep: 0.40 },
  front: { pts: [[-9.8, 16.4], [-8.0, 18.6], [-7.4, 21.6], [-8.6, 24.0], [-11.0, 24.2], [-12.4, 21.8], [-12.4, 18.6]], dir: -1, wide: 0.4, deep: 0.40 },
};
const TURNS: (keyof typeof WAYS)[] = ['isle', 'bridge', 'bay', 'isle', 'bridge', 'front', 'isle', 'bridge', 'bay', 'isle', 'bridge', 'front', 'isle', 'bridge', 'bay', 'front'];
/** a closed curve as points at equal steps; `at(s)` = place, heading and bend anywhere on it, smooth to the second derivative */
export class Way {
  readonly length: number; private p: Float64Array; private n = 96;
  constructor(pts: P2[]) {
    let q: P2[] = []; const m = pts.length; for (let k = 0; k < m; k++) for (let j = 0; j < 16; j++) { const u = j / 16, v = u * u, w = v * u, a = pts[(k + m - 1) % m], b = pts[k], c = pts[(k + 1) % m], d = pts[(k + 2) % m]; q.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * v + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * w)) as P2); }
    const even = (o: P2[]): P2[] => { const c = [0]; for (let i = 1; i <= o.length; i++) c.push(c[i - 1] + Math.hypot(o[i % o.length][0] - o[i - 1][0], o[i % o.length][1] - o[i - 1][1])); const L = c[o.length], r: P2[] = []; let i = 0; for (let k = 0; k < this.n; k++) { const s = (L * k) / this.n; while (c[i + 1] < s) i++; const t = (s - c[i]) / (c[i + 1] - c[i]), a = o[i], b = o[(i + 1) % o.length]; r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return r; };
    q = even(q); for (let k = 0; k < 34; k++) q = q.map((c, i) => { const a = q[(i + this.n - 1) % this.n], b = q[(i + 1) % this.n]; return [c[0] * 0.5 + (a[0] + b[0]) * 0.25, c[1] * 0.5 + (a[1] + b[1]) * 0.25]; }); q = even(q);
    this.p = new Float64Array(q.flat()); let L = 0; for (let i = 0; i < this.n; i++) { const a = q[i], b = q[(i + 1) % this.n]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); } this.length = L;
  }
  /** writes x, z, dx, dz (direction, length 1) and the bend (1 / radius, + = towards the left hand) */
  at(s: number, o: number[]): number[] {
    const n = this.n, f = ((s / this.length) % 1 + 1) % 1 * n, i = Math.floor(f) % n, u = f - Math.floor(f), h = this.length / n; const w0 = (1 - u) ** 3 / 6, w1 = (3 * u ** 3 - 6 * u * u + 4) / 6, w2 = (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6, w3 = u ** 3 / 6, d0 = -((1 - u) ** 2) / 2, d1 = (3 * u * u - 4 * u) / 2, d2 = (-3 * u * u + 2 * u + 1) / 2, d3 = (u * u) / 2, e0 = 1 - u, e1 = 3 * u - 2, e2 = 1 - 3 * u, e3 = u;
    const v: number[] = [0, 0, 0, 0, 0, 0]; for (let e = 0; e < 2; e++) { const a = this.p[((i + n - 1) % n) * 2 + e], b = this.p[i * 2 + e], c = this.p[((i + 1) % n) * 2 + e], d = this.p[((i + 2) % n) * 2 + e]; v[e] = a * w0 + b * w1 + c * w2 + d * w3; v[2 + e] = (a * d0 + b * d1 + c * d2 + d * d3) / h; v[4 + e] = (a * e0 + b * e1 + c * e2 + d * e3) / (h * h); }
    const l = Math.hypot(v[2], v[3]); o[0] = v[0]; o[1] = v[1]; o[2] = v[2] / l; o[3] = v[3] / l; o[4] = (v[3] * v[4] - v[2] * v[5]) / l ** 3; return o;
  }
}
interface Fish { way: Way; dir: 1 | -1; s: number; pace: number; side: number; wide: number; ph: number; tail: number; size: number; deep: number }
export class Koi {
  readonly mesh: THREE.InstancedMesh; private fish: Fish[] = []; private rng = new Rng('koi'); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private dyn: THREE.InstancedBufferAttribute; private clock = 0; private o = [0, 0, 0, 0, 0];
  constructor(count: number, private water: Water) {
    const R = this.rng, n = Math.min(count, SCHOOL.length), ways = new Map<string, Way>(), turns = TURNS.slice(0, n);
    const g = koiGeometry(), st = new Float32Array(n * 4); this.dyn = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.dyn.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) { const name = turns[i], w = WAYS[name], way = ways.get(name) ?? new Way(w.pts); ways.set(name, way); const mates = turns.filter((q) => q === name).length, seat = turns.slice(0, i).filter((q) => q === name).length;
      this.fish.push({ way, dir: w.dir, s: ((seat + R.range(-0.16, 0.16)) / mates) * way.length, pace: R.range(0.40, 0.46), side: R.range(-1, 1) * w.wide, wide: w.wide, ph: R.next() * 6.283, tail: R.next() * 6.283, size: R.range(1.7, 2.3), deep: w.deep + R.range(0, 0.08) }); st.set([KIND[SCHOOL[i]], R.next() * 10, 0, 0], i * 4); }
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(st, 4)); g.setAttribute('aD', this.dyn);
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'koi', color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide }), {
      key: 'koi4', uniforms: { tNz: U.tNoise },
      vertexPars: `attribute vec2 aK; attribute vec4 aS, aD; varying vec3 vKo; varying vec2 vKk; varying vec4 vKs;`,
      vertexPos: /* glsl */`{ float s = aK.x; float w = 0.012 + 0.10*s*s; float a = aD.x - s*5.2; transformed.x += sin(a)*w*aD.z + aD.y*(s - 0.35)*(s - 0.35)*0.75; transformed.z += abs(aD.y)*s*0.05; if (aK.y > 0.5 && abs(position.x) > 0.07 && s < 0.3) transformed.y += sin(aD.x*0.6 + position.x*6.0)*0.03; vKo = position; vKk = aK; vKs = aS; }`,
      fragPars: /* glsl */`uniform sampler2D tNz; varying vec3 vKo; varying vec2 vKk; varying vec4 vKs; float kN(vec2 p){ return texture(tNz, p).r; }`,
      fragColor: /* glsl */`{ float s = vKk.x, sd = vKs.y, up = smoothstep(-0.02, 0.05, vKo.y); vec2 q = vec2(s*0.42 + sd*0.137, vKo.x*0.9 + sd*0.31); float n = kN(q), n2 = kN(q*1.7 + 0.37);
        vec3 wh = vec3(0.93, 0.90, 0.86), red = vec3(0.86, 0.12, 0.04), blk = vec3(0.045, 0.040, 0.10); vec3 c = wh; float k = vKs.x + 0.5; float body = 1.0 - vKk.y;
        float hi = smoothstep(0.50, 0.535, n + 0.10*sin(s*17.0 + sd*3.0))*up*smoothstep(0.80, 0.74, s)*smoothstep(0.015, 0.05, s); float su = smoothstep(0.60, 0.625, n2)*up;
        if (k < 1.0) c = mix(wh, red, hi*body); else if (k < 2.0) { c = mix(wh, red, hi*body); c = mix(c, blk, su*body*smoothstep(0.16, 0.24, s)); } else if (k < 3.0) { c = mix(blk, red, hi*body); c = mix(c, wh, smoothstep(0.54, 0.57, kN(q*1.3 + 0.71))*body); if (vKk.y > 0.5) c = mix(blk, wh, smoothstep(0.12, 0.2, abs(vKo.x))); }
        else if (k < 4.0) c = mix(vec3(0.93, 0.50, 0.07), vec3(1.0, 0.76, 0.26), smoothstep(0.050, 0.044, abs(vKo.x))*up); else if (k < 5.0) { float d = length(vec2(s - 0.115, vKo.x)); c = mix(wh, red, smoothstep(0.052, 0.045, d)*step(0.0, vKo.y)); } else { c = mix(vec3(0.20, 0.36, 0.60), vec3(0.50, 0.66, 0.82), smoothstep(0.040, 0.046, abs(vKo.x))); c = mix(c, vec3(0.90, 0.30, 0.08), smoothstep(0.012, 0.0, vKo.y)); c = mix(c, vec3(0.62, 0.68, 0.70), smoothstep(0.17, 0.11, s)); if (vKk.y > 0.5) c = vec3(0.74, 0.30, 0.12); }
        float ey = smoothstep(0.016, 0.012, length(vec2(s - 0.062, abs(vKo.x) - 0.053)))*step(-0.01, vKo.y); c = mix(c, vec3(0.01), ey*body);
        if (vKk.y > 0.5) c = mix(c, c*1.1 + 0.05, 0.5); diffuseColor.rgb = c; }`,
      fragEmissive: /* glsl */`totalEmissiveRadiance += diffuseColor.rgb*(uSkyMid*0.42 + uSunColor*0.045);`,
    });
    this.mesh = new THREE.InstancedMesh(g, mat, n); this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.name = 'koi'; this.mesh.frustumCulled = false; Object.assign(mat.userData, { ink: 0.5, noWet: true }); this.update(0, 0);
  }
  update(dt: number, _t: number): void {
    this.clock += dt; const c = this.clock, o = this.o, R = this.rng;
    for (let i = 0; i < this.fish.length; i++) { const f = this.fish[i];
      // a stroke, a glide: the pace breathes, but it never stops and never jumps
      const slow = Math.sin(c * 0.31 + f.ph), v = f.pace * (1 + 0.42 * slow); f.s += dt * v * f.dir; f.way.at(f.s, o); const w2 = 0.11, off = f.side + f.wide * 0.5 * Math.sin(c * w2 + f.ph * 2), dr = f.wide * 0.5 * w2 * Math.cos(c * w2 + f.ph * 2);
      const dx = o[2] * f.dir, dz = o[3] * f.dir, x = o[0] + o[3] * off, z = o[1] - o[2] * off, a = Math.atan2(dx * v + o[3] * dr, dz * v - o[2] * dr), bend = o[4] * f.dir * f.size;
      f.tail = (f.tail + dt * (2.4 + v * 6.5)) % 31.4159265;   /* five turns: the fins read 0.6 of it and must come out even, or they snap at every beat */ const y = -f.deep + 0.05 * Math.sin(c * 0.19 + f.ph * 3); if (R.chance(dt * 0.012)) this.water.splash(x + Math.sin(a) * 0.5, z + Math.cos(a) * 0.5, 0.2, 0.12);
      this.e.set(0, a, clamp(bend, -0.6, 0.6) * -0.12); this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e), this.s.setScalar(f.size)); this.mesh.setMatrixAt(i, this.m); this.dyn.setXYZW(i, f.tail, clamp(bend / 1.5, -0.6, 0.6), 0.55 + v * 0.9, 0);
    } this.mesh.instanceMatrix.needsUpdate = true; this.dyn.needsUpdate = true;
  }
}
/** petals on the water: they drift, turn, and pile up against the lee shore and the stones */
export function petalRaft(sources: { x: number; z: number; r: number }[], count: number): THREE.InstancedMesh {
  const R = new Rng('raft'), at: number[] = [], ex: number[] = []; let guard = 0; while (at.length / 4 < count && guard++ < count * 60) { const s = R.pick(sources), a = R.next() * 6.283, d = Math.sqrt(R.next()) * s.r, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, i = inland(x, z); if (i > -0.1 || Math.hypot(x, z) > 28.4) continue; if (R.next() > Math.exp(-(-i - 0.12) * 1.5) * 0.95 + 0.10) continue; at.push(x, z, R.next() * 6.283, R.range(0.75, 1.3)); ex.push(R.next(), Math.min(1, -i * 0.8)); }
  const n = at.length / 4, g = new THREE.BufferGeometry(); const o: [number, number][] = [[0, -0.5], [0.3, -0.18], [0.4, 0.16], [0.2, 0.5], [0, 0.38], [-0.2, 0.5], [-0.4, 0.16], [-0.3, -0.18]]; const P: number[] = [0, 0.0, 0], N: number[] = [0, 1, 0], I: number[] = []; o.forEach(([x, z], i) => { P.push(x, 0.12 * (x * x * 2 + z * z), z); const l = Math.hypot(x * 0.9, 1, z * 0.5); N.push((-x * 0.9) / l, 1 / l, (-z * 0.5) / l); I.push(0, 1 + ((i + 1) % 8), 1 + i); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(ex), 2));
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'raft', color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }), { key: 'raft2', uniforms: { tNz: U.tNoise },
    vertexPars: /* glsl */`attribute vec4 aP; attribute vec2 aE; uniform sampler2D tNz; varying float vPt; varying float vPz;`,
    vertexPos: /* glsl */`{ vec2 q = aP.xy; float t = uTime; vec2 dr = (textureLod(tNz, q*0.03 + t*0.0035, 0.0).rg - 0.5)*2.2*aE.y + vec2(sin(t*0.21 + aE.x*40.0), cos(t*0.17 + aE.x*31.0))*0.10*aE.y; q += dr; vec4 w = textureLod(tWater, (q - uCausticsRect.xy)/uCausticsRect.zw, 0.0); float y = w.g > 0.01 ? w.r : uWaterY; float a = aP.z + t*0.06*(aE.x - 0.5) + dr.x; float s = sin(a), c = cos(a), k = 0.23*aP.w*step(0.012, w.g); vec3 p = transformed*k; transformed = vec3(q.x + c*p.x + s*p.z, y + 0.022 + p.y*1.4, q.y - s*p.x + c*p.z); vPt = aE.x; vPz = position.z; }`,
    fragPars: `varying float vPt; varying float vPz;`, fragColor: `diffuseColor.rgb = mix(vec3(0.96, 0.62, 0.72), vec3(0.98, 0.84, 0.89), step(0.5, vPt));`, fragEmissive: `totalEmissiveRadiance += diffuseColor.rgb*uSkyMid*0.06;` });
  const m = new THREE.InstancedMesh(g, mat, n), I4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) m.setMatrixAt(i, I4); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.name = 'petals'; return m;
}
