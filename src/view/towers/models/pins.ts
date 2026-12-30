/** Pin barricade: eighty-four dressmaker's pins, bent on purpose. Spans local X (the road runs along Z). 4a: safety-pin rose hedge. 4b: flypaper arch. */
import * as THREE from 'three';
import { circle, turned, type Mod, type V2, type V3 } from '../mod';
import type { Anim, Build, Frame, Rig } from '../rig';
import { M, foil, cloth, honey, leaf, metal, paint, paper, type Surf } from '../surf';
import { Q, type TowerFx } from '../fx';
import { TAU, button, clamp01, lash, pal, pennant, pin, reel, wob } from '../parts';

const _a = new THREE.Vector3(), GOLDC = new THREE.Color('#ffc860');
const STEEL = metal('#dfe3ea', 0.16, 0.2), CLASP = [foil('#e4e8ee', 0.36, 0.1), foil('#ffd27a', 0.34, 0.1)];
/** a cheval-de-frise star at x: n pins crossing at height c, leaning both ways */
function cross(b: Mod, x: number, c: number, L: number, spread: number, k: number, name: string, r = 0.034): void {
  b.at([x, 0, 0], () => b.part(name, [0, 0, 0], () => { const n = 2 + (k % 2); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, jx = b.rng.range(-0.16, 0.16), z = spread * (n === 3 && i === 2 ? 0.15 : 1), T: V3 = [jx * 0.4 - 0.05 * s, 0.0, s * z], up = L / c, E: V3 = [jx - 0.05 * s * (1 - up) - jx * 0.4 * (up - 1), L, s * z * (1 - up)]; pin(b, T, E, pal.head[(k * 2 + i) % 6], r, r * 3.9); } lash(b, k % 2 ? M.thRed : M.thCream, [0, c, 0], [1, 0, 0], 0.13, 0.2); }));
}
function needle(b: Mod, y: number, w: number, S: Surf, r: number, z = 0): void { b.span([-w, y, z], [w, y, z], (l) => { b.lathe(S, [[0, 0], [r, 0.16], [r, l], [0, l]], 0, 0, 0, { b: 0.005, seg: 10 }); b.lathe(paint('#b8302a', 0.8, 0.3), [[0, l - 0.06], [r * 2.6, l - 0.05], [r * 2.8, l + 0.04], [r * 1.2, l + 0.12], [0, l + 0.13]], 0, 0, 0, { b: 0.012, seg: 14 }); }); }
function cork(b: Mod, x: number, r: number, h: number): void { b.at([x, 0, 0], () => { b.lathe(M.cork, [[0, 0], [r, 0], [r * 0.84, h], [0, h]], 0, 0, 0, { b: 0.03, seg: 20 }); b.torus(M.thRed, r * 0.94, 0.022, 0, h * 0.42, 0, { seg: 20 }); b.torus(M.thRed, r * 0.93, 0.022, 0, h * 0.5, 0, { seg: 20 }); }); }
/** hook-and-eye chain between two points */
function eyes(b: Mod, a: V3, e: V3, n: number, sag: number): void { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.at([a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (e[2] - a[2]) * t], () => b.torus(M.black, 0.075, 0.018, 0, 0, 0, { seg: 8 }), [i % 2 ? 0.3 : 1.4, 0, 0.2]); } }
/** giant safety pin standing on its spring, clasp at the top; `open` swings the sharp arm out of the clasp */
function safety(b: Mod, h: number, S: Surf, open: number): void {
  const R = 0.14, w = 0.04; b.at([0, R + 0.02, 0], () => {
    b.at([0, 0, 0], () => { for (let i = -1; i <= 1; i++) b.torus(S, R, w, 0, i * 0.072, 0, { seg: 13 }); }, [Math.PI / 2, 0, 0]); b.tube(S, w, [[-R, 0, 0.07], [-R * 1.3, h * 0.4, 0.03], [-0.17, h * 0.86, 0]], { n: 6 });
    b.tube(S, (t) => w * (open > 0.01 && t > 0.82 ? (1 - t) * 5 + 0.1 : 1), [[R, 0, -0.07], [R * 1.3 + open * 0.22, h * 0.42, -0.03], [0.17 + open * 0.62, h * (open > 0.01 ? 0.95 : 0.86), 0.0]], { n: 9 });
    b.at([0, h * 0.78, 0], () => { const W = 0.265, S2 = S === STEEL ? CLASP[0] : CLASP[1], o: V2[] = [[-W, 0.03], [-W + 0.04, -0.01], [-0.07, -0.01], [-0.03, 0.045], [0.03, 0.045], [0.07, -0.01], [W - 0.04, -0.01], [W, 0.03]]; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; o.push([Math.cos(a) * W, 0.17 + Math.sin(a) * 0.17]); } b.ext(S2, o, 0.17, { b: 0.04 }); b.at([0, 0.17, 0.082], () => b.ext(S, [[-0.15, -0.035], [0.15, -0.035], [0.17, 0], [0.15, 0.035], [-0.15, 0.035], [-0.17, 0]], 0.03, { b: 0.01 })); });
  });
}
function rose(b: Mod, S: Surf, r: number): void { b.ball(S, [r * 0.5, r * 0.55, r * 0.5], 0, r * 0.35, 0, { seg: 8 }); for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) b.at([0, 0, 0], () => b.sheet(S, 3, 2, (u, w) => { const x = (u - 0.5) * 2, q = r * (0.55 + 0.45 * k); return [x * q * 0.72 * Math.sin(w * 1.9 + 0.35), r * (0.1 + w * (0.95 - k * 0.35)), q * (0.35 + 0.65 * w) * (1 - 0.32 * x * x)]; }), [0, ((i + k * 0.5) / 5) * TAU, 0]); }

