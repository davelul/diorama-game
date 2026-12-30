/** Walls, windows, doors, shutters, chimneys. A wall lies along X, centred, base at y=0; its face is at z=0 looking toward +Z, thickness goes back to −Z. */
import type { Batch } from '../batch';
import { Geo, ball, faceStone, beam, box, extrude, hexa, lathe, log, ring, stone, tube, type V2, type V3 } from '../geo';
import { mixc, place, shade, type Color, type Place } from './util';

export type WallKind = 'plank' | 'clap' | 'log' | 'timber' | 'plaster' | 'stone' | 'brick' | 'ashlar';
export interface Opening { x: number; y: number; w: number; h: number; /** round-headed */ arch?: boolean }
export interface WallOpts extends Place {
  w: number; h: number; kind?: WallKind;
  /** main colour (boards, plaster, stones…) and second colour (battens, timber frame, corner boards) */
  color?: Color; trim?: Color;
  /** extra triangular top of this height */
  gable?: number;
  /** exact top line instead of a straight gable: extra height above h at x (house() uses this to follow curved roofs) */
  topLine?: (x: number) => number;
  /** left out for doors and windows (which bring their own frames) */
  openings?: Opening[];
  thick?: number;
  /** board/course size */
  size?: number;
  /** 0 new … 1 run-down */
  wear?: number;
  /** override the main surface preset */
  surface?: string;
  /** log walls: how far the logs stick out past the corner, and whether this wall starts half a log up */
  overlap?: number; phase?: 0 | 1;
  /** stone kinds: draw the back as well */
  both?: boolean;
}
/** number of the face of a hexa that looks to −Z: behind a wall nobody sees it */
const BACK = 1;
/** intervals of [a,b] not covered by the openings (grown by m) in the band y0..y1 */
function free(a: number, b: number, y0: number, y1: number, os: Opening[], m: number): V2[] {
  let r: V2[] = [[a, b]]; for (const o of os) { if (y1 <= o.y - m || y0 >= o.y + o.h + m) continue; let hw = o.w / 2 + m; if (o.arch) { const top = o.y + o.h - o.w / 2; const e = (y0 + y1) / 2 - top; if (e > 0) hw = Math.sqrt(Math.max(0, hw * hw - e * e)); } const c0 = o.x - hw, c1 = o.x + hw; r = r.flatMap(([p, q]): V2[] => (c1 <= p || c0 >= q ? [[p, q]] : ([[p, Math.min(q, c0)], [Math.max(p, c1), q]] as V2[]).filter(([s, t]) => t - s > 0.02))); } return r;
}
const outline = (w: number, h: number, g: number): V2[] => (g > 0 ? [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + g], [-w / 2, h]] : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]);
const hole = (o: Opening): V2[] => { const a = o.x - o.w / 2, c = o.x + o.w / 2, y0 = Math.max(0.001, o.y), y1 = o.y + o.h; if (!o.arch) return [[a, y0], [c, y0], [c, y1], [a, y1]]; const p: V2[] = [[a, y0], [c, y0]]; const r = o.w / 2; for (let k = 0; k <= 8; k++) { const t = (k / 8) * Math.PI; p.push([o.x + Math.cos(t) * r, y1 - r + Math.sin(t) * r]); } return p; };

