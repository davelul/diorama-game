/**
 * The painted layers. A layer holds no colour of its own, only how the painter treats the colour it is given:
 *   tone (lighter or darker), warmth, drawn lines, and where a coat of paint stays on.
 * tile = world size of one repeat [along grain u, across v]. v points up on walls, so lips are light at high v and feet dark at low v.
 * Keep them calm: big shapes, few strokes. What is smaller than two centimetres is gone at play distance and only flickers.
 */
import type { P2, Painter } from './brush';

export interface TexDef { tile: [number, number]; draw: (p: Painter) => void }

const T = Math.PI * 2;
/** broad overlapping strokes that keep a big surface alive */
const broad = (p: Painter, n: number, ang: number, len: number, w: number, tone: number, warm = 0.12, spread = 0.5): void => { const R = p.R; for (let k = 0; k < n; k++) p.brush(p.path(R.next(), R.next(), len * R.range(0.6, 1.2), ang + R.range(-spread, spread), 0.3, 5), w * R.range(0.6, 1.3), { t: R.range(-tone, tone), w: R.range(-warm, warm), a: 0.75 }, 0.5); };
/** chips: small islands where the coat breaks first, falling off outward so that more wear makes them bigger */
const chips = (p: Painter, n: number, rx: number, ry: number): void => { const R = p.R, c = p.paint; c.save(); c.globalCompositeOperation = 'multiply'; for (let k = 0; k < n; k++) { const x = R.next(), y = R.next(), q = R.range(0.5, 1.4), r = R.range(-0.2, 0.2); for (const [s, m] of [[1.9, 0.8], [1.45, 0.72], [1.1, 0.62], [0.75, 0.45], [0.4, 0.2]]) p.shape(p.blob(x, y, rx * q * s, ry * q * s, 0.2, 9, r), { t: 1, w: 1, m }); } c.restore(); };
/** boards seen along the grain: long tapering lines that bow around a knot */
function grain(p: Painter, o: { lines: number; w: number; v: number; tone: number; knots: number; bands: number; slits?: number }): void {
  const R = p.R; p.base({ t: 0 }); for (let k = 0; k < o.bands; k++) p.brush(p.path(R.next(), (k + R.next()) / o.bands, R.range(1.2, 2.4), 0, 0.04, 6), (0.9 / o.bands) * R.range(0.6, 1.5), { t: R.range(-o.tone, o.tone), w: R.range(-0.18, 0.18), a: 0.8 }, 0.3);
  const K: P2[] = Array.from({ length: o.knots }, (_, k) => [(k + R.range(0.2, 0.8)) / o.knots, R.range(0.15, 0.85)]); const off = (x: number, y: number): number => { let d = 0; for (const [a, b] of K) { let dx = Math.abs(x - a); dx = Math.min(dx, 1 - dx) * p.aspect; const dy = y - b; d += Math.sign(dy || 1) * 0.06 * Math.exp(-dx * dx * 60) * Math.exp(-Math.abs(dy) * 9); } return d; };
  for (let k = 0; k < o.lines; k++) { const y = (k + R.range(0.15, 0.85)) / o.lines, x = R.next(), len = R.range(0.35, 0.95), ph = R.next() * 6; const at = (t: number): P2 => { const u = x + t * len, v = y + 0.008 * Math.sin(u * T + ph) * (1 / o.lines) * 12; return [u, v + off(((u % 1) + 1) % 1, v)]; }; const pts = Array.from({ length: 9 }, (_, i) => at(i / 8)); p.line(pts, o.w * R.range(0.7, 1.5), o.v * R.range(0.6, 1)); if (R.next() < 0.4) p.brush(pts.map(([a, b]): P2 => [a, b + o.w * 1.5]), o.w * 1.6, { t: 0.2, w: 0.1, a: 0.6 }, 0); }
  for (const [x, y] of K) { p.shape(p.blob(x, y, 0.075, 0.034, 0.08), { t: -0.3, w: 0.25 }); p.shape(p.blob(x, y, 0.04, 0.018, 0.08), { t: -0.05, w: 0.2 }); p.inked(p.blob(x, y, 0.016, 0.008, 0.1), o.v); }
  for (let k = 0; k < (o.slits ?? 0); k++) p.line(p.path(R.next(), R.next(), R.range(0.35, 0.8), R.range(-0.03, 0.03), 0.05, 6), o.w * 3, Math.min(1, o.v * 1.5));
}
/** courses of cut blocks */
function courses(p: Painter, o: { rows: number; n: number; gap: number; r: number; crook: number; tone: number; warm: number; mark: number; odd?: number }): void {
  const R = p.R; p.base({ t: -0.15, w: -0.1 }, 1); const h = 1 / o.rows, g = o.gap / 2;
  for (let r = 0; r < o.rows; r++) { const off = (r % 2) * 0.5 + R.range(-0.1, 0.1), cut = Array.from({ length: o.n }, (_, k) => (k + off + R.range(-0.12, 0.12)) / o.n); for (let k = 0; k < o.n; k++) { const x0 = cut[k], x1 = k + 1 < o.n ? cut[k + 1] : cut[0] + 1; p.laid(p.block(x0 + g / p.aspect, r * h + g, x1 - g / p.aspect, (r + 1) * h - g, o.r, o.crook), { t: R.next() < (o.odd ?? 0.16) ? R.pick([-o.tone * 1.8, o.tone * 1.7]) : R.range(-o.tone, o.tone), w: R.range(-o.warm, o.warm) }, { mark: o.mark }); } }
}
/** round-cornered stones that leave no cell of a jittered lattice empty */
function pack(p: Painter, o: { nx: number; ny: number; gap: number; jit: number; tone: number; warm: number; round: number; lip?: number; foot?: number; mark?: number }): void {
  const R = p.R, A = p.aspect; p.base({ t: -0.25, w: -0.1 }, 1); const S: P2[] = []; for (let j = 0; j < o.ny; j++) for (let i = 0; i < o.nx; i++) S.push([(i + 0.5 + (j % 2) * 0.5 + R.range(-o.jit, o.jit)) / o.nx, (j + 0.5 + R.range(-o.jit, o.jit)) / o.ny]);
  const near: P2[] = S.flatMap(([x, y]) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j): P2 => [x + i, y + j]))).filter(([x, y]) => x > -0.7 && x < 1.7 && y > -0.7 && y < 1.7);
  for (const [cx, cy] of S) {
    // clip a big box by the halfway line to every neighbour, a bit short of it
    let poly: P2[] = [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]; for (const [nx, ny] of near) { const dx = (nx - cx) * A, dy = ny - cy, l = Math.hypot(dx, dy); if (l < 1e-6 || l > 0.9) continue; const ux = dx / l, uy = dy / l, d = l / 2 - o.gap / 2; const out: P2[] = []; poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], da = a[0] * ux + a[1] * uy - d, db = b[0] * ux + b[1] * uy - d; if (da <= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); poly = out; if (poly.length < 3) break; } if (poly.length < 3) continue;
    // drop slivers, round the corners by cutting each side twice
    const clean = poly.filter((q, k) => { const s = poly[(k + 1) % poly.length]; return Math.hypot(q[0] - s[0], q[1] - s[1]) > 0.012; }); if (clean.length < 3) continue; const pts = clean.flatMap((a, k): P2[] => { const b = clean[(k + 1) % clean.length], r = o.round; return [[a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r], [a[0] + (b[0] - a[0]) * (1 - r), a[1] + (b[1] - a[1]) * (1 - r)]]; }).map(([x, y]): P2 => [cx + x / A, cy + y]);
    p.laid(pts, { t: R.range(-o.tone, o.tone), w: R.range(-o.warm, o.warm) }, { lip: o.lip, foot: o.foot, mark: o.mark ?? 0.25 });
  }
}

