/** Fluff, wool and spores: dust bunny and dustling, pillbug, the larva in its jumper, woodworm, mould. */
import { clamp01, lerp } from '@/core/math';
import { bite, chomp, ease, feel, flinch, fract, popping, pulse, stand, walkPegs, outBack } from '../anim';
import type { Peg, Rig } from '../rig';
import { hex, PAT, prof, Sculpt, ss, type Skin, type V3 } from '../sculpt';
import type { PestModel, PestView } from '../types';
import { crown, eyePair, feelers, INK, IVORY, mouth, onHead, pegPair, spine } from './parts';
import { dome } from './crawlers';

/** A ball that hops: bones 0 ground, 1 body. Returns how high it is, 0..1. */
function hopper(r: Rig, v: PestView, o: { stride: number; leap: number }): number {
  const born = v.age < 0.36 ? 0.35 + 0.65 * ease(v.age / 0.36) : 1; r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.scale * born);
  const c = fract(v.walk / (o.stride * v.scale) + v.seed), air = c < 0.60 ? c / 0.60 : -1, up = air >= 0 ? Math.sin(Math.PI * air) : 0, land = air < 0 ? pulse((c - 0.60) / 0.40) : 0;
  let y = up * o.leap * v.run, sy = 1 + ((air >= 0 ? 0.20 * Math.cos(Math.PI * 2 * air) * up : 0) - 0.30 * land) * v.run + Math.sin(v.clock * 2.4 + v.seed * 7) * 0.025 * (1 - v.run), rx = air >= 0 ? lerp(-0.28, 0.30, air) * v.run : 0, tz = 0, rz = Math.sin(v.clock * 1.7 + v.seed * 9) * 0.04;
  if (v.attack > 0.01) { const s = chomp(v); sy += (s < 0 ? 0.22 * s : 0.18 * s) * v.attack; tz += (s > 0 ? 0.26 * s : 0.10 * s) * v.attack; y += (s > 0 ? 0.12 * s : 0) * v.attack; }
  const f = flinch(v); sy -= 0.30 * f; rz += 0.14 * f * v.deathDir; tz -= 0.10 * f; if (v.sleep > 0) sy -= (0.18 + 0.05 * Math.sin(v.clock * 3)) * v.sleep; if (v.stun > 0) rz += Math.sin(v.clock * 6) * 0.2 * v.stun;
  let sx = 1 / Math.sqrt(Math.max(0.4, sy)); if (v.death >= 0) { const p = popping(v.death); sx = p.sx; sy = p.sy; y = p.y; rx = 0; tz = 0; }
  r.joint(1, 0, 0, 0.02, 0, rx, v.confuse * Math.sin(v.clock * 3) * 0.4, rz, 0, y, tz, sx, sy, sx); return up * v.run;
}

