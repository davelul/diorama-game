/** The signs of the star script (view/hearth), cut into stone or standing in the air: flat strokes in the frame one is in, x to the right, y up, facing +Z. The only writing there is in this world. */
import { box, extrude, type Batch, type V2 } from '@/kit';
import { GLYPHS } from '@/view/hearth';

export type Skin = Parameters<Batch['add']>[1];
export interface Ink { /** surface, default 'glow.always' */ surface?: Skin; color?: string; /** how thick a stroke is, as a part of the size. Default .13 */ w?: number; /** how far it stands out of the stone */ deep?: number }
/** one sign, `s` tall, its middle at the origin */
export function rune(b: Batch, i: number, s: number, o: Ink = {}): void {
  const w = (o.w ?? 0.13) * s, d = o.deep ?? 0.05; for (const line of GLYPHS[((i % GLYPHS.length) + GLYPHS.length) % GLYPHS.length]) for (let k = 0; k + 1 < line.length; k++) {
    const [ax, ay] = line[k], [bx, by] = line[k + 1], L = Math.hypot(bx - ax, by - ay) * s; if (L < 1e-3) continue; b.add(box(L + w * 0.8, w, d, { bevel: 0, skip: ['-z'] }), o.surface ?? 'glow.always', { at: [((ax + bx) / 2) * s, ((ay + by) / 2) * s, d / 2 - 0.01 + 0.002 * (k % 3)], rot: [0, 0, Math.atan2(by - ay, bx - ax)], color: o.color ?? '#8fe8ff', top: 'none', jitter: 0 });
  }
}
/** a row of them, `n` signs from the left */
export function script(b: Batch, n: number, s: number, gap: number, seed = 0, o: Ink = {}): void { for (let i = 0; i < n; i++) b.at([(i - (n - 1) / 2) * gap, 0, 0], 0, () => rune(b, i * 3 + seed * 7 + 1, s, o)); }
/** on a ring that lies flat on the ground (or whatever the frame makes of it), read from the middle */
export function wheel(b: Batch, n: number, R: number, s: number, y: number, seed = 0, o: Ink = {}): void { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; b.at([Math.sin(a) * R, y, Math.cos(a) * R], [-Math.PI / 2, 0, 0], () => b.at([0, 0, 0], [0, 0, a + Math.PI], () => rune(b, i * 3 + seed, s, o))); } }
/** star with `n` points, r out and q in */
export const star = (n: number, r: number, q: number, a0 = 0): V2[] => Array.from({ length: n * 2 }, (_, k): V2 => { const a = a0 + (k / (n * 2)) * 6.2832, l = k % 2 ? q : r; return [Math.sin(a) * l, Math.cos(a) * l]; }).reverse();
/** a flat star on the plane one is in, facing +Z */
export function starlet(b: Batch, r: number, o: Ink & { n?: number; q?: number } = {}): void { const d = o.deep ?? 0.05; b.add(extrude(star(o.n ?? 4, r, r * (o.q ?? 0.36)), d, { bevel: 0 }), o.surface ?? ['gold', { emissive: 0.62, night: 0.85 }], { at: [0, 0, 0], color: o.color ?? '#ffd678', top: 'none', jitter: 0 }); }
