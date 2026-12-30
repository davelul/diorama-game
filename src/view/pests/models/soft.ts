/** Things that hop, roll, drag, bore and ooze: dust bunny & dustling, pillbug, case-bearer, woodworm, mould. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { clamp01, lerp, noise2 } from '@/core/math';
import { bite, ease, feel, fract, outBack, pulse, stand, walkLegs } from '../anim';
import type { Rig } from '../rig';
import { Leg } from '../rig';
import { FUR, FURMAX } from '../shader';
import { hex, mixc, mulc, PAT, prof, sd, Sculpt, ss, type Col, type Pt, type Skin, type V3 } from '../sculpt';
import type { PestModel, PestView } from '../types';
import { EYE, eyes, legPair, spine } from './parts';

const furGeo = (s: Sculpt, layers: number, len: (p: Pt, n: V3) => number, o: { curl: number; density: number; kind: number }): THREE.BufferGeometry => { for (let i = 3; i < s.bone.length; i += 4) s.bone[i] = o.kind; return s.shells(layers, FURMAX, len, o); };

// ------------------------------------------------------------------ dust
/** Ball-shaped hopper: bones 0 ground, 1 body. Returns hop phase 0..1 height. */
function hopper(r: Rig, v: PestView, o: { h: number; stride: number; leap: number }): number {
  const born = ease(clamp01(v.age / 0.45)); r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.scale);
  const c = fract(v.walk / (o.stride * v.scale) + v.seed), air = c < 0.62 ? c / 0.62 : -1; const up = air >= 0 ? Math.sin(Math.PI * air) : 0, land = air < 0 ? pulse((c - 0.62) / 0.38) : 0;
  let y = up * o.leap * v.run, sy = 1 + (0.16 * Math.sin(Math.PI * 2 * Math.max(0, air)) * (air >= 0 ? 1 : 0) - 0.24 * land) * v.run, rx = air >= 0 ? lerp(-0.25, 0.30, air) * v.run : 0, tz = 0, rz = Math.sin(v.clock * 1.7 + v.seed * 9) * 0.03;
  sy += Math.sin(v.clock * 2.4 + v.seed * 7) * 0.025; // breathing
  if (v.attack > 0) { const p = fract(v.clock * 1.9 + v.seed); sy += (p < 0.5 ? -0.18 * ease(p * 2) : 0.16 * pulse((p - 0.5) * 2)) * v.attack; tz += pulse((p - 0.5) * 2) * 0.22 * v.attack; y += pulse((p - 0.5) * 2) * 0.12 * v.attack; }
  if (v.hit > 0) { sy -= 0.2 * v.hit; rz += v.hit * 0.15 * (v.seed > 0.5 ? 1 : -1); }
  if (v.sleep > 0) sy -= 0.16 * v.sleep + 0.04 * v.sleep * Math.sin(v.clock * 3);
  if (v.stun > 0) rz += Math.sin(v.clock * 9) * 0.2 * v.stun;
  let k = born;
  if (v.death >= 0) { const t = v.death; k = 1 + 0.30 * ease(t / 0.16) - 0.12 * ease((t - 0.16) / 0.3); y = 0.25 * pulse(t / 0.35); sy = 1 + 0.2 * Math.sin(t * 24) * Math.exp(-t * 6); }
  const sx = 1 / Math.sqrt(Math.max(0.4, sy)); r.joint(1, 0, 0, 0.02, 0, rx, v.confuse * Math.sin(v.clock * 3) * 0.4, rz, 0, y, tz, sx * k, sy * k, sx * k); return up * v.run;
}
function lintBall(s: Sculpt, c: V3, r: V3, seed: number, n: number, m: number, lump: number): void {
  s.ball(c, r, { col: (p) => mixc(mixc(hex('#a7a1ab'), hex('#cfc7c2'), noise2(p.x * 5 + seed, p.z * 5)), hex('#7d7f97'), 0.55 * noise2(p.y * 6 + 3, p.x * 6 + seed)), rough: 0.95, bone: 1 }, n, m, (t, a, p) => lump * (noise2(p[0] * 4 + seed, p[2] * 4 + p[1] * 3) - 0.4));
}
function strays(s: Sculpt, rng: Rng, c: V3, r: number, n: number, bone: number, len = 0.4): void {
  const cols = ['#b51f2e', '#2f5f93', '#f1e6cf', '#d9a441', '#4b4454', '#e9e2dc', '#5d8a4f'];
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, 6.283), y = rng.range(-0.2, 0.95), q = Math.sqrt(1 - Math.min(0.98, y * y)); const d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q]; if (d[2] > 0.55 && y < 0.6) continue;
    const P: V3[] = [[c[0] + d[0] * r * 0.8, c[1] + d[1] * r * 0.8, c[2] + d[2] * r * 0.8]]; let v: V3 = [...d] as V3; const L = len * rng.range(0.6, 1.3); for (let k = 0; k < 5; k++) { v = [v[0] + rng.range(-0.75, 0.75), v[1] + rng.range(-0.85, 0.45), v[2] + rng.range(-0.75, 0.75)]; const l = Math.hypot(...v) || 1; v = [v[0] / l, v[1] / l, v[2] / l]; const p = P[P.length - 1]; P.push([p[0] + v[0] * L * 0.24, Math.max(0.03, p[1] + v[1] * L * 0.24), p[2] + v[2] * L * 0.24]); }
    s.tube(P, [0.010, 0.011, 0.010, 0.010, 0.009, 0.006], { col: hex(rng.pick(cols)), rough: 0.8, bone }, 4, 11);
  }
}
function paperclip(s: Sculpt, at: V3, rot: THREE.Euler, k: number, bone: number): void {
  const P: V3[] = [], arc = (cx: number, cy: number, r: number, a0: number, a1: number): void => { for (let i = 0; i <= 6; i++) { const a = lerp(a0, a1, i / 6); P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]); } };
  P.push([-0.10, 0.10, 0.0]); arc(0.0, -0.22, 0.10, Math.PI, Math.PI * 2); arc(-0.035, 0.24, 0.135, 0, Math.PI); arc(-0.02, -0.30, 0.15, Math.PI, Math.PI * 2); P.push([0.13, 0.16, 0]);
  const v0 = s.count; s.tube(P, 0.021, { col: hex('#c9ccd4'), rough: 0.22, metal: 1, pat: PAT.metal, bone }, 6, 60); s.spin(v0, [0, 0, 0], rot, k); s.move(v0, at);
}
export function button(s: Sculpt, at: V3, rot: THREE.Euler, r: number, col: Col, bone: number): void {
  const v0 = s.count; s.geo(new THREE.LatheGeometry([[0, 0.05], [0.5, 0.05], [0.68, 0.07], [0.78, 0.14], [0.92, 0.17], [1, 0.10], [0.98, -0.02], [0.85, -0.08], [0, -0.08]].map(([x, y]) => new THREE.Vector2(x * r, y * r)), 20), new THREE.Matrix4(), { col, rough: 0.22, pat: PAT.band, bone });
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) s.ball([x * r * 0.2, r * 0.05, z * r * 0.2], [r * 0.10, r * 0.03, r * 0.10], { col: hex('#140d0c'), rough: 0.9, bone }, 7, 4); s.spin(v0, [0, 0, 0], rot); s.move(v0, at);
}
export function dustbunny(): PestModel {
  const s = new Sculpt(), f = new Sculpt(), rng = new Rng('bunny'); // bones: 1 body, 2/3 ears, 4/5 ear tips, 6 clip, 7 button, 8 crumb, 9 eyelids
  const c: V3 = [0, 0.42, -0.02]; lintBall(f, c, [0.40, 0.36, 0.40], 1, 22, 15, 0.09); const ears = f.count;
  for (const d of [1, -1]) f.loft({ path: [[0.13 * d, 0.70, -0.04], [0.19 * d, 0.90, -0.08], [0.27 * d, 1.08, -0.15], [0.36 * d, 1.20, -0.26]], sec: (t) => { const r = prof([[0, 0.05], [0.35, 0.085], [0.7, 0.075], [1, 0.015]])(t); return [r, r * 0.7]; }, n: 9, m: 11 }, { col: (p) => mixc(hex('#b9b2ba'), hex('#e6ddd8'), p.v), bone: (p) => [d > 0 ? 2 : 3, d > 0 ? 4 : 5, ss(0.35, 0.75, p.v)] });
  // solid core for shadow and gaps
  s.ball(c, [0.40, 0.36, 0.40], { col: hex('#5e5866'), rough: 1, bone: 1 }, 14, 9); for (const d of [1, -1]) s.tube([[0.13 * d, 0.68, -0.04], [0.19 * d, 0.90, -0.08], [0.27 * d, 1.08, -0.15]], [0.05, 0.07, 0.045], { col: hex('#77707c'), rough: 1, bone: d > 0 ? 2 : 3 }, 6, 6);
  for (const d of [1, -1]) s.ball([0.155 * d, 0.45, 0.435], [0.078, 0.092, 0.062], { ...EYE, bone: 1 }, 14, 10); s.ball([0, 0.365, 0.475], [0.038, 0.028, 0.03], { col: hex('#c96a72'), rough: 0.4, bone: 1 }, 8, 6);
  strays(s, rng, c, 0.46, 15, 1, 0.42); paperclip(s, [0.33, 0.70, -0.10], new THREE.Euler(0.5, 0.9, -0.55), 0.92, 6); button(s, [-0.36, 0.58, -0.16], new THREE.Euler(0.4, 0, 1.0), 0.155, hex('#c23a2e'), 7);
  s.ball([-0.05, 0.66, -0.36], [0.11, 0.085, 0.09], { col: hex('#d79a4c'), rough: 0.9, pat: PAT.soil, bone: 8 }, 9, 7, (t, a) => 0.022 * Math.sin(a * 5 + t * 9)); s.bakeAO(0.7);
  const fur = furGeo(f, 16, (p, n) => { if (p.u >= 0 && p.y > 0.68 && Math.abs(p.x) > 0.1 && p.z < 0.0 && Math.hypot(p.x, (p.y - 0.42)) > 0.44) return 0.085; const e = Math.min(Math.hypot(p.x - 0.155, p.y - 0.45), Math.hypot(p.x + 0.155, p.y - 0.45), Math.hypot(p.x, p.y - 0.37)); const face = p.z > 0.2 ? 0.25 + 0.75 * ss(0.07, 0.24, e) : 1; return (0.20 + 0.07 * n[1]) * face; }, { curl: 0.35, density: 0.62, kind: FUR.lint }); void ears;
  return {
    type: 'dustbunny', bones: 10, body: s.build(), fur, top: 1.42, foot: [0.55, 0.55], dieDur: 0.75, dust: '#b4adb6', dust2: '#8a8aa0', half: 0.45,
    pose(r, v) {
      const up = hopper(r, v, { h: 0.42, stride: 1.05, leap: 0.34 }); const flop = up * 0.55 - 0.12 * v.run + 0.9 * v.sleep;
      for (const d of [1, -1]) { const w = Math.sin(v.clock * 2.3 + d * 1.4 + v.seed * 8) * 0.10, tw = pulse(fract(v.clock * 0.31 + v.seed + d * 0.13) * 9) * 0.35; r.joint(d > 0 ? 2 : 3, 1, 0.13 * d, 0.70, -0.04, -flop * 0.6 + w, 0, -d * (0.10 * flop + tw * 0.4)); r.joint(d > 0 ? 4 : 5, d > 0 ? 2 : 3, 0.23 * d, 1.0, -0.11, -flop * 0.8 + w * 1.4, 0, -d * (0.25 * flop + tw)); }
      const what = Math.floor(v.seed * 97) % 4; for (let i = 0; i < 3; i++) if (what === i || (what === 3 && i !== 1)) r.copy(6 + i, 1); else r.hide(6 + i); r.hide(9);
    },
  };
}
export function dustling(): PestModel {
  const s = new Sculpt(), f = new Sculpt(), rng = new Rng('lodott'); const c: V3 = [0, 0.235, 0]; lintBall(f, c, [0.21, 0.19, 0.21], 4, 16, 11, 0.05);
  f.loft({ path: [[0.02, 0.40, -0.02], [0.05, 0.52, -0.05], [0.0, 0.62, -0.10], [-0.09, 0.64, -0.12]], sec: (t) => { const r = prof([[0, 0.03], [0.4, 0.042], [1, 0.008]])(t); return [r, r]; }, n: 7, m: 8 }, { col: hex('#ded5d2'), bone: 2 });
  s.ball(c, [0.215, 0.19, 0.215], { col: hex('#5e5866'), rough: 1, bone: 1 }, 10, 7); for (const d of [1, -1]) s.ball([0.095 * d, 0.255, 0.232], [0.058, 0.068, 0.044], { ...EYE, bone: 1 }, 11, 8);
  strays(s, rng, c, 0.24, 7, 1, 0.30); s.bakeAO(0.6);
  const fur = furGeo(f, 11, (p, n) => { if (p.y > 0.42 && Math.hypot(p.x, p.z) < 0.16) return 0.05; const e = Math.min(Math.hypot(p.x - 0.095, p.y - 0.255), Math.hypot(p.x + 0.095, p.y - 0.255)); return (0.125 + 0.04 * n[1]) * (p.z > 0.1 ? 0.25 + 0.75 * ss(0.05, 0.14, e) : 1); }, { curl: 0.35, density: 0.78, kind: FUR.lint });
  return { type: 'dustling', bones: 3, body: s.build(), fur, top: 0.72, foot: [0.30, 0.30], dieDur: 0.6, dust: '#b4adb6', dust2: '#8a8aa0', half: 0.28, pose(r, v) { const up = hopper(r, v, { h: 0.23, stride: 0.72, leap: 0.24 }); r.joint(2, 1, 0.02, 0.40, -0.02, -up * 0.5 + Math.sin(v.clock * 3 + v.seed * 9) * 0.15 + 0.7 * v.sleep, 0, Math.sin(v.clock * 2.3 + v.seed * 5) * 0.2); } };
}

