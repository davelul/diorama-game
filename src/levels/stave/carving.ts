/** Woodcarver's bench: dragon heads, pierced ridge crests, interlaced portal planks, turned columns. Everything is real relief, cut slightly too deep, as on any good model. */
import { detail } from '@/core/detail';
import { Batch, ball, box, cyl, extrude, lathe, ring, rrect, sweep, tube, type V2, type V3 } from '@/kit';

export const TAR = '#2c211b', TAR_DARK = '#1f1713', TAR_WARM = '#4b3424', HONEY = '#9c6836', GILT = '#e0ac4c';
const TAU = Math.PI * 2;
/** the dragons look at you with crystal */
const EYE: [string, object] = ['glow', { emissive: 2.6, night: 0.6, flicker: 0.04 }];

/** a wheel of the sun, flat on +Z: eight spokes and a rim. `rays`: pointed flames all round, for the ones that stand against the sky */
export function sunwheel(b: Batch, p: V3, r: number, w: number, d: number, surface: string, color?: string, rays = 0): void {
  b.at(p, 0, () => { const o = color ? { color } : {}, M = Math.PI; b.add(ring(r, w * 0.55, 26, 6).rot(M / 2, 0, 0), surface, { scale: [1, 1, d / w], ...o }); for (let i = 0; i < 4; i++) b.add(box(r * 2, w * 0.72, d * 0.8, { bevel: w * 0.14 }), surface, { rot: [0, 0, (i * M) / 4], ...o }); b.add(lathe([[0, 0], [r * 0.34, 0], [r * 0.3, d * 0.6], [0, d]], 16, { bevel: 0 }).rot(M / 2, 0, 0), surface, o); if (rays) b.add(lathe([[0, 0], [r * 0.34, 0], [r * 0.3, d * 0.6], [0, d]], 16, { bevel: 0 }).rot(-M / 2, 0, 0), surface, o);
    for (let i = 0; i < rays; i++) { const a = (i / rays) * TAU, L = r * (i % 2 ? 0.34 : 0.62), h = (M * r) / rays * 0.98; b.at([Math.sin(a) * r, Math.cos(a) * r, 0], [0, 0, -a], () => b.add(extrude([[-h, 0], [h, 0], [h * 0.35, L * 0.55], [0, L], [-h * 0.35, L * 0.55]], d * 0.8, { bevel: d * 0.15 }), surface, o)); } });
}

/**
 * Dragon for a gable: looks along +X, grows out of its origin (the peak of the bargeboards). About 2 u long at scale 1.
 * A board-thick neck in a proud S, a mane of flames, open jaws, a tongue that ends in a curl.
 */
