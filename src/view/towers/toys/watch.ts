/** Watchtower: four fat matchsticks, a cotton reel and a clothes-peg crossbow. 4a a lookout's nest on a giant pencil with a darning-needle rifle · 4b a tomato pincushion on a spring. */
import { circle, type Make, type V2, type V3 } from '../make';
import { cloth, felt, gloss, paint, wood } from '../paint';
import type { Build, Frame, Rig } from '../rig';
import { BEADS, M, TAU, back, boing, clamp01, droop, ease, kick, leafSheet, match, parasol, pin, pole, reel, stand, star, turned, wob } from './common';

const RED = cloth('#e8303a', 0.5), CREAM = cloth('#fff1d6', 0.5), GREEN = cloth('#3fb56a', 0.5);
/** clothes-peg crossbow pointing +Z; parts: barrel, limbs, str, arrow. Barrel axis 0.36k above the mount. */
function crossbow(b: Make, k: number, tier: number): void {
  b.cyl(M.gold, 0.2 * k, 0.14 * k, 0.16 * k); for (const s of [1, -1]) b.box(M.gold, 0.07 * k, 0.32 * k, 0.24 * k, s * 0.19 * k, 0.12 * k, 0);
  b.part('barrel', [0, 0.36 * k, 0], () => {
    const half: V2[] = [[-0.86, 0.02], [0.16, 0.01], [0.24, 0.05], [0.32, 0.01], [0.78, 0.02], [0.92, 0.1], [0.78, 0.17], [0.1, 0.2], [-0.8, 0.13]]; for (const s of [1, -1]) b.at([0, 0, 0], () => b.ext(M.pine, half.map(([x, y]) => [x * k, y * s * k] as V2), 0.27 * k, { grain: 'x', b: 0.025 }), [0, -Math.PI / 2, 0]);
    b.at([0, 0, 0.18 * k], () => b.coil(M.silver, 0.2 * k, 0.035 * k, 2, 0.2 * k, 0, -0.1 * k, 0, { seg: 8 }), [0, 0, Math.PI / 2]);
    for (let q = 0; q < tier; q++) b.part('limbs' + (q || ''), [0, (0.2 + q * 0.1) * k, (0.66 - q * 0.3) * k], () => { const W = (1.0 - q * 0.24) * k; b.tube(q ? M.gold : M.red, (t) => (0.085 - 0.07 * Math.abs(t - 0.5)) * k, [[-W, 0, -0.42 * k], [-W * 0.72, 0, -0.08 * k], [-W * 0.25, 0, 0.05 * k], [W * 0.25, 0, 0.05 * k], [W * 0.72, 0, -0.08 * k], [W, 0, -0.42 * k]], { n: 12, seg: 6 }); for (const s of [1, -1]) b.ball(M.gold, 0.075 * k, s * W, 0, -0.42 * k, { seg: 7 }); });
    b.part('str', [0, 0.2 * k, 0.24 * k], () => { for (const s of [1, -1]) b.rod(M.cream, 0.022 * k, [s * 1.0 * k, 0, 0], [0, 0.62 * k, 0], { seg: 4 }); }, [-Math.PI / 2, 0, 0]);
    b.part('arrow', [0, 0.23 * k, 0], () => { b.lathe(M.silver, [[0, -0.3 * k], [0.04 * k, -0.3 * k], [0.04 * k, 0.6 * k], [0.1 * k, 0.62 * k], [0, 0.98 * k]], 0, 0, 0, { seg: 6 }); b.ball(M.lRed, 0.14 * k, 0, -0.36 * k, 0, { seg: 9 }); }, [Math.PI / 2, 0, 0]);
    b.anchor('muzzle', 0, 0.2 * k, 0.9 * k);
  });
}
function animBow(r: Rig, f: Frame, tier: number): void {
  const load = f.shot < 0.06 ? 0 : ease((f.shot - 0.1) / Math.max(0.14, f.period * 0.55)), rec = kick(f.shot, 0.02, 0.07), a = r.j('arrow'), bl = r.j('barrel'), s = r.j('str');
  r.j('turret').ry = f.aim + f.dis * wob(f.t, 2) * 0.5; bl.rx = -f.pitch + droop(f) * 0.42 - rec * 0.2 + f.ant * 0.05; bl.z = -rec * 0.2 - f.ant * 0.07; bl.sy = 1 + rec * 0.12;
  const D = 0.62 * (load + f.ant * 0.12); s.ly = 0.04 + (load + f.ant * 0.12) * 0.96; a.z = 0.3 - D; a.s = f.shot < 0.14 ? 0.001 : back((f.shot - 0.14) / 0.16, 2.6); a.rz = (1 - clamp01((f.shot - 0.14) / 0.2)) * 5;
  for (let q = 0; q < tier; q++) { const l = r.j('limbs' + (q || '')); l.rx = boing(f.shot, 9, 9) * 0.22 * (f.shot < 1 ? 1 : 0); l.sy = 1; l.z = -0.05 * load; }
}

