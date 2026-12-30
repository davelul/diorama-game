/** Fish. Three schools that think together, clownfish that never leave home, and one goldfish the size of a bus. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { clamp, clamp01, lerp, noise2, smooth } from '@/core/math';
import { detail } from '@/core/detail';
import { depthMaterialFor, patchMaterial, type Patch } from '@/render/patch';
import type { Engine } from '@/render/engine';
import { BEND } from '@/kit/flora/wind';
import { CURTAIN, PLACES as P, SURFACE_Y, height } from './land';

type C3 = [number, number, number]; const hex = (s: string): C3 => { const c = new THREE.Color(s); return [c.r, c.g, c.b]; }; const mix = (a: C3, b: C3, t: number): C3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
interface Body {
  /** half height of back and belly, half width, at t = 0 nose … 1 root of the tail */
  top(t: number): number; bot(t: number): number; wid(t: number): number;
  /** t along, v −1 belly … 1 back → colour, and how much of it glows at night */
  col(t: number, v: number): [C3, number]; fin(t: number, r: number): [C3, number];
  tail: { len: number; h: number; fork: number; veil?: number }; dorsal: [number, number, number] /* from, to, height */; anal: [number, number, number]; pect: number; eye: number; eyeAt: [number, number]; iris?: string; rings?: number; seg?: number;
}
/** nose at z=+0.5, root of the tail at z=−0.3, unit length without the tail fin */
function fishGeo(b: Body): THREE.BufferGeometry {
  const p: number[] = [], c: number[] = [], k: number[] = [], ix: number[] = []; const small = (b.rings ?? 14) < 40 && detail.name === 'low', R = small ? 8 : b.rings ?? 14, S = small ? 6 : b.seg ?? 10, z = (t: number): number => 0.5 - 0.8 * t;
  const v = (x: number, y: number, q: number, col: [C3, number], fin = 0): number => { p.push(x, y, q); c.push(...col[0]); k.push(fin, col[1]); return p.length / 3 - 1; };
  for (let i = 0; i <= R; i++) { const t = i / R; for (let j = 0; j <= S; j++) { const a = (j / S) * Math.PI * 2, s = Math.sin(a), y = Math.cos(a); v(s * b.wid(t) * (1 - 0.15 * Math.abs(y)), y > 0 ? y * b.top(t) : y * b.bot(t), z(t), b.col(t, y)); } } for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, d = a + S + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); }
  const strip = (n: number, m: number, f: (u: number, w: number) => C3, cf: (u: number, w: number) => [C3, number]): void => { const o = p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const q = f(i / n, j / m); v(q[0], q[1], q[2], cf(i / n, j / m), 0.15 + 0.85 * (j / m)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, d = a + m + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); } };
  const T = b.tail, big = (b.rings ?? 14) > 40, n1 = big ? 14 : 6, m1 = big ? 8 : 3;
  strip(n1, m1, (u, w) => { const s = u * 2 - 1, e = Math.abs(s); return [0, lerp(s * 0.05, s * T.h, w), -0.27 - w * T.len * (1 - T.fork * (1 - e) * (1 - 0.3 * e)) * (1 + (T.veil ?? 0) * Math.sin(e * 5) * 0.12)]; }, (_u, w) => b.fin(1, w));
  { const [a, d, h] = b.dorsal; strip(big ? 14 : 6, big ? 4 : 2, (u, w) => { const t = lerp(a, d, u); return [0, b.top(t) * 0.92 + w * h * Math.pow(Math.sin(Math.PI * Math.pow(0.06 + u * 0.92, 0.7)), 0.8), z(t) - w * h * 0.55]; }, (u, w) => b.fin(lerp(a, d, u), w)); }
  { const [a, d, h] = b.anal; if (h) strip(big ? 8 : 4, big ? 4 : 2, (u, w) => { const t = lerp(a, d, u); return [0, -b.bot(t) * 0.92 - w * h * Math.sin(Math.PI * (0.1 + u * 0.85)), z(t) - w * h * 0.7]; }, (u, w) => b.fin(lerp(a, d, u), w)); }
  for (const s of [-1, 1]) strip(big ? 6 : 3, big ? 4 : 2, (u, w) => { const t = 0.36, a = lerp(-0.7, 0.5, u); return [s * (b.wid(t) * 0.92 + w * b.pect * 0.62), -b.bot(t) * 0.35 + Math.sin(a) * w * b.pect * 0.6, z(t) - w * b.pect * Math.cos(a)]; }, (_u, w) => b.fin(0.4, w));
  const [et, ey] = b.eyeAt; for (const s of [-1, 1]) for (const [r, col, off] of [[b.eye, hex(b.iris ?? '#f4f0e0'), 0], [b.eye * 0.62, [0.004, 0.004, 0.006] as C3, b.eye * 0.55]] as const) { const o = p.length / 3, n = big ? 8 : 3, m = big ? 14 : 6, X = s * (b.wid(et) * 0.86 + off); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n) * Math.PI * 0.55, q = (j / m) * Math.PI * 2; v(X + s * Math.cos(a) * r * 0.7, ey * b.top(et) + Math.sin(a) * Math.cos(q) * r, z(et) + Math.sin(a) * Math.sin(q) * r, [col as C3, 0]); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, d = a + m + 1; if (s > 0) ix.push(a, d, a + 1, a + 1, d, d + 1); else ix.push(a, a + 1, d, a + 1, d + 1, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2)); g.setIndex(ix); g.computeVertexNormals();
  // close the seam round the body
  const n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= R; i++) { const a = i * (S + 1), d = a + S; const x = n.getX(a) + n.getX(d), y = n.getY(a) + n.getY(d), q = n.getZ(a) + n.getZ(d), l = Math.hypot(x, y, q) || 1; n.setXYZ(a, x / l, y / l, q / l); n.setXYZ(d, x / l, y / l, q / l); } return g;
}
const prof = (h: number, peak: number, root: number, blunt = 0.55) => (t: number): number => { const a = t < peak ? Math.pow(Math.sin((t / peak) * Math.PI * 0.5), blunt) : lerp(1, root / h, smooth(0, 1, (t - peak) / (1 - peak))); return Math.max(0.0015, h * a); };

