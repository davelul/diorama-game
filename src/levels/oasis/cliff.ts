/** The rose cliff and the front somebody carved into it: a house for the spring. Local façade frame: x right, y up from the porch floor, +z out into the court. */
import { Batch, Geo, ball, box, chain, cyl, extrude, lathe, log, ring, rope, sheet, stone, tube, type V2, type V3 } from '@/kit';
import { bench, bucket, ladder, tool } from '@/kit';
import { clamp, fbm2, noise2, smooth, lerp } from '@/core/math';
import type { Rng } from '@/core/rng';
import { CLIFF, CUT, FACADE, ground, rockTop } from './land';

const S = 'sandstone', W = FACADE.hw;
export const COURT = ground(FACADE.x + Math.sin(FACADE.rot) * 2.2, FACADE.z + Math.cos(FACADE.rot) * 2.2), FLOOR = COURT + 0.44;

// ---------------------------------------------------------------- the rock itself
const cell = (x: number, y: number): number => { let d = 9; const i = Math.floor(x), j = Math.floor(y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = i + a, q = j + b, u = p + noise2(p * 7.31 + 0.5, q * 3.17 + 0.5), v = q + noise2(p * 2.93 + 9.5, q * 5.71 + 4.5); d = Math.min(d, Math.hypot(u - x, v - y)); } return d; };
/** how far the face stands out from the cliff line */
function relief(s: number, y: number, y0: number): number {
  const w = y + fbm2(s * 0.09 + 4, y * 0.04, 2) * 1.6 + s * 0.03, L = w * 0.92, i = Math.floor(L), f = L - i, r = (k: number): number => noise2(k * 1.77 + 0.5, 8.5);
  const bed = lerp(r(i), r(i + 1), smooth(0.80, 1, f)) * 0.62 + 0.10 * Math.sin(f * 3.14) + lerp(noise2(Math.floor(L * 3.1) * 1.3 + 0.5, 2.5), noise2(Math.floor(L * 3.1) * 1.3 + 1.8, 2.5), smooth(0.7, 1, L * 3.1 - Math.floor(L * 3.1))) * 0.13;
  const g = fbm2(s * 0.21 + 11, y * 0.035, 3), gully = -1.25 * smooth(0.10, 0.34, -g) + 0.55 * smooth(0, 0.35, g);
  const soft = smooth(0.42, 0.75, noise2(i * 3.3 + 0.5, 1.5)), pocks = soft * 0.34 * smooth(0.44, 0.12, cell(s * 1.05, w * 1.35)) * smooth(-0.1, 0.12, fbm2(s * 0.2, y * 0.3 + 40, 2));
  return 0.10 + bed + gully - pocks - 0.075 * Math.max(0, y - y0) + fbm2(s * 1.3, y * 1.6, 2) * 0.10;
}
export function rockFace(b: Batch): void {
  // columns along the foot of the cliff
  interface Col { x: number; z: number; nx: number; nz: number; s: number; u: number }
  const cols: Col[] = []; let s = 0; const st = 0.19;
  for (let k = 0; k < CLIFF.length - 1; k++) { const [ax, az] = CLIFF[k], [bx, bz] = CLIFF[k + 1], l = Math.hypot(bx - ax, bz - az), n = Math.round(l / st); for (let i = 0; i < n; i++) { const t = i / n; cols.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, nx: -(bz - az) / l, nz: (bx - ax) / l, s: s + l * t, u: 99 }); } s += l; }
  const sm = cols.map((_, i) => { let x = 0, z = 0, X = 0, Z = 0, w = 0; for (let k = -9; k <= 9; k++) { const c = cols[clamp(i + k, 0, cols.length - 1)], g = 10 - Math.abs(k); X += c.nx * g; Z += c.nz * g; if (Math.abs(k) < 6) { x += c.x; z += c.z; w++; } } const l = Math.hypot(X, Z); return { x: x / w, z: z / w, nx: X / l, nz: Z / l }; });
  const fs = Math.sin(FACADE.rot), fc = Math.cos(FACADE.rot); let list: Col[] = cols.map((c, i) => ({ ...c, ...sm[i] })).filter((c) => c.x > -30 && c.z > -26).map((c) => { const dx = c.x - FACADE.x, dz = c.z - FACADE.z, u = dx * fc - dz * fs, on = Math.abs(u) < 7.4 && Math.abs(dx * fs + dz * fc) < 1.5; const k = on ? smooth(7.4, 6.7, Math.abs(u)) : 0; return { ...c, x: lerp(c.x, FACADE.x + u * fc, k), z: lerp(c.z, FACADE.z - u * fs, k), nx: lerp(c.nx, fs, k), nz: lerp(c.nz, fc, k), u: on ? u : 99 }; });
  // two exact columns on either side of the cut
  for (const e of [-W, W]) { const i = list.findIndex((c) => c.u < 90 && c.u > e), c = { x: FACADE.x + e * fc, z: FACADE.z - e * fs, nx: fs, nz: fc, s: list[i - 1].s + 0.1 }; list = list.filter((q) => q.u > 90 || Math.abs(q.u - e) > 0.07); const j = list.findIndex((q) => q.u < 90 && q.u > e); list.splice(j, 0, { ...c, u: e - 0.004 * Math.sign(e) * -1 }, { ...c, u: e + 0.004 * Math.sign(e) * -1 }); }
  list.sort((a, q) => a.s - q.s || a.u - q.u);
  const TOP = FLOOR + FACADE.h, rows = 58, back = 9; const g = new Geo(), C = list.length, R = rows + back + 1;
  list.forEach((c) => {
    const edge = Math.min(c.x + 30, c.z + 26), y0 = ground(c.x + c.nx * 0.6, c.z + c.nz * 0.6) - 0.35, T = rockTop(c.x - c.nx * 1.0, c.z - c.nz * 1.0), inside = Math.abs(c.u) < W, near = c.u > 90 ? 0 : smooth(W + 0.75, W + 0.1, Math.abs(c.u)), et = smooth(0, 1.5, edge);
    const put = (o: number, y: number): void => { const x = Math.max(-29.99, c.x + c.nx * o), z = Math.max(-25.99, c.z + c.nz * o); g.v(x, y, z, 0, 1, 0, x, y, z, 0, 1, 0, 2); };
    for (let j = 0; j <= rows; j++) {
      const t = j / rows; let y = y0 + (T - 0.55 - y0) * t; if (c.u < 90) { const near2 = Math.abs(y - TOP) < ((T - y0) / rows) * 0.5; if (near2) y = TOP; }
      let o = relief(c.s, y, y0) + 0.5 * smooth(1.2, 0, y - y0 - 0.2); const over = smooth(TOP + 0.95, TOP + 0.12, y); o = lerp(o, 0.46, near * over); if (inside && y < TOP - 1e-3) o = -CUT - 0.02; else if (inside) o = lerp(o, 0.46, smooth(TOP + 0.8, TOP + 0.1, y)); put(lerp(0.0, o, et), y);
    }
    const o0 = lerp(0, relief(c.s, T - 0.55, y0), et); for (let j = 1; j <= back; j++) { const t = j / back, q = Math.min(1, t * 2.2), a = q * 1.5708, o = t < 0.455 ? o0 - (1 - Math.cos(a)) * 0.7 : o0 - 0.7 - ((t - 0.455) / 0.545) * 3.2, x = c.x + c.nx * o, z = c.z + c.nz * o, h = rockTop(x, z) + 0.05 - 0.25 * smooth(0.85, 1, t); put(o, t < 0.455 ? lerp(T - 0.55, h, Math.sin(a)) : h); }
  });
  for (let i = 0; i < C - 1; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, d = a + R; g.quad(a, d, d + 1, a + 1); }
  // the jump at the head of the cut: give it its own soffit instead of one stretched quad row
  g.smooth(42); g.l = g.p.slice(); g.ln = g.n.slice(); b.add(g, S, { jitter: 0, aligned: true, color: '#cfcfcf', wear: 0.1 });
}

