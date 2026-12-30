/** Watchtower: matchsticks, a cotton reel and a clothes-peg ballista. 4a: crow's nest with a darning-needle gun and spyglass. 4b: velvet pincushion. */
import { star, turned, type Mod, type V2, type V3 } from '../mod';
import type { Build } from '../rig';
import { M, cloth, felt, leaf, wound, type Surf } from '../surf';
import { TAU, bulb, button, clamp01, ease, kick, lash, lath, match, pal, pennant, pin, reel, wob } from '../parts';

/** Four splayed match legs with crossed laths; red heads poke out above the deck. */
function legs(b: Mod, H: number, R0: number, R1: number, tiers: number, w = 0.15): void {
  const C = (i: number, t: number): V3 => { const a = (i / 4) * TAU + Math.PI / 4, r = R0 + (R1 - R0) * t; return [Math.sin(a) * r, H * t, Math.cos(a) * r]; };
  b.drop(0, () => { for (let i = 0; i < 4; i++) match(b, C(i, 0), C(i, 1 + 0.36 / H), w, b.rng.range(-0.2, 0.2)); });
  b.drop(1, () => {
    for (let k = 0; k < tiers; k++) for (let i = 0; i < 4; i++) {
      const t0 = 0.08 + (k * 0.86) / tiers, t1 = t0 + 0.7 / tiers, j = (i + 1) % 4, o = 1.06, q = (p: V3): V3 => [p[0] * o, p[1], p[2] * o], roll = (i % 2 ? 0 : Math.PI / 2);
      lath(b, q(C(i, t0)), q(C(j, t1)), 0.09, 0.045, M.birch, roll); lath(b, q(C(j, t0)), q(C(i, t1)), 0.09, 0.045, M.birch, roll);
      const c = C(i, t0), d = C(i, t0 + 0.1), ax: V3 = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; lash(b, M.windRed, C(i, t0), ax, w * 0.8, 0.15); lash(b, M.windRed, C(i, t1), ax, w * 0.8, 0.15);
    }
  }, 1.6);
}
/** lollipop-stick deck */
function deck(b: Mod, y: number, r: number, n: number, o: number): void {
  b.at([0, y, 0], () => b.drop(o, () => {
    for (const s of [-1, 1]) b.stick(M.match, 0.12, [-r * 0.98, 0.0, s * r * 0.55], [r * 0.98, 0.0, s * r * 0.55]);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) - 0.5, x = u * 2 * r * 0.84, l = r * 2.02 * (1 - 0.14 * Math.abs(u)) + b.rng.range(-0.05, 0.05), w = (r * 1.68) / (n - 1) - 0.025;
      b.at([x, 0.06, b.rng.range(-0.03, 0.03)], () => { b.box(M.birch, w, 0.06, l - w, 0, 0, 0, { b: 0.014, grain: 'z' }); for (const s of [1, -1]) b.cyl(M.birch, w / 2, w / 2, 0.06, 0, 0, (s * (l - w)) / 2, { seg: 12, b: 0.014 }); }, [0, b.rng.range(-0.03, 0.03), 0]);
    }
  }));
}
/** pins and a sagging thread as a railing */
function railing(b: Mod, y: number, r: number, n: number, h = 0.36): void {
  const P: V3[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + TAU / n / 2, p: V3 = [Math.sin(a) * r, y, Math.cos(a) * r]; pin(b, p, [p[0] * 1.03, y + h, p[2] * 1.03], pal.head[i % 2 ? 1 : 0], 0.022, 0.06); P.push([p[0] * 1.02, y + h * 0.78, p[2] * 1.02], [Math.sin(a + TAU / n / 2) * r * 0.98, y + h * 0.6, Math.cos(a + TAU / n / 2) * r * 0.98]); }
  b.tube(M.thRed, 0.018, P, { closed: true, n: n * 6, seg: 5 });
}
/** clothes-peg ballista pointing +Z; parts: barrel, str, arrow. Barrel axis sits 0.27k above the mount. */
function peg(b: Mod, k: number, bows: number): void {
  b.cyl(M.brass, 0.15 * k, 0.11 * k, 0.12 * k); b.box(M.brass, 0.3 * k, 0.05 * k, 0.2 * k, 0, 0.1 * k); for (const s of [1, -1]) b.box(M.brass, 0.035 * k, 0.24 * k, 0.12 * k, s * 0.135 * k, 0.12 * k, 0);
  b.part('barrel', [0, 0.27 * k, 0], () => {
    const half: V2[] = [[-0.7, 0.012], [-0.62, 0.0], [0.1, 0.0], [0.16, 0.03], [0.22, 0.0], [0.6, 0.012], [0.68, 0.045], [0.62, 0.085], [0.15, 0.12], [-0.2, 0.115], [-0.66, 0.07]];
    for (const s of [1, -1]) b.at([0, 0, 0], () => b.ext(M.match, half.map(([x, y]) => [x * k, (y * s + s * 0.004) * k] as V2), 0.2 * k, { grain: 'x', b: 0.018 }), [0, -Math.PI / 2, 0]);
    for (let i = 0; i < 4; i++) b.at([(i - 1.5) * 0.052 * k, 0, 0.12 * k], () => b.torus(M.steel, 0.135 * k, 0.022 * k), [0, 0, Math.PI / 2]);
    for (const s of [1, -1]) b.tube(M.steel, 0.02 * k, [[s * 0.085 * k, 0.135 * k, 0.12 * k], [s * 0.115 * k, 0.14 * k, 0.3 * k], [s * 0.09 * k, 0.125 * k, 0.46 * k]], { n: 5 });
    for (let q = 0; q < bows; q++) { const z = (0.5 - q * 0.22) * k, W = (0.82 - q * 0.2) * k, y = (0.14 + q * 0.03) * k; b.tube(M.brass, (t) => (0.036 - 0.026 * Math.abs(t - 0.5)) * k, [[-W, y, z - 0.34 * k], [-W * 0.78, y, z - 0.1 * k], [-W * 0.34, y, z + 0.02 * k], [0, y, z - 0.01], [W * 0.34, y, z + 0.02 * k], [W * 0.78, y, z - 0.1 * k], [W, y, z - 0.34 * k]], { n: 18 }); }
    const W = 0.82 * k; b.part('str', [0, 0.14 * k, 0.16 * k], () => { for (const s of [1, -1]) b.rod(M.thCream, 0.014 * k, [s * W, 0, 0], [0, 0.5 * k, 0]); }, [-Math.PI / 2, 0, 0]);
    b.part('arrow', [0, 0.15 * k, 0], () => { b.lathe(M.steel, [[0, -0.36 * k], [0.026 * k, -0.36 * k], [0.026 * k, 0.55 * k], [0, 0.86 * k]], 0, 0, 0, { seg: 7, b: 0 }); b.ball(pal.head[0], 0.075 * k, 0, -0.4 * k, 0); }, [Math.PI / 2, 0, 0]);
    b.anchor('muzzle', 0, 0.1 * k, 0.7 * k);
  });
}
/** cocktail parasol, open, pole foot at origin */
function parasol(b: Mod, y: number, r: number, A: Surf, B: Surf, n = 16): void {
  b.rod(M.birch, 0.035, [0, -0.1, 0], [0, y + 0.16, 0]); b.ball(M.sulphur, 0.06, 0, y + 0.19, 0);
  const H = r * 0.46; b.at([0, y, 0], () => {
    b.sheet(A, n * 2, 4, (u, v) => { const a = u * TAU, q = v * r, f = (Math.floor(u * n * 2 + 0.001) % 2 ? 0.022 : -0.022) * v; return [Math.sin(a) * q, -H * Math.pow(v, 1.35) + f, Math.cos(a) * q]; }, { S2: (u) => (Math.floor(u * n + 0.01) % 2 ? A : B), fl: (_u, v) => Math.max(0, v - 0.6) * 0.18 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.rod(M.birch, 0.014, [0, -0.32, 0], [Math.sin(a) * r * 0.72, -H * 0.66, Math.cos(a) * r * 0.72]); } b.cyl(M.cork, 0.06, 0.06, 0.1, 0, -0.36, 0);
  });
}
const animPeg = (r: import('../rig').Rig, f: import('../rig').Frame, name = 'turret'): void => {
  const load = f.shot < 0.05 ? 0 : ease((f.shot - 0.05) / Math.max(0.12, f.period * 0.62)), t = r.j(name), bl = r.j('barrel'), s = r.j('str'), a = r.j('arrow');
  t.ry = f.aim + f.dis * wob(f.t, 2) * 0.4; bl.rx = -f.pitch + f.dis * 0.45 - kick(f.shot, 0.02, 0.08) * 0.13; bl.z = -kick(f.shot, 0.02, 0.09) * 0.12; s.sy = 0.02 + load * 0.98; const D = 0.5 * load; a.z = 0.14 - D + 0.22; a.s = f.shot < 0.12 ? 0.001 : ease((f.shot - 0.12) / 0.12);
};

export const watch: Build = (b, v) => {
  if (v <= 3) {
    const H = [1.42, 2.02, 2.58][v - 1], R = [0.72, 0.76, 0.8][v - 1], o = [2, 2, 2][v - 1];
    if (v === 3) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; b.at([Math.sin(a) * 1.02, 0, Math.cos(a) * 1.02], () => button(b, pal.button[[0, 2, 3, 4][i]], 0.27, 4, M.thCream)); }
    b.at([0, v === 3 ? 0.06 : 0, 0], () => legs(b, H, v === 3 ? 1.02 : 0.98, 0.62, v, [0.15, 0.16, 0.17][v - 1]));
    deck(b, H, R, 6, o); const y = H + 0.13;
    b.at([0, y, 0], () => b.drop(3, () => reel(b, 0, [0.5, 0.52, 0.55][v - 1], [0.42, 0.46, 0.5][v - 1], v === 2 ? M.windRed : M.windRed))); const top = y + [0.42, 0.46, 0.5][v - 1];
    if (v >= 2) b.at([0, y, 0], () => b.drop(4, () => railing(b, 0, R * 0.93, v === 3 ? 8 : 6)));
    b.drop(2, () => { // ladder of split matches
      const z = 1.12, L: V3 = [0.16, 0, z + 0.05], T: V3 = [0.13, H + 0.12, 0.62]; for (const s of [1, -1]) b.stick(M.match, 0.055, [L[0] * s, 0, L[2]], [T[0] * s, T[1], T[2]]); const n = Math.round(H * 4); for (let i = 1; i < n; i++) { const t = i / n; b.stick(M.match, 0.04, [-0.19, H * t, L[2] + (T[2] - L[2]) * t], [0.19, H * t, L[2] + (T[2] - L[2]) * t]); }
    });
    if (v >= 2) b.at([-0.52, H, -0.52], () => b.drop(4, () => { b.rod(M.birch, 0.03, [0, 0, 0], [0, 1.25 + (v - 2) * 0.35, 0]); b.ball(M.gold, 0.055, 0, 1.28 + (v - 2) * 0.35, 0); b.at([0.02, 1.08 + (v - 2) * 0.35, 0], () => pennant(b, cloth('#b3222a', 0.6), 0.72, 0.36, v === 3)); }));
    if (v === 3) { b.at([0.62, H - 0.02, 0.62], () => b.drop(4, () => { b.tube(M.brass, 0.022, [[-0.06, 0.1, -0.06], [0.1, 0.12, 0.1], [0.2, 0.02, 0.2]], { n: 6 }); b.at([0.2, 0.0, 0.2], () => { bulb(b, 0.105); b.anchor('lamp', 0, -0.2, 0); }); })); b.light = { anchor: 'lamp', color: '#ffc470', intensity: 5, radius: 6, night: 1 }; }
    b.at([0, top, 0], () => b.drop(5, () => b.part('turret', [0, 0, 0], () => { peg(b, [1, 1.12, 1.2][v - 1], v === 1 ? 1 : 2); if (v === 3) b.at([0, 0.1, -0.42], () => { b.rod(M.brass, 0.05, [0, -0.02, 0.1], [0, 0.04, 0]); parasol(b, 1.35, 1.12, cloth('#c23a34', 0.75), cloth('#f1e3c4', 0.8)); }, [-0.0, 0, 0]); })));
    return (r, f) => { animPeg(r, f); };
  }
  if (v === 4) {
    // ---- Marksman's nest: tall lashed mast, woven nest, darning-needle rail gun with a spyglass
    const H = 3.55; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; b.at([Math.sin(a) * 1.04, 0, Math.cos(a) * 1.04], () => button(b, pal.button[[4, 3, 2, 4][i]], 0.28, 4, M.thCream)); }
    b.at([0, 0.06, 0], () => legs(b, H, 1.04, 0.46, 4, 0.18));
    b.at([0, H - 0.55, 0], () => b.drop(2, () => { // woven nest
      const n = 14; b.lathe(M.cork, [[0, 0], [0.62, 0], [0.7, 0.08], [0, 0.1]], 0, 0.28, 0, { seg: 20 }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.stick(M.match, 0.05, [Math.sin(a) * 0.62, 0.28, Math.cos(a) * 0.62], [Math.sin(a) * 0.98, 1.02 + (i % 3) * 0.05, Math.cos(a) * 0.98]); }
      for (let k = 0; k < 7; k++) { const t = k / 6, R = 0.66 + 0.31 * t, pts: V3[] = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, w = i % 2 ? 0 : (Math.floor(i / 2) + k) % 2 ? 0.055 : -0.055; pts.push([Math.sin(a) * (R + w), 0.36 + t * 0.58, Math.cos(a) * (R + w)]); } b.tube(k % 3 === 1 ? wound('#8a5a34', 20) : wound('#c79c5e', 20), 0.055, pts, { closed: true, n: n * 4, seg: 6 }); }
      for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 0.98; b.at([Math.sin(a) * R, 0.9 + (i % 3) * 0.05, Math.cos(a) * R], () => b.sheet(leaf(i % 2 ? '#5d7f3f' : '#7a9a4a'), 2, 4, (u, w) => [(u - 0.5) * 0.17 * Math.sin(w * Math.PI * 0.95 + 0.1), w * 0.12, w * 0.34], { fl: (_u, w) => w * 0.25 }), [-0.3, a + 0.6, 0]); }
    }, 1.4));
    b.at([-0.5, H - 0.1, -0.62], () => b.drop(3, () => { b.rod(M.birch, 0.035, [0, 0, 0], [-0.1, 2.0, -0.1]); b.ball(M.gold, 0.06, -0.1, 2.03, -0.1); b.at([-0.08, 1.78, -0.1], () => pennant(b, cloth('#3d7450', 0.6), 0.85, 0.42, true)); }));
    b.at([0.6, H - 0.5, 0.6], () => b.drop(3, () => { b.tube(M.brass, 0.022, [[-0.06, 0.1, -0.06], [0.1, 0.12, 0.1], [0.2, 0.02, 0.2]], { n: 6 }); b.at([0.2, 0.0, 0.2], () => { bulb(b, 0.105); b.anchor('lamp', 0, -0.2, 0); }); })); b.light = { anchor: 'lamp', color: '#ffc470', intensity: 5, radius: 6, night: 1 };
    b.at([0, H - 0.14, 0], () => b.drop(4, () => { reel(b, 0, 0.4, 0.62, M.windGreen); b.part('turret', [0, 0.62, 0], () => {
      b.cyl(M.brass, 0.2, 0.15, 0.12); for (const s of [1, -1]) b.at([s * 0.14, 0.1, 0], () => b.ext(M.brass, [[-0.14, 0], [0.14, 0], [0.07, 0.4], [-0.07, 0.4]], 0.05, { b: 0.012 }), [0, Math.PI / 2, 0]);
      b.part('barrel', [0, 0.43, 0], () => {
        b.box(M.walnut, 0.2, 0.16, 1.35, 0, -0.1, -0.12, { b: 0.04, taper: 0.8 }); b.at([0, -0.02, -0.92], () => b.ext(M.walnut, [[-0.32, -0.2], [-0.02, -0.06], [0.16, -0.05], [0.16, 0.08], [-0.28, 0.1]], 0.15, { grain: 'x', b: 0.035 }), [0, -Math.PI / 2, 0]);
        for (const z of [-0.45, 0.02, 0.48]) b.at([0, 0.03, z], () => b.lathe(M.brass, [[0.13, -0.04], [0.165, -0.04], [0.165, 0.04], [0.13, 0.04]], 0, 0, 0, { b: 0.01 }), [Math.PI / 2, 0, 0]);
        b.part('needle', [0, 0.1, 0], () => { b.at([0, 0, 0], () => { b.lathe(M.steel, [[0, -0.95], [0.05, -0.93], [0.062, -0.8], [0.055, 0.4], [0.035, 1.3], [0, 1.95]], 0, 0, 0, { b: 0, seg: 10 }); for (const s of [1, -1]) b.box(M.black, 0.006, 0.26, 0.03, s * 0.058, -0.86, 0, { b: 0 }); }, [Math.PI / 2, 0, 0]); b.tube(M.thRed, 0.018, [[0, 0, -0.76], [0.1, -0.1, -0.86], [0.05, -0.34, -0.82], [0.12, -0.5, -0.9]], { n: 10 }); });
        b.at([0, 0.02, 0.62], () => { b.tube(M.brass, (t) => 0.05 - 0.03 * Math.abs(t - 0.5), [[-1.02, 0.02, -0.36], [-0.8, 0.02, -0.08], [-0.35, 0.02, 0.06], [0, 0.02, 0.05], [0.35, 0.02, 0.06], [0.8, 0.02, -0.08], [1.02, 0.02, -0.36]], { n: 20 }); }); b.part('str', [0, 0.05, 0.27], () => { for (const s of [1, -1]) b.rod(M.thCream, 0.016, [s * 1.02, 0, 0], [0, 0.85, 0]); }, [-Math.PI / 2, 0, 0]);
        b.at([0, 0.34, -0.2], () => { const z0 = -0.55; b.at([0, 0, z0], () => { b.lathe(M.brass, [[0, 0], [0.085, 0], [0.1, 0.05], [0.07, 0.09], [0.07, 0.42], [0.09, 0.44], [0.09, 0.8], [0.115, 0.82], [0.115, 1.12], [0.14, 1.16], [0.14, 1.26], [0.11, 1.26], [0.1, 1.2], [0, 1.18]], 0, 0, 0, { b: 0.012 }); b.lathe(M.rosewood, [[0.09, 0.47], [0.104, 0.47], [0.104, 0.77], [0.09, 0.77]], 0, 0, 0, { b: 0.008 }); }, [Math.PI / 2, 0, 0]); for (const z of [-0.25, 0.25]) b.rod(M.brass, 0.025, [0, -0.24, z], [0, -0.06, z]); });
        b.glass(() => b.at([0, 0.34, 0.5], () => b.cyl({ ...M.brass, kind: 0, c: [0.75, 0.88, 1], rough: 0, metal: 0.4, p: 0.2 }, 0.105, 0.09, 0.02), [Math.PI / 2, 0, 0]));
        b.anchor('muzzle', 0, 0.1, 1.9);
      });
      // felt canopy on two pins, behind the gunner
      for (const s of [1, -1]) pin(b, [s * 0.42, 0.0, -0.55], [s * 0.46, 1.25, -0.62], pal.head[4], 0.028, 0.08); for (const s of [1, -1]) pin(b, [s * 0.44, 0.1, 0.12], [s * 0.48, 1.08, 0.2], pal.head[4], 0.024, 0.07);
      b.sheet(felt('#476f45', 0.8), 8, 6, (u, w) => [(u - 0.5) * 1.16, 1.24 - w * 0.17 - Math.sin(u * Math.PI) * 0.14 * Math.sin(w * Math.PI) + (Math.abs(u - 0.5) * 2) ** 8 * -0.14, -0.72 + w * 1.05], { fl: (_u, w) => w * 0.12 });
    }); }));
    return (r, f) => { const load = f.shot < 0.06 ? 0 : ease((f.shot - 0.1) / Math.max(0.2, f.period * 0.75)); r.j('turret').ry = f.aim + f.dis * wob(f.t, 2) * 0.3; const bl = r.j('barrel'), k = kick(f.shot, 0.025, 0.16); bl.rx = -f.pitch + f.dis * 0.3 - k * 0.11; bl.z = -k * 0.26; r.j('str').sy = 0.02 + load * 0.98; const n = r.j('needle'); n.z = 0.35 - load * 0.5; n.s = f.shot < 0.25 ? 0.001 : ease((f.shot - 0.25) / 0.2); };
  }
  // ---- Pincushion
  const base = 0.1; b.lathe(M.walnut, [[0, 0], [1.08, 0], [1.08, 0.08], [0.98, 0.16], [0.98, 0.22], [0, 0.22]], 0, 0, 0, { seg: 36 }); void base;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.at([Math.sin(a) * 0.99, 0.19, Math.cos(a) * 0.99], () => b.ball(M.brass, 0.05), undefined); }
  b.at([0, 0.2, 0], () => b.drop(1, () => b.lathe(M.birch, turned([[0, 0], [0.5, 0], [0.56, 0.12], [0.36, 0.26], [0.24, 0.5], [0.3, 0.75], [0.42, 0.92], [0.34, 1.06], [0.24, 1.2], [0.28, 1.45], [0.5, 1.62], [0.72, 1.72], [0.78, 1.84], [0, 1.84]], 3), 0, 0, 0, { b: 0, seg: 28 })));
  b.drop(1, () => { b.lathe(M.windRed, turned([[0.24, 0.62], [0.36, 0.68], [0.38, 0.86], [0.3, 0.94]], 3), 0, 0, 0, { b: 0 }); b.torus(M.brass, 0.42, 0.045, 0, 1.13, 0); });
  b.drop(2, () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; match(b, [Math.sin(a) * 0.88, 0.2, Math.cos(a) * 0.88], [Math.sin(a) * 0.86, 2.08, Math.cos(a) * 0.86], 0.13, a); } for (const y of [0.75, 1.55]) { const pts: V3[] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + 0.26; pts.push([Math.sin(a) * (0.86 + (i % 4 ? 0 : 0.1)), y, Math.cos(a) * (0.86 + (i % 4 ? 0 : 0.1))]); } for (let k = 0; k < 4; k++) b.tube(M.thRed, 0.026, pts.map((p) => [p[0], p[1] + k * 0.045, p[2]] as V3), { closed: true, raw: false, n: 48, seg: 5 }); } });
  const cy = 2.98, CR = 1.06; b.at([0, 2.02, 0], () => b.drop(3, () => { b.lathe(M.brass, [[0.6, 0], [0.86, 0], [0.96, 0.12], [0.92, 0.2], [0.7, 0.12]], 0, 0, 0, { seg: 30, b: 0.02 }); b.lathe(cloth('#e9dcc0', 0.3), [[0.78, 0.02], [1.1, 0.14], [1.12, 0.17], [0.78, 0.12]], 0, 0.02, 0, { seg: 48, b: 0, lobes: 24, lobe: 0.05 }); }));
  b.at([0, cy, 0], () => b.drop(4, () => b.part('cushion', [0, -0.82, 0], () => {
    b.at([0, 0.82, 0], () => {
      const pr: V2[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = Math.PI * (1 - t); pr.push([Math.sin(a) * CR, Math.cos(a) * CR * 0.8 - 0.1 * Math.exp(-((Math.sin(a) / 0.32) ** 2)) * Math.sign(Math.cos(a))]); } pr[0][0] = pr[16][0] = 0; b.lathe(M.velvet, pr, 0, 0, 0, { b: 0, seg: 64, lobes: 8, lobe: 0.13 });
      for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, pts: V3[] = []; for (let k = 0; k <= 10; k++) { const t = 0.12 + 0.76 * (k / 10), q = Math.PI * (1 - t), R = Math.sin(q) * CR * 0.935 + 0.012; pts.push([Math.sin(a) * R, Math.cos(q) * CR * 0.8, Math.cos(a) * R]); } b.tube(M.thGold, 0.026, pts, { raw: true, seg: 5 }); }
      b.at([0, CR * 0.8 - 0.07, 0], () => { b.sheet(felt('#4d7f49', 0.8), 24, 3, (u, w) => { const a = u * TAU, R = w * (0.36 + 0.3 * Math.pow(Math.abs(Math.cos(a * 4)), 1.5)); return [Math.sin(a) * R, 0.05 - 0.42 * R * R + 0.05 * (1 - w), Math.cos(a) * R]; }); b.at([0, 0.07, 0], () => button(b, pal.button[3], 0.17, 4, M.thRed)); });
    });
    b.part('pins', [0, 0.82, 0], () => { let n = 0; for (const [ring, el, off] of [[14, 0.08, 0], [14, 0.42, 0.5], [10, 0.78, 0.2], [6, 1.12, 0.6]] as const) for (let i = 0; i < ring; i++) { const a = ((i + off) / ring) * TAU, q = (el + b.rng.range(-0.07, 0.07)), l = b.rng.range(0.38, 0.62), d: V3 = [Math.sin(a) * Math.cos(q), Math.sin(q), Math.cos(a) * Math.cos(q)], r0 = 0.8; pin(b, [d[0] * r0 * 1.05, d[1] * r0 * 0.8, d[2] * r0 * 1.05], [d[0] * (CR + l), d[1] * (CR * 0.8 + l), d[2] * (CR + l)], pal.head[n++ % 6], 0.024, 0.085); } });
  })));
  b.at([0, 2.2, 0], () => b.drop(5, () => { // strawberry emery on a thread
    const p: V3 = [0.98, -0.2, 0.62]; b.tube(M.thGold, 0.022, [[0.86, 0.12, 0.5], [0.98, 0.0, 0.6], p], { n: 6 }); b.part('berry', p, () => { b.lathe(M.feltRed, turned([[0, -0.44], [0.12, -0.36], [0.2, -0.18], [0.16, -0.05], [0, -0.02]], 3), 0, 0, 0, { b: 0, seg: 14 }); b.at([0, -0.03, 0], () => b.ext(felt('#4d7f49'), star(5, 0.2, 0.08), 0.03, { b: 0.008 }), [Math.PI / 2, 0, 0]); });
  }));
  b.anchor('muzzle', 0, cy, 0);
  return (r, f) => { const k = kick(f.shot, 0.03, 0.12), c = r.j('cushion'), p = r.j('pins'), re = clamp01((f.shot - 0.1) / Math.max(0.2, f.period * 0.5)); c.ry = f.aim; c.sy = 1 - 0.16 * k + 0.06 * Math.exp(-f.shot * 5) * Math.sin(f.shot * 26) - f.dis * 0.22 + Math.sin(f.t * 1.7) * 0.008; p.s = f.shot < 0.08 ? 1 + 0.35 * (f.shot / 0.08) : 0.72 + 0.28 * ease(re); r.j('berry').rz = Math.sin(f.t * 1.9) * 0.18 + k * 0.4; };
};
