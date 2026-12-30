/** Small joinery shared by the cove's buildings: panes, sash windows, plank doors, lanterns, posts that have stood in the sea. */
import { Batch, Geo, ball, box, cyl, lathe, ring, type V3 } from '@/kit';

export const RED = '#a3301f', RED_OLD = '#8c2a1c', WHITE = '#ece6d8', OCHRE = '#c98a2c', TAR = '#2b2119', OILSKIN = '#e8b11f', SEA_GREEN = '#3d6b62';

/** Upright glass with a lived-in room behind it. Origin: bottom centre, facing +Z. */
export function pane(b: Batch, w: number, h: number, at: V3, o: { tint?: string; light?: number; style?: 0 | 1; flicker?: number; rot?: number } = {}): void {
  const g = new Geo(), s = b.rng.next() * 50, a = w / 2; for (const [x, y] of [[-a, 0], [a, 0], [a, h], [-a, h]]) g.v(x, y, 0, 0, 0, 1, x, y, s, w / 8, h / 8, 0); g.quad(0, 1, 2, 3);
  b.add(g, 'glow', { at, rot: o.rot ?? 0, bucket: 'window', color: o.tint ?? '#ffc67a', jitter: 0.05, data: [Math.round((o.light ?? 0.85) * 255), 1, o.style ?? 0, Math.round((o.flicker ?? 0.06) * 255)] });
}
/** White-trimmed sash window, w × h glass, sits on a wall whose surface is z = 0. Origin: centre of the sill. */
export function sash(b: Batch, w: number, h: number, at: V3, o: { rot?: number; cols?: number; rows?: number; trim?: string; light?: number; box?: string } = {}): void {
  const t = 0.1, trim = o.trim ?? WHITE, paint = 'wood.paint.new', nx = o.cols ?? 2, ny = o.rows ?? 2;
  b.at(at, o.rot ?? 0, () => {
    pane(b, w, h, [0, 0, 0.015], { light: o.light });
    for (const s of [-1, 1]) b.add(box(t, h + t * 0.4, 0.09, { wobble: 0.006 }), paint, { at: [s * (w / 2 + t / 2), h / 2, 0.035], color: trim });
    b.add(box(w + t * 3, t * 1.15, 0.11, { wobble: 0.006 }), paint, { at: [0, h + t * 0.5, 0.045], color: trim }); b.add(box(w + t * 3.3, 0.045, 0.17), paint, { at: [0, h + t * 1.2, 0.07], color: trim });
    b.add(box(w + t * 3, 0.07, 0.19, { wobble: 0.006 }), paint, { at: [0, -0.035, 0.08], color: trim });
    for (let i = 1; i < nx; i++) b.add(box(0.045, h, 0.05, { skip: ['-z'] }), paint, { at: [(i / nx - 0.5) * w, h / 2, 0.035], color: trim });
    for (let i = 1; i < ny; i++) b.add(box(w, 0.04, 0.045, { skip: ['-z'] }), paint, { at: [0, (i / ny) * h, 0.032], color: trim });
    if (o.box) { b.add(box(w + 0.1, 0.17, 0.2), 'wood.paint', { at: [0, -0.16, 0.16], color: '#5b7f74' }); for (let i = 0; i < 9; i++) b.add(ball(0.055, 6), 'matte', { at: [(i / 8 - 0.5) * w, -0.03 + b.rng.range(0, 0.05), 0.16 + b.rng.range(-0.05, 0.06)], color: i % 3 ? o.box : '#5d7a35', jitter: 0.25 }); }
  });
}
/** Plank door with ledges, strap hinges and a ring. Origin: threshold centre, facing +Z. */
export function door(b: Batch, w: number, h: number, at: V3, o: { rot?: number; color?: string; trim?: string; pane?: boolean } = {}): void {
  const n = Math.max(3, Math.round(w / 0.19)), c = o.color ?? SEA_GREEN, trim = o.trim ?? WHITE;
  b.at(at, o.rot ?? 0, () => {
    for (let i = 0; i < n; i++) b.add(box(w / n - 0.012, h, 0.07, { wobble: 0.004, skip: ['-z'] }), 'wood.paint', { at: [((i + 0.5) / n - 0.5) * w, h / 2, 0.02], color: c });
    for (const y of [0.18, 0.82]) { b.add(box(w * 0.78, 0.055, 0.025), 'iron', { at: [-w * 0.09, h * y, 0.068] }); b.add(ball(0.035, 8), 'iron', { at: [w * 0.3, h * y, 0.07] }); }
    b.add(ring(0.05, 0.012, 12, 5), 'brass', { at: [w * 0.33, h * 0.47, 0.085], rot: [Math.PI / 2, 0, 0] });
    if (o.pane) pane(b, w * 0.42, h * 0.24, [0, h * 0.6, 0.06], { style: 1, light: 0.7 });
    for (const s of [-1, 1]) b.add(box(0.11, h + 0.04, 0.12), 'wood.paint.new', { at: [s * (w / 2 + 0.055), h / 2, 0.03], color: trim }); b.add(box(w + 0.34, 0.12, 0.14), 'wood.paint.new', { at: [0, h + 0.06, 0.04], color: trim }); b.add(box(w + 0.44, 0.045, 0.2), 'wood.paint.new', { at: [0, h + 0.14, 0.06], color: trim });
    b.add(box(w + 0.1, 0.07, 0.2), 'wood.old', { at: [0, -0.02, 0.07] });
  });
}
/** Ship's lantern: brass cage, lit globe. Origin: hanging ring. Registers its own light. */
export function lantern(b: Batch, at: V3, o: { s?: number; color?: string; power?: number; radius?: number; priority?: number } = {}): void {
  const s = o.s ?? 1; b.at(at, 0, () => {
    b.add(ring(0.045 * s, 0.009 * s, 10, 5), 'brass', { at: [0, -0.04 * s, 0], rot: [Math.PI / 2, 0, 0] });
    b.add(lathe([[0, -0.08], [0.05, -0.09], [0.06, -0.12], [0.13, -0.17], [0.14, -0.2], [0, -0.2]].map(([r, y]) => [r * s, y * s]), 12), 'brass'); b.add(lathe([[0, -0.44], [0.12, -0.44], [0.13, -0.4], [0.09, -0.38], [0, -0.38]].map(([r, y]) => [r * s, y * s]), 12), 'brass');
    b.add(lathe([[0.075, -0.38], [0.095, -0.3], [0.08, -0.2]].map(([r, y]) => [r * s, y * s]), 12, { bevel: 0 }), 'glow', { color: o.color ?? '#ffb04e' });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; b.add(cyl(0.008 * s, 0.008 * s, 0.2 * s, 5), 'brass', { at: [Math.sin(a) * 0.115 * s, -0.39 * s, Math.cos(a) * 0.115 * s] }); }
    b.light([0, -0.3 * s, 0], { color: o.color ?? '#ffa347', intensity: o.power ?? 9, radius: o.radius ?? 6, night: 1, flicker: 0.12, priority: o.priority ?? 1 });
  });
}