// ------------------------------------------------------------------ pillbug
export function pillbug(): PestModel {
  const s = new Sculpt(), N = 10, D = 0.118, z0 = 0.52; // bones 1..10 plates front→back, 11/12 feelers, 13.. single-bone legs (14)
  const slate = hex('#4d6076'), deep = hex('#26303f'), cream = hex('#f0d9a0'), rust = hex('#b0622c');
  const wide = prof([[0, 0.25], [0.12, 0.335], [0.3, 0.41], [0.55, 0.42], [0.8, 0.34], [1, 0.20]]), tall = prof([[0, 0.26], [0.15, 0.36], [0.4, 0.44], [0.6, 0.43], [0.85, 0.32], [1, 0.20]]);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), w = wide(t), h = tall(t), zc = z0 - i * D, L = D * (i === 0 ? 1.35 : i === N - 1 ? 1.5 : 2.0);
    s.sheet((u, v) => { const a = (u * 2 - 1) * 1.66, sx = Math.sin(a), cy = Math.cos(a); const flare = 1 + 0.085 * v * v, tip = i === N - 1 ? 1 - 0.55 * v * v : i === 0 ? 0.72 + 0.28 * Math.pow(v, 0.6) : 1; const skirt = Math.max(0, Math.abs(u * 2 - 1) - 0.72) * 0.35; return [sx * (w * flare * tip + skirt * 0.25), 0.10 + Math.max(-0.05, cy) * h * flare * tip - skirt * 0.06, zc + D * 0.5 - v * L - Math.abs(sx) * 0.035]; }, 16, 5, (u, v) => 0.034 * (0.5 + 0.5 * Math.sin(Math.PI * v)), {
      col: (p) => { const e = Math.abs(p.u * 2 - 1); let c = mixc(slate, deep, ss(0.2, 0.9, p.v) * 0.55 + 0.25 * (1 - Math.abs(Math.sin(p.u * 26)))); const sp = Math.min(Math.hypot((e - 0.30) * 2.2, (p.v - 0.36) * 1.1), Math.hypot((e - 0.60) * 2.2, (p.v - 0.42) * 1.2)); c = mixc(c, cream, 1 - ss(0.10, 0.17, sp)); return mixc(c, rust, 0.75 * ss(0.86, 0.94, e)); }, rough: 0.30, metal: 0.12, irid: 0.16, pat: PAT.lacquer, bone: 1 + i }, false, { col: hex('#8a8472'), rough: 0.7, bone: 1 + i });
    s.ball([0, 0.10, zc - 0.02], [w * 0.72, 0.075, D * 0.72], { col: hex('#a59b84'), rough: 0.6, pat: PAT.soft, bone: 1 + i }, 10, 5);
  }
  s.ball([0, 0.17, 0.58], [0.155, 0.095, 0.075], { col: deep, rough: 0.35, pat: PAT.lacquer, bone: 1 }, 12, 7); eyes(s, [0.135, 0.205, 0.60], [0.036, 0.042, 0.036], 1);
  for (const d of [1, -1]) s.tube([[0.08 * d, 0.13, 0.62], [0.17 * d, 0.16, 0.72], [0.22 * d, 0.08, 0.80], [0.28 * d, 0.05, 0.86]], [0.020, 0.018, 0.015, 0.009], { col: hex('#7b8795'), rough: 0.4, bone: d > 0 ? 11 : 12 }, 5, 9);
  let b = 13; const L: { b: number; p: number; x: number; z: number; ph: number; d: number }[] = []; for (let i = 0; i < 7; i++) for (const d of [1, -1]) { const z = z0 - (i + 1.1) * D, x = wide((i + 1) / 9) * 0.62; s.tube([[x * d, 0.11, z], [(x + 0.13) * d, 0.085, z], [(x + 0.17) * d, 0.0, z - 0.01]], [0.028, 0.022, 0.011], { col: hex('#b9ad92'), rough: 0.5, bone: b }, 5, 5); L.push({ b: b++, p: 2 + i, x: x * d, z, ph: i * 0.17 + (d > 0 ? 0 : 0.5), d }); }
  s.bakeAO(1);
  return {
    type: 'pillbug', bones: b, body: s.build(), top: 0.85, foot: [0.46, 0.62], dieDur: 1.1, dust: '#7d8ea3', dust2: '#f0d9a0', half: 0.5,
    pose(r, v) {
      const curl = ease(v.curl), R = 0.46, live = v.death < 0;
      stand(r, live ? v : DEADSTILL(v), { h: 0.2, back: 0.4, bob: 0.015, stride: 0.6, lunge: 0.12 });
      // ball frame: lift so the ring sits on the ground, spin with distance
      const spin = curl > 0.02 ? (v.walk / v.scale / R) * ease((v.curl - 0.55) / 0.45) + (live ? 0 : v.death * 5 * Math.exp(-v.death * 2.2)) : 0; const M = 5; // hinge in the middle
      r.joint(1 + M, live ? 1 : 0, 0, 0.12, z0 - M * D, 0, 0, live ? 0 : Math.sin(v.death * 9) * 0.15 * Math.exp(-v.death * 2), 0, curl * (R - 0.10) + curl * 0.0, 0); // middle plate first
      const roll = curl > 0.02 ? spin : 0; if (roll) { const cy = 0.12 + R - 0.115, y0 = 0.12; r.joint(1 + M, live ? 1 : 0, 0, y0 + (0.44 - R) * 0, z0 - M * D, roll, 0, 0, 0, (R - 0.0) - y0 - (cy - y0 - 0.0) * 0 , 0); offsetBall(r, 1 + M, y0, z0 - M * D, R, roll, curl, live ? 1 : 0); }
      const per = (Math.PI * 2 * 0.96) / N; for (let i = M - 1; i >= 0; i--) r.joint(1 + i, 2 + i, 0, 0.10, z0 - (i + 0.5) * D, per * curl + 0.015 * Math.sin(v.walk * 9 - i) * v.run, i === 0 ? Math.sin(v.clock * 1.4 + v.seed * 5) * 0.12 * (1 - curl) : v.turn * 0.02, 0); for (let i = M + 1; i < N; i++) r.joint(1 + i, i, 0, 0.10, z0 - (i - 0.5) * D, -per * curl + 0.015 * Math.sin(v.walk * 9 - i) * v.run, -v.turn * 0.03, 0);
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.3); r.joint(d > 0 ? 11 : 12, 1, 0.08 * d, 0.13, 0.62, x, y - d * curl * 1.2, 0, 0, 0, -0.1 * curl, 1 - 0.7 * curl); }
      const c = v.walk / v.scale / 0.42; for (const l of L) { const a = (c + l.ph) * 6.283; r.joint(l.b, l.p, l.x, 0.11, l.z, 0, -l.d * Math.sin(a) * 0.42 * v.run, l.d * (Math.max(0, Math.cos(a)) * 0.35 * v.run - curl * 1.9), 0, 0.02 * curl, 0, 1 - 0.55 * curl); }
    },
  };
}
const still = Object.create(null) as PestView; const DEADSTILL = (v: PestView): PestView => { Object.assign(still, v); still.death = -1; still.age = 9; return still; };
/** Re-place the hinge plate so the curled ring rotates about its own centre, at height R. */
function offsetBall(r: Rig, i: number, y0: number, z0: number, R: number, roll: number, curl: number, parent: number): void {
  // ring centre sits R - y0 above... the plates' hinge line lies on a circle of radius rh around the centre, which is above the belly side
  const rh = (0.118 * 10) / (Math.PI * 2 * 0.96); const cx = Math.cos(roll), sx = Math.sin(roll); // hinge point relative to centre when unrolled: straight up by rh (belly faces the centre)
  const y = R * curl + (rh * cx) * curl + (1 - curl) * y0, z = rh * sx * curl; r.joint(i, parent, 0, y0, z0, roll, 0, 0, 0, y - y0, z - z0 * curl);
}