const LEMON: Body = (() => { const y = hex('#ffd21a'), d = hex('#f0a800'), w = hex('#fff6b0'); return { top: prof(0.30, 0.42, 0.035, 0.75), bot: prof(0.29, 0.44, 0.035, 0.75), wid: prof(0.075, 0.36, 0.02), col: (t, v) => [mix(mix(y, d, clamp01(v * 0.5 + 0.1)), w, clamp01(-v * 0.4) + (t < 0.06 ? 0.3 : 0)), 0.02], fin: (_t, r) => [mix(y, d, r * 0.6), 0.03], tail: { len: 0.24, h: 0.2, fork: 0.35 }, dorsal: [0.2, 0.94, 0.16], anal: [0.42, 0.94, 0.15], pect: 0.16, eye: 0.034, eyeAt: [0.16, 0.45], iris: '#2a2210' }; })();
const NEON: Body = (() => { const s = hex('#5a7f8a'), b = hex('#1fd8ff'), r = hex('#ff2a3a'), w = hex('#dfeef0'); return { top: prof(0.12, 0.35, 0.035), bot: prof(0.13, 0.4, 0.035), wid: prof(0.07, 0.34, 0.018), rings: 14, seg: 12, col: (t, v) => { const band = v > 0.05 && v < 0.62 && t < 0.9, red = v <= 0.05 && t > 0.42; return band ? [b, 1] : red ? [r, 0.35] : [v > 0.6 ? s : w, 0]; }, fin: (_t, r2) => [mix(w, s, r2), 0], tail: { len: 0.18, h: 0.13, fork: 0.5 }, dorsal: [0.42, 0.62, 0.1], anal: [0.55, 0.8, 0.08], pect: 0.1, eye: 0.036, eyeAt: [0.13, 0.3], iris: '#8ff0ff' }; })();
const ANTHIAS: Body = (() => { const a = hex('#ff6a7a'), o = hex('#ff9a4a'), l = hex('#d890e8'); return { top: prof(0.17, 0.34, 0.04), bot: prof(0.16, 0.38, 0.04), wid: prof(0.075, 0.34, 0.02), col: (t, v) => [mix(mix(a, o, clamp01(0.4 - v * 0.7)), l, smooth(0.55, 1, t) * 0.8 + (t < 0.15 ? 0.2 : 0)), 0.05], fin: (t, r) => [mix(t > 0.9 ? l : a, o, r * 0.6), 0.08], tail: { len: 0.34, h: 0.2, fork: 0.72 }, dorsal: [0.24, 0.9, 0.12], anal: [0.6, 0.86, 0.1], pect: 0.15, eye: 0.036, eyeAt: [0.15, 0.4], iris: '#ffd86a' }; })();
const CLOWN: Body = (() => { const o = hex('#ff6a10'), w = hex('#fff8ee'), k = hex('#140a06'); const st = (t: number): [C3, number] => { for (const [c, h] of [[0.27, 0.055], [0.56, 0.06], [0.9, 0.035]]) { const d = Math.abs(t - c); if (d < h) return [w, 0.1]; if (d < h + 0.022) return [k, 0]; } return [o, 0.05]; }; return { top: prof(0.19, 0.36, 0.055), bot: prof(0.19, 0.4, 0.055), wid: prof(0.09, 0.34, 0.025), rings: 30, seg: 10, col: (t) => st(t), fin: (_t, r) => [r > 0.72 ? k : o, 0.03], tail: { len: 0.2, h: 0.14, fork: -0.2 }, dorsal: [0.26, 0.92, 0.1], anal: [0.62, 0.9, 0.09], pect: 0.17, eye: 0.036, eyeAt: [0.13, 0.35], iris: '#3a1a08' }; })();
const GOLD: Body = (() => { const o = hex('#ff7a1c'), d = hex('#d8480c'), w = hex('#ffe9cc'), r = hex('#ffb05a'); return { top: (t) => prof(0.235, 0.36, 0.055, 0.6)(t) * (1 + 0.05 * Math.sin(t * 9)), bot: prof(0.215, 0.42, 0.055, 0.6), wid: prof(0.155, 0.32, 0.03, 0.62), rings: 46, seg: 28, col: (t, v) => { const n = noise2(t * 7 + 3, v * 3 + 1); return [mix(mix(o, d, clamp01(v * 0.75)), w, clamp01(smooth(-0.15, -0.85, v) * 0.85 + smooth(0.35, 0.6, n) * 0.55)), 0.10]; }, fin: (_t, q) => [mix(o, mix(r, w, 0.5), Math.pow(q, 0.8)), 0.0], tail: { len: 0.52, h: 0.33, fork: 0.42, veil: 1 }, dorsal: [0.26, 0.84, 0.17], anal: [0.7, 0.92, 0.13], pect: 0.17, eye: 0.036, eyeAt: [0.155, 0.36], iris: '#ffd25a' }; })();