/** doors reach the floor: cut them out of the outline as notches (a hole touching the edge cannot be triangulated) */
const notch = (pts: V2[], os: Opening[]): V2[] => { const d = os.filter((q) => q.y < 0.05).sort((p, q) => p.x - q.x); if (!d.length) return pts; const cut = d.flatMap((q): V2[] => { const h = hole(q), a: V2 = [h[0][0], 0], c: V2 = [h[1][0], 0]; return [a, ...h.slice(2).reverse(), c]; }); return [pts[0], ...cut, ...pts.slice(1)]; };
/** One wall with an optional gable. Everything is real: boards split around windows, stones are single stones, logs notch at the corners. */
export function wall(b: Batch, o: WallOpts): void {
  place(b, o, () => {
    const R = b.rng, kind = o.kind ?? 'plank', w = o.w, h = o.h, TL = o.topLine, G = TL ? TL(0) : o.gable ?? 0, os = o.openings ?? [], T = o.thick ?? 0.24, wear = o.wear ?? 0.3; const topAt = (x: number): number => h + (TL ? TL(x) : G ? G * (1 - Math.min(1, Math.abs(x) / (w / 2))) : 0), halfAt = (y: number): number => { if (y <= h || !G) return w / 2; if (!TL) return (w / 2) * Math.max(0, 1 - (y - h) / G); let a = 0, c = w / 2; if (topAt(c) >= y) return c; for (let k = 0; k < 14; k++) { const m = (a + c) / 2; if (topAt(m) >= y) a = m; else c = m; } return a; }; const line = (ww: number, dy = 0): V2[] => (TL ? [[-ww / 2, 0], [ww / 2, 0], ...Array.from({ length: 13 }, (_, k): V2 => { const x = (0.5 - k / 12) * ww; return [x, topAt(x) + dy]; })] : outline(ww, h, G ? G + dy : 0)); const clip = (g: Geo, cx: number, cy: number): Geo => { let cut = false; g.warp((p) => { const m = Math.max(0.01, halfAt(p[1] + cy)); if (Math.abs(p[0] + cx) > m) { cut = true; p[0] = Math.sign(p[0] + cx) * m - cx; } }); return cut ? g.smooth(38) : g; }; const vary = (c: Color): string => mixc(c, R.next() < 0.5 ? shade(c, 0.78) : shade(c, 1.12), R.next() * 0.55);
    if (kind === 'plaster' || kind === 'brick' || kind === 'ashlar') {
      const surf = o.surface ?? (kind === 'plaster' ? (wear > 0.55 ? 'plaster.old' : 'plaster') : 'wall.' + kind); b.add(extrude(notch(line(w), os), T, { bevel: 0.035, holes: os.filter((q) => q.y >= 0.05).map(hole), grain: 'x' }), surf, { at: [0, 0, -T / 2], color: o.color, jitter: 0.02 }); if (kind !== 'plaster') for (const q of os) lintel(b, q, kind === 'brick' ? 'brick' : 'stone', o.trim); return;
    }
    back(b, line(w - 0.03, -0.02), T, kind === 'stone' ? 0.055 : 0.105, kind === 'stone' ? 'mortar' : 'wood.rough', kind === 'stone' ? undefined : shade(o.color ?? '#6b4e35', 0.45), kind === 'stone' ? os : undefined);
    if (kind === 'plank') {
      const c = o.color ?? '#943a2c', surf = o.surface ?? 'wood.paint', bw = (o.size ?? 0.36) * 1.2, n = Math.max(1, Math.round(w / bw)), s = w / n;
      for (let i = 0; i < n; i++) { const x0 = i * s - w / 2, x1 = x0 + s, xm = (x0 + x1) / 2, t0 = topAt(x0 + 0.01), t1 = topAt(x1 - 0.01); const cuts = os.filter((q) => q.x + q.w / 2 > xm - s * 0.12 && q.x - q.w / 2 < xm + s * 0.12).sort((p, q) => p.y - q.y); let y = -0.04 + R.next() * 0.03; const col = vary(c), z = (R.next() - 0.5) * 0.014; for (const q of [...cuts, null]) { const y1 = q ? q.y : null; if (y1 === null || y1 - y > 0.06) { if (y1 !== null) board(b, x0, x1, y, y1, y1, z, surf, col, R); else board(b, x0, x1, y, t0, t1, z, surf, col, R); } if (q) y = q.y + q.h; } }
      for (let i = 0; i <= n; i++) { const x = i * s - w / 2, xx = i === 0 ? x + 0.05 : i === n ? x - 0.05 : x; for (const [y0, y1] of vfree(xx, topAt(xx) - 0.02, os, 0.05)) if (y1 - y0 > 0.08) b.add(box(0.12, y1 - y0, 0.06, { skip: ['-z', '-y'], wobble: 0.01, rng: R }), surf, { at: [xx, (y0 + y1) / 2, 0.05], color: vary(c) }); }
    } else if (kind === 'clap') {
      const c = o.color ?? '#e6dfd0', surf = o.surface ?? 'wood.paint', bh = (o.size ?? 0.27) * 1.2, n = Math.max(1, Math.round((h + G) / bh)), s = (h + G) / n;
      for (let i = 0; i < n; i++) { const y0 = i * s, y1 = y0 + s * 1.12, ha = halfAt(y0 + s * 0.15); for (const [p, q] of free(-ha, ha, y0 + s * 0.3, y0 + s * 0.7, os, 0.02)) { let x = p; while (x < q - 0.05) { let L = Math.min(q - x, R.range(2.2, 4.2)); if (q - x - L < 0.7) L = q - x; const cut = (y: number, e: number): number => (G && y > h ? Math.min(e, halfAt(y)) : e); const l0 = x, l1 = x + L; const H = Math.min(y1, topAt(0)); const c0: V3[] = [[l0, y0, 0.055], [l1, y0, 0.055], [cut(H, l1), H, 0.012], [-cut(H, -l0), H, 0.012], [l0, y0, -0.02], [l1, y0, -0.02], [cut(H, l1), H, -0.02], [-cut(H, -l0), H, -0.02]]; if (H === topAt(0)) { c0[2][0] = c0[6][0] = 0.02; c0[3][0] = c0[7][0] = -0.02; } if (c0[2][0] - c0[3][0] > 0.03) b.add(hexa(c0, { skip: [BACK] }), surf, { color: vary(c), jitter: 0.05 }); x += L; } } }
    } else if (kind === 'log') {
      const c = o.color ?? '#9b7048', surf = o.surface ?? 'log', d = o.size ?? 0.34, ov = o.overlap ?? 0.3, ph = (o.phase ?? 0) * 0.5; const n = Math.ceil((h + G) / d) + 1; for (let i = 0; i < n; i++) { const y = (i + ph) * d + (ph ? 0 : 0); if (y > h + G - d * 0.35) break; const gab = y > h - d * 0.3; const ha = gab ? Math.max(halfAt(y - d * 0.4), 0.05) : w / 2 + ov; for (const [p, q] of free(-ha, ha, y, y + d * 0.6, os, 0.0)) { const L = q - p; if (L < 0.12) continue; const g = log(L, d * 0.54 * R.range(0.94, 1.06), d * 0.54 * R.range(0.9, 1.03), { rng: R, around: 8, seg: Math.max(1, Math.round(L / 2.2)), wob: 0.035 }).rot(R.range(0, 6.28), R.next() < 0.5 ? 0 : Math.PI, 0); if (gab) clip(g, (p + q) / 2, y); b.add(g, surf, { at: [(p + q) / 2, y, -d * 0.42], color: vary(c) }); } }
      for (const q of os) for (const sx of [1, -1]) b.add(box(0.16, q.h + 0.1, d * 0.95), 'wood.old', { at: [q.x + sx * (q.w / 2 + 0.02), q.y + q.h / 2, -d * 0.4], color: shade(c, 0.9) });
    } else if (kind === 'timber') {
      const c = o.color ?? '#eadfc6', tr = o.trim ?? '#4a3626', surf = o.surface ?? 'plaster'; const tw = (o.size ?? 0.2) * 1.12; b.add(extrude(notch(line(w - 0.04, -0.03), os), 0.1, { bevel: 0.02, holes: os.filter((q) => q.y >= 0.05).map(hole), skipBack: true }), surf, { at: [0, 0, -0.07], color: c }); const bm = (a: V2, e: V2, k = 1): void => { b.add(beam([a[0], a[1], 0.0], [e[0], e[1], 0.0], tw * k, tw * k * 0.95, { up: [0, 0, 1], wobble: 0.025, rng: R }), 'wood.dark', { color: vary(tr) }); };
      const xs = new Set<number>([-w / 2 + tw / 2, w / 2 - tw / 2]); for (const q of os) { xs.add(q.x - q.w / 2 - tw / 2); xs.add(q.x + q.w / 2 + tw / 2); } let X = [...xs].sort((p, q) => p - q); const more: number[] = []; for (let k = 1; k < X.length; k++) { const gap = X[k] - X[k - 1]; const m = Math.floor(gap / 1.25); const inside = os.some((q) => q.x > X[k - 1] && q.x < X[k]); if (!inside) for (let j = 1; j <= m; j++) more.push(X[k - 1] + (gap * j) / (m + 1)); } X = [...X, ...more].sort((p, q) => p - q).filter((x, k, a) => k === 0 || x - a[k - 1] > tw * 0.6);
      const rails = [tw / 2, h - tw / 2]; if (h > 2.1) rails.push(h * 0.46); for (const y of rails) for (const [p, q] of free(-w / 2, w / 2, y - 0.05, y + 0.05, os, 0)) bm([p, y], [q, y], 1.05); for (const x of X) for (const [y0, y1] of vfree(x, h, os, 0)) if (y1 - y0 > 0.2) bm([x, y0 + 0.02], [x, y1 - 0.02]);
      for (let k = 1; k < X.length; k++) { const p = X[k - 1] + tw / 2, q = X[k] - tw / 2, mid = (p + q) / 2; if (q - p < 0.45 || os.some((e) => e.x > p && e.x < q)) continue; const lo = tw, hi = h > 2.1 ? h * 0.46 - tw / 2 : h - tw; if (k === 1) bm([p, hi], [q, lo], 0.75); else if (k === X.length - 1) bm([p, lo], [q, hi], 0.75); else if (R.next() < 0.45) { bm([p, lo], [q, hi], 0.7); bm([p, hi], [q, lo], 0.7); } void mid; }
      for (const q of os) { bm([q.x - q.w / 2 - tw, q.y + q.h + tw / 2], [q.x + q.w / 2 + tw, q.y + q.h + tw / 2]); if (q.y > 0.3) bm([q.x - q.w / 2 - tw, q.y - tw / 2], [q.x + q.w / 2 + tw, q.y - tw / 2]); }
      if (G) { const sg = TL ? 5 : 1; for (let k = 0; k < sg; k++) for (const s of [1, -1]) { const x0 = (w / 2 - 0.05) * (1 - k / sg), x1 = (w / 2 - 0.05) * (1 - (k + 1) / sg); bm([s * x0, topAt(x0) - 0.05], [s * x1, topAt(x1) - 0.05]); } if (!os.some((q) => Math.abs(q.x) < 0.2 && q.y + q.h > h)) bm([0, h], [0, h + G - 0.1]); bm([-halfAt(h + G * 0.5) + 0.1, h + G * 0.5], [halfAt(h + G * 0.5) - 0.1, h + G * 0.5], 0.85); for (const s of [1, -1]) { const x = halfAt(h + 0.12) * 0.86; bm([s * x, h + 0.02], [s * 0.05, h + G * 0.46], 0.7); } }
    } else {
      const c = o.color ?? '#a39c90', surf = o.surface ?? 'stone', sz = (o.size ?? 0.39) * 1.22; let y = 0, row = 0; const H = h + G; const sides = o.both ? [1, -1] : [1];
      while (y < H - 0.08) { let rh = sz * R.range(0.75, 1.25) * (row === 0 ? 1.25 : 1); if (H - y - rh < sz * 0.45) rh = H - y; const ha = halfAt(y + (y > h - rh ? 0 : rh * 0.6)); for (const [p, q] of free(-ha, ha, y + rh * 0.2, y + rh * 0.8, os, 0.0)) for (const sd of sides) { let x = p - (p <= -ha + 0.01 ? 0.02 : 0); const e = q + (q >= ha - 0.01 ? 0.02 : 0); while (x < e - 0.06) { let L = rh * R.range(0.85, 2.0); if (e - x - L < rh * 0.55) L = e - x; if (L > rh * 2.6) L /= 2; const split = L < rh * 1.3 && rh > sz && R.next() < 0.25; const col = mixc(c, R.pick(['#8c8f96', '#b7a88c', '#7d776f', '#a88f78', c as string]), R.next() * 0.6); const put = (cx: number, cy: number, sw: number, sh: number): void => { const dp = 0.24 + R.next() * 0.05; const g = faceStone(sw - 0.012, sh - 0.012, dp, { rng: R, cut: 0.6 }); if (sd < 0) g.rot(0, Math.PI, 0); if (G && cy + sh > h) { if (halfAt(cy - sh / 2) - Math.max(cx - sw / 2, -cx - sw / 2, 0) < 0.05) return; clip(g, cx, cy); } b.add(g, surf, { at: [cx, cy, sd > 0 ? -0.1 + R.next() * 0.03 : -T + 0.1], color: col, jitter: 0.14 }); }; if (split) { put(x + L / 2, y + rh * 0.27, L, rh * 0.52); put(x + L / 2, y + rh * 0.77, L * 0.97, rh * 0.47); } else put(x + L / 2, y + rh / 2, L, rh); x += L; } } y += rh; row++; }
      for (const q of os) lintel(b, q, 'stone', o.trim);
    }
  });
}
/** vertical free intervals at x from the ground to top */
function vfree(x: number, top: number, os: Opening[], m: number): V2[] { let r: V2[] = [[0, top]]; for (const o of os) if (Math.abs(x - o.x) < o.w / 2 + m) r = r.flatMap(([p, q]): V2[] => ([[p, Math.min(q, o.y)], [Math.max(p, o.y + o.h), q]] as V2[]).filter(([s, t]) => t - s > 0.02)); return r; }
function board(b: Batch, x0: number, x1: number, y0: number, t0: number, t1: number, z: number, surf: string, col: Color, R: Batch['rng']): void { const g = 0.012, j = (): number => (R.next() - 0.5) * 0.012; if (Math.max(t0, t1) - y0 < 0.05) return; b.add(hexa([[x0 + g + j(), y0, z + 0.025], [x1 - g + j(), y0, z + 0.025], [x1 - g + j(), t1, z + 0.025], [x0 + g + j(), t0, z + 0.025], [x0 + g, y0, z - 0.04], [x1 - g, y0, z - 0.04], [x1 - g, t1, z - 0.04], [x0 + g, t0, z - 0.04]], { grain: 'y', skip: [BACK] }), surf, { color: col, jitter: 0.05 }); }
function back(b: Batch, pts: V2[], T: number, inset = 0.08, surf = 'wood.rough', col: Color | undefined = '#2a2019', os?: Opening[]): void { b.add(extrude(pts, Math.max(0.05, T - inset - 0.02), { bevel: 0.01 }), surf, { at: [0, 0, -inset - (T - inset - 0.02) / 2 - (os?.length ? 0.02 : 0)], color: col, jitter: 0 }); if (os) for (const q of os) b.add(box(q.w + 0.02, q.h, 0.05, { bevel: 0 }), 'wood.dark', { at: [q.x, q.y + q.h / 2, -inset - 0.02], color: '#1c1511' }); }
function lintel(b: Batch, q: Opening, surf: string, col?: Color): void {
  const R = b.rng, z = -0.05; if (q.arch) { const n = Math.max(5, Math.round((Math.PI * q.w) / 2 / 0.32)) | 1, r0 = q.w / 2, cy = q.y + q.h - r0; for (let k = 0; k < n; k++) { const a0 = (k / n) * Math.PI + 0.015, a1 = ((k + 1) / n) * Math.PI - 0.015, r1 = r0 + (k === (n - 1) / 2 ? 0.36 : 0.26); const P = (a: number, r: number, zz: number): V3 => [q.x + Math.cos(a) * r, cy + Math.sin(a) * r, zz]; b.add(hexa([P(a1, r0, z + 0.12), P(a0, r0, z + 0.12), P(a0, r1, z + 0.12), P(a1, r1, z + 0.12), P(a1, r0, z - 0.16), P(a0, r0, z - 0.16), P(a0, r1, z - 0.16), P(a1, r1, z - 0.16)], { skip: [BACK] }), surf, { color: col, jitter: 0.12 }); } }
  else if (surf === 'brick') { const n = Math.max(3, Math.round((q.w + 0.3) / 0.17)); for (let k = 0; k < n; k++) b.add(box(0.15, 0.28, 0.24, { skip: ['-z'] }), 'brick', { at: [q.x + (k + 0.5 - n / 2) * 0.17, q.y + q.h + 0.12, z], color: col, jitter: 0.16 }); }
  else b.add(box(q.w + 0.42, 0.24, 0.3, { bevel: 0.035, wobble: 0.02, rng: R }), surf, { at: [q.x, q.y + q.h + 0.11, z], color: col });
  if (q.y > 0.3) b.add(box(q.w + 0.24, 0.12, 0.34, { bevel: 0.03, wobble: 0.012, rng: R }), surf === 'brick' ? 'stone' : surf, { at: [q.x, q.y - 0.05, z + 0.03], color: surf === 'brick' ? undefined : col });
}

