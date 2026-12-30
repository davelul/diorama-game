/** Forty-two legs, counted twice. The body is laid along the road the head has already walked. */
import { clamp01, lerp } from '@/core/math';
import type { PathSample } from '@/sim/path';
import { bite, ease, fract, pulse } from '../anim';
import { Leg, type Rig } from '../rig';
import { hex, mixc, PAT, Sculpt, ss, type Skin, type V3 } from '../sculpt';
import type { PestModel, PestView, PoseEnv } from '../types';
import { EYE, spine } from './parts';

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
  const s = new Sculpt(), legs: Leg[] = []; const teal = hex('#0d3b40'), deep = hex('#08211f'), rim = hex('#f0761e'), amber = hex('#e08a2c'), coral = hex('#d6431c'), yel = hex('#f6c23a');
  // bones: 0 head, 1..21 segments, 22..27 antennae (3 each), 28/29 forcipules, 30.. legs (2 each), last pair trailing
  s.loft({ path: (t) => [0, 0.36, -0.12 - 8.42 * t], sec: (t) => { const q = Math.sqrt(Math.min(1, Math.min(t * 40, (1 - t) * 26) + 0.02)) * (1 - 0.22 * ss(0.5, 1, t)); return [0.33 * q, 0.20 * q, 0.22 * q]; }, n: 12, m: 64, ts: 'lin' }, { col: amber, rough: 0.35, pat: PAT.band, bone: spine(zs, 1, 0.5) });
  for (let i = 0; i < N; i++) { // tergites: every other one long, all with a lit orange hem
    const z = zs[i], big = i % 2 === 0, w = 0.475 * (1 - 0.20 * ss(12, 20, i)) * (i === 0 ? 0.86 : 1), hh = 0.30, f0 = big ? 0.235 : 0.20, f1 = big ? 0.265 : 0.225;
    s.sheet((u, q) => { const a = lerp(-1.42, 1.42, u), zz = lerp(f0, -f1, q), pinch = 1 - 0.07 * Math.pow(Math.abs(q * 2 - 1), 3); const c = Math.cos(a), sn = Math.sin(a); return [Math.sign(sn) * Math.pow(Math.abs(sn), 0.86) * w * pinch, 0.335 + Math.pow(Math.max(0, c), 0.72) * hh * (big ? 1 : 0.95) + 0.030 * q - 0.014 * Math.exp(-Math.pow(u - 0.5, 2) * 400), z + zz]; }, 14, 6, 0.034,
      { col: (p) => { const e = Math.max(ss(0.80, 0.90, p.v), ss(0.40, 0.47, Math.abs(p.u - 0.5))); const c = mixc(teal, deep, ss(0.0, 0.5, 1 - p.v) * 0.6 + 0.4 * ss(0.10, 0.04, Math.abs(Math.abs(p.u - 0.5) - 0.17))); return mixc(i > 18 ? mixc(c, coral, (i - 18) * 0.4) : c, rim, e); }, rough: 0.20, irid: 0.20, pat: PAT.lacquer, bone: 1 + i }, false, { col: amber, rough: 0.5, bone: 1 + i });
  }
  // head shield
  s.ball([0, 0.42, 0.02], [0.40, 0.215, 0.36], { col: (p) => mixc(coral, hex('#7a1d0c'), ss(0.05, -0.20, p.z) * 0.7), rough: 0.18, pat: PAT.lacquer, bone: 0 }, 22, 14, (_t, a, p) => -0.03 * Math.exp(-(p[0] * p[0]) * 260) * (Math.sin(a) > 0 ? 1 : 0)); s.ball([0, 0.30, 0.0], [0.34, 0.15, 0.32], { col: amber, rough: 0.35, pat: PAT.band, bone: 0 }, 14, 9);
  const B = 30;
  for (const d of [1, -1]) {
    s.ball([0.265 * d, 0.500, 0.205], [0.086, 0.090, 0.080], { ...EYE, bone: 0 }, 14, 10); for (const [x, y, z, q] of [[0.345, 0.475, 0.105, 0.040], [0.315, 0.555, 0.090, 0.036], [0.375, 0.420, 0.175, 0.034]] as const) s.ball([x * d, y, z], q, { ...EYE, bone: 0 }, 9, 6);
    const a = d > 0 ? 22 : 25, A: V3[] = [[0.13 * d, 0.46, 0.30], [0.34 * d, 0.66, 0.72], [0.66 * d, 0.72, 1.12], [1.02 * d, 0.58, 1.46], [1.30 * d, 0.34, 1.66]]; const an = (i: number, r0: number, r1: number, b: number): void => { s.tube([A[i], [(A[i][0] + A[i + 1][0]) / 2 + 0.02 * d, (A[i][1] + A[i + 1][1]) / 2 + 0.03, (A[i][2] + A[i + 1][2]) / 2], A[i + 1]], [r0, (r0 + r1) / 2, r1], { col: (p) => mixc(rim, yel, (i + p.v) / 4), rough: 0.3, pat: PAT.band, bone: b }, 7, 9); for (let q = 0; q < 4; q++) { const t = (q + 0.5) / 4, c = A[i].map((m, k) => lerp(m, A[i + 1][k], t)) as V3; c[1] += 0.03 * Math.sin(Math.PI * t); s.ball(c, lerp(r0, r1, t) * 1.22, { col: mixc(rim, yel, (i + t) / 4), rough: 0.3, pat: PAT.band, bone: b }, 7, 4); } }; an(0, 0.060, 0.052, a); an(1, 0.052, 0.042, a + 1); an(2, 0.042, 0.032, a + 2); an(3, 0.032, 0.014, a + 2);
    const j = d > 0 ? 28 : 29; s.tube([[0.27 * d, 0.24, -0.02], [0.44 * d, 0.21, 0.26], [0.36 * d, 0.20, 0.52], [0.10 * d, 0.21, 0.60]], [0.120, 0.105, 0.070, 0.008], { col: (p) => mixc(coral, hex('#120606'), ss(0.60, 0.80, p.v)), rough: 0.12, pat: PAT.lacquer, bone: j }, 11, 14);
  }
  const femur: Skin = { col: (p) => mixc(yel, rim, ss(0.75, 1, p.v)), rough: 0.28, pat: PAT.lacquer }, tibia: Skin = { col: (p) => mixc(yel, coral, ss(0.55, 1, p.v)), rough: 0.28, pat: PAT.lacquer };
  let b = B; const tail: number[] = [];
  for (let i = 0; i < N; i++) for (const d of [1, -1]) {
    const z = zs[i], m = (p: V3): V3 => [p[0] * d, p[1], p[2]]; const back = ss(8, 20, i);
    if (i === N - 1) { const p0 = m([0.20, 0.36, z - 0.10]), p1 = m([0.42, 0.46, z - 0.62]), p2 = m([0.66, 0.34, z - 1.22]); s.limb(p0, p1, 0.100, 0.082, { col: coral, rough: 0.2, pat: PAT.lacquer, bone: b }, { n: 9, m: 8, belly: 0.03 }); s.limb(p1, p2, 0.080, 0.030, { col: (p) => mixc(coral, rim, p.v), rough: 0.2, pat: PAT.lacquer, bone: b + 1 }, { n: 8, m: 8 }); tail.push(b); b += 2; continue; }
    const hip = m([0.36, 0.31, z]), knee = m([0.80, 0.60, z - 0.03 - 0.08 * back]), foot = m([1.12 + 0.06 * back, 0, z - 0.04 - 0.24 * back]);
    s.limb(hip, knee, 0.070, 0.050, { ...femur, bone: b }, { n: 7, m: 6, belly: 0.02 }); s.limb(knee, foot, 0.050, 0.014, { ...tibia, bone: b + 1 }, { n: 6, m: 7, bow: [0.05 * d, 0.03, 0] }); legs.push(new Leg({ hip, knee, foot, bone: b, ph: (i * 0.135 + (d > 0 ? 0 : 0.5)) % 1 })); b += 2;
  }
  s.bakeAO(0.85); const NB = b;
  return {
    type: 'centipede', bones: NB, body: s.build(), top: 1.2, foot: [1.0, 0.9], dieDur: 2.8, dust: '#f0761e', dust2: '#0d3b40', half: 0.7,
    pose(r, v, env) {
      layout(v, env); const s = v.scale, M = (v.mem ??= new Float32Array((N + 1) * 4)), dead = v.death >= 0; const stride = v.act === 'charge' ? 0.95 : 0.62, c = v.walk / (stride * s), curl = v.act === 'curl' ? v.actW : 0;
      for (let k = 0; k <= N; k++) {
        const a = Math.max(0, k - 1), n = k + 1; const dx = PX[a] - PX[n], dy = PY[a] - PY[n], dz = PZ[a] - PZ[n]; let yaw = Math.atan2(dx, dz), pitch = -Math.atan2(dy, Math.hypot(dx, dz) + 1e-4), roll = 0, y = PY[k] + H * s; const z = k ? zs[k - 1] : 0;
        if (k === 0) { yaw += 0.18 * Math.sin(v.clock * 1.7 + v.seed * 6) * (1 - v.sleep) + v.confuse * 0.5 * Math.sin(v.clock * 3); const rear = v.act === 'roar' ? v.actW : 0; pitch = pitch * 0.35 + 0.05 * Math.sin(v.clock * 2.3) + 0.28 * rear + v.attack * (0.35 * pulse(fract(v.clock * 1.9 + v.seed)) - 0.1); pitch -= 0.25 * v.hit; }
        y += Math.sin(c * 6.283 + k * 0.85) * 0.018 * v.run * s - 0.10 * v.sleep * s; roll = Math.sin(c * 3.1 - k * 0.5) * 0.05 * v.run + Math.sin(v.clock * 9 + k * 0.6) * 0.12 * v.stun;
        if (dead) { const q = clamp01((v.death - k * 0.028) / 0.42), e = ease(q); roll = v.deathDir * Math.PI * e; y += (Math.sin(Math.PI * q) * 0.55 - 0.02 * e) * s; }
        place(r, k, H, z, PX[k], y, PZ[k], yaw, pitch, roll, s); M[k * 4] = PX[k]; M[k * 4 + 1] = PY[k]; M[k * 4 + 2] = PZ[k]; M[k * 4 + 3] = yaw;
      }
      const amp = (v.act === 'charge' ? 0.5 : 1) * (1 - 0.7 * v.sleep) * (dead ? 0.3 : 1);
      for (const d of [1, -1]) { const a = d > 0 ? 22 : 25, t = v.clock, o = d * 1.3 + v.seed * 9; const px = Math.sin(t * 2.9 + o) * 0.20 * amp + 0.35 * v.sleep, py = Math.sin(t * 2.2 + o * 1.7) * 0.24 * amp; r.joint(a, 0, 0.13 * d, 0.46, 0.30, px, py - d * 0.25 * (v.act === 'charge' ? v.actW : 0), 0); r.joint(a + 1, a, 0.34 * d, 0.66, 0.72, Math.sin(t * 2.9 + o - 0.8) * 0.22 * amp, Math.sin(t * 2.2 + o * 1.7 - 0.8) * 0.26 * amp, 0); r.joint(a + 2, a + 1, 0.66 * d, 0.72, 1.12, Math.sin(t * 2.9 + o - 1.6) * 0.30 * amp, Math.sin(t * 2.2 + o * 1.7 - 1.6) * 0.32 * amp, 0); const g = Math.max(bite(v), v.act === 'roar' ? 0.8 + 0.2 * Math.sin(t * 20) : 0, v.act === 'charge' ? 0.7 : 0); r.joint(d > 0 ? 28 : 29, 0, 0.27 * d, 0.24, -0.02, 0, d * (0.05 + 0.55 * g), 0); }
      for (let i = 0; i < legs.length; i++) {
        const l = legs[i], F = l.d.foot, hp = l.d.hip, k = 1 + (i >> 1);
        if (dead) { const q = ease((v.death - k * 0.028) / 0.5), w = Math.sin(v.death * 24 + i * 0.9) * 0.10 * Math.max(0, 1 - v.death / 1.5); r.pt(k, lerp(F[0], hp[0] * 0.75, q), lerp(F[1], -0.16, q) + w, F[2] + w); r.leg(l, k, r.px, r.py, r.pz, s); continue; }
        const f = fract(c + l.d.ph), du = 0.62; let dz: number, y = 0; if (f < du) dz = (du * 0.5 - f) * stride; else { const q = (f - du) / (1 - du); dz = lerp(-du * 0.5, du * 0.5, ease(q)) * stride; y = Math.sin(Math.PI * q) * 0.17 * Math.min(1, v.run * 2.5); } dz *= 0.4 + 0.6 * v.run;
        const sp = 1 - 0.30 * curl; r.pt(k, F[0] * sp, 0, F[2] + dz); const g = env.ground(r.px, r.pz), h = PY[k] - g, air = clamp01(Math.abs(h) / (0.45 * s)), wave = Math.sin(v.clock * 11 + i * 0.7) * 0.10 * air; r.leg(l, k, r.px, lerp(g + y * s, r.py + y * s + wave, ease(air)), r.pz, s);
      }
      for (let q = 0; q < 2; q++) { const d = q ? -1 : 1, t = tail[q]; r.joint(t, N, 0.20 * d, 0.36, zs[N - 1] - 0.10, 0.06 * Math.sin(v.clock * 1.9 + q), d * 0.10 * Math.sin(v.walk * 1.8 + q * 2), 0); r.joint(t + 1, t, 0.42 * d, 0.46, zs[N - 1] - 0.62, 0.08 * Math.sin(v.clock * 1.9 + q - 1), d * 0.14 * Math.sin(v.walk * 1.8 + q * 2 - 1), 0); }
    },
    blobs: (v) => v.mem,
  };
}
