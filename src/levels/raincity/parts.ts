/** Small shared makers: lofted shells, the folk of the rain city in their cloaks, parasols of oiled paper, rain lanterns. */
import { Geo, ball, box, cyl, lathe, ring, shade, tube, type Batch, type V2, type V3 } from '@/kit';
import { detail } from '@/core/detail';
import type { Glow } from './glow';
import { DRIPS } from './town';

/** rounded rectangle in plan, counter-clockwise from +x: hx along X, hz along Z, corner radius r */
export function plan4(hx: number, hz: number, r: number, k = 5): V2[] { const o: V2[] = []; for (let q = 0; q < 4; q++) { const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; for (let i = 0; i <= k; i++) { const a = (q + i / k) * Math.PI * 0.5; o.push([sx * (hx - r) + Math.cos(a) * r, sz * (hz - r) + Math.sin(a) * r]); } } return o; }
/** closed shell from a plan outline: levels = [grow outward, y]. cap closes the top. */
export function loft(outline: (grow: number) => V2[], levels: V2[], o: { cap?: boolean; crease?: number; bottom?: boolean } = {}): Geo {
  const g = new Geo(), rows: number[][] = []; const cs = o.crease ?? 38;
  levels.forEach(([gr, y]) => { const pts = outline(gr); let u = 0; const row: number[] = []; for (let i = 0; i <= pts.length; i++) { const p = pts[i % pts.length], q = pts[(i + pts.length - 1) % pts.length]; if (i) u += Math.hypot(p[0] - q[0], p[1] - q[1]); row.push(g.v(p[0], y, p[1], 0, 1, 0, u, y + gr, 0, 0, 0, 1, 2)); } rows.push(row); });
  for (let r = 1; r < rows.length; r++) for (let i = 0; i < rows[0].length - 1; i++) g.quad(rows[r - 1][i], rows[r][i], rows[r][i + 1], rows[r - 1][i + 1]);
  const lid = (row: number[], up: boolean): void => { let x = 0, z = 0; const n = row.length - 1; for (let i = 0; i < n; i++) { x += g.p[row[i] * 3] / n; z += g.p[row[i] * 3 + 2] / n; } const y = g.p[row[0] * 3 + 1]; const c = g.v(x, y, z, 0, 1, 0, x, z, 0, 0, 0, 1, 2); for (let i = 0; i < n; i++) if (up) g.tri(c, row[i + 1], row[i]); else g.tri(c, row[i], row[i + 1]); }; if (o.cap) lid(rows[rows.length - 1], true); if (o.bottom) lid(rows[0], false);
  return g.smooth(cs);
}
/**
 * One of the townsfolk, 1.45 tall, facing +Z: a bell of a cloak with a bright hem, a large head with drawn eyes, and over it a wide hat of reed (`hat`), a pointed hood in the colour of the cloak (`hood`) or just hair.
 * `surface`: everything in one material (statues).
 */