const swim = (key: string, big: boolean, uGlow: THREE.IUniform<number>): Patch => ({
  key: 'fish' + key, uniforms: { uGlowF: uGlow },
  vertexPars: 'attribute vec3 aSwim; attribute vec2 aK; varying vec3 vFp; varying vec2 vFk;',
  vertexPos: /* glsl */`float s_ = 0.5 - transformed.z; vFp = position; vFk = aK; transformed.x += (sin(aSwim.x - s_*${big ? '3.4' : '4.4'})*aSwim.y + aSwim.z*1.3)*(0.012 + 0.13*s_*s_); transformed.x += aK.x*sin(aSwim.x*${big ? '0.9' : '1.6'} - s_*7.0 + transformed.y*6.0)*${big ? '0.026' : '0.012'}; if (abs(position.x) > 0.05 && aK.x > 0.1) { transformed.y += aK.x*sin(aSwim.x*0.7 + 1.0)*0.05; }
    ${big ? 'float m_ = smoothstep(0.42, 0.5, position.z)*(1.0 - aK.x); transformed.y -= m_*(0.028 + 0.022*sin(uTime*1.9)); transformed.z -= m_*0.02;' : ''}`,
  fragPars: 'varying vec3 vFp; varying vec2 vFk; uniform float uGlowF;',
  fragColor: big ? /* glsl */`{ float b_ = 1.0 - step(0.01, vFk.x); vec2 q = vec2(vFp.z*34.0, atan(vFp.y, abs(vFp.x) + 0.02)*9.0); float row = floor(q.x); q.y += 0.5*mod(row, 2.0); vec2 f = vec2(fract(q.x), fract(q.y) - 0.5); float d = length(vec2(f.x*0.9 - 0.05, f.y*1.25)); float body = b_*smoothstep(0.28, 0.20, vFp.z)*smoothstep(-0.33, -0.22, vFp.z); diffuseColor.rgb *= mix(1.0, 0.72 + 0.62*smoothstep(0.62, 0.30, d), body*0.8); float gill = smoothstep(0.012, 0.0, abs(length(vFp.zy - vec2(0.36, 0.0)) - 0.135))*step(vFp.z, 0.3)*b_; diffuseColor.rgb *= 1.0 - 0.45*gill;
      float ray = 0.5 + 0.5*sin(atan(vFp.y, -vFp.z - 0.2)*70.0); diffuseColor.rgb *= mix(1.0, 0.82 + 0.3*ray, step(0.2, vFk.x)); }` : '',
  fragRough: `roughnessFactor = mix(${big ? '0.30' : '0.34'}, 0.6, step(0.1, vFk.x));`,
  fragEmissive: 'totalEmissiveRadiance += vColor.rgb*(vFk.y*uGlowF + vFk.x*(uSunColor*0.035 + uSkyMid*0.10));',
} satisfies Patch);