export function dustbunny(): PestModel {
  const s = new Sculpt(); const lilac = hex('#a59cc4'), pale = hex('#e4ddf2'), dusk = hex('#6b6296'), red = hex('#e0353a'); // 1 body, 2/3 ears, 4/5 ear tips, 6 button, 7 thread, 8 pin
  const C: V3 = [0, 0.42, 0], R: V3 = [0.42, 0.375, 0.40]; s.ball(C, [0.40, 0.355, 0.38], { col: lilac, bone: 1 }, 13, 9);
  s.fluff(C, [0.40, 0.36, 0.38], 44, 0.20, 0.125, { col: lilac, col2: pale, bone: 1 }, { comb: [0, 0.12, -0.45], bend: [0, -0.30, -0.10], skip: (d) => d[2] > 0.60 && d[1] < 0.72 && d[1] > -0.75, vary: 0.35, seed: 1 });
  for (const d of [1, -1]) for (let i = 0; i < 4; i++) { const a = 0.75 + i * 0.16, y = 0.30 - i * 0.24; s.tuft([Math.sin(a) * R[0] * d, C[1] + y * R[1], Math.cos(a) * R[2] * 0.9], [d * 0.9, -0.15 - i * 0.1, -0.15], 0.22, 0.095, [d * 0.6, 0.4, 0.6], { col: lilac, col2: pale, bone: 1 }, { bend: [0, -0.4, -0.2] }); } // cheeks
  for (const d of [1, -1]) { const b: Skin['bone'] = (p) => [d > 0 ? 2 : 3, d > 0 ? 4 : 5, ss(0.35, 0.70, p.v)];
    s.loft({ path: [[0.13 * d, 0.70, -0.02], [0.17 * d, 0.92, -0.05], [0.25 * d, 1.14, -0.10], [0.36 * d, 1.30, -0.20]], sec: (t) => { const q = prof([[0, 0.055], [0.40, 0.105], [0.75, 0.090], [1, 0.012]])(t); return [q, q * 0.55]; }, n: 8, m: 8 }, { col: lilac, col2: pale, pat: PAT.trim, a2: 0.62, bone: b });
    s.loft({ path: [[0.145 * d, 0.78, 0.030], [0.175 * d, 0.92, 0.028], [0.245 * d, 1.10, -0.020]], sec: (t) => { const q = 0.052 * Math.sin(Math.PI * (0.12 + 0.80 * t)); return [q, 0.016]; }, n: 5, m: 4 }, { col: dusk, bone: b }); }
  eyePair(s, [0, 0.43, 0.02], [0.40, 0.36, 0.40], { yaw: 0.44, pitch: 0.10, r: [0.128, 0.150], iris: hex('#ff4f8b'), lid: dusk, slant: 0.30, bone: 1, up: 0.30, bulge: 0.07 }); mouth(s, [0, 0.43, 0.02], [0.40, 0.36, 0.40], { pitch: -0.42, r: [0.150, 0.105], skin: lilac, fang: 1, bone: 1 });
  { const h = onHead([0, 0.43, 0.02], [0.40, 0.36, 0.40], 0, -0.10); s.lens(h.p, [0.045, 0.032, 0.03], 0, -0.1, { col: red, gloss: 0.6, bone: 1 }, 7, 1); }
  s.lens([0.34, 0.66, 0.10], [0.125, 0.125, 0.035], 1.15, 0.65, { col: red, col2: hex('#ff8f70'), pat: PAT.button, gloss: 0.8, bone: 6 }, 11, 1); // swept up under a sofa and proud of it
  s.tube([[-0.30, 0.68, -0.05], [-0.47, 0.72, -0.18], [-0.53, 0.52, -0.33], [-0.40, 0.40, -0.44], [-0.53, 0.22, -0.52]], [0.022, 0.022, 0.022, 0.022, 0.014], { col: red, bone: 7 }, 4, 10);
  s.tube([[-0.26, 0.66, 0.02], [-0.40, 0.90, -0.04]], [0.014, 0.014], { col: hex('#8a92a8'), gloss: 0.6, bone: 8 }, 4, 1); s.ball([-0.41, 0.92, -0.04], 0.062, { col: hex('#3ad0c0'), gloss: 1, bone: 8 }, 8, 6);
  crown(s, [0, 0.79, 0.04], 0.135, 1); s.paint(0.05, 0.50, 0.50);
  return {
    type: 'dustbunny', bones: 9, body: s.build(), top: 1.36, head: [1, 0, 0.78, 0.22], foot: [0.50, 0.50], dieDur: 0.24, dust: '#d8d0ee', dust2: '#a59cc4', half: 0.45,
    pose(r, v) {
      const up = hopper(r, v, { stride: 1.05, leap: 0.36 }), flop = up * 0.75 - 0.18 * v.run + 0.9 * v.sleep + 0.5 * Math.max(0, flinch(v)) - 0.3 * v.attack;
      for (const d of [1, -1]) { const w = Math.sin(v.clock * 2.3 + d * 1.4 + v.seed * 8) * 0.10, tw = pulse(fract(v.clock * 0.31 + v.seed + d * 0.13) * 9) * 0.35; r.joint(d > 0 ? 2 : 3, 1, 0.13 * d, 0.70, -0.02, -flop * 0.6 + w, 0, -d * (0.10 * flop + tw * 0.4)); r.joint(d > 0 ? 4 : 5, d > 0 ? 2 : 3, 0.21 * d, 1.02, -0.07, -flop * 0.9 + w * 1.4, 0, -d * (0.25 * flop + tw)); }
      const what = Math.floor(v.seed * 97) % 3; for (let i = 0; i < 3; i++) if (what === i) r.copy(6 + i, 1); else r.hide(6 + i);
    },
  };
}

export function dustling(): PestModel {
  const s = new Sculpt(); const blue = hex('#a9bfe8'), pale = hex('#eef4ff'), dusk = hex('#6076b0'); const C: V3 = [0, 0.245, 0], R: V3 = [0.235, 0.215, 0.23];
  s.ball(C, [0.215, 0.195, 0.21], { col: blue, bone: 1 }, 10, 7); s.fluff(C, R, 26, 0.135, 0.092, { col: blue, col2: pale, bone: 1 }, { comb: [0, 0.15, -0.35], bend: [0, -0.3, -0.1], skip: (d) => d[2] > 0.52 && d[1] < 0.72 && d[1] > -0.75, vary: 0.4, seed: 4 });
  for (const d of [1, -1]) s.tuft([0.20 * d, 0.24, 0.10], [d, 0.05, 0.05], 0.13, 0.07, [d * 0.6, 0.4, 0.6], { col: blue, col2: pale, bone: 1 });
  s.tube([[0.0, 0.42, 0.0], [0.05, 0.56, -0.03], [-0.02, 0.68, -0.07], [-0.12, 0.66, -0.08], [-0.10, 0.59, -0.08]], [0.050, 0.048, 0.040, 0.030, 0.014], { col: blue, col2: pale, a2: 0.55, pat: PAT.trim, bone: 2 }, 5, 9);
  eyePair(s, C, [0.235, 0.215, 0.24], { yaw: 0.46, pitch: 0.12, r: [0.092, 0.108], iris: hex('#3f7dff'), lid: dusk, slant: 0.12, bone: 1, up: 0.34, bulge: 0.05 }); mouth(s, C, [0.235, 0.215, 0.24], { pitch: -0.48, r: [0.068, 0.052], skin: blue, fang: 0.5, bone: 1 }); s.paint(0.02, 0.28, 0.55);
  return { type: 'dustling', bones: 3, body: s.build(), top: 0.74, head: [1, 0, 0.46, 0.12], foot: [0.28, 0.28], dieDur: 0.24, dust: '#eef4ff', dust2: '#a9bfe8', half: 0.28, pose(r, v) { const up = hopper(r, v, { stride: 0.72, leap: 0.26 }); r.joint(2, 1, 0, 0.42, 0, -up * 0.6 + Math.sin(v.clock * 3 + v.seed * 9) * 0.15 + 0.7 * v.sleep, 0, Math.sin(v.clock * 2.3 + v.seed * 5) * 0.2); } };
}