export interface WindowOpts extends Place {
  /** clear opening; origin = middle of the bottom edge, on the wall face */
  w?: number; h?: number;
  /** panes across, up */
  panes?: [number, number];
  frame?: Color; arch?: boolean; round?: boolean;
  /** shutters in this colour; ajar 0 = flat against the wall … 1 = half closed */
  shutters?: Color | false; ajar?: number;
  sill?: boolean; /** flower box */ flowers?: boolean | Color;
  /** light at night 0..1.2 (0 = always dark), its tint, flicker */
  lit?: number; glow?: Color; flicker?: number;
  /** what's inside */
  style?: 'curtains' | 'plain' | 'shop' | 'church';
  /** also register a real light in front of it (do this for 1–3 windows per building) */
  light?: boolean;
  /** simple board surround. false for stone walls that bring their own lintel */
  surround?: boolean;
  surface?: string;
  /** stand in front of a wall that has no opening cut for it */
  proud?: boolean;
}
const STY = { curtains: 0, plain: 1, shop: 2, church: 3 };
/** Window with mullions, sill, a little lit room behind the glass, optional shutters and flower box. */
export function window(b: Batch, o: WindowOpts = {}): void {
  place(b, o, () => {
    const R = b.rng, w = o.w ?? 0.8, h = o.h ?? 1, [nx, ny] = o.panes ?? [2, h > 1.25 ? 3 : 2], fc = o.frame ?? '#ece6d8', S = o.surface ?? 'wood.paint', arch = o.arch, z = o.proud ? 0.035 : -0.075; const lit = Math.round(Math.min(1, o.lit ?? 0.85) * 255), data: [number, number, number, number] = [lit, 1, STY[o.style ?? 'curtains'], Math.round((o.flicker ?? (o.style === 'church' ? 0.25 : 0.06)) * 255)];
    const g = new Geo(), seed = R.next() * 40; const v = (x: number, y: number): number => g.v(x, y, z, 0, 0, 1, x, y, seed, w / 8, h / 8, 0, 1); if (o.round) { const r = w / 2, c = v(0, h / 2); let p = v(r, h / 2); for (let k = 1; k <= 16; k++) { const a = (k / 16) * 6.2832, q = v(Math.cos(a) * r, h / 2 + Math.sin(a) * r); g.tri(c, p, q); p = q; } } else if (arch) { const r = w / 2, c = v(0, h - r); const a0 = v(-r, 0), a1 = v(r, 0); let p = v(r, h - r); g.tri(c, a0, a1); g.tri(c, a1, p); for (let k = 1; k <= 10; k++) { const a = (k / 10) * Math.PI, q = v(Math.cos(a) * r, h - r + Math.sin(a) * r); g.tri(c, p, q); p = q; } g.tri(c, p, a0); } else g.quad(v(-w / 2, 0), v(w / 2, 0), v(w / 2, h), v(-w / 2, h));
    b.add(g, 'matte', { bucket: 'window', data, color: o.glow ?? R.pick(['#ffb35c', '#ffc070', '#ffa64d', '#ffcf8f']), jitter: 0.08 });
    const bar = (x: number, y: number, bw: number, bh: number, zz: number, d: number): void => { b.add(box(bw, bh, d, { skip: ['-z'], bevel: Math.min(0.014, Math.min(bw, bh) * 0.3) }), S, { at: [x, y, zz], color: fc, jitter: 0.04 }); }; const f = 0.07; const r = w / 2, topH = arch ? h - r : h;
    if (o.round) { b.add(ring(r, 0.08, 18, 5).rot(Math.PI / 2, 0, 0), S, { at: [0, h / 2, -0.02], color: fc }); bar(0, h / 2, 0.055, h, z + 0.03, 0.05); bar(0, h / 2, w, 0.055, z + 0.03, 0.05); }
    else { for (const s of [1, -1]) bar(s * (r - f / 2), topH / 2, f, topH, z + 0.045, 0.1); bar(0, f / 2, w, f, z + 0.045, 0.1); if (!arch) bar(0, h - f / 2, w, f, z + 0.045, 0.1); for (let k = 1; k < nx; k++) bar((k / nx - 0.5) * w, (arch ? h - r * 0.12 : h) / 2, nx % 2 === 0 && k === nx / 2 ? 0.066 : 0.05, arch ? h - r * 0.12 : h, z + 0.03, 0.055); for (let k = 1; k < ny; k++) bar(0, (k / ny) * topH, w, 0.05, z + 0.026, 0.05); if (arch) { bar(0, topH, w, 0.045, z + 0.03, 0.055); b.add(tube(Array.from({ length: 11 }, (_, k): V3 => [Math.cos((k / 10) * Math.PI) * (r - 0.02), topH + Math.sin((k / 10) * Math.PI) * (r - 0.02), z + 0.045]), 0.045, { around: 5, map: 'tri', smooth: false }), S, { color: fc }); } }
    if (o.surround !== false && !o.round) { const t = 0.14, zz = o.proud ? 0.075 : 0.05, d = o.proud ? 0.13 : 0.07; const sb = (x: number, y: number, bw: number, bh: number): void => { b.add(box(bw, bh, d, { skip: ['-z'], bevel: 0.018, wobble: 0.006, rng: R }), S, { at: [x, y, zz], color: fc, jitter: 0.05 }); }; for (const s of [1, -1]) sb(s * (r + t / 2), topH / 2, t, topH + 0.02); if (arch) b.add(extrude([...Array.from({ length: 11 }, (_, k): V2 => [Math.cos((k / 10) * Math.PI) * (r + t), Math.sin((k / 10) * Math.PI) * (r + t)]), ...Array.from({ length: 11 }, (_, k): V2 => [-Math.cos((k / 10) * Math.PI) * r, Math.sin((k / 10) * Math.PI) * r])], d, { bevel: 0.016 }), S, { at: [0, topH, zz], color: fc }); else { sb(0, h + t * 0.55, w + t * 2.5, t * 1.15); b.add(box(w + t * 2.9, 0.06, 0.16), S, { at: [0, h + t * 1.2, zz + 0.03], color: fc }); } if (o.sill !== false) b.add(box(w + t * 2.7, 0.085, 0.22), S, { at: [0, -0.04, zz + 0.04], color: fc }); }
    if (o.shutters) for (const s of [1, -1]) { const sw = w / 2 + 0.02, a = (o.ajar ?? 0.12) * 1.2 + R.next() * 0.12; b.at([s * (r + 0.13), 0, 0.09], [0, s > 0 ? -a : Math.PI + a, 0], () => { const fl = s > 0 ? 1 : -1; const n = 2; for (let k = 0; k < n; k++) b.add(box(sw / n - 0.012, h - 0.02, 0.05, { wobble: 0.004, rng: R }), S, { at: [((k + 0.5) / n) * sw, h / 2, 0], color: o.shutters as Color }); for (const y of [0.2, 0.8]) b.add(box(sw - 0.06, 0.11, 0.04), S, { at: [sw / 2, h * y, fl * 0.035], color: shade(o.shutters as Color, 0.92) }); }); }
    if (o.flowers) flowerBox(b, { at: [0, -0.27, 0.2], w: w + 0.1, color: o.flowers === true ? undefined : o.flowers });
    if (o.light) b.light([0, -0.1, 0.95], { color: '#ffb35c', intensity: 6, radius: 5, night: 1, flicker: 0.04, priority: 0.6 });
  });
}
/** A planter full of leaves and blossoms, w along X. */
export function flowerBox(b: Batch, o: Place & { w?: number; color?: Color; box?: Color } = {}): void { place(b, o, () => { const R = b.rng, w = o.w ?? 0.9; b.add(box(w, 0.19, 0.2, { bevel: 0.02 }), 'wood.paint', { color: o.box ?? '#4f6b58', at: [0, 0.09, 0] }); const cs = o.color ? [o.color, shade(o.color, 1.25)] : ['#e04a42', '#f6f0e0', '#f08fa6', '#f7bd3c'], n = Math.max(3, Math.round(w * 6)); for (let k = 0; k < n; k++) b.add(ball(0.13 * R.range(0.8, 1.15), 6, 0.75), 'moss', { at: [((k + 0.5) / n - 0.5) * w * 1.02, 0.22 + R.range(-0.02, 0.05), R.range(-0.02, 0.09)], rot: [0, R.next() * 6, R.range(-0.4, 0.4)], color: mixc('#5f8a3c', '#9bbb4e', R.next()), top: 'none' }); const m = Math.round(w * 9); for (let k = 0; k < m; k++) { const z = R.range(-0.04, 0.17); b.add(ball(0.05 * R.range(0.85, 1.25), 5, 0.75), 'felt', { at: [((k + R.range(0.2, 0.8)) / m - 0.5) * w, 0.33 - Math.max(0, z) * 0.7 + R.range(-0.03, 0.04), z], color: R.pick(cs), top: 'none' }); } }); }

