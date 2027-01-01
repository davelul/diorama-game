/**
 * What makes the old ship a dragon ship: the figurehead that guards the Hearth under its chin, the tail over the stern, the sail of light, shields along the rail, the star compass on deck. Ship's frame: X toward the stern, Z toward the camera.
 */
import * as THREE from 'three';
import { Geo, ball, chain, lathe, ring, rope, sheet, tube, type Batch, type V3 } from '@/kit';
import { GLYPHS } from '@/view/hearth';
import { lerp, smooth } from '@/core/math';
import { dragonHead, leaf, loft, serpentBody, type BeastColours } from './beasts';
import { SHIP } from './land';

const H = SHIP.L / 2, scaleM = (s: number): THREE.Matrix4 => new THREE.Matrix4().makeScale(s, s, s);
/** lacquered teal, ivory belly, a mane like the lights of the north, gold where a smith has been */
export const DRAGON: BeastColours = { back: '#1f7486', belly: '#dff3ea', fin: '#58dcb4', trim: '#f2b93c', eye: '#ffe27a', horn: '#f4ead2', tongue: '#f0607c', surface: 'lacquer' };
/** signs of the star script laid through a mapping (x along, y up → place): raised strokes that glow */
export function signs(b: Batch, ids: number[], size: number, at: (x: number, y: number) => V3, o: { color?: string; surface?: string; r?: number } = {}): void { let x = 0; for (const i of ids) { for (const l of GLYPHS[i % GLYPHS.length]) b.add(tube(l.map(([u, v]) => at(x + (u + 0.4) * size, (v + 0.5) * size)), o.r ?? size * 0.075, { smooth: false, around: 5 }), o.surface ?? 'glow.always', { color: o.color ?? '#58dcb4', top: 'none', jitter: 0 }); x += size * 1.02; } }

