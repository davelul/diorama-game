/** Forty-two legs, counted twice: a dragon that takes the shape of the road its head has already walked. */
import { clamp01, lerp } from '@/core/math';
import type { PathSample } from '@/sim/path';
import { bite, ease, flinch, fract, pulse } from '../anim';
import { Peg, type Rig } from '../rig';
import { hex, PAT, Sculpt, ss, type V3 } from '../sculpt';
import type { PestModel, PestView, PoseEnv } from '../types';
import { crown, eyePair, IVORY, mouth, spine } from './parts';

const N = 21, D = 0.40, Z0 = 0.46, H = 0.40;
const zs = Array.from({ length: N }, (_, i) => -(Z0 + i * D));
const PX = new Float32Array(N + 3), PY = new Float32Array(N + 3), PZ = new Float32Array(N + 3), Q: PathSample = { x: 0, z: 0, tx: 0, tz: 0 };
const dist = (k: number): number => (k === 0 ? 0 : Z0 + (k - 1) * D);
/** place bone i so that rest point c lands on (x,y,z) with the given attitude */
function place(r: Rig, i: number, cy: number, cz: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, s: number): void { r.root(i, 0, 0, 0, yaw, pitch, roll, s); r.pt(i, 0, cy, cz); const o = r.o + i * 12; r.M[o + 3] = x - r.px; r.M[o + 7] = y - r.py; r.M[o + 11] = z - r.pz; }

