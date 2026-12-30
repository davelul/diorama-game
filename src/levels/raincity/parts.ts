/** Small shared makers: lofted shells, people, umbrellas, gas lamps. */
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
/** a wooden peg-doll citizen, 1.45 tall, facing +Z */
export function person(b: Batch, o: { coat?: string; hat?: string | null; skin?: string; hair?: string; h?: number; sit?: boolean; scarf?: string; trousers?: string; surface?: string } = {}): void {
  const k = (o.h ?? 1.45) / 1.45, c = o.coat ?? '#3c4f63', S = o.surface ?? 'wood.paint.new'; b.at([0, 0, 0], 0, () => { const y0 = o.sit ? -0.32 : 0; b.within(b.matrix.identity().makeScale(k, k, k), () => {
    if (!o.sit) for (const s of [-1, 1]) { b.add(cyl(0.075, 0.065, 0.42, 8), S, { at: [s * 0.095, 0.03, 0], color: o.trousers ?? '#2a2c33' }); b.add(ball(0.09, 8, 0.55), S, { at: [s * 0.1, 0.045, 0.05], color: '#1b1a1c' }); }
    b.add(lathe([[0, 0.36], [0.2, 0.37], [0.235, 0.42], [0.2, 0.72], [0.175, 0.92], [0.13, 1.03], [0.06, 1.07], [0, 1.07]], 12), S, { at: [0, y0, 0], color: c }); for (const s of [-1, 1]) b.add(tube([[s * 0.17, 0.95 + y0, 0], [s * 0.25, 0.76 + y0, 0.03], [s * 0.2, 0.6 + y0, 0.12]], 0.056, { around: 6, seg: 5 }), S, { color: shade(c, 0.9) });
    b.add(ball(0.145, 12, 1.1), S, { at: [0, 1.2 + y0, 0], color: o.skin ?? '#e3b48f' }); b.add(ball(0.022, 6), S, { at: [0, 1.19 + y0, 0.145], color: '#d99a78' }); if (o.scarf) b.add(ring(0.1, 0.045, 12, 6), 'knit', { at: [0, 1.06 + y0, 0], color: o.scarf });
    if (o.hat) { b.add(lathe([[0, 1.28], [0.215, 1.28], [0.22, 1.3], [0.14, 1.32], [0.135, 1.42], [0.1, 1.45], [0, 1.45]], 12), 'felt', { at: [0, y0, 0], color: o.hat }); } else b.add(ball(0.152, 10, 0.92), S, { at: [0, 1.235 + y0, -0.022], color: o.hair ?? '#5a3a22' });
  }); });
}
/** open umbrella, handle foot at the origin, canopy 1.05 above; rain runs off its tips */
export function umbrella(b: Batch, color: string, o: { r?: number; h?: number; tilt?: V3; drip?: boolean; second?: string } = {}): void {
  const r = o.r ?? 0.52, h = o.h ?? 0.95, n = 8; b.at([0, 0, 0], o.tilt ?? 0, () => {
    const g = new Geo(); g.c = []; const rows = detail.name === 'low' ? 3 : 5, per = detail.name === 'low' ? 2 : 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= n * per; i++) { const a = (i / (n * per)) * 6.28319, t = j / rows, sc = 1 - 0.09 * t * Math.abs(Math.sin((i / per) * Math.PI)); const q = Math.sin(t * 1.25) / Math.sin(1.25) * r * sc, y = h + r * 0.5 * (Math.cos(t * 1.25) - Math.cos(1.25)) + 0.035 * t * Math.abs(Math.sin((i / per) * Math.PI)); g.v(Math.cos(a) * q, y, Math.sin(a) * q, 0, 1, 0, a, t, 0, 0, 1, 0, 1); const alt = o.second && Math.floor(i / per) % 2 ? 0.45 : 1; g.c.push(alt, alt, alt); }
    const W = n * per + 1; for (let j = 0; j < rows; j++) for (let i = 0; i < n * per; i++) g.quad(j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i); g.smooth(60); const under = g.clone().flip(); for (let k = 0; k < under.n.length; k++) under.n[k] *= -1; under.move(0, -0.012, 0); b.add(g, 'silk', { color, bucket: 'solid' }); b.add(under, 'silk', { color: shade(color, 0.55), bucket: 'solid' });
    b.add(cyl(0.013, 0.013, h + r * 0.4, 6), 'steel', {}); b.add(cyl(0.012, 0.004, 0.09, 6), 'steel', { at: [0, h + r * 0.35, 0] }); b.add(tube([[0, 0.05, 0], [0, -0.03, 0], [0.03, -0.065, 0], [0.065, -0.03, 0]], 0.02, { around: 6, seg: 6 }), 'wood.walnut'); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28319; b.add(ball(0.016, 5), 'steel', { at: [Math.cos(a) * r, h + r * 0.02, Math.sin(a) * r] }); if (o.drip && i % 2 === 0) { const p = b.point([Math.cos(a) * r * 1.02, h, Math.sin(a) * r * 1.02]); DRIPS.push({ x: p[0], y: p[1], z: p[2], ground: p[1] - h - 0.6 }); } }
  });
}
export const GAS = '#ffb75e';
/** cast-iron gas lamp, 3.0 tall. head: 1 lantern, or 2 on arms */
export function gasLamp(b: Batch, glow: Glow[], at: V3, o: { h?: number; wall?: boolean; yaw?: number; power?: number; real?: boolean } = {}): void {
  const h = o.h ?? 2.75, I = 'iron', c = '#27302f', head = (): void => {
    b.add(lathe([[0, 0], [0.08, 0], [0.1, 0.05], [0.05, 0.08], [0.12, 0.13], [0.13, 0.16], [0, 0.16]], 8, { bevel: 0.008 }), I, { color: c }); for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI * 0.5; b.add(tube([[Math.cos(a) * 0.12, 0.15, Math.sin(a) * 0.12], [Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2]], 0.014, { around: 4, smooth: false }), I, { color: c }); }
    b.add(lathe([[0.1, 0.17], [0.175, 0.49]], 4).rot(0, Math.PI / 4, 0), 'matte', { bucket: 'glass', data: [0, 0, 0, 0] }); b.add(lathe([[0, 0.18], [0.035, 0.19], [0.05, 0.25], [0.035, 0.34], [0, 0.39]], 7), ['glow', { emissive: 9 }], { color: '#ffcf88' });
    b.add(lathe([[0.02, 0.5], [0.25, 0.5], [0.26, 0.53], [0.13, 0.64], [0.08, 0.66], [0.085, 0.72], [0.03, 0.75], [0.035, 0.79], [0, 0.85]], 9), I, { color: c });
  };
  b.at(at, o.yaw ?? 0, () => {
    if (o.wall) { b.add(tube([[0, 0, 0], [0, 0.18, 0.22], [0, 0.12, 0.5]], 0.028, { around: 6, seg: 8 }), I, { color: c }); b.add(box(0.12, 0.4, 0.05, { bevel: 0.015 }), I, { at: [0, 0, 0.02], color: c }); b.at([0, 0.08, 0.5], 0, head); }
    else { b.add(lathe([[0, 0], [0.2, 0], [0.21, 0.08], [0.15, 0.13], [0.13, 0.42], [0.15, 0.46], [0.085, 0.55], [0.06, 0.62], [0.055, h * 0.62], [0.085, h * 0.64], [0.05, h * 0.67], [0.042, h - 0.06], [0.07, h - 0.03], [0, h]], 9), I, { color: c }); b.add(tube([[-0.26, h * 0.86, 0], [0.26, h * 0.86, 0]], 0.02, { around: 6, smooth: false }), I, { color: c }); for (const s of [-1, 1]) b.add(ball(0.035, 6), I, { at: [s * 0.27, h * 0.86, 0], color: c }); b.at([0, h, 0], 0, head); }
    const p = b.point(o.wall ? [0, 0.36, 0.5] : [0, h + 0.28, 0]), k = o.power ?? 1; glow.push({ x: p[0], y: p[1], z: p[2], color: GAS, i: 9.5 * k, r: 8.5, halo: o.wall ? 1.25 : 1.75 }); if (o.real !== false) b.light(o.wall ? [0, 0.36, 0.5] : [0, h + 0.28, 0], { color: GAS, intensity: 7 * k, radius: 6.5, night: 1, flicker: 0.06, priority: 0.7 });
  });
}