/** Neck, head, mane. The star hangs at (-H - .95, 4.2): the neck climbs behind it, the head looks out over it. horns = the two points of the moon that carries it, in the ship's own frame. Returns points that drip */
export function figurehead(b: Batch, horns: [V3, V3]): V3[] {
  const neck: V3[] = [[-7.6, 2.9, 0], [-8.75, 3.75, -0.22], [-9.35, 5.1, -0.55], [-9.30, 6.5, -0.62], [-9.75, 7.65, -0.52], [-10.55, 8.15, -0.40]];
  serpentBody(b, neck, (t) => lerp(0.86, 0.46, smooth(0, 0.85, t)), DRAGON, { n: 26, around: 12, fin: 0.95, up: [0.72, 0.7, 0], from: 0.16, bands: 0, plates: true });
  // belly plates: a ladder of ivory on the throat side
  for (const t of [0.24, 0.52, 0.80]) { const i = t * 5, k = Math.floor(i), f = i - k, p: V3 = [0, 1, 2].map((e) => lerp(neck[k][e], neck[k + 1][e], f)) as V3, r = lerp(0.86, 0.46, smooth(0, 0.85, t)) * 1.06, d = [0, 1, 2].map((e) => neck[k + 1][e] - neck[k][e]), l = Math.hypot(...d); b.add(loft([-0.10, 0.10].map((q) => ({ p: [0, 1, 2].map((e) => p[e] + (d[e] / l) * q) as V3, w: r, h: r })), 14, { up: [0.72, 0.7, 0], closed: true }), 'gold', { color: DRAGON.trim, top: 'none', jitter: 0.02 }); }
  b.at([-10.62, 8.14, -0.40], [0, Math.PI - 0.30, -0.40], () => b.within(scaleM(1.28), () => dragonHead(b, DRAGON, { open: 0.50, horns: 1.05 })));
  // the mane where head and neck meet: five long rays
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42, s = Math.sin(a); b.add(leaf([[-10.25, 8.45, -0.4 + s * 0.35], [-9.35 + 0.25 * Math.abs(i - 2), 9.35 - 0.34 * Math.abs(i - 2), -0.4 + s * 1.5], [-9.75, 8.15 - 0.15 * Math.abs(i - 2), -0.4 + s * 0.75]], 0.09), 'lacquer', { color: i % 2 ? '#3fb9a8' : DRAGON.fin, top: 'snow', topAmount: 0.3, jitter: 0.02 }); }
  // carved wings laid back along the bow, one on each side
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const y = 3.62 - k * 0.30, x0 = -9.0 + k * 0.14, L = 3.3 - k * 0.55, z = (x: number): number => s * (Math.max(0.1, (SHIP.B / 2) * Math.max(0, 1 - Math.min(1, -x / H) ** 2.5) ** 0.62) * 0.985 + 0.16); b.add(leaf([[x0, y - 0.02, z(x0)], [x0 + L * 0.4, y + 0.20, z(x0 + L * 0.4)], [x0 + L, y + 0.34 - k * 0.05, z(x0 + L)], [x0 + L * 0.5, y - 0.14, z(x0 + L * 0.5) + s * 0.03]], 0.13), 'lacquer', { color: k % 2 ? '#2f93a0' : DRAGON.back, top: 'none', jitter: 0.02 }); }
  // two gold chains from the jaw: the moon that carries the star hangs in them
  horns.forEach((p, i) => { b.add(chain([i ? -10.12 : -11.35, i ? 7.22 : 7.30, -0.28], [p[0], p[1] + 0.10, p[2]], { link: 0.15, r: 0.030 }), 'gold', { color: '#ffd777', top: 'none' }); b.add(ring(0.20, 0.045, 16, 6), 'gold', { at: p, color: '#f2b93c', top: 'none' }); b.add(ball(0.085, 9), 'gold', { at: [p[0], p[1] + 0.02, p[2] + 0.20], color: '#ffd777', top: 'none' }); });
  return [[-9.3, 4.9, -0.1], [-9.25, 6.1, -0.2], [-9.6, 7.1, -0.1], [-11.6, 7.2, -0.3]];
}
/** the tail over the stern: a curl that ends in a leaf */
export function tail(b: Batch): void {
  const p: V3[] = [[H - 1.4, 2.7, 0], [H - 0.2, 3.7, 0], [H + 0.75, 5.0, 0], [H + 0.75, 6.4, 0], [H - 0.15, 7.15, 0.05], [H - 0.95, 6.65, 0.1], [H - 0.75, 5.95, 0.12]]; serpentBody(b, p, (t) => lerp(0.56, 0.13, t), DRAGON, { n: 26, fin: 0.9, up: [0.8, 0.6, 0], from: 0.15, to: 0.8 });
  b.add(leaf([[H - 0.78, 6.05, 0.12], [H - 1.15, 5.65, 0.12], [H - 1.02, 5.0, 0.12], [H - 0.55, 4.55, 0.12], [H - 0.40, 5.2, 0.12], [H - 0.48, 5.7, 0.12]], 0.16), 'lacquer', { color: DRAGON.fin, top: 'snow', topAmount: 0.3 });
}
/** The sail of light: a length of the northern lights bent to a yard. One node that breathes; it is turned so that it faces whoever looks from the camera */
export function sailOfLight(b: Batch, mast: V3, o: { yard: number; top: number; foot: number; turn: number }): void {
  const { yard, top, foot, turn } = o, HH = top - foot, at = (u: number, v: number, off = 0): V3 => { const w = lerp(yard, yard * 1.10, v), x = (u - 0.5) * 2 * w, e = 1 - (2 * u - 1) ** 2, belly = (0.35 + 1.25 * Math.sin(v * Math.PI * 0.86)) * (0.35 + 0.65 * e); return [x, top - HH * v + 0.45 * v * v * e, belly + off]; };
  b.node('sail', mast, turn, (q) => {
    const pale: V3 = [1.35, 1.25, 1.22], mid: V3 = [1, 1, 1], deep: V3 = [0.30, 0.52, 0.80], viol: V3 = [0.95, 0.36, 1.0]; const g: Geo = sheet(54, 14, (u, v) => at(u, v), { thick: 0.05 });
    // folds like the curtain in the sky: broad strips of three tones, violet along the foot
    g.paint((x, y) => { const v = (top - y) / HH, u = x / (yard * 2.2) + 0.5, f = Math.sin(u * 25 + Math.sin(v * 2.4) * 1.1) + 0.45 * Math.sin(u * 11 + 1.3); const c = f > 0.55 ? pale : f > -0.55 ? mid : deep; const k = smooth(0.72, 0.98, v + 0.06 * Math.sin(u * 17)); return [lerp(c[0], viol[0], k), lerp(c[1], viol[1], k), lerp(c[2], viol[2], k)]; }); q.add(g, 'glow.paper', { color: '#58dcb4', bucket: 'solid', top: 'none', jitter: 0 });
    // a white moon with a star in its arms, stitched on
    const C = [0.5, 0.47], R = 0.155, map = (x: number, y: number): V3 => at(C[0] + x * R, C[1] - (y * R * yard * 2.1) / HH, 0.10); const moon: V3[] = []; for (let k = 0; k <= 16; k++) { const a = lerp(-2.45, 2.45, k / 16) + Math.PI; moon.push(map(Math.sin(a) * 1.25, Math.cos(a) * 1.25)); } for (let k = 16; k >= 0; k--) { const a = lerp(-1.95, 1.95, k / 16) + Math.PI; moon.push(map(Math.sin(a) * 0.98, 0.34 + Math.cos(a) * 0.98)); }
    const strip = new Geo(); for (let k = 0; k <= 16; k++) for (const p of [moon[k], moon[33 - k]]) strip.v(...p, 0, 0, 1, ...p); for (let k = 0; k < 16; k++) strip.quad(k * 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); const back = strip.clone().flip(); q.add(strip, 'glow.paper', { color: '#fffbe8', top: 'none', jitter: 0 }); q.add(back, 'glow.paper', { color: '#fffbe8', top: 'none', jitter: 0 });
    const star: V3[] = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r = k % 2 ? 0.20 : k % 4 ? 0.44 : 0.66; star.push(map(Math.sin(a) * r, 0.42 + Math.cos(a) * r)); } q.add(leaf(star, 0.04), 'glow.paper', { color: '#fffbe8', top: 'none', jitter: 0 });
    // bolt rope and sheets
    for (const u of [0, 1]) q.add(tube(Array.from({ length: 9 }, (_, k) => at(u, k / 8)), 0.045, { around: 5 }), 'rope', { color: '#f4ead2', top: 'none' }); q.add(tube(Array.from({ length: 13 }, (_, k) => at(k / 12, 1)), 0.05, { around: 5 }), 'rope', { color: '#f4ead2', top: 'none' });
  }, (n, t) => { n.scale.z = 1 + 0.10 * Math.sin(t * 0.7) + 0.04 * Math.sin(t * 1.9); });
}
/** round shields along the rail, no two neighbours alike */
export function shields(b: Batch, spots: { p: V3; yaw: number }[]): void {
  const two: [string, string][] = [['#1f7486', '#f4ead2'], ['#f4ead2', '#3a66b8'], ['#58dcb4', '#1f7486']]; spots.forEach(({ p, yaw }, i) => b.at(p, [0.06, yaw, 0], () => { const [a, c] = two[i % 3]; for (let k = 0; k < 4; k++) b.add(lathe([[0, 0.02], [0.36, -0.03], [0.36, 0.02], [0.10, 0.09], [0, 0.09]], 5, { bevel: 0, arc: Math.PI / 2, start: (k * Math.PI) / 2 }).rot(Math.PI / 2, 0, 0), 'lacquer', { color: k % 2 ? a : c, top: 'none', jitter: 0.02 }); b.add(ring(0.37, 0.032, 20, 5).rot(Math.PI / 2, 0, 0), 'gold', { color: '#f2b93c', top: 'none' }); b.add(ball(0.105, 9, 0.8).rot(Math.PI / 2, 0, 0), 'gold', { at: [0, 0, 0.09], color: '#ffd777', top: 'none' }); }));
}
/** three rings round a splinter of sky ice: tells the crew which way the lights will go */
export function starCompass(b: Batch, at: V3): void {
  b.at(at, 0, () => { b.add(lathe([[0, 0], [0.42, 0], [0.42, 0.10], [0.20, 0.20], [0.11, 0.40], [0.11, 0.78], [0.20, 0.92], [0, 0.95]], 10), 'wood.varnish', { color: '#6d3f2a', top: 'snow', topAmount: 0.4 }); b.add(tube([[-0.74, 1.62, 0], [-0.60, 1.08, 0], [0, 0.86, 0], [0.60, 1.08, 0], [0.74, 1.62, 0]], 0.05, { around: 6 }), 'gold', { color: '#f2b93c', top: 'none' }); });
  b.node('compass', [at[0], at[1] + 1.66, at[2]], 0, (q) => { q.add(ring(0.66, 0.042, 26, 6), 'gold', { color: '#f2b93c', top: 'none' }); q.add(ring(0.54, 0.036, 24, 6).rot(1.15, 0, 0.2), 'gold', { color: '#ffd777', top: 'none' }); q.add(ring(0.42, 0.032, 22, 6).rot(0.3, 0, 1.25), 'gold', { color: '#f2b93c', top: 'none' }); q.add(loft([{ p: [0, -0.34, 0], w: 0.01, h: 0.01 }, { p: [0, -0.02, 0], w: 0.14, h: 0.14 }, { p: [0, 0.36, 0], w: 0.01, h: 0.01 }], 6, { up: [0, 0, 1], crease: 20 }), 'glow.always', { color: '#9fe8ff', top: 'none' }); }, (o, t) => { o.rotation.set(0.35 * Math.sin(t * 0.21), t * 0.35, 0.3 * Math.sin(t * 0.17 + 1)); });
}
/** braces and sheets: lines that hold the sail */
export const line = (b: Batch, a: V3, c: V3, r = 0.02, sag = 0.06): void => { b.add(rope(a, c, r, sag, { around: 4, seg: 5 }), 'rope', { color: '#d8e4ea', jitter: 0.05, top: 'none' }); };
