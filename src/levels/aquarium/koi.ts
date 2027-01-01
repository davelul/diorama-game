/**
 * The koi that swam up the waterfall and came out at the top as a dragon. There is one in every old story and one here: it goes round and round the towers of the palace, high in the back of the water, and has never been seen to hurry.
 * Its body is laid along the line it swims, link by link, so it pours itself round a corner instead of turning. Four hundred points, moved here and not in a shader.
 */
import * as THREE from 'three';
import { clamp01, lerp, smooth } from '@/core/math';
import { depthMaterialFor, patchMaterial } from '@/render/patch';
import type { V3 } from '@/kit/geo';
import { lin, mixV } from './shapes';

/** a line to follow: place at so many units along it */
export interface Line { readonly length: number; at(s: number): { x: number; y: number; z: number } }
const N = 40, LAST = 1.62;   // samples along the spine, from the nose to the hem of the tail (1 = the root of the tail)

export class Koi {
  readonly mesh: THREE.Mesh; readonly head = new THREE.Vector3(); private s = 0; private ph = 0; private rest: Float32Array; private rn: Float32Array; private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private glow = { value: 0 }; private depth: THREE.Material;
  private sp = new Float32Array((N + 1) * 9);
  constructor(private line: Line, private long = 6.2, start = 0) {
    this.s = start; const p: number[] = [], n: number[] = [], c: number[] = [], k: number[] = [], ix: number[] = []; const L = long;
    // rest: [t along, x across, y up, how loose]; normals in the same frame (x, y, back along the body)
    const v = (t: number, x: number, y: number, loose: number, nx: number, ny: number, nz: number, col: V3, fin: number, g = 0): number => { p.push(t, x, y, loose); const l = Math.hypot(nx, ny, nz) || 1; n.push(nx / l, ny / l, nz / l); c.push(...col); k.push(fin, g); return p.length / 4 - 1; };
    const WHITE = lin('#fff3e6'), RED = lin('#ff4a22'), GOLD = lin('#ffbe3a'), PALE = lin('#ffe9c8'), rad = (t: number): number => L * (t < 0.07 ? lerp(0.028, 0.060, Math.sqrt(t / 0.07)) : t < 0.16 ? lerp(0.060, 0.073, smooth(0.07, 0.16, t)) : lerp(0.073, 0.014, Math.pow((t - 0.16) / 0.84, 1.2)));
    // the coat of a koi: white, with three red saddles whose edges wander
    const coat = (t: number, a: number): V3 => { const y = Math.cos(a), w = 0.018 * Math.sin(a * 3 + t * 20); let red = 0; for (const [m, h, d] of [[0.06, 0.055, 0.1], [0.29, 0.085, -0.35], [0.55, 0.10, -0.15], [0.82, 0.07, -0.4]]) if (Math.abs(t - m + w) < h * (0.75 + 0.35 * y) && y > d) red = 1; return red ? RED : y < -0.35 ? PALE : WHITE; };
    const R = 46, S = 14; for (let i = 0; i <= R; i++) { const t = i / R; for (let j = 0; j <= S; j++) { const a = (j / S) * Math.PI * 2, r = rad(t), e = t < 0.1 ? 1 - 0.25 * smooth(0.1, 0.0, t) * (Math.cos(a) > 0 ? 1 : 0.4) : 1; v(t, Math.sin(a) * r * 0.92, Math.cos(a) * r * e * 1.06, 0, Math.sin(a), Math.cos(a), t < 0.05 ? -0.9 : 0, coat(t, a), 0, 0.10); } }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, d = a + S + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); }
    const nose = v(0, 0, -L * 0.004, 0, 0, 0, -1, WHITE, 0); for (let j = 0; j < S; j++) ix.push(nose, j + 1, j);
    const strip = (nu: number, nv: number, f: (u: number, w: number) => [number, number, number, number], nr: V3, col: (u: number, w: number) => V3, g = 0.3): void => { const o = p.length / 4; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); v(q[0], q[1], q[2], q[3], ...nr, col(i / nu, j / nv), 0.15 + 0.85 * (j / nv), g * (j / nv)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, d = a + nv + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); } };
    const silk = (_u: number, w: number): V3 => mixV(mixV(RED, GOLD, smooth(0.05, 0.55, w)), PALE, smooth(0.72, 1, w));
    const flame = (_u: number, w: number): V3 => mixV(mixV(RED, lin('#ff8424'), smooth(0.0, 0.5, w)), GOLD, smooth(0.55, 1, w));
    // a mane from the crown to the tail, in flames; a low one under the belly; two pairs of fins, and a tail like the sleeves of a dancer
    strip(56, 3, (u, w) => { const t = lerp(0.075, 0.99, u), h = L * (0.088 * Math.sin(Math.PI * Math.pow(u, 0.5)) + 0.020) * (0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * 11))); return [t + w * h / L * 0.9, 0, rad(t) * 0.94 + w * h, w * 0.5]; }, [1, 0.15, 0], flame);
    strip(16, 2, (u, w) => { const t = lerp(0.60, 0.97, u), h = L * 0.045 * Math.sin(Math.PI * Math.pow(u, 0.7)); return [t + w * 0.05, 0, -rad(t) * 0.94 - w * h, w * 0.5]; }, [1, -0.15, 0], flame);
    for (const s of [-1, 1]) for (const [t0, k2] of [[0.20, 1], [0.58, 0.62]] as const) strip(7, 4, (u, w) => { const a = lerp(-0.55, 0.85, u), r = L * 0.22 * k2 * w * (0.86 + 0.14 * Math.cos(u * 18)); return [t0 + (w * 0.02) + (r * Math.cos(a) * 0.72) / L, s * (rad(t0) * 0.86 + r * 0.80), -rad(t0) * 0.35 + Math.sin(a) * r * 0.35 - r * 0.16, w * 1.0]; }, [0, 1, 0], silk);
    // the tail: seven ribbons of silk that leave the root together, belly out, and run to a point each at its own length
    const tail: [number, number, number, number][] = [[0, 0.015, 0.66, 0.030]]; for (const s of [-1, 1]) tail.push([s * 0.055, 0.150, 0.50, 0.032], [s * 0.120, 0.045, 0.60, 0.036], [s * 0.065, -0.100, 0.44, 0.028]);
    for (const [x, y, l, h] of tail) strip(2, 12, (u, w) => { const o = u * 2 - 1, wd = h * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, 0.05 + 0.95 * w), 0.62)), 0.85) * (1 - 0.35 * w) + 0.006 * (1 - w), q = Math.hypot(x, y) || 1; return [0.95 + w * l + Math.abs(o) * 0.02 * w, L * (x * Math.pow(w, 0.8) * (1 + 0.25 * Math.sin(w * 5)) - o * wd * y / q * 0.5), L * (y * Math.pow(w, 0.75) + 0.014 * Math.sin(w * 7 + x * 30) + o * wd * (0.55 + 0.45 * Math.abs(x) / q)), 0.2 + w * 2.6]; }, [Math.sign(x) * 0.8 || 0.5, 0.6, 0], silk, 0.5);
    // the head: horns like young antlers, whiskers, and two calm eyes
    const rod = (pts: [number, number, number, number][], r0: number, r1: number, col: V3, g: number): void => { const o = p.length / 4, m = 6; pts.forEach((q, i) => { const r = lerp(r0, r1, i / (pts.length - 1)); for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2; v(q[0], q[1] + Math.sin(a) * r, q[2] + Math.cos(a) * r, q[3], Math.sin(a), Math.cos(a), 0, col, 0, g); } }); for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, d = a + m + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); } };
    for (const s of [-1, 1]) {
      rod([[0.085, s * L * 0.022, L * 0.044, 0], [0.115, s * L * 0.038, L * 0.078, 0], [0.165, s * L * 0.046, L * 0.098, 0], [0.205, s * L * 0.058, L * 0.128, 0]], L * 0.010, L * 0.003, GOLD, 0.4); rod([[0.135, s * L * 0.042, L * 0.088, 0], [0.145, s * L * 0.056, L * 0.112, 0]], L * 0.007, L * 0.003, GOLD, 0.4);
      const w: [number, number, number, number][] = []; for (let i = 0; i <= 9; i++) { const q = i / 9; w.push([0.018 + q * 0.34, s * L * (0.022 + 0.075 * Math.sin(q * 2.2)), L * (-0.006 - 0.030 * Math.sin(q * 3.0)), q * 1.3]); } rod(w, L * 0.0055, L * 0.0018, GOLD, 0.6);
      const eye = (r: number, out: number, col: V3, g: number): void => { const o = p.length / 4, a0 = 6, b0 = 10, et = 0.062, X = rad(et) * 0.74 + out, Y = L * 0.018; for (let i = 0; i <= a0; i++) for (let j = 0; j <= b0; j++) { const a = (i / a0) * Math.PI * 0.55, b = (j / b0) * Math.PI * 2; v(et + (Math.sin(a) * Math.cos(b) * r) / L, s * (X + Math.cos(a) * r * 0.7), Y + Math.sin(a) * Math.sin(b) * r, 0, s * Math.cos(a), Math.sin(a) * Math.sin(b), Math.sin(a) * Math.cos(b), col, 0, g); } for (let i = 0; i < a0; i++) for (let j = 0; j < b0; j++) { const a = o + i * (b0 + 1) + j, d = a + b0 + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); } }; eye(L * 0.015, 0, lin('#ffd85a'), 0.9); eye(L * 0.0085, L * 0.0065, lin('#120a1c'), 0);
    }
    const g = new THREE.BufferGeometry(), m = p.length / 4; this.rest = new Float32Array(p); this.rn = new Float32Array(n); this.pos = new THREE.BufferAttribute(new Float32Array(m * 3), 3); this.nor = new THREE.BufferAttribute(new Float32Array(m * 3), 3); this.pos.setUsage(THREE.DynamicDrawUsage); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2)); const tv = new Float32Array(m * 2); for (let i = 0; i < m; i++) { tv[i * 2] = p[i * 4] * L; tv[i * 2 + 1] = Math.atan2(p[i * 4 + 1], p[i * 4 + 2]); } g.setAttribute('aT', new THREE.BufferAttribute(tv, 2)); g.setIndex(ix);
    const mat = new THREE.MeshStandardMaterial({ name: 'koi dragon', vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }); mat.userData.ink = 0.55; mat.userData.rim = 0.4;
    patchMaterial(mat, { key: 'koi2', uniforms: { uKoi: this.glow }, vertexPars: 'attribute vec2 aK, aT; varying vec2 vK, vT;', vertexPos: 'vK = aK; vT = aT;', fragPars: 'varying vec2 vK, vT; uniform float uKoi;',
      // rows of scales over the back, each a drawn crescent; rays in the silk
      fragColor: /* glsl */`{ vec2 q = vec2(vT.x*5.2, vT.y*3.2); q.y += 0.5*mod(floor(q.x), 2.0); vec2 f = vec2(fract(q.x), fract(q.y) - 0.5); float c_ = length(f*vec2(1.0, 1.1) - vec2(0.10, 0.0)) - 0.66, k_ = max(fwidth(c_), 0.01); diffuseColor.rgb *= 1.0 - 0.20*step(vK.x, 0.001)*smoothstep(0.07 + k_, 0.07, abs(c_))*step(0.9, vT.x)*step(abs(vT.y), 1.9)*smoothstep(0.5, 0.2, k_);
        float y_ = sin(vT.x*9.0 + vK.x*3.0), a_ = max(fwidth(y_), 0.02); diffuseColor.rgb *= 1.0 - 0.14*step(0.16, vK.x)*smoothstep(0.55 - a_, 0.55 + a_, y_); }`,
      fragEmissive: 'totalEmissiveRadiance += vColor.rgb*(vK.y*uKoi + 0.10 + 0.38*step(0.1, vK.x));' });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.name = 'koi dragon'; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = this.depth = depthMaterialFor(mat); this.mesh.userData.noFit = this.mesh.userData.noContact = true; this.update(0, 0, 0);
  }
  update(dt: number, t: number, night: number): void {
    this.glow.value = 0.05 + 1.25 * night; const v = 3.0 + 0.7 * Math.sin(t * 0.17); this.s = (this.s + v * dt) % this.line.length; this.ph = (this.ph + dt * 2.6) % (Math.PI * 200); const sp = this.sp, L = this.long, ph = this.ph;
    // the spine: where the line was so many units ago, and a wave that grows toward the tail
    for (let i = 0; i <= N; i++) { const u = (i / N) * LAST, q = this.line.at(this.s - u * L), o = i * 9; sp[o] = q.x; sp[o + 1] = q.y + 0.22 * Math.sin(t * 0.7 - u * 2.4); sp[o + 2] = q.z; }
    for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 1) * 9, b = Math.min(N, i + 1) * 9, o = i * 9; let x = sp[b] - sp[a], y = sp[b + 1] - sp[a + 1], z = sp[b + 2] - sp[a + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const h = Math.hypot(x, z) || 1; sp[o + 3] = x; sp[o + 4] = y; sp[o + 5] = z; sp[o + 6] = -z / h; sp[o + 7] = x / h; sp[o + 8] = h; }
    const P = this.pos.array as Float32Array, Q = this.nor.array as Float32Array, R = this.rest, W = this.rn, m = R.length / 4;
    for (let i = 0; i < m; i++) {
      const t0 = R[i * 4], f = clamp01(t0 / LAST) * N, j = Math.min(N - 1, Math.floor(f)), k = f - j, a = j * 9, b = a + 9, g = (n: number): number => sp[a + n] + (sp[b + n] - sp[a + n]) * k, loose = R[i * 4 + 3];
      const bx = g(3), by = g(4), bz = g(5), sx = g(6), sz = g(7), h = g(8), ux = -by * bx / h, uy = h, uz = -by * bz / h, amp = L * (0.010 + 0.045 * t0 * t0), x = R[i * 4 + 1] + Math.sin(ph - t0 * 7.5) * amp + loose * L * 0.014 * Math.sin(ph * 1.3 - t0 * 11 + R[i * 4 + 2] * 2), y = R[i * 4 + 2] + loose * L * 0.014 * Math.cos(ph * 1.1 - t0 * 8 + R[i * 4 + 1] * 1.5);
      P[i * 3] = g(0) + sx * x + ux * y; P[i * 3 + 1] = g(1) + uy * y; P[i * 3 + 2] = g(2) + sz * x + uz * y; const nx = W[i * 3], ny = W[i * 3 + 1], nz = W[i * 3 + 2]; Q[i * 3] = sx * nx + ux * ny + bx * nz; Q[i * 3 + 1] = uy * ny + by * nz; Q[i * 3 + 2] = sz * nx + uz * ny + bz * nz;
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true; this.head.set(sp[0], sp[1], sp[2]);
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.depth.dispose(); }
}
