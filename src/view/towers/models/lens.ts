/** Burning glass: a reading glass on gimbals. 3: armillary sphere. 4a: cut prism with three small lenses. 4b: sunburst mirror. */
import * as THREE from 'three';
import { circle, turned, type Mod, type V2, type V3 } from '../mod';
import type { Build, Frame, Rig } from '../rig';
import { M, felt, hot, metal, paint, type Surf } from '../surf';
import { glassS } from '../glass';
import { Q, R, type TowerFx } from '../fx';
import { TAU, ease, gear, plinth, screw, wob } from '../parts';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), SUN = new THREE.Color('#ffb648'), HOT = new THREE.Color('#ff7420'), GOLDW = new THREE.Color('#ffd68a');
const RB = ['#ff4a3a', '#6dff6a', '#4a8bff'].map((c) => new THREE.Color(c));
/** biconvex lens in a brass rim, axis = +Z, centre at origin */
function glassLens(b: Mod, Rr: number, rim: number, S: Surf = M.brass, tint = '#d3ece0'): void {
  b.at([0, 0, 0], () => {
    b.torus(S, Rr + rim * 0.7, rim, 0, 0, 0, { seg: 44, ry: rim * 1.25 }); b.torus(M.gold, Rr + rim * 1.7, rim * 0.28, 0, 0, 0, { seg: 44 }); b.torus(M.brassOld, Rr - rim * 0.12, rim * 0.35, 0, 0, 0, { seg: 44, ry: rim * 0.9 });
    const p: V2[] = [], n = 7, B = Rr * 0.3; for (let i = 0; i <= n; i++) { const t = i / n; p.push([Rr * Math.sin((t * Math.PI) / 2), -B * Math.cos((t * Math.PI) / 2)]); } for (let i = n - 1; i >= 0; i--) { const t = i / n; p.push([Rr * Math.sin((t * Math.PI) / 2), B * Math.cos((t * Math.PI) / 2)]); }
    b.glass(() => b.lathe(glassS(tint, 2, 1, 0, 0.05), p, 0, 0, 0, { b: 0, seg: 40, lpWorld: true }));
  }, [Math.PI / 2, 0, 0]);
}
/** U-fork standing on the origin, trunnions at height h, half width w */
function fork(b: Mod, S: Surf, h: number, w: number, r = 0.06): void { b.tube(S, r, [[-w, h, 0], [-w, h * 0.62, 0], [-w * 0.78, h * 0.26, 0], [0, 0.05, 0], [w * 0.78, h * 0.26, 0], [w, h * 0.62, 0], [w, h, 0]], { n: 26 }); for (const s of [1, -1]) { b.at([s * w, h, 0], () => { b.lathe(M.brass, [[0, -0.09], [r * 2, -0.09], [r * 2, 0.06], [r * 1.1, 0.12], [0, 0.12]], 0, 0, 0, { b: 0.015 }); b.lathe(M.gold, [[0, 0.1], [r * 0.9, 0.12], [r * 0.9, 0.2], [0, 0.22]], 0, 0, 0); }, [0, 0, (-s * Math.PI) / 2]); } b.lathe(S, turned([[0, 0], [r * 3, 0], [r * 2.4, 0.06], [r * 1.5, 0.12], [0, 0.16]], 3), 0, 0, 0, { b: 0 }); }
/** black turned reading-glass handle standing up from the origin, height h */
function handle(b: Mod, h: number, k = 1): void { b.lathe(M.rosewood, turned([[0, 0], [0.24 * k, 0], [0.3 * k, h * 0.08], [0.2 * k, h * 0.2], [0.15 * k, h * 0.38], [0.19 * k, h * 0.62], [0.2 * k, h * 0.74], [0.13 * k, h * 0.86]], 4), 0, 0, 0, { b: 0, seg: 24 }); b.lathe(M.brass, [[0, h * 0.84], [0.155 * k, h * 0.84], [0.18 * k, h * 0.88], [0.15 * k, h * 0.93], [0.17 * k, h], [0, h]], 0, 0, 0, { b: 0.012, seg: 24 }); b.torus(M.brass, 0.3 * k, 0.03, 0, h * 0.08, 0); }
function dialPlate(b: Mod, r: number, y: number): void { b.lathe(M.brassOld, [[0, 0], [r, 0], [r, 0.06], [r * 0.94, 0.09], [0, 0.09]], 0, y, 0, { seg: 40, b: 0.012 }); b.at([0, y + 0.092, 0], () => b.ext(metal('#e9c26c', 0.28, 0.3), circle(r * 0.93, 40), 0.01, { b: 0, ink: 'sundial', inkBox: [-r * 0.94, -r * 0.94, r * 0.94, r * 0.94] }), [-Math.PI / 2, 0, 0]); }

