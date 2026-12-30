/**
 * «Tålmod» — a round-bellied wooden polar ship in the manner of the Fram, locked in the ice. Local frame: X toward the stern, Z toward the camera, y = 0 at the ice.
 * The hull is planked strake by strake over one shape function (hullAt), so rail, wales, portholes and ice crust all sit where they should.
 */
import { Batch, Geo, ball, box, chain, coil, cyl, lathe, log, plank, ring, rope, rrect, sheet, sweep, tube, type V2, type V3 } from '@/kit';
import { door, lantern, window } from '@/kit/build';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import { GANG, LAMP, SHIP, deckY, hullHalf } from './land';

const H = SHIP.L / 2, RAIL = 0.62, FOOT = -0.55; const TAR = '#241c17', RED = '#a3291d', WHITE = '#e9e5da', ICE = '#dcebf5', SPAR = '#b98b57';
/** deck height in the ship's frame */
const dk = (x: number): number => { const s = -x / H; return SHIP.deck + 0.55 * s * s + (s > 0 ? 0.25 * s * s : 0); };
/** point on the planking: s −1 stern … 1 bow, y height, side ±1; out = proud of the planking */
export function hullAt(s: number, y: number, side: number, out = 0): V3 {
  const top = dk(-s * H) + RAIL, t = clamp01((y - FOOT) / (top - FOOT)); const belly = 1 - 0.20 * (1 - t) ** 2.2 - 0.05 * smooth(0.72, 1, t); const rake = 1 - (s > 0 ? 0.075 : 0.045) * (1 - t) ** 1.4; const h = hullHalf(s) * belly; const hw = Math.max(h, 0.09); void hw; return [-s * H * rake, y, side * (Math.max(h, 0.07) + out)];
}
/** even spacing along the curve: crowded at the round ends */
const sAt = (u: number): number => { const q = Math.sin((u - 0.5) * Math.PI); return lerp(u * 2 - 1, q, 0.78); };
const frost = (x: number, y: number, z: number): V3 => { const n = noise2(x * 1.3 + 5, z * 1.3 + y * 0.4), k = clamp01(smooth(1.0, 0.05, y + n * 0.9 - 0.25) * 0.75 + smooth(0.62, 0.9, noise2(x * 3.1, y * 5 + z)) * 0.10); return [lerp(1, 7.5, k), lerp(1, 9.5, k), lerp(1, 13, k)]; };