// ------------------------------------------------------------------ case-bearer
export function larva(): PestModel {
  const s = new Sculpt(), f = new Sculpt(), legs: Leg[] = []; // bones: 1 thorax, 2 head, 3 case, 4 5 6 soft body, 7.. legs
  const wool = ['#2f6f74', '#c99a3c', '#9c4038', '#e6d6b4', '#3f4c74', '#a9b08a', '#e6d6b4'].map(hex); const rng = new Rng('case');
  const quilt: Col[][] = Array.from({ length: 6 }, (_, i) => Array.from({ length: 5 }, (_, j) => wool[(i * 2 + j * 3 + rng.int(0, 1)) % wool.length]));
  const caseCol = (p: Pt): Col => { const t = p.v * 6 + 0.15 * Math.sin(p.u * 12.6), i = Math.min(5, Math.max(0, Math.floor(t))), a = fract(p.u + i * 0.13) * 5, j = Math.floor(a); const e = Math.min(fract(t), 1 - fract(t), fract(a), 1 - fract(a)); return mulc(quilt[i][j], 0.62 + 0.38 * ss(0.02, 0.12, e)); };
  const cr = prof([[0, 0.20], [0.06, 0.255], [0.25, 0.30], [0.55, 0.325], [0.85, 0.25], [1, 0.12]]); const path = (t: number): V3 => [0, 0.30 + 0.05 * Math.sin(t * 3.1), 0.24 - 1.02 * t];
  const caseSec = (t: number): [number, number] => { const k = 1 + 0.045 * Math.cos(t * 6 * Math.PI * 2); const r = cr(t) * k; return [r, r * 0.92]; };
  f.loft({ path, sec: caseSec, n: 24, m: 30, ts: 'lin' }, { col: caseCol, bone: 3 });
  s.loft({ path, sec: caseSec, n: 18, m: 20, ts: 'lin', disp: () => -0.012 }, { col: caseCol, rough: 0.95, pat: PAT.felt, bone: 3 });
  // dark mouth of the sleeve and whip stitches along the seams
  s.ball([0, 0.30, 0.235], [0.17, 0.16, 0.03], { col: hex('#1a1210'), rough: 1, bone: 3 }, 14, 5);
  for (let i = 1; i < 6; i++) { const t = i / 6; for (let k = 0; k < 9; k++) { const a = -0.3 + (k / 8) * 3.74, [w, h] = caseSec(t), c = path(t); const x = Math.cos(a), y = Math.sin(a); s.limb([c[0] + x * (w + 0.035), c[1] + y * (h + 0.035), c[2] + 0.042], [c[0] + x * (w + 0.035), c[1] + y * (h + 0.035), c[2] - 0.042], 0.0105, 0.0105, { col: hex('#f3e6c8'), rough: 0.8, bone: 3 }, { n: 4, m: 4 }); } }
  const cream = hex('#f2dcae'), blush = hex('#e8a878'); const zs = [0.30, 0.10, -0.14, -0.36], ids = [1, 4, 5, 6]; const bw = spine(zs, 0, 0.5);
  s.loft({ path: (t) => [0, 0.245 - 0.035 * t, 0.46 - 1.0 * t], sec: (t) => { const r = prof([[0, 0.05], [0.06, 0.13], [0.25, 0.168], [0.6, 0.175], [0.9, 0.12], [1, 0.03]])(t), k = 1 + 0.10 * Math.abs(Math.sin(t * Math.PI * 9)); return [r * k * 0.95, r * k * 0.95]; }, n: 14, m: 46, ts: 'lin' }, { col: (p) => mixc(cream, blush, 0.65 * ss(0.5, 0.0, Math.abs(Math.sin(p.v * Math.PI * 9))) + 0.25 * (1 - p.y * 3)), rough: 0.42, fuzz: 0.35, pat: PAT.soft, bone: (p) => { const [a, b, w] = bw(p); return [ids[a], ids[b], w]; } });
  s.ball([0, 0.265, 0.52], [0.142, 0.135, 0.125], { col: (p) => mixc(hex('#8a3d14'), hex('#c4691f'), ss(0.24, 0.36, p.y)), rough: 0.2, pat: PAT.lacquer, bone: 2 }, 14, 10); eyes(s, [0.095, 0.285, 0.605], [0.036, 0.044, 0.034], 2);
  for (const d of [1, -1]) { s.limb([0.05 * d, 0.18, 0.62], [0.018 * d, 0.165, 0.665], 0.026, 0.012, { col: hex('#3a170a'), rough: 0.25, bone: 2 }, { n: 5, m: 4 }); s.limb([0.075 * d, 0.36, 0.60], [0.10 * d, 0.40, 0.655], 0.012, 0.010, { col: hex('#3a170a'), rough: 0.4, bone: 2 }, { n: 4, m: 3 }); }
  s.sheet((u, v) => { const a = (u - 0.5) * 2.4; return [Math.sin(a) * (0.135 + 0.01 * v), 0.245 + Math.cos(a) * 0.145, 0.43 - 0.10 * v]; }, 10, 3, 0.02, { col: hex('#a04c18'), rough: 0.25, pat: PAT.lacquer, bone: 1 }, true);
  const T: Skin = { col: hex('#b0601f'), rough: 0.35, pat: PAT.band }; let b = 7; for (const [z, fz, ph] of [[0.40, 0.09, 0], [0.31, 0.02, 0.5], [0.22, -0.05, 0]] as const) b = legPair(s, legs, b, ph, { hip: [0.09, 0.15, z], knee: [0.21, 0.155, z + fz * 0.6], foot: [0.25, 0, z + fz], r: [0.036, 0.028, 0.020, 0.013], femur: T, tibia: T, n: 5, m: 4 });
  s.bakeAO(0.95); const fur = furGeo(f, 8, (_p, n) => 0.040 + 0.010 * n[1], { curl: 0.25, density: 0.62, kind: FUR.hair });
  return {
    type: 'larva', bones: b, body: s.build(), fur, top: 0.95, foot: [0.36, 0.66], dieDur: 0.95, dust: '#1f7f86', dust2: '#d8a02c', half: 0.5,
    pose(r, v) {
      const clad = v.shield > 0.001 && v.death < 0 ? 1 : 0; if (!v.mem) v.mem = new Float32Array([clad]); const was = v.mem[0]; v.mem[0] = clad ? 1 : Math.max(0, was - v.dt * 3.2); const off = 1 - v.mem[0]; // case flying off
      const stride = 0.52, c = fract(v.walk / (stride * v.scale)), pull = Math.sin(c * 6.283); const shv = v.shield; v.shield = 0;
      stand(r, v, { h: 0.22, back: 0.28, bob: 0.012, stride, lunge: 0.12 });
      const inch = v.run * (clad ? 1 : 1.35); r.joint(4, 1, 0, 0.23, zs[1] + 0.1, 0.10 * pull * inch, 0, 0, 0, 0.02 * inch * Math.max(0, pull), -0.03 * pull * inch); r.joint(5, 4, 0, 0.22, zs[2] + 0.1, -0.24 * pull * inch * 0.6, Math.sin(v.clock * 2) * 0.05, 0, 0, 0.03 * inch * Math.max(0, -pull), 0.02 * pull * inch); r.joint(6, 5, 0, 0.21, zs[3] + 0.1, 0.16 * pull * inch, Math.sin(v.clock * 2.3) * 0.07, 0);
      const peek = clad ? Math.max(v.hit, v.sleep) * 0.14 : 0; r.joint(2, 1, 0, 0.25, 0.42, Math.sin(v.clock * 2.1 + v.seed * 6) * 0.10 + 0.25 * v.sleep - 0.2 * v.attack * bite(v), Math.sin(v.clock * 1.5 + v.seed * 5) * 0.22, 0, 0, 0, -peek);
      if (v.mem[0] > 0.01) { const q = 1 - off; r.joint(3, off > 0 ? 1 : 0, 0, 0.05, -0.2, off * -1.4 + 0.035 * pull * v.run + (v.hit * 0.10), off * 2 * (v.seed - 0.5) - v.turn * 0.04, Math.sin(c * 6.283 + 0.8) * 0.045 * v.run + off * 1.1, 0, off * 1.3 - 0.0, -0.05 * pull * v.run - off * 0.6, q > 0.5 ? 1 + v.hit * 0.05 : q * 2); } else r.hide(3);
      if (v.death >= 0) r.hide(3); walkLegs(r, v, legs, { stride, duty: 0.6, lift: 0.07 }); v.shield = 0; void shv;
    },
  };
}

