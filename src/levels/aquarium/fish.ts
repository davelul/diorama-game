/**
 * Fish. Three schools, each one long ribbon of silk; clownfish that never leave home; and one goldfish the size of a bus.
 * Nobody here thinks. Every place and every heading is a smooth function of the clock along a prepared line, so nothing can hesitate, flip or tremble at any frame rate or after any length of play.
 */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { clamp01, lerp, smooth } from '@/core/math';
import { detail } from '@/core/detail';
import { depthMaterialFor, patchMaterial, type Patch } from '@/render/patch';
import type { Engine } from '@/render/engine';
import { CURTAIN, PLACES as P, height } from './land';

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
const GOLD: Body = (() => { const o = hex('#ff7a24'), w = hex('#ffe6c4'), r = hex('#ffa24a'); return { top: prof(0.235, 0.36, 0.055, 0.6), bot: prof(0.215, 0.42, 0.055, 0.6), wid: prof(0.155, 0.32, 0.03, 0.62), rings: 42, seg: 24, col: () => [o, 0.08], fin: (_t, q) => [mix(r, w, smooth(0.45, 0.6, q)), 0.0], tail: { len: 0.52, h: 0.33, fork: 0.42, veil: 1 }, dorsal: [0.26, 0.84, 0.17], anal: [0.7, 0.92, 0.13], pect: 0.17, eye: 0.040, eyeAt: [0.155, 0.36], iris: '#ffd25a' }; })();

const swim = (key: string, big: boolean, uGlow: THREE.IUniform<number>): Patch => ({
  key: 'fish3' + key, uniforms: { uGlowF: uGlow },
  vertexPars: 'attribute vec3 aSwim; attribute vec2 aK; varying vec3 vFp; varying vec2 vFk;',
  // aSwim: phase of the tail beat, its strength, bend of the whole body in a turn
  vertexPos: /* glsl */`float s_ = 0.5 - transformed.z; vFp = position; vFk = aK; transformed.x += (sin(aSwim.x - s_*${big ? '3.4' : '4.4'})*aSwim.y + aSwim.z*1.3)*(0.012 + 0.13*s_*s_); transformed.x += aK.x*sin(aSwim.x*${big ? '0.9' : '1.6'} - s_*7.0 + transformed.y*6.0)*${big ? '0.026' : '0.012'};
    ${big ? 'if (abs(position.x) > 0.05 && aK.x > 0.1) transformed.y += aK.x*sin(aSwim.x*0.7 + 1.0)*0.05; float m_ = smoothstep(0.42, 0.5, position.z)*(1.0 - aK.x); transformed.y -= m_*0.03;' : ''}`,
  fragPars: 'varying vec3 vFp; varying vec2 vFk; uniform float uGlowF;',
  // the big one is drawn: cream belly and cheeks with a clean wavy edge, a darker saddle, one gill, a few crescents for scales, rays in the fins
  fragColor: big ? /* glsl */`{ float b_ = 1.0 - step(0.01, vFk.x), e_ = max(fwidth(vFp.y), 0.0015), w_ = 0.022*sin(vFp.z*26.0) + 0.012*sin(vFp.z*51.0 + 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.80, 0.55), b_*smoothstep(e_, -e_, vFp.y + 0.070 + w_)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.13, 0.03), b_*smoothstep(-e_, e_, vFp.y - 0.110 + 1.6*w_)*smoothstep(0.24, 0.20, vFp.z));
      float r_ = length((vFp.zy - vec2(0.36, 0.0))*vec2(1.0, 0.8)) - 0.125, g_ = max(fwidth(r_), 0.001); diffuseColor.rgb *= 1.0 - 0.45*b_*step(vFp.z, 0.29)*smoothstep(0.007 + g_, 0.007, abs(r_));
      vec2 q = vec2(vFp.z*13.0, vFp.y*11.0); q.y += 0.5*mod(floor(q.x), 2.0); vec2 f = vec2(fract(q.x), fract(q.y) - 0.5); float c_ = length(f*vec2(1.0, 1.15) - vec2(-0.10, 0.0)) - 0.62, k_ = max(fwidth(c_), 0.01); diffuseColor.rgb *= 1.0 - 0.20*b_*smoothstep(0.05 + k_, 0.05, abs(c_))*step(abs(f.y), 0.42)*smoothstep(0.17, 0.12, vFp.z)*smoothstep(-0.24, -0.16, vFp.z)*step(-0.05, vFp.y);
      float y_ = sin(atan(vFp.y, -vFp.z - 0.2)*34.0), a_ = max(fwidth(y_), 0.02); diffuseColor.rgb *= 1.0 - 0.16*step(0.2, vFk.x)*smoothstep(0.55 - a_, 0.55 + a_, y_); }` : '',
  fragRough: `roughnessFactor = mix(${big ? '0.34' : '0.6'}, 0.8, step(0.1, vFk.x));`,
  fragEmissive: 'totalEmissiveRadiance += vColor.rgb*vFk.y*uGlowF;',
} satisfies Patch);

