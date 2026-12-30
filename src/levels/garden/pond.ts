/** What lives in the pond: koi with proper names for their patterns, and the petals that sail on it. */
import * as THREE from 'three';
import type { Water } from '@/render/water';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { clamp, smooth } from '@/core/math';
import { R, ground, inland } from './land';
import { gridHeight } from '../helpers';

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
interface Fish { x: number; z: number; y: number; a: number; v: number; ph: number; tx: number; tz: number; turn: number; size: number; wait: number; deep: number }
/** how close to the bank (0) one body length ahead, if it turned by `a` */
/** the shore as a table: sixteen fish look three ways each, every frame */
const shore = gridHeight(inland, R, R);
const ahead = (f: Fish, a: number): number => shore(f.x + Math.sin(f.a + a) * 1.1, f.z + Math.cos(f.a + a) * 1.1);
export class Koi {
  readonly mesh: THREE.InstancedMesh; private fish: Fish[] = []; private spots: [number, number][] = []; private rng = new Rng('koi'); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private dyn: THREE.InstancedBufferAttribute;
  constructor(count: number, private water: Water) {
    const R = this.rng, n = Math.min(count, SCHOOL.length); for (let x = -16.5; x < -3; x += 0.7) for (let z = -10.5; z < 26; z += 0.7) if (Math.hypot(x, z) < 26.8 && inland(x, z) < -1.15 && ground(x, z) < -0.55) this.spots.push([x, z]);
    const g = koiGeometry(), st = new Float32Array(n * 4); this.dyn = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.dyn.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) { let c = R.pick(this.spots); for (let k = 0; k < 8 && !(i % 4 ? c[1] > 0 && c[1] < 10 : true); k++) c = R.pick(this.spots); this.fish.push({ x: c[0], z: c[1], y: -0.4, a: R.next() * 6.28, v: 0.5, ph: R.next() * 9, tx: c[0], tz: c[1], turn: 0, size: R.range(1.1, 1.6), wait: R.range(0, 6), deep: R.range(0.08, 0.34) }); st.set([KIND[SCHOOL[i]], R.next() * 10, 0, 0], i * 4); }
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(st, 4)); g.setAttribute('aD', this.dyn);
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'koi', color: '#ffffff', roughness: 0.32, side: THREE.DoubleSide }), {
      key: 'koi3', uniforms: { tNz: U.tNoise },
      vertexPars: `attribute vec2 aK; attribute vec4 aS, aD; varying vec3 vKo; varying vec2 vKk; varying vec4 vKs;`,
      vertexPos: /* glsl */`{ float s = aK.x; float w = 0.012 + 0.10*s*s; float a = aD.x - s*5.2; transformed.x += sin(a)*w*aD.z + aD.y*(s - 0.35)*(s - 0.35)*0.75*sign(s - 0.35); transformed.z += abs(aD.y)*s*0.05; if (aK.y > 0.5 && abs(position.x) > 0.07 && s < 0.3) transformed.y += sin(aD.x*0.6 + position.x*6.0)*0.03; vKo = position; vKk = aK; vKs = aS; }`,
      fragPars: /* glsl */`uniform sampler2D tNz; varying vec3 vKo; varying vec2 vKk; varying vec4 vKs; float kN(vec2 p){ return texture(tNz, p).r; }`,
      fragColor: /* glsl */`{ float s = vKk.x, sd = vKs.y, up = smoothstep(-0.02, 0.05, vKo.y); vec2 q = vec2(s*0.42 + sd*0.137, vKo.x*0.9 + sd*0.31); float n = kN(q), n2 = kN(q*1.7 + 0.37), fine = kN(q*6.0);
        vec3 wh = vec3(0.90, 0.865, 0.79), red = vec3(0.78, 0.10, 0.022), blk = vec3(0.018, 0.018, 0.024); vec3 c = wh; float k = vKs.x + 0.5; float body = 1.0 - vKk.y;
        float hi = smoothstep(0.50, 0.535, n + 0.10*sin(s*17.0 + sd*3.0))*up*smoothstep(0.80, 0.74, s)*smoothstep(0.015, 0.05, s); float su = smoothstep(0.60, 0.625, n2)*up;
        if (k < 1.0) c = mix(wh, red, hi*body); else if (k < 2.0) { c = mix(wh, red, hi*body); c = mix(c, blk, su*body*smoothstep(0.16, 0.24, s)); } else if (k < 3.0) { c = mix(blk, red, hi*body); c = mix(c, wh, smoothstep(0.54, 0.57, kN(q*1.3 + 0.71))*body); if (vKk.y > 0.5) c = mix(blk, wh, smoothstep(0.12, 0.2, abs(vKo.x))); }
        else if (k < 4.0) c = mix(vec3(0.86, 0.50, 0.10), vec3(1.0, 0.74, 0.28), fine); else if (k < 5.0) { float d = length(vec2((s - 0.115)*1.0, vKo.x)) + (fine - 0.5)*0.012; c = mix(wh, red, smoothstep(0.052, 0.045, d)*step(0.0, vKo.y)); } else { vec2 g = vec2(s*30.0, vKo.x*46.0); g.y += mod(floor(g.x), 2.0)*0.5; float net = smoothstep(0.18, 0.42, length(fract(g) - 0.5)); c = mix(mix(vec3(0.17, 0.27, 0.40), vec3(0.46, 0.60, 0.70), net), vec3(0.80, 0.22, 0.05), smoothstep(0.035, -0.02, vKo.y)); c = mix(c, vec3(0.62, 0.68, 0.70), smoothstep(0.17, 0.11, s)); if (vKk.y > 0.5) c = vec3(0.74, 0.30, 0.12); }
        // scales, eyes, a paler spine
        vec2 g = vec2(s*34.0, vKo.x*50.0); g.y += mod(floor(g.x), 2.0)*0.5; c *= 1.0 - 0.10*body*smoothstep(0.2, 0.5, length(fract(g) - 0.5))*smoothstep(0.16, 0.24, s); float ey = smoothstep(0.016, 0.012, length(vec2(s - 0.062, abs(vKo.x) - 0.053)))*step(-0.01, vKo.y); c = mix(c, vec3(0.01), ey*body);
        if (vKk.y > 0.5) c = mix(c, c*1.1 + 0.05, 0.5); diffuseColor.rgb = c; }`,
      fragEmissive: /* glsl */`totalEmissiveRadiance += diffuseColor.rgb*(uSkyMid*0.42 + uSunColor*0.045);`,
    });
    this.mesh = new THREE.InstancedMesh(g, mat, n); this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.name = 'koi'; this.mesh.frustumCulled = false; for (let i = 0; i < 90; i++) this.update(1 / 6, i / 6);
  }
  update(dt: number, t: number): void {
    const R = this.rng; dt = Math.min(dt, 0.2); for (let i = 0; i < this.fish.length; i++) { const f = this.fish[i];
      f.wait -= dt; const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz); if (d < 0.8 || f.wait < 0) { let best = 1e9; for (let k = 0; k < 7; k++) { const c = R.pick(this.spots), q = Math.abs(Math.hypot(c[0] - f.x, c[1] - f.z) - 5) + (i % 3 ? Math.abs(c[1] - 3.5) * 0.35 : 0) + R.next() * 3; if (q < best) { best = q; f.tx = c[0]; f.tz = c[1]; } } f.wait = R.range(7, 16); }
      // steer toward the target, but away from anything shallow ahead
      let want = Math.atan2(dx, dz); const c0 = ahead(f, 0); if (c0 > -0.55) want = ahead(f, 0.8) < ahead(f, -0.8) ? f.a + 1.4 : f.a - 1.4; let da = want - f.a; da -= Math.round(da / 6.28318) * 6.28318; const tr = clamp(da * 1.4, -1.5, 1.5); f.turn += (tr - f.turn) * Math.min(1, dt * 3); f.a += f.turn * dt;
      const sp = (0.38 + 0.32 * Math.sin(t * 0.23 + i * 2.1) ** 2) * (c0 > -0.3 ? 0.45 : 1); f.v += (sp - f.v) * Math.min(1, dt * 1.5); const nx = f.x + Math.sin(f.a) * f.v * dt, nz = f.z + Math.cos(f.a) * f.v * dt; if (inland(nx, nz) < -0.3 && Math.hypot(nx, nz) < 27.6) { f.x = nx; f.z = nz; } else f.a += 2.5 * dt * (f.turn >= 0 ? 1 : -1);
      const bed = ground(f.x, f.z), rise = smooth(0.93, 1, Math.sin(t * 0.17 + i * 1.7)); const wy = Math.max(bed + 0.24, -0.22 - f.deep * (1 - rise)); const dy = Math.min(wy, -0.19) - f.y; f.y += dy * Math.min(1, dt * 0.8); f.ph += dt * (3.2 + f.v * 7); if (rise > 0.98 && R.chance(dt * 0.5)) this.water.splash(f.x + Math.sin(f.a) * 0.4, f.z + Math.cos(f.a) * 0.4, 0.22, 0.14);
      this.e.set(clamp(-dy * 0.6, -0.3, 0.3), f.a, -f.turn * 0.18); this.m.compose(this.p.set(f.x, f.y, f.z), this.q.setFromEuler(this.e), this.s.setScalar(f.size)); this.mesh.setMatrixAt(i, this.m); this.dyn.setXYZW(i, f.ph, -f.turn * 0.55, 0.5 + f.v * 1.1, 0);
    } this.mesh.instanceMatrix.needsUpdate = true; this.dyn.needsUpdate = true;
  }
}
/** petals on the water: they drift, turn, and pile up against the lee shore and the stones */
export function petalRaft(sources: { x: number; z: number; r: number }[], count: number): THREE.InstancedMesh {
  const R = new Rng('raft'), at: number[] = [], ex: number[] = []; let guard = 0; while (at.length / 4 < count && guard++ < count * 60) { const s = R.pick(sources), a = R.next() * 6.283, d = Math.sqrt(R.next()) * s.r, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, i = inland(x, z); if (i > -0.1 || Math.hypot(x, z) > 28.4) continue; if (R.next() > Math.exp(-(-i - 0.12) * 1.5) * 0.95 + 0.10) continue; at.push(x, z, R.next() * 6.283, R.range(0.75, 1.3)); ex.push(R.next(), Math.min(1, -i * 0.8)); }
  const n = at.length / 4, g = new THREE.BufferGeometry(); const o: [number, number][] = [[0, -0.5], [0.3, -0.18], [0.4, 0.16], [0.2, 0.5], [0, 0.38], [-0.2, 0.5], [-0.4, 0.16], [-0.3, -0.18]]; const P: number[] = [0, 0.0, 0], N: number[] = [0, 1, 0], I: number[] = []; o.forEach(([x, z], i) => { P.push(x, 0.12 * (x * x * 2 + z * z), z); const l = Math.hypot(x * 0.9, 1, z * 0.5); N.push((-x * 0.9) / l, 1 / l, (-z * 0.5) / l); I.push(0, 1 + ((i + 1) % 8), 1 + i); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(ex), 2));
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'raft', color: '#ffffff', roughness: 0.62, side: THREE.DoubleSide }), { key: 'raft1', uniforms: { tNz: U.tNoise },
    vertexPars: /* glsl */`attribute vec4 aP; attribute vec2 aE; uniform sampler2D tNz; varying float vPt; varying float vPz;`,
    vertexPos: /* glsl */`{ vec2 q = aP.xy; float t = uTime; vec2 dr = (textureLod(tNz, q*0.03 + t*0.0035, 0.0).rg - 0.5)*2.2*aE.y + vec2(sin(t*0.21 + aE.x*40.0), cos(t*0.17 + aE.x*31.0))*0.10*aE.y; q += dr; vec4 w = textureLod(tWater, (q - uCausticsRect.xy)/uCausticsRect.zw, 0.0); float y = w.g > 0.01 ? w.r : uWaterY; float a = aP.z + t*0.06*(aE.x - 0.5) + dr.x; float s = sin(a), c = cos(a), k = 0.155*aP.w*step(0.012, w.g); vec3 p = transformed*k; transformed = vec3(q.x + c*p.x + s*p.z, y + 0.022 + p.y*1.4, q.y - s*p.x + c*p.z); vPt = aE.x; vPz = position.z; }`,
    fragPars: `varying float vPt; varying float vPz;`, fragColor: `diffuseColor.rgb = mix(mix(vec3(0.93, 0.62, 0.70), vec3(0.97, 0.83, 0.86), vPt), vec3(0.86, 0.36, 0.50), smoothstep(-0.1, -0.5, vPz)*0.6);`, fragEmissive: `totalEmissiveRadiance += diffuseColor.rgb*uSkyMid*0.06;` });
  const m = new THREE.InstancedMesh(g, mat, n), I4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) m.setMatrixAt(i, I4); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.name = 'petals'; return m;
}
