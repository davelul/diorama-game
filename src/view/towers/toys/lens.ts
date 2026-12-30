/** Burning glass: emerald enamel, a gold ring and one big clear eye. 4a a turning prism with three small eyes · 4b a sun that looks where it shines. */
import { circle, star, type Make } from '../make';
import { gloss, glow, metal } from '../paint';
import { glassS } from '../glass';
import type { Build, Frame, Rig } from '../rig';
import { M, TAU, boing, clamp01, droop, gear, stand, wob } from './common';
import { COL, _a, _b, _c, burn, glint, on } from './play';
import { Q, R, type TowerFx } from '../fx';

const EMER = gloss('#17a673', 0.62), DARK = gloss('#0f7a63', 0.6), RAY = metal('#ffcf4a', 0.8);
/** a glass in its ring, facing +Z */
function eye(b: Make, r: number, t = 0.09, ring = M.gold): void { b.at([0, 0, 0], () => { b.torus(ring, r + t * 0.5, t, 0, 0, 0, { seg: 26, ry: t * 1.25 }); b.torus(EMER, r + t * 1.35, t * 0.45, 0, 0, 0, { seg: 26, ry: t * 0.7 }); }, [Math.PI / 2, 0, 0]); b.glass(() => b.ball(glassS('#c8fff0', 2, 0.55, 0, 0.2), [r, r, r * 0.2], 0, 0, 0, { unit: true, seg: 24 })); }
function beam(r: Rig, f: Frame, fx: TowerFx | null, w: number): void {
  if (!on(r, f, fx)) return; const day = (1 - f.night * 0.45) * (1 - f.dis); r.at('eye', _a); const e = 0.3 + 0.7 * f.ramp; fx.sprite(Q.GLOW, _a, w * 3.4 * e, COL.sun, 0.4 * day * (f.nt ? 1 : 0)); if (!f.nt) return;
  for (let i = 0; i < f.nt; i++) { const t = f.targets[i]; fx.ribbon(R.BEAM, _a, t, null, w * (0.45 + 0.25 * f.ramp), w * (0.22 + 0.24 * f.ramp), f.ramp > 0.6 ? COL.hot : COL.sun, 0.55 + 0.45 * f.ramp, f.seed + i * 0.37); burn(fx, t, 0.8 + 0.5 * f.ramp, f, i); } fx.sprite(Q.FLARE, _a, w * (1.6 + 1.6 * f.ramp), COL.gold, day, 0, f.t * 0.6, 0.5);
}
export const lens: Build = (b, v) => {
  if (v <= 3) {
    const y0 = stand(b, v, M.walnut, EMER), Rr = [0.68, 0.84, 0.98][v - 1], yc = [2.3, 2.75, 3.2][v - 1];
    b.drop(1, () => { b.lathe(EMER, [[0, y0], [0.56, y0], [0.6, y0 + 0.12], [0.3, y0 + 0.3], [0.2, y0 + 0.5], [0, y0 + 0.5]], 0, 0, 0); });
    b.drop(2, () => b.part('turret', [0, y0 + 0.44, 0], () => {
      b.lathe(M.gold, [[0, 0], [0.26, 0], [0.26, 0.1], [0.12, 0.16], [0.12, yc - Rr - y0 - 0.74], [0.2, yc - Rr - y0 - 0.66], [0, yc - Rr - y0 - 0.62]], 0, 0, 0); b.ball(M.lRed, 0.2, 0, 0.36, 0);
      if (v >= 2) { b.at([-0.32, 0.42, 0.1], () => b.part('g1', [0, 0, 0], () => gear(b, M.gold, 9, 0.36, 0.13, M.lRed))); b.at([0.26, 0.6, 0.08], () => b.part('g2', [0, 0, 0], () => gear(b, M.copper, 7, 0.27, 0.13, EMER))); }
      b.part('head', [0, yc - y0 - 0.44, 0], () => {
        if (v === 1) eye(b, Rr); else { for (const s of [1, -1]) { b.tube(M.gold, 0.09, [[0, -Rr - 0.34, 0], [s * Rr * 0.8, -Rr * 0.86, 0], [s * (Rr + 0.26), 0, 0]], { n: 6 }); b.ball(M.lRed, 0.15, s * (Rr + 0.28), 0, 0); } b.part('eyeP', [0, 0, 0], () => eye(b, Rr, 0.1)); }
        if (v === 3) { b.part('small', [0, 0, 0.62], () => { eye(b, 0.42, 0.07); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 2; b.rod(M.gold, 0.04, [Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.04], [Math.cos(a) * Rr, Math.sin(a) * Rr, -0.56], { seg: 5 }); } }); b.part('rays', [0, 0, -0.06], () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.at([Math.cos(a) * (Rr + 0.16), Math.sin(a) * (Rr + 0.16), 0], () => b.ext(i % 2 ? RAY : M.lRed, [[-0.13, 0], [0.13, 0], [0, i % 2 ? 0.46 : 0.3]], 0.1, { b: 0 }), [0, 0, a - Math.PI / 2]); } }); }
        b.anchor('eye', 0, 0, v === 3 ? 0.72 : 0.12); b.anchor('gl', -Rr * 0.6, Rr * 0.7, 0.12);
      });
    }));
    if (v >= 2) b.light = { anchor: 'eye', color: '#ffb347', intensity: 5, radius: 5, night: 0.4 };
    return (r, f, fx) => { const h = r.j('head'), j = f.nt ? 0.012 * Math.sin(f.t * 40) * f.ramp : 0; r.j('turret').ry = f.aim + f.dis * wob(f.t, 1.5) * 0.4 + (f.nt ? 0 : 0.12 * Math.sin(f.t * 0.6 + f.seed)); h.rx = -f.pitch + droop(f) * 0.6 + j; h.s = 1 + 0.05 * f.ramp; r.j('g1').rz = f.spin * (0.5 + 2 * f.ramp); r.j('g2').rz = -f.spin * (0.64 + 2.6 * f.ramp); r.j('eyeP').ry = f.nt ? 0 : 0.18 * Math.sin(f.t * 0.9); r.j('small').z = 0.05 * Math.sin(f.t * 1.6) - 0.1 * f.ramp; r.j('rays').rz = f.spin * (0.25 + 0.9 * f.ramp); beam(r, f, fx, [0.3, 0.38, 0.5][v - 1]); glint(r, f, fx, 'gl', 0.5, 2.9); };
  }
  if (v === 4) { // ---- Prism
    const y0 = stand(b, 4, M.lNavy, EMER), yc = 2.75; b.drop(1, () => { b.lathe(M.gold, [[0, y0], [0.66, y0], [0.62, y0 + 0.16], [0.3, y0 + 0.34], [0.24, y0 + 0.62], [0.52, y0 + 0.78], [0.52, y0 + 0.9], [0, y0 + 0.9]], 0, 0, 0); });
    b.drop(2, () => { b.part('frame', [0, yc, 0], () => { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; b.tube(i ? M.gold : M.gold, 0.075, [[Math.sin(a) * 0.4, -1.34, Math.cos(a) * 0.4], [Math.sin(a) * 1.14, -0.7, Math.cos(a) * 1.14], [Math.sin(a) * 1.14, 0.62, Math.cos(a) * 1.14], [Math.sin(a) * 0.28, 1.28, Math.cos(a) * 0.28]], { n: 10, seg: 6 }); b.at([Math.sin(a) * 1.18, 0, Math.cos(a) * 1.18], () => { b.at([0, 0, 0], () => b.torus([M.lRed, M.lYellow, M.lBlue][i], 0.3, 0.075, 0, 0, 0, { seg: 16 }), [Math.PI / 2, 0, 0]); b.glass(() => b.ball(glassS(['#ffc0c0', '#fff0b0', '#b8d8ff'][i], 2, 0.5, 0, 0.3), [0.28, 0.28, 0.08], 0, 0, 0, { unit: true, seg: 14 })); b.anchor('l' + i, 0, 0, 0.1); }, [0, a, 0]); } b.lathe(M.gold, [[0, 1.2], [0.36, 1.2], [0.36, 1.32], [0.12, 1.4], [0, 1.42]], 0, 0, 0); b.ball(M.lRed, 0.17, 0, 1.54, 0); }); });
    b.at([0, yc, 0], () => b.drop(3, () => b.part('prism', [0, 0, 0], () => { b.glass(() => b.facets(glassS('#f2fbff', 3, 0.9, 0, 0.6), 3, [[0.012, -1.16], [0.66, -0.74], [0.66, 0.72], [0.012, 1.14]])); b.anchor('eye', 0, 0, 0); b.anchor('gl', 0.1, 0.72, 0.6); })));
    return (r, f, fx) => { const s = f.spin * 0.7 + f.ramp * 0; r.j('prism').ry = -s * 1.6; r.j('prism').y = 0.06 * Math.sin(f.t * 1.5) - droop(f) * 0.2; r.j('prism').rz = droop(f) * 0.2; r.j('frame').ry = f.aim * 0.999 + (f.nt ? 0 : f.spin * 0.25); glint(r, f, fx, 'gl', 0.6, 1.9); if (!on(r, f, fx)) return; const day = 1 - f.dis; r.at('eye', _a); 
      for (let i = 0; i < 3; i++) { r.at('l' + i, _b); fx.ribbon(R.RAINBOW, _a, _b, null, 0.05, 0.24, COL.gold, 0.8 * day, i); if (i < f.nt) { const t = f.targets[i]; fx.ribbon(R.BEAM, _b, t, null, 0.2, 0.13 + 0.08 * f.ramp, i === 0 ? COL.red : i === 1 ? COL.sun : COL.cyan, 0.6 + 0.4 * f.ramp, f.seed + i * 0.37); burn(fx, t, 0.75 + 0.3 * f.ramp, f, i); fx.sprite(Q.FLARE, _b, 0.42 + 0.3 * f.ramp, COL.white, day, 0, f.t, 0.4); } }
      if (!f.nt) { const o = r.root.position; for (let i = 0; i < 3; i++) { r.at('l' + i, _b); _c.set(_b.x + (_b.x - o.x) * 0.8, o.y + 0.06, _b.z + (_b.z - o.z) * 0.8); fx.ribbon(R.RAINBOW, _b, _c, null, 0.1, 0.42, COL.gold, 0.55 * day * (1 - 0.8 * f.night), i + 3); } } };
  }
  // ---- Sun Mirror
  const y0 = stand(b, 5, M.orange, M.lYellow), yc = 2.8, SUN = metal('#ffd23a', 0.86); b.drop(1, () => { b.lathe(EMER, [[0, y0], [0.62, y0], [0.66, y0 + 0.14], [0.34, y0 + 0.34], [0.26, y0 + 0.56], [0, y0 + 0.56]], 0, 0, 0); });
  b.drop(2, () => b.part('turret', [0, y0 + 0.5, 0], () => { b.cyl(M.gold, 0.32, 0.26, 0.2); for (const s of [1, -1]) { b.tube(M.gold, 0.1, [[0, 0.1, -0.1], [s * 0.7, 0.42, -0.16], [s * 1.18, 1.2, -0.16], [s * 1.2, yc - y0 - 0.5, 0]], { n: 9, seg: 6 }); b.ball(M.lRed, 0.17, s * 1.2, yc - y0 - 0.5, 0); }
    b.part('head', [0, yc - y0 - 0.5, 0], () => { b.at([0, 0, -0.12], () => { b.lathe(SUN, [[0, -0.16], [0.6, -0.1], [1.0, 0.12], [1.06, 0.18], [1.0, 0.24], [0.86, 0.16], [0.42, 0.02], [0, -0.02]], 0, 0, 0, { seg: 32 }); }, [Math.PI / 2, 0, 0]); b.at([0, 0, 0.02], () => { b.ball(gloss('#ffc22e', 0.45), [0.6, 0.6, 0.34], 0, 0, 0, { seg: 26, ink: 'sun', inkA: 1.9 }); }); b.part('rays', [0, 0, -0.1], () => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, big = i % 2 === 0; b.at([Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0], () => b.ext(big ? M.lRed : M.lYellow, big ? [[-0.2, 0], [0.2, 0], [0.13, 0.28], [0.02, 0.56], [-0.05, 0.3]] : [[-0.13, 0], [0.13, 0], [0, 0.34]], 0.12, { b: 0.015 }), [0, 0, a - Math.PI / 2]); } }); b.anchor('eye', 0, 0, 0.5); b.anchor('gl', -0.6, 0.62, 0.3); }); }));
  b.light = { anchor: 'eye', color: '#ffb340', intensity: 9, radius: 7, night: 0.4 }; void circle; void star; void DARK; void glow;
  return (r, f, fx) => { const h = r.j('head'), rs = r.j('rays'); r.j('turret').ry = f.aim + f.dis * wob(f.t, 1.5) * 0.4 + (f.nt ? 0 : 0.16 * Math.sin(f.t * 0.6 + f.seed)); h.rx = -f.pitch + droop(f) * 0.65; h.s = 1 + 0.04 * Math.sin(f.t * 2.2) * +(f.nt === 0) + f.ramp * 0.06; rs.rz = f.spin * (0.3 + 0.8 * f.ramp); rs.s = 1 + 0.09 * f.ramp + 0.03 * Math.sin(f.t * 5); void boing; void clamp01; glint(r, f, fx, 'gl', 0.7, 2.4); if (!on(r, f, fx)) return; const day = 1 - f.dis; r.at('eye', _a);  if (f.nt) { const t = f.targets[0]; fx.ribbon(R.WIDEBEAM, _a, t, null, 0.62, 0.5, COL.sun, day, f.seed); burn(fx, t, 1.5, f, 0); fx.sprite(Q.FLARE, _a, 0.95 + 0.5 * f.ramp, COL.gold, day, 0, f.t * 0.6, 0.5); } };
};
