/** Garden wall of white plaster under grey tiles, and the moon gate in it. */
import { box, extrude, lay, ring, sheet, sweep, stone, rrect, type Batch, type Slope, type V2, type V3 } from '@/kit';
import { GATE, RIM_WALL, WALL, ground } from './land';
import { CEDAR, TILE, TILE_DARK, onigawara, ridge } from './kawara';

export const WHITE = '#eee8dc';
/** little tiled roof along X from x0 to x1, eaves at y */
export function coping(b: Batch, x0: number, x1: number, y: number, w: number, rise: number, ends = true): void {
  const L = Math.hypot(w, rise), hw = (x1 - x0) / 2, cx = (x0 + x1) / 2; for (const s of [1, -1]) { const S: Slope = { L, half: () => hw, P: (u, v) => { const t = v / L; return [cx + u * s, y + rise * (0.8 * t + 0.2 * t * t), s * w * (1 - t)]; } }; b.add(sheet(2, 3, (i, j) => { const p = S.P((i * 2 - 1) * hw, j * L); return [p[0], p[1] - 0.05, p[2]]; }, { thick: 0.05, map: 'tri' }), 'plaster', { color: WHITE }); lay(b, S, { cover: 'tile', surface: 'slate', color: TILE, accent: TILE_DARK, tileW: 0.44, tileL: 0.42, wear: 0 }); }
  ridge(b, [[x0 - 0.04, y + rise + 0.05, 0], [cx, y + rise + 0.05, 0], [x1 + 0.04, y + rise + 0.05, 0]], 0.95, 2); if (ends) { onigawara(b, [x0 - 0.08, y + rise + 0.04, 0], -Math.PI / 2, 0.75); onigawara(b, [x1 + 0.08, y + rise + 0.04, 0], Math.PI / 2, 0.75); }
}
/** 月 in four strokes, w × h, faces +Z */
function tsuki(b: Batch, h: number): void { const w = h * 0.62, t = h * 0.1, S = 'gold', bar = (x: number, y: number, ww: number, hh: number): void => { b.add(box(ww, hh, 0.03, { bevel: 0.008 }), S, { at: [x, y, 0] }); }; b.add(sweep(rrect(t, 0.03, 0.008), [[-w / 2, h / 2, 0], [-w / 2, 0, 0], [-w * 0.56, -h * 0.32, 0], [-w * 0.74, -h * 0.56, 0]], { seg: 8, scale: (q) => 1 - 0.5 * q * q }), S); bar(0.0, h / 2 - t / 2, w, t); bar(w / 2, -0.02 * h, t, h * 1.02); bar(-0.0, h * 0.17, w * 0.92, t * 0.8); bar(-0.0, -h * 0.13, w * 0.92, t * 0.8); b.add(extrude([[0, 0], [-h * 0.14, h * 0.06], [-h * 0.02, h * 0.12]], 0.03, { bevel: 0.006 }), S, { at: [w / 2, -h * 0.53, 0] }); }