class Shoal {
  readonly mesh: THREE.InstancedMesh; readonly sw: Float32Array; private attr: THREE.InstancedBufferAttribute; private depth: THREE.Material;
  constructor(body: Body, readonly n: number, key: string, glow: THREE.IUniform<number>, big = false) {
    const g = fishGeo(body); this.sw = new Float32Array(n * 3); this.attr = new THREE.InstancedBufferAttribute(this.sw, 3); this.attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSwim', this.attr);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, side: THREE.DoubleSide }); patchMaterial(m, swim(key, big, glow)); this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = this.depth = depthMaterialFor(m); this.mesh.name = 'fish:' + key; this.mesh.userData.noFit = true;
  }
  /** position, unit heading, size, roll */
  put(i: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, s: number): void {
    const l = Math.hypot(dx, dz) || 1, rx = dz / l, rz = -dx / l, uy = dz * rx - dx * rz; const a = this.mesh.instanceMatrix.array as Float32Array, o = i * 16;
    const Ux = dy * rz, Uz = -dy * rx; a[o] = rx * s; a[o + 1] = 0; a[o + 2] = rz * s; a[o + 3] = 0; a[o + 4] = Ux * s; a[o + 5] = uy * s; a[o + 6] = Uz * s; a[o + 7] = 0; a[o + 8] = dx * s; a[o + 9] = dy * s; a[o + 10] = dz * s; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
  }
  flush(): void { this.mesh.instanceMatrix.needsUpdate = true; this.attr.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.depth.dispose(); this.mesh.dispose(); }
}

/** things to swim round: x, z, radius, top */
const ROCKS: [number, number, number, number][] = [[-4.4, -19.6, 2.7, 11], [4.5, -19.2, 2.4, 13], [-0.9, -22, 3.0, 16.5], [0, -18.6, 3.4, 9], [P.galleon.x, P.galleon.z, 3.4, 6.5], [P.galleon.x - 4, P.galleon.z + 1.4, 2.6, 7], [P.galleon.x + 4, P.galleon.z - 1.6, 2.6, 8], [P.diver.x, P.diver.z, 1.1, 5], [P.chest.x, P.chest.z, 1.6, 3.4], [P.arch.x - 2, P.arch.z, 1.3, 7.5], [P.arch.x + 2, P.arch.z, 1.3, 7]];
interface School { sh: Shoal; n: number; p: Float32Array; v: Float32Array; ph: Float32Array; s: Float32Array; size: number; sp: number; y: [number, number]; goal(t: number, o: THREE.Vector3): void; k: number }

