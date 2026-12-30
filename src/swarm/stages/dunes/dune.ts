/** Dunes from their crest lines. Upwind they climb gently, downwind they fall at the angle of repose; the edge between the two stays as sharp as a knife. Pure maths (the recipe of the oasis diorama, for any list of dunes). */
import { clamp, clamp01 } from '@/core/math';

export type P3 = [number, number, number];
/** crest = [x, z, height] from left to right as seen with the falling side in front; long = length of the windward slope per unit of height */
export interface Dune { crest: P3[]; long: number }
export const REPOSE = 0.6;
interface Seg { ax: number; az: number; bx: number; bz: number; ha: number; hb: number; t: number; d2: number }
/** a spline through the crest, cut into short straight pieces */
const curve = (c: P3[], n = 9): P3[] => { const out: P3[] = [], at = (i: number): P3 => c[clamp(i, 0, c.length - 1)]; for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2), f = (q: number): number => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t); out.push([f(0), f(1), Math.max(0, f(2))]); } out.push(c[c.length - 1]); return out; };
export interface Field { crests: P3[][]; /** height over the flat */ height(x: number, z: number): number; /** the falling side, drawn: > 0 on it, 0 along its outline, in units */ lee(x: number, z: number): number }
export function duneField(list: Dune[]): Field {
  const crests = list.map((d) => curve(d.crest));
  const D = crests.map((c, i) => { const segs: Seg[] = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < c.length - 1; k++) { const a = c[k], b = c[k + 1]; segs.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], ha: a[2], hb: b[2], t: 0, d2: 0 }); const r = Math.max(a[2], b[2]) * list[i].long + 0.5; for (const p of [a, b]) { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); z0 = Math.min(z0, p[1] - r); z1 = Math.max(z1, p[1] + r); } } return { segs, x0, z0, x1, z1, long: list[i].long }; });
  // which pieces of which crests can have a say in a square of two units: only those are asked, and the answer is the same
  interface Part { segs: Seg[]; x0: number; z0: number; x1: number; z1: number; long: number }
  const R = 64, C = 2, N = (2 * R) / C, half = C * Math.SQRT1_2 + 1e-6, tiles: (Part[] | undefined)[] = [];
  const near = (x: number, z: number): Part[] => {
    const i = Math.floor((x + R) / C), j = Math.floor((z + R) / C); if (i < 0 || j < 0 || i >= N || j >= N) return D; const had = tiles[j * N + i]; if (had) return had;
    const cx = (i + 0.5) * C - R, cz = (j + 0.5) * C - R, out: Part[] = [];
    for (const q of D) {
      const far = q.segs.map((s) => { const ux = s.bx - s.ax, uz = s.bz - s.az, px = cx - s.ax, pz = cz - s.az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)); return Math.hypot(px - ux * t, pz - uz * t); }), least = Math.min(...far), lim = Math.sqrt(6 * (least + half) ** 2 + 0.5) + half;
      const segs = q.segs.filter((_, k) => far[k] <= lim); if (segs.some((s) => far[q.segs.indexOf(s)] - half <= Math.max(s.ha, s.hb) * Math.max(q.long, 1.7) + 1)) out.push({ ...q, segs });
    }
    return (tiles[j * N + i] = out);
  };
  return {
    crests,
    height(x, z) {
      let best = 0;
      for (const q of near(x, z)) {
        if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; let least = 1e9, side = 1;
        for (const s of q.segs) { const ux = s.bx - s.ax, uz = s.bz - s.az, px = x - s.ax, pz = z - s.az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)), dx = px - ux * t, dz = pz - uz * t; s.t = t; s.d2 = dx * dx + dz * dz; if (s.d2 < least) { least = s.d2; side = ux * pz - uz * px; } }
        let S = 0, W = 0; const lim = least * 6 + 0.5;
        for (const s of q.segs) { if (s.d2 > lim) continue; const H = s.ha + (s.hb - s.ha) * s.t, d = Math.sqrt(s.d2), i = 1 / (s.d2 + 0.004), w = i * i * i; let h = 0; if (H > 0) { if (side > 0) h = H - REPOSE * d; else { const u = d / (H * q.long); h = u >= 1 ? 0 : H * (1 - u) * (1 - u) * (1 + 1.25 * u); } } S += h * w; W += w; }
        if (S / W > best) best = S / W;
      }
      return best;
    },
    lee(x, z) {
      let v = -1; for (const q of near(x, z)) { if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; let least = 1e9, side = 1, H = 0; for (const s of q.segs) { const ux = s.bx - s.ax, uz = s.bz - s.az, px = x - s.ax, pz = z - s.az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)), dx = px - ux * t, dz = pz - uz * t, d2 = dx * dx + dz * dz; if (d2 < least) { least = d2; side = ux * pz - uz * px; H = s.ha + (s.hb - s.ha) * t; } } const d = Math.sqrt(least); v = Math.max(v, side > 0 ? Math.min(d + 0.02, (H / REPOSE) * 0.94 - d) : -d); }
      return v;
    },
  };
}