class Shoal {
  readonly mesh: THREE.InstancedMesh; readonly sw: Float32Array; private attr: THREE.InstancedBufferAttribute; private depth: THREE.Material | null = null;
  constructor(body: Body, readonly n: number, key: string, glow: THREE.IUniform<number>, o: { big?: boolean; shadow?: boolean } = {}) {
    const g = fishGeo(body); this.sw = new Float32Array(n * 3); this.attr = new THREE.InstancedBufferAttribute(this.sw, 3); this.attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSwim', this.attr);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); m.userData.ink = o.big ? 0.55 : 0; m.userData.rim = o.big ? 0.4 : 0; patchMaterial(m, swim(key, !!o.big, glow)); this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.receiveShadow = !!o.big; this.mesh.name = 'fish:' + key; this.mesh.userData.noFit = true;
    if (o.shadow) { this.mesh.castShadow = true; this.mesh.customDepthMaterial = this.depth = depthMaterialFor(m); }
  }
  /** position, unit heading, size */
  put(i: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, s: number): void {
    const l = Math.hypot(dx, dz) || 1, rx = dz / l, rz = -dx / l, uy = dz * rx - dx * rz; const a = this.mesh.instanceMatrix.array as Float32Array, o = i * 16;
    const Ux = dy * rz, Uz = -dy * rx; a[o] = rx * s; a[o + 1] = 0; a[o + 2] = rz * s; a[o + 3] = 0; a[o + 4] = Ux * s; a[o + 5] = uy * s; a[o + 6] = Uz * s; a[o + 7] = 0; a[o + 8] = dx * s; a[o + 9] = dy * s; a[o + 10] = dz * s; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
  }
  flush(): void { this.mesh.instanceMatrix.needsUpdate = true; this.attr.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.depth?.dispose(); this.mesh.dispose(); }
}