function hull(b: Batch): void {
  const N = 11, bot = (): number => FOOT, top = (s: number): number => dk(-s * H) + 0.02;
  for (const side of [1, -1]) for (let j = 0; j < N; j++) {
    const red = j === N - 2, white = j === N - 1, wale = j === N - 4; const g = sheet(44, 1, (u, v) => { const s = sAt(side > 0 ? u : 1 - u), y0 = bot(), y1 = top(s), g0 = 0.012; const y = lerp(y0, y1, (j + (v ? 1 : 0)) / N) + (v ? -g0 : g0); return hullAt(s, y, side, wale ? 0.075 : white ? 0.04 : 0.0); }, { thick: 0.09 });
    if (!white) g.paint((x, y, z) => (red ? [1, 1, 1] : frost(x, y, z))); b.add(g, red || white ? 'wood.paint' : 'wood.tar', { color: red ? RED : white ? WHITE : TAR, jitter: 0.10, top: 'none' });
  }
  // backing so nothing shows through the seams
  for (const side of [1, -1]) b.add(sheet(30, 2, (u, v) => hullAt(sAt(side > 0 ? u : 1 - u), lerp(FOOT, top(sAt(side > 0 ? u : 1 - u)), v), side, -0.07)), 'wood.tar', { color: '#100c0a', top: 'none' });
  // bulwark: planks outside, stanchions inside; open at the gangway
  const gap = (s: number, side: number): boolean => side > 0 && Math.abs(s * H - GANG.a) < GANG.half + 0.05;
  for (const side of [1, -1]) { const runs: [number, number][] = side > 0 ? [[-1, (GANG.a - GANG.half) / H], [(GANG.a + GANG.half) / H, 1]] : [[-1, 1]]; for (const [a, c] of runs) for (let j = 0; j < 3; j++) b.add(sheet(26, 1, (u, v) => { const w = side > 0 ? u : 1 - u, e = a < -0.9 && c > 0.9 ? sAt(w) : a < -0.9 ? lerp(a, c, 1 - Math.cos(w * Math.PI / 2)) : lerp(a, c, Math.sin(w * Math.PI / 2)); const y = dk(-e * H) + RAIL * ((j + (v ? 0.97 : 0.03)) / 3); return hullAt(e, y, side, 0); }, { thick: 0.06 }), 'wood.paint', { color: j === 2 ? WHITE : '#3a2c22', jitter: 0.09, top: 'none' });
    for (const [a, c] of runs) { const pts: V3[] = []; for (let k = 0; k <= 34; k++) { const w = k / 34, e = a < -0.9 && c > 0.9 ? sAt(w) : a < -0.9 ? lerp(a, c, 1 - Math.cos(w * Math.PI / 2)) : lerp(a, c, Math.sin(w * Math.PI / 2)); const p = hullAt(e, dk(-e * H) + RAIL + 0.035, side, -0.03); pts.push(p); } b.add(sweep(rrect(0.24, 0.085, 0.025), pts, { smooth: false }), 'wood.varnish', { color: '#8a5228', top: 'snow', topAmount: 0.8 }); }
    for (let k = -15; k <= 15; k++) { const s = k / 16; if (gap(s, side)) continue; const p = hullAt(s, dk(-s * H), side, -0.13); b.add(box(0.11, RAIL, 0.10, { grain: 'y' }), 'wood.paint', { at: [p[0], p[1] + RAIL / 2, p[2]], color: '#d8d2c4' }); } }
  // gangway posts with brass caps
  for (const s of [GANG.a - GANG.half - 0.04, GANG.a + GANG.half + 0.04]) { const p = hullAt(s / H, dk(-s), 1, -0.03); b.add(box(0.17, 1.0, 0.17, { grain: 'y' }), 'wood.varnish', { at: [p[0], p[1] + 0.5, p[2]], color: '#7d4a25' }); b.add(ball(0.10, 10), 'brass', { at: [p[0], p[1] + 1.05, p[2]] }); }
  // stem, stern post, rudder
  const stem: V3[] = [], stern: V3[] = []; for (let k = 0; k <= 8; k++) { const y = lerp(FOOT, dk(-H) + RAIL + 0.28, k / 8), p = hullAt(1, Math.min(y, dk(-H) + RAIL), 1); stem.push([p[0] - 0.10 - 0.03 * k / 8, y, 0]); const y2 = lerp(FOOT, dk(H) + RAIL, k / 8), q = hullAt(-1, y2, 1); stern.push([q[0] + 0.10, y2, 0]); }
  b.add(sweep(rrect(0.26, 0.34, 0.05), stem, { up: [1, 0, 0] }), 'wood.dark', { color: '#5b3a22' }); b.add(sweep(rrect(0.24, 0.30, 0.05), stern, { up: [1, 0, 0] }), 'wood.dark', { color: '#5b3a22' }); b.add(box(0.95, 2.1, 0.13, { grain: 'y' }), 'wood.tar', { at: [H + 0.55, 0.55, 0], color: TAR }); for (const y of [0.1, 1.2]) b.add(box(1.1, 0.09, 0.19), 'iron', { at: [H + 0.42, y, 0] });
  // iron ice-sheathing at the bow
  for (const side of [1, -1]) for (let k = 0; k < 7; k++) b.add(sheet(8, 1, (u, v) => { const s = lerp(0.76, 0.995, side > 0 ? u : 1 - u); return hullAt(s, FOOT + 0.25 + k * 0.26 + v * 0.13, side, 0.02); }, { thick: 0.02 }), 'iron', { color: '#575a60', top: 'none' });
  // portholes: brass rings, warm glass
  for (const side of [1, -1]) for (const a of [-6.6, -5.0, -3.4, 3.0, 4.6, 6.1]) { const s = a / H, y = dk(-a) - 0.74, p = hullAt(s, y, side, 0.17), q = hullAt(s + 0.02, y, side, 0.17), yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]) + (side > 0 ? Math.PI : 0), lo = hullAt(s, y - 0.2, side), hi = hullAt(s, y + 0.2, side); port(b, p, yaw, Math.atan2(Math.abs(hi[2]) - Math.abs(lo[2]), 0.4)); }
  // name on the bow
  letters(b, 'TÅLMOD', 0.25, (x, y) => { const s = (6.75 - x) / H; return hullAt(s, dk(-s * H) + 0.07 + y, 1, 0.075); });
}
function port(b: Batch, p: V3, yaw: number, tilt: number): void {
  b.at(p, [tilt, yaw, 0], () => { b.add(lathe([[0.235, -0.16], [0.235, 0.02], [0.20, 0.035], [0.18, 0.0], [0, 0.0]], 18).rot(Math.PI / 2, 0, 0), 'brass', { top: 'none' }); b.add(ring(0.205, 0.045, 18, 6).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, 0, 0.03] }); for (let k = 0; k < 6; k++) b.add(ball(0.02, 5), 'brass', { at: [Math.sin(k * 1.047) * 0.245, Math.cos(k * 1.047) * 0.245, 0.04] }); disc(b, 0.185, [0, 0, 0.022], 0.95); b.add(sheet(8, 1, (u, v) => { const a = lerp(-1.1, 1.1, u), r = 0.27 + v * 0.05; return [Math.sin(a) * r, Math.cos(a) * r, 0.0]; }, { thick: 0.10 }).rot(0, 0, 0), 'snow', {}); });
}
/** round lit pane with a room behind it */
export function disc(b: Batch, r: number, at: V3, light = 0.9, tint = '#ffb657'): void { const g = new Geo(), s = b.rng.next() * 40, c = g.v(0, 0, 0, 0, 0, 1, 0, r, s, r / 4, r / 4, 0); let p = g.v(r, 0, 0, 0, 0, 1, r, r, s, r / 4, r / 4, 0); for (let k = 1; k <= 14; k++) { const a = (k / 14) * 6.2832, q = g.v(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, 1, Math.cos(a) * r, r + Math.sin(a) * r, s, r / 4, r / 4, 0); g.tri(c, p, q); p = q; } b.add(g, 'matte', { at, bucket: 'window', color: tint, data: [Math.round(light * 255), 1, 1, 10] }); }
const GLYPH: Record<string, V2[][]> = { T: [[[0, 1], [0.7, 1]], [[0.35, 1], [0.35, 0]]], Å: [[[0, 0], [0.38, 0.86], [0.76, 0]], [[0.16, 0.32], [0.6, 0.32]], [[0.38, 1.02], [0.22, 1.16], [0.38, 1.34], [0.54, 1.16], [0.38, 1.02]]], L: [[[0, 1], [0, 0], [0.55, 0]]], M: [[[0, 0], [0.06, 1], [0.42, 0.25], [0.78, 1], [0.84, 0]]], O: [[[0.4, 1], [0.1, 0.82], [0, 0.5], [0.1, 0.18], [0.4, 0], [0.7, 0.18], [0.8, 0.5], [0.7, 0.82], [0.4, 1]]], D: [[[0, 0], [0, 1], [0.4, 0.95], [0.66, 0.5], [0.4, 0.05], [0, 0]]], A: [[[0, 0], [0.38, 1], [0.76, 0]], [[0.16, 0.36], [0.6, 0.36]]], N: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]], S: [[[0.6, 0.86], [0.3, 1], [0.05, 0.78], [0.3, 0.52], [0.6, 0.25], [0.3, 0], [0, 0.14]]], P: [[[0, 0], [0, 1], [0.5, 0.95], [0.55, 0.65], [0.4, 0.48], [0, 0.45]]], E: [[[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.52], [0.42, 0.52]]], I: [[[0, 0], [0, 1]]], R: [[[0, 0], [0, 1], [0.5, 0.95], [0.55, 0.7], [0.4, 0.5], [0, 0.48]], [[0.3, 0.48], [0.6, 0]]], G: [[[0.68, 0.84], [0.4, 1], [0.08, 0.78], [0, 0.5], [0.1, 0.18], [0.42, 0], [0.7, 0.2], [0.7, 0.45], [0.42, 0.45]]], K: [[[0, 0], [0, 1]], [[0.6, 1], [0, 0.42], [0.62, 0]]], B: [[[0, 0], [0, 1], [0.45, 0.95], [0.5, 0.72], [0.38, 0.55], [0, 0.52]], [[0.38, 0.55], [0.6, 0.28], [0.48, 0.04], [0, 0]]], Ø: [[[0.4, 1], [0.1, 0.82], [0, 0.5], [0.1, 0.18], [0.4, 0], [0.7, 0.18], [0.8, 0.5], [0.7, 0.82], [0.4, 1]], [[0.0, -0.05], [0.8, 1.05]]], U: [[[0, 1], [0, 0.25], [0.3, 0], [0.6, 0.25], [0.6, 1]]], '!': [[[0, 1], [0, 0.35]], [[0, 0.1], [0, 0]]], '7': [[[0, 1], [0.6, 1], [0.2, 0]]], '0': [[[0.35, 1], [0, 0.7], [0, 0.3], [0.35, 0], [0.7, 0.3], [0.7, 0.7], [0.35, 1]]], '1': [[[0, 0.75], [0.25, 1], [0.25, 0]]], '3': [[[0, 0.9], [0.35, 1], [0.6, 0.76], [0.25, 0.54], [0.62, 0.26], [0.35, 0], [0, 0.1]]] };
/** raised brush-stroke letters laid through a mapping (x along, y up) → place */
export function letters(b: Batch, text: string, size: number, at: (x: number, y: number) => V3, o: { color?: string; surface?: string; r?: number } = {}): number { let x = 0; for (const ch of text) { const g = GLYPH[ch]; if (g) for (const l of g) b.add(tube(l.map(([u, v]) => at(x + u * size, v * size)), o.r ?? size * 0.085, { smooth: false, around: 5 }), o.surface ?? 'wood.paint.new', { color: o.color ?? '#f0e6c8', top: 'none', jitter: 0.02 }); x += (g ? Math.max(...g.flat().map((q) => q[0])) + 0.32 : 0.5) * size; } return x; }