// ------------------------------------------------------------------ pillbug
export function pillbug(): PestModel {
  const N = 9, D = 0.145, z0 = 0.565, M = 4, s = new Sculpt(), legs: { b: number; p: number; x: number; z: number; d: number; ph: number }[] = []; // plates 1..9 front → back (1 is the visor), 10/11 feelers, 12.. leg pairs
  const cobalt = hex('#2f62d8'), navy = hex('#1a2f7a'), trim = hex('#bfe4ff'), cream = hex('#ffe3b0'); const wide = prof([[0, 0.335], [0.2, 0.435], [0.5, 0.475], [0.8, 0.42], [1, 0.27]]), tall = prof([[0, 0.34], [0.25, 0.43], [0.55, 0.455], [0.85, 0.36], [1, 0.22]]), at = (i: number): number => i / (N - 1), y0 = 0.10;
  for (let i = 0; i < N; i++) { const z = z0 - i * D, W = wide(at(i)), H = tall(at(i)), last = i === N - 1, first = i === 0;
    s.film((u, q) => { const a = lerp(-1.52, 1.52, u), e = lerp(D * 0.62, -D * (last ? 0.72 : 0.95), q), k = (first ? lerp(0.90, 1, ss(0, 0.5, q)) : 1) * (last ? 1 - 0.62 * q * q : 1) * (1 + 0.055 * q); return [Math.sin(a) * W * k, y0 + Math.cos(a) * H * k, z + e]; }, 11, last ? 3 : 2, { col: cobalt, col2: trim, a2: last ? 0.62 : 0.66, pat: PAT.trim, gloss: 1, bone: 1 + i });
    s.film((u, q) => { const a = lerp(-1.52, 1.52, u), e = lerp(-D * (last ? 0.72 : 0.95), D * 0.4, q), k = (last ? 1 - 0.62 * (1 - q) * (1 - q) : 1) * lerp(1.055, 0.90, q); return [Math.sin(a) * W * k, y0 + Math.cos(a) * H * k - 0.01 * q, z + e]; }, 9, 1, { col: navy, bone: 1 + i }, true); }
  s.loft({ path: (t) => [0, 0.17, z0 - 0.02 - (N - 1) * D * t], sec: (t) => { const q = Math.sqrt(Math.min(1, Math.min(t, 1 - t) * 8 + 0.1)); return [wide(t) * 0.86 * q, 0.13 * q, 0.07 * q]; }, n: 9, m: N * 2, ts: 'lin' }, { col: cream, bone: spine(Array.from({ length: N }, (_, i) => z0 - i * D), 1, 0.5) });
  const C: V3 = [0, 0.245, 0.60], R: V3 = [0.245, 0.185, 0.17]; s.ball(C, R, { col: cream, bone: 1 }, 11, 7); eyePair(s, C, R, { yaw: 0.56, pitch: 0.18, r: [0.112, 0.120], iris: hex('#18b6a8'), lid: navy, slant: 0.10, bone: 1, up: 0.40 }); mouth(s, C, R, { pitch: -0.50, r: [0.075, 0.055], skin: cream, fang: 0.5, bone: 1 });
  feelers(s, [[0.11, 0.33, 0.68], [0.22, 0.42, 0.84], [0.38, 0.36, 0.92]], [0.026, 0.020], 0.040, { col: navy }, { col: trim }, [10, 11]);
  let b = 12; for (let i = 0; i < 5; i++) for (const d of [1, -1]) { const p = 1 + i, z = z0 - (i + 0.8) * D, x = 0.24; s.tube([[x * d, 0.13, z], [(x + 0.18) * d, 0.12, z], [(x + 0.24) * d, 0.03, z + 0.01]], [0.050, 0.044, 0.040], { col: cream, col2: navy, pat: PAT.trim, a2: 0.60, bone: b }, 5, 3); legs.push({ b, p, x: x * d, z, d, ph: i * 0.17 + (d > 0 ? 0 : 0.5) }); b++; }
  const BR = 0.53; s.loft({ path: (t) => [lerp(-0.47, 0.47, t), BR, 0], up: [0, 1, 0], sec: (t) => { const q = BR * Math.pow(Math.max(0, 1 - (2 * t - 1) ** 2), 0.40); return [q, q]; }, n: 18, m: 8, ts: 'lin' }, { col: cobalt, col2: trim, pat: PAT.stripe, a2: 0.30, uv: (p) => [0, p.u * 9], gloss: 1, bone: b }); // what it becomes: one ball, nine bands
  for (const d of [1, -1]) s.lens([0.462 * d, BR, 0], [0.20, 0.20, 0.03], d * Math.PI / 2, 0, { col: navy, col2: trim, pat: PAT.trim, a2: 0.74, bone: b }, 10, 1); const NB = b + 1;
  crown(s, [0, 0.495, 0.40], 0.125, 2); s.paint(0.03, 0.42, 0.55);
  return {
    type: 'pillbug', bones: NB, body: s.build(), top: 0.86, head: [1, 0, 0.45, 0.62], foot: [0.46, 0.66], dieDur: 0.24, dust: '#bfe4ff', dust2: '#2f62d8', half: 0.5,
    pose(r, v) {
      const curl = ease(v.curl), shut = ease((curl - 0.72) / 0.16), open = Math.max(0.001, 1 - shut); stand(r, v, { h: 0.2, bob: 0.02 * (1 - curl), stride: 0.6, lunge: 0.14, waddle: 0.03 * (1 - curl) });
      // the hinge line bends into a circle; plates slide apart over the longer outer rim, so the ball closes without gaps
      const kap = Math.max(1e-3, (curl * Math.PI * 2 * 0.985) / (N * D)), rho = 1 / kap, rb = 0.17 + 0.36, roll = (v.death < 0 ? (v.walk / v.scale / rb) % 6.28318 : 0) * ease((v.curl - 0.6) / 0.4), cyc = lerp(y0 - rho, rb, curl > 0.001 ? curl : 0), tuck = ease((curl - 0.6) / 0.4), hub = lerp(rho, 0.06, tuck);
      for (let i = N - 1; i >= 0; i--) { // plate 0 shares bone 1 with the body frame, so it is written last
        const z = z0 - i * D, sq = (M - i) * D, f = kap * sq + roll, wob = (1 - curl) * v.run; let ty = y0, tz = z; if (curl > 0.001) { ty = cyc + hub * Math.cos(f); tz = lerp(z0 - M * D, 0, curl) + hub * Math.sin(f); }
        const lift = i === 0 ? (1 - curl) * (-0.05 - 0.20 * Math.max(0, chomp(v)) * v.attack + 0.10 * v.sleep) : 0, tall_ = tall(at(i)), k = v.death >= 0 && i > 0 ? 1 : 1;
        r.joint(1 + i, v.death >= 0 && i !== 0 ? 1 : i === 0 ? 1 : 0, 0, y0, z, f * (curl > 0.001 ? 1 : 0) + 0.035 * Math.sin((v.walk / v.scale) * 9 - i * 0.9) * wob + lift, (v.turn * -0.05 * (i - M) + (i === 0 ? Math.sin(v.clock * 1.4 + v.seed * 5) * 0.14 : 0)) * (1 - curl), 0, 0.03 * v.turn * (1 - curl) * Math.pow((i - M) / M, 2), ty - y0 + 0.012 * Math.sin((v.walk / v.scale) * 9 - i * 0.9) * wob, tz - z, lerp(1, 0.46 / wide(at(i)), curl) * k * open, lerp(1, lerp(0.36, 0.335 + rho - hub, tuck) / tall_, curl) * k * open, (i === 0 ? 1 : Math.max(1, kap * lerp(rho + tall_, 0.55, tuck) * 0.86)) * open); // and grow longer over the outer rim, or the ball would show gaps
      }
      if (shut > 0.01) r.joint(NB - 1, 0, 0, BR, 0, roll, 0, 0, 0, rb - BR, 0, 0.6 + 0.4 * outBack(shut)); else r.hide(NB - 1);
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.3); r.joint(d > 0 ? 10 : 11, 1, 0.11 * d, 0.33, 0.68, x, y - d * curl * 1.2, 0, 0, 0, -0.1 * curl, (1 - 0.9 * curl) * open); }
      const c = v.walk / v.scale / 0.42; for (const l of legs) { const a = (c + l.ph) * 6.283; r.joint(l.b, l.p, l.x, 0.13, l.z, 0, -l.d * Math.sin(a) * 0.55 * v.run, l.d * (Math.max(0, Math.cos(a)) * 0.45 * v.run - curl * 1.9), 0, 0.02 * curl, 0, (1 - 0.8 * curl) * open); }
    },
  };
}