export function moonGate(b: Batch): void {
  const g0 = ground(GATE.x, GATE.z), r = GATE.r, cy = 1.46, H = 4.35, hw = 3.2, foot = -0.5;
  b.at([GATE.x, g0, GATE.z], GATE.rot, () => {
    // the leaf with the round hole; the hole stands on the path
    const a0 = Math.asin((foot + 0.0001 - cy) / r > -1 ? (foot - cy) / r : -1), o: V2[] = [[-hw, foot], [Math.cos(Math.PI - a0) * r, foot]]; const N = 44; for (let i = 0; i <= N; i++) { const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / N; o.push([Math.cos(a) * r, cy + Math.sin(a) * r]); } o.push([hw, foot], [hw, H], [-hw, H]);
    b.add(extrude(o, 0.52, { bevel: 0.03, smooth: 40 }), 'plaster', { color: WHITE, jitter: 0.01, tex: 1.4 });
    // rim: two rings of thin tiles with a cedar ring between, on both faces
    for (const s of [1, -1]) { const z = s * 0.27; const arc = (rr: number): V3[] => { const P: V3[] = []; for (let i = 0; i <= 40; i++) { const a = Math.PI - a0 + 0.02 - ((Math.PI - 2 * a0 + 0.04) * i) / 40; P.push([Math.cos(a) * rr, cy + Math.sin(a) * rr, z]); } return P; }; b.add(sweep(rrect(0.1, 0.13, 0.02), arc(r + 0.045), { seg: 44, up: [0, 0, 1] }), 'wood', { color: CEDAR }); const n = 26; for (let i = 0; i <= n; i++) { const a = -a0 * -1 + ((Math.PI - 2 * a0) * i) / n; if (cy + Math.sin(a) * (r + 0.2) < 0.02) continue; b.add(box(0.26, 0.42, 0.12, { bevel: 0.03 }), 'slate', { at: [Math.cos(a) * (r + 0.24), cy + Math.sin(a) * (r + 0.24), z], rot: [0, 0, a], color: i % 2 ? TILE : TILE_DARK }); } }
    // plaque
    b.at([0, H - 0.34, 0.33], [0.1, 0, 0], () => { b.add(box(1.06, 0.5, 0.07, { bevel: 0.02 }), 'wood.walnut', { color: '#3b261a' }); b.add(ring(0.01, 0.005, 4, 4), 'gold'); b.at([0.0, 0, 0.045], 0, () => tsuki(b, 0.3)); for (const s of [-1, 1]) b.add(box(0.06, 0.56, 0.1, { bevel: 0.015 }), 'wood.walnut', { at: [s * 0.55, 0, 0.0], color: '#53361f' }); for (const s of [-1, 1]) b.add(box(1.2, 0.06, 0.1, { bevel: 0.015 }), 'wood.walnut', { at: [0, s * 0.27, 0.0], color: '#53361f' }); });
    // roof with a beam under it
    for (const s of [-1, 1]) b.add(box(hw * 2 + 0.3, 0.13, 0.12, { bevel: 0.02 }), 'wood', { at: [0, H - 0.0, s * 0.3], color: CEDAR }); for (let i = 0; i <= 8; i++) b.add(box(0.14, 0.12, 1.25, { bevel: 0.015 }), 'wood', { at: [(i / 8 - 0.5) * (hw * 2 + 0.1), H + 0.1, 0], color: CEDAR }); coping(b, -hw - 0.4, hw + 0.4, H + 0.14, 0.82, 0.55);
  });
  // the wall on both sides steps down with the ground; from its left end it follows the rim of the slab until the brook goes under it
  const cs = Math.cos(GATE.rot), sn = Math.sin(GATE.rot), at = (x: number): V2 => [GATE.x + cs * x, GATE.z - sn * x];
  wall(b, [at(WALL.left), at((WALL.left - hw) / 2), at(-hw)], [true, false]); wall(b, [at(hw), at((WALL.right + hw) / 2), at(WALL.right)], [false, true]); wall(b, RIM_WALL, [true, true]);
}
/** White plaster on a foot of granite, a cedar post at every joint, a tiled coping on top: one piece between every two points. */
export function wall(b: Batch, pts: readonly V2[], ends: [boolean, boolean], tall = 1.75): void {
  const R = b.rng; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [cx, cz] = pts[i], L = Math.hypot(cx - ax, cz - az), rot = Math.atan2(-(cz - az), cx - ax), h = [0, 0.5, 1].map((t) => ground(ax + (cx - ax) * t, az + (cz - az) * t)), lo = Math.min(...h), top = Math.max(...h) + tall - lo;
    b.at([(ax + cx) / 2, lo, (az + cz) / 2], rot, () => {
      const n = Math.max(2, Math.round(L / 1.1)); for (let k = 0; k < n; k++) b.add(stone(L / n + 0.08, 0.62, 0.74, { rng: R, round: 0.22, rough: 0.04, detail: 3, cuts: 4 }), 'granite', { at: [((k + 0.5) / n - 0.5) * L, 0.12, 0], color: '#a3a6ac', top: 'moss', topAmount: 0.4 });
      b.add(box(L + 0.02, top - 0.2, 0.42, { bevel: 0.01 }), 'plaster', { at: [0, (top + 0.2) / 2, 0], color: WHITE, tex: 1.4 });
      for (const e of [-1, 1]) if (e < 0 ? i > 1 || ends[0] : i < pts.length - 1 || ends[1]) b.add(box(0.2, top - 0.15, 0.54, { grain: 'y', bevel: 0.025 }), 'wood', { at: [(e * L) / 2, (top + 0.15) / 2, 0], color: CEDAR });
      coping(b, -L / 2 - 0.06, L / 2 + 0.06, top, 0.6, 0.38, (i === 1 && ends[0]) || (i === pts.length - 1 && ends[1]));
    });
  }
}