function decks(b: Batch): void {
  const w = 0.27; for (let k = -11; k <= 11; k++) { const z = k * w; let a = -1, c = 1; while (a < 0 && hullAt(a, dk(-a * H), 1)[2] - 0.10 < Math.abs(z)) a += 0.01; while (c > 0 && hullAt(c, dk(-c * H), 1)[2] - 0.10 < Math.abs(z)) c -= 0.01; if (c - a < 0.1) continue; b.add(sheet(16, 1, (u, v) => { const x = -lerp(c, a, u) * H; return [x, dk(x), z + (v ? -1 : 1) * (w / 2 - 0.009) * -1]; }, { thick: 0.05 }), 'wood.old', { color: '#a89272', jitter: 0.13, top: 'snow', topAmount: 0.42 }); }
  b.add(sheet(24, 6, (u, v) => { const s = lerp(0.96, -0.96, u), x = -s * H, z = lerp(-1, 1, v) * (hullHalf(s) - 0.12); return [x, dk(x) - 0.05, z]; }), 'wood.tar', { color: '#1a130e', top: 'none' });
}
/** a sail rolled up under its spar */
function furled(b: Batch, a: V3, c: V3, r: number, seed: number): void {
  const n = 26, pts: V3[] = []; for (let k = 0; k <= n; k++) { const t = k / n; pts.push([lerp(a[0], c[0], t), lerp(a[1], c[1], t) - 0.03 * Math.sin(t * Math.PI), lerp(a[2], c[2], t)]); } const rad = (t: number): number => r * (0.35 + 0.65 * smooth(0, 0.16, t) * smooth(1, 0.84, t)) * (0.82 + 0.36 * noise2(t * 9 + seed, 3.3)) * (1 - 0.20 * smooth(0.75, 1, Math.abs(Math.sin(t * Math.PI * 7))));
  b.add(tube(pts, rad, { around: 9, smooth: false }).warp((p, i) => { p[1] += 0.02 * Math.sin(i * 2.1); }).smooth(70), 'canvas', { color: '#d8ccb0', bucket: 'solid', top: 'snow', topAmount: 0.95 });
  const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), m = Math.max(3, Math.round(L / 0.62)); for (let k = 1; k < m; k++) { const t = k / m, p: V3 = [lerp(a[0], c[0], t), lerp(a[1], c[1], t), lerp(a[2], c[2], t)], rr = rad(t) * 1.06; const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]].map((q) => q / L) as V3; const yaw = Math.atan2(-d[2], d[0]); b.add(ring(rr, 0.016, 12, 4).rot(0, 0, Math.PI / 2), 'rope.dark', { at: p, rot: [0, yaw, Math.asin(d[1])] }); }
}
const spar = (b: Batch, a: V3, c: V3, r0: number, r1: number, color = SPAR): void => { b.add(tube([a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], c], (t) => lerp(r0, r1, t), { around: 9, smooth: false }), 'wood.varnish', { color, top: 'snow', topAmount: 0.75 }); };
/** iced line */
const line = (b: Batch, a: V3, c: V3, r = 0.017, sag = 0.05): void => { b.add(rope(a, c, r, sag, { around: 4, seg: sag ? 5 : 1 }), 'rope', { color: '#c7d0d6', jitter: 0.05, top: 'none' }); };

