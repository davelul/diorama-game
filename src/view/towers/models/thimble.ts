/** Thimble mortar on a naval carriage. 4a: battery of bead tubes with a hopper. 4b: stove-heated flatiron on a crane. */
import * as THREE from 'three';
import { circle, turned, type Mod, type V2, type V3 } from '../mod';
import type { Build, Frame, Rig } from '../rig';
import { M, dimple, metal, paint, wound, type Surf } from '../surf';
import { glassS } from '../glass';
import { Q, type TowerFx } from '../fx';
import { TAU, button, clamp01, ease, gear, kick, match, pal, plinth, reel, wob } from '../parts';

const _a = new THREE.Vector3(), STEAM = new THREE.Color('#e9e6df'), HOT = new THREE.Color('#ff7a2a');
/** Thimble with its crown at the origin and mouth toward +Y */
export function thimbleBody(b: Mod, k: number, rim: Surf, gems = false): void {
  const s = (p: V2[]): V2[] => p.map(([r, y]) => [r * k, y * k]); const R = metal('#ecebe6', 0.17, 0.45);
  b.at([0, -0.13 * k, 0], () => b.lathe(dimple('#efeeea', 24), s([[0, 0], [0.14, 0.006], [0.25, 0.035], [0.325, 0.1], [0.362, 0.2], [0.395, 0.42], [0.443, 0.79]]), 0, 0, 0, { b: 0, seg: 40 }));
  b.torus(R, 0.448 * k, 0.018 * k, 0, 0.67 * k, 0, { seg: 40 }); b.lathe(R, s([[0.443, 0.67], [0.468, 0.9]]), 0, 0, 0, { b: 0, seg: 40, ink: 'scroll', inkY: [0.68 * k, 0.9 * k], inkA: 3.1 }); b.torus(rim, 0.472 * k, 0.02 * k, 0, 0.91 * k, 0, { seg: 40 });
  b.lathe(rim, s([[0.468, 0.91], [0.49, 0.95], [0.53, 0.98], [0.545, 1.03], [0.52, 1.075], [0.47, 1.07], [0.44, 1.02]]), 0, 0, 0, { b: 0, seg: 40 }); b.lathe(M.brassOld, s([[0.445, 1.03], [0.38, 0.5], [0.3, 0.16], [0, 0.12]]), 0, 0, 0, { b: 0, seg: 28 });
  if (gems) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.at([Math.sin(a) * 0.462 * k, 0.79 * k, Math.cos(a) * 0.462 * k], () => { b.at([0, 0, 0], () => b.lathe(M.gold, [[0, 0], [0.056, 0], [0.05, 0.022], [0, 0.022]], 0, 0, 0, { seg: 10, b: 0.004 }), [Math.PI / 2, 0, 0]); b.ball(pal.head[i % 2 ? 2 : 0], [0.038, 0.038, 0.03], 0, 0, 0.024, { seg: 8 }); }, [0, a, 0]); }
}
const CHEEK: V2[] = [[-0.78, 0], [-0.5, 0], [-0.44, 0.07], [0.32, 0.07], [0.38, 0], [0.62, 0], [0.62, 0.2], [0.5, 0.26], [0.42, 0.52], [0.24, 0.72], [0.13, 0.76], [0.08, 0.66], [-0.08, 0.66], [-0.13, 0.76], [-0.26, 0.72], [-0.32, 0.54], [-0.5, 0.5], [-0.54, 0.34], [-0.72, 0.3], [-0.78, 0.2]];
/** two cheeks on button wheels; trunnion height 0.7k above the origin */
function carriage(b: Mod, k: number, w: number, S: Surf, wheel: number): void {
  for (const s of [1, -1]) { b.at([s * w, 0.12 * k, 0], () => b.ext(S, CHEEK.map(([x, y]) => [x * k, y * k] as V2), 0.13 * k, { grain: 'x', b: 0.026 }), [0, -Math.PI / 2, 0]); for (const z of [-0.52, 0.42]) b.at([s * (w + 0.09 * k), 0.17 * k, z * k], () => b.at([0, 0, 0], () => button(b, pal.button[wheel], 0.2 * k, 4, M.brass), [0, 0, (-s * Math.PI) / 2])); b.at([s * (w + 0.055 * k), 0.82 * k, 0], () => b.lathe(M.brass, [[0, 0], [0.11 * k, 0], [0.11 * k, 0.05 * k], [0.05 * k, 0.09 * k], [0, 0.09 * k]], 0, 0, 0, { b: 0.012 }), [0, 0, (-s * Math.PI) / 2]); b.at([s * w, 0.79 * k, 0], () => b.torus(M.brass, 0.115 * k, 0.03 * k, 0, 0, 0, { a0: -1.7, a1: 1.7 }), [0, s * Math.PI / 2, Math.PI / 2]); }
  for (const z of [-0.5, 0.4]) b.at([0, 0.17 * k, z * k], () => b.lathe(M.brass, [[0, -w - 0.1 * k], [0.045 * k, -w - 0.1 * k], [0.045 * k, w + 0.1 * k], [0, w + 0.1 * k]], 0, 0, 0, { b: 0.01 }), [0, 0, Math.PI / 2]); b.box(S, w * 2, 0.08 * k, 0.5 * k, 0, 0.17 * k, -0.3 * k, { b: 0.02 });
}
function stack(b: Mod, x: number, z: number, y: number, n: number, r = 0.26): void { for (let i = 0; i < n; i++) b.at([x + b.rng.range(-0.02, 0.02), y + i * r * 0.27, z + b.rng.range(-0.02, 0.02)], () => button(b, pal.button[(i * 5 + n) % 6], r * (1 - i * 0.02), i % 2 ? 2 : 4, i === n - 1 ? M.thCream : null), [0, b.rng.range(0, 6), 0]); }
/** biscuit tin */
function tin(b: Mod, S: Surf, r: number, h: number, ink: 'borderA' | 'borderB' = 'borderB'): void {
  b.lathe(S, [[0, 0], [r, 0], [r, h - 0.14], [0, h - 0.14]], 0, 0, 0, { seg: 44 }); for (let i = 0; i < 4; i++) b.lathe(S, [[r + 0.003, 0.06], [r + 0.003, h - 0.17]], 0, 0, 0, { seg: 12, b: 0, a0: -Math.PI / 4 + (i * Math.PI) / 2, a1: Math.PI / 4 + (i * Math.PI) / 2 }); void ink;
  b.torus(M.gold, r, 0.03, 0, 0.03, 0, { seg: 44 }); b.lathe(S, [[r - 0.02, h - 0.17], [r + 0.045, h - 0.17], [r + 0.045, h - 0.03], [r + 0.02, h], [0, h]], 0, 0, 0, { seg: 44, b: 0.02 }); b.torus(M.gold, r + 0.03, 0.022, 0, h - 0.17, 0, { seg: 44 });
}
/** ink band wrapped fully round a drum: one printed quarter repeated */
function band(b: Mod, S: Surf, r: number, y0: number, y1: number, ink: 'borderA' | 'borderB' | 'ruler' | 'scroll', reps = 4): void { for (let i = 0; i < reps; i++) b.at([0, 0, 0], () => b.lathe(S, [[r, y0], [r, y1]], 0, 0, 0, { seg: 10, b: 0, a0: -Math.PI / reps, a1: Math.PI / reps, ink, inkY: [y0, y1], inkA: TAU / reps }), [0, (i / reps) * TAU, 0]); }
export { band, stack, tin, carriage };

