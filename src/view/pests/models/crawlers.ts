/** Hard little walkers: silverfish, carpet beetle, ant, earwig, weevil and the stag beetle. */
import { lerp } from '@/core/math';
import { bite, ease, feel, fract, stand, walkLegs } from '../anim';
import { Leg } from '../rig';
import { hex, mixc, PAT, prof, Sculpt, ss, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { eyes, legPair, spine } from './parts';

/** One wing case: u 0 suture → 1 rim, v 0 front → 1 tail. */
export function elytron(s: Sculpt, sd: number, o: { c: V3; r: V3; cut: number; bone: number; skin: Skin; inner?: Skin; nu?: number; nv?: number; th?: number; pow?: number; gap?: number; down?: number; prof?: (v: number) => number }): void {
  s.sheet((u, v) => {
    const t = o.cut + (1 - o.cut) * v, a = u * Math.PI * 0.5 * (o.down ?? 1.12); const r = o.prof ? o.prof(v) : Math.pow(Math.max(0, Math.sin(Math.PI * t)), o.pow ?? 0.8);
    return [o.c[0] + sd * ((o.gap ?? 0.006) + o.r[0] * r * Math.sin(a)), o.c[1] + o.r[1] * Math.pow(r, 0.9) * Math.cos(a), o.c[2] + o.r[2] * Math.cos(Math.PI * t)];
  }, o.nu ?? 9, o.nv ?? 14, (u, v) => (o.th ?? 0.03) * (0.35 + 0.65 * Math.min(1, 4 * Math.min(v + 0.1, 1 - v))) * (0.6 + 0.4 * (1 - u)), { ...o.skin, bone: o.bone }, sd < 0, o.inner && { ...o.inner, bone: o.bone });
}

export function silverfish(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const zs = [0.50, 0.26, 0.08, -0.12, -0.32, -0.52], first = 1; // bones 1..6 spine
  const w = prof([[0, 0.02], [0.05, 0.115], [0.16, 0.165], [0.32, 0.20], [0.5, 0.18], [0.75, 0.115], [0.93, 0.05], [1, 0.02]]); const Z = (t: number): number => 0.52 - 1.08 * t;
  const hi = hex('#f4f1e6'), lo = hex('#3d4a58'); const bone = spine(zs, first, 0.5); // bright back for dirt and stone, slate flanks for snow
  s.loft({ path: (t) => [0, 0.165 - 0.05 * t * t, Z(t)], sec: (t) => { const seg = fract(t * 11), k = t > 0.13 ? 1 + 0.11 * (seg - 0.5) : 1; return [w(t) * k, w(t) * 0.74 * k, w(t) * 0.45]; }, n: 14, m: 44, ts: 'lin' },
    { col: (p) => mixc(mixc(lo, hi, ss(0.12, 0.25, p.y + 0.02 * Math.cos(p.x * 9))), hex('#36424e'), 0.62 * ss(0.75, 0.98, fract(p.v * 11)) * (p.v > 0.13 ? 1 : 0)), rough: 0.26, metal: 0.70, irid: 0.22, pat: PAT.scales, bone });
  // pearly head shield
  s.ball([0, 0.165, 0.475], [0.108, 0.082, 0.085], { col: hex('#dcdcd2'), rough: 0.35, metal: 0.4, pat: PAT.scales, bone: first }, 12, 8);
  eyes(s, [0.082, 0.185, 0.508], 0.034, first);
  const pale: Skin = { col: hex('#b27f42'), rough: 0.5 };
  for (const d of [1, -1]) { // whip feelers: bones 7,8
    const b = d > 0 ? 7 : 8; s.tube([[0.045 * d, 0.19, 0.54], [0.12 * d, 0.27, 0.68], [0.24 * d, 0.27, 0.86], [0.38 * d, 0.20, 1.0]], [0.017, 0.013, 0.010, 0.005], { ...pale, bone: b }, 5, 9);
    s.tube([[0.04 * d, 0.10, -0.54], [0.12 * d, 0.13, -0.70], [0.25 * d, 0.13, -0.86], [0.36 * d, 0.09, -0.96]], [0.017, 0.013, 0.010, 0.005], { ...pale, bone: 6 }, 5, 8);
  }
  s.tube([[0, 0.11, -0.54], [0, 0.15, -0.74], [0, 0.16, -0.92], [0, 0.11, -1.10]], [0.018, 0.014, 0.011, 0.005], { ...pale, bone: 6 }, 5, 8);
  let b = 9; for (const [z, x, f, ph] of [[0.34, 0.13, 0.10, 0], [0.22, 0.155, 0.0, 0.5], [0.08, 0.15, -0.14, 0]] as const) b = legPair(s, legs, b, ph, { hip: [x, 0.11, z], knee: [x + 0.10, 0.13, z + f * 0.5], foot: [x + 0.17, 0, z + f], r: [0.034, 0.024, 0.014, 0.012], femur: pale, tibia: pale, n: 5, m: 4 });
  s.bakeAO(0.9);
  return {
    type: 'silverfish', bones: b, body: s.build(), top: 0.62, foot: [0.27, 0.6], dieDur: 0.85, dust: '#e6e6dc', dust2: '#a9b2b8', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.14, back: 0.06, bob: 0.02, stride: 0.55, lunge: 0.1 });
      const p = v.walk / v.scale * 6.4, live = v.death >= 0 ? Math.max(0, 1 - v.death * 1.6) : 1, a = (0.05 + 0.20 * v.run) * live;
      for (let i = 1; i < 6; i++) { const k = i / 5, z = zs[i]; r.joint(first + i, first + i - 1, 0, 0.14, z, -0.03, Math.sin(p - i * 1.05) * a * (0.6 + k) + v.turn * 0.05 + Math.sin(v.clock * 1.3 + i) * 0.03 * live, 0); }
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.3); r.joint(d > 0 ? 7 : 8, 1, 0.045 * d, 0.19, 0.54, x, y, 0); }
      walkLegs(r, v, legs, { stride: 0.55, duty: 0.55, lift: 0.07 }, 1);
    },
  };
}

