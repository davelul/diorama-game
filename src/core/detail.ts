/**
 * How fine modelled shapes have to be at the current quality, in world units. The engine sets it; the building kits read it while they model.
 * From where one plays, a unit is some 33 pixels at 720p and 50 at 1080p: a facet that strays 0.002 from the true curve cannot be seen, one that strays 0.012 is a third of a pixel at 720p.
 */
export interface Detail {
  /** how far facets may stray from the true curve: decides how many sides round things get */ chord: number;
  /** how far curved strips, sheets and tubes may stray when rows of them are left out; 0 = leave them as modelled */ thin: number;
  /** bevels narrower than this are left sharp */ bevel: number;
  /** parts whose longest side is shorter are left out altogether */ speck: number;
  /** parts whose longest / middle side is shorter cast no shadow (there is less than one texel of it) */ cast: number; thread: number;
  /** different shapes of one plant or stone, each of them a draw call (tall ones get one more) */ kinds: number;
}
const TABLE: Record<string, Detail> = {
  low: { chord: 0.012, thin: 0.012, bevel: 0.04, speck: 0.045, cast: 0.16, thread: 0.045, kinds: 1 },
  medium: { chord: 0.005, thin: 0.004, bevel: 0.022, speck: 0, cast: 0.09, thread: 0.022, kinds: 3 },
  high: { chord: 0.0016, thin: 0, bevel: 0, speck: 0, cast: 0.05, thread: 0.012, kinds: 9 },
  ultra: { chord: 0, thin: 0, bevel: 0, speck: 0, cast: 0, thread: 0, kinds: 9 },
};
export const detail: Detail & { name: string } = { name: 'ultra', ...TABLE.ultra };
export function setDetail(quality: string): void { Object.assign(detail, TABLE[quality] ?? TABLE.ultra, { name: quality }); }
/** a drawn picture, ready to become a texture: at low a quarter of its pixels, since a unit is 33 to 50 pixels on the screen and most pictures have 100 and more of their own */
export function shrink(cv: HTMLCanvasElement): HTMLCanvasElement {
  if (detail.name !== 'low' || Math.max(cv.width, cv.height) < 1024) return cv; const c = document.createElement('canvas'); c.width = cv.width >> 1; c.height = cv.height >> 1; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c.width, c.height); cv.width = cv.height = 1; return c;
}
/** sides a round thing of radius r needs, never more than asked for */
export function sides(n: number, r: number, arc = Math.PI * 2): number {
  if (!detail.chord || n <= 3) return n; const k = detail.chord / Math.max(1e-6, Math.abs(r)); return Math.min(n, Math.max(r < 0.02 ? 3 : 4, Math.ceil(arc / (2 * Math.acos(1 - Math.min(1, k))) - 0.05)));
}
/** bevel width, or 0 when nobody could see it. A bevel that takes a good part of the thinnest side (a cushion) is a shape, not an edge, and stays. */
export const bevelled = (r: number, side = 1e9): number => (r < detail.bevel && (r < 0.016 || r < side * 0.25) ? 0 : r);
/**
 * Which of n rows are needed: greedily drops rows as long as `off(a, k, b)`, the distance of row k from the straight line between rows a and b, stays under `tol`.
 * `most`: never bridge more than so many rows.
 */
export function keepRows(n: number, off: (a: number, k: number, b: number) => number, tol = detail.thin, most = 1e9): number[] {
  const out: number[] = []; if (!tol || n < 3) { for (let k = 0; k < n; k++) out.push(k); return out; }
  let a = 0; out.push(0); while (a < n - 1) { let b = a + 1; grow: while (b + 1 < n && b + 1 - a <= most) { for (let k = a + 1; k <= b; k++) if (off(a, k, b + 1) > tol) break grow; b++; } out.push(b); a = b; } return out;
}
