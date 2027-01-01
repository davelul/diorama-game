/** Small shapes the sky islands and the two arenas share: cut gems, signs of the star script, sails and wings stretched between ribs. All of it goes into the caller's Batch and costs no draw call. */
import { Batch, cyl, extrude, lathe, sheet, stone, tube, type V2, type V3 } from '@/kit';
import { lerp } from '@/core/math';
import { GLYPHS } from '@/view/hearth';

export { GLYPHS };
export const PI = Math.PI, GOLD = '#f2c14e', FROST = '#a8dcff', NAVY = '#22397c', IVORY = '#f6efe2';
/** the twelve islands, one colour each, in the order of the road */
export const TWELVE = ['#4fb4e0', '#e9b64e', '#5fae5a', '#e0705a', '#9a7ad8', '#f2efe4', '#3f8f86', '#f0a04a', '#5a78c8', '#d85a7a', '#9fd05a', '#7fd0e0'];
/** a cut stone that stands on its point: widest at y 0, `up` over it, `down` under it */
export const gem = (b: Batch, at: V3, r: number, up: number, down: number, color = FROST, surf: string | [string, object] = ['glow', { emissive: 1.25, night: 0.45 }], rot: V3 | number = 0): void => { b.add(lathe([[0, -down], [r, 0], [r * 0.78, up * 0.34], [0, up]], 6, { bevel: 0, crease: 8 }), surf as string, { at, rot, color, jitter: 0 }); };
/** a sign of the star script in the plane x, y, facing +z */
export function rune(b: Batch, lines: V2[][], size: number, o: { w?: number; color?: string; surf?: string | [string, object]; z?: number } = {}): void { for (const l of lines) b.add(tube(l.map(([x, y]): V3 => [x * size, y * size, o.z ?? 0]), o.w ?? size * 0.055, { around: 4, smooth: false }), (o.surf ?? ['glow', { emissive: 1.9, night: 0.5 }]) as string, { color: o.color ?? '#9fe4ff', jitter: 0 }); }
/** a star with four long points and four short ones, flat, facing +z: the sign of the islands */
export const starPoly = (r: number, inner = 0.2): V2[] => Array.from({ length: 8 }, (_, i): V2 => { const a = (i / 8) * 2 * PI, q = i % 2 ? r * inner : r; return [Math.sin(a) * q, Math.cos(a) * q]; });

/** a pointed window that glows: a thin frame of gold, one bar, one cross bar. Facing +z, foot at y 0 */
export function lancet(b: Batch, w: number, h: number, o: { color?: string; lit?: number; frame?: string } = {}): void { const a = (k: number, d = 0): V2[] => [[-w / 2 * k, d], [w / 2 * k, d], [w / 2 * k, h * 0.56], [w * 0.36 * k, h * 0.80], [0, h * (k > 1 ? 1.05 : 1)], [-w * 0.36 * k, h * 0.80], [-w / 2 * k, h * 0.56]]; b.add(extrude(a(1), 0.05, { bevel: 0 }), ['glow', { emissive: 0.75 * (o.lit ?? 1), night: 0.75 }] as unknown as string, { color: o.color ?? '#ffcf7a', jitter: 0 }); const r = Math.max(0.018, w * 0.055); b.add(tube([...a(1.08, -0.01), a(1.08, -0.01)[0]].map(([x, y]): V3 => [x, y, 0.05]), r, { around: 5, smooth: false }), 'brass.polished', { color: o.frame ?? GOLD }); b.add(tube([[0, 0, 0.055], [0, h, 0.055]], r * 0.6, { around: 4, smooth: false }), 'brass.polished', { color: o.frame ?? GOLD }); b.add(tube([[-w / 2, h * 0.5, 0.055], [w / 2, h * 0.5, 0.055]], r * 0.6, { around: 4, smooth: false }), 'brass.polished', { color: o.frame ?? GOLD }); b.add(tube([[-w * 0.62, -0.03, 0.06], [w * 0.62, -0.03, 0.06]], r * 1.5, { around: 5, smooth: false }), 'brass.polished', { color: o.frame ?? GOLD }); }