export const TEX = {
  /** paint over everything: r = wide washes, g = middle-sized dabs, b = drift from cool to warm (0.5 = none), a = soft bumps that make edges of snow, moss and shade wander */
  wash: { tile: [1, 1], draw(p) {
    const R = p.R, c = p.paint, k = p.ink; p.base({ t: 0, w: 0, m: 0.5 }, 0.5); const s = p.size; const one = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string): void => { ctx.fillStyle = col; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const X = (x + i) * s, Y = (y + j) * s, q = r * s; if (X < -q || X > s + q || Y < -q || Y > s + q) continue; const g = ctx.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); ctx.fillStyle = g; ctx.fillRect(X - q, Y - q, 2 * q, 2 * q); } };
    const chan = (mul: string, add: string, up: boolean): void => { c.globalCompositeOperation = up ? 'screen' : 'multiply'; void mul; void add; };
    // wide washes and dabs: crisp brush shapes, one channel at a time
    for (let n = 0; n < 26; n++) { const up = n % 2 === 0; chan('', '', up); const v = up ? [66, 0, 0] : [196, 255, 255]; c.globalAlpha = 0.8; const pts = p.blob(R.next(), R.next(), R.range(0.1, 0.24), R.range(0.07, 0.15), 0.22, 9, R.range(-0.5, 0.9)); paintRaw(p, pts, `rgb(${v.join()})`); }
    for (let n = 0; n < 120; n++) { const up = n % 2 === 0; chan('', '', up); const v = up ? [0, 62, 0] : [255, 194, 255]; c.globalAlpha = 0.8; const pts = p.strokePts(p.path(R.next(), R.next(), R.range(0.08, 0.2), 0.5 + R.range(-0.5, 0.5), 0.5, 5), R.range(0.025, 0.06), 0.4); paintRaw(p, pts, `rgb(${v.join()})`); }
    c.globalAlpha = 1; for (let n = 0; n < 420; n++) { const up = n % 2 === 0; chan('', '', up); one(c, R.next(), R.next(), R.range(0.03, 0.08), up ? 'rgba(0,0,120,0.5)' : 'rgba(255,255,130,0.5)'); } c.globalCompositeOperation = 'source-over';
    for (let n = 0; n < 40; n++) one(k, R.next(), R.next(), R.range(0.15, 0.4), n % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)');
  } },

  // ---------- wood ----------
  wood: { tile: [3, 1.5], draw: (p) => grain(p, { lines: 13, w: 0.007, v: 0.5, tone: 0.13, knots: 2, bands: 7 }) },
  /** weathered: greyed bands and a few open slits */
  plank: { tile: [3, 1.5], draw: (p) => grain(p, { lines: 11, w: 0.009, v: 0.62, tone: 0.2, knots: 2, bands: 8, slits: 4 }) },
  /** broad strokes of paint, and where it comes off */
  paintwood: { tile: [3, 1.5], draw(p) { p.base({}); broad(p, 16, 0, 1.4, 0.1, 0.1, 0.1, 0.05); chips(p, 15, 0.085, 0.028); } },
  log: { tile: [3, 1.5], draw: (p) => grain(p, { lines: 7, w: 0.011, v: 0.6, tone: 0.18, knots: 1, bands: 5, slits: 3 }) },
  bark: { tile: [2.4, 1.2], draw(p) { const R = p.R; p.base({ t: -0.2, w: -0.1 }, 0.55); for (let r = 0; r < 9; r++) { let x = R.next(); const end = x + 1; while (x < end - 0.04) { const l = R.range(0.16, 0.4), y = (r + R.range(0.3, 0.7)) / 9, w = R.range(0.07, 0.105); const pts = p.strokePts(p.path(x, y, Math.min(l, end - x) * p.aspect * 0.95, 0, 0.14, 5), w, 0.45); p.laid(pts, { t: R.range(-0.12, 0.2), w: R.range(-0.2, 0.2) }, { lip: 0.2, foot: 0.18, edge: w * 0.2, mark: 0 }); x += l; } } } },
  birch: { tile: [2, 1.2], draw(p) { const R = p.R; p.base({}); broad(p, 9, T / 4, 0.5, 0.14, 0.09, 0.2); for (let k = 0; k < 15; k++) p.line(p.path(R.next(), R.next(), R.range(0.09, 0.3), T / 4, 0.08, 4), R.range(0.014, 0.034), 0.95); for (let k = 0; k < 3; k++) { const x = (k + R.range(0.2, 0.8)) / 3, y = R.next(); p.inked(p.blob(x, y, 0.05, 0.085, 0.2), 0.95); p.shape(p.blob(x, y, 0.09, 0.14, 0.2), { t: -0.2, w: -0.1 }); } } },
  /** sawn end of a log: a few rings and one check */
  endgrain: { tile: [1, 1], draw(p) { const R = p.R; p.base({ t: 0.1, w: 0.05 }); const ringAt = (r: number, w: number, v: number): void => { const n = 26, q = (a: number): number => r * (1 + 0.05 * Math.sin(a * 2 + 1) + 0.035 * Math.sin(a * 3 + 2)); const pts = Array.from({ length: n + 1 }, (_, k): P2 => { const a = (k / n) * T * 0.94 + r * 40; return [0.5 + Math.cos(a) * q(a), 0.5 + Math.sin(a) * q(a)]; }); p.line(pts, w, v); }; p.shape(p.blob(0.5, 0.5, 0.1, 0.1, 0.05, 12), { t: -0.14, w: 0.25 }); for (const r of [0.035, 0.075, 0.12, 0.17, 0.23, 0.3, 0.38, 0.47, 0.57]) ringAt(r, 0.009, 0.55); for (const a of [0.6, 2.9, 4.4]) p.line([[0.5, 0.5], [0.5 + Math.cos(a) * 0.09, 0.5 + Math.sin(a) * 0.09], [0.5 + Math.cos(a + 0.08) * 0.2, 0.5 + Math.sin(a + 0.08) * 0.2]], 0.016, 0.8); void R; } },

  // ---------- masonry ----------
  /** almost nothing: a few wide strokes. Sand, snow, paper, cloth, enamel, plaster in good order */
  calm: { tile: [5, 5], draw(p) { p.base({}); broad(p, 22, 0.35, 0.34, 0.1, 0.1, 0.12, 0.5); chips(p, 10, 0.055, 0.04); } },
  plaster: { tile: [4, 4], draw(p) { const R = p.R; p.base({}); broad(p, 26, 0.5, 0.28, 0.09, 0.12, 0.2, 0.7); for (let k = 0; k < 2; k++) p.line(p.path(R.next(), R.next(), R.range(0.14, 0.24), R.range(0.9, 2.2), 0.8, 6), 0.0055, 0.4); chips(p, 9, 0.075, 0.05); } },
  ashlar: { tile: [4, 4], draw: (p) => courses(p, { rows: 7, n: 4, gap: 0.011, r: 0.022, crook: 0.003, tone: 0.1, warm: 0.22, mark: 0.45 }) },
  brick: { tile: [3, 3], draw: (p) => courses(p, { rows: 14, n: 6, gap: 0.0115, r: 0.012, crook: 0.0025, tone: 0.12, warm: 0.3, mark: 0.12, odd: 0.2 }) },
  rubble: { tile: [4, 4], draw: (p) => pack(p, { nx: 6, ny: 9, gap: 0.013, jit: 0.24, tone: 0.18, warm: 0.3, round: 0.26 }) },
  cobble: { tile: [3, 3], draw: (p) => pack(p, { nx: 8, ny: 8, gap: 0.013, jit: 0.14, tone: 0.13, warm: 0.22, round: 0.3, lip: 0.16, foot: 0.16, mark: 0 }) },
  gravel: { tile: [2, 2], draw: (p) => pack(p, { nx: 9, ny: 9, gap: 0.012, jit: 0.3, tone: 0.24, warm: 0.3, round: 0.32, mark: 0 }) },
  /** one block of stone: broad planes with a clean edge, a crack or two */
  stone: { tile: [3, 3], draw(p) { const R = p.R; p.base({}); for (let k = 0; k < 22; k++) p.shape(p.blob(R.next(), R.next(), R.range(0.07, 0.17), R.range(0.05, 0.1), 0.24, 7, R.range(0.2, 1.1)), { t: R.pick([-0.17, -0.1, 0.1, 0.17]), w: R.range(-0.2, 0.2), a: 0.7 }); for (let k = 0; k < 9; k++) { const a = p.path(R.next(), R.next(), R.range(0.08, 0.2), R.range(0.3, 1.3), 0.7, 5); p.line(a, 0.008, 0.6); p.brush(a.map(([x, y]): P2 => [x + 0.004, y - 0.011]), 0.011, { t: 0.28, w: 0.1, a: 0.8 }, 0); } chips(p, 8, 0.06, 0.045); } },
  /** a cliff: slanting slabs in three tones */
  rock: { tile: [6, 6], draw(p) { const R = p.R; p.base({ t: -0.04 }); for (let k = 0; k < 34; k++) { const x = R.next(), y = R.next(), l = R.range(0.14, 0.32), h = R.range(0.045, 0.1), a = 0.28 + R.range(-0.16, 0.16), t = R.pick([-0.2, -0.1, 0.08, 0.17]); const c = Math.cos(a), s = Math.sin(a), q = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c]; p.shape([q(-l / 2, -h / 2), q(0, -h * 0.65), q(l / 2, -h * 0.4), q(l * 0.52, h * 0.3), q(l * 0.1, h * 0.6), q(-l * 0.45, h * 0.45)], { t, w: R.range(-0.2, 0.2), a: 0.85 }); if (k % 3 === 0) { p.line([q(-l / 2, -h * 0.55), q(-l * 0.15, -h * 0.66), q(l * 0.2, -h * 0.6), q(l / 2, -h * 0.42)], 0.0085, 0.65); p.brush([q(-l * 0.4, h * 0.42), q(0, h * 0.56), q(l * 0.4, h * 0.36)], 0.012, { t: 0.3, w: 0.1 }, 0.1); } } } },
  marble: { tile: [3, 3], draw(p) { const R = p.R; p.base({}); broad(p, 10, 0.7, 0.5, 0.13, 0.05, 0.1); for (let k = 0; k < 6; k++) { const a = p.path(R.next(), R.next(), R.range(0.35, 0.75), 0.75 + R.range(-0.3, 0.3), 0.6, 9); p.brush(a, R.range(0.012, 0.03), { t: -0.28, w: -0.25, a: 0.75 }, 0); if (k % 2) p.brush(p.path(a[4][0], a[4][1], 0.2, 0.1, 0.6, 5), 0.009, { t: -0.24, w: -0.2, a: 0.8 }, 0); } } },

  // ---------- roofs ----------
  /** bundles of reed along u, in three layers of tone */
  thatch: { tile: [2, 2], draw(p) { const R = p.R; p.base({ t: -0.1 }, 0.2); for (let k = 0; k < 190; k++) { const y = R.next(), t = (k / 190) * 0.34 - 0.16 + R.range(-0.06, 0.06); p.brush(p.path(R.next(), y, R.range(0.2, 0.5), R.range(-0.09, 0.09), 0.16, 5), R.range(0.014, 0.034), { t, w: R.range(-0.2, 0.25) }, 0.1); } for (let k = 0; k < 24; k++) p.line(p.path(R.next(), R.next(), R.range(0.12, 0.34), R.range(-0.08, 0.08), 0.14, 5), 0.009, 0.6); } },
  /** loose straw, every way */
  straw: { tile: [2, 2], draw(p) { const R = p.R; p.base({ t: -0.14 }, 0.15); for (let k = 0; k < 230; k++) { const t = (k / 230) * 0.4 - 0.18; p.brush(p.path(R.next(), R.next(), R.range(0.12, 0.3), R.pick([0.3, 0.9, 2.2, 2.8]) + R.range(-0.3, 0.3), 0.3, 4), R.range(0.014, 0.026), { t, w: R.range(-0.15, 0.25) }, 0.3); } for (let k = 0; k < 14; k++) p.line(p.path(R.next(), R.next(), 0.14, R.range(0, 3), 0.3, 4), 0.01, 0.5); } },

  // ---------- ground ----------
  /** wind ripples: a light line with a soft shade under it */
  ripple: { tile: [5, 5], draw(p) { const R = p.R; p.base({}); broad(p, 14, 0.1, 0.3, 0.12, 0.06); for (let r = 0; r < 9; r++) for (let k = 0; k < 2; k++) { const x = R.next(), y = (r + R.range(0.2, 0.8)) / 9, l = R.range(0.22, 0.5), ph = R.next() * 6; const pts = Array.from({ length: 9 }, (_, i): P2 => [x + (i / 8) * l, y + 0.013 * Math.sin((i / 8) * l * 15 + ph)]); p.brush(pts.map(([a, b]): P2 => [a, b - 0.016]), 0.028, { t: -0.13, w: -0.1, a: 0.8 }, 0); p.brush(pts, 0.014, { t: 0.16, w: 0.06 }, 0); } } },
  /** tufts painted as short comma strokes, light on dark */
  turf: { tile: [3, 3], draw(p) { const R = p.R; p.base({ t: -0.06 }); for (let k = 0; k < 20; k++) p.shape(p.blob(R.next(), R.next(), R.range(0.07, 0.16), R.range(0.05, 0.1), 0.2), { t: R.pick([-0.16, 0.08, 0.12]), w: R.range(-0.3, 0.3), a: 0.75 }); for (let k = 0; k < 150; k++) p.brush(p.path(R.next(), R.next(), R.range(0.035, 0.08), 1.3 + R.range(-0.7, 0.7), 0.8, 4), R.range(0.012, 0.022), { t: R.pick([-0.2, 0.14, 0.22]), w: R.range(-0.1, 0.35) }, 0.15); } },
  earth: { tile: [4, 4], draw(p) { const R = p.R; p.base({}); broad(p, 18, 0.2, 0.26, 0.1, 0.12, 0.2, 1.2); for (let k = 0; k < 26; k++) { const x = R.next(), y = R.next(), r = R.range(0.012, 0.03); p.shape(p.blob(x, y - r * 0.4, r * 1.2, r * 0.8, 0.15), { t: -0.24, w: -0.1 }); p.shape(p.blob(x, y, r * 1.1, r * 0.75, 0.15), { t: 0.18, w: 0.05 }); } } },
  ice: { tile: [4, 4], draw(p) { const R = p.R; p.base({ t: -0.04 }); for (let k = 0; k < 12; k++) p.shape(p.blob(R.next(), R.next(), R.range(0.1, 0.2), R.range(0.07, 0.13), 0.25, 6, R.range(0, 3)), { t: R.pick([-0.14, 0.1, 0.16]), w: R.pick([-0.2, 0]), a: 0.65 }); for (let k = 0; k < 8; k++) { const a = p.path(R.next(), R.next(), R.range(0.25, 0.6), R.range(0, 3.1), 0.5, 7); p.brush(a, 0.013, { t: 0.75 }, 0); p.brush(p.path(a[3][0], a[3][1], 0.16, R.range(0, 3.1), 0.4, 4), 0.009, { t: 0.7 }, 0); } } },

  // ---------- cloth & craft ----------
  /** hanging folds along v */
  cloth: { tile: [2, 2], draw(p) { p.base({}); broad(p, 16, T / 4, 0.5, 0.075, 0.1, 0.12, 0.16); } },
  knit: { tile: [1, 1], draw(p) { const R = p.R, nx = 8, ny = 8; p.base({ t: -0.2 }, 0.8); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const t = R.range(-0.07, 0.07); for (const s of [1, -1]) { const x = (i + 0.5 + s * 0.25) / nx, y = (j + 0.5) / ny, q: P2[] = [[x - s * 0.02, y - 0.075], [x + s * 0.006, y], [x + s * 0.03, y + 0.075]]; const pts = p.strokePts(q, 0.056, 0.35); p.inked(pts, 0); p.shape(pts, { t }); p.brush(q.map(([a, b]): P2 => [a - 0.004, b + 0.008]), 0.017, { t: t + 0.22, w: 0.08 }, 0); } } } },
  /** u along the rope, v exactly once around it: three fat strands */
  rope: { tile: [0.5, 0.5], draw(p) { p.base({ t: -0.05 }); for (let k = 0; k < 3; k++) { const at = (d: number, w: number, f: (q: P2[], w: number) => void): void => f(Array.from({ length: 7 }, (_, i): P2 => [(k + d) / 3 + 0.36 - (i / 6) * 0.72, -0.08 + (i / 6) * 1.16]), w); at(0.25, 0.1, (q, w) => p.brush(q, w, { t: 0.24, w: 0.1 }, 1)); at(0.72, 0.13, (q, w) => p.brush(q, w, { t: -0.2, w: -0.15 }, 1)); at(0.95, 0.055, (q, w) => p.inked(p.strokePts(q, w, 1), 0.9)); } } },
  wicker: { tile: [1, 1], draw(p) { const R = p.R, nx = 6, ny = 12; p.base({ t: -0.3 }, 0.9); for (let i = 0; i < nx; i++) { const pts = p.block((i + 0.4) / nx, -0.1, (i + 0.6) / nx, 1.1, 0.01); p.inked(pts, 0.25); p.shape(pts, { t: -0.1 }); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if ((i + j) % 2 === 0) p.laid(p.block((i - 0.42) / nx, (j + 0.08) / ny, (i + 1.42 - 0.4) / nx, (j + 0.92) / ny, 0.036), { t: R.range(-0.08, 0.1), w: R.range(-0.2, 0.2) }, { mark: 0, edge: 0.014 }); } },

  // ---------- metal & sea ----------
  /** runs of verdigris or rust: long drops from above, bare metal between them (v points up) */
  drips: { tile: [2, 2], draw(p) { const R = p.R; p.base({ t: -0.05 }); broad(p, 12, T / 4, 0.3, 0.12, 0.1, 0.25); for (let k = 0; k < 24; k++) { const x = R.next(), y = R.next(), l = R.range(0.16, 0.42), w = R.range(0.03, 0.07); p.shape([[x - w / 2, y], [x + w / 2, y + 0.01], [x + w * 0.4, y - l * 0.5], [x + w * 0.45, y - l * 0.9], [x, y - l], [x - w * 0.4, y - l * 0.88], [x - w * 0.3, y - l * 0.5]], { t: R.pick([-0.18, 0.12, 0.2]), w: R.range(-0.3, 0.3) }); } chips(p, 11, 0.05, 0.075); } },
  coral: { tile: [1.5, 1.5], draw(p) { const R = p.R; p.base({ t: -0.06 }); broad(p, 9, 0.6, 0.3, 0.13, 0.08); for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const x = (i + 0.5 + (j % 2) * 0.5 + R.range(-0.2, 0.2)) / 7, y = (j + 0.5 + R.range(-0.2, 0.2)) / 7, r = R.range(0.026, 0.046); p.shape(p.blob(x, y, r, r, 0.08), { t: 0.34, w: 0.1 }); p.shape(p.blob(x, y - 0.004, r * 0.55, r * 0.55, 0.08), { t: -0.26, w: -0.1 }); } } },
} satisfies Record<string, TexDef>;

/** fill a shape with a raw colour under the current blend mode */
function paintRaw(p: Painter, pts: P2[], col: string): void { const c = p.paint, s = p.size, n = pts.length; c.fillStyle = col; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const X = (k: number): number => (pts[k % n][0] + i) * s, Y = (k: number): number => (pts[k % n][1] + j) * s; c.beginPath(); c.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let k = 1; k <= n; k++) c.quadraticCurveTo(X(k), Y(k), (X(k) + X(k + 1)) / 2, (Y(k) + Y(k + 1)) / 2); c.fill(); } }

export type TexName = keyof typeof TEX;