// ------------------------------------------------------------------ woodworm
export function woodworm(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; // bones 1 2 3 4 body front→back, 5 auger, 6 mound, 7.. legs
  const zs = [0.22, 0.02, -0.20, -0.42], pine = hex('#f0cf96'), toast = hex('#c98a48'); const bw = spine(zs, 1, 0.5), segs = 8.5;
  s.loft({ path: (t) => [0, 0.27 + 0.06 * Math.sin(t * 3.0) - 0.06 * t, 0.30 - 0.98 * t], sec: (t) => { const r = prof([[0, 0.16], [0.08, 0.225], [0.3, 0.262], [0.6, 0.255], [0.85, 0.185], [0.96, 0.10], [1, 0.02]])(t), k = 0.90 + 0.13 * Math.pow(Math.abs(Math.sin(t * Math.PI * segs)), 0.6); return [r * k, r * k * 0.98]; }, n: 18, m: 60, ts: 'lin' }, { col: (p) => mixc(mixc(pine, hex('#fbe8c0'), ss(0.28, 0.5, p.y)), toast, 0.9 * ss(0.55, 0.05, Math.abs(Math.sin(p.v * Math.PI * segs))) + 0.35 * ss(0.8, 1, p.v)), rough: 0.40, fuzz: 0.25, pat: PAT.soft, bone: bw });
  // side buttons (spiracles)
  for (let i = 1; i < 7; i++) for (const d of [1, -1]) { const t = (i + 0.5) / segs, z = 0.30 - 0.98 * t; s.ball([0.243 * d * (i > 5 ? 0.86 : 1), 0.29 - 0.05 * t, z], [0.018, 0.026, 0.026], { col: hex('#8a4a1c'), rough: 0.35, bone: bw({ z })[0] }, 7, 5); }
  // turned collar, then the auger
  const oak = hex('#7a3f18'), nut = hex('#3a1a0b'), brass = hex('#d79a3a');
  s.loft({ path: (t) => [0, 0.27, 0.24 + 0.16 * t], sec: (t) => { const q = Math.min(1, Math.min(t, 1 - t) * 6 + 0.72); return [0.232 * q, 0.232 * q]; }, n: 22, m: 9 }, { col: oak, rough: 0.35, pat: PAT.auger, bone: 1 });
  s.loft({ path: (t) => [0, 0.27, 0.385 + 0.035 * t], sec: () => [0.215, 0.215], n: 22, m: 3 }, { col: brass, rough: 0.25, metal: 1, pat: PAT.metal, bone: 1 });
  s.loft({ path: (t) => [0, 0.27, 0.41 + 0.50 * t], sec: (t) => { const r = prof([[0, 0.185], [0.15, 0.178], [0.55, 0.118], [0.85, 0.055], [1, 0.006]])(t); return [r, r]; }, n: 30, m: 46, ts: 'lin', disp: (t, a) => { const h = 0.5 + 0.5 * Math.cos(a - t * 6.283 * 3.1); return Math.pow(h, 2.2) * 0.062 * Math.min(1, (1 - t) * 3.2) * Math.min(1, t * 8 + 0.4); } }, { col: (p) => { const a = Math.atan2(p.y - 0.27, p.x) , h = 0.5 + 0.5 * Math.cos(a - p.v * 6.283 * 3.1); return mixc(nut, hex('#b5662a'), Math.pow(h, 1.4)); }, rough: 0.22, pat: PAT.lacquer, bone: 5 });
  s.limb([0, 0.27, 0.86], [0, 0.27, 0.925], 0.026, 0.008, { col: brass, rough: 0.2, metal: 1, pat: PAT.metal, bone: 5 }, { n: 8, m: 4 });
  for (const d of [1, -1]) { s.ball([0.165 * d, 0.415, 0.385], [0.070, 0.074, 0.066], { ...EYE, bone: 1 }, 12, 9); s.ball([0.168 * d, 0.468, 0.355], [0.074, 0.036, 0.068], { col: oak, rough: 0.35, pat: PAT.auger, bone: 1 }, 10, 6); }
  // sawdust mound (only while tunnelling)
  s.loft({ path: (t) => [0, 0.0, 0.55 - 1.9 * t], sec: (t) => { const r = prof([[0, 0.03], [0.12, 0.36], [0.35, 0.44], [0.7, 0.28], [1, 0.03]])(t); return [r, r * 0.62, 0.04]; }, n: 18, m: 22, disp: (t, a, p) => 0.10 * (noise2(p[0] * 9 + 4, p[2] * 9) - 0.45) * Math.max(0, Math.sin(a)) }, { col: (p) => mixc(hex('#d2a063'), hex('#8a5a2c'), noise2(p.x * 12, p.z * 12)), rough: 1, pat: PAT.soil, bone: 6 }); const rng = new Rng('saw'); for (let i = 0; i < 22; i++) { const a = rng.range(0, 6.28), q = rng.range(0.2, 0.55), z = rng.range(-0.9, 0.5); s.ball([Math.cos(a) * q, rng.range(0.02, 0.20), z], rng.range(0.025, 0.055), { col: mixc(hex('#e8bd80'), hex('#9a6a38'), rng.next()), rough: 1, pat: PAT.soil, bone: 6 }, 5, 4); }
  const F: Skin = { col: oak, rough: 0.35, pat: PAT.band }; let b = 7; for (const [z, fz, ph] of [[0.22, 0.10, 0], [0.09, 0.0, 0.5], [-0.05, -0.10, 0]] as const) b = legPair(s, legs, b, ph, { hip: [0.16, 0.16, z], knee: [0.31, 0.17, z + fz * 0.6], foot: [0.37, 0, z + fz], r: [0.050, 0.038, 0.026, 0.020], femur: F, tibia: F, n: 6, m: 5 });
  s.bakeAO(0.95);
  return {
    type: 'woodworm', bones: b, body: s.build(), top: 0.8, foot: [0.38, 0.66], dieDur: 0.95, dust: '#e0b478', dust2: '#8a5a2c', half: 0.5,
    pose(r, v) {
      stand(r, v, { h: 0.26, back: 0.24, bob: 0.015, stride: 0.6, lunge: 0.2 }); const u = ease(v.burrow), dive = pulse(v.burrow); // nose down on the way, gone at 1
      if (u > 0.001) r.joint(1, 0, 0, 0.26, 0.1, 0.95 * dive + 0.15 * u, 0, 0, 0, -0.95 * u + 0.10 * dive, 0.1 * dive); const live = v.death >= 0 ? 0.3 : 1, w = v.walk / v.scale * 7;
      for (let i = 1; i < 4; i++) r.joint(1 + i, i, 0, 0.24, zs[i] + 0.10, (Math.sin(w - i * 1.3) * 0.10 * v.run + 0.05) * live - 0.32 * dive, Math.sin(v.clock * 1.8 + i + v.seed * 6) * 0.05 * live - v.turn * 0.04, 0);
      const spin = v.clock * (1.2 + 3 * v.run) + v.attack * v.clock * 9 + v.burrow * v.clock * 22; r.joint(5, 1, 0, 0.27, 0.41, 0, 0, spin % 6.28318, 0, 0, 0.05 * v.attack * bite(v));
      if (u > 0.02) { const j = 1 + 0.05 * Math.sin(v.clock * 31); r.root(6, v.x, v.y - 0.02, v.z, v.yaw + Math.sin(w * 0.6) * 0.06, v.pitch, v.roll, v.scale * ease(u * 1.4) * j, v.scale * ease(u * 1.2) * (1 + 0.10 * Math.sin(v.clock * 23))); } else r.hide(6);
      walkLegs(r, v, legs, { stride: 0.6, duty: 0.55, lift: 0.08 }); if (u > 0.6) for (const l of legs) { r.hide(l.d.bone); r.hide(l.d.bone + 1); }
    },
  };
}