function rig(b: Batch): V3[] {
  const drips: V3[] = []; const masts = [{ x: -2.9, h: 13.0 }, { x: 2.9, h: 13.8 }, { x: 7.0, h: 10.6 }];
  masts.forEach((m, i) => {
    const y0 = dk(m.x) - 0.1, mid = lerp(y0, m.h, 0.60); spar(b, [m.x, y0, 0], [m.x + 0.05, mid + 0.7, 0], 0.17 - i * 0.012, 0.125, '#a87a46'); spar(b, [m.x - 0.20, mid - 0.25, 0], [m.x - 0.12, m.h, 0], 0.095, 0.045, '#c99a5e'); b.add(ball(0.09, 10), 'gold', { at: [m.x - 0.12, m.h + 0.05, 0] });
    b.add(cyl(0.26, 0.24, 0.16, 12), 'iron', { at: [m.x, y0 + 0.1, 0] }); for (const y of [mid - 0.2, mid + 0.55]) b.add(box(0.42, 0.13, 0.26), 'wood.dark', { at: [m.x - 0.08, y, 0], top: 'snow' });
    // shrouds and ratlines
    const half = hullHalf(-m.x / H), base = dk(m.x) + RAIL; for (const s of [1, -1]) { const feet: V3[] = [0, 1, 2, 3].map((k) => { const x = m.x + 0.05 + k * 0.42, p = hullAt(-x / H, base - 0.1, s, 0.10); return p; }), head: V3 = [m.x + 0.02, mid + 0.05, s * 0.1]; b.add(box(1.55, 0.06, 0.24), 'wood.tar', { at: [m.x + 0.68, base - 0.14, feet[1][2]], top: 'snow' }); for (const f of feet) { line(b, f, head, 0.021, 0); b.add(ball(0.045, 6), 'wood.dark', { at: [f[0], f[1] + 0.1, f[2]] }); } const n = Math.round((mid - base) / 0.36); for (let k = 1; k < n; k++) { const t = k / n; if (t > 0.93) break; const P = (f: V3): V3 => [lerp(f[0], head[0], t), lerp(f[1], head[1], t), lerp(f[2], head[2], t)]; line(b, P(feet[0]), P(feet[3]), 0.012, 0.03); }
      line(b, [m.x + 1.35, base, s * half], [m.x - 0.12, m.h - 0.5, 0], 0.014, 0.0); }
    // stay to the next mast forward
    if (i) { const f = masts[i - 1]; line(b, [m.x - 0.1, mid + 0.4, 0], [f.x + 0.2, dk(f.x) + 1.4, 0], 0.022, 0.18); line(b, [m.x - 0.12, m.h - 0.4, 0], [f.x - 0.1, lerp(dk(f.x), f.h, 0.62), 0], 0.016, 0.14); }
  });
  // foremast: three yards, braced round, sails furled
  const f = masts[0], br = 0.62; ([[6.1, 3.7, 0.24], [9.0, 2.9, 0.20], [11.3, 2.0, 0.15]] as const).forEach(([y, h, r], k) => { const cx = Math.sin(br) * h, cz = Math.cos(br) * h, x = f.x - 0.34; const a: V3 = [x + cx, y - 0.02 * k, -cz], c: V3 = [x - cx, y + 0.12, cz]; spar(b, a, [x, y + 0.05, 0], 0.045, 0.085); spar(b, c, [x, y + 0.05, 0], 0.045, 0.085); const dn = (p: V3, q: number): V3 => [lerp(x, p[0], q), lerp(y + 0.05, p[1], q) - r * 0.85, lerp(0, p[2], q)]; furled(b, dn(a, 0.9), dn(c, 0.9), r, k * 7.7); for (const p of [a, c]) { line(b, p, [f.x - 0.1, y + (k < 2 ? 2.0 : 1.4), 0], 0.013, 0); for (let j = 1; j < 10; j++) { const q = dn(p, j / 10.5); drips.push([q[0], q[1] - r * 0.7, q[2]]); } } });
  // gaff sails on main and mizzen: boom with the bundle, gaff lowered on top
  ([[masts[1], 3.45, 4.6], [masts[2], 3.55, 3.6]] as const).forEach(([m, up, L], k) => { const y = dk(m.x) + up - 1.15 + (k ? 0.45 : 0.55), a: V3 = [m.x + 0.2, y, 0], c: V3 = [m.x + L, y + 0.32, 0]; spar(b, a, c, 0.075, 0.05); furled(b, [a[0] + 0.1, a[1] + 0.27, 0], [c[0] - 0.3, c[1] + 0.22, 0], 0.27, 20 + k * 5); const g0: V3 = [m.x + 0.15, y + 0.62, 0], g1: V3 = [m.x + L * 0.8, y + 1.15, 0]; spar(b, g0, g1, 0.06, 0.035); line(b, c, [m.x - 0.05, lerp(dk(m.x), m.h, 0.66), 0], 0.015, 0.1); line(b, g1, [m.x - 0.05, lerp(dk(m.x), m.h, 0.72), 0], 0.014, 0.05); for (let j = 1; j < 9; j++) drips.push([lerp(a[0], c[0], j / 9), lerp(a[1], c[1], j / 9) - 0.06, 0]); });
  // crow's nest on the main
  const m = masts[1], cy = 9.2; b.add(lathe([[0, 0], [0.34, 0], [0.42, 0.75], [0.36, 0.75], [0.30, 0.06], [0, 0.06]], 14, {}), 'wood.paint', { at: [m.x - 0.5, cy, 0], color: '#b8a27c', top: 'snow' }); for (const y of [0.12, 0.6]) b.add(ring(0.37 + y * 0.07, 0.02, 18, 5), 'iron', { at: [m.x - 0.5, cy + y, 0] }); b.add(tube([[m.x - 0.75, cy + 0.85, 0.1], [m.x - 1.2, cy + 1.0, 0.25]], 0.04, { around: 7 }), 'brass.polished'); for (let k = 0; k < 9; k++) b.add(box(0.30, 0.03, 0.04), 'wood.old', { at: [m.x - 0.17, 7.6 + k * 0.2, 0] });
  // pennant, and the flag at the gaff
  b.node('pennant', [m.x - 0.12, m.h - 0.05, 0], 0, (q) => { const L = 3.0; q.add(sheet(22, 2, (u, v) => { const w = 0.17 * (1 - u * 0.96); return [u * L, (v - 0.5) * 2 * w - 0.05 * u, 0]; }, { sway: (u) => [0, 0.25, 1, u * u * 0.9] }), 'silk', { color: '#c8201c', bucket: 'sheet' }); });
  b.node('flag', [masts[2].x + 3.0, dk(7) + 3.7, 0], 0, (q) => { const W = 1.25, Hh = 0.9; const cross = (u: number, v: number): V3 => { const x = u * 22, y = v * 16; const blue = (x > 7 && x < 9) || (y > 7 && y < 9), wh = (x > 6 && x < 10) || (y > 6 && y < 10); return blue ? [0.03, 0.06, 0.28] : wh ? [0.95, 0.95, 0.95] : [0.72, 0.035, 0.05]; }; q.add(sheet(44, 32, (u, v) => [u * W, (v - 1) * Hh - 0.1 * u, 0], { sway: (u) => [0, 0.2, 1, u * 0.45] }).paint((x, y) => cross(clamp01(x / W), clamp01(1 + (y + 0.1 * (x / W)) / Hh))), 'silk', { color: '#ffffff', bucket: 'sheet', jitter: 0 }); });
  return drips;
}
function bow(b: Batch): V3[] {
  const y = dk(-H) + RAIL; const a: V3 = [-H + 1.5, y - 0.28, 0], c: V3 = [-H - 3.6, y + 0.95, 0]; spar(b, a, c, 0.16, 0.07, '#a87a46'); for (const x of [-H - 0.05, -H - 0.9]) b.add(ring(0.19, 0.03, 12, 5).rot(0, 0, Math.PI / 2), 'iron', { at: [x, lerp(a[1], c[1], (a[0] - x) / (a[0] - c[0])), 0] });
  line(b, c, [-3.0, 9.2, 0], 0.024, 0.12); line(b, [-H - 2.4, y + 0.66, 0], [-3.0, 8.3, 0], 0.022, 0.15); line(b, c, [-3.0, 12.7, 0], 0.016, 0.1); b.add(chain(c, [-H + 0.05, 0.9, 0], { link: 0.16, sag: 0.05 }), 'iron', { top: 'none' });
  furled(b, [-H - 0.2, y + 0.50, 0.02], [-H - 2.6, y + 1.05, 0.02], 0.17, 40);
  // anchor at the cathead
  for (const s of [1, -1]) { const p = hullAt(0.86, dk(-0.86 * H) + 0.1, s, 0.12); spar(b, [p[0] + 0.6, p[1] + 0.72, p[2] - s * 0.7], [p[0] - 0.1, p[1] + 0.85, p[2] + s * 0.5], 0.09, 0.08, '#7a5230'); const e: V3 = [p[0] - 0.1, p[1] + 0.75, p[2] + s * 0.45]; b.add(chain(e, [e[0], e[1] - 0.45, e[2]], { link: 0.13 }), 'iron'); b.at([e[0], e[1] - 1.65, e[2]], 0.5, () => { b.add(tube([[0, 0, 0], [0, 1.2, 0]], 0.05, { around: 7 }), 'iron'); b.add(tube([[-0.5, 0.32, 0], [-0.32, 0.08, 0], [0, 0, 0], [0.32, 0.08, 0], [0.5, 0.32, 0]], 0.055, { around: 7 }), 'iron'); b.add(cyl(0.045, 0.045, 1.0, 7).rot(Math.PI / 2, 0, 0), 'wood.old', { at: [0, 1.1, -0.5] }); b.add(ring(0.10, 0.02, 10, 5).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 1.28, 0] }); }); }
  const dr: V3[] = []; for (let k = 0; k < 14; k++) { const t = k / 14; dr.push([lerp(-H - 0.1, c[0], t), lerp(y + 0.06, c[1] - 0.09, t), 0]); } return dr;
}
function deckGear(b: Batch): void {
  const Y = (x: number): number => dk(x) + 0.02;
  // deck house aft
  const hx = 5.35, L = 3.7, W = 2.7, h = 1.45; b.at([hx, Y(hx) - 0.05, 0], 0, () => {
    const n = 13; for (const s of [1, -1]) { for (let k = 0; k < n; k++) b.add(box(L / n - 0.012, h, 0.07, { grain: 'y', skip: [s > 0 ? '-z' : 'z'] }), 'wood.paint', { at: [((k + 0.5) / n - 0.5) * L, h / 2, s * W / 2], color: WHITE, jitter: 0.05 }); b.at([0, 0, s * (W / 2 + 0.02)], s > 0 ? 0 : Math.PI, () => { for (const x of [-1.15, 0, 1.15]) window(b, { at: [x, 0.52, 0], w: 0.62, h: 0.56, panes: [2, 1], proud: true, frame: '#7d4a25', surface: 'wood.varnish', light: s > 0 && x === 0, lit: 1 }); }); }
    for (const s of [1, -1]) for (let k = 0; k < 10; k++) b.add(box(0.07, h, W / 10 - 0.012, { grain: 'y', skip: [s > 0 ? '-x' : 'x'] }), 'wood.paint', { at: [s * L / 2, h / 2, ((k + 0.5) / 10 - 0.5) * W], color: WHITE, jitter: 0.05 });
    b.at([-L / 2 - 0.03, 0.02, 0.45], -Math.PI / 2, () => door(b, { w: 0.72, h: 1.3, color: '#7d4a25', frame: '#e9e5da', glass: true, step: 'wood', surface: 'wood.varnish' })); for (const sx of [1, -1]) for (const sz of [1, -1]) b.add(box(0.13, h, 0.13, { grain: 'y' }), 'wood.varnish', { at: [sx * L / 2, h / 2, sz * W / 2], color: '#7d4a25' });
    b.add(box(L + 0.5, 0.10, W + 0.5), 'wood.varnish', { at: [0, h + 0.05, 0], color: '#8a5228', top: 'none' }); b.add(sheet(16, 12, (u, v) => { const x = (u - 0.5) * (L + 0.52), z = (0.5 - v) * (W + 0.52), e = Math.min(u, 1 - u) * (L + 0.5), g = Math.min(v, 1 - v) * (W + 0.5), k = smooth(0, 0.32, Math.min(e, g)); return [x, h + 0.09 + k * (0.24 + 0.12 * noise2(x * 1.1 + 4, z * 1.1)), z]; }), 'snow');
    // skylight and stove pipe through the snow
    b.at([0.2, h + 0.3, 0.35], 0, () => { b.add(box(1.0, 0.2, 0.75), 'wood.varnish', { color: '#7d4a25' }); for (const s of [1, -1]) b.at([0, 0.2, s * 0.17], [s * 0.7, 0, 0], () => b.add(box(0.92, 0.03, 0.40), 'glow', { color: '#ffb050' })); }); b.add(cyl(0.12, 0.12, 1.15, 10), 'iron', { at: [-1.25, h + 0.1, -0.7] }); b.add(lathe([[0.22, 0], [0.24, 0.05], [0, 0.22]], 12), 'iron', { at: [-1.25, h + 1.32, -0.7], top: 'snow' }); b.anchor('smoke', [-1.25, h + 1.55, -0.7]);
    // the boat, bottom up, asleep under its own drift
    b.at([1.0, h + 0.42, -0.55], 0.06, () => { for (const x of [-0.8, 0.8]) b.add(box(0.12, 0.22, 0.95), 'wood.old', { at: [x, 0, 0] }); b.add(sheet(16, 10, (u, v) => { const s = u * 2 - 1, w = 0.52 * (1 - Math.abs(s) ** 2.6) ** 0.7, a = (0.5 - v) * Math.PI; return [s * 1.5, 0.12 + 0.46 * Math.cos(a) * (1 - 0.25 * s * s), Math.sin(a) * w]; }), 'wood.paint', { color: '#e6e0d0', top: 'snow', topAmount: 1 }); b.add(sweep(rrect(0.06, 0.05), Array.from({ length: 13 }, (_, k): V3 => [(k / 6 - 1) * 1.5, 0.56 - 0.12 * (k / 6 - 1) ** 2, 0])), 'wood.varnish', { top: 'snow' }); });
  });
  // wheel, binnacle, bell on the after deck
  b.at([8.35, Y(8.35), 0], 0, () => { b.add(box(0.14, 0.85, 0.42, { grain: 'y' }), 'wood.varnish', { at: [0, 0.42, 0], color: '#7d4a25' }); b.node('wheel', [0.16, 0.9, 0], [0, Math.PI / 2, 0], (q) => { q.add(ring(0.40, 0.035, 20, 6).rot(Math.PI / 2, 0, 0), 'wood.varnish', { color: '#8a5228' }); for (let k = 0; k < 8; k++) q.add(cyl(0.022, 0.018, 0.56, 6), 'wood.varnish', { rot: [0, 0, k * 0.785], color: '#8a5228' }); q.add(cyl(0.08, 0.08, 0.1, 10).rot(Math.PI / 2, 0, 0), 'brass', { at: [0, 0, -0.05] }); }, (o, t) => { o.rotation.z = 0.05 * Math.sin(t * 0.7); }); });
  // windmill that makes the electric light: the pride of the ship
  b.at([1.35, Y(1.35), -1.25], 0, () => { const Hm = 3.5; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(tube([[x * 0.42, 0, z * 0.42], [x * 0.10, Hm, z * 0.10]], 0.04, { around: 6 }), 'wood.paint', { color: '#b9b4a6' }); for (let k = 0; k < 5; k++) { const q = lerp(0.42, 0.13, k / 5), y = (k / 5) * Hm + 0.1, q2 = lerp(0.42, 0.13, (k + 1) / 5); for (const s of [1, -1]) { b.add(tube([[-q, y, s * q], [q2, y + 0.65, s * q2]], 0.018, { around: 4 }), 'iron'); b.add(tube([[s * q, y, -q], [s * q2, y + 0.65, q2]], 0.018, { around: 4 }), 'iron'); } b.add(box(q * 2, 0.045, 0.045), 'wood.paint', { at: [0, y, q], color: '#b9b4a6' }); }
    b.add(box(0.30, 0.26, 0.62), 'iron', { at: [0, Hm + 0.12, 0], top: 'snow' }); b.add(sheet(4, 4, (u, v) => [0, Hm + 0.12 + (v - 0.5) * 0.7 * (0.4 + u), -0.35 - u * 0.75]), 'wood.paint', { color: RED, bucket: 'solid', top: 'none' });
    b.node('mill', [0, Hm + 0.14, 0.38], 0, (q) => { q.add(cyl(0.09, 0.07, 0.16, 10).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 0, 0] }); for (let k = 0; k < 6; k++) q.at([0, 0, 0.05], [0, 0, (k / 6) * 6.2832], () => { q.add(tube([[0, 0, 0], [0, 1.55, 0]], 0.022, { around: 5 }), 'wood.varnish'); q.add(sheet(2, 5, (u, v) => [0.02 + u * (0.22 + 0.24 * v), 0.35 + v * 1.15, 0.10 * u], { thick: 0.012 }), 'canvas', { color: k % 2 ? '#e4dcc6' : '#d8ccb0', bucket: 'solid', top: 'none' }); }); }, (o, t) => { o.rotation.z = -(t * 1.15 + 0.5 * Math.sin(t * 0.31)); }); });
  // capstan with the ice saw's line, coils, barrels, crates, companion
  b.at([-7.6, Y(-7.6), 0], 0, () => { b.add(lathe([[0, 0], [0.46, 0], [0.46, 0.1], [0.27, 0.2], [0.24, 0.55], [0.34, 0.72], [0.36, 0.88], [0, 0.94]], 14), 'wood.varnish', { color: '#6f4424', top: 'snow' }); for (let k = 0; k < 6; k++) b.add(cyl(0.028, 0.022, 0.72, 6).rot(0, 0, Math.PI / 2), 'wood.old', { at: [0, 0.8, 0], rot: k * 1.047 }); b.add(ring(0.31, 0.03, 14, 5), 'rope', { at: [0, 0.32, 0] }); b.add(ring(0.31, 0.03, 14, 5), 'rope', { at: [0, 0.40, 0] }); });
  const barrel = (x: number, z: number, c = '#7a5634', s = 1): void => { b.at([x, Y(x), z], b.rng.next() * 6, () => { b.add(lathe([[0, 0], [0.20, 0], [0.26, 0.32], [0.20, 0.64], [0.17, 0.64], [0.17, 0.60], [0, 0.60]].map(([r, y]): V2 => [r * s, y * s]), 12), 'wood.old', { color: c, top: 'snow' }); for (const y of [0.12, 0.52]) b.add(ring(0.235 * s, 0.014, 14, 4), 'iron', { at: [0, y * s, 0] }); }); };
  barrel(-3.7, -2.35); barrel(-3.2, -2.5, '#8a6a48'); barrel(-3.45, -1.95, '#6d5a45', 0.85); barrel(-0.3, -2.45); barrel(3.0, 2.2, '#7a5634', 0.9);
  const crate = (x: number, z: number, w: number, h2: number, r: number, c: string): void => { b.at([x, Y(x) + h2 / 2, z], r, () => { b.add(box(w, h2, w * 0.8), 'wood.rough', { color: c, top: 'snow' }); for (const s of [1, -1]) b.add(box(w + 0.04, 0.08, w * 0.8 + 0.04), 'wood.old', { at: [0, s * h2 * 0.32, 0], color: '#8f6c45' }); }); }; crate(-1.6, -2.3, 0.75, 0.5, 0.1, '#a98253'); crate(-0.95, -2.35, 0.55, 0.4, -0.2, '#94703f'); crate(-1.5, -2.25 + 0.02, 0.5, 0.34, 0.5, '#b08d5e');
  for (const [x, z] of [[-6.6, 0.9], [-6.2, -1.3], [2.1, 2.1]]) b.add(coil(0.26, 0.036, 3, 3), 'rope', { at: [x, Y(x), z], top: 'snow', topAmount: 0.5 });
  b.at([-4.0 + 3.1, Y(-0.9), 0.6 - 0.9], 0, () => { b.add(box(1.1, 0.3, 0.9), 'wood.varnish', { at: [0, 0.15, 0], color: '#7d4a25' }); b.add(box(1.2, 0.07, 1.0), 'wood.old', { at: [0, 0.33, 0], top: 'snow', topAmount: 1 }); });
}
function gangway(b: Batch): void {
  // world-level frame (no heel): from the rail down to the ice
  const y0 = deckY(GANG.a, GANG.b0) + 0.02, L = Math.hypot(GANG.b1 - GANG.b0, y0 - 0.1), tilt = Math.atan2(y0 - 0.1, GANG.b1 - GANG.b0); b.at([-GANG.a, (y0 + 0.1) / 2, (GANG.b0 + GANG.b1) / 2], [tilt, 0, 0], () => {
    for (let k = 0; k < 6; k++) b.add(plank(L, 0.29, 0.07, { rng: b.rng }), 'wood.old', { at: [(k - 2.5) * 0.30, 0, 0], rot: Math.PI / 2, color: '#a08563', jitter: 0.12, top: 'snow', topAmount: 0.3 }); for (let k = 0; k < 13; k++) b.add(box(1.75, 0.05, 0.07), 'wood.old', { at: [0, 0.055, (k / 12 - 0.5) * (L - 0.4)], color: '#7f674a', top: 'none' }); for (const s of [1, -1]) b.add(box(0.12, 0.17, L), 'wood.tar', { at: [s * 0.94, -0.05, 0] });
    for (const s of [1, -1]) { const p: V3[] = []; for (let k = 0; k <= 4; k++) { const z = (k / 4 - 0.5) * (L - 0.3); b.add(cyl(0.038, 0.032, 0.92, 7), 'wood.varnish', { at: [s * 0.96, 0, z], color: '#8a5228' }); p.push([s * 0.96, 0.88, z]); } for (let k = 0; k < 4; k++) b.add(rope(p[k], p[k + 1], 0.024, 0.13), 'rope', { color: '#cdbd98', top: 'none' }); } });
}