/** A closed line through the water, laid out in even steps and ironed smooth: place, direction and bend by arc length. */
class Lane {
  readonly length: number; private readonly n = 1024; private readonly d: Float32Array; readonly out = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, bend: 0 };
  constructor(pts: [number, number, number][], iron = 5) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal'); c.arcLengthDivisions = 3000; const n = this.n; let q = new Float32Array(n * 3); const v = new THREE.Vector3(); for (let i = 0; i < n; i++) { c.getPointAt(i / n, v); q.set([v.x, v.y, v.z], i * 3); }
    const L0 = c.getLength(), w = Math.round((1.1 * n) / L0), ironed = (a: Float32Array, m: number): Float32Array => { const r = new Float32Array(a.length); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { let s = 0; for (let j = -w; j <= w; j++) s += a[((i + j + n) % n) * m + k]; r[i * m + k] = s / (2 * w + 1); } return r; };
    for (let k = 0; k < iron; k++) q = ironed(q, 3) as Float32Array<ArrayBuffer>; let L = 0; for (let i = 0; i < n; i++) { const a = i * 3, b = ((i + 1) % n) * 3; L += Math.hypot(q[b] - q[a], q[b + 1] - q[a + 1], q[b + 2] - q[a + 2]); } this.length = L;
    let e = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = ((i - 1 + n) % n) * 3, b = ((i + 1) % n) * 3, x = q[b] - q[a], y = q[b + 1] - q[a + 1], z = q[b + 2] - q[a + 2], l = Math.hypot(x, y, z); e.set([x / l, y / l, z / l, 0], i * 4); } for (let i = 0; i < n; i++) { const a = ((i - 1 + n) % n) * 4, b = ((i + 1) % n) * 4; e[i * 4 + 3] = ((e[a] * e[b + 2] - e[a + 2] * e[b]) * -1) / ((2 * L) / n); } e = ironed(ironed(e, 4), 4) as Float32Array<ArrayBuffer>;
    this.d = new Float32Array(n * 7); for (let i = 0; i < n; i++) this.d.set([q[i * 3], q[i * 3 + 1], q[i * 3 + 2], e[i * 4], e[i * 4 + 1], e[i * 4 + 2], e[i * 4 + 3]], i * 7);
  }
  at(s: number): Lane['out'] { const n = this.n, u = (((s / this.length) % 1) + 1) % 1 * n, i = Math.floor(u) % n, f = u - Math.floor(u), a = i * 7, b = ((i + 1) % n) * 7, d = this.d, o = this.out; o.x = d[a] + (d[b] - d[a]) * f; o.y = d[a + 1] + (d[b + 1] - d[a + 1]) * f; o.z = d[a + 2] + (d[b + 2] - d[a + 2]) * f; const x = d[a + 3] + (d[b + 3] - d[a + 3]) * f, y = d[a + 4] + (d[b + 4] - d[a + 4]) * f, z = d[a + 5] + (d[b + 5] - d[a + 5]) * f, l = Math.hypot(x, y, z); o.dx = x / l; o.dy = y / l; o.dz = z / l; o.bend = d[a + 6] + (d[b + 6] - d[a + 6]) * f; return o; }
}

const TURN = Math.PI * 20;   // phases are kept small; every multiple used in the shader fits this many times into it
interface School { sh: Shoal; lane: Lane; n: number; /** place in the ribbon 0 head … 1 end, angle, distance from its middle, size */ d: Float32Array; long: number; wide: number; tall: number; speed: number; start: number; beat: number }