export interface DoorOpts extends Place { w?: number; h?: number; style?: 'plank' | 'panel' | 'double' | 'dutch'; color?: Color; frame?: Color; arch?: boolean; /** small window */ glass?: boolean; step?: boolean | 'wood'; /** opened by this many radians (dark, or lit, inside) */ open?: number; surround?: boolean; surface?: string; iron?: boolean }
/** Door in its frame. Origin: middle of the threshold on the wall face. */
export function door(b: Batch, o: DoorOpts = {}): void {
  place(b, o, () => {
    const R = b.rng, w = o.w ?? 0.95, h = o.h ?? 1.9, c = o.color ?? '#3f6b63', fc = o.frame ?? '#ece6d8', S = o.surface ?? 'wood.paint', r = w / 2, top = o.arch ? h - r : h, dbl = o.style === 'double';
    if (o.open) { const g = new Geo(), q = (x: number, y: number): number => g.v(x, y, -0.09, 0, 0, 1, x, y, 3.3, w / 8, h / 8, 0, 1); g.quad(q(-r, 0), q(r, 0), q(r, h), q(-r, h)); b.add(g, 'matte', { bucket: 'window', data: [255, 1, 1, 20], color: '#ffb35c' }); }
    const leaf = (lw: number, sx: number): void => { const n = Math.max(2, Math.round(lw / 0.3)); const lt = (x: number): number => (o.arch ? top + Math.sqrt(Math.max(0, r * r - x * x)) : h); const X0 = dbl ? (sx > 0 ? 0 : -r) : -r; const hinge = dbl ? (sx > 0 ? r : -r) : -r; b.at([hinge, 0, -0.03], [0, (o.open ?? 0) * (hinge > 0 ? 1 : -1), 0], () => { const ox = -hinge; if (o.style === 'panel' || o.style === 'dutch') { b.add(box(lw - 0.02, h, 0.06), S, { at: [ox + X0 + lw / 2, h / 2, 0], color: c }); const rows = o.style === 'dutch' ? [[0.06, 0.44], [0.52, 0.95]] : [[0.05, 0.3], [0.35, 0.62], [0.67, 0.95]]; rows.forEach(([p, q], ri) => { for (const s of [-1, 1]) { const pw = lw / 2 - 0.13, px = ox + X0 + lw / 2 + s * (lw / 4 - 0.01); if (ri === rows.length - 1 && o.glass !== false && o.glass) return; b.add(box(pw, (q - p) * h - 0.06, 0.05, { bevel: 0.025, skip: ['-z'] }), S, { at: [px, ((p + q) / 2) * h, 0.03], color: shade(c, 1.1) }); } }); } else for (let k = 0; k < n; k++) { const x0 = X0 + (k / n) * lw, x1 = x0 + lw / n; board(b, ox + x0, ox + x1, 0.02, lt(x0 + 0.02) - 0.02, lt(x1 - 0.02) - 0.02, 0.0, S, mixc(c, shade(c, 0.75), R.next() * 0.5), R); }
      if (o.style !== 'panel') for (const y of [0.18, 0.76]) { b.add(extrude([[0, -0.04], [lw * 0.55, -0.03], [lw * 0.66, -0.07], [lw * 0.74, 0], [lw * 0.66, 0.07], [lw * 0.55, 0.03], [0, 0.04]], 0.03, { bevel: 0, skipBack: true }), 'iron', { at: [ox + (hinge > 0 ? r : X0) + (hinge > 0 ? -0.02 : 0.02), h * y, 0.045], rot: hinge > 0 ? [0, 0, Math.PI] : 0 }); }
      if (o.glass) { const gw = Math.min(0.42, lw * 0.6), gy = h * 0.68; b.at([ox + X0 + lw / 2, gy, 0.075], 0, () => window(b, { w: gw, h: gw * 0.95, panes: [2, 2], frame: fc, surround: false, style: 'plain' })); }
      const kx = ox + (dbl ? (sx > 0 ? 0.1 : -0.1) : r - 0.12); b.add(ring(0.066, 0.022, 9, 4).rot(Math.PI / 2, 0, 0), 'brass', { at: [kx, h * 0.45, 0.06] }); b.add(lathe([[0, 0], [0.045, 0], [0.035, 0.035], [0, 0.04]], 6, { bevel: 0.004 }).rot(Math.PI / 2, 0, 0), 'brass', { at: [kx, h * 0.45 + 0.05, 0.03] }); }); };
    if (dbl) { leaf(r, 1); leaf(r, -1); } else leaf(w, 1);
    if (o.surround !== false) { const t = 0.14; for (const s of [1, -1]) b.add(box(t, top + 0.02, 0.16, { bevel: 0.022, wobble: 0.008, rng: R, skip: ['-z'] }), S, { at: [s * (r + t / 2 - 0.01), top / 2, 0.03], color: fc }); if (o.arch) b.add(extrude([...Array.from({ length: 13 }, (_, k): V2 => [Math.cos((k / 12) * Math.PI) * (r + t), Math.sin((k / 12) * Math.PI) * (r + t)]), ...Array.from({ length: 13 }, (_, k): V2 => [-Math.cos((k / 12) * Math.PI) * (r - 0.01), Math.sin((k / 12) * Math.PI) * (r - 0.01)])], 0.16, { bevel: 0.02 }), S, { at: [0, top, 0.03], color: fc }); else { b.add(box(w + t * 2.4, 0.17, 0.17, { bevel: 0.022, skip: ['-z'] }), S, { at: [0, h + 0.075, 0.03], color: fc }); b.add(box(w + t * 2.9, 0.05, 0.26, { bevel: 0.015 }), S, { at: [0, h + 0.18, 0.07], color: fc }); } }
    if (o.step !== false) b.add(box(w + 0.45, 0.16, 0.5, { bevel: 0.04, wobble: 0.02, rng: R }), o.step === 'wood' ? 'wood.old' : 'stone', { at: [0, -0.06, 0.25] }); b.anchor('door', [0, 0, 0.8]);
  });
}

