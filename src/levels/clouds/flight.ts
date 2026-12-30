/** Lighter than air: the mail airship at its mast, the coral balloon by the basket, and two that got away as far as their rods allow. */
import { Batch, ball, beam, box, cyl, lantern, lathe, plank, ring, rope, sheet, tube, type V2, type V3 } from './kit';
import { clamp01, lerp, smooth } from '@/core/math';
import { PLACES, ground } from './land';
import { sheepOne } from './life';
import { CHART_Y } from './sea';

const PI = Math.PI, TAU = PI * 2;
const GLOW_SILK: [string, object] = ['silk', { emissive: 0.32, night: 1, flicker: 0.1, rough: 0.72, translucent: 0.6 }];

/** sewn from separate gores, so that every seam is a real crease and every colour stops where the cloth does. rad(v) → [radius, along], tone(gore, band) */
function sewn(b: Batch, G: number, bands: number[], rows: number, at: (a: number, v: number, puff: number) => V3, tone: (k: number, band: number) => string, surface: string | [string, never], look: { color?: string; tex?: number }): void {
  const n = 5; for (let k = 0; k < G; k++) for (let j = 0; j < bands.length - 1; j++) { const v0 = bands[j], v1 = bands[j + 1], m = Math.max(2, Math.round(rows * (v1 - v0))); b.add(sheet(n, m, (u, w): V3 => at(((k - 0.5 + u) / G) * TAU, lerp(v0, v1, w), Math.sin(PI * u))), surface as string, { ...look, color: tone(k, j), jitter: 0.012 }); }
}

// ---------------------------------------------------------------- airship
const HULL = 12.4, FAT = 2.55;
/** radius of the envelope at q 0 (nose) … 1 (tail) */
const hullR = (q: number): number => FAT * Math.pow(Math.sin(PI * Math.pow(clamp01(q), 0.78)), 0.62) * lerp(1, 0.9, q);
export const MAST = { x: PLACES.mast.x, z: PLACES.mast.z, top: ground(PLACES.mast.x, PLACES.mast.z) + 6.6 };