export function dragon(b: Batch, o: { at: V3; rot?: V3 | number; s?: number; color?: string; lod?: number }): void {
  const col = o.color ?? TAR, S = 'wood.tar', k = o.s ?? 1, seg = o.lod ? 7 : 12;
  b.at(o.at, o.rot ?? 0, () => {
    const p = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
    // neck: starts flat along the ridge, dips, sweeps up and out
    const neck: V3[] = [p(-0.55, -0.1), p(-0.1, 0.02), p(0.32, 0.12), p(0.66, 0.42), p(0.72, 0.86), p(0.66, 1.24), p(0.84, 1.52), p(1.1, 1.56)];
    b.add(sweep(rrect(0.2 * k, 0.36 * k, 0.06 * k), neck, { seg, up: [0, 1, 0], scale: (t) => [1 - 0.32 * t, 1 - 0.38 * t + 0.12 * Math.sin(t * 9)] }), S, { color: col, wear: 0.05 });
    // a carved band runs along the neck on both sides
    for (const z of [1, -1]) { b.add(tube(neck.slice(1, 7).map((q): V3 => [q[0], q[1], z * 0.095 * k]), (t) => (0.034 - 0.014 * t) * k, { around: 5, seg }), S, { color: HONEY, wear: 0.1 }); for (let i = 0; i < 4; i++) { const t = i / 3, q = neck[2 + i]; b.add(ball((0.05 - 0.012 * t) * k, 7), 'gold', { at: [q[0] - 0.09 * k, q[1] - 0.02 * k, z * 0.085 * k] }); } }
    // head: upper jaw with a rolled snout, lower jaw, brow, ears
    const upper: V2[] = [[-0.16, -0.1], [0.06, -0.06], [0.24, -0.02], [0.4, 0.04], [0.56, 0.08], [0.68, 0.06], [0.74, 0.14], [0.7, 0.25], [0.58, 0.27], [0.52, 0.2], [0.4, 0.2], [0.26, 0.27], [0.14, 0.33], [-0.02, 0.3], [-0.18, 0.2]];
    b.at(p(1.0, 1.5), [0, 0, 0.1], () => {
      const sc = (q: V2[]): V2[] => q.map(([x, y]) => [x * k, y * k]);
      b.add(extrude(sc(upper), 0.21 * k, { bevel: 0.05 * k, smooth: 50 }), S, { color: col, wear: 0.06 });
      b.add(extrude(sc([[-0.14, -0.08], [0.08, -0.1], [0.28, -0.2], [0.46, -0.24], [0.58, -0.2], [0.6, -0.27], [0.44, -0.34], [0.24, -0.32], [0.02, -0.24], [-0.14, -0.2]]), 0.16 * k, { bevel: 0.035 * k, smooth: 50 }), S, { color: col, wear: 0.06 });
      b.add(tube([p(0.06, -0.09), p(0.3, -0.12), p(0.52, -0.06), p(0.72, -0.08), p(0.84, 0.02), p(0.8, 0.14), p(0.72, 0.12)], (t) => (0.034 - 0.018 * t) * k, { around: 6, seg: 9 }), 'wood.paint', { color: '#a02c1e', wear: 0.15 });
      for (const z of [1, -1]) {
        b.add(ball(0.062 * k, 9), EYE, { at: p(0.2, 0.17, z * 0.1), color: '#62f0a4' }); b.add(tube([p(0.06, 0.22, z * 0.1), p(0.18, 0.27, z * 0.12), p(0.32, 0.22, z * 0.1)], 0.024 * k, { around: 5, seg: 5 }), S, { color: TAR_WARM });
        b.add(tube([p(0.0, 0.22, z * 0.07), p(-0.16, 0.42, z * 0.13), p(-0.34, 0.5, z * 0.15), p(-0.5, 0.44, z * 0.13)], (t) => 0.05 * k * (1 - t * 0.85), { around: 6, seg: 7 }), S, { color: TAR_WARM, wear: 0.08 });
        for (let i = 0; i < 3; i++) b.add(cyl(0.02 * k, 0.003 * k, 0.07 * k, 5, { bevel: 0 }), 'bone', { at: p(0.36 + i * 0.12, 0.055 + i * 0.015, z * 0.06), rot: [Math.PI, 0, 0] });
      }
    });
    // mane: five flame-shaped fins down the back of the neck
    const fin: V2[] = [[0, -0.1], [0.08, 0.04], [0.06, 0.18], [-0.06, 0.32], [-0.22, 0.36], [-0.14, 0.27], [-0.13, 0.16], [-0.18, 0.04], [-0.16, -0.08]];
    const at: [number, number, number, number][] = [[0.86, 1.72, 0.1, 0.85], [0.56, 1.44, 0.55, 0.95], [0.5, 1.1, 0.95, 1], [0.54, 0.76, 0.85, 1], [0.38, 0.42, 0.45, 0.95], [0.06, 0.22, 0.05, 0.85]];
    for (const [x, y, r, s] of at) b.add(extrude(fin.map(([u, v]): V2 => [u * k * s, v * k * s]), 0.09 * k, { bevel: 0.026 * k, smooth: 45 }), S, { at: p(x, y), rot: [0, 0, r], color: TAR_WARM, wear: 0.1 });
  });
}

/** Pierced crest board standing on a ridge that runs along local X, length len, centred. A row of little three-lobed trees with holes to let the wind sing. */
export function crest(b: Batch, len: number, o: { at?: V3; rot?: V3 | number; h?: number; unit?: number; color?: string } = {}): void {
  const n = Math.max(1, Math.round(len / (o.unit ?? 0.5))), u = len / n, h = o.h ?? 0.42;
  for (let i = 0; i < n; i++) {
    const out: V2[] = [[-u / 2, -0.12], [u / 2, -0.12], [u / 2, h * 0.3], [u * 0.36, h * 0.4], [u * 0.24, h * 0.34], [u * 0.27, h * 0.52], [u * 0.36, h * 0.66], [u * 0.24, h * 0.76], [u * 0.12, h * 0.7], [u * 0.1, h * 0.88], [0, h], [-u * 0.1, h * 0.88], [-u * 0.12, h * 0.7], [-u * 0.24, h * 0.76], [-u * 0.36, h * 0.66], [-u * 0.27, h * 0.52], [-u * 0.24, h * 0.34], [-u * 0.36, h * 0.4], [-u / 2, h * 0.3]];
    const r = Math.min(u * 0.13, 0.065), hole: V2[] = Array.from({ length: 7 }, (_, k) => [Math.cos((k / 7) * TAU) * r, h * 0.2 + Math.sin((k / 7) * TAU) * r]);
    b.at(o.at ?? [0, 0, 0], o.rot ?? 0, () => b.add(extrude(out, 0.075, { bevel: 0.018, smooth: 30, holes: [hole] }), 'wood.tar', { at: [(i + 0.5 - n / 2) * u, 0, 0], color: o.color ?? TAR, wear: 0.08, jitter: 0.12 }));
  }
}