// ------------------------------------------------------------------ the larva in its jumper
export function larva(): PestModel {
  const s = new Sculpt(), legs: Peg[] = [], zs = [0.20, -0.02, -0.26, -0.48], ids = [1, 5, 6, 7]; // 1 thorax, 2 head, 3 jumper, 4 turtle neck, 5 6 7 soft body, 8/9 sleeves, 10/11 feelers, 12.. legs
  const pink = hex('#ffb9a6'), rose = hex('#e8705f'), pine = hex('#12705e'), wool = hex('#fff1d6'), red = hex('#d62f35'); const bw = spine(zs, 0, 0.5);
  s.loft({ path: (t) => [0, 0.265 - 0.05 * t, 0.36 - 1.04 * t], sec: (t) => { const q = prof([[0, 0.10], [0.10, 0.215], [0.35, 0.245], [0.65, 0.235], [0.9, 0.16], [1, 0.05]])(t) * (0.94 + 0.09 * Math.abs(Math.sin(t * Math.PI * 5.5))); return [q, q]; }, n: 10, m: 18, ts: 'lin' }, { col: pink, col2: rose, a2: 0.18, pat: PAT.stripe, uv: (p) => [p.u, p.v * 5.5 + 0.5], bone: (p) => { const [a, b, w] = bw(p); return [ids[a], ids[b], w]; } });
  const C: V3 = [0, 0.36, 0.46], R: V3 = [0.285, 0.265, 0.25]; s.ball(C, R, { col: pink, gloss: 0.5, bone: 2 }, 13, 9);
  eyePair(s, C, R, { yaw: 0.52, pitch: 0.10, r: [0.128, 0.150], iris: hex('#7a3cd8'), lid: rose, slant: 0.16, bone: 2, up: 0.34 }); mouth(s, C, R, { pitch: -0.48, r: [0.095, 0.070], skin: pink, fang: 0.5, bone: 2 });
  feelers(s, [[0.10, 0.58, 0.48], [0.17, 0.78, 0.48], [0.28, 0.92, 0.50]], [0.030, 0.026], 0.105, { col: rose }, { col: red, gloss: 0.6 }, [10, 11]);
  const js = prof([[0, 0.245], [0.10, 0.315], [0.45, 0.375], [0.80, 0.345], [0.95, 0.31], [1, 0.30]]), jp = (t: number): V3 => [0, 0.33 + 0.03 * Math.sin(t * 3), 0.27 - 0.92 * t];
  s.loft({ path: jp, sec: (t) => { const q = js(t); return [q, q * 0.96, q * 0.82]; }, n: 15, m: 11, ts: 'lin' }, { col: pine, col2: wool, pat: PAT.knit, uv: (p) => [p.u, 1 - p.v], bone: 3 });
  s.ring([0, 0.345, 0.27], 0.215, 0.080, { col: red, col2: hex('#8f1420'), pat: PAT.stripe, a2: 0.40, uv: (p) => [0, p.u * 14], bone: 4 }, 14, 6); s.ring([0, 0.345, -0.63], 0.245, 0.070, { col: red, col2: hex('#8f1420'), pat: PAT.stripe, a2: 0.40, uv: (p) => [0, p.u * 14], bone: 3 }, 13, 5);
  for (const d of [1, -1]) s.tube([[0.28 * d, 0.40, 0.12], [0.45 * d, 0.36, 0.20], [0.55 * d, 0.22, 0.30], [0.57 * d, 0.11, 0.36]], [0.105, 0.100, 0.090, 0.098], { col: pine, col2: red, pat: PAT.trim, a2: 0.74, bone: d > 0 ? 8 : 9 }, 7, 8); // sleeves nobody asked for
  let b = 12; for (const [z, fz, ph] of [[0.24, 0.10, 0], [0.08, 0.0, 0.5], [-0.12, -0.08, 0]] as const) b = pegPair(s, legs, b, ph, { hip: [0.12, 0.12, z], knee: [0.23, 0.11, z + fz * 0.5], foot: [0.26, 0, z + fz], r: [0.058, 0.052, 0.050], skin: { col: rose }, m: 4, n: 5 });
  crown(s, [0, 0.605, 0.42], 0.125, 2); s.paint(0.03, 0.42, 0.55);
  return {
    type: 'larva', bones: b, body: s.build(), top: 1.12, head: [2, 0, 0.60, 0.46], foot: [0.42, 0.68], dieDur: 0.24, dust: '#fff1d6', dust2: '#12705e', half: 0.5,
    pose(r, v) {
      const clad = v.shield > 0.001 && v.death < 0; if (!v.mem) v.mem = new Float32Array([clad ? 1 : 0]); if (clad) v.mem[0] = 1; else v.mem[0] = Math.max(0, v.mem[0] - v.dt * 2.6); const off = 1 - v.mem[0]; v.shield = 0; // the jumper is the shield
      const stride = clad ? 0.56 : 0.90; stand(r, v, { h: 0.24, bob: clad ? 0.02 : 0.07, stride, waddle: clad ? 0.10 : 0.14, lunge: 0.16 }); const c = (v.walk / (stride * v.scale)) * 6.283, inch = v.run * (clad ? 0.6 : 1);
      r.joint(5, 1, 0, 0.24, zs[1] + 0.1, 0.14 * Math.sin(c) * inch, 0.10 * Math.sin(c * 0.5) * inch, 0); r.joint(6, 5, 0, 0.23, zs[2] + 0.1, -0.22 * Math.sin(c - 0.8) * inch, 0.05 * Math.sin(v.clock * 2), 0); r.joint(7, 6, 0, 0.22, zs[3] + 0.1, 0.20 * Math.sin(c - 1.6) * inch - (clad ? 0 : 0.3 * v.run), 0.10 * Math.sin(v.clock * 2.3), 0);
      const peek = clad ? Math.max(0.6 * v.hurt, v.sleep) * 0.12 : 0, s1 = chomp(v) * v.attack; r.joint(2, 1, 0, 0.30, 0.34, Math.sin(v.clock * 2.1 + v.seed * 6) * 0.08 + 0.30 * v.sleep + 0.2 * s1, Math.sin(v.clock * 1.5 + v.seed * 5) * 0.20 * (1 - v.sleep), Math.sin(c * 0.5) * 0.08 * v.run, 0, 0, -peek + 0.05 * s1);
      if (v.mem[0] > 0.01) { const q = v.mem[0], k = off > 0 ? Math.min(1, q * 2.5) : 1; r.joint(3, off > 0 ? 0 : 1, 0, 0.05, -0.2, off * -2.2 + 0.05 * Math.sin(c + 0.6) * v.run, off * 2 * (v.seed - 0.5), off * 1.3 * v.deathDir, 0, off * 1.9 * (1 - 0.35 * off), -off * 1.0, k * (1 + 0.12 * Math.max(0, flinch(v)))); r.joint(4, off > 0 ? 3 : 1, 0, 0.34, 0.27, -0.06, 0, 0, 0, 0, 0, off > 0 ? 1 : 1 + 0.10 * v.hurt); }
      else { r.hide(3); r.hide(4); }
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.1); r.joint(d > 0 ? 10 : 11, 2, 0.10 * d, 0.58, 0.48, x, y, 0); if (v.mem[0] > 0.01) r.joint(d > 0 ? 8 : 9, 3, 0.28 * d, 0.40, 0.12, 0.25 * Math.sin(c + d * 1.4) * v.run - 0.7 * v.attack, 0, d * (0.10 * Math.sin(v.clock * 2.2 + d) + off * 1.2)); else r.hide(d > 0 ? 8 : 9); }
      walkPegs(r, v, legs, { stride, duty: 0.58, lift: clad ? 0.07 : 0.13 });
    },
  };
}