/** pieces work loose as hp falls: each joint pN has its own breaking point */
function battered(r: Rig, f: Frame, n: number, mode: 0 | 1 = 0): void {
  const k = f.chew < 0.6 ? Math.exp(-f.chew * 7) * Math.sin(f.chew * 46) : 0;
  for (let i = 0; i < n; i++) { const p = r.j('p' + i), brk = ((i * 5 + 2) % n) / n, d = clamp01((1 - f.hp - brk * 0.82) / 0.16), s = i % 2 ? 1 : -1, sway = Math.sin(f.t * 1.3 + i * 1.9) * 0.008; p.rx = k * 0.1 * s + sway + s * d * (mode ? 0.55 : 0.95); p.rz = k * 0.05 + s * d * 0.35 + wob(f.t + i * 7, 2) * 0.05 * (1 - f.hp); p.y = -d * 0.12; }
  const b = r.j('bar'); b.rz = (1 - f.hp) * -0.07 + k * 0.02; b.y = -(1 - f.hp) * 0.12; r.data.hurt = Math.max(0, Math.exp(-f.chew * 6)) * 0.7; void _a;
}
function twinkle(r: Rig, f: Frame, fx: TowerFx | null, w: number, y: number): void { if (!fx || !f.live || r.age < 1) return; const q = (f.t * 0.4 + f.seed * 0.23) % 1, c = Math.floor(f.t * 0.4 + f.seed * 0.23), o = r.root; if (q > 0.45) return; const x = Math.sin(c * 12.9) * w, u = Math.sin((q / 0.45) * Math.PI); _a.set(x, y + Math.cos(c * 7.7) * 0.25, 0.1).applyMatrix4(o.matrixWorld); fx.sprite(Q.SPARK, _a, 0.34 * u, GOLDC, 0.9 * u, 0, 0.3, 0.3); }