/** the Lamp: a big brass bow lantern under the bowsprit. Returned in world space so the flame can be animated apart */
function bowLantern(b: Batch): void {
  const S = 1.0; b.at([0, 0, 0], 0, () => {
    b.add(ring(0.10, 0.02, 14, 6).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, 0.80 * S, 0] }); b.add(lathe([[0, 0.72], [0.07, 0.72], [0.09, 0.62], [0.17, 0.56], [0.19, 0.50], [0.33, 0.40], [0.35, 0.36], [0.30, 0.35], [0, 0.36]], 8, {}), 'brass.polished', { top: 'snow', topAmount: 0.7 }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.2832; b.add(ball(0.028, 6), 'brass.polished', { at: [Math.sin(a) * 0.33, 0.39, Math.cos(a) * 0.33] }); b.add(cyl(0.016, 0.016, 0.66, 6), 'brass', { at: [Math.sin(a) * 0.275, -0.30, Math.cos(a) * 0.275] }); }
    b.add(lathe([[0, -0.48], [0.10, -0.46], [0.16, -0.40], [0.33, -0.36], [0.33, -0.29], [0.20, -0.27], [0, -0.27]], 16), 'brass.polished', { top: 'none' }); b.add(ball(0.05, 8), 'brass.polished', { at: [0, -0.52, 0] }); for (const y of [-0.08, 0.14]) b.add(ring(0.285, 0.012, 20, 5), 'brass', { at: [0, y, 0] }); b.add(lathe([[0.06, -0.27], [0.075, -0.20], [0.05, -0.14], [0, -0.14]], 10), 'brass'); });
}
export interface ShipParts { drips: V3[] }
export function ship(b: Batch): ShipParts {
  const drips: V3[] = []; const toBatch = (list: V3[]): void => { for (const p of list) drips.push(b.point(p)); };
  b.at([SHIP.x, 0, SHIP.z], [SHIP.roll, SHIP.th, -SHIP.trim], () => {
    hull(b); decks(b); toBatch(rig(b)); toBatch(bow(b)); deckGear(b);
    for (let k = 0; k < 40; k++) { const s = b.rng.range(-0.95, 0.98), p = hullAt(s, dk(-s * H) + RAIL - 0.02, 1, 0.07); if (Math.abs(s * H - GANG.a) > GANG.half + 0.1) toBatch([p]); }
    lantern(b, { kind: 'hang', at: [-GANG.a - 1.55, dk(-1) + 1.95, 2.55], glow: '#ffb35c' }); b.add(tube([[-GANG.a - 1.55, dk(-1) + 0.4, 2.45], [-GANG.a - 1.55, dk(-1) + 2.0, 2.45], [-GANG.a - 1.55, dk(-1) + 2.05, 2.6]], 0.035, { around: 6, smooth: false }), 'iron');
    b.light([5.3, dk(5) + 0.8, 2.9], { color: '#ffae55', intensity: 8.5, radius: 9, night: 1, flicker: 0.03, priority: 2.2 }); b.light([-4.0, 1.5, 3.9], { color: '#ffa64d', intensity: 6.5, radius: 7.5, night: 1, flicker: 0.02, priority: 1.8 });
  });
  b.at([SHIP.x, 0, SHIP.z], SHIP.th, () => gangway(b));
  // The Lamp hangs still while everything else heels
  b.node('lamp', [LAMP.x, LAMP.y, LAMP.z], SHIP.th, (q) => { bowLantern(q); }, (o, t) => { o.rotation.z = 0.035 * Math.sin(t * 1.1); o.rotation.x = 0.03 * Math.sin(t * 0.83 + 1); }); const sp = (dy: number): V3 => [LAMP.x, LAMP.y + dy, LAMP.z]; b.add(chain(sp(0.88), sp(1.32), { link: 0.11 }), 'brass');
  void log; return { drips };
}