export function beetle(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const dark = hex('#2a1712'), red = hex('#7c3017');
  // bones: 1 body, 2 head, 3/4 elytra, 5/6 antennae, 7.. legs
  s.ball([0, 0.27, -0.10], [0.385, 0.20, 0.47], { col: dark, rough: 0.45, bone: 1 }, 14, 9);
  const shell: Skin = { col: dark, pat: PAT.mosaic }, under: Skin = { col: hex('#3a1c12'), rough: 0.6 };
  for (const d of [1, -1]) elytron(s, d, { c: [0, 0.255, -0.10], r: [0.445, 0.415, 0.53], cut: 0.235, bone: d > 0 ? 3 : 4, skin: shell, inner: under, th: 0.045, nu: 10, nv: 15, pow: 0.72 });
  // collar
  s.loft({ path: (t) => [0, 0.29 - 0.10 * t * t, 0.27 + 0.20 * t], sec: (t) => { const q = Math.sqrt(Math.max(0, 1 - Math.pow(t, 3))) * (t < 0.12 ? 0.75 + t * 2.1 : 1); return [lerp(0.375, 0.26, t) * q, lerp(0.30, 0.17, t) * q, 0.15 * q]; }, n: 18, m: 9 },
    { col: (p) => (Math.abs(p.x) > 0.21 + 0.03 * Math.sin(p.z * 40) ? hex('#e8c88e') : Math.abs(p.x) < 0.05 && p.z < 0.40 ? hex('#c55a18') : dark), rough: 0.5, pat: PAT.jewel, bone: 1 });
  s.ball([0, 0.215, 0.455], [0.155, 0.125, 0.115], { col: hex('#2d1610'), rough: 0.35, pat: PAT.lacquer, bone: 2 }, 12, 8);
  eyes(s, [0.115, 0.255, 0.505], 0.055, 2);
  for (const d of [1, -1]) {
    const b = d > 0 ? 5 : 6; s.tube([[0.07 * d, 0.27, 0.53], [0.15 * d, 0.33, 0.62], [0.235 * d, 0.355, 0.66]], [0.018, 0.015, 0.016], { col: red, rough: 0.45, bone: b }, 5, 5);
    s.limb([0.235 * d, 0.355, 0.66], [0.315 * d, 0.36, 0.665], 0.03, 0.046, { col: hex('#e07a22'), rough: 0.5, fuzz: 0.4, bone: b }, { n: 7, m: 6 });
    s.tube([[0.055 * d, 0.16, 0.54], [0.06 * d, 0.135, 0.60], [0.015 * d, 0.13, 0.625]], [0.028, 0.02, 0.008], { col: hex('#150a08'), rough: 0.25, pat: PAT.lacquer, bone: 2 }, 5, 4);
  }
  const F: Skin = { col: red, rough: 0.35, pat: PAT.band }, T: Skin = { col: hex('#a24a1e'), rough: 0.4 }; let b = 7;
  for (const [z, kz, fz, ph] of [[0.22, 0.14, 0.24, 0], [0.02, 0.02, -0.02, 0.5], [-0.20, -0.12, -0.28, 0]] as const) b = legPair(s, legs, b, ph, { hip: [0.24, 0.17, z], knee: [0.47, 0.22, z + kz], foot: [0.58, 0, z + fz], r: [0.062, 0.046, 0.03, 0.026], femur: F, tibia: T, claw: 0.055 });
  s.bakeAO(1);
  return {
    type: 'beetle', bones: b, body: s.build(), top: 0.95, foot: [0.5, 0.58], dieDur: 0.95, dust: '#c98a4a', dust2: '#3a2018', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.24, back: 0.40, bob: 0.03, stride: 0.72 });
      const m = bite(v); r.joint(2, 1, 0, 0.22, 0.40, 0.10 + Math.sin(v.clock * 1.7 + v.seed * 6) * 0.06 - 0.1 * v.attack + 0.3 * v.sleep, Math.sin(v.clock * 1.1 + v.seed * 4) * 0.10, 0, 0, 0, 0.02 * m * v.attack);
      // wing cases lift a little when it is hit and pop open when it dies
      const open = v.death >= 0 ? 0.55 * ease(v.death / 0.35) : v.hit * v.hit * 0.22 + v.heal * 0.05; for (const d of [1, -1]) r.joint(d > 0 ? 3 : 4, 1, 0.03 * d, 0.48, 0.28, -open * 0.45, d * open * 0.75, -d * open * 0.25);
      for (const d of [1, -1]) { const [x, y] = feel(v, d); r.joint(d > 0 ? 5 : 6, 2, 0.07 * d, 0.27, 0.53, x, y, 0); }
      walkLegs(r, v, legs, { stride: 0.72, duty: 0.55, lift: 0.12 });
    },
  };
}