export const pins: Build = (b, v): Anim => {
  if (v === 1) {
    b.drop(0, () => { cork(b, -1.34, 0.24, 0.52); cork(b, 1.34, 0.24, 0.52); }, 1.2); b.at([0, 0, 0], () => b.drop(1, () => b.part('bar', [0, 0.74, 0], () => { b.at([0, -0.74, 0], () => { needle(b, 0.74, 1.62, M.birch, 0.05); for (const s of [1, -1]) b.stick(M.match, 0.09, [s * 1.34, 0.4, 0], [s * 1.34, 0.86, 0]); for (const s of [1, -1]) lash(b, M.rope, [s * 1.34, 0.74, 0], [1, 0, 0], 0.1, 0.16); }); }), 1.5));
    for (let i = 0; i < 7; i++) b.drop(2 + (i % 3), () => cross(b, (i - 3) * 0.37, 0.74, 1.34 + 0.16 * (i % 2), 0.46, i, 'p' + i), 1.8);
    return (r, f, fx) => { battered(r, f, 7); twinkle(r, f, fx, 1.2, 1.2); };
  }
  if (v === 2) {
    b.drop(0, () => { for (const s of [1, -1]) b.at([s * 1.38, 0, 0], () => { reel(b, 0, 0.28, 0.86, s > 0 ? M.windRed : M.windBlue); b.at([0, 0.86, 0], () => button(b, pal.button[1], 0.19, 4, M.thRed)); }); }, 1.2);
    b.drop(1, () => b.part('bar', [0, 0.82, 0], () => b.at([0, -0.82, 0], () => { needle(b, 0.82, 1.7, STEEL, 0.05); needle(b, 0.5, 1.5, M.birch, 0.042, 0.1); eyes(b, [-1.3, 0.62, 0.24], [1.3, 0.62, 0.24], 21, 0.12); })), 1.5);
    for (let i = 0; i < 9; i++) b.drop(2 + (i % 3), () => cross(b, (i - 4) * 0.295, 0.82, 1.58 + 0.2 * (i % 2), 0.52, i, 'p' + i, 0.037), 1.8);
    return (r, f, fx) => { battered(r, f, 9); twinkle(r, f, fx, 1.2, 1.4); };
  }
  if (v === 3) {
    b.drop(0, () => { for (const s of [1, -1]) b.at([s * 1.4, 0, 0], () => { reel(b, 0, 0.33, 0.82, M.windRed); reel(b, 0.82, 0.27, 0.72, M.windGold); b.at([0, 1.54, 0], () => { button(b, pal.button[2], 0.2, 4, M.thCream); b.rod(M.brass, 0.022, [0, 0, 0], [0, 0.95, 0]); b.ball(M.gold, 0.055, 0, 0.97, 0); b.at([0, 0.8, 0], () => pennant(b, cloth(s > 0 ? '#c23a30' : '#2f6da0', 0.5), s * 0.46, 0.26)); }); }); }, 1.4);
    b.drop(1, () => b.part('bar', [0, 0.9, 0], () => b.at([0, -0.9, 0], () => { for (const z of [0.3, -0.3]) needle(b, 0.9, 1.72, STEEL, 0.05, z); needle(b, 0.42, 1.5, M.birch, 0.045); eyes(b, [-1.2, 0.72, 0.46], [1.2, 0.72, 0.46], 20, 0.14); for (let i = 0; i < 5; i++) b.at([(i - 2) * 0.5, 0.9, 0.38], () => { b.at([0, 0, 0], () => button(b, pal.button[(i * 2) % 6], 0.13, 4, M.thCream), [Math.PI / 2, 0, 0]); }); })), 1.5);
    for (let i = 0; i < 10; i++) b.at([0, 0, i % 2 ? 0.3 : -0.3], () => b.drop(2 + (i % 3), () => cross(b, (i - 4.5) * 0.265, 0.9, 1.72 + 0.26 * (i % 3) * 0.7, 0.46, i, 'p' + i, 0.04), 1.8));
    b.drop(5, () => { for (const [x, s, S] of [[-0.75, 1, pal.button[0]], [0.05, -1, pal.button[2]], [0.8, 1, pal.button[3]]] as const) b.span([x - 0.3 * s, 0, -0.2], [x + 0.34 * s, 2.2, 0.24], (l) => { b.lathe(metal(s > 0 ? '#c9a2d8' : '#9fc6d8', 0.24, 0.1), [[0, 0], [0.05, 0.14], [0.05, l], [0, l]], 0, 0, 0, { b: 0.004, seg: 10 }); b.lathe(S, turned([[0, l - 0.05], [0.12, l - 0.03], [0.13, l + 0.03], [0.05, l + 0.12], [0, l + 0.14]], 2), 0, 0, 0, { b: 0, seg: 14 }); }); }, 2);
    return (r, f, fx) => { battered(r, f, 10); twinkle(r, f, fx, 1.3, 1.6); };
  }
  if (v === 4) { // ---- Rose hedge of safety pins
    const GOLDP = metal('#f3c765', 0.18, 0.3), VINE = leaf('#4d6b34', 0.15), LEAFS = [leaf('#4f7f3c', 0.6), leaf('#67964a', 0.6)], ROSES = [leaf('#c9263a', 0.5), leaf('#e2596b', 0.5), leaf('#a81a2e', 0.5)];
    b.drop(0, () => { for (const s of [1, -1]) b.at([s * 1.44, 0, 0], () => { b.lathe(M.clay, turned([[0, 0], [0.24, 0], [0.33, 0.42], [0.37, 0.44], [0.37, 0.54], [0.3, 0.54], [0.28, 0.44], [0, 0.42]], 1), 0, 0, 0, { b: 0.015, seg: 22 }); b.torus(M.gold, 0.345, 0.016, 0, 0.49, 0, { seg: 22 }); }); }, 1.2);
    for (let i = 0; i < 6; i++) b.at([(i - 2.5) * 0.46, 0, i % 2 ? 0.17 : -0.17], () => b.drop(1 + (i % 3), () => b.part('p' + i, [0, 0, 0], () => b.at([0, 0, 0], () => safety(b, [2.15, 2.6, 2.35][i % 3], i % 2 ? STEEL : GOLDP, [0, 0.7, 0, 0, 0.55, 0][i]), [0, (i % 2 ? 0.5 : -0.4) + (i > 2 ? Math.PI : 0), (i - 2.5) * -0.03])), 2.2));
    b.drop(4, () => b.part('bar', [0, 0.5, 0], () => b.at([0, -0.5, 0], () => { // three briars weaving through
      for (let k = 0; k < 3; k++) { const P = (t: number): V3 => [-1.46 + t * 2.92, 0.46 + Math.sin(t * Math.PI) * (0.45 + k * 0.5) + Math.sin(t * 13 + k * 2) * 0.13, Math.sin(t * 17 + k * 2.1) * 0.34]; const pts: V3[] = []; for (let i = 0; i <= 28; i++) pts.push(P(i / 28)); b.tube(VINE, (t) => 0.05 - 0.018 * Math.sin(t * Math.PI), pts, { raw: true, seg: 6 }); for (let i = 0; i < 20; i++) { const t = (i + 0.5) / 20, p = P(t), a = i * 2.4; b.span(p, [p[0] + Math.sin(a) * 0.16, p[1] + Math.cos(a) * 0.16, p[2] + Math.sin(a * 1.7) * 0.12], (l) => b.lathe(paint('#8a3b2a', 0.4, 0.4), [[0.024, 0], [0, l]], 0, 0, 0, { b: 0, seg: 5 })); }
        for (let i = 0; i < 12; i++) { const t = (i + 0.3 + k * 0.3) / 12.6, p = P(t), a = i * 2.1 + k; b.at(p, () => b.sheet(LEAFS[i % 2], 2, 4, (u, w) => { const x = (u - 0.5) * 2; return [x * 0.15 * Math.sin(w * 2.7 + 0.25), w * 0.3, 0.05 + w * 0.2 - x * x * 0.04]; }, { fl: (_u, w) => w * 0.3 }), [0.5, a, 0.4 * Math.sin(a)]); } for (let i = 0; i < 4; i++) { const t = (i + 0.35 + k * 0.32) / 4.2, p = P(t); b.at([p[0], p[1] + 0.03, p[2] + (p[2] > 0 ? 0.07 : -0.07)], () => rose(b, ROSES[(i + k) % 3], 0.19), [p[2] > 0 ? 0.6 : -0.6, i, 0]); } } })), 1.6);
    return (r, f, fx) => { battered(r, f, 6, 1); twinkle(r, f, fx, 1.2, 1.5); };
  }
  // ---- Flypaper arch
  const CARD = [paint('#c4372e', 0.2, 0.5), paint('#e0a732', 0.2, 0.5)], HN = honey('#e39a1c'); b.drop(0, () => { for (const s of [1, -1]) b.at([s * 1.5, 0, 0], () => { b.lathe(M.mahogany, [[0, 0], [0.32, 0], [0.32, 0.1], [0.25, 0.18], [0.22, 0.4], [0, 0.4]], 0, 0, 0, { seg: 24, b: 0.02 }); b.torus(M.brass, 0.26, 0.024, 0, 0.19, 0, { seg: 24 }); }); }, 1.2);
  b.drop(1, () => { const pts: V3[] = [[-1.5, 0.36, 0], [-1.5, 1.6, 0], [-1.42, 2.36, 0], [-1.0, 2.82, 0], [0, 3.02, 0], [1.0, 2.82, 0], [1.42, 2.36, 0], [1.5, 1.6, 0], [1.5, 0.36, 0]]; b.tube(M.brass, 0.066, pts, { n: 46 }); for (const s of [1, -1]) { b.torus(M.gold, 0.085, 0.03, s * 1.5, 1.2, 0, { seg: 14 }); b.tube(M.brass, 0.03, [[s * 1.47, 2.1, 0], [s * 1.12, 2.12, 0], [s * 1.02, 2.4, 0], [s * 1.2, 2.5, 0], [s * 1.26, 2.34, 0]], { n: 14 }); b.ball(M.gold, 0.055, s * 1.26, 2.33, 0, { seg: 8 }); } b.lathe(M.gold, turned([[0, 2.98], [0.12, 3.0], [0.14, 3.1], [0.05, 3.2], [0.09, 3.3], [0, 3.42]], 3), 0, 0, 0, { b: 0, seg: 16 }); b.rod(M.brass, 0.024, [-1.42, 2.3, 0], [1.42, 2.3, 0]); });
  const fly = (): void => { b.ball(M.black, [0.04, 0.034, 0.062], 0, 0.03, 0, { seg: 8 }); b.ball(paint('#5a1f1a', 1), 0.028, 0, 0.035, 0.066, { seg: 7 }); for (const s of [1, -1]) b.sheet(paper('#cfd6d8'), 2, 3, (u, w) => [s * (0.015 + w * 0.07 + (u - 0.5) * 0.05 * w), 0.06, -w * 0.085]); };
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.41, y0 = 2.98 - Math.pow(Math.abs(x) / 1.5, 2.4) * 0.55, len = [2.15, 2.4, 2.2, 2.45, 2.25, 2.4, 2.1][i]; b.at([x, y0, 0], () => b.drop(2 + (i % 3), () => b.part('p' + i, [0, 0, 0], () => { const S = CARD[i % 2]; b.rod(M.thCream, 0.012, [0, 0.02, 0], [0, -0.2, 0], { seg: 5 }); b.lathe(S, [[0, -0.42], [0.09, -0.42], [0.09, -0.16], [0, -0.16]], 0, 0, 0, { seg: 14, b: 0.012 }); b.lathe(M.cream, [[0.093, -0.33], [0.093, -0.25]], 0, 0, 0, { seg: 14, b: 0 }); const L = len - 0.62, W = 0.15, tw = 1.7 + (i % 3) * 0.3; const H = (t: number, s: number): V3 => { const a = t * TAU * tw + i, q = W * (0.75 + 0.35 * Math.sin(t * Math.PI)); return [Math.sin(a) * q * s, -0.42 - t * L, Math.cos(a) * q * s]; }; b.sheet(HN, 2, 40, (u, t) => H(t, (u - 0.5) * 2), { fl: (_u, t) => t * 0.10 }); for (let k = 0; k < 2; k++) { const t = 0.28 + k * 0.38 + (i % 3) * 0.07, a = t * TAU * tw + i; b.at(H(t, 0.45), () => fly(), [Math.PI / 2 * (k % 2 ? 1 : -1), a, k]); } b.lathe(S, [[0, -0.09], [0.075, -0.09], [0.075, 0.0], [0, 0.0]], 0, -0.42 - L, 0, { seg: 12, b: 0.01 }); }))); }
  void circle; b.anchor('mid', 0, 2, 0);
  return (r, f, fx) => { const k = f.chew < 0.8 ? Math.exp(-f.chew * 5) * Math.sin(f.chew * 30) : 0; for (let i = 0; i < 7; i++) { const p = r.j('p' + i), brk = ((i * 5 + 2) % 7) / 7, d = clamp01((1 - f.hp - brk * 0.82) / 0.16); p.rx = Math.sin(f.t * 1.1 + i * 0.8) * 0.055 + k * 0.25 * (i % 2 ? 1 : -1); p.rz = Math.sin(f.t * 0.8 + i * 1.3) * 0.03; p.ry = Math.sin(f.t * 0.5 + i) * 0.35 + f.spin * 0.25; p.sy = 1 - d * 0.62; } r.data.hurt = Math.max(0, Math.exp(-f.chew * 6)) * 0.7; twinkle(r, f, fx, 1.2, 1.6); };
};