export const watch: Build = (b, v) => {
  if (v <= 3) {
    const H = [1.12, 1.62, 2.1][v - 1], w = [0.2, 0.21, 0.22][v - 1], R0 = [0.82, 0.86, 0.88][v - 1], y0 = stand(b, v, M.oak, M.red); const C = (i: number, t: number): V3 => { const a = (i / 4) * TAU + Math.PI / 4, r = R0 + (0.6 - R0) * t; return [Math.sin(a) * r, y0 + (H - y0) * t, Math.cos(a) * r]; };
    b.drop(1, () => { for (let i = 0; i < 4; i++) match(b, C(i, -0.03), C(i, 1 + 0.42 / H), w, TAU / 8 + (i * TAU) / 4); });
    b.drop(2, () => { for (let k = 0; k < v; k++) for (let i = 0; i < 4; i++) { const t0 = 0.1 + (k * 0.86) / v, t1 = t0 + 0.68 / v, j = (i + 1) % 4, q = (p: V3): V3 => [p[0] * 1.08, p[1], p[2] * 1.08], up = (i + k) % 2; b.stick(k % 2 ? M.cream : M.birch, 0.15, q(C(i, up ? t0 : t1)), q(C(j, up ? t1 : t0)), { d: 0.07, roll: i % 2 ? 0 : Math.PI / 2 }); } });
    b.at([0, H, 0], () => b.drop(3, () => { // deck
      b.lathe(M.oak, [[0, -0.02], [0.78, -0.02], [0.88, 0.06], [0.88, 0.19], [0, 0.19]], 0, 0, 0, { b: 0.025 }); b.torus(M.red, 0.89, 0.045, 0, 0.12, 0, { seg: 20 });
      if (v >= 2) { const P: V3[] = []; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; b.box(M.pine, 0.1, 0.42, 0.1, Math.sin(a) * 0.8, 0.17, Math.cos(a) * 0.8); P.push([Math.sin(a) * 0.8, 0.56, Math.cos(a) * 0.8]); } b.tube(M.red, 0.05, P, { closed: true, n: 16, seg: 5 }); }
    }));
    const top = H + 0.19, rh = [0.34, 0.36, 0.38][v - 1]; b.at([0, top, 0], () => b.drop(4, () => b.part('spool', [0, 0, 0], () => reel(b, 0, 0.46, rh, v === 3 ? M.lRed : M.red, M.pine))));
    if (v >= 2) b.at([0, top - 0.1, 0], () => b.drop(4, () => pole(b, v === 3 ? CREAM : RED, [-0.62, 0, -0.62], v === 3 ? 1.5 : 1.25, 0.85, 0.44, v === 3)));
    if (v === 3) { b.at([0.74, H + 0.05, 0.62], () => b.drop(4, () => { b.tube(M.gold, 0.035, [[-0.12, 0.1, -0.1], [0.05, 0.16, 0.05], [0.16, 0.02, 0.14]], { n: 5 }); b.at([0.16, -0.36, 0.14], () => { b.facets(M.gold, 4, [[0.14, 0.3], [0.03, 0.4]]); b.box(M.bulb, 0.2, 0.26, 0.2, 0, 0.04, 0, { edge: false }); b.box(M.gold, 0.26, 0.05, 0.26); b.anchor('lamp', 0, 0.1, 0); }, [0, 0.4, 0]); })); b.light = { anchor: 'lamp', color: '#ffc470', intensity: 6, radius: 6, night: 1 }; }
    b.at([0, top + rh, 0], () => b.drop(5, () => b.part('turret', [0, 0, 0], () => { crossbow(b, [1.2, 1.32, 1.42][v - 1], v === 1 ? 1 : 2); if (v === 3) { b.rod(M.pine, 0.06, [0, 0.12, -0.46], [0, 1.95, -0.62], { seg: 6 }); b.part('sun', [0, 1.92, -0.62], () => parasol(b, 0, 1.24, RED, CREAM, 8, 0.52), [-0.1, 0, 0]); } })));
    return (r, f) => { animBow(r, f, v === 1 ? 1 : 2); r.j('spool').ry = f.aim * 0.5 - f.spin * 0.35 * +(v > 1); const p = r.j('sun'); p.ry = f.spin * 0.7; p.y = -kick(f.shot, 0.03, 0.1) * 0.07; p.sy = 1 - kick(f.shot, 0.03, 0.1) * 0.12 - droop(f) * 0.25; };
  }
  if (v === 4) { // ---- Marksman's nest
    const y0 = stand(b, 4, M.moss, M.yellow), H = 2.75, KT = 1.22; void y0;
    b.drop(1, () => { b.facets(M.yellow, 6, [[0.4, 0.38], [0.4, H - 0.1]], 0, 0, 0); b.lathe(M.lPink, [[0, 0.3], [0.56, 0.3], [0.6, 0.6], [0.5, 0.74], [0.4, 0.76]], 0, 0, 0, { b: 0.03 }); b.lathe(M.silver, [[0.44, 0.74], [0.47, 0.8], [0.44, 0.87], [0.47, 0.94], [0.41, 1.0]], 0, 0, 0); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; b.stick(M.oak, 0.13, [Math.sin(a) * 0.92, 0.36, Math.cos(a) * 0.92], [Math.sin(a) * 0.3, 1.7, Math.cos(a) * 0.3], { d: 0.13, roll: a }); } });
    b.drop(2, () => { for (let i = 0; i < 6; i++) { const y = 1.15 + i * 0.32, a = i * 1.05 + 0.3; b.at([Math.sin(a) * 0.36, y, Math.cos(a) * 0.36], () => b.box(M.oak, 0.46, 0.08, 0.16, 0, 0, 0.08), [0, a, 0]); } });
    b.at([0, H - 0.12, 0], () => b.drop(3, () => { // woven nest
      const T = wood('#d29a56'), T2 = wood('#b87a40'); b.lathe(T2, turned([[0, 0], [0.6, 0.02], [0.98, 0.2], [1.16, 0.46]], 2), 0, 0, 0, { edge: false }); for (let k = 0; k < 3; k++) { const pts: V3[] = [], n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = 0.92 + k * 0.12 + (((i + k) % 2) - 0.5) * 0.09; pts.push([Math.sin(a) * q, 0.22 + k * 0.19 + ((i + k) % 2) * 0.06, Math.cos(a) * q]); } b.tube(k % 2 ? T2 : T, 0.135, pts, { closed: true, n: 28, seg: 6 }); }
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.5; b.at([Math.sin(a) * 1.18, 0.55, Math.cos(a) * 1.18], () => leafSheet(b, i % 2 ? GREEN : cloth('#7fd068', 0.6), 0.62, 0.4, 0.25), [-0.35, a + 0.4, 0]); }
    }));
    b.at([0, H + 0.2, 0], () => b.drop(4, () => { b.cyl(M.pine, 0.34, 0.26, 0.5); b.at([0, 0, 0], () => b.part('turret', [0, 0.5, 0], () => {
      b.cyl(M.gold, 0.26, 0.2, 0.14); for (const s of [1, -1]) b.box(M.gold, 0.08, 0.5, 0.3, s * 0.2, 0.08, 0, { taperZ: 0.6 });
      b.part('barrel', [0, 0.52, 0], () => {
        b.box(wood('#a5613a'), 0.26, 0.24, 1.5, 0, -0.16, -0.1, { b: 0.05, taperZ: 0.92 }); b.at([0, -0.06, -0.96], () => b.ext(wood('#a5613a'), [[-0.42, -0.3], [-0.06, -0.12], [0.2, -0.1], [0.2, 0.12], [-0.36, 0.14]], 0.22, { grain: 'x', b: 0.03 }), [0, -Math.PI / 2, 0]);
        b.part('needle', [0, 0.14, 0], () => b.at([0, 0, 0], () => { b.lathe(M.silver, [[0, -0.9], [0.07, -0.88], [0.09, -0.6], [0.075, 0.6], [0.05, 1.35], [0, 2.15]], 0, 0, 0, { seg: 7 }); b.box(M.black, 0.2, 0.3, 0.03, 0, -0.82, 0, { edge: false }); }, [Math.PI / 2, 0, 0])); for (const z of [-0.4, 0.45]) b.at([0, 0.1, z], () => b.torus(M.gold, 0.15, 0.05, 0, 0, 0, { seg: 10 }), [Math.PI / 2, 0, 0]);
        b.part('limbs', [0, 0.02, 0.66], () => { b.tube(M.green, (t) => 0.1 - 0.09 * Math.abs(t - 0.5), [[-1.15, 0, -0.45], [-0.8, 0, -0.08], [-0.28, 0, 0.07], [0.28, 0, 0.07], [0.8, 0, -0.08], [1.15, 0, -0.45]], { n: 12, seg: 6 }); for (const s of [1, -1]) b.ball(M.gold, 0.09, s * 1.15, 0, -0.45, { seg: 7 }); }); b.part('str', [0, 0.05, 0.21], () => { for (const s of [1, -1]) b.rod(M.cream, 0.024, [s * 1.15, 0, 0], [0, 0.85, 0], { seg: 4 }); }, [-Math.PI / 2, 0, 0]);
        b.at([0, 0.46, -0.72], () => { b.lathe(M.gold, [[0, 0], [0.12, 0], [0.12, 0.1], [0.095, 0.12], [0.095, 0.5], [0.13, 0.54], [0.13, 0.62], [0.13, 1.0], [0.19, 1.06], [0.19, 1.2], [0.15, 1.2], [0.15, 1.1], [0, 1.1]], 0, 0, 0, { seg: 10 }); b.lathe(M.red, [[0.125, 0.16], [0.125, 0.48]], 0, 0, 0, { seg: 10 }); }, [Math.PI / 2, 0, 0]); for (const z of [-0.4, 0.15]) b.box(M.gold, 0.07, 0.3, 0.1, 0, 0.1, z); b.anchor('eye', 0, 0.46, 0.5); b.anchor('muzzle', 0, 0.14, 2.0);
      });
      b.rod(M.pine, 0.05, [-0.5, 0, -0.6], [-0.56, 1.55, -0.7], { seg: 6 }); b.rod(M.pine, 0.05, [0.5, 0, -0.6], [0.56, 1.55, -0.7], { seg: 6 });
      b.part('hood', [0, 1.5, -0.66], () => { b.sheet(GREEN, 8, 4, (u, w) => { const x = (u - 0.5) * 2; return [x * 0.92, 0.32 * (1 - x * x) - w * 0.16 * (1 - x * x * 0.3) - Math.abs(x) ** 3 * 0.34 - Math.max(0, w - 0.8) * 0.5, -0.4 + w * 1.35]; }, { fl: (_u, w) => w * 0.1, len: [2, 1.4] }); b.at([0.0, 0.32, -0.36], () => leafSheet(b, cloth('#8fe070', 0.6), 0.6, 0.34, 0.9), [-0.9, Math.PI - 0.4, 0]); });
    }), undefined, KT); }));
    b.at([-0.85, H + 0.1, -0.62], () => b.drop(4, () => pole(b, CREAM, [0, 0, 0], 2.5, 1.0, 0.54, true)));
    return (r, f, fx) => { void fx; const load = f.shot < 0.08 ? 0 : ease((f.shot - 0.25) / Math.max(0.25, f.period * 0.6)), k = kick(f.shot, 0.025, 0.14), bl = r.j('barrel'), n = r.j('needle'); r.j('turret').ry = f.aim + f.dis * wob(f.t, 2) * 0.3; bl.rx = -f.pitch + droop(f) * 0.32 - k * 0.24 + f.ant * 0.03 * Math.sin(f.t * 50) * 0; bl.z = -k * 0.42 - f.ant * 0.1; r.j('str').ly = 0.04 + load * 0.96; r.j('limbs').rx = f.shot < 0.8 ? boing(f.shot, 7, 8) * 0.26 : 0; n.z = 0.42 - load * 0.6; n.s = f.shot < 0.35 ? 0.001 : back((f.shot - 0.35) / 0.25, 2.2); const h = r.j('hood'); h.rx = -k * 0.25 + 0.03 * Math.sin(f.t * 1.3) + droop(f) * 0.3; h.sy = 1 - k * 0.15; };
  }
  // ---- Pincushion
  stand(b, 5, M.red, M.pine); b.at([0, 0.43, 0], () => b.drop(1, () => reel(b, 0, 0.86, 0.95, M.lGreen, M.pine, 0.78)));
  b.at([0, 1.36, 0], () => b.drop(2, () => b.part('spring', [0, 0, 0], () => b.coil(M.gold, (t) => 0.42 + 0.1 * Math.sin(t * Math.PI), 0.07, 3, 0.62, 0, 0, 0, { seg: 9 }))));
  const R = 1.14, sq = 0.8; b.at([0, 1.92, 0], () => b.drop(3, () => b.part('cushion', [0, 0, 0], () => {
    b.lathe(M.gold, [[0, 0], [0.62, 0], [0.8, 0.14], [0.74, 0.22]], 0, 0, 0); b.at([0, R * sq + 0.02, 0], () => {
      const p: [number, number][] = []; for (let i = 0; i <= 9; i++) { const t = i / 9, a = Math.PI * (1 - t); p.push([Math.sin(a) * R, Math.cos(a) * R * sq]); } p[0][0] = p[9][0] = 0; b.lathe(paint('#ee2f3c', 0.2), p, 0, 0, 0, { seg: 40, lobes: 8, lobe: 0.14, edge: false });
      for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, pts: V3[] = []; for (let k = 0; k <= 5; k++) { const q = Math.PI * (0.82 - 0.66 * (k / 5)), rr = Math.sin(q) * R * 0.925 + 0.015; pts.push([Math.sin(a) * rr, Math.cos(q) * R * sq, Math.cos(a) * rr]); } b.tube(M.crimson, 0.035, pts, { raw: true, seg: 4 }); }
      b.at([0, R * sq - 0.08, 0], () => { b.sheet(felt('#3fae5a'), 20, 2, (u, w) => { const a = u * TAU, q = w * (0.34 + 0.44 * Math.pow(Math.abs(Math.cos(a * 2.5)), 1.4)); return [Math.sin(a) * q, 0.1 - 0.34 * q * q, Math.cos(a) * q]; }, { two: false, len: [2, 0.6] }); b.tube(felt('#2f8a48'), (t) => 0.1 - 0.04 * t, [[0, 0.02, 0], [0.03, 0.22, 0.02], [0.16, 0.36, 0.06]], { n: 4 }); });
      b.part('pins', [0, 0, 0], () => { let n = 0; for (const [ring, el, off] of [[9, 0.12, 0], [9, 0.55, 0.5], [5, 0.98, 0.2]] as const) for (let i = 0; i < ring; i++) { const a = ((i + off) / ring) * TAU, l = b.rng.range(0.5, 0.72), d: V3 = [Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)]; pin(b, [d[0] * 0.8, d[1] * 0.62, d[2] * 0.8], [d[0] * (R + l), d[1] * (R * sq + l), d[2] * (R + l)], BEADS[n++ % 6], 0.034, 0.13); } });
    });
  })));
  b.anchor('muzzle', 0, 2.9, 0); void star; void circle; void gloss;
  return (r, f) => { const k = kick(f.shot, 0.03, 0.1), c = r.j('cushion'), p = r.j('pins'), s = r.j('spring'), sp = f.shot < 1.2 ? boing(f.shot, 5, 3.6) : 0, h = -0.16 * f.ant - 0.22 * sp * 0.6 + 0.02 * Math.sin(f.t * 1.7) - droop(f) * 0.26; c.y = h; s.sy = 1 + h / 0.62; s.s = 1; c.ry = f.aim * 0.4 + f.spin * 0.12; c.sy = 1 - 0.12 * f.ant - 0.16 * k + 0.05 * sp; c.rz = 0.05 * Math.sin(f.t * 1.1) + 0.1 * sp; p.s = f.shot < 0.06 ? 1 + 0.5 * (f.shot / 0.06) : 0.62 + 0.38 * back((f.shot - 0.12) / Math.max(0.2, f.period * 0.5), 2.4); };
};