export const thimble: Build = (b, v) => {
  if (v <= 3) {
    const k = [1.06, 1.22, 1.42][v - 1], baseH = [0.2, 0.62, 0.98][v - 1];
    if (v === 1) b.drop(0, () => { plinth(b, M.walnut, 1.12, 0.2, 0, { band: M.brass }); });
    else {
      b.drop(0, () => { const S = v === 2 ? paint('#27597f', 0.8, 0.3) : paint('#7c2230', 0.8, 0.3); tin(b, S, 1.08, 0.62); band(b, S, 1.085, 0.07, 0.42, 'borderB'); });
      if (v === 3) b.at([0, 0.62, 0], () => b.drop(1, () => { plinth(b, M.walnut, 0.98, 0.36, 0, { band: M.gold }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.ball(M.brass, 0.045, Math.sin(a) * 0.86, 0.36, Math.cos(a) * 0.86); } }));
      b.drop(1, () => { // tape measure slung round the tin
        const Y = paint('#e8bd3a', 0.35, 0.5); band(b, Y, 1.14, 0.12, 0.34, 'ruler', 3); b.at([0.62, 0.23, 0.97], () => b.sheet(Y, 10, 2, (u, w) => { const a = 0.55 + u * 0.9; return [Math.sin(a) * (0.12 + u * 0.5), (w - 0.5) * 0.22 - u * u * 0.1, 0.05 + u * 0.26 - Math.sin(u * 5) * 0.05]; }, { ink: 'ruler' })); });
    }
    b.at([0, baseH, 0], () => {
      b.drop(2, () => { b.lathe(M.brassOld, [[0, 0], [0.74, 0], [0.74, 0.05], [0.66, 0.09], [0, 0.09]], 0, 0, 0, { seg: 32, b: 0.012 }); });
      if (v < 3) { b.drop(4, () => { stack(b, 0.86, 0.42, 0, v === 1 ? 4 : 5, 0.21); stack(b, -0.9, -0.3, 0, v === 1 ? 3 : 4, 0.2); }); }
      b.part('turret', [0, 0.09, 0], () => {
        b.drop(3, () => { carriage(b, k, 0.56 * k, v === 3 ? M.rosewood : v === 2 ? M.mahogany : M.walnut, [3, 0, 4][v - 1]); if (v >= 2) b.at([-(0.56 * k + 0.12), 0.5 * k, -0.22], () => b.part('gear', [0, 0, 0], () => gear(b, M.brass, 14, 0.24 * k, 0.05), [0, Math.PI / 2, 0])); if (v >= 2) b.tube(M.brass, 0.028, [[-(0.56 * k + 0.1), 0.5 * k, -0.22], [-(0.56 * k + 0.24), 0.5 * k, -0.22], [-(0.56 * k + 0.26), 0.5 * k, -0.48], [-(0.56 * k + 0.4), 0.5 * k, -0.48]], { raw: true }); });
        b.drop(5, () => b.part('barrel', [0, 0.82 * k, 0], () => { b.at([0, -0.42 * k, 0], () => { thimbleBody(b, k, v === 3 ? M.gold : v === 2 ? M.brass : metal('#ecebe6', 0.17, 0.4), v === 3); b.lathe(M.brass, [[0.41 * k, 0.33 * k], [0.45 * k, 0.33 * k], [0.46 * k, 0.5 * k], [0.42 * k, 0.5 * k]], 0, 0, 0, { seg: 32, b: 0.01 }); b.part('shell', [0, 0.72 * k, 0], () => button(b, pal.button[0], 0.33 * k, 4, M.thCream)); b.anchor('muzzle', 0, 1.15 * k, 0); }); b.at([0, 0, 0], () => b.lathe(M.brass, [[0, -0.6 * k], [0.075 * k, -0.6 * k], [0.075 * k, 0.6 * k], [0, 0.6 * k]], 0, 0, 0, { b: 0.01 }), [0, 0, Math.PI / 2]); }));
        if (v === 3) { b.drop(6, () => { // loading crane with a button on a thread
          b.tube(M.brass, 0.045, [[0.66, 0.2, -0.86], [0.7, 1.4, -0.9], [0.62, 2.1, -0.72], [0.36, 2.42, -0.36], [0.1, 2.44, -0.12]], { n: 16 }); b.at([0.7, 0.75, -0.88], () => { b.lathe(M.windCream, [[0.06, -0.12], [0.13, -0.12], [0.13, 0.12], [0.06, 0.12]], 0, 0, 0, { b: 0.01 }); for (const s of [-0.14, 0.14]) b.cyl(M.birch, 0.17, 0.17, 0.04, 0, s - 0.02, 0); }, [Math.PI / 2, 0, 0]);
          b.part('hoist', [0.1, 2.42, -0.12], () => { b.rod(M.thCream, 0.014, [0, 0, 0], [0, -0.42, 0]); b.at([0, -0.74, 0], () => button(b, pal.button[3], 0.27, 4, M.thCream), [Math.PI / 2, 0, 0.3]); b.torus(M.thCream, 0.1, 0.014, 0, -0.46, 0); }); }); b.at([0, 0, 0], () => b.drop(6, () => { b.at([-0.92, 0.0, -0.62], () => { stack(b, 0, 0, -0.44, 6, 0.21); }); })); }
      });
      if (v === 1) b.drop(4, () => match(b, [0.55, 0.0, -0.88], [0.98, 1.25, -0.62], 0.075, 0, true));
    });
    return (r, f, fx) => {
      const k1 = kick(f.shot, 0.025, 0.1), el = f.pitch > 0.25 ? Math.min(1.35, Math.max(0.62, f.pitch)) : 0.98, ld = clamp01((f.shot - f.period * 0.45) / 0.3); r.j('turret').ry = f.aim + f.dis * wob(f.t, 2) * 0.35; const bl = r.j('barrel'); bl.rx = Math.PI / 2 - el + f.dis * 0.8 + k1 * 0.12; bl.y = -k1 * 0.05; r.j('turret').sy = 1 - k1 * 0.05; r.j('turret').s = 1 + k1 * 0.015; const sh = r.j('shell'); sh.s = ld > 0 ? 1 : 0.001; sh.y = (1 - ease(ld)) * 0.5; sh.ry = f.spin; r.j('gear').rz = Math.sin(f.aim * 3) * 1.4 + f.spin * 0.15; const h = r.j('hoist'); h.rz = Math.sin(f.t * 1.6) * 0.1 + k1 * 0.25; h.rx = Math.cos(f.t * 1.3) * 0.07; smoke(r, f, fx, 0.9 * k);
    };
  }
  if (v === 4) {
    const S = paint('#7c2230', 0.8, 0.3), P = [paint('#d8413a', 1, 0.2), paint('#efb52f', 1, 0.2), paint('#2f86a8', 1, 0.2), paint('#4f9a5c', 1, 0.2), paint('#e8e0cf', 1, 0.2), paint('#a24f86', 1, 0.2)];
    b.drop(0, () => { tin(b, S, 1.1, 0.7); band(b, S, 1.105, 0.07, 0.5, 'borderB'); }); b.at([0, 0.7, 0], () => b.drop(1, () => plinth(b, M.walnut, 0.98, 0.34, 0, { band: M.gold })));
    b.at([0, 1.04, 0], () => { b.drop(2, () => b.lathe(M.brassOld, [[0, 0], [0.74, 0], [0.74, 0.05], [0.66, 0.09], [0, 0.09]], 0, 0, 0, { seg: 32, b: 0.012 }));
      b.part('turret', [0, 0.09, 0], () => {
        b.drop(3, () => { carriage(b, 1.3, 0.74, M.rosewood, 3); });
        b.drop(4, () => b.part('barrel', [0, 1.07, 0], () => { b.at([0, -0.66, 0], () => {
          b.at([0, 0, 0], () => { b.lathe(dimple('#efeeea', 24), [[0, 0], [0.2, 0.01], [0.36, 0.06], [0.46, 0.16], [0.52, 0.34], [0.56, 0.62]], 0, 0, 0, { b: 0, seg: 40 }); b.lathe(M.gold, [[0.52, 0.62], [0.6, 0.62], [0.61, 0.74], [0.5, 0.74]], 0, 0, 0, { seg: 40 }); });
          const T: V2[] = [[0, 0]]; for (let i = 0; i < 6; i++) T.push([Math.sin((i / 6) * TAU) * 0.345, Math.cos((i / 6) * TAU) * 0.345]); T.forEach(([x, z], i) => { const h = i ? 1.62 : 1.78; for (let q = 0; q < 6; q++) b.ball(P[(q + i) % 6], 0.125, x, 0.78 + q * 0.2, z, { seg: 12 }); b.lathe(M.brass, [[0.13, h - 0.08], [0.175, h - 0.08], [0.18, h + 0.04], [0.13, h + 0.04]], x, 0, z, { seg: 16, b: 0.012 }); b.glass(() => b.lathe(glassS('#dff0f4', 0, 0.35), [[0.155, 0.7], [0.155, h - 0.04]], x, 0, z, { seg: 16, b: 0 })); });
          for (const y of [1.02, 1.4]) b.ext(M.brass, circle(0.56, 30), 0.05, { holes: T.map(([x, z]) => circle(0.158, 12, x, z)), b: 0.01 }) && void y;
        }); b.at([0, 0, 0], () => b.lathe(M.brass, [[0, -0.82], [0.095, -0.82], [0.095, 0.82], [0, 0.82]], 0, 0, 0, { b: 0.01 }), [0, 0, Math.PI / 2]); b.anchor('muzzle', 0, 1.15, 0); }));
        b.drop(5, () => { // hopper
          b.tube(M.brass, 0.055, [[0, 0.3, -0.92], [0, 1.3, -1.02], [0, 2.0, -0.92]], { n: 8 }); b.tube(M.copper, 0.095, [[0, 2.36, -0.86], [0, 2.1, -0.82], [0, 1.72, -0.62], [0, 1.2, -0.55], [0, 0.7, -0.42]], { n: 14 }); b.at([0, 2.3, -0.86], () => { b.lathe(M.brass, turned([[0.1, 0], [0.16, 0.05], [0.36, 0.24], [0.44, 0.3], [0.44, 0.36]], 3), 0, 0, 0, { b: 0, seg: 26 }); for (let i = 0; i < 70; i++) { const a = i * 2.4, t = i / 70, q = 0.34 * Math.sqrt((i % 14) / 14), y = 0.36 + Math.floor(i / 14) * 0.13; b.ball(P[b.rng.int(0, 5)], 0.085, Math.sin(a) * q, y + (i > 55 ? -q * 0.15 : 0), Math.cos(a) * q, { seg: 7 }); void t; } b.lathe(M.brass, [[0.34, 1.12], [0.47, 1.12], [0.47, 1.2], [0.3, 1.3], [0.1, 1.36], [0, 1.36]], 0, 0, 0, { seg: 26 }); b.ball(M.gold, 0.08, 0, 1.42, 0); b.glass(() => b.lathe(glassS('#e2f2f2', 0, 0.45), [[0.44, 0.32], [0.45, 0.9], [0.42, 1.06], [0.4, 1.14]], 0, 0, 0, { b: 0.05, seg: 28 })); });
        });
      }); });
    b.drop(3, () => { stack(b, 0.9, 0.35, 0.7, 3, 0.18); });
    return (r, f, fx) => { const k1 = kick(f.shot, 0.025, 0.1), el = f.pitch > 0.25 ? Math.min(1.3, Math.max(0.62, f.pitch)) : 0.95; r.j('turret').ry = f.aim + f.dis * wob(f.t, 2) * 0.35; const bl = r.j('barrel'); bl.rx = Math.PI / 2 - el + f.dis * 0.6 + k1 * 0.1; bl.y = -k1 * 0.08; bl.ry = 0; r.j('turret').sy = 1 - k1 * 0.05; smoke(r, f, fx, 1); };
  }
  // ---- Flatiron: stove, crane, and an iron that is always one shot from ready
  const cast = metal('#5a5a62', 0.4, 0.5), beam = paint('#7c2230', 0.8, 0.32), pol = metal('#dfe1e4', 0.13, 0.25), tinS = paint('#27597f', 0.8, 0.3);
  b.drop(0, () => { tin(b, tinS, 1.12, 0.56); band(b, tinS, 1.125, 0.06, 0.37, 'borderA'); });
  b.part('turret', [0, 0.56, 0], () => {
    b.drop(1, () => { b.lathe(M.brassOld, [[0, 0], [1.0, 0], [1.0, 0.06], [0.92, 0.1], [0, 0.1]], 0, 0, 0, { seg: 36, b: 0.012 });
      b.at([0, 0.1, 0.36], () => { // pot-bellied stove
        for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.785; b.tube(cast, 0.05, [[Math.sin(a) * 0.3, 0.2, Math.cos(a) * 0.3], [Math.sin(a) * 0.48, 0.16, Math.cos(a) * 0.48], [Math.sin(a) * 0.48, 0, Math.cos(a) * 0.48]], { n: 6 }); }
        b.lathe(cast, turned([[0, 0.14], [0.36, 0.14], [0.45, 0.24], [0.55, 0.42], [0.5, 0.62], [0.45, 0.68]], 3), 0, 0, 0, { b: 0, seg: 28 }); b.torus(M.brass, 0.55, 0.025, 0, 0.42, 0); b.lathe(cast, [[0, 0.68], [0.64, 0.68], [0.66, 0.74], [0.62, 0.78], [0.36, 0.78], [0.33, 0.75], [0, 0.75]], 0, 0, 0, { seg: 28 }); b.lathe(M.ember, [[0, 0], [0.32, 0]].map(([q, y]) => [q, y] as V2).reverse(), 0, 0.757, 0, { b: 0, seg: 20 });
        for (let i = 0; i < 3; i++) b.at([0, 0.79, 0], () => b.box(cast, 0.68, 0.035, 0.05, 0, 0, 0, { b: 0.01 }), [0, (i / 3) * Math.PI, 0]);
        for (let i = -2; i <= 2; i++) b.box(M.ember, 0.06, 0.2, 0.02, i * 0.095, 0.3, 0.525 - Math.abs(i) * 0.018, { b: 0.006 }); b.at([0, 0.4, 0.5], () => b.torus(M.brass, 0.3, 0.028), [Math.PI / 2, 0, 0], [1, 1, 0.66]); b.anchor('fire', 0, 0.45, 0.75);
      }); });
    b.light = { anchor: 'fire', color: '#ff7a30', intensity: 6, radius: 5, night: 0.7, flicker: 0.35 };
    b.drop(2, () => { // crane
      const w = 0.34; b.box(beam, w, 4.0, 0.32, 0, 0.1, -0.66, { b: 0.05 }); for (const y of [0.3, 1.9, 3.45]) b.at([0, y, -0.66], () => { b.box(M.brass, w + 0.05, 0.13, 0.37, 0, 0, 0, { b: 0.02 }); for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) b.ball(M.gold, 0.03, s * (w / 2 + 0.03), 0.065, z); }); b.ball(M.gold, 0.14, 0, 4.18, -0.66);
      b.stick(beam, 0.28, [0, 3.72, -0.86], [0, 4.1, 0.92], { d: 0.24, b: 0.04 }); b.stick(beam, 0.18, [0, 2.45, -0.56], [0, 3.82, 0.26], { d: 0.16, b: 0.03 }); for (const s of [1, -1]) b.stick(beam, 0.14, [s * 0.1, 1.0, -0.72], [s * 0.66, 0.1, -0.66], { d: 0.14 });
      b.at([0.2, 1.35, -0.66], () => b.part('winch', [0, 0, 0], () => { b.lathe(wound('#c9a35e', 18), [[0, 0], [0.18, 0], [0.18, 0.26], [0, 0.26]], 0, 0, 0); for (const y of [-0.02, 0.26]) b.lathe(M.birch, [[0, 0], [0.27, 0], [0.27, 0.06], [0, 0.06]], 0, y, 0, { seg: 20 }); b.rod(M.brass, 0.035, [0, 0.3, 0], [0.24, 0.38, 0]); b.rod(M.birch, 0.05, [0.24, 0.36, 0], [0.24, 0.6, 0]); }, [0, 0, -Math.PI / 2])); b.rod(M.rope, 0.028, [0.32, 1.5, -0.6], [0.02, 4.32, -0.5]); b.rod(M.rope, 0.028, [0.02, 4.32, -0.5], [0, 4.38, 0.5]);
    });
    b.drop(3, () => { b.at([0, 4.24, 0.5], () => { for (const s of [1, -1]) b.box(M.brass, 0.04, 0.4, 0.24, s * 0.17, -0.3, 0, { b: 0.015 }); }); b.part('sheave', [0, 4.24, 0.5], () => reel(b, -0.13, 0.21, 0.26, M.windGold, M.birch, 0.75), [0, 0, Math.PI / 2]); });
    b.part('hook', [0, 4.1, 0.5], () => b.drop(4, () => { b.part('line', [0, 0, 0], () => b.rod(M.rope, 0.028, [0, 0, 0], [0, 1, 0]), [Math.PI, 0, 0]); }));
    b.part('iron', [0, 4.1, 0.5], () => b.drop(5, () => {
      const K2 = 1.32, L: V2[] = [[-0.44, -0.52], [0.44, -0.52]]; for (let i = 0; i <= 9; i++) { const t = i / 9; L.push([0.46 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2))), -0.34 + 1.2 * t]); } for (let i = 8; i >= 0; i--) { const t = i / 9; L.push([-0.46 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2))), -0.34 + 1.2 * t]); }
      b.at([0, -1.62, 0], () => { const lay = (S: Surf, k: number, y: number, h: number, bv: number): void => { b.at([0, y + h / 2, 0], () => b.ext(S, L.map(([x, q]) => [x * k, -q * k] as V2), h, { b: bv }), [-Math.PI / 2, 0, 0]); };
        lay(pol, 1, 0, 0.12, 0.02); lay(cast, 0.95, 0.12, 0.24, 0.05); lay(M.brass, 0.86, 0.35, 0.05, 0.015); lay(cast, 0.74, 0.39, 0.14, 0.05);
        b.tube(pol, 0.055, [[0, 0.5, 0.36], [0, 0.88, 0.44], [0, 1.0, 0.32]], { n: 6 }); b.tube(pol, 0.055, [[0, 0.5, -0.34], [0, 0.88, -0.42], [0, 1.0, -0.3]], { n: 6 }); b.at([0, 1.0, 0], () => b.lathe(paint('#b52a22', 1, 0.25), turned([[0, -0.38], [0.08, -0.37], [0.12, -0.15], [0.135, 0], [0.12, 0.15], [0.08, 0.37], [0, 0.38]], 2), 0, 0, 0, { b: 0 }), [Math.PI / 2, 0, 0]); b.at([0, 0.53, 0.42], () => b.lathe(M.brass, [[0, 0], [0.07, 0], [0.05, 0.12], [0.09, 0.14], [0, 0.18]], 0, 0, 0)); b.anchor('steam', 0, 0.5, 0.6); b.anchor('sole', 0, 0, 0.1); b.tube(M.brass, 0.03, [[0, 1.02, -0.2], [0, 1.32, 0], [0, 1.02, 0.2]], { n: 8 }); b.torus(M.brass, 0.07, 0.02, 0, 1.38, 0); }, undefined, [K2, 1.12, K2]);
    }));
    b.anchor('muzzle', 0, 2.8, 0.9);
  });
  return (r, f, fx) => {
    // shot: the iron leaves. Then the next one, red hot, is hauled off the stove.
    const T = Math.max(1, f.period), t = f.shot, up = ease((t - 0.35) / (T * 0.6)), k1 = kick(t, 0.03, 0.18); r.j('turret').ry = f.aim + f.dis * wob(f.t, 2) * 0.2; const ir = r.j('iron'), y = -1.42 * (1 - up) + 0.02 * Math.sin(f.t * 2); ir.y = y; ir.s = t < 0.16 ? 0.001 : ease((t - 0.16) / 0.15); ir.rx = Math.sin(f.t * 2.1) * 0.05 * up; ir.rz = Math.sin(f.t * 1.4) * 0.06 * up + f.dis * 0.3; r.j('line').sy = Math.max(0.02, -y + 0.1); r.j('winch').ry = up * 14 + (up >= 1 ? 0 : f.t); r.j('sheave').ry = up * 12; r.data.heat = Math.max(f.ramp, 1 - up * 0.7);
    if (fx && f.live && r.age > 1) { r.at('fire', _a); fx.sprite(Q.GLOW, _a, 0.8, HOT, 0.12 + 0.4 * f.night, 0, 0, 0.3); r.at('steam', _a); for (let i = 0; i < 4; i++) { const q = (f.t * 0.45 + i / 4) % 1; fx.sprite(Q.PUFF, { x: _a.x + Math.sin(i * 2.4 + f.t) * 0.14, y: _a.y + q * 1.0, z: _a.z + Math.cos(i * 2.4) * 0.14 }, 0.12 + q * 0.4, STEAM, 0.24 * Math.sin(q * Math.PI) * (t > 0.2 ? 1 : 0) * (1.3 - up * 0.8), i * 0.31 + f.seed, i + f.t * 0.3); } if (k1 > 0.02) { r.at('muzzle', _a); fx.sprite(Q.PUFF, _a, 0.7 + t * 3, STEAM, k1 * 0.8, 0.4, t); } }
  };
};
function smoke(r: Rig, f: Frame, fx: TowerFx | null, k: number): void { if (!fx || f.shot > 0.7) return; r.at('muzzle', _a); const t = f.shot / 0.7; if (t < 0.12) fx.sprite(Q.FLARE, _a, 1.1 * k, HOT, (1 - t / 0.12) * 1.6, 0.3, 0, 0.3); for (let i = 0; i < 4; i++) fx.sprite(Q.PUFF, { x: _a.x + Math.sin(i * 1.9) * t * 0.5, y: _a.y + t * 0.7 + i * 0.06, z: _a.z + Math.cos(i * 1.9) * t * 0.5 }, (0.25 + t * 0.55) * k, STEAM, 0.5 * (1 - t), i * 0.27, i + t); }