// ------------------------------------------------------------------ woodworm
export function woodworm(): PestModel {
  const s = new Sculpt(), legs: Peg[] = [], zs = [0.20, -0.02, -0.24, -0.46]; // 1 2 3 4 body front → back, 5 drill, 6 heap, 7/8 strap ends, 9.. legs
  const peach = hex('#ffcf8f'), tan = hex('#e39a4a'), steel = hex('#8fa2bc'), dark = hex('#3a3f5e'), brown = hex('#8a4a22'), bw = spine(zs, 1, 0.5);
  s.loft({ path: (t) => [0, 0.30 + 0.05 * Math.sin(t * 3.0) - 0.07 * t, 0.36 - 1.08 * t], sec: (t) => { const q = prof([[0, 0.20], [0.08, 0.275], [0.3, 0.300], [0.6, 0.285], [0.85, 0.205], [1, 0.04]])(t) * (0.93 + 0.09 * Math.sqrt(Math.abs(Math.sin(t * Math.PI * 5)))); return [q, q * 0.98]; }, n: 12, m: 20, ts: 'lin' }, { col: peach, col2: tan, pat: PAT.stripe, a2: 0.20, uv: (p) => [p.u, p.v * 5 + 0.5], gloss: 0.7, bone: bw });
  const C: V3 = [0, 0.33, 0.30], R: V3 = [0.300, 0.285, 0.19];
  s.loft({ path: (t) => [0, 0.345, 0.30 + 0.105 * t], sec: (t) => { const q = 0.320 - 0.01 * t; return [q, q * 0.96]; }, n: 14, m: 1, ts: 'lin' }, { col: brown, col2: hex('#5e2e14'), pat: PAT.stripe, a2: 0.35, uv: (p) => [0, p.u * 18], bone: 1 }); // goggle strap
  eyePair(s, C, R, { yaw: 0.62, pitch: 0.46, r: [0.140, 0.140], iris: hex('#19a7e0'), lid: brown, slant: 0.28, bone: 1, up: 0.42, bulge: 0.075, out: 0.34 }); for (const d of [1, -1]) { const h = onHead(C, R, 0.62 * d, 0.46, 0.90); s.lens(h.p, [0.172, 0.172, 0.055], 0.34 * d, 0.42, { col: hex('#f2b233'), gloss: 0.8, bone: 1 }, 13, 2); }
  s.loft({ path: (t) => [0, 0.255, 0.43 + 0.075 * t], sec: () => [0.205, 0.195], n: 12, m: 1, ts: 'lin' }, { col: dark, col2: steel, pat: PAT.stripe, a2: 0.45, uv: (p) => [0, p.u * 12], gloss: 0.6, bone: 1 }); // the chuck
  s.loft({ path: (t) => [0, 0.255, 0.49 + 0.90 * t], sec: (t) => { const q = prof([[0, 0.185], [0.15, 0.190], [0.55, 0.115], [0.9, 0.036], [1, 0.004]])(t); return [q, q]; }, n: 10, m: 16, ts: 'lin', disp: (t, a) => 0.044 * Math.max(0, Math.cos(a - t * 17)) * Math.min(1, (1 - t) * 3) }, { col: steel, col2: dark, pat: PAT.auger, a2: 0.40, uv: (p) => [p.u, p.v * 0.80], gloss: 1, bone: 5 });
  for (const d of [1, -1]) s.loft({ path: [[0.04 * d, 0.45, 0.10], [0.13 * d, 0.50, -0.05], [0.20 * d, 0.44, -0.22]], sec: () => [0.045, 0.014], n: 5, m: 3, ts: 'lin' }, { col: brown, bone: d > 0 ? 7 : 8 });
  s.loft({ path: (t) => [0, 0.0, 0.62 - 1.6 * t], sec: (t) => { const q = prof([[0, 0.05], [0.18, 0.44], [0.5, 0.52], [0.8, 0.34], [1, 0.05]])(t); return [q, q * 0.55, 0.04]; }, n: 9, m: 7, disp: (t, a) => 0.05 * Math.sin(a * 5 + t * 11) }, { col: hex('#eab872'), col2: hex('#b87a3c'), pat: PAT.dots, a2: 0.25, uv: (p) => [p.x * 5, p.z * 5], bone: 6 });
  let b = 9; for (const [z, fz, ph] of [[0.22, 0.12, 0], [0.04, 0.0, 0.5], [-0.14, -0.10, 0]] as const) b = pegPair(s, legs, b, ph, { hip: [0.18, 0.14, z], knee: [0.34, 0.15, z + fz * 0.5], foot: [0.38, 0, z + fz], r: [0.066, 0.058, 0.054], skin: { col: tan }, sock: brown, m: 4, n: 5 });
  crown(s, [0, 0.60, 0.18], 0.130, 1); s.paint(0.04, 0.46, 0.55); const inside: PestModel['pose'] = () => {}; void inside;
  return {
    type: 'woodworm', bones: b, body: s.build(), top: 0.94, head: [1, 0, 0.60, 0.30], foot: [0.42, 0.68], dieDur: 0.24, dust: '#eab872', dust2: '#ffcf8f', half: 0.5,
    pose(r, v) {
      stand(r, v, { h: 0.28, bob: 0.04, stride: 0.66, lunge: 0.24, waddle: 0.09 }); const u = ease(v.burrow), dive = pulse(v.burrow), s1 = chomp(v); // nose down on the way, gone at 1
      if (u > 0.001) r.joint(1, 0, 0, 0.28, 0.1, 1.05 * dive + 0.15 * u, 0, 0, 0, -1.02 * u + 0.16 * dive, 0.14 * dive); const w = (v.walk / v.scale) * 9.52;
      for (let i = 1; i < 4; i++) r.joint(1 + i, i, 0, 0.26, zs[i] + 0.11, (Math.sin(w - i * 1.2) * 0.13 * v.run + 0.05) - 0.34 * dive, Math.sin(v.clock * 1.8 + i + v.seed * 6) * 0.06 - v.turn * 0.04, 0);
      const spin = v.clock * 5.5 + (v.walk / v.scale) * 2 + (v.attack * (0.5 + 0.5 * s1) + v.burrow) * v.clock * 3; r.joint(5, 1, 0, 0.255, 0.49, 0, 0, -(spin % 6.28318), 0, 0, 0.08 * v.attack * s1);
      for (const d of [1, -1]) r.joint(d > 0 ? 7 : 8, 1, 0.04 * d, 0.45, 0.10, -0.4 * v.run + 0.12 * Math.sin(v.clock * 6 + d), d * 0.1 * Math.sin(v.clock * 4.4 + d), 0);
      if (u > 0.02) { const j = 1 + 0.04 * Math.sin(v.clock * 19); r.root(6, v.x, v.y - 0.02, v.z, v.yaw + Math.sin(w * 0.6) * 0.06, v.pitch, v.roll, v.scale * ease(u * 1.4) * j, v.scale * ease(u * 1.2) * (1 + 0.09 * Math.sin(v.clock * 15))); } else r.hide(6);
      walkPegs(r, v, legs, { stride: 0.66, duty: 0.55, lift: 0.10 }); if (u > 0.6) for (const l of legs) r.hide(l.d.bone);
    },
  };
}