export const lens: Build = (b, v) => {
  const GR = paint('#2b5a47', 0.9, 0.3);
  if (v <= 3) {
    const Rr = [0.68, 0.78, 0.86][v - 1], cy = [1.86, 2.34, 2.98][v - 1]; let y = 0;
    b.drop(0, () => { plinth(b, M.oak, [1.04, 1.12, 1.16][v - 1], 0.22, 0, { band: M.brass }); });
    if (v === 1) { b.drop(1, () => { b.lathe(felt('#3f6b4c'), [[0, 0], [0.8, 0], [0.8, 0.04], [0, 0.04]], 0, 0.22, 0, { seg: 36, b: 0.01 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; screw(b, M.brass, 0.05, Math.sin(a) * 0.92, 0.22, Math.cos(a) * 0.92); } }); y = 0.25; }
    if (v === 2) { b.at([0, 0.22, 0], () => b.drop(1, () => { b.lathe(GR, [[0, 0], [0.98, 0], [0.98, 0.3], [0, 0.3]], 0, 0, 0, { seg: 40 }); b.torus(M.gold, 0.985, 0.025, 0, 0.05, 0, { seg: 40 }); b.torus(M.gold, 0.985, 0.025, 0, 0.26, 0, { seg: 40 }); dialPlate(b, 0.93, 0.3); b.at([0, 0.39, -0.35], () => b.ext(M.brass, [[0, 0], [0.42, 0], [0, 0.34]], 0.035, { b: 0.008 }), [0, Math.PI / 2, 0]); })); y = 0.6; }
    if (v === 3) { b.at([0, 0.22, 0], () => b.drop(1, () => { b.lathe(GR, [[0, 0], [1.02, 0], [1.02, 0.4], [0, 0.4]], 0, 0, 0, { seg: 8, b: 0.03 }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; b.at([Math.sin(a) * 0.945, 0.2, Math.cos(a) * 0.945], () => b.at([0, 0, 0], () => { b.lathe(M.gold, [[0, 0], [0.12, 0], [0.1, 0.03], [0, 0.03]], 0, 0, 0, { seg: 16, b: 0.006 }); b.facets(hot('#ffb648', 0.12, 0.35), 8, [[0.075, 0.02], [0.05, 0.06], [0, 0.07]]); }, [Math.PI / 2, 0, 0]), [0, a, 0]); } b.torus(M.gold, 1.0, 0.03, 0, 0.42, 0, { seg: 8 }); b.lathe(M.oak, [[0, 0.4], [0.94, 0.4], [0.94, 0.52], [0, 0.52]], 0, 0, 0, { seg: 40 }); dialPlate(b, 0.86, 0.52); })); y = 0.82; }
    const hh = cy - Rr - 0.34 - y; b.at([0, y, 0], () => b.drop(2, () => handle(b, hh, v === 3 ? 1.15 : 1)));
    b.part('turret', [0, y + hh, 0], () => { const h = cy - y - hh;
      b.drop(3, () => fork(b, M.brass, h, Rr + 0.24, 0.055 + v * 0.004)); b.drop(4, () => b.part('lens', [0, h, 0], () => { glassLens(b, Rr, 0.055 + 0.005 * v); for (const s of [1, -1]) b.at([s * (Rr + 0.08), 0, 0], () => b.cyl(M.brass, 0.05, 0.04, 0.16), [0, 0, (-s * Math.PI) / 2]); b.anchor('eye', 0, 0, 0.12);
        if (v >= 2) { b.tube(M.brass, 0.032, [[0, -Rr - 0.08, 0.02], [0, -Rr - 0.06, 0.4], [0, -Rr * 0.6, 0.72], [0, -0.3, 0.78]], { n: 10 }); b.at([0, 0, 0.78], () => { glassLens(b, 0.24, 0.032, M.copper, '#fff0d0'); }); b.ball(M.gold, 0.07, 0, -Rr - 0.09, 0.02); b.anchor('eye', 0, 0, 0.86); } }));
      if (v === 3) b.drop(5, () => { const A = Rr + 0.42; b.at([0, h, 0], () => { b.part('ringA', [0, 0, 0], () => { b.at([0, 0, 0], () => { const flat = metal('#ecc066', 0.2, 0.35); b.lathe(flat, [[A, -0.055], [A + 0.045, -0.055], [A + 0.045, 0.055], [A, 0.055], [A, -0.055]], 0, 0, 0, { seg: 56, b: 0.01 }); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b.box(M.brassOld, 0.012, i % 2 ? 0.05 : 0.09, 0.012, Math.sin(a) * (A + 0.048), i % 2 ? -0.025 : -0.045, Math.cos(a) * (A + 0.048), { b: 0 }); } }, [0, 0, 0.41]); });
        b.part('ringB', [0, 0, 0], () => { b.at([0, 0, 0], () => b.torus(M.gold, A - 0.07, 0.03, 0, 0, 0, { seg: 56 }), [Math.PI / 2, 0, 0]); for (const s of [1, -1]) b.ball(M.gold, 0.075, 0, s * (A - 0.07), 0); const sf: V2[] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, q = i % 2 ? 0.17 : 0.27; sf.push([Math.sin(a) * q, Math.cos(a) * q]); } b.at([0, A + 0.13, 0], () => { b.ext(M.gold, sf, 0.05, { b: 0.012 }); b.ball(M.brass, [0.13, 0.13, 0.07], 0, 0, 0); }); }); }); });
    });
    return (r, f, fx) => { const t = r.j('turret'), l = r.j('lens'); t.ry = f.aim; l.rx = -f.pitch + f.dis * 1.1 + (f.ramp > 0.02 ? 0 : Math.sin(f.t * 0.8) * 0.06) + f.dis * wob(f.t, 3) * 0.1; r.j('ringA').ry = f.spin * 0.35; r.j('ringB').ry = -f.spin * 0.5; beam(r, f, fx, Rr * 0.3, 1); };
  }
  if (v === 4) { // ---- Prism
    b.drop(0, () => { plinth(b, M.oak, 1.16, 0.24, 0, { band: M.brass }); b.lathe(GR, [[0, 0.24], [1.02, 0.24], [1.02, 0.72], [0, 0.72]], 0, 0, 0, { seg: 8, b: 0.03 }); b.torus(M.gold, 1.0, 0.03, 0, 0.74, 0, { seg: 8 }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; b.at([Math.sin(a) * 0.945, 0.48, Math.cos(a) * 0.945], () => b.at([0, 0, 0], () => { b.lathe(M.gold, [[0, 0], [0.14, 0], [0.12, 0.03], [0, 0.03]], 0, 0, 0, { seg: 16, b: 0.006 }); b.facets(hot(['#ff4a3a', '#ffb648', '#6dff6a', '#4a8bff'][i % 4], 0.12, 0.35), 8, [[0.09, 0.02], [0.06, 0.07], [0, 0.085]]); }, [Math.PI / 2, 0, 0]), [0, a, 0]); } });
    b.at([0, 0.74, 0], () => { b.drop(1, () => dialPlate(b, 0.92, 0)); b.drop(2, () => handle(b, 1.35, 1.35)); });
    b.part('arms', [0, 2.09, 0], () => b.drop(3, () => { b.lathe(M.brass, turned([[0, 0], [0.34, 0], [0.4, 0.08], [0.3, 0.16], [0.16, 0.2]], 3), 0, 0, 0, { b: 0 }); for (let i = 0; i < 3; i++) b.at([0, 0, 0], () => { b.tube(M.brass, (t) => 0.06 - 0.02 * t, [[0, 0.1, 0.25], [0, 0.0, 0.68], [0, 0.16, 1.06], [0, 0.55, 1.18]], { n: 14 }); b.at([0, 0.88, 1.18], () => { glassLens(b, 0.3, 0.036, M.brass); }); b.anchor('l' + i, 0, 0.88, 1.18); }, [0, (i / 3) * TAU, 0]); }));
    b.part('cage', [0, 2.09, 0], () => b.drop(4, () => { for (let i = 0; i < 3; i++) { b.at([0, 0, 0], () => { b.tube(M.brass, 0.042, [[0, 0.16, 0.2], [0, 0.4, 0.68], [0, 1.2, 0.8], [0, 2.02, 0.68], [0, 2.3, 0.22], [0, 2.36, 0]], { n: 20 }); }, [0, (i / 3) * TAU + Math.PI / 3, 0]); } b.torus(M.gold, 0.79, 0.03, 0, 1.2, 0, { seg: 40 }); b.lathe(M.gold, turned([[0, 2.32], [0.14, 2.34], [0.16, 2.42], [0.06, 2.5], [0.1, 2.6], [0.05, 2.72], [0, 2.92]], 3), 0, 0, 0, { b: 0 }); }));
    b.part('prism', [0, 3.29, 0], () => b.drop(5, () => { b.glass(() => b.facets(glassS('#dff4ff', 3, 0.8, 0, 1), 3, [[0, -1.02], [0.68, -0.74], [0.68, 0.74], [0, 1.02]])); for (const s of [1, -1]) b.lathe(M.gold, [[0, 0.9], [0.09, 0.86], [0.12, 0.94], [0, 1.08]].map(([q, y]) => [q, y * s] as V2).sort((p, q) => p[1] - q[1]), 0, 0, 0, { b: 0 }); b.anchor('eye', 0, 0, 0); }));
    b.light = { anchor: 'eye', color: '#fff0d8', intensity: 5, radius: 7, night: 0.3 };
    return (r, f, fx) => { r.j('prism').ry = f.spin * 0.6; r.j('cage').ry = -f.spin * 0.12; r.j('arms').ry = f.aim + Math.sin(f.t * 0.3) * 0.15; const pr = r.j('prism'); pr.y = Math.sin(f.t * 1.2) * 0.03 - f.dis * 0.25; pr.rz = f.dis * 0.3;
      if (!fx || !f.live || r.age < 1) return; const day = (1 - f.night * 0.6) * (1 - f.dis); r.at('eye', _a); fx.sprite(Q.FLARE, _a, 0.75 + f.ramp * 0.5, GOLDW, (0.18 + f.ramp * 0.6) * day, f.t * 0.1, 0, 0.7);
      for (let i = 0; i < 3; i++) { r.at('l' + i, _b); fx.ribbon(R.RAINBOW, _a, _b, null, 0.03, 0.2, GOLDW, (0.45 + f.ramp * 0.5) * day, i); }
      for (let i = 0; i < f.nt; i++) { r.at('l' + (i % 3), _b); shaft(fx, _b, f.targets[i], RB[i % 3], 0.16, 0.1, (0.5 + f.ramp * 0.9) * day, f, i); }
      if (!f.nt) { const o = r.root.position; for (let i = 0; i < 3; i++) { r.at('l' + i, _b); _c.set(_b.x + (_b.x - o.x) * 0.9, o.y + 0.05, _b.z + (_b.z - o.z) * 0.9); fx.ribbon(R.RAINBOW, _b, _c, null, 0.06, 0.3, GOLDW, 0.16 * day, i + 3); } } };
  }
  // ---- Sun mirror
  const gold = metal('#ffd27a', 0.16, 0.2), mir = metal('#fff0cc', 0.045, 0.05);
  b.drop(0, () => { plinth(b, M.oak, 1.16, 0.26, 0, { band: M.brass }); b.lathe(GR, [[0, 0.26], [1.0, 0.26], [0.92, 0.5], [0.92, 0.74], [1.0, 0.84], [0, 0.84]], 0, 0, 0, { seg: 40, b: 0.03 }); b.torus(M.gold, 0.93, 0.035, 0, 0.56, 0, { seg: 40 }); b.torus(M.gold, 0.93, 0.035, 0, 0.68, 0, { seg: 40 }); });
  b.at([0, 0.84, 0], () => { b.drop(1, () => dialPlate(b, 0.9, 0)); b.drop(2, () => handle(b, 1.0, 1.4)); });
  b.part('turret', [0, 1.84, 0], () => { const h = 1.86; b.drop(3, () => { fork(b, M.brass, h, 1.28, 0.085); b.at([0, 0.62, -0.3], () => b.part('gear', [0, 0, 0], () => gear(b, M.brass, 18, 0.34, 0.07, 5), [0, 0, 0])); });
    b.part('lens', [0, h, 0], () => {
      b.drop(4, () => { b.at([0, 0, 0], () => { const p: V2[] = [[0, -0.36], [0.5, -0.3], [0.9, -0.1], [1.08, 0.06], [1.14, 0.1], [1.12, 0.17], [1.04, 0.16], [0.98, 0.1]]; b.lathe(gold, p, 0, 0, 0, { b: 0, seg: 48 }); b.lathe(mir, [[1.0, 0.11], [0.88, 0.0], [0.7, -0.12], [0.45, -0.22], [0.2, -0.265], [0, -0.27]], 0, 0, 0, { b: 0, seg: 48 }); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b.ball(gold, 0.04, Math.sin(a) * 1.11, 0.15, Math.cos(a) * 1.11, { seg: 7 }); } }, [Math.PI / 2, 0, 0]); });
      b.drop(5, () => b.part('rays', [0, 0, 0], () => { for (let i = 0; i < 24; i++) b.at([0, 0, 0], () => { if (i % 2) b.ext(gold, [[-0.045, 1.16], [0.045, 1.16], [0.012, 1.46], [-0.012, 1.46]], 0.045, { b: 0.01 }); else { const L: V2[] = [], P: V2[] = []; for (let k = 0; k <= 8; k++) { const t = k / 8, x = Math.sin(t * 7.2) * 0.045 * (1 - t * 0.5), w = 0.085 * (1 - t) + 0.006, y = 1.14 + t * 0.56; L.push([x + w, y]); P.unshift([x - w, y]); } b.ext(gold, [...L, ...P], 0.055, { b: 0.012 }); } }, [0, 0, (i / 24) * TAU]); }));
      b.drop(6, () => { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; b.rod(M.brass, 0.022, [Math.sin(a) * 1.0, Math.cos(a) * 1.0, 0.12], [0, 0, 0.92]); } b.at([0, 0, 0.92], () => { b.ball(M.brass, 0.1, 0, 0, -0.05); b.at([0, 0, 0], () => b.facets(hot('#ff9a2a', 0.5, 0.22), 8, [[0.08, 0], [0.13, 0.06], [0.1, 0.13], [0, 0.17]]), [-Math.PI / 2, 0, 0]); }); b.anchor('eye', 0, 0, 0.75); b.anchor('dish', 0, 0, 0.12); });
      for (const s of [1, -1]) b.at([s * 1.12, 0, 0], () => b.cyl(M.brass, 0.07, 0.05, 0.18), [0, 0, (-s * Math.PI) / 2]);
    });
  });
  b.light = { anchor: 'eye', color: '#ffb648', intensity: 5, radius: 7, night: 0.4 }; const u: V3 = [0, 0, 0]; void u; void circle;
  return (r, f, fx) => { r.j('turret').ry = f.aim; const l = r.j('lens'); l.rx = -f.pitch * 0.9 + f.dis * 1.0 + (f.ramp > 0.02 ? 0 : -0.12 + Math.sin(f.t * 0.6) * 0.05); r.j('rays').rz = f.spin * 0.12; r.j('gear').rz = f.aim * 2; if (!fx || !f.live || r.age < 1) return;
    const day = (1 - f.night * 0.55) * (1 - f.dis); r.at('eye', _a); fx.sprite(Q.FLARE, _a, 0.9 + f.ramp, GOLDW, (0.25 + f.ramp * 0.9) * day, f.t * 0.13, 0, 0.6);
    if (f.nt) { r.at('dish', _b); const t = f.targets[0]; fx.ribbon(R.WIDEBEAM, _b, t, null, 0.85, 0.42, SUN, (0.35 + f.ramp * 0.5) * day, f.seed); fx.ribbon(R.BEAM, _a, t, null, 0.34, 0.2, HOT, (0.5 + f.ramp * 0.8) * day, f.seed + 0.4); burn(fx, t, 1.0, day, f, 0); } };
};
function shaft(fx: TowerFx, a: THREE.Vector3, t: THREE.Vector3, c: THREE.Color, w0: number, w1: number, I: number, f: Frame, i: number): void { fx.ribbon(R.BEAM, a, t, null, w0, w1, c, I, f.seed + i * 0.37); fx.sprite(Q.GLOW, a, w0 * 2.4, c, I * 0.5, 0, 0, 0.2); burn(fx, t, 0.5, I, f, i); }
/** white-hot point, licking sparks and a scorch on the ground */
function burn(fx: TowerFx, t: THREE.Vector3, k: number, I: number, f: Frame, i: number): void {
  const e = 0.35 + 0.65 * f.ramp; fx.sprite(Q.FLARE, t, (0.5 + 0.5 * e) * k * (0.92 + 0.08 * Math.sin(f.t * 31 + i)), SUN, 1.5 * e * I, f.t * 0.7, 0, 0.6); fx.sprite(Q.GLOW, t, 1.0 * k, HOT, 0.7 * e * I, 0, 0, 0.4);
  for (let q = 0; q < 3; q++) { const u = (f.t * 1.9 + q / 3 + i * 0.13) % 1, a = Math.floor(f.t * 1.9 + q / 3 + i * 0.13) * 2.4 + q; fx.sprite(Q.MOTE, { x: t.x + Math.sin(a) * u * 0.45 * k, y: t.y + u * 0.9 * k, z: t.z + Math.cos(a) * u * 0.45 * k }, 0.07, HOT, (1 - u) * 2.2 * I * e, 0); }
}
function beam(r: Rig, f: Frame, fx: TowerFx | null, w: number, k: number): void {
  if (!fx || !f.live || r.age < 1) return; const day = (1 - f.night * 0.55) * (1 - f.dis); r.at('eye', _a); fx.sprite(Q.GLOW, _a, w * 2.6, GOLDW, (0.10 + f.ramp * 0.55) * day, 0, 0, 0.25);
  for (let i = 0; i < f.nt; i++) shaft(fx, _a, f.targets[i], SUN, w * (0.6 + 0.4 * f.ramp), 0.07 + 0.09 * f.ramp, (0.45 + ease(f.ramp) * 1.1) * day * k, f, i);
}