/** Interlace: two snakes braided over and under each other, with tendrils and leaves in the loops. Relief on a plank w wide, h high, face at z = 0. Origin bottom centre. */
export function interlace(b: Batch, w: number, h: number, o: { at?: V3; rot?: V3 | number; turns?: number; flip?: boolean; ground?: string; line?: string } = {}): void {
  const line = o.line ?? HONEY; b.at(o.at ?? [0, 0, 0], o.rot ?? 0, () => {
    b.add(box(w, h, 0.16, { bevel: 0.03, grain: 'y', wobble: 0.008 }), 'wood.tar', { at: [0, h / 2, -0.08], color: o.ground ?? TAR_DARK });
    const turns = o.turns ?? Math.max(2, Math.round(h / (w * 1.25))), a = w * 0.3, N = turns * 8, R = b.rng;
    for (const s of [0, 1]) {
      const pts: V3[] = []; for (let i = 0; i <= N; i++) { const t = i / N, ph = t * turns * Math.PI + s * Math.PI; pts.push([Math.sin(ph) * a * (1 - 0.15 * t), 0.1 + t * (h - 0.24), 0.028 + 0.03 * Math.cos(ph * 2 + (s ? Math.PI : 0) + Math.PI / 2)]); }
      b.add(tube(pts, (t) => w * (0.082 - 0.04 * t) * (0.85 + 0.15 * Math.sin(t * 40)), { around: 6, seg: N * 2 }), 'wood.tar', { color: line, wear: 0.2, jitter: 0.03 });
      // bead line riding on the snake's back
      b.add(tube(pts.map((q): V3 => [q[0], q[1], q[2] + w * 0.07]), (t) => w * 0.018 * (1 - t * 0.5), { around: 4, seg: N * 2 }), 'gold', { wear: 0.25 });
      // heads biting at the top
      const e = pts[pts.length - 1]; b.add(ball(w * 0.095, 9, 1.25), 'wood.tar', { at: [e[0], e[1] + w * 0.05, 0.05], color: line, wear: 0.2 }); b.add(ball(w * 0.026, 6), 'gold', { at: [e[0] + (s ? -1 : 1) * w * 0.05, e[1] + w * 0.08, 0.05 + w * 0.09] });
    }
    { const v: V3[] = []; for (let i = 0; i <= N; i++) { const t = i / N, ph = t * turns * Math.PI + Math.PI / 2; v.push([Math.sin(ph) * a * 1.28, 0.08 + t * (h - 0.2), 0.03 + 0.034 * Math.cos(ph * 4)]); } for (const s of [1, -1]) b.add(tube(v.map((q): V3 => [q[0] * s, q[1], q[2] + (s > 0 ? 0 : 0.006)]), (t) => w * (0.03 - 0.008 * t), { around: 5, seg: N * 2 }), 'wood.tar', { color: line, wear: 0.3 }); }
    for (let i = 0; i < turns; i++) for (const s of [-1, 1]) { // tendrils curling into leaves
      const y = 0.1 + ((i + 0.5) / turns) * (h - 0.24), q = s * a * 0.98; const c: V3[] = []; for (let k = 0; k <= 7; k++) { const t = k / 7, an = t * 4.4 + (s > 0 ? 0 : Math.PI), r = w * 0.15 * (1 - t * 0.75); c.push([q * 1.06 + Math.cos(an) * r * -1, y + Math.sin(an) * r * (o.flip ? -1 : 1), 0.02]); }
      b.add(tube(c, (t) => w * (0.034 - 0.012 * t), { around: 5, seg: 9 }), 'wood.tar', { color: line, wear: 0.25 }); b.add(ball(w * 0.045, 6), 'wood.tar', { at: c[7], color: line, wear: 0.3 }); void R;
    }
    for (const s of [-1, 1]) b.add(box(0.05, h, 0.06, { grain: 'y' }), 'wood.tar', { at: [s * (w / 2 - 0.02), h / 2, 0.01], color: TAR_WARM, wear: 0.12 });
  });
}

/** Stout turned column with a cushion capital. Origin: foot. */
export function column(b: Batch, h: number, r: number, o: { at?: V3; seg?: number; color?: string } = {}): void {
  const f = r * 1.55; if (detail.name === 'low' && r < 0.07) { b.add(lathe([[f, 0], [f, r * 0.9], [r, r * 1.6], [r * 0.96, h - r * 2.2], [f, h - r * 0.9], [f, h]], 5, { crease: 45, bevel: 0 }), 'wood.tar', { at: o.at, color: o.color ?? TAR_WARM, wear: 0.1 }); return; }
  b.add(lathe([[0, 0], [f, 0], [f, r * 0.7], [r * 1.12, r * 1.15], [r * 1.32, r * 1.55], [r, r * 2.0], [r * 0.92, h * 0.5], [r * 0.96, h - r * 2.6], [r * 1.25, h - r * 2.3], [r * 1.0, h - r * 1.95], [f, h - r * 0.9], [f, h], [0, h]], o.seg ?? 10, { crease: 45, bevel: 0.012 }), 'wood.tar', { at: o.at, color: o.color ?? TAR_WARM, wear: 0.1 });
}
/** Outline of a round-headed opening, feet at y0. */
export const archHole = (x: number, y0: number, w: number, h: number, n = 8): V2[] => { const r = w / 2, o: V2[] = [[x - r, y0], [x + r, y0]]; for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI; o.push([x + Math.cos(a) * r, y0 + h - r + Math.sin(a) * r]); } return o; };