// ------------------------------------------------------------------ mould, the shaman
export function mold(): PestModel {
  const s = new Sculpt(); const mint = hex('#7fd8b4'), pale = hex('#d6fff0'), moss = hex('#2f8a74'), violet = hex('#7a3fc0'), amber = hex('#ffb52e'); // 1 robe, 2 head and cap, 3..5 hems, 6/7 hanging lanterns, 8 beads
  s.loft({ path: (t) => [0, 0.03 + 0.66 * t, 0.0], up: [0, 0, 1], sec: (t) => { const q = prof([[0, 0.53], [0.15, 0.55], [0.5, 0.42], [0.85, 0.30], [1, 0.22]])(t); return [q, q * 0.96]; }, n: 14, m: 6, ts: 'lin' }, { col: moss, bone: (p) => [1, 2, ss(0.40, 0.75, p.y) * 0.6] });
  for (let row = 0; row < 3; row++) { const n = [15, 13, 10][row], y = [0.24, 0.42, 0.60][row], q = [0.50, 0.42, 0.33][row]; for (let i = 0; i < n; i++) { const a = ((i + row * 0.5) / n) * 6.283, x = Math.sin(a), z = Math.cos(a); if (row === 2 && z > 0.55) continue; s.tuft([x * q, y, z * q * 0.96], [x * 0.75, -1, z * 0.75], [0.30, 0.28, 0.24][row], 0.125 - row * 0.012, [x * 0.8, 0.55, z * 0.8], { col: mint, col2: pale, bone: 3 + ((i + row) % 3) }, { flat: 0.45, bend: [x * 0.12, 0.10, z * 0.12] }); } }
  const C: V3 = [0, 0.74, 0.15], R: V3 = [0.36, 0.275, 0.33]; s.ball(C, R, { col: hex('#173f4a'), bone: 2 }, 13, 8); // a face in the shade of the cap, which is pushed back so that it can see who is coming
  eyePair(s, C, R, { yaw: 0.47, pitch: 0.16, r: [0.150, 0.165], iris: amber, lid: hex('#173f4a'), slant: 0.10, kind: PAT.lamp, bone: 2, up: 0.18, bulge: 0.045 });
  dome(s, [0, 0.80, 0.02], [0.68, 0.52, 0.66], { col: violet, col2: amber, pat: PAT.cap, gloss: 0.8, bone: 2 }, { n: 18, m: 6, cut: 0.0, tip: 0.56 }); s.film((u, v) => { const a = u * Math.PI * 2 + Math.PI, q = lerp(1, 0.40, v), lo = 0.56 * (0.5 + 0.5 * Math.cos(a)); return [Math.sin(a) * Math.cos(lo) * 0.68 * q, 0.80 + Math.sin(lo) * 0.52 - 0.02 * v, 0.02 + Math.cos(a) * Math.cos(lo) * 0.66 * q]; }, 16, 1, { col: hex('#ffd9a0'), col2: violet, pat: PAT.stripe, a2: 0.4, uv: (p) => [0, p.u * 26], bone: 2 }, true);
  s.tube([[0, 1.30, 0.02], [0.03, 1.40, 0.0], [0.10, 1.47, -0.03]], [0.055, 0.045, 0.030], { col: violet, bone: 2 }, 5, 4); s.ball([0.12, 1.49, -0.03], 0.060, { col: amber, pat: PAT.glow, bone: 2 }, 7, 5);
  for (const d of [1, -1]) { const B = d > 0 ? 6 : 7, x = 0.62 * d; s.tube([[x * 0.94, 0.86, 0.14], [x * 1.04, 0.74, 0.20], [x * 1.02, 0.62, 0.22]], [0.020, 0.018, 0.018], { col: pale, bone: B }, 4, 4); dome(s, [x * 1.02, 0.49, 0.22], [0.145, 0.15, 0.145], { col: violet, col2: amber, pat: PAT.cap, bone: B }, { n: 8, m: 3 }); s.ball([x * 1.02, 0.47, 0.22], [0.095, 0.075, 0.095], { col: amber, pat: PAT.glow, bone: B }, 8, 5); }
  crown(s, [0, 1.235, 0.02], 0.20, 2); s.paint(0.02, 0.55, 0.50);
  return {
    type: 'mold', bones: 8, body: s.build(), top: 1.62, head: [2, 0, 0.95, 0.45], foot: [0.62, 0.62], dieDur: 0.24, dust: '#d6fff0', dust2: '#7a3fc0', half: 0.55,
    pose(r, v) {
      stand(r, v, { h: 0.05, bob: 0.03, stride: 0.80, waddle: 0.12, lunge: 0.12 }); const cast = Math.max(v.heal, v.attack * 0.6), c = (v.walk / (0.80 * v.scale)) * 6.283;
      r.joint(2, 1, 0, 0.55, 0, 0.10 * Math.sin(c * 2 - 0.8) * v.run - 0.18 * cast + 0.30 * v.sleep, Math.sin(v.clock * 1.1 + v.seed * 5) * 0.16 * (1 - cast) + cast * 0.25 * Math.sin(v.clock * 5), 0.08 * Math.sin(c - 0.7) * v.run + 0.03 * Math.sin(v.clock * 1.6), 0, 0.06 * cast);
      for (let i = 0; i < 3; i++) r.joint(3 + i, 1, 0, 0.6, 0, 0.07 * Math.sin(c * 2 + i * 2.1) * v.run + 0.02 * Math.sin(v.clock * 1.9 + i * 2), 0.06 * Math.sin(c + i * 2.1) * v.run, 0.06 * Math.cos(c * 2 + i * 2.1) * v.run, 0, 0, 0, 1 + 0.05 * cast * Math.sin(v.clock * 8 + i * 2));
      for (const d of [1, -1]) r.joint(d > 0 ? 6 : 7, 2, 0.58 * d, 0.87, 0.14, 0.22 * Math.sin(v.clock * 2.6 + d + v.seed * 7) + 0.25 * Math.sin(c * 2) * v.run + v.swZ * 0, 0, d * (0.10 + 0.55 * cast) + 0.20 * Math.sin(c - 0.6) * v.run); v.glow = Math.max(v.glow, v.heal);
    },
  };
}
void INK; void IVORY; void bite; void clamp01;