// ---------------------------------------------------------------- carved parts
const dress = { bevel: 0.03 };
/** a date palm in stone: scales up the shaft, fronds folding under the load */
function palmColumn(b: Batch, h: number, r: number): void {
  const n = 9; b.add(box(r * 3.1, 0.2, r * 3.1, dress), S, { at: [0, 0.1, 0] }); b.add(lathe([[r * 1.42, 0], [r * 1.5, 0.08], [r * 1.36, 0.18], [r * 1.12, 0.22]], 20, { bevel: 0.01 }), S, { at: [0, 0.2, 0] });
  const p: V2[] = []; for (let k = 0; k < n; k++) { const t = k / n, y = 0.4 + t * (h - 1.25), rr = r * (1.06 - 0.16 * t); p.push([rr * 0.93, y], [rr * 1.07, y + ((h - 1.25) / n) * 0.82], [rr * 1.03, y + ((h - 1.25) / n) * 0.98]); }
  b.add(lathe(p, 32, { bevel: 0.012, crease: 45, shape: (a, t) => 1 + 0.055 * Math.cos(a * 8 + Math.floor(t * n) * Math.PI) }), S);
  b.add(ring(r * 0.93, 0.05, 22, 7), S, { at: [0, h - 0.84, 0] });
  for (let k = 0; k < 8; k++) b.at([0, h - 0.8, 0], (k / 8) * 6.2832, () => b.add(sheet(6, 8, (u, v) => { const q = (u - 0.5) * 2, w = r * (0.42 + 0.30 * Math.sin(v * 2.4)) * (1 - 0.35 * v * v), out = r * (0.82 + 0.95 * v * v + 0.18 * Math.sin(v * 3.1)), rib = 0.035 * Math.abs(Math.cos(q * 4.7)) - 0.05 * q * q; return [q * w, v * 0.62 - Math.max(0, v - 0.86) * 1.2, out + rib]; }, { thick: 0.07, map: 'tri' }), S, { color: '#f4efe8' }));
  b.add(cyl(r * 0.85, r * 1.15, 0.62, 16), S, { at: [0, h - 0.8, 0] }); b.add(box(r * 3.3, 0.18, r * 3.3, dress), S, { at: [0, h - 0.09, 0] });
}
/** one curling wave of the running frieze, about 0.62 wide */
function curl(): Geo { const p: V3[] = [[-0.33, -0.15, 0], [-0.16, -0.13, 0.01], [0, -0.04, 0.02], [0.08, 0.09, 0.025], [0.02, 0.185, 0.03], [-0.09, 0.17, 0.03], [-0.12, 0.07, 0.03], [-0.05, 0.02, 0.03], [0.0, 0.07, 0.03], [-0.035, 0.10, 0.03]]; return tube(p, (t) => 0.052 * (1 - 0.6 * t), { seg: 26, around: 7 }); }
/** pierced stone window: circles meeting circles, like rain on a pool */
function lattice(b: Batch, w: number, h: number): void {
  const f = 0.09; for (const x of [-1, 1]) b.add(box(f * 1.6, h + f * 2, 0.2, dress), S, { at: [x * (w / 2 + f * 0.5), h / 2, 0.02] }); b.add(box(w + f * 5, f * 1.7, 0.3, dress), S, { at: [0, -f, 0.05] }); b.add(box(w + f * 5, f * 1.7, 0.3, dress), S, { at: [0, h + f, 0.05] });
  const nx = Math.round(w / 0.36), ny = Math.round(h / 0.36), sx = w / nx, sy = h / ny; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const half = i === 0 || i === nx ? 0.5 : 1; b.add(ring(sx * 0.56, 0.024, half < 1 ? 7 : 13, 5, 6.2832 * half).rot(Math.PI / 2, 0, 0).rot(0, 0, i === nx ? Math.PI / 2 : i === 0 ? -Math.PI / 2 : 0).scale(1, sy / sx, 1.6), S, { at: [-w / 2 + i * sx, clamp(j * sy, 0.02, h - 0.02), 0], color: '#f0ebe4' }); }
  b.add(box(w, h, 0.03), 'glow.paper', { at: [0, h / 2, -0.16], color: '#ffb766' });
}
const jar = (h: number): Geo => lathe([[0, 0], [0.13, 0], [0.18, 0.05], [0.3, 0.42], [0.31, 0.55], [0.22, 0.76], [0.12, 0.84], [0.13, 0.94], [0.18, 1], [0, 1]].map(([x, y]): V2 => [x * h, y * h]), 18, { bevel: 0.015 * h });
/** a dove in low relief */
export const doveOutline: V2[] = [[-0.46, -0.10], [-0.20, -0.16], [0.06, -0.20], [0.26, -0.10], [0.34, 0.08], [0.46, 0.13], [0.36, 0.19], [0.30, 0.27], [0.18, 0.26], [0.10, 0.12], [-0.02, 0.10], [-0.16, 0.36], [-0.30, 0.42], [-0.22, 0.10], [-0.30, -0.02], [-0.50, 0.02]];