export interface Fish { group: THREE.Group; gold: THREE.Vector3; goldDir: THREE.Vector3; update(dt: number, t: number, night: number, scare: number): void; dispose(): void }
export function buildFish(engine: Engine, homes: THREE.Vector3[]): Fish {
  const group = new THREE.Group(); group.name = 'fish'; const glow = { value: 0 }, R = new Rng('aquarium-fish'), q = engine.quality.name, f = q === 'low' ? 0.6 : q === 'medium' ? 0.85 : 1;
  const mk = (b: Body, key: string, n0: number, size: number, o: { long: number; wide: number; tall: number; speed: number; start: number; beat: number }, lane: Lane): School => {
    const n = Math.round(n0 * f), sh = new Shoal(b, n, key, glow, { shadow: q !== 'low' && size > 1.5 }), d = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const l = (i + R.range(0.1, 0.9)) / n; d.set([l, i * 2.39996 + R.range(-0.4, 0.4), Math.sqrt(R.range(0.02, 1)) * Math.pow(Math.sin(Math.PI * Math.pow(l, 0.72)), 0.75), size * R.range(0.84, 1.16)], i * 4); } group.add(sh.mesh); return { sh, lane, n, d, ...o };
  };
  const ay = height(P.arch.x, P.arch.z) + 2.5;
  // the lines keep to the walls, the back and the height above the towers, so a school crosses the picture without covering the road
  const schools = [
    mk(ANTHIAS, 'anthias', 64, 1.25, { long: 15, wide: 1.5, tall: 0.95, speed: 2.5, start: 8, beat: 9 }, new Lane([[-26, 7.2, 14], [-26.6, 8.0, 3], [-25.8, 9.2, -7], [-20.5, 11.0, -12.4], [-13.4, 10.0, -13.2], [-10.6, 8.6, -18.4], [-8.4, 10.0, -23.0], [0, 14.6, -24.4], [8.6, 11.8, -22.8], [10.4, 9.4, -15.0], [3.4, 11.0, -10.2], [-6.6, 9.8, -7.0], [-13.6, 8.4, -1.0], [-15.4, 7.6, 8.4], [-20.4, 6.6, 17.0]])),
    mk(LEMON, 'lemon', 26, 1.7, { long: 12, wide: 1.25, tall: 0.8, speed: 2.1, start: 30, beat: 7 }, new Lane([[P.arch.x - 0.9, ay, P.arch.z - 4.0], [P.arch.x, ay, P.arch.z], [P.arch.x + 1.0, ay + 0.6, P.arch.z + 4.6], [17.0, 8.4, -11.4], [23.4, 9.2, -8.0], [26.8, 8.4, 0.0], [26.4, 7.4, 9.6], [22.4, 7.6, 16.4], [15.0, 8.4, 14.6], [13.4, 9.0, 6.0], [17.4, 9.8, -2.0], [22.0, 10.4, -11.0], [23.6, 9.0, -20.0], [18.6, 6.4, -24.2], [13.6, ay + 0.6, -24.6]])),
    mk(NEON, 'neon', 84, 1.0, { long: 17, wide: 1.2, tall: 0.75, speed: 2.7, start: 40, beat: 11 }, new Lane([[-27.4, 4.6, 18.8], [-19.0, 4.0, 24.2], [-6.0, 3.6, 24.4], [7.0, 3.8, 24.3], [20.0, 4.2, 24.2], [27.4, 5.0, 19.4], [27.6, 6.6, 12.6], [21.4, 7.8, 18.4], [9.0, 7.4, 19.0], [-0.6, 7.2, 13.6], [-9.0, 7.6, 17.0], [-19.0, 6.6, 16.2], [-26.4, 5.8, 10.8]])),
  ];
  const clowns = new Shoal(CLOWN, Math.max(1, homes.length * 2), 'clown', glow), gold = new Shoal(GOLD, 1, 'gold', glow, { big: true, shadow: true }); group.add(clowns.mesh, gold.mesh);
  // ---- the goldfish's round: along the back, down one side, low past the front pane for a look at you, and round again. It keeps to the glass, so it never hides a road
  const round = new Lane([[-25, 9.2, 11], [-25.4, 10.6, -4], [-21, 12.4, -17], [-8, 13.8, -23.4], [9, 13.6, -23.4], [21, 11.8, -18], [25.4, 10.2, -4], [25.8, 8.2, 9], [23.6, 5.2, 19.6], [13, 3.2, 24.5], [1, 2.7, 24.8], [-11, 3.0, 24.6], [-22.6, 5.0, 20.8]], 8);
  let gs = 0; while (gs < round.length && (round.at(gs).z < 16 || round.at(gs).x > 15)) gs += 0.5; gs -= 7.5; let gph = 0; const gp = new THREE.Vector3(), gd = new THREE.Vector3(0, 0, 1); const HOME = homes.map((h) => ({ h, a: R.next() * 6, w: R.range(0.5, 0.62) * R.sign() }));

  const swimAll = (t: number, scare: number): void => {
    for (const S of schools) {
      const s0 = S.start + S.speed * (t + 1.5 * Math.sin(t * 0.21 + S.start)), pace = 1 + 0.315 * Math.cos(t * 0.21 + S.start), tw = t * 0.10 + S.start;
      for (let i = 0; i < S.n; i++) {
        const k = i * 4, lag = S.d[k], an = S.d[k + 1] + tw + lag * 3.4, r = S.d[k + 2], o = S.lane.at(s0 - lag * S.long + 0.35 * Math.sin(t * 0.47 + S.d[k + 1] * 3)), h = Math.hypot(o.dx, o.dz) || 1, a = Math.cos(an) * r * S.wide, b = Math.sin(an) * r * S.tall;
        let x = o.x + (o.dz / h) * a, z = o.z - (o.dx / h) * a; const y = o.y + b;
        if (scare > 0.002 && y < 11) { const dx = x - CURTAIN.x, dz = z - CURTAIN.z, d = Math.hypot(dx, dz) || 1, e = (d - CURTAIN.r) / 2.6, w = scare * 2.4 * e * Math.exp(-e * e); x += (dx / d) * w; z += (dz / d) * w; }   // the curtain parts them
        const j = i * 3; S.sh.sw[j] = (t * S.beat + S.d[k + 1] * 2) % TURN; S.sh.sw[j + 1] = 0.55 + 0.35 * pace; S.sh.sw[j + 2] = Math.max(-1, Math.min(1, o.bend * 3.2)); S.sh.put(i, x, y, z, o.dx, o.dy, o.dz, S.d[k + 3]);
      } S.sh.flush();
    }
    // at home: slow ovals round the anemone, two of a kind on opposite sides
    for (let i = 0; i < clowns.n && HOME.length; i++) { const H = HOME[i >> 1], o = i * 3, sg = Math.sign(H.w), an = t * H.w + H.a + (i & 1) * Math.PI, c = Math.cos(an), s = Math.sin(an), A = 1.0 + 0.12 * Math.sin(t * 0.23 + H.a), B = 0.66; const dx = -s * A * sg, dz = c * B * sg, dy = 0.10 * Math.cos(t * 0.8 + i), l = Math.hypot(dx, dy, dz); clowns.sw[o] = (t * 8 + i * 2) % TURN; clowns.sw[o + 1] = 0.75; clowns.sw[o + 2] = 0.42 * -sg; clowns.put(i, H.h.x + c * A, H.h.y + 1.15 + 0.16 * Math.sin(t * 0.8 + i) + (i & 1) * 0.25, H.h.z + s * B, dx / l, dy / l, dz / l, i & 1 ? 0.85 : 1.15); } if (HOME.length) clowns.flush();
  };
  const drift = (dt: number, t: number): void => {
    // it swims; it stops in the middle of the tank; it has forgotten why; it swims
    const c = t % 23, lost = smooth(15.5, 17.5, c) * (1 - smooth(20.5, 22.5, c)), v = lerp(2.7, 0.3, lost); gs = (gs + v * dt) % round.length; gph = (gph + dt * (1.5 + v * 0.95)) % TURN; const o = round.at(gs); gd.set(o.dx, o.dy, o.dz); gp.set(o.x, o.y + 0.22 * Math.sin(t * 0.7), o.z); gold.sw[0] = gph; gold.sw[1] = 0.45 + 0.28 * (v / 2.7); gold.sw[2] = Math.max(-1, Math.min(1, o.bend * v * 1.6)); gold.put(0, gp.x, gp.y, gp.z, gd.x, gd.y, gd.z, 7.2); gold.flush();
  };
  drift(0, 0); swimAll(0, 0);
  return {
    group, gold: gp, goldDir: gd,
    update(dt, t, night, scare) { glow.value = 0.04 + 1.5 * night; let left = Math.min(dt, 1.2); while (left > 1e-4) { const h = Math.min(left, 0.05); drift(h, t - left + h); left -= h; } swimAll(t, scare); },
    dispose() { for (const S of schools) S.sh.dispose(); clowns.dispose(); gold.dispose(); },
  };
}