/** built along −Z from the nose at the origin, so that it can swing round the mast */
function airship(b: Batch): void {
  const G = 18, z = (q: number): number => -0.35 - q * HULL;
  sewn(b, G, [0.0, 0.47, 0.56, 1.0], 44, (a, v, p) => { const r = Math.max(0.002, hullR(v) * (0.982 + 0.026 * p)); return [Math.sin(a) * r, Math.cos(a) * r, z(v)]; }, (k, j) => (j === 1 ? '#ee7f63' : k % 6 === 0 ? '#8fbfdc' : k % 2 ? '#fbf1df' : '#f1e0c4'), 'canvas', { tex: 0.7 });
  // seams, girdle ropes, nose cone, valve
  for (let i = 0; i < G; i += 1) { const a = ((i + 0.5) / G) * TAU; b.add(tube(Array.from({ length: 24 }, (_, k): V3 => { const q = lerp(0.02, 0.98, k / 23), r = hullR(q) + 0.004; return [Math.sin(a) * r, Math.cos(a) * r, z(q)]; }), 0.014, { around: 4, caps: false }), 'rope', { color: '#d8c39a' }); }
  for (const q of [0.12, 0.3, 0.47, 0.56, 0.72, 0.88]) b.add(ring(hullR(q) + 0.012, 0.024, 56, 5).rot(PI / 2, 0, 0), q === 0.47 || q === 0.56 ? 'brass' : 'rope', { at: [0, 0, z(q)] });
  b.add(lathe([[0, 0.05], [0.12, 0.05], [0.18, -0.06], [0.42, -0.2], [0.78, -0.5], [0.94, -0.72], [0.92, -0.76]].map(([r, y]): V2 => [r, y]).reverse(), 28, { bevel: 0.01 }).rot(PI / 2, 0, 0), 'brass.polished', { at: [0, 0, -0.18] }); b.add(ring(0.13, 0.035, 16, 7), 'brass', { at: [0, 0, -0.02] });
  // tail fins: ribs under doped canvas
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; b.at([0, 0, z(0.86)], [0, 0, -a], () => { const r0 = hullR(0.8) * 0.72; const F = (u: number, v: number): V3 => { const zz = lerp(1.25, -1.5, v), root = hullR(0.86 - zz / HULL) * 0.94, tip = r0 + lerp(0.6, 2.1, Math.sin(v * PI * 0.62)) + 0.35; return [0.05 * Math.sin(u * PI) * Math.sin(v * 9), lerp(root, tip, u), zz]; }; b.add(sheet(8, 12, F, { thick: 0.035 }), 'canvas', { color: i % 2 ? '#e9b796' : '#f3e4ca' }); for (const v of [0, 0.34, 0.67, 1]) b.add(tube([F(0, v), F(0.5, v), F(1, v)], 0.032, { around: 5 }), 'wood.light'); b.add(tube(Array.from({ length: 9 }, (_, k) => F(1, k / 8)), 0.035, { around: 5 }), 'wood.light'); }); }
  // gondola: a rowing boat with ambitions
  const gy = -FAT - 1.55, gz = z(0.46), L = 4.3; b.at([0, gy, gz], () => {
    const sec = (v: number): [number, number] => { const e = Math.abs(v * 2 - 1), w = 0.78 * Math.pow(1 - Math.pow(e, 2.6), 0.6) + 0.02; return [w, 0.62 + 0.22 * e * e]; };
    b.add(sheet(16, 22, (u, v): V3 => { const [w, h] = sec(v), a = lerp(-PI / 2, PI / 2, u), zz = lerp(L / 2, -L / 2, v); return [Math.sin(a) * w, -Math.pow(Math.cos(a), 0.7) * h + h * 0.0, zz]; }, { thick: 0.05 }), 'wood.varnish', { color: '#a8693a' });
    for (const s of [-1, 1]) { b.add(tube(Array.from({ length: 13 }, (_, k): V3 => { const v = k / 12, [w] = sec(v); return [s * w, 0.03, lerp(L / 2, -L / 2, v)]; }), 0.05, { around: 6 }), 'brass.polished'); b.add(tube(Array.from({ length: 9 }, (_, k): V3 => { const v = lerp(0.1, 0.9, k / 8), [w] = sec(v); return [s * (w + 0.02), 0.62, lerp(L / 2, -L / 2, v)]; }), 0.028, { around: 5 }), 'brass'); for (let k = 0; k <= 8; k++) { const v = lerp(0.1, 0.9, k / 8), [w] = sec(v), zz = lerp(L / 2, -L / 2, v); b.add(cyl(0.02, 0.02, 0.6, 5), 'brass', { at: [s * (w + 0.01), 0.03, zz] }); } for (let k = 0; k < 4; k++) { const v = 0.27 + k * 0.155, [w] = sec(v); b.at([s * (w * 0.94), -0.24, lerp(L / 2, -L / 2, v)], [0, s * PI / 2, 0], () => { b.add(ring(0.13, 0.03, 18, 6).rot(PI / 2, 0, 0), 'brass.polished', { at: [0, 0, 0.05] }); b.add(cyl(0.12, 0.12, 0.03, 16).rot(PI / 2, 0, 0), 'glow', { at: [0, 0, 0.02], color: '#ffc87a' }); }); } for (let k = 0; k < 3; k++) { const v = 0.3 + 0.2 * k, [w] = sec(v), zz = lerp(L / 2, -L / 2, v); b.add(tube([[s * (w + 0.05), 0.02, zz], [s * (w + 0.09), -0.12, zz]], 0.012, { around: 4 }), 'rope'); b.add(lathe([[0, -0.5], [0.1, -0.48], [0.13, -0.32], [0.1, -0.16], [0.03, -0.1], [0.05, -0.05], [0, -0.05]], 10, { bevel: 0 }), 'canvas', { at: [s * (w + 0.1), -0.02, zz], color: '#cdb78c' }); } }
    // little wheelhouse, bench, mail sacks, helm
    b.add(box(1.0, 0.95, 0.95, { bevel: 0.03 }), 'wood.paint', { at: [0, 0.35, 0.95], color: '#5f93b4' }); for (const s of [-1, 1]) b.add(box(0.03, 0.4, 0.6), 'glow', { at: [s * 0.5, 0.52, 0.95], color: '#ffd08a' }); b.add(box(0.7, 0.4, 0.03), 'glow', { at: [0, 0.52, 1.43], color: '#ffd08a' }); b.add(lathe([[0.78, 0], [0.8, 0.04], [0.5, 0.18], [0, 0.24]], 4, { crease: 20 }).rot(0, PI / 4, 0), 'brass', { at: [0, 0.82, 0.95] });
    for (const [x, zz, k] of [[-0.25, -0.5, 0.34], [0.2, -0.75, 0.3], [0.05, -0.35, 0.28]] as const) b.add(ball(k, 10, 1.1), 'canvas', { at: [x, 0.05, zz], color: '#c9b182' }); b.add(ring(0.24, 0.025, 20, 6).rot(PI / 2, 0, 0), 'wood', { at: [0, 0.45, 0.18] }); for (let k = 0; k < 3; k++) b.add(cyl(0.013, 0.013, 0.56, 5).move(0, -0.28, 0).rot(0, 0, (k / 3) * PI), 'wood', { at: [0, 0.45, 0.18] });
    b.at([0, 0, -1.7], () => { b.add(beam([-0.9, 0.25, 0], [0.9, 0.25, 0], 0.09), 'wood.dark'); }); for (const s of [-1, 1]) lantern(b, { at: [s * 0.25, 0.95, 1.75], kind: 'hang', light: s > 0 ? 0.8 : 0, swing: true });
    for (const s of [-1, 1]) b.at([s * 1.05, 0.25, -1.75], () => { b.add(lathe([[0, -0.42], [0.1, -0.36], [0.17, -0.1], [0.16, 0.2], [0.07, 0.42], [0, 0.44]], 14).rot(-PI / 2, 0, 0), 'brass.polished'); b.node('prop', [0, 0, -0.44], 0, (p) => { p.add(ball(0.07, 10), 'brass.polished'); for (let k = 0; k < 3; k++) p.add(sheet(4, 6, (u, v): V3 => { const r = lerp(0.05, 0.74, v), w = 0.12 * Math.sin(PI * (0.18 + 0.76 * v)), tw = lerp(0.9, 0.35, v), x = (u - 0.5) * 2 * w; return [x * Math.cos(tw), r, x * Math.sin(tw)]; }, { thick: 0.02 }).rot(0, 0, (k / 3) * TAU), 'wood.varnish', { color: '#b98048' }); }, (o, t) => { o.rotation.z = s * (t * 1.1 + 0.6 * Math.sin(t * 0.21)); }); });
    // shrouds up to the girdle
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const v = lerp(0.08, 0.92, k / 6), [w] = sec(v), zz = lerp(L / 2, -L / 2, v), q = lerp(0.2, 0.74, k / 6), a = 0.62, r = hullR(q) + 0.01; const top: V3 = [s * Math.sin(PI - a) * r, Math.cos(PI - a) * r - gy, z(q) - gz]; b.add(rope([s * w, 0.05, zz], top, 0.018), 'rope', { color: '#c7a870' }); if (k < 6) { const v2 = lerp(0.08, 0.92, (k + 1) / 6), [w2] = sec(v2); b.add(rope([s * w2, 0.05, lerp(L / 2, -L / 2, v2)], top, 0.013), 'rope', { color: '#d6bb88' }); } }
  });
  // name pennants along the belly, tail light
  b.add(ball(0.09, 10), 'glow', { at: [0, 0, z(1) - 0.05], color: '#ff9a7a' });
}
/** lattice mast with a ladder and a bell nobody rings twice */
function mast(b: Batch): void {
  const H = MAST.top - ground(MAST.x, MAST.z); b.at([MAST.x, MAST.top - H, MAST.z], 0.3, () => {
    b.add(box(0.95, 0.3, 0.95, { bevel: 0.04 }), 'limestone', { at: [0, 0.02, 0] }); const P = (i: number, y: number): V3 => { const a = (i / 3) * TAU, r = lerp(0.44, 0.13, Math.pow(y / H, 0.8)); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    for (let i = 0; i < 3; i++) { b.add(tube(Array.from({ length: 8 }, (_, k) => P(i, 0.1 + (k / 7) * (H - 0.1))), 0.05, { around: 6 }), 'wood.paint', { color: '#efe4cf' }); for (let k = 0; k < 9; k++) { const y0 = 0.25 + (k / 9) * (H - 0.5), y1 = 0.25 + ((k + 1) / 9) * (H - 0.5); b.add(beam(P(i, y0), P(i + 1, y1), 0.04), 'wood.paint', { color: k % 2 ? '#efe4cf' : '#6f9fbe' }); b.add(beam(P(i, y0), P(i + 1, y0), 0.045), 'wood.paint', { color: '#efe4cf' }); } }
    b.add(lathe([[0.62, 0], [0.62, 0.07], [0, 0.07]], 14), 'wood', { at: [0, H - 0.85, 0] }); b.add(ring(0.6, 0.025, 24, 5), 'brass', { at: [0, H - 0.42, 0] }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; b.add(cyl(0.016, 0.016, 0.4, 5), 'brass', { at: [Math.sin(a) * 0.6, H - 0.8, Math.cos(a) * 0.6] }); } b.add(lathe([[0.1, -0.2], [0.13, -0.1], [0.13, 0.05], [0.07, 0.12], [0.07, 0.22], [0, 0.26]], 14), 'brass.polished', { at: [0, H, 0] });
    for (let k = 0; k < 17; k++) b.add(cyl(0.018, 0.018, 0.3, 5).rot(0, 0, PI / 2), 'wood', { at: [0.15, 0.4 + k * 0.32, lerp(0.42, 0.2, k / 17) + 0.04] }); lantern(b, { at: [-0.55, H - 0.9, 0.2], kind: 'hang', light: 0.9, swing: true });
  });
}

// ---------------------------------------------------------------- balloons
interface Bal { r: number; a: string; b: string; band?: string; /** who took it: No. 4 */ basket?: boolean; gores?: number }
const PROF: V2[] = [[0.10, -1.30], [0.17, -1.26], [0.34, -1.05], [0.60, -0.72], [0.83, -0.34], [0.965, 0.05], [1.0, 0.32], [0.94, 0.62], [0.76, 0.88], [0.48, 1.05], [0.2, 1.125], [0.02, 1.14]];
const prof = (v: number): V2 => { const f = clamp01(v) * (PROF.length - 1), i = Math.min(PROF.length - 2, Math.floor(f)), t = f - i, p = (k: number): V2 => PROF[Math.max(0, Math.min(PROF.length - 1, k))], cr = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); const [a, bb, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [Math.max(0.005, cr(a[0], bb[0], c[0], d[0])), cr(a[1], bb[1], c[1], d[1])]; };
/** origin = bottom of the basket */
function balloon(b: Batch, o: Bal): void {
  const G = o.gores ?? 16, r = o.r, cy = 1.3 * r + 1.35 + 0.35 * r;
  sewn(b, G, [0, 0.14, 0.52, 0.66, 1], 30, (a, v, p) => { const [q, y] = prof(v), k = 1 - 0.035 * (1 - p) * smooth(0.02, 0.4, q); return [Math.sin(a) * q * r * k, cy + y * r, Math.cos(a) * q * r * k]; }, (k, j) => (j === 0 ? '#5a3f35' : j === 2 && o.band ? o.band : k % 2 ? o.a : o.b), GLOW_SILK as [string, never], {});
  b.add(ring(0.17 * r, 0.03, 20, 6), 'brass', { at: [0, cy - 1.26 * r, 0] }); b.add(lathe([[0.2 * r, 0], [0.1 * r, 0.03 * r], [0, 0.035 * r]], 20, { bevel: 0 }), 'silk', { at: [0, cy + 1.112 * r, 0], color: o.band ?? o.a });
  // net over the crown, down to the hoop
  const hoop = cy - 1.26 * r - 0.25; for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU, pts: V3[] = []; for (let k = 0; k <= 9; k++) { const [q, y] = prof(lerp(0.97, 0.45, k / 9)); pts.push([Math.sin(a) * (q * r + 0.012), cy + y * r, Math.cos(a) * (q * r + 0.012)]); } pts.push([Math.sin(a) * r * 0.74, cy - 0.62 * r, Math.cos(a) * r * 0.74], [Math.sin(a) * 0.36, 1.02, Math.cos(a) * 0.36]); b.add(tube(pts, 0.012, { around: 4, caps: false }), 'rope', { color: '#e2cfa2' }); } void hoop;
  b.add(ring(r + 0.01, 0.016, 48, 5), 'rope', { at: [0, cy + 0.32 * r, 0] });
  // basket
  b.add(lathe([[0, 0], [0.34, 0], [0.38, 0.05], [0.42, 0.62], [0.45, 0.66], [0.42, 0.7], [0.36, 0.66], [0.33, 0.1], [0, 0.1]], 22, { bevel: 0.012 }), 'wicker', { color: '#c08f55' }); b.add(ring(0.43, 0.035, 24, 6), 'leather', { at: [0, 0.68, 0] }); b.add(ring(0.38, 0.02, 24, 6), 'brass', { at: [0, 1.02, 0] }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; b.add(cyl(0.02, 0.02, 0.36, 5), 'wood', { at: [Math.sin(a) * 0.4, 0.67, Math.cos(a) * 0.4] }); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.2; b.add(lathe([[0, -0.22], [0.06, -0.2], [0.07, -0.1], [0.03, -0.02], [0, 0]], 8, { bevel: 0 }), 'canvas', { at: [Math.sin(a) * 0.475, 0.58, Math.cos(a) * 0.475], color: '#b79b68' }); } b.add(lathe([[0, 0], [0.05, 0], [0.06, 0.08], [0.02, 0.18], [0, 0.2]], 10), 'glow.fire', { at: [0, 1.06, 0], color: '#ffb24a' }); b.add(cyl(0.07, 0.05, 0.08, 10), 'brass', { at: [0, 1.0, 0] });
}
export function flight(b: Batch): void {
  mast(b); b.node('airship', [MAST.x, MAST.top + 0.12, MAST.z], 0, airship, (o, t) => { o.rotation.y = -0.34 + 0.07 * Math.sin(t * 0.17) + 0.02 * Math.sin(t * 0.61); o.rotation.x = 0.018 * Math.sin(t * 0.29) + 0.01; o.rotation.z = 0.02 * Math.sin(t * 0.37 + 1); });
  // the coral one, on the ground but not for long
  const K = PLACES.basket, W = PLACES.winch, y = ground(K.x, K.z); b.node('coral', [K.x, y + 0.12, K.z], 0.2, (q) => balloon(q, { r: 2.5, a: '#f0745a', b: '#f7e9d3', band: '#f0745a' }), (o, t) => { const g = Math.sin(t * 0.43) * 0.5 + 0.5; o.position.y = y + 0.1 + 0.16 * g * g; o.rotation.z = -0.045 * Math.sin(t * 0.43 + 0.6) - 0.015; o.rotation.x = 0.03 * Math.sin(t * 0.31); });
  b.at([K.x, y, K.z], () => { b.add(lathe([[1.15, 0], [1.15, 0.06], [1.02, 0.1], [0, 0.1]], 26), 'wood', { color: '#c7a478' }); b.add(ring(1.08, 0.03, 30, 6), 'brass', { at: [0, 0.1, 0] }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; b.add(beam([Math.sin(a) * 1.7, -0.2, Math.cos(a) * 1.7], [Math.sin(a) * 1.85, 0.3, Math.cos(a) * 1.85], 0.08), 'wood.dark'); b.add(rope([Math.sin(a) * 1.8, 0.2, Math.cos(a) * 1.8], [Math.sin(a) * 0.45, 0.85, Math.cos(a) * 0.45], 0.025, 0.12), 'rope'); } });
  // hand winch with too much rope on it
  const wy = ground(W.x, W.z); b.at([W.x, wy, W.z], 0.9, () => { for (const s of [-1, 1]) { b.add(beam([s * 0.36, 0, 0.22], [s * 0.36, 0.72, 0], 0.09), 'wood.dark'); b.add(beam([s * 0.36, 0, -0.22], [s * 0.36, 0.72, 0], 0.09), 'wood.dark'); } b.add(cyl(0.2, 0.2, 0.62, 16).move(0, -0.31, 0).rot(0, 0, PI / 2), 'rope', { at: [0, 0.68, 0], color: '#cbae7a' }); for (const s of [-1, 1]) b.add(cyl(0.29, 0.29, 0.05, 18).move(0, -0.025, 0).rot(0, 0, PI / 2), 'wood.varnish', { at: [s * 0.3, 0.68, 0] }); b.add(tube([[0.36, 0.68, 0], [0.5, 0.68, 0], [0.5, 0.94, 0], [0.64, 0.94, 0]], 0.028, { around: 6, smooth: false }), 'brass.polished'); });
  // the ones that got away
  const free = (x: number, by: number, z: number, o: Bal, ph: number): void => { b.node('free', [x, by, z], ph, (q) => { balloon(q, o); if (o.basket) q.at([0.03, 0.36, 0.02], -1.0, () => sheepOne(q, 'stand', 0.66, { live: 2.2 })); q.add(cyl(0.035, 0.035, by - CHART_Y + 0.4, 8).move(0, -(by - CHART_Y + 0.4), 0), 'brass.polished'); }, (n, t) => { n.position.y = by + 0.22 * Math.sin(t * 0.36 + ph); n.rotation.y = ph + 0.12 * Math.sin(t * 0.13 + ph); }); };
  free(11.6, 7.8, -26.0, { r: 1.75, a: '#8fbcd8', b: '#f7ecd8', band: '#e9b48f', basket: true }, 1.3); free(-12.6, 10.6, -25.2, { r: 1.35, a: '#f1c6a4', b: '#f8eedb', band: '#7fa9c4', gores: 14 }, 4.0);
  // spare planks, trunks and one very long invoice are elsewhere: see dock.ts
  void plank;
}