export interface Fish { group: THREE.Group; gold: THREE.Vector3; goldDir: THREE.Vector3; update(dt: number, t: number, night: number, scare: number): void; dispose(): void }
export function buildFish(engine: Engine, homes: THREE.Vector3[]): Fish {
  const group = new THREE.Group(); group.name = 'fish'; const glow = { value: 0 }, R = new Rng('aquarium-fish'), q = engine.quality.name, f = q === 'low' ? 0.5 : q === 'medium' ? 0.8 : 1; const goal = new THREE.Vector3(), G = new THREE.Vector3();
  const mk = (b: Body, key: string, n0: number, size: number, sp: number, y: [number, number], g: School['goal'], k = 1): School => { const n = Math.round(n0 * f), sh = new Shoal(b, n, key, glow); const S: School = { sh, n, p: new Float32Array(n * 3), v: new Float32Array(n * 3), ph: new Float32Array(n), s: new Float32Array(n), size, sp, y, goal: g, k }; g(0, G); for (let i = 0; i < n; i++) { S.p[i * 3] = G.x + R.gauss() * 2.6; S.p[i * 3 + 1] = clamp(G.y + R.gauss() * 1.1, y[0], y[1]); S.p[i * 3 + 2] = G.z + R.gauss() * 2.2; S.v[i * 3] = R.range(-1, 1); S.v[i * 3 + 2] = R.range(-1, 1); S.ph[i] = R.next() * 6; S.s[i] = size * R.range(0.8, 1.2); } group.add(sh.mesh); return S; };
  const schools = [
    mk(NEON, 'neon', 84, 0.92, 2.5, [2.2, 6], (t, o) => { const a = t * 0.085; o.set(-3 + 17 * Math.sin(a) + 5 * Math.sin(a * 2.3), 3.7 + 0.8 * Math.sin(a * 3.1), 2 + 13 * Math.cos(a * 1.37 + 0.4)); }),
    mk(LEMON, 'lemon', 34, 1.55, 2.2, [4, 11], (t, o) => { const a = t * 0.07 + 0.9; o.set(13 + 12 * Math.cos(a), 6.6 + 1.6 * Math.sin(a * 1.7), -9 + 9.5 * Math.sin(a * 1.21)); }),
    mk(ANTHIAS, 'anthias', 56, 1.12, 2.5, [3.5, 11.5], (t, o) => { const a = t * 0.078 + 3.4; o.set(-15 + 11 * Math.cos(a), 6.4 + 2.2 * Math.sin(a * 1.3), -8 + 12 * Math.sin(a * 0.83)); }),
  ];
  const clowns = new Shoal(CLOWN, Math.max(1, homes.length * 2), 'clown', glow); group.add(clowns.mesh);
  const gold = new Shoal(GOLD, 1, 'gold', glow, true); group.add(gold.mesh);
  // ---- the goldfish's round: along the back, down one side, past the front pane for a look at you, and round again. It keeps to the glass, so it never parks on top of the game
  const loop = new THREE.CatmullRomCurve3([[-25, 9.2, 11], [-25.4, 10.6, -4], [-21, 12.4, -17], [-8, 13.4, -23], [9, 13.2, -23], [21, 11.8, -18], [25.4, 10.2, -4], [25.4, 8.4, 10], [21.5, 7.2, 20.5], [9, 6.6, 23.4], [-6, 6.7, 23.4], [-19.5, 7.6, 20.5]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'centripetal'); loop.arcLengthDivisions = 300; const LEN = loop.getLength();
  let u0 = 0.5; while (u0 < 1 && (loop.getPointAt(u0).z < 16 || loop.getPointAt(u0).x > 15)) u0 += 0.004;
  let gs = u0 * LEN - 2.8 * 2.7, gsp = 2, gph = 0, turn = 0, towers: THREE.Object3D | undefined, look = 0; const gp = new THREE.Vector3(), gd = new THREE.Vector3(0, 0, 1), gn = new THREE.Vector3(); const obs: number[] = []; const HOME = homes.map((h) => ({ h, a: R.next() * 6, b: R.next() * 6 }));
  const cp = new Float32Array(clowns.n * 3), cd = new Float32Array(clowns.n * 3).fill(0.5);

  const step = (S: School, dt: number, t: number, scare: number): void => {
    const { p, v, n, size } = S; S.goal(t, goal); const RR = (size * 2.2) ** 2, SR = (size * 0.95) ** 2; let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 3]; cy += p[i * 3 + 1]; cz += p[i * 3 + 2]; } cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const o = i * 3, x = p[o], y = p[o + 1], z = p[o + 2]; let ax = (goal.x - x) * 0.10 + (cx - x) * 0.10, ay = (goal.y - y) * 0.22 + (cy - y) * 0.08, az = (goal.z - z) * 0.10 + (cz - z) * 0.10, mx = 0, my = 0, mz = 0, m = 0;
      for (let j = 0; j < n; j++) { if (j === i) continue; const e = j * 3, dx = x - p[e], dy = y - p[e + 1], dz = z - p[e + 2], d2 = dx * dx + dy * dy * 1.6 + dz * dz; if (d2 > RR) continue; if (d2 < SR) { const k = 3.4 * (1 / (d2 + 0.02) - 1 / SR) * size; ax += dx * k; ay += dy * k; az += dz * k; } mx += v[e]; my += v[e + 1]; mz += v[e + 2]; m++; }
      if (m) { ax += (mx / m - v[o]) * 1.5; ay += (my / m - v[o + 1]) * 1.2; az += (mz / m - v[o + 2]) * 1.5; }
      // things in the way: figures, towers, masonry, and a goldfish
      for (let k = 0; k < obs.length; k += 4) { if (y > obs[k + 3]) continue; const dx = x - obs[k], dz = z - obs[k + 1], r = obs[k + 2] + size * 0.8, d2 = dx * dx + dz * dz; if (d2 > r * r) continue; const d = Math.sqrt(d2) + 0.01, w = (r - d) / r; const f2 = 26 * w; ax += (dx / d) * f2; az += (dz / d) * f2; const side = Math.sign(v[o] * dz - v[o + 2] * dx) || 1; ax += (dz / d) * f2 * 0.5 * side; az -= (dx / d) * f2 * 0.5 * side; ay += w * 3; }
      { const dx = x - gp.x, dy = y - gp.y, dz = z - gp.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 30) { const w = (30 - d2) / 30 * 9 / (Math.sqrt(d2) + 0.5); ax += dx * w; ay += dy * w; az += dz * w; } }
      if (scare > 0) { const dx = x - CURTAIN.x, dz = z - CURTAIN.z, d = Math.hypot(dx, dz), e = d - CURTAIN.r; if (Math.abs(e) < 3) { const w = (3 - Math.abs(e)) * 9 * scare * (e < 0 ? -1 : 1); ax += (dx / d) * w; az += (dz / d) * w; } }
      const gy = height(x, z) + 0.8 + size * 0.4; ay += Math.max(0, gy + 0.6 - y) * 9 - Math.max(0, y - S.y[1]) * 5 + Math.max(0, S.y[0] - y) * 4; ax += Math.max(0, -27.5 - x) * 9 - Math.max(0, x - 27.5) * 9; az += Math.max(0, -23.4 - z) * 9 - Math.max(0, z - 23.4) * 9;
      ax += noise2(t * 0.5 + i * 7.1, 3) * 1.4 - 0.7; az += noise2(t * 0.5 + i * 3.7, 9) * 1.4 - 0.7;
      let vx = v[o] + ax * dt, vy = (v[o + 1] + ay * dt) * (1 - 0.9 * dt), vz = v[o + 2] + az * dt; const sp = Math.hypot(vx, vy, vz) || 1, want = clamp(sp, S.sp * 0.55, S.sp * 1.9); let k = lerp(sp, want, 1 - Math.exp(-3 * dt)) / sp; if (sp > S.sp * 2.4) k = (S.sp * 2.4) / sp; vx *= k; vy *= k; vz *= k; const h = Math.hypot(vx, vz), mxy = h * 0.7; vy = clamp(vy, -mxy, mxy);
      const hd = Math.atan2(v[o], v[o + 2]), h2 = Math.atan2(vx, vz); let tr = h2 - hd; if (tr > Math.PI) tr -= Math.PI * 2; else if (tr < -Math.PI) tr += Math.PI * 2;
      v[o] = vx; v[o + 1] = vy; v[o + 2] = vz; p[o] = x + vx * dt; p[o + 1] = Math.min(SURFACE_Y - 1, Math.max(gy - 0.5, y + vy * dt)); p[o + 2] = z + vz * dt; const s2 = Math.hypot(vx, vy, vz); S.ph[i] += dt * (5 + s2 * 4.2); const q3 = S.sh.sw; q3[o] = S.ph[i]; q3[o + 1] = 0.55 + 0.35 * (s2 / S.sp); q3[o + 2] = lerp(q3[o + 2], clamp(tr / Math.max(dt, 0.004) * 0.35, -1, 1), Math.min(1, dt * 6)); S.sh.put(i, p[o], p[o + 1], p[o + 2], vx / s2, vy / s2, vz / s2, S.s[i]);
    }
    S.sh.flush();
  };
  const scan = (): void => { obs.length = 0; for (const r of ROCKS) obs.push(...r); for (let i = 0; i < 4; i++) { const b = BEND.value[i]; if (b.w > 0) obs.push(b.x, b.z, 1.9, b.y + 4); } towers ??= engine.scene.getObjectByName('towers'); if (towers) for (const o of towers.children) if (o.visible && o.children.length && Math.abs(o.position.x) + Math.abs(o.position.z) > 0.01) obs.push(o.position.x, o.position.z, 1.8, o.position.y + 5); };
  const tick = (dt: number, t: number, scare: number): void => {
    // it swims; it stops in the middle of the tank; it has forgotten why; it swims
    const c = t % 23, lost = smooth(16, 17.5, c) * (1 - smooth(20.5, 22, c)); gsp = lerp(2.7, 0.25, lost); gs = (gs + gsp * dt) % LEN; loop.getPointAt(gs / LEN, gn); loop.getTangentAt(gs / LEN, G); const tr = Math.atan2(G.x, G.z) - Math.atan2(gd.x, gd.z); turn = lerp(turn, clamp((Math.abs(tr) > 3 ? 0 : tr) / Math.max(dt, 0.004) * 0.9, -1, 1), Math.min(1, dt * 2)); gd.copy(G); gp.copy(gn); gp.y += 0.25 * Math.sin(t * 0.7); gph += dt * (1.5 + gsp * 0.95); gold.sw[0] = gph; gold.sw[1] = 0.45 + 0.28 * (gsp / 2.7); gold.sw[2] = turn; gold.put(0, gp.x, gp.y, gp.z, gd.x, gd.y, gd.z, 7.2); gold.flush();
    for (const S of schools) step(S, dt, t, scare);
    for (let i = 0; i < clowns.n; i++) { const H = HOME[i >> 1], o = i * 3, w = t * (0.55 + 0.1 * (i % 3)) + H.a + (i & 1) * 2.4, nx = H.h.x + Math.cos(w) * 0.75 + Math.sin(w * 2.7) * 0.22, nz = H.h.z + Math.sin(w * 1.3 + H.b) * 0.6, ny = H.h.y + 1.05 + 0.3 * Math.sin(w * 1.9) + (i & 1) * 0.25; const k = 1 - Math.exp(-dt * 3); const vx = nx - cp[o], vz = nz - cp[o + 2]; cp[o] = nx; cp[o + 1] = ny; cp[o + 2] = nz; const l = Math.hypot(vx, vz) || 1; cd[o] = lerp(cd[o], vx / l, k); cd[o + 2] = lerp(cd[o + 2], vz / l, k); const m = Math.hypot(cd[o], cd[o + 2]) || 1; clowns.sw[o] = t * 13 + i * 2; clowns.sw[o + 1] = 0.8; clowns.put(i, nx, ny, nz, cd[o] / m, 0, cd[o + 2] / m, i & 1 ? 0.72 : 1.0); } if (HOME.length) clowns.flush();
  };
  scan(); for (let i = 0; i < 40; i++) tick(1 / 12, i / 12, 0);
  return {
    group, gold: gp, goldDir: gd,
    update(dt, t, night, scare) { glow.value = 0.05 + 2.6 * night; if ((look -= dt) < 0) { look = 0.12; scan(); } let left = Math.min(dt, 1.2); while (left > 1e-4) { const h = Math.min(left, 0.05); tick(h, t + 6 - left + h, scare); left -= h; } },
    dispose() { for (const S of schools) S.sh.dispose(); clowns.dispose(); gold.dispose(); },
  };
}