export function ant(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const mah = hex('#c4481c'), dk = hex('#1a0d0c'), gold = hex('#eeb04a');
  const lac: Skin = { col: mah, rough: 0.28, pat: PAT.lacquer };
  // bones: 1 thorax, 2 head, 3 gaster, 4/5 antenna base, 6/7 antenna tips, 8/9 mandibles, 10 cargo leaf, 11 cargo sugar, 12 cargo sequin, 13.. legs
  const tw = prof([[0, 0.02], [0.12, 0.085], [0.32, 0.118], [0.55, 0.085], [0.75, 0.085], [0.93, 0.05], [1, 0.03]]), gw = prof([[0, 0.0], [0.05, 0.08], [0.25, 0.185], [0.5, 0.21], [0.78, 0.14], [0.95, 0.05], [1, 0]]), hw = prof([[0, 0.02], [0.12, 0.12], [0.4, 0.175], [0.7, 0.155], [0.92, 0.09], [1, 0.03]]);
  s.loft({ path: (t) => [0, 0.30 + 0.05 * Math.sin(t * 5) - 0.03 * t, 0.24 - 0.42 * t], sec: (t) => { const r = tw(t); return [r, r * 1.05]; }, n: 12, m: 14, ts: 'lin' }, { ...lac, bone: 1 });
  s.ball([0, 0.29, -0.215], [0.045, 0.085, 0.035], { ...lac, bone: 1 }, 8, 6);
  s.loft({ path: (t) => [0, 0.335 - 0.05 * t, -0.23 - 0.50 * t], sec: (t) => { const r = gw(t), k = 1 + 0.05 * (fract(t * 4.2) - 0.5); return [r * k, r * 0.95 * k]; }, n: 16, m: 20 },
    { col: (p) => { const b = fract(p.v * 4.2); return mixc(mixc(dk, hex('#3b1410'), ss(0.0, 0.4, b)), gold, 0.95 * ss(0.56, 0.70, b) * (p.v < 0.9 ? 1 : 0)); }, rough: 0.2, pat: PAT.lacquer, bone: 3 });
  s.loft({ path: (t) => [0, 0.355 - 0.03 * t, 0.20 + 0.36 * t], sec: (t) => { const r = hw(t); return [r, r * 0.78]; }, n: 14, m: 12, e: 2.3 }, { col: (p) => mixc(mah, hex('#8e2c12'), ss(0.33, 0.44, p.y)), rough: 0.26, pat: PAT.lacquer, bone: 2 });
  eyes(s, [0.145, 0.395, 0.40], [0.042, 0.052, 0.058], 2);
  for (const d of [1, -1]) {
    const a = d > 0 ? 4 : 5; s.tube([[0.065 * d, 0.41, 0.49], [0.17 * d, 0.55, 0.56], [0.24 * d, 0.62, 0.60]], [0.021, 0.017, 0.018], { col: mah, rough: 0.35, bone: a }, 5, 5);
    s.tube([[0.24 * d, 0.62, 0.60], [0.26 * d, 0.55, 0.74], [0.25 * d, 0.44, 0.86]], [0.018, 0.022, 0.030], { col: hex('#4a1810'), rough: 0.45, bone: a + 2 }, 5, 6);
    const M = d > 0 ? 8 : 9; s.tube([[0.075 * d, 0.30, 0.52], [0.135 * d, 0.275, 0.60], [0.115 * d, 0.265, 0.69], [0.02 * d, 0.262, 0.73]], [0.036, 0.034, 0.026, 0.008], { col: dk, rough: 0.2, pat: PAT.lacquer, bone: M }, 6, 8, 0.6);
  }
  // stolen goods
  s.sheet((u, v) => { const w = Math.sin(Math.PI * Math.pow(v, 0.8)) * 0.17; const x = (u * 2 - 1) * w; return [x, 0.60 + v * 0.34, 0.42 - v * 0.24 + Math.abs(x) * 0.5]; }, 6, 8, 0.016, { col: (p) => mixc(hex('#6f9a35'), hex('#c7d66a'), Math.exp(-Math.pow(p.x * 40, 2)) + 0.25 * (Math.abs(fract(p.v * 6 + Math.abs(p.x) * 5) - 0.5) < 0.08 ? 1 : 0)), rough: 0.55, bone: 10 });
  s.loft({ path: (t) => [0, 0.60 + 0.24 * t, 0.50], sec: (t) => { const k = Math.min(1, Math.min(t, 1 - t) * 14 + 0.72); return [0.115 * k, 0.105 * k]; }, e: 7, n: 16, m: 7, ts: 'lin' }, { col: hex('#f6efe2'), rough: 0.6, pat: PAT.soil, bone: 11 });
  s.loft({ path: (t) => [0, 0.70, 0.47 + 0.03 * t], sec: () => [0.135, 0.135], n: 18, m: 3 }, { col: hex('#d13a5e'), rough: 0.18, metal: 0.9, irid: 0.6, pat: PAT.metal, bone: 12 });
  const F: Skin = { col: hex('#5c1a0f'), rough: 0.3, pat: PAT.band }, T: Skin = { col: hex('#3a120c'), rough: 0.35 }; let b = 13;
  for (const [z, kx, kz, fx, fz, ph] of [[0.14, 0.31, 0.24, 0.45, 0.42, 0], [0.04, 0.35, 0.0, 0.52, -0.04, 0.5], [-0.06, 0.32, -0.22, 0.47, -0.46, 0]] as const) b = legPair(s, legs, b, ph, { hip: [0.075, 0.27, z], knee: [kx, 0.40, z + kz * 0.7], foot: [fx, 0, fz], r: [0.042, 0.030, 0.020, 0.018], femur: F, tibia: T, claw: 0.05, m: 7 });
  s.bakeAO(0.9);
  return {
    type: 'ant', bones: b, body: s.build(), top: 0.95, foot: [0.32, 0.55], dieDur: 0.9, dust: '#8a3a20', dust2: '#c98b34', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.30, back: 0.12, bob: 0.03, stride: 0.95 });
      const c = v.walk / (0.95 * v.scale) * 6.283, carry = v.seed > 0.62 && v.death < 0; // one in three is hauling something
      r.joint(2, 1, 0, 0.33, 0.22, (carry ? -0.30 : 0.0) + Math.sin(c * 2) * 0.05 * v.run + 0.35 * v.sleep, Math.sin(v.clock * 1.4 + v.seed * 5) * 0.16 * (carry ? 0.3 : 1), 0);
      r.joint(3, 1, 0, 0.30, -0.22, 0.10 + Math.sin(c * 2 + 1) * 0.06 * v.run - 0.35 * v.attack, Math.sin(c) * 0.10 * v.run, 0);
      const m = carry ? 0.55 : bite(v); for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.4); r.joint(d > 0 ? 4 : 5, 2, 0.065 * d, 0.41, 0.49, x, y, 0); r.joint(d > 0 ? 6 : 7, d > 0 ? 4 : 5, 0.24 * d, 0.62, 0.60, Math.sin(v.clock * 6.3 + d + v.seed * 9) * 0.22, 0, 0); r.joint(d > 0 ? 8 : 9, 2, 0.07 * d, 0.29, 0.52, 0, d * m * 0.55, 0); }
      const what = Math.floor(v.seed * 97) % 3; for (let i = 0; i < 3; i++) { if (carry && what === i) r.joint(10 + i, 2, 0, 0.45, 0.50, Math.sin(c * 2 + 0.7) * 0.07 * v.run, 0, Math.sin(c) * 0.10 * v.run); else r.hide(10 + i); }
      walkLegs(r, v, legs, { stride: 0.95, duty: 0.55, lift: 0.12 });
    },
  };
}