function layout(v: PestView, env: PoseEnv): void {
  const s = v.scale, sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), road = v.road; let ox = 0, oz = 0, use = false;
  if (road) { road.at(Math.max(0, v.s), v.lane, Q); ox = v.x - Q.x; oz = v.z - Q.z; use = Math.hypot(ox, oz) < 4; }
  const curl = v.act === 'curl' ? ease(v.actW) * (1 - ease((v.actP - 0.86) / 0.14) * 0.6) : 0; const a0 = v.yaw + Math.PI / 2, R0 = 1.72 * s, cx = v.x - R0 * Math.sin(a0), cz = v.z - R0 * Math.cos(a0); let th = 0;
  const hurry = v.act === 'charge' ? 1 : 0, rear = (v.act === 'roar' ? v.actW : 0) + (v.act === 'sweep' ? 0.55 * v.actW : 0) + 0.25 * v.attack, sweep = v.act === 'sweep' ? Math.sin(v.actP * Math.PI * 3) * v.actW : 0;
  for (let k = 0; k < N + 2; k++) {
    const d = dist(k) * s; let x: number, z: number, tx = sy, tz = cy, y: number, under = 0;
    if (use) { const a = v.s - d; road!.at(Math.max(0, a), v.lane, Q); tx = Q.tx; tz = Q.tz; const f = Math.exp(-d / 2.6); x = Q.x + ox * f; z = Q.z + oz * f; if (a < 0) { const o = Math.min(-a, 0.7); x -= tx * o; z -= tz * o; under = -a; } } else { x = v.x - sy * d; z = v.z - cy * d; }
    y = env.ground(x, z); if (under > 0) y = env.ground(Q.x, Q.z) - Math.max(0, under - 0.35) * 0.95;
    const wv = Math.min(1, d / 1.5) * (0.05 + 0.10 * v.run + 0.05 * hurry) * (1 - v.sleep) + (v.death >= 0 ? 0.28 * Math.max(0, 1 - v.death / 1.3) * Math.min(1, d) : 0), w = Math.sin(d * 1.25 - v.walk * 1.7 - v.clock * (v.death >= 0 ? 16 : 0.5)) * wv; x += tz * w; z -= tx * w;
    const L = Math.max(0, 1 - d / (2.6 * s)), lift = Math.pow(L, 1.35) * rear * 1.75 * s; y += lift; if (sweep) { const q = L * sweep * 1.5 * s; x += tz * q; z -= tx * q; }
    if (rear > 0.01) { const back = Math.pow(L, 1.35) * rear * 0.7 * s; x -= tx * back; z -= tz * back; }
    if (curl > 0.001) { if (k > 0) { const R = Math.max(0.55 * s, R0 - (1.0 * s * th) / 6.283); th += ((k === 1 ? Z0 : D) * s) / R; } const R = Math.max(0.55 * s, R0 - (1.0 * s * th) / 6.283), a = a0 + th, gx = cx + R * Math.sin(a), gz = cz + R * Math.cos(a); x = lerp(x, gx, curl); z = lerp(z, gz, curl); y = lerp(y, env.ground(gx, gz) + (k < 3 ? 0.10 * s : 0), curl); }
    PX[k] = x; PY[k] = y; PZ[k] = z;
  }
}
export function centipede(): PestModel {
  const s = new Sculpt(), legs: Peg[] = []; const teal = hex('#0f9c98'), indigo = hex('#26307c'), orange = hex('#ff8a1e'), saff = hex('#ffc62e'), coral = hex('#f0402c'), cream = hex('#ffe6b0'), black = hex('#2a1630');
  // bones: 0 head, 1..21 pieces, 22..27 feelers (3 each), 28/29 poison claws, 30/31 whiskers, 32.. legs, the last pair trailing as a tail
  s.loft({ path: (t) => [0, 0.34, -0.12 - 8.42 * t], sec: (t) => { const q = Math.sqrt(Math.min(1, Math.min(t * 40, (1 - t) * 26) + 0.02)) * (1 - 0.22 * ss(0.5, 1, t)); return [0.36 * q, 0.20 * q, 0.20 * q]; }, n: 8, m: -42, ts: 'lin' }, { col: cream, col2: orange, pat: PAT.stripe, a2: 0.35, uv: (p) => [0, (-p.z - Z0) / D + 0.5], bone: spine(zs, 1, 0.5) });
  for (let i = 0; i < N; i++) { // one car after another, every other one bigger
    const z = zs[i], big = i % 2 === 0, w = 0.545 * (1 - 0.24 * ss(12, 20, i)) * (i === 0 ? 0.90 : 1) * (big ? 1.04 : 0.95), hh = big ? 0.375 : 0.33, f0 = big ? 0.225 : 0.19, f1 = big ? 0.285 : 0.235;
    s.film((u, q) => { const a = lerp(-1.62, 1.62, u), c = Math.cos(a), sn = Math.sin(a), k = lerp(0.93, 1.06, q); return [Math.sign(sn) * Math.pow(Math.abs(sn), 0.86) * w * k, 0.33 + (c > 0 ? Math.pow(c, 0.72) * hh * k : c * 0.4) + 0.03 * q, z + lerp(f0, -f1, q)]; }, 12, 2, { col: big ? teal : indigo, col2: orange, a2: i / N, pat: PAT.plate, uv: (p) => [(p.u - 0.5) * 2, p.v], gloss: 1, bone: 1 + i });
    s.film((u, q) => { const a = lerp(-1.62, 1.62, u), c = Math.cos(a), sn = Math.sin(a), k = lerp(1.06, 0.84, q); return [Math.sign(sn) * Math.pow(Math.abs(sn), 0.86) * w * k, 0.33 + (c > 0 ? Math.pow(c, 0.72) * hh * k : c * 0.4) + 0.03 * (1 - q), z + lerp(-f1, 0, q)]; }, 9, 1, { col: black, bone: 1 + i }, true);
    if (big && i < 19) s.loft({ path: [[0, 0.68, z + 0.08], [0, 0.86 - 0.006 * i, z - 0.06], [0, 0.94 - 0.012 * i, z - 0.26]], sec: (t) => [0.055 * (1 - t) + 0.004, 0.13 * (1 - t) + 0.004], n: 5, m: 3, ts: 'lin' }, { col: orange, col2: saff, pat: PAT.trim, a2: 0.55, bone: 1 + i }); // a fin on every carriage
  }
  const C: V3 = [0, 0.50, 0.10], R: V3 = [0.56, 0.40, 0.50]; s.ball(C, R, { col: coral, gloss: 0.9, bone: 0 }, 16, 11); s.ball([0, 0.30, 0.10], [0.46, 0.17, 0.42], { col: cream, bone: 0 }, 11, 6);
  eyePair(s, C, R, { yaw: 0.56, pitch: 0.34, r: [0.235, 0.225], iris: saff, lid: hex('#8f1a24'), slant: 0.80, bone: 0, up: 0.58, n: 18 }); mouth(s, C, R, { pitch: -0.26, r: [0.250, 0.150], skin: coral, fang: 1, bone: 0 }); s.lens([0, 0.875, 0.02], [0.12, 0.25, 0.04], 0, 1.45, { col: saff, bone: 0 }, 4, 1);
  for (const d of [1, -1]) {
    s.tube([[0.36 * d, 0.76, -0.02], [0.52 * d, 1.00, -0.16], [0.50 * d, 1.22, -0.42]], [0.115, 0.090, 0.006], { col: orange, col2: cream, pat: PAT.trim, a2: 0.55, gloss: 0.8, bone: 0 }, 6, 6); // horns, as a dragon should have
    const a = d > 0 ? 22 : 25, A: V3[] = [[0.16 * d, 0.80, 0.36], [0.42 * d, 1.14, 0.66], [0.80 * d, 1.22, 1.00], [1.20 * d, 1.02, 1.30]]; for (let i = 0; i < 3; i++) s.tube([A[i], [(A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2 + 0.05, (A[i][2] + A[i + 1][2]) / 2], A[i + 1]], [[0.062, 0.055, 0.048, 0.042][i], [0.062, 0.055, 0.048, 0.042][i + 1]], { col: orange, col2: indigo, pat: PAT.stripe, a2: 0.45, uv: (p) => [0, p.v * 2 + 0.2], bone: a + i }, 5, 4); s.ball(A[3], 0.095, { col: saff, gloss: 0.8, bone: a + 2 }, 8, 5);
    const j = d > 0 ? 28 : 29; s.tube([[0.36 * d, 0.24, 0.08], [0.62 * d, 0.22, 0.42], [0.50 * d, 0.22, 0.78], [0.14 * d, 0.24, 0.90]], [0.140, 0.130, 0.090, 0.006], { col: black, col2: saff, pat: PAT.trim, a2: 0.72, gloss: 1, bone: j }, 8, 10);
    s.tube([[0.34 * d, 0.36, 0.48], [0.68 * d, 0.30, 0.62], [0.98 * d, 0.38, 0.46], [1.22 * d, 0.32, 0.18]], [0.030, 0.030, 0.026, 0.008], { col: saff, bone: d > 0 ? 30 : 31 }, 4, 8);
  }
  let b = 32; const tail: number[] = [];
  for (let i = 0; i < N; i++) for (const d of [1, -1]) {
    const z = zs[i], m = (p: V3): V3 => [p[0] * d, p[1], p[2]], back = ss(8, 20, i);
    if (i === N - 1) { s.tube([m([0.20, 0.34, z - 0.10]), m([0.44, 0.50, z - 0.60]), m([0.74, 0.44, z - 1.10]), m([0.86, 0.62, z - 1.52])], [0.110, 0.100, 0.075, 0.008], { col: coral, col2: saff, pat: PAT.stripe, a2: 0.40, uv: (p) => [0, p.v * 4], gloss: 0.8, bone: b }, 7, 10); tail.push(b); b++; continue; }
    const hip = m([0.38, 0.28, z]), knee = m([0.86, 0.66, z - 0.03 - 0.08 * back]), foot = m([1.12 + 0.06 * back, 0, z - 0.04 - 0.24 * back]);
    s.tube([hip, knee, [foot[0], 0.10, foot[2]], foot], [0.085, 0.080, 0.045, 0.012], { col: saff, col2: coral, pat: PAT.trim, a2: 0.60, bone: b }, 5, 6); legs.push(new Peg({ hip, knee, foot, bone: b, ph: (i * 0.135 + (d > 0 ? 0 : 0.5)) % 1 })); b++;
  }
  crown(s, [0, 0.90, 0.12], 0.21, 0); s.paint(0.05, 0.45, 0.6); const NB = b; void IVORY;
  return {
    type: 'centipede', bones: NB, body: s.build(), top: 1.35, head: [0, 0, 0.95, 0.2], foot: [0.95, 0.9], dieDur: 2.4, dust: '#ffc62e', dust2: '#0f9c98', half: 0.7,
    pose(r, v, env) {
      layout(v, env); const s = v.scale, M = (v.mem ??= new Float32Array((N + 1) * 4)), dead = v.death >= 0; const stride = v.act === 'charge' ? 0.95 : 0.62, c = v.walk / (stride * s), curl = v.act === 'curl' ? v.actW : 0;
      for (let k = 0; k <= N; k++) {
        const a = Math.max(0, k - 1), n = k + 1; const dx = PX[a] - PX[n], dy = PY[a] - PY[n], dz = PZ[a] - PZ[n]; let yaw = Math.atan2(dx, dz), pitch = -Math.atan2(dy, Math.hypot(dx, dz) + 1e-4), roll = 0, y = PY[k] + H * s; const z = k ? zs[k - 1] : 0;
        if (k === 0) { yaw += 0.22 * Math.sin(v.clock * 1.7 + v.seed * 6) * (1 - v.sleep) + v.confuse * 0.5 * Math.sin(v.clock * 3); const rear = v.act === 'roar' ? v.actW : 0; pitch = pitch * 0.35 + 0.06 * Math.sin(v.clock * 2.3) + 0.28 * rear + v.attack * (0.35 * pulse(fract(v.clock * 1.9 + v.seed)) - 0.1); pitch -= 0.10 * flinch(v); }
        y += Math.sin(c * 6.283 + k * 0.85) * 0.030 * v.run * s - 0.10 * v.sleep * s; roll = Math.sin(c * 3.1 - k * 0.5) * 0.07 * v.run + Math.sin(v.clock * 7 + k * 0.6) * 0.12 * v.stun;
        if (dead) { const q = clamp01((v.death - k * 0.028) / 0.42), e = ease(q); roll = v.deathDir * Math.PI * e; y += (Math.sin(Math.PI * q) * 0.55 - 0.02 * e) * s; }
        place(r, k, H, z, PX[k], y, PZ[k], yaw, pitch, roll, s); M[k * 4] = PX[k]; M[k * 4 + 1] = PY[k]; M[k * 4 + 2] = PZ[k]; M[k * 4 + 3] = yaw;
      }
      const amp = (v.act === 'charge' ? 0.5 : 1) * (1 - 0.7 * v.sleep) * (dead ? 0.3 : 1);
      for (const d of [1, -1]) { const a = d > 0 ? 22 : 25, t = v.clock, o = d * 1.3 + v.seed * 9; const px = Math.sin(t * 2.9 + o) * 0.20 * amp + 0.35 * v.sleep, py = Math.sin(t * 2.2 + o * 1.7) * 0.24 * amp; r.joint(a, 0, 0.16 * d, 0.80, 0.36, px - 0.6 * (v.act === 'charge' ? v.actW : 0), py - d * 0.25 * (v.act === 'charge' ? v.actW : 0), 0); r.joint(a + 1, a, 0.42 * d, 1.14, 0.66, Math.sin(t * 2.9 + o - 0.8) * 0.22 * amp, Math.sin(t * 2.2 + o * 1.7 - 0.8) * 0.26 * amp, 0); r.joint(a + 2, a + 1, 0.80 * d, 1.22, 1.00, Math.sin(t * 2.9 + o - 1.6) * 0.30 * amp, Math.sin(t * 2.2 + o * 1.7 - 1.6) * 0.32 * amp, 0); const g = Math.max(bite(v), v.act === 'roar' ? 0.8 + 0.2 * Math.sin(t * 16) : 0, v.act === 'charge' ? 0.7 : 0); r.joint(d > 0 ? 28 : 29, 0, 0.36 * d, 0.24, 0.08, 0, d * (0.05 + 0.50 * g), 0); r.joint(d > 0 ? 30 : 31, 0, 0.34 * d, 0.36, 0.48, 0.15 * Math.sin(t * 2.6 + d), d * (0.20 * Math.sin(t * 1.9 + d * 1.7) + 0.35 * v.run), d * 0.15 * Math.sin(t * 2.3)); }
      for (let i = 0; i < legs.length; i++) {
        const l = legs[i], F = l.d.foot, hp = l.d.hip, k = 1 + (i >> 1);
        if (dead) { const q = ease((v.death - k * 0.028) / 0.5), w = Math.sin(v.death * 24 + i * 0.9) * 0.10 * Math.max(0, 1 - v.death / 1.5); r.pt(k, lerp(F[0], hp[0] * 1.5, q), lerp(F[1], -0.16, q) + w, F[2] + w); r.peg(l, k, r.px, r.py, r.pz, s); continue; }
        const f = fract(c + l.d.ph), du = 0.60; let dz: number, y = 0; if (f < du) dz = (du * 0.5 - f) * stride; else { const q = (f - du) / (1 - du); dz = lerp(-du * 0.5, du * 0.5, ease(q)) * stride; y = Math.sin(Math.PI * q) * 0.20 * Math.min(1, v.run * 2.5); } dz *= 0.4 + 0.6 * v.run;
        const sp = 1 - 0.30 * curl; r.pt(k, F[0] * sp, 0, F[2] + dz); const g = env.ground(r.px, r.pz), h = PY[k] - g, air = clamp01(Math.abs(h) / (0.45 * s)), wave = Math.sin(v.clock * 9 + i * 0.7) * 0.10 * air; r.peg(l, k, r.px, lerp(g + y * s, r.py + y * s + wave, ease(air)), r.pz, s);
      }
      for (let q = 0; q < 2; q++) { const d = q ? -1 : 1; r.joint(tail[q], N, 0.20 * d, 0.34, zs[N - 1] - 0.10, 0.10 * Math.sin(v.clock * 1.9 + q), d * 0.18 * Math.sin(v.walk * 1.8 + v.clock * 1.4 + q * 2), 0); }
    },
    blobs: (v) => v.mem,
  };
}