/** Chimney of stone, brick or plaster, with cap and pots. Origin: base centre. Adds an anchor 'smoke'. */
export function chimney(b: Batch, o: Place & { w?: number; d?: number; h?: number; kind?: 'stone' | 'brick' | 'plaster'; color?: Color; pots?: number; snow?: number } = {}): void {
  place(b, o, () => {
    const R = b.rng, w = o.w ?? 0.6, d = o.d ?? 0.6, h = o.h ?? 1.6, k = o.kind ?? 'stone'; if (k === 'stone') { let y = 0; b.add(box(w * 0.86, h, d * 0.86), 'mortar', { at: [0, h / 2, 0] }); while (y < h - 0.05) { const rh = Math.min(h - y, R.range(0.25, 0.36)); const flip = R.next() < 0.5; for (const [px, pz, sx, sz] of flip ? [[-w / 4, 0, w / 2, d], [w / 4, 0, w / 2, d]] : [[0, -d / 4, w, d / 2], [0, d / 4, w, d / 2]]) b.add(box(sx - 0.01, rh * 0.98, sz - 0.01, { wobble: 0.028, rng: R, skip: ['-y'] }), 'stone', { at: [px, y + rh / 2, pz], color: mixc(o.color ?? '#a39c90', '#7e7a76', R.next() * 0.6), jitter: 0.12 }); y += rh; } } else b.add(box(w, h, d, { bevel: 0.03, grain: 'x' }), k === 'brick' ? 'wall.brick' : 'plaster', { at: [0, h / 2, 0], color: o.color });
    for (const [e, y, t] of [[0.1, h - 0.18, 0.1], [0.2, h - 0.06, 0.12]]) b.add(box(w + e, t, d + e, { bevel: 0.025, wobble: 0.012, rng: R, grain: 'x' }), k === 'brick' ? 'brick' : 'stone', { at: [0, y, 0], color: k === 'brick' ? o.color ?? '#a9573e' : undefined }); const n = o.pots ?? 1; for (let i = 0; i < n; i++) { const x = (i + 0.5 - n / 2) * (w / n) * 0.9; b.add(lathe([[0.1, 0], [0.13, 0.02], [0.1, 0.26], [0.125, 0.3], [0.125, 0.35], [0.08, 0.35], [0.07, 0.1], [0, 0.1]], 9, { bevel: 0 }), 'terracotta', { at: [x, h, 0] }); b.anchor('smoke', [x, h + 0.38, 0]); } if (!n) { b.add(box(w * 0.55, 0.03, d * 0.55, { bevel: 0 }), 'coal', { at: [0, h + 0.005, 0] }); b.anchor('smoke', [0, h + 0.05, 0]); } if (o.snow) b.add(stone(w + 0.2, 0.2 * o.snow + 0.05, d + 0.2, { rng: R, round: 0.5, cuts: 0, detail: 3 }), 'snow', { at: [0, h + 0.05, 0], top: 'none' });
  });
}