// ------------------------------------------------------------------ mould
export function mold(): PestModel {
  const s = new Sculpt(), f = new Sculpt(), rng = new Rng('mucor'); // bones: 1 mass, 2 crown, 3..6 stalk clusters, 7/8 lids
  const sage = hex('#b9cdbb'), mint = hex('#dfeadb'), moss = hex('#6f8f7f'), glow = [hex('#ff8a4a'), hex('#ffc04a'), hex('#ff6a5c')];
  const col = (p: Pt): Col => mixc(mixc(moss, sage, ss(0.05, 0.45, p.y)), mint, ss(0.35, 0.8, noise2(p.x * 4 + 3, p.z * 4 + p.y * 3)) * 0.8);
  const w1 = (p: Pt): [number, number, number] => [1, 2, ss(0.35, 0.85, p.y)]; const K: Skin = { col, bone: w1, rough: 0.95 };
  const lobes: [V3, V3][] = [[[0, 0.42, 0], [0.50, 0.46, 0.48]], [[0.40, 0.20, 0.22], [0.30, 0.24, 0.28]], [[-0.42, 0.18, 0.16], [0.28, 0.22, 0.30]], [[0.34, 0.17, -0.36], [0.30, 0.20, 0.28]], [[-0.30, 0.20, -0.40], [0.30, 0.24, 0.28]], [[0.02, 0.14, 0.50], [0.32, 0.17, 0.24]], [[-0.12, 0.74, -0.08], [0.28, 0.24, 0.26]], [[0.24, 0.62, 0.06], [0.22, 0.20, 0.22]]];
  f.sdf(lobes.map(([c, r]) => ({ d: sd.ell(c, r), k: 0.16, skin: K })), 0.092, [[-0.95, -0.12, -0.9], [0.95, 1.15, 0.95]]);
  s.sdf(lobes.map(([c, r]) => ({ d: sd.ell(c, [r[0] - 0.02, r[1] - 0.02, r[2] - 0.02]), k: 0.16, skin: { ...K, col: (p: Pt) => mulc(col(p), 0.42) } })), 0.13, [[-0.95, -0.12, -0.9], [0.95, 1.15, 0.95]]);
  // fruiting bodies on glassy stalks
  const cl: [number, V3][] = [[3, [-0.14, 0.92, -0.10]], [4, [0.26, 0.76, 0.02]], [5, [-0.40, 0.44, 0.04]], [6, [0.10, 0.66, -0.36]]];
  for (const [b, o] of cl) { const n = b === 3 ? 6 : 4; for (let i = 0; i < n; i++) { const a = rng.range(0, 6.28), sp = rng.range(0.05, 0.20), h = rng.range(0.22, 0.50) * (b === 3 ? 1.1 : 0.85), x = o[0] + Math.cos(a) * sp * 0.4, z = o[2] + Math.sin(a) * sp * 0.4, X = o[0] * 1.25 + Math.cos(a) * sp * 1.9, Z = o[2] * 1.25 + Math.sin(a) * sp * 1.9, Y = o[1] + h; const g = rng.pick(glow), r = rng.range(0.050, 0.092); s.tube([[x, o[1] - 0.08, z], [lerp(x, X, 0.35), o[1] + h * 0.5, lerp(z, Z, 0.35)], [X, Y, Z]], [0.020, 0.013, 0.012], { col: (p) => mixc(hex('#dfe8d6'), g, 0.6 * p.v), rough: 0.2, pat: PAT.band, bone: b }, 5, 6); s.ball([X, Y + r * 0.6, Z], [r, r * 0.92, r], { col: (p) => mixc(mulc(g, 0.55), g, ss(Y - r * 0.3, Y + r, p.y)), rough: 0.25, pat: PAT.glow, bone: b }, 11, 8); s.ball([X, Y - r * 0.08, Z], [r * 0.45, r * 0.22, r * 0.45], { col: hex('#f4efd8'), rough: 0.4, bone: b }, 7, 4); } }
  // sleepy face
  for (const d of [1, -1]) { s.ball([0.165 * d, 0.47, 0.555], [0.088, 0.096, 0.060], { ...EYE, bone: 1 }, 20, 15); s.ball([0.165 * d, 0.495, 0.548], [0.106, 0.098, 0.072], { col: mixc(sage, moss, 0.35), rough: 0.9, pat: PAT.felt, bone: d > 0 ? 7 : 8 }, 20, 15); }
  s.bakeAO(0.8);
  const fur = furGeo(f, 10, (p, n) => { const e = Math.min(Math.hypot(p.x - 0.165, p.y - 0.47), Math.hypot(p.x + 0.165, p.y - 0.47)); return (0.085 + 0.05 * Math.max(0, n[1])) * (p.z > 0.25 ? 0.12 + 0.88 * ss(0.09, 0.24, e) : 1); }, { curl: 0.08, density: 0.55, kind: FUR.mould });
  return {
    type: 'mold', bones: 9, body: s.build(), fur, top: 1.5, foot: [0.78, 0.78], dieDur: 1.1, dust: '#dfeadb', dust2: '#ff9a4a', half: 0.6,
    pose(r, v) {
      const born = ease(clamp01(v.age / 0.6)), c = v.walk / (0.62 * v.scale) * 6.283, br = Math.sin(v.clock * 1.6 + v.seed * 8), dead = v.death >= 0 ? v.death : 0, melt = ease(dead / 0.7);
      r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.scale * (0.3 + 0.7 * born)); const ooze = Math.sin(c) * 0.10 * v.run; const sy = (1 + 0.03 * br - ooze * 0.8 - 0.14 * v.hit - 0.12 * v.sleep) * (1 - 0.75 * melt), sx = 1 + ooze * 0.3 + 0.05 * v.hit + 0.04 * v.sleep + 0.40 * melt, sz = 1 + ooze + 0.35 * melt;
      const lunge = v.attack * pulse(fract(v.clock * 1.9 + v.seed)); r.joint(1, 0, 0, 0, 0, 0, 0.06 * Math.sin(c * 0.5) * v.run, 0, 0, 0, 0.08 * Math.sin(c + 1.2) * v.run, sx, sy, sz); r.joint(2, 1, 0, 0.35, 0, 0.12 * Math.sin(c - 0.9) * v.run + 0.35 * lunge, 0, 0.05 * Math.sin(v.clock * 1.1 + v.seed * 5) + 0.12 * Math.sin(v.clock * 8) * v.stun);
      for (let i = 0; i < 4; i++) { const w = v.clock * (1.7 + i * 0.23) + i * 1.9 + v.seed * 7; r.joint(3 + i, 2, cl[i][1][0], cl[i][1][1] - 0.05, cl[i][1][2], Math.sin(w) * 0.12 - v.swZ * 0 + 0.16 * Math.sin(c - 1.6) * v.run + 0.8 * v.sleep * (i % 2 ? 1 : 0.6) + 1.3 * melt, 0, Math.cos(w * 0.83) * 0.12, 0, 0, 0, 1 + 0.10 * v.heal * Math.sin(v.clock * 6 + i)); }
      const blink = pulse(fract(v.clock * 0.23 + v.seed) * 14), lid = Math.min(1, 0.36 + 0.08 * br + blink + v.sleep + v.hit * 0.5 + melt); for (const d of [1, -1]) r.joint(d > 0 ? 7 : 8, 1, 0.165 * d, 0.47, 0.52, -0.95 + 1.25 * lid, 0, 0);
      v.glow = Math.max(v.heal, v.glow * 0.9);
    },
  };
}
void outBack;