export function person(b: Batch, o: { coat?: string; hat?: string | null; hood?: boolean; skin?: string; hair?: string; h?: number; sit?: boolean; scarf?: string; trousers?: string; trim?: string; surface?: string } = {}): void {
  const k = (o.h ?? 1.45) / 1.45, c = o.coat ?? '#3c4f83', S = o.surface ?? 'felt', skin = o.skin ?? '#ffd9bd', hair = o.hair ?? '#5a3a42', tr = o.trim ?? '#f0c95a', fold = (g: Geo, n: number, a: number): Geo => g.warp((p) => { const q = Math.hypot(p[0], p[2]), t = Math.max(0, (0.72 - p[1]) / 0.72); if (q > 0.02) { const m = 1 + a * t * Math.sin(Math.atan2(p[0], p[2]) * n + 0.6); p[0] *= m; p[2] *= m; } }).smooth(46);
  b.at([0, 0, 0], 0, () => { const y0 = o.sit ? -0.24 : 0; b.within(b.matrix.identity().makeScale(k, k, k), () => {
    if (!o.sit) for (const s of [-1, 1]) b.add(ball(0.085, 8, 0.7).warp((p) => { p[2] *= 1.35; }), S, { at: [s * 0.1, 0.05, 0.06], color: o.surface ? c : '#3a2c3c' });
    const lo = o.sit ? 0.30 : 0.07; b.add(fold(lathe([[0, lo + 0.04], [0.24, lo + 0.02], [0.315, lo], [0.33, lo + 0.05], [0.25, 0.44], [0.17, 0.72], [0.10, 0.86], [0, 0.88]], 16), 5, 0.10), S, { at: [0, y0, 0], color: c }); b.add(fold(lathe([[0.312, lo - 0.012], [0.342, lo - 0.005], [0.345, lo + 0.055], [0.318, lo + 0.06]], 16), 5, 0.10), S, { at: [0, y0, 0], color: o.surface ? shade(c, 1.1) : tr });
    b.add(fold(lathe([[0.27, 0.56], [0.285, 0.55], [0.21, 0.74], [0.11, 0.88], [0, 0.90]], 14), 4, 0.16), S, { at: [0, y0 + 0.02, 0], color: o.surface ? c : o.scarf ?? shade(c, 1.28) }); b.add(ball(0.04, 7), o.surface ?? 'gold', { at: [0, 0.79 + y0, 0.155], color: o.surface ? c : tr }); // a short cape with a clasp
    for (const s of [-1, 1]) b.add(tube([[s * 0.15, 0.74 + y0, 0.02], [s * 0.24, 0.60 + y0, 0.10], [s * 0.17, 0.58 + y0, 0.22]], 0.055, { around: 6, seg: 5 }), S, { color: shade(c, 0.92) });
    b.at([0, 1.05 + y0, 0.01], 0, () => {
      b.add(ball(0.205, 14, 0.96), S, { color: skin }); if (!o.surface) for (const s of [-1, 1]) { b.add(ball(0.034, 7, 1.5).warp((p) => { p[2] *= 0.4; }), 'lacquer', { at: [s * 0.078, -0.012, 0.192], color: '#33264a' }); b.add(ball(0.03, 6, 0.5).warp((p) => { p[2] *= 0.3; }), S, { at: [s * 0.125, -0.075, 0.168], color: '#ff9f98' }); }
      if (o.hood) b.add(lathe([[0.175, -0.19], [0.25, -0.10], [0.262, 0.06], [0.20, 0.22], [0.10, 0.34], [0.03, 0.46], [0, 0.50]], 14).warp((p) => { if (p[2] > 0.05 && p[1] < 0.16) p[2] = 0.05 + (p[2] - 0.05) * 0.35; if (p[1] > 0.2) p[2] -= (p[1] - 0.2) * 0.55; }).smooth(50), S, { at: [0, 0, -0.035], color: shade(c, 1.06) });
      else { b.add(ball(0.225, 12, 0.94).warp((p) => { if (p[2] > 0.02) { const t = Math.min(1, (p[2] - 0.02) * 6); p[1] = p[1] < 0.07 ? 0.07 + (p[1] - 0.07) * (1 - t) : p[1]; } }).smooth(60), S, { at: [0, 0.03, -0.03], color: hair }); for (const s of [-1, 1]) b.add(cyl(0.05, 0.012, 0.26, 6), S, { at: [s * 0.185, 0.04, 0.02], rot: [Math.PI, 0, -s * 0.12], color: hair }); }
      if (o.hat) { b.add(lathe([[0.02, 0.04], [0.46, -0.005], [0.475, 0.015], [0.30, 0.13], [0.10, 0.265], [0.03, 0.30], [0, 0.30]], 16), o.surface ?? 'straw', { at: [0, 0.09, 0], color: o.surface ? c : o.hat }); b.add(lathe([[0.255, 0.163], [0.265, 0.176], [0.225, 0.205], [0.215, 0.19]], 16), S, { at: [0, 0.09, 0], color: o.surface ? c : '#c8384a' }); }
    });
  }); });
}
/** a parasol of oiled paper on a stem of bamboo: the foot of the stem at the origin, the canopy 1.05 above; rain runs off its tips */
export function umbrella(b: Batch, color: string, o: { r?: number; h?: number; tilt?: V3; drip?: boolean; second?: string } = {}): void {
  const r = (o.r ?? 0.52) * 1.08, h = o.h ?? 0.95, n = 14; b.at([0, 0, 0], o.tilt ?? 0, () => {
    const g = new Geo(); g.c = []; const rows = detail.name === 'low' ? 4 : 7, per = detail.name === 'low' ? 1 : 2; for (let j = 0; j <= rows; j++) for (let i = 0; i <= n * per; i++) { const a = (i / (n * per)) * 6.28319, t = j / rows, d = Math.abs(Math.sin((i / per) * Math.PI)), q = t * r * (1 - 0.035 * t * d), y = h + r * (0.44 * (1 - t) ** 1.12 - 0.02) + 0.025 * t * d; g.v(Math.cos(a) * q, y, Math.sin(a) * q, 0, 1, 0, a, t, 0, 0, 1, 0, 1); const band = t > 0.58 && t < 0.86 ? 1.55 : t < 0.2 ? 0.6 : 1, alt = o.second && Math.floor(i / per) % 2 ? 0.7 : 1; g.c.push(band * alt, band * alt, band * alt); }
    const W = n * per + 1; for (let j = 0; j < rows; j++) for (let i = 0; i < n * per; i++) g.quad(j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i); g.smooth(60); const under = g.clone().flip(); for (let k = 0; k < under.n.length; k++) under.n[k] *= -1; under.move(0, -0.012, 0); b.add(g, 'paper', { color, bucket: 'solid' }); b.add(under, 'paper', { color: shade(color, 0.6), bucket: 'solid' });
    b.add(cyl(0.02, 0.017, h + r * 0.42, 6), 'wood.light', { color: '#d9b070' }); b.add(lathe([[0.05, -0.05], [0.055, 0], [0.03, 0.05], [0.03, 0.10], [0, 0.13]], 8), 'lacquer', { at: [0, h + r * 0.42, 0], color: '#3a2440' }); b.add(ring(0.03, 0.012, 8, 4), 'lacquer', { at: [0, 0.1, 0], color: '#c8384a' });
    if (o.drip) for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28319 + 0.3, p = b.point([Math.cos(a) * r * 1.02, h, Math.sin(a) * r * 1.02]); DRIPS.push({ x: p[0], y: p[1], z: p[2], ground: p[1] - h - 0.6 }); }
  });
}
export const GAS = '#ffb75e', LIGHTS = ['#ffb75e', '#ff7ac0', '#58c8ff'] as const;
const SHELL = ['#ffd596', '#ffb0d4', '#a8e4ff'];
/** a rain lantern, 3.0 tall: a lacquered post with a gold foot that bends over like a stalk of grass, and from its tip hangs a six-sided lamp under a little swept roof. hue: 0 amber · 1 pink · 2 blue */
export function gasLamp(b: Batch, glow: Glow[], at: V3, o: { h?: number; wall?: boolean; yaw?: number; power?: number; real?: boolean; hue?: number } = {}): void {
  const h = o.h ?? 2.75, hue = o.hue ?? 0, post = '#33406e', out = o.wall ? 0.52 : 0.46, hang = o.wall ? 0.30 : h + 0.16, head = (): void => {
    b.add(cyl(0.012, 0.012, 0.16, 4), 'rope.dark', { at: [0, -0.14, 0] }); b.add(lathe([[0.05, 0], [0.33, -0.03], [0.35, 0.0], [0.22, 0.075], [0.09, 0.16], [0.045, 0.2], [0, 0.23]], 6, { bevel: 0.01, crease: 30 }), 'slate', { at: [0, -0.34, 0], color: '#3c5c98' }); b.add(ball(0.05, 7, 1.3), 'gold', { at: [0, -0.10, 0] });
    b.add(lathe([[0, -0.44], [0.13, -0.44], [0.215, -0.26], [0.205, 0], [0, 0]], 6, { bevel: 0 }), ['glow.paper', { emissive: 3.4, flicker: 0.04 }], { at: [0, -0.34, 0], color: SHELL[hue] }); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832; b.add(tube([[Math.sin(a) * 0.205, -0.34, Math.cos(a) * 0.205], [Math.sin(a) * 0.223, -0.60, Math.cos(a) * 0.223], [Math.sin(a) * 0.14, -0.79, Math.cos(a) * 0.14]], 0.016, { around: 4, smooth: false }), 'lacquer', { color: '#2b2148' }); }
    b.add(lathe([[0, -0.07], [0.06, -0.06], [0.15, 0], [0.14, 0.03], [0, 0.03]], 6), 'gold', { at: [0, -0.79, 0] }); b.add(tube([[0, -0.84, 0], [0, -1.05, 0]], (q) => 0.018 + 0.022 * q, { around: 5, smooth: false }), 'silk', { color: '#c8384a' });
  };
  b.at(at, o.yaw ?? 0, () => {
    if (o.wall) { b.add(tube([[0, 0.1, 0], [0, 0.42, 0.20], [0, 0.44, 0.42], [0, 0.30, out]], 0.036, { around: 6, seg: 9 }), 'lacquer', { color: post }); b.add(box(0.16, 0.44, 0.06, { bevel: 0.02 }), 'gold', { at: [0, 0.1, 0.02] }); b.at([0, hang, out], 0, head); }
    else { b.add(lathe([[0, 0], [0.22, 0], [0.23, 0.09], [0.15, 0.16], [0.13, 0.36], [0.17, 0.42], [0.12, 0.5], [0, 0.52]], 8), 'granite', { color: '#7f86a8' }); b.add(ring(0.15, 0.03, 12, 5), 'gold', { at: [0, 0.44, 0] }); b.add(tube([[0, 0.45, 0], [-0.03, h * 0.45, 0], [-0.02, h * 0.82, 0], [0.10, h + 0.24, 0], [0.34, h + 0.36, 0], [out, h + 0.16, 0]], (t) => 0.072 - 0.034 * t, { around: 7, seg: 16 }), 'lacquer', { color: post }); for (const y of [0.42, 0.72]) b.add(ring(0.075, 0.022, 10, 5), 'gold', { at: [-0.025, h * y, 0] }); b.add(tube([[0.02, h * 0.98, 0], [-0.14, h * 1.06, 0], [-0.16, h * 1.16, 0], [-0.05, h * 1.17, 0]], 0.022, { around: 5, seg: 8 }), 'gold'); b.at([out, hang, 0], 0, head); }
    const q: V3 = o.wall ? [0, hang - 0.55, out] : [out, hang - 0.55, 0], p = b.point(q), k = o.power ?? 1; glow.push({ x: p[0], y: p[1], z: p[2], color: LIGHTS[hue], i: 9.5 * k, r: 8.5, halo: o.wall ? 1.25 : 1.75 }); if (o.real !== false) b.light(q, { color: LIGHTS[hue], intensity: 7 * k, radius: 6.5, night: 1, flicker: 0.04, priority: 0.7 });
  });
}