/** a small arched niche: frame, dark back, and whatever stands in it */
function niche(b: Batch, w: number, h: number, fill: () => void): void {
  const n = 9, o: V2[] = [[-w / 2 - 0.13, -0.04], [w / 2 + 0.13, -0.04], [w / 2 + 0.13, h - w / 2]], i: V2[] = [[-w / 2, 0.06], [w / 2, 0.06], [w / 2, h - w / 2]]; for (let k = 1; k < n; k++) { const a = (k / n) * Math.PI; o.push([Math.cos(a) * (w / 2 + 0.13), h - w / 2 + Math.sin(a) * (w / 2 + 0.16)]); i.push([Math.cos(a) * (w / 2), h - w / 2 + Math.sin(a) * (w / 2)]); } o.push([-w / 2 - 0.13, h - w / 2]); i.push([-w / 2, h - w / 2]);
  b.add(extrude(o, 0.16, { holes: [i.slice().reverse()], bevel: 0.02 }), S, { at: [0, 0, 0.04] }); b.add(extrude(i, 0.02, { bevel: 0 }), S, { at: [0, 0, 0.0], color: '#5c5450' }); fill();
}

/** The front. Left to right it goes from finished to not quite. */
export function facade(b: Batch): void {
  const R = b.rng, H = FACADE.h, BW = -CUT + 0.6;                                      // back wall of the porch
  const wall = (x0: number, x1: number, y0: number, y1: number, z: number, d = 0.5, o: { color?: string } = {}): void => { b.add(box(x1 - x0, y1 - y0, d, { bevel: 0.02, skip: ['-z'] }), S, { at: [(x0 + x1) / 2, (y0 + y1) / 2, z - d / 2], ...o }); };
  b.at([FACADE.x, FLOOR, FACADE.z], FACADE.rot, () => {
    // porch floor and three steps the width of the porch
    b.add(box(2 * W + 0.1, 0.8, CUT + 0.5, { bevel: 0.03 }), S, { at: [0, -0.4, (0.5 - CUT) / 2] }); for (let k = 0; k < 3; k++) b.add(box(8.6 - k * 0.1 + k * 0.5, 0.5, 0.42, { bevel: 0.025 }), S, { at: [0, -0.25 - 0.14 * (k + 1), 0.52 + 0.26 * k], color: '#efe9e2', wear: 0.4 });
    for (const x of [-1, 1]) b.add(box(0.5, 0.62, 1.0, dress), S, { at: [x * 4.72, -0.18, 0.62] });
    // back wall with the door
    const dw = 0.98, dh = 2.75; wall(-3.95, -dw, 0, 3.75, BW); wall(dw, 3.95, 0, 3.75, BW); wall(-dw - 0.02, dw + 0.02, dh, 3.75, BW);
    b.add(box(2.4, 3.2, 0.05), 'matte', { at: [0, 1.5, BW - 0.52], color: '#120b08' }); b.add(box(1.3, 0.05, 0.6), S, { at: [0, 0.01, BW - 0.3], color: '#5f5550' });
    for (let k = 0; k < 3; k++) { const z = BW + 0.05 + 0.055 * k, i0 = 0.78 + k * 0.17, i1 = 0.60 + k * 0.17, t = 0.17, hh = dh - 0.22 + k * 0.17; for (const x of [-1, 1]) b.add(box(t, hh + 0.05, 0.14 + 0.05 * k, { bevel: 0.015, grain: 'y' }).warp((p) => { p[0] += lerp(i0, i1, (p[1] + hh / 2) / hh) + t / 2; }).scale(x, 1, 1), S, { at: [0, hh / 2, z] }); b.add(box(2 * i1 + 2 * t, t, 0.16 + 0.05 * k, { bevel: 0.015 }), S, { at: [0, hh + t / 2 - 0.02, z] }); }
    for (const x of [-1, 1]) for (let k = 0; k < 2; k++) b.add(box(0.5, 0.7, 0.5), S, { at: [x * (0.99 - k * 0.02), 0.35 + k * 1.4, BW - 0.3], color: '#8a7f78' });
    b.add(box(1.0, 2.3, 0.02), 'glow.paper', { at: [0, 1.2, BW - 0.48], color: '#ff9a44' });
    b.add(ring(0.24, 0.035, 26, 7).rot(Math.PI / 2, 0, 0), 'brass', { at: [0, 3.17, BW + 0.14] }); b.add(ball(0.11, 14, 1).scale(1, 1.25, 0.6), 'brass.polished', { at: [0, 3.17, BW + 0.13] });
    // niches between the columns: jars that were always meant to be full
    for (const x of [-2.28, 2.28]) b.at([x, 0.85, BW], () => niche(b, 0.72, 1.55, () => b.add(jar(1.02), S, { at: [0, 0.08, 0.10], color: '#f2ece4' })));
    for (const x of [-3.55, 3.55]) b.at([x, 1.75, BW + 0.02], () => b.add(extrude(doveOutline.map(([p, q]): V2 => [p * 0.62 * -Math.sign(x), q * 0.62]).slice()[Symbol.iterator] ? (x > 0 ? doveOutline.map(([p, q]): V2 => [-p * 0.62, q * 0.62]).reverse() : doveOutline.map(([p, q]): V2 => [p * 0.62, q * 0.62])) : [], 0.10, { bevel: 0.025 }), S, { at: [0, 0, 0.04], color: '#f4eee6' }));
    for (const x of [-3.25, -1.32, 1.32, 3.25]) b.at([x, 0, 0.02], () => palmColumn(b, 3.72, 0.33)); for (const x of [-3.78, 3.78]) b.add(box(0.36, 3.72, 0.3, dress), S, { at: [x, 1.86, BW + 0.12] });
    // porch ceiling, architrave, wave frieze, drops, cornice
    b.add(box(7.95, 0.12, CUT + 0.4), S, { at: [0, 3.78, -CUT / 2 + 0.2] }); b.add(box(7.95, 0.2, 0.86, dress), S, { at: [0, 3.84, 0.04] }); b.add(box(7.95, 0.24, 0.92, dress), S, { at: [0, 4.05, 0.04] }); b.add(box(7.95, 0.62, 0.7, dress), S, { at: [0, 4.46, 0.02], color: '#e2dbd4' });
    for (let k = 0; k < 13; k++) b.add(curl(), S, { at: [-3.68 + k * 0.613, 4.45, 0.385], color: '#ffffff' }); for (let k = 0; k < 27; k++) b.add(ball(0.075, 10).scale(1, 1.2, 1), S, { at: [-3.78 + k * 0.29, 4.80, 0.42] });
    b.add(extrude([[-0.45, 0], [0.42, 0], [0.45, 0.06], [0.52, 0.16], [0.66, 0.26], [0.72, 0.27], [0.72, 0.38], [-0.45, 0.38]], 8.35, { bevel: 0.012, smooth: 50 }).rot(0, -Math.PI / 2, 0), S, { at: [0, 4.86, 0] });
    // upper storey: the drop, and the rings it makes
    const y1 = 5.24, zU = -0.42; wall(-3.95, 3.95, y1, H - 0.9, zU, 0.9, { color: '#e6dfd8' });
    const prof: V2[] = []; for (let k = 44; k >= 0; k--) { const q = k / 44, rr = q * 1.26; prof.push([rr, 0.10 + 0.075 * Math.cos(q * 6.2832 * 4.0) * (1 - 0.45 * q) - 0.05 * q]); } b.at([0, 6.72, zU], [Math.PI / 2, 0, 0], () => { b.add(lathe(prof, 56, { bevel: 0, crease: 180 }), S, { color: '#f6f0e8' }); b.add(ring(1.36, 0.10, 56, 8), S, { at: [0, 0.05, 0] }); b.add(ring(1.56, 0.05, 56, 7), S, { at: [0, 0.03, 0] }); b.add(ball(0.23, 20, 1), 'gold', { at: [0, 0.24, 0] }); });
    for (const x of [-1, 1]) { b.at([x * 2.72, 5.72, zU + 0.02], () => lattice(b, 1.0, 1.55)); for (const q of [1.86, 3.66]) b.at([x * q, y1, zU + 0.12], () => { b.add(box(0.36, 0.14, 0.36, dress), S, { at: [0, 0.07, 0] }); b.add(lathe([[0.13, 0.14], [0.16, 0.2], [0.135, 0.3], [0.125, H - 0.98 - y1 - 0.42], [0.15, H - 0.98 - y1 - 0.36], [0.24, H - 0.98 - y1 - 0.1]], 16, { bevel: 0.01, shape: (a) => 1 + 0.045 * Math.cos(a * 8) }), S); b.add(box(0.46, 0.14, 0.42, dress), S, { at: [0, H - 0.98 - y1, 0] }); }); }
    b.add(extrude([[-0.6, 0], [0.32, 0], [0.34, 0.08], [0.42, 0.2], [0.58, 0.28], [0.58, 0.42], [-0.6, 0.42]], 8.1, { bevel: 0.012, smooth: 50 }).rot(0, -Math.PI / 2, 0), S, { at: [0, H - 0.92, zU + 0.18] });
    // crest of small dunes; the last two are still blocks
    const crest: V2[] = [[-0.55, 0], [0.55, 0], [0.50, 0.10], [0.30, 0.24], [0.16, 0.44], [0.06, 0.62], [-0.02, 0.48], [-0.16, 0.30], [-0.36, 0.14]];
    for (let k = 0; k < 7; k++) { const x = -3.42 + k * 1.14; if (k < 5) b.add(extrude(crest, 0.24, { bevel: 0.02, smooth: 40 }), S, { at: [x, H - 0.52, zU + 0.36] }); else b.add(stone(0.95, 0.56, 0.34, { rng: R, round: 0.12, rough: 0.05, cuts: 5 }), S, { at: [x, H - 0.25, zU + 0.36] }); }
    // left tower: done. Reeds growing up the panel, a slit for a lamp
    const pier = (x: number, done: boolean): void => { b.at([x, 0, 0], () => {
      const w = 2.32, taper = (p: V3): void => { const k = 1 - 0.055 * clamp(p[1] / H, 0, 1); p[0] *= k; p[2] = (p[2] + CUT) * (1 - 0.10 * clamp(p[1] / H, 0, 1)) - CUT; }; const blk = (y0: number, y1: number, z: number, ww = w): void => { b.add(box(ww, y1 - y0, z + CUT, { bevel: 0.03 }).move(0, (y0 + y1) / 2, (z - CUT) / 2).warp(taper).smooth(40), S); };
      blk(0, 0.55, 0.36, w + 0.10); if (done) { blk(0.5, H - 1.0, 0.10); for (const q of [-1, 1]) b.add(box(0.34, H - 2.0, 0.22, dress).move(q * (w / 2 - 0.2), H / 2 - 0.3, 0.20).warp(taper).smooth(40), S); blk(H - 1.45, H - 1.0, 0.34); blk(H - 1.02, H - 0.86, 0.46, w + 0.16); for (let k = 0; k < 3; k++) blk(H - 0.88 + k * 0.24, H - 0.62 + k * 0.24, 0.34 - k * 0.1, w * (0.92 - k * 0.24));
        for (let k = 0; k < 5; k++) { const q = (k - 2) * 0.27, h = [2.6, 3.5, 4.3, 3.2, 2.3][k]; b.add(tube([[q * 0.8, 0.75, 0.13], [q, 0.75 + h * 0.5, 0.12], [q * 1.15 + 0.05, 0.75 + h, 0.09]], (t) => 0.05 * (1 - 0.45 * t), { seg: 10, around: 7 }), S, { color: '#f4eee6' }); b.add(ball(0.085, 10).scale(1, 2.3, 0.9), S, { at: [q * 1.15 + 0.05, 0.75 + h + 0.12, 0.10] }); }
        b.at([0, 5.9, 0.04], () => { b.add(box(0.3, 0.95, 0.06), 'glow.paper', { at: [0, 0.45, 0.0], color: '#ffb766' }); for (const q of [-1, 1]) b.add(box(0.12, 1.15, 0.2, dress), S, { at: [q * 0.24, 0.45, 0.05] }); b.add(box(0.72, 0.14, 0.3, dress), S, { at: [0, 1.05, 0.08] }); b.add(box(0.72, 0.12, 0.3, dress), S, { at: [0, -0.12, 0.08] }); for (let k = 0; k < 4; k++) b.add(box(0.36, 0.05, 0.08), S, { at: [0, 0.12 + k * 0.22, 0.06] }); });
      } else { // right tower: roughed out as far as the scaffold goes, raw above
        blk(0.5, 3.1, 0.12); for (const q of [-1, 1]) b.add(box(0.34, 2.4, 0.2, dress).move(q * (w / 2 - 0.2), 1.85, 0.21).warp(taper).smooth(40), S); for (let k = 0; k < 2; k++) b.add(tube([[(k - 1) * 0.27, 0.75, 0.15], [(k - 1) * 0.28, 1.6, 0.14], [(k - 1) * 0.29, [2.5, 1.7][k], 0.13]], 0.045, { seg: 8, around: 7 }), S, { color: '#f4eee6' });
        let y = 3.1; for (let j = 0; y < H - 0.25; j++) { const h = [0.62, 0.95, 0.5, 0.8, 1.05, 0.66, 0.9][j % 7], cut = [0.18, -0.35, 0.42, -0.1, 0.3, -0.5, 0.1][j % 7]; const row = (x0: number, x1: number, z: number): void => { const d = CUT + z; b.add(box(x1 - x0 + 0.02, h + 0.02, d, { bevel: 0.035, wobble: 0.05, rng: R, grain: 'x' }), S, { at: [(x0 + x1) / 2, y + h / 2, d / 2 - CUT], color: '#d6d0ca', wear: 0.5 }); }; row(-1.14, cut, R.range(0.22, 0.42)); row(cut, 1.14, R.range(0.12, 0.48)); y += h; }
      } }); };
    pier(-W + 1.17, true); pier(W - 1.17, false);
  });
}
/** Everything around the façade that is not stone. */
export function masons(b: Batch): void {
  const R = b.rng, P = 'wood.old';
  b.at([FACADE.x, FLOOR, FACADE.z], FACADE.rot, () => {
    // scaffold: lashed poles, two working levels
    const X = [W - 2.45, W - 1.17, W + 0.05], pole = (p: V3, q: V3, r = 0.05): void => { b.add(tube([p, q], (t) => r * (1.1 - 0.25 * t), { around: 7, smooth: false }), P, { color: '#b08d62' }); }, tie = (p: V3): void => { b.add(ring(0.07, 0.022, 10, 5), 'rope', { at: p, rot: [R.range(-0.4, 0.4), 0, R.range(-0.4, 0.4)] }); };
    for (const x of X) for (const z of [0.66, 1.32]) { pole([x + R.range(-0.05, 0.05), -0.5, z], [x + R.range(-0.07, 0.07), 7.0 + R.range(-0.3, 0.5), z - 0.10], 0.055); }
    for (const y of [2.72, 4.9]) { for (const z of [0.62, 1.27]) { pole([X[0] - 0.35, y, z], [X[2] + 0.4, y + R.range(-0.04, 0.04), z]); for (const x of X) tie([x, y, z]); } for (let k = 0; k < 4; k++) b.add(box(3.0, 0.05, 0.17, { grain: 'x', wobble: 0.01, rng: R }), P, { at: [X[1] + R.range(-0.12, 0.12), y + 0.08, 0.68 + k * 0.18], rot: [0, R.range(-0.02, 0.02), 0], color: '#a98a62' }); }
    pole([X[0], 0.1, 1.36], [X[2], 2.6, 1.36], 0.04); pole([X[2], 2.9, 1.30], [X[0], 4.8, 1.30], 0.04); ladder(b, { at: [X[0] + 0.35, -0.42, 1.55], h: 3.45, w: 0.42, lean: 0.10 }); ladder(b, { at: [X[2] - 0.5, 2.8, 1.18], h: 2.4, w: 0.4, lean: 0.08 });
    bucket(b, { at: [X[1] + 0.5, 2.83, 1.0], kind: 'wood', h: 0.26 }); b.at([X[1] - 0.6, 5.0, 0.86], [0, 0.4, 0], () => { b.add(box(0.12, 0.10, 0.22), 'iron', { at: [0, 0.05, 0] }); b.add(tube([[0, 0.05, 0], [0.34, 0.03, 0.05]], 0.02, { around: 6 }), 'wood'); });
    // plumb line down the raw side, blocks waiting at the foot
    b.add(tube([[X[1] + 0.2, 6.9, 0.62], [X[1] + 0.2, 3.3, 0.62]], 0.008, { around: 4, smooth: false }), 'rope', { color: '#e8e0cc' }); b.add(lathe([[0, 0], [0.055, 0.10], [0.04, 0.16], [0, 0.17]], 10), 'brass', { at: [X[1] + 0.2, 3.14, 0.62] });
    b.at([X[1] - 0.1, 5.0, 1.05], 0.35, () => bench(b, { w: 0.55, kind: 'plank', back: true }));                       // lunch, with a view
    b.at([X[1] + 0.35, 5.0, 0.8], [0.12, 0, -0.08], () => { b.add(tube([[0, 0, 0], [0, 1.55, 0]], 0.018, { around: 6 }), 'wood'); b.add(lathe([[0.72, 1.22], [0.42, 1.42], [0.02, 1.56]], 10, { bevel: 0, shape: (a) => 1 + 0.03 * Math.cos(a * 10) }), 'canvas', { color: '#2f4a86' }); b.add(lathe([[0.02, 1.55], [0.40, 1.41], [0.70, 1.21]], 10, { bevel: 0 }).flip(), 'canvas', { color: '#24396b' }); });
  });
  void chain; void log; void rope; void tool;
}
/** fallen blocks and chips at the foot of the wall */
export function blocks(b: Batch, spots: { x: number; z: number; s: number }[], R: Rng): void { for (const p of spots) b.add(stone(p.s * R.range(0.9, 1.3), p.s * R.range(0.6, 0.9), p.s, { rng: R, round: 0.14, rough: 0.05, cuts: 5 }), S, { at: [p.x, ground(p.x, p.z) + p.s * 0.28, p.z], rot: [R.range(-0.08, 0.08), R.range(0, 6), R.range(-0.08, 0.08)] }); }