export interface FanOpts { /** one colour per panel, repeated */ colors: string[]; rib?: string; ribSurf?: string; /** thickness of a rib at the root */ r?: number; /** how far the ribs bend, as a vector at their middle */ bow?: V3; /** how deep the free edge is cut between two ribs, 0..1 */ scallop?: number; /** how full the cloth is */ puff?: number; surf?: string; /** where the cloth starts along the rib */ from?: number; thick?: number; /** a bead at the tip of every rib */ bead?: string; rows?: number; cols?: number; edge?: string }
/** cloth between ribs that spread from one root: sails, fins, wings */
export function fan(b: Batch, root: V3, tips: V3[], o: FanOpts): void {
  const bow = o.bow ?? [0, 0, 0], at = (i: number, v: number): V3 => { const t = tips[i], k = Math.sin(v * PI * 0.9); return [0, 1, 2].map((c) => root[c] + (t[c] - root[c]) * v + bow[c] * k) as V3; }, sc = o.scallop ?? 0.16, f = o.from ?? 0.08, pu = o.puff ?? 0, nv = o.rows ?? 7, nu = o.cols ?? 6;
  for (let i = 0; i < tips.length - 1; i++) {
    const A = tips[i], B = tips[i + 1], p = [A[0] - root[0], A[1] - root[1], A[2] - root[2]], q = [B[0] - root[0], B[1] - root[1], B[2] - root[2]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1, w = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    const pt = (u: number, v: number, lift = 0): V3 => { const e = lerp(f, 1 - sc * Math.sin(u * PI), v), a = at(i, e), c = at(i + 1, e), d = (pu * w * Math.sin(u * PI) * Math.sin(v * PI * 0.8) + lift) / l; return [0, 1, 2].map((k) => lerp(a[k], c[k], u) + n[k] * d) as V3; };
    b.add(sheet(nu, nv, (u, v) => pt(u, v), { thick: o.thick ?? 0.025 }), o.surf ?? 'silk', { color: o.colors[i % o.colors.length], jitter: 0.02 }); if (o.edge) b.add(tube(Array.from({ length: nu + 1 }, (_, k) => pt(k / nu, 1)), (o.r ?? 0.05) * 0.5, { around: 4 }), 'brass.polished', { color: o.edge });
  }
  const r = o.r ?? 0.05; tips.forEach((t, i) => { b.add(tube([0, 0.25, 0.5, 0.75, 1].map((v) => at(i, v)), (v) => r * (1 - 0.72 * v), { around: 5 }), o.ribSurf ?? 'brass.polished', { color: o.rib ?? GOLD }); if (o.bead) gem(b, t, r * 1.7, r * 3.2, r * 1.6, o.bead); });
}
/** a cloth with the star of the islands on a bowed arm: pole, crescent, one long flag that moves */
export function banner(b: Batch, at: V3, yaw: number, h: number, color: string, trim = GOLD): void {
  b.at(at, yaw, () => {
    b.add(lathe([[0.15, -0.3], [0.15, 0.08], [0.06, 0.18], [0.045, h * 0.5], [0.035, h]], 9), 'wood.varnish', { color: '#9a6440' }); gem(b, [0, h + 0.08, 0], 0.075, 0.20, 0.10, '#ffd27a'); for (const y of [h * 0.3, h - 0.16]) b.add(cyl(0.06, 0.06, 0.06, 9), 'brass.polished', { at: [0, y, 0], color: GOLD });
    b.add(tube([[0, h - 0.12, 0], [0.26, h - 0.02, 0], [0.56, h - 0.1, 0], [0.86, h - 0.26, 0]], (t) => 0.03 - 0.012 * t, { around: 6 }), 'brass.polished', { color: GOLD });
    const W = 0.66, H = Math.min(1.9, h * 0.62), y0 = h - 0.19, P = (u: number, v: number, z = 0): V3 => [0.10 + u * W, y0 - 0.06 * Math.sin(u * PI) - v * (H - (v > 0.8 ? 0 : 0)) * (v > 0.999 ? 1 - 0.20 * (1 - Math.abs(u * 2 - 1)) : 1), z + 0.04 * Math.sin(v * 5 + u * 2)], sw = (u: number, v: number): [number, number, number, number] => [0.25 * v, 0, v * 0.30 + 0.05 * u * v, Math.min(1, v * 1.3)];
    b.add(sheet(6, 10, (u, v) => P(u, v), { thick: 0.012, sway: sw }), 'silk', { color, jitter: 0 }); for (const s of [-1, 1]) b.add(sheet(1, 10, (u, v) => P(s < 0 ? 0.0 + u * 0.09 : 0.91 + u * 0.09, v * 0.985, 0.011), { sway: (u, v) => sw(s < 0 ? u * 0.09 : 0.91 + u * 0.09, v) }), 'silk', { color: trim, jitter: 0 });
    // the star: eight small sheets in the same wind
    const S = starPoly(0.27, 0.24), cu = 0.5, cv = 0.36; for (let i = 0; i < 8; i++) { const p = S[i], q = S[(i + 1) % 8]; b.add(sheet(1, 2, (u, v) => { const x = lerp(p[0], q[0], u) * v, y = lerp(p[1], q[1], u) * v; return P(cu + x / W, cv - y / H, 0.022); }, { sway: (u, v) => { const x = lerp(p[0], q[0], u) * v, y = lerp(p[1], q[1], u) * v; return sw(cu + x / W, cv - y / H); } }), 'silk', { color: trim, jitter: 0 }); }
  });
}
/** a standing stone, rough, with a flat face; the signs are cut in by the caller, in its own frame */
export function menhir(b: Batch, at: V3, yaw: number, r: number, h: number, signs?: (b: Batch) => unknown, color = '#a9aecb'): void {
  const R = b.rng; b.at(at, yaw, () => { b.add(lathe([[r * 0.96, -0.5], [r * 1.0, h * 0.10], [r * 0.90, h * 0.46], [r * 0.80, h * 0.80], [r * 0.50, h * 0.97], [0, h]], 6, { crease: 12, bevel: 0.03, shape: (a) => 1 + 0.07 * Math.sin(a * 2 + 1) }).scale(1, 1, 0.66), 'limestone', { color, top: 'moss', topAmount: 0.45 }); for (let i = 0; i < 5; i++) { const a = R.range(0, 6.28), d = r * R.range(1.05, 1.5), s = R.range(0.16, 0.3); b.add(stone(s, s * 0.7, s, { rng: R }), 'limestone', { at: [Math.cos(a) * d, 0.03, Math.sin(a) * d * 0.8], rot: R.range(0, 6), color: '#b6bad2', top: 'moss', topAmount: 0.4 }); } signs?.(b); });
}
