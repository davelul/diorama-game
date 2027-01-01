/**
 * The sides of the town that face the sky: closed gables, windows, and on every wall one thing that somebody has hung there (a balcony over the clouds, a bay, a rune banner, ivy, a back door under its own little roof).
 * Runs after everything else, so that nobody's curtains change when a wall gets a window.
 */
import { beam, box, lay, ring, shade, sheet, tube, type Batch, type V2, type V3 } from '@/kit';
import { Geo, ball, extrude } from '@/kit';
import { Rng } from '@/core/rng';
import { CORNER, GATE_W, HOUSES, HX, UPPER, pavement } from './plan';
import { bar, frontDoor, pipe, win, type HouseSpec } from './facade';
import { FOLK, spec } from './town';
import { gasLamp } from './parts';
import { lines } from './runes';
import type { Panes } from './rooms';
import type { Glow } from './glow';

type Rect = [number, number, number, number];
const hits = (a: Rect, b: Rect, m = 0): boolean => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;
interface Wall { w: number; /** height of the wall at a place across */ top: (x: number) => number; frame: string; trim: string; /** how far out the boards come */ out: number; brick?: string; roof: string; R: Rng }

const GREEN = ['#4f8a52', '#3c7350', '#74a35a'], RED = ['#e0506e', '#c83c62', '#ff8a5e'];
/** leaves that lie against a wall (or stand round a pot): each a small folded kite with its tip down */
function leaves(b: Batch, at: V3[], R: Rng, size: number, colors: string[]): void {
  colors.forEach((color, k) => { const g = new Geo(); g.c = []; at.forEach(([x, y, z], i) => { if (i % colors.length !== k) return; const s = size * R.range(0.72, 1.25), a = R.range(-0.7, 0.7), ca = Math.cos(a), sa = Math.sin(a), nx = R.range(-0.45, 0.45), ny = R.range(-0.1, 0.55), l = Math.hypot(nx, ny, 1), t = R.range(0.84, 1.16); const P = (u: number, v: number, d: number): number => { const p = g.v(x + (u * ca - v * sa) * s, y + (u * sa + v * ca) * s, z + d * s, nx / l, ny / l, 1 / l, u, v, 0, 0, 0, 1, 1); g.c!.push(t, t, t); return p; }; const o = P(0, 0.35, 0.05), q = P(0.52, 0.05, 0.22), tip = P(0, -0.72, 0.16), r = P(-0.52, 0.05, 0.22), m = P(0, -0.1, 0.34); g.tri(o, m, q); g.tri(o, r, m); g.tri(m, tip, q); g.tri(m, r, tip); }); if (g.i.length) b.add(g, 'paper', { color, bucket: 'solid', jitter: 0.03 }); });
}
/** a climber: three or four stems from the foot of the wall (or down from the eaves), leaves thick along them, thin at the ends, none over a window */
export function ivy(b: Batch, W: Wall, x0: number, y0: number, h: number, w: number, avoid: Rect[], colors = GREEN, down = false): void {
  const R = W.R, P: V3[] = [], n = Math.max(3, Math.round(w * 2)); for (let i = 0; i < n; i++) { let x = x0 + ((i + 0.5) / n - 0.5) * w * 0.7, y = y0, d = R.range(-0.25, 0.25); const L = h * (1 - 0.62 * Math.abs((i + 0.5) / n - 0.5) * 2) * R.range(0.75, 1.1); const stem: V3[] = []; for (let s = 0; s < L; s += 0.16) { const t = s / L, k = 0.34 * (1 - t * 0.7); if (stem.length < 2 || s % 0.5 < 0.16) stem.push([x, y, 0.03]); for (let q = 0; q < 3 - t * 1.6; q++) { const px = x + R.range(-k, k), py = y + R.range(-0.1, 0.1), e: Rect = [px - 0.07, py - 0.1, px + 0.07, py + 0.1]; if (py < 0.05 || Math.abs(px) > W.w / 2 - 0.06 || py > W.top(px) - 0.12 || avoid.some((a) => hits(a, e))) continue; P.push([px, py, W.out + R.range(0.02, 0.10)]); } d += R.range(-0.35, 0.35) - d * 0.2 - (x - x0) * 0.04; x += d * 0.16; y += down ? -0.16 : 0.16; } if (stem.length > 2 && !down) b.add(tube(stem, (t) => 0.035 - 0.022 * t, { around: 4, smooth: false }), 'wood.old', { color: '#5a4038' }); }
  leaves(b, P, R, 0.22, colors);
}
/** a window set in a wall that has no hole for it: proud of the wall, in a frame of stone */
function light(b: Batch, P: Panes, W: Wall, x: number, y: number, w: number, h: number, o: { arch?: boolean; round?: boolean; lit?: number; panes?: [number, number]; box?: string } = {}): Rect {
  const R = W.R, z = W.out + 0.035; win(b, P, { x, y, w, h, z, dark: true, arch: o.arch, round: o.round, panes: o.panes, tint: R.pick(['#ffb45e', '#ffca7e', '#ff9d62', '#ffe09a', '#ffb45e']), curtain: R.chance(0.7) ? R.pick(['#e6dcc6', '#c98a5a', '#a9423a', '#7a8f6a']) : null, open: R.pick([0.9, 0.7, 0.5]), lit: o.lit ?? (R.chance(0.2) ? 0.06 : R.range(0.75, 1.1)), scene: R.chance(0.35) ? R.pick(['plants', 'reader', 'books', 'cat'] as const) : 'none', sill: 'none', head: 'none', box: false }, { frame: W.frame, trim: W.trim }); if (o.round) return [x - w / 2 - 0.12, y - 0.12, x + w / 2 + 0.12, y + w + 0.12];
  const d = z + 0.1, top = o.arch ? h - w / 2 : h, S = (g: Geo, px: number, py: number): void => { b.add(g, 'stone', { at: [px, py, 0], color: W.trim, jitter: 0.05 }); }; for (const s of [-1, 1]) S(bar(0.12, top + 0.02, d), x + s * (w / 2 + 0.05), y + top / 2); b.add(box(w + 0.44, 0.11, d + 0.12, { bevel: 0.02, skip: ['-z'] }), 'stone', { at: [x, y - 0.06, (d + 0.12) / 2], color: W.trim }); if (!o.arch) b.add(box(w + 0.36, 0.13, d + 0.06, { bevel: 0.02, skip: ['-z'] }), 'stone', { at: [x, y + h + 0.06, (d + 0.06) / 2], color: W.trim }); else b.add(tube(Array.from({ length: 11 }, (_, k): V3 => [x + Math.cos((k / 10) * Math.PI) * (w / 2 + 0.05), y + top + Math.sin((k / 10) * Math.PI) * (w / 2 + 0.05), d * 0.55]), 0.085, { around: 5, smooth: false }), 'stone', { color: W.trim });
  if (o.box) { b.add(box(w + 0.1, 0.2, 0.22, { bevel: 0.02 }), 'wood.paint', { at: [x, y - 0.04, d + 0.16], color: '#2e3b58' }); leaves(b, Array.from({ length: 16 }, (): V3 => [x + R.range(-w / 2, w / 2), y + R.range(0.04, 0.26), d + R.range(0.1, 0.28)]), R, 0.17, [o.box, '#4f8a52', '#6fa35c']); } return [x - w / 2 - 0.2, y - 0.14, x + w / 2 + 0.2, y + h + 0.14];
}
/** tiles on a slope in front of a wall: w wide, comes out `out`, from y down to y - fall */
function awning(b: Batch, W: Wall, x: number, y: number, w: number, out: number, fall: number, color: string): void {
  const L = Math.hypot(out, fall); lay(b, { half: () => w / 2, L, P: (u, v) => [x + u, y - fall + (v / L) * fall, W.out + out - (v / L) * out] }, { cover: 'slate', color, tileW: 0.3, tileL: 0.24 }); b.add(beam([x, y - fall - 0.07, W.out + out - 0.05], [x, y - 0.07, W.out], w - 0.06, 0.06), 'wood.dark', {}); for (const s of [-1, 1]) { b.add(beam([x + s * (w / 2 - 0.12), y - fall - 0.75, W.out + 0.03], [x + s * (w / 2 - 0.12), y - fall - 0.1, W.out + out - 0.12], 0.08, 0.08), 'lacquer', { color: '#33406e' }); b.add(beam([x + s * (w / 2 - 0.12), y - fall - 0.1, W.out], [x + s * (w / 2 - 0.12), y - fall - 0.1, W.out + out - 0.06], 0.08, 0.08), 'lacquer', { color: '#33406e' }); }
}
/** a door nobody uses but the one who lives there */
function door(b: Batch, P: Panes, W: Wall, glow: Glow[] | null, x: number, color: string, hue = 0, y = 0): Rect {
  const w = 0.9, h = 1.8; b.at([x, y, W.out], 0, () => { b.add(box(w + 0.36, h + 0.54, 0.16, { bevel: 0.02, skip: ['-z'] }), 'stone', { at: [0, (h + 0.54) / 2, 0.07], color: shade(W.trim, 0.9) }); b.at([0, 0, 0.27], 0, () => frontDoor(b, P, w, h, color, W.trim, { steps: 2, glass: false })); }); awning(b, W, x, y + 3.15, 1.9, 0.85, 0.5, W.roof); if (glow) gasLamp(b, glow, [x + 0.98, y + 1.75, W.out + 0.04], { wall: true, real: false, power: 0.55, hue }); return [x - 0.95, y, x + 1.3, y + 3.2];
}
/** two boards over nothing, a rail, something green, a tall window to step out of */
function balcony(b: Batch, P: Panes, W: Wall, x: number, y: number, w = 2.1, flower = '#ff8ac4'): Rect {
  const R = W.R, d = 0.85, z = W.out; light(b, P, W, x, y + 0.08, 0.84, 1.75, { panes: [2, 4] }); b.add(box(w, 0.1, d, { bevel: 0.02 }), 'wood.paint', { at: [x, y, z + d / 2], color: shade(W.trim, 0.92) }); b.add(box(w + 0.06, 0.16, 0.07, { bevel: 0.02 }), 'lacquer', { at: [x, y - 0.02, z + d], color: '#33406e' });
  for (const s of [-1, 1]) { const q = x + s * (w / 2 - 0.22); b.add(beam([q, y - 0.72, z + 0.03], [q, y - 0.08, z + d - 0.1], 0.1, 0.1), 'lacquer', { color: '#33406e' }); b.add(beam([q, y - 0.1, z], [q, y - 0.1, z + d], 0.1, 0.1), 'lacquer', { color: '#33406e' }); b.add(beam([x + s * (w / 2 - 0.03), y + 0.86, z], [x + s * (w / 2 - 0.03), y + 0.86, z + d], 0.07, 0.07), 'lacquer', { color: '#c8384a' }); b.add(ball(0.075, 7), 'gold', { at: [x + s * (w / 2 - 0.03), y + 0.96, z + d - 0.02] }); for (let k = 0; k < 2; k++) b.add(beam([x + s * (w / 2 - 0.03), y, z + 0.2 + k * 0.33], [x + s * (w / 2 - 0.03), y + 0.85, z + 0.2 + k * 0.33], 0.045, 0.045), 'lacquer', { color: '#33406e' }); }
  b.add(box(w, 0.07, 0.08, { bevel: 0.02 }), 'lacquer', { at: [x, y + 0.86, z + d - 0.02], color: '#c8384a' }); const n = Math.round(w / 0.24); for (let k = 0; k <= n; k++) b.add(bar(0.045, 0.82, 0.05), 'lacquer', { at: [x + (k / n - 0.5) * (w - 0.06), y + 0.45, z + d - 0.04], color: '#33406e' });
  const P2: V3[] = []; for (let k = 0; k < 42; k++) P2.push([x + R.range(-w / 2 + 0.08, w / 2 - 0.08), y + 0.9 + R.range(-0.5, 0.12) * R.next(), z + d + R.range(0.0, 0.12)]); leaves(b, P2, R, 0.19, [flower, '#4f8a52', '#6fa35c']); return [x - w / 2, y - 0.72, x + w / 2, y + 1.95];
}
/** a bay of wood with its own roof */
function bay(b: Batch, P: Panes, W: Wall, x: number, y: number, color: string): Rect {
  const w = 1.5, h = 1.72, d = 0.62, z = W.out; b.add(box(w, h + 0.1, d, { bevel: 0.03, skip: ['-z'] }), 'wood.paint', { at: [x, y + h / 2, z + d / 2], color }); b.add(box(w + 0.16, 0.12, d + 0.1, { bevel: 0.03 }), 'stone', { at: [x, y - 0.04, z + d / 2], color: W.trim }); b.add(box(w + 0.16, 0.12, d + 0.1, { bevel: 0.03 }), 'stone', { at: [x, y + h + 0.04, z + d / 2], color: W.trim }); for (const s of [-1, 1]) b.add(beam([x + s * 0.5, y - 0.75, z + 0.02], [x + s * 0.5, y - 0.08, z + d - 0.06], 0.13, 0.13), 'stone', { color: W.trim });
  const q = { ...W, out: 0.0 }; b.at([x, y, z + d], 0, () => { for (const s of [-1, 1]) light(b, P, q, s * 0.34, 0.5, 0.5, 1.0, { panes: [1, 3] }); b.add(bar(w - 0.16, 0.28, 0.035), 'wood.paint', { at: [0, 0.22, 0], color: shade(color, 1.25) }); }); for (const s of [-1, 1]) b.at([x + (s * w) / 2, y, z + d / 2], s * Math.PI / 2, () => light(b, P, q, 0, 0.5, 0.3, 1.0, { panes: [1, 3] })); awning(b, W, x, y + h + 0.62, w + 0.34, d + 0.24, 0.5, W.roof); return [x - w / 2 - 0.1, y - 0.75, x + w / 2 + 0.1, y + h + 0.7];
}
/** silk with one large sign of the star script worked into it in gold, hung from a pole */
function banner(b: Batch, W: Wall, x: number, top: number, sign: number, color: string, h = 2.7, w = 0.92): Rect {
  const z = W.out + 0.2, f = (u: number, v: number): V3 => [x + (u - 0.5) * w, top - 0.08 - v * (h - (v > 0.99 ? 0.34 * (1 - Math.abs(u * 2 - 1)) : 0)), z + 0.05 * Math.sin(u * 7 + v * 3) * (0.3 + v)]; b.add(sheet(6, 10, f).flip(), 'silk', { color, bucket: 'solid' }); for (const e of [0.05, 0.95]) b.add(tube(Array.from({ length: 7 }, (_, k) => { const p = f(e, (k / 6) * 0.96); return [p[0], p[1], p[2] + 0.02] as V3; }), 0.022, { around: 4, smooth: false }), 'gold');
  for (const s of [-1, 1]) b.add(beam([x + s * (w / 2 - 0.06), top + 0.02, W.out - 0.02], [x + s * (w / 2 - 0.06), top + 0.02, z + 0.02], 0.05, 0.05), 'lacquer', { color: '#33406e' }); b.add(tube([[x - w / 2 - 0.14, top, z], [x + w / 2 + 0.14, top, z]], 0.04, { around: 6, smooth: false }), 'brass'); for (const s of [-1, 1]) b.add(ball(0.08, 7), 'gold', { at: [x + s * (w / 2 + 0.16), top, z] });
  for (const l of lines(sign)) b.add(tube(l.map(([u, v]): V3 => [x + u * w * 0.62, top - h * 0.38 + v * w * 0.62, z + 0.075]), 0.032, { around: 4, smooth: false }), 'gold'); b.add(ring(w * 0.4, 0.02, 20, 4).rot(Math.PI / 2, 0, 0), 'gold', { at: [x, top - h * 0.38, z + 0.06] }); b.add(ball(0.06, 6, 1.4), 'gold', { at: [x, top - h * 0.78, z + 0.07] }); return [x - w / 2 - 0.15, top - h, x + w / 2 + 0.15, top + 0.12];
}

type Thing = ['door', number, number?] | ['balcony', number, number, string?] | ['bay', number, number, string?] | ['banner', number, number, string, number?] | ['ivy', number, number, number, 'red'?] | ['hang', number, number, number, 'red'?] | ['pipe', number];
/** what hangs on the back of each house: kind, place across, then floor (balcony, bay), sign and colour (banner), or height and width (ivy; `hang` comes down from the eaves) */
const BACK: Record<string, { cols?: number; things: Thing[] }> = {
  attic: { things: [['balcony', 1.0, 1, '#ffd25a'], ['pipe', -1]] }, tailor: { things: [['door', -0.85, 1], ['banner', 1.0, 3, '#3a2f7c'], ['pipe', 1]] }, sisters: { cols: 3, things: [['ivy', -1.3, 5.6, 2.4, 'red'], ['balcony', 1.15, 1]] },
  violin: { things: [['bay', -0.8, 1, '#3f7f86'], ['hang', 1.6, 2.6, 1.0]] }, captain: { cols: 3, things: [['door', 1.3, 2], ['banner', -1.2, 7, '#b8344e', 5.9], ['pipe', -1]] }, student: { things: [['balcony', 0.5, 2, '#ffd25a'], ['ivy', -1.3, 4.2, 1.5]] },
  doctor: { cols: 3, things: [['bay', 0, 1, '#466aa0'], ['pipe', 1], ['ivy', 1.9, 4.4, 1.3, 'red']] }, hall: { cols: 3, things: [['banner', -1.05, 2, '#2f6f8c', 7.6], ['banner', 1.05, 5, '#2f6f8c', 7.6], ['door', 0, 0]] }, widow: { things: [['balcony', -0.6, 2, '#ff8ac4'], ['ivy', 1.5, 6.4, 1.5]] }, pharm: { things: [['bay', 0.9, 1, '#3c8a70'], ['pipe', -1], ['hang', -1.5, 2.4, 1.4, 'red']] },
  w1: { things: [['ivy', -1.5, 2.7, 1.3, 'red'], ['pipe', 1]] }, w2: { things: [['banner', 0, 4, '#c8384a', 2.95], ['pipe', -1]] }, w3: { things: [['ivy', 1.4, 3.4, 1.6]] }, w4: { things: [['banner', 0, 8, '#3a2f7c', 4.1], ['pipe', 1]] }, w5: { things: [['bay', -0.85, 1, '#466aa0'], ['ivy', 1.6, 3.0, 1.1, 'red']] },
  e1: { things: [['balcony', 0.6, 2, '#ff8ac4'], ['pipe', -1]] }, e2: { things: [['banner', 0, 1, '#2f6f8c', 6.2], ['hang', 1.6, 2, 1]] }, e3: { things: [['bay', -0.7, 1, '#8a4a5c'], ['ivy', 1.4, 4.6, 1.5]] }, e4: { things: [['balcony', 0, 1, '#ffd25a']] }, e5: { things: [['ivy', -1.2, 4.4, 2.0, 'red'], ['pipe', 1]] },
  smoke: { things: [['door', 1.2, 0], ['hang', -1.9, 1.5, 1.2, 'red']] }, s1: { things: [['ivy', -1.0, 2.2, 1.2, 'red']] }, s2: { things: [['banner', 0.75, 6, '#b8344e', 2.25, ]] }, s3: { things: [['ivy', 1.0, 2.2, 1.4]] },
};
/** which sides can be seen: -1 left, 1 right of somebody who stands at the front door */
const SIDES: Record<string, { s: number; ivy?: [number, number, 'red'?]; banner?: [number, string] }[]> = {
  attic: [{ s: -1, ivy: [0.9, 5.2, 'red'] }], doctor: [{ s: 1, banner: [4, '#3a2f7c'] }], hall: [{ s: -1, banner: [2, '#2f6f8c'] }], pharm: [{ s: 1, ivy: [-1.0, 5.6] }], w1: [{ s: -1, ivy: [0.8, 2.6] }], w5: [{ s: 1, ivy: [1.1, 3.0] }], e1: [{ s: -1, banner: [6, '#c8384a'] }], e5: [{ s: 1, ivy: [0.7, 3.8] }], smoke: [{ s: -1 }, { s: 1, ivy: [-1.5, 2.3, 'red'] }], s1: [{ s: -1 }, { s: 1 }], s2: [{ s: -1 }, { s: 1 }], s3: [{ s: -1, ivy: [-0.6, 1.9] }, { s: 1 }],
};

/** boards across a wall, as on the front */
function boards(b: Batch, s: HouseSpec, w: number, top: (x: number) => number, peak: number, R: Rng): void { for (let k = 0; k < Math.round(peak / 0.24); k++) { const y = (k + 0.5) * 0.24; let hw = w / 2; while (hw > 0.1 && top(hw - 0.05) < y) hw -= 0.06; if (hw > 0.12) b.add(box(hw * 2, 0.25, 0.035, { bevel: 0.01, skip: ['-z', 'x', '-x'] }), 'wood.paint', { at: [0, y, 0.02], rot: [-0.07, 0, 0], color: R.chance(0.5) ? s.color : shade(s.color, 0.88), jitter: 0.05 }); } for (const x of [-1, 1]) b.add(box(0.15, top(w / 2 - 0.02), 0.1, { bevel: 0.015, skip: ['-z'] }), 'wood.paint.new', { at: [x * (w / 2 - 0.07), top(w / 2 - 0.02) / 2, 0.03], color: s.trim }); }

function back(b: Batch, P: Panes, glow: Glow[], id: string, s: HouseSpec): void {
  const R = new Rng('behind-' + id), w2 = s.w / 2, eave = s.gable === 'eave', clap = s.wall === 'clap', surf = s.wall === 'brick' ? 'wall.brick' : s.wall === 'plaster' ? 'plaster' : 'wood.paint', c = shade(s.color, 0.92), lo = (x: number): number => (eave ? s.h : s.h + (s.roof - 0.1) * Math.max(0, 1 - Math.abs(x) / w2)), W: Wall = { w: s.w, top: lo, frame: s.frame, trim: s.trim, out: clap ? 0.05 : 0, roof: s.cover === 'tile' ? '#a8503c' : s.roofColor, R }, tri = (half: number, h: number): V2[] => [[-half, -0.08], [half, -0.08], [0, h]];
  // the gables: brick or plaster up under the tiles, so that no sky looks out of an attic
  if (eave) for (const x of [-1, 1]) b.add(extrude(tri(s.d / 2 - 0.06, s.roof - 0.12), 0.16, { bevel: 0.01 }), surf, { at: [x * (w2 - 0.09), s.h, -s.d / 2], rot: (x * Math.PI) / 2, color: shade(s.color, 0.95), jitter: 0.02 });
  b.at([0, 0, -s.d + 0.02], Math.PI, () => {
    if (!eave) { b.add(extrude(tri(w2 - 0.04, s.roof - 0.06), 0.2, { bevel: 0.01 }), surf, { at: [0, s.h, -0.1], color: c, jitter: 0.02 }); if (s.gable !== 'plain') for (const q of [-1, 1]) b.add(beam([q * (w2 + 0.1), s.h - 0.04, -0.06], [0, s.h + s.roof + 0.09, -0.06], 0.3, 0.13, { bevel: 0.025 }), 'stone', { color: s.trim, jitter: 0.04 }); } else b.add(box(s.w, 0.14, 0.2, { bevel: 0.03 }), 'stone', { at: [0, s.h - 0.06, 0.06], color: s.trim });
    if (clap) boards(b, s, s.w, lo, s.h + (eave ? 0 : s.roof), R); b.add(box(s.w, (s.base ?? 0.5) + 0.1, 0.1, { bevel: 0.02, skip: ['-z'] }), 'granite', { at: [0, (s.base ?? 0.5) / 2, 0.03 + W.out * 0.6], color: '#7b7c90', jitter: 0.06 });
    for (const y of s.bands ?? []) { b.add(box(s.w, 0.1, 0.1, { bevel: 0.022, skip: ['-z'] }), 'stone', { at: [0, y, 0.03], color: s.trim }); b.add(box(s.w + 0.02, 0.045, 0.16, { bevel: 0.015, skip: ['-z'] }), 'stone', { at: [0, y + 0.07, 0.05], color: s.trim }); }
    if (s.quoins) for (const q of [-1, 1]) for (let y = 0.75, k = 0; y < s.h - 0.2; y += 0.34, k++) b.add(bar(k % 2 ? 0.28 : 0.42, 0.31, 0.045), 'stone', { at: [q * (w2 - (k % 2 ? 0.14 : 0.21)), y, 0], color: s.trim, jitter: 0.05 });
    const rows = [...new Set(s.windows.filter((q) => q.y < s.h - 0.4).map((q) => Math.round(q.y * 100) / 100))].sort((p, q) => p - q), hs = rows.map((y) => Math.min(1.22, s.windows.find((q) => Math.abs(q.y - y) < 0.02)!.h)), B = BACK[id], full: Rect[] = []; const put = (t: Thing): void => {
      if (t[0] === 'door') full.push(door(b, P, W, glow, t[1], s.door?.color ?? '#7f2c24', t[2] ?? 0)); else if (t[0] === 'balcony') full.push(balcony(b, P, W, t[1], rows[Math.min(t[2], rows.length - 1)] - 0.42, Math.min(2.1, s.w * 0.5), t[3])); else if (t[0] === 'bay') full.push(bay(b, P, W, t[1], rows[Math.min(t[2], rows.length - 1)] - 0.35, t[3] ?? '#466aa0')); else if (t[0] === 'banner') { const top = t[4] ?? s.h - 0.5; full.push(banner(b, W, t[1], top, t[2], t[3], Math.min(2.9, top - 0.7), top < 3 ? 0.7 : 0.92)); } else if (t[0] === 'pipe') pipe(b, t[1] * (w2 - 0.14), s.h - 0.2, W.out + 0.1); };
    for (const t of B.things) put(t); const cols = B.cols ?? 2; rows.forEach((y, k) => { for (let q = 0; q < cols; q++) { const x = ((q + 0.5) / cols - 0.5) * (s.w - 0.5), w = cols === 3 ? 0.66 : 0.76, r: Rect = [x - w / 2 - 0.16, y - 0.1, x + w / 2 + 0.16, y + hs[k] + 0.1]; if (full.some((f) => hits(f, r, 0.04))) continue; full.push(light(b, P, W, x, y, w, hs[k], { box: R.chance(0.22) && k ? R.pick(['#ffd25a', '#ff8ac4', '#e0506e']) : undefined })); } });
    if (!eave && s.roof > 1.7) full.push(light(b, P, W, 0, s.h + 0.28, 0.6, Math.min(0.95, s.roof * 0.38), s.gable === 'bell' ? { round: true } : { arch: true })); else if (!eave) light(b, P, W, 0, s.h + 0.16, 0.42, 0.42, { round: true });
    for (const t of B.things) if (t[0] === 'ivy') ivy(b, W, t[1], 0.1, t[2], t[3], full, t[4] ? RED : GREEN); else if (t[0] === 'hang') ivy(b, W, t[1], s.h - 0.15, t[2], t[3], full, t[4] ? RED : GREEN, true);
  });
  for (const e of SIDES[id] ?? []) b.at([e.s * w2, 0, -s.d / 2 - 0.02], (e.s * Math.PI) / 2, () => {
    const D = s.d - 0.1, top = (x: number): number => (eave ? s.h + (s.roof - 0.15) * Math.max(0, 1 - Math.abs(x) / (s.d / 2)) : s.h), V: Wall = { ...W, w: D, top }, full: Rect[] = []; if (clap) boards(b, s, D, top, s.h + (eave ? s.roof - 0.15 : 0), R); b.add(box(D, (s.base ?? 0.5) + 0.1, 0.1, { bevel: 0.02, skip: ['-z'] }), 'granite', { at: [0, (s.base ?? 0.5) / 2, 0.03 + W.out * 0.6], color: '#7b7c90', jitter: 0.06 }); for (const y of s.bands ?? []) { b.add(box(D, 0.1, 0.1, { bevel: 0.022, skip: ['-z'] }), 'stone', { at: [0, y, 0.03], color: s.trim }); b.add(box(D + 0.02, 0.045, 0.16, { bevel: 0.015, skip: ['-z'] }), 'stone', { at: [0, y + 0.07, 0.05], color: s.trim }); }
    if (e.banner) full.push(banner(b, V, D > 3.5 ? 0.9 : 0.55, s.h - 0.7, e.banner[0], e.banner[1], 3.1, 0.9)); const rows = [...new Set(s.windows.filter((q) => q.y < s.h - 0.4).map((q) => Math.round(q.y * 100) / 100))], n = D > 3.5 ? 2 : 1, w = D < 2.6 ? 0.66 : 0.74; for (const y of rows) for (let q = 0; q < n; q++) { const h = Math.min(1.2, s.h - y - 0.3), x = n === 2 ? (q - 0.5) * D * 0.46 : e.banner ? -0.55 : 0, r: Rect = [x - w / 2, y, x + w / 2, y + h]; if (!full.some((f) => hits(f, r, 0.1))) full.push(light(b, P, V, x, y, w, h)); } if (eave && s.roof > 1.9) full.push(light(b, P, V, 0, s.h + 0.25, 0.52, 0.52, { round: true }));
    if (e.ivy) ivy(b, V, e.ivy[0], 0.1, e.ivy[1], D > 3 ? 1.9 : 1.2, full, e.ivy[2] ? RED : GREEN);
  });
}

/** the long blue corner house: eleven metres of wall toward the upper street */
function cornerBack(b: Batch, P: Panes, glow: Glow[]): void {
  const R = new Rng('behind-corner'), hw = CORNER.w / 2, W: Wall = { w: CORNER.w, top: () => CORNER.h, frame: '#ece4d0', trim: '#efe4cc', out: 0, roof: '#3f6fae', R };
  b.at([CORNER.x, 0, CORNER.z - CORNER.d / 2], Math.PI, () => { b.add(box(CORNER.w + 0.06, 0.56, 0.12, { bevel: 0.03, skip: ['-z'] }), 'granite', { at: [0, 0.27, 0.03], color: '#7b7c90' }); b.add(box(CORNER.w + 0.1, 0.12, 0.14, { bevel: 0.03, skip: ['-z'] }), 'stone', { at: [0, 3.01, 0.05], color: W.trim }); b.add(box(CORNER.w + 0.16, 0.05, 0.22, { bevel: 0.018, skip: ['-z'] }), 'stone', { at: [0, 3.095, 0.08], color: W.trim });
    const full: Rect[] = [door(b, P, W, glow, -1.0, '#7a3a8c', 2), banner(b, W, 2.15, 4.55, 7, '#b8344e', 3.2, 1.0)]; for (const x of [-4.3, -2.75, 0.55, 3.7]) for (const [y, h] of [[0.85, 1.3], [3.37, 1.22]]) { const r: Rect = [x - 0.55, y - 0.1, x + 0.55, y + h + 0.1]; if (!full.some((f) => hits(f, r))) full.push(light(b, P, W, x, y, 0.8, h, { box: y > 3 && R.chance(0.6) ? R.pick(['#ffd25a', '#ff8ac4']) : undefined })); } full.push(light(b, P, W, -1.0, 3.5, 0.8, 1.1)); ivy(b, W, 4.7, 0.1, 4.7, 1.9, full, RED); pipe(b, -hw + 0.2, CORNER.h - 0.2, 0.1); });
  b.at([CORNER.x - hw, 0, CORNER.z], -Math.PI / 2, () => { const V = { ...W, w: CORNER.d }; for (const x of [-1.9, -0.3]) light(b, P, V, x, 3.37, 0.78, 1.22); ivy(b, V, -2.7, 0.1, 3.0, 1.1, [], GREEN); });
}

/** two walls of plain stone that only the sky sees: the old town wall gets buttresses, a pair of lit windows for the watch and the banners of the quarter; the cellar house a window and a climber */
function stones(b: Batch, P: Panes, glow: Glow[]): void {
  const z0 = GATE_W.z + GATE_W.hz, z1 = -7.4, L = z1 - z0, W: Wall = { w: L, top: () => 3.4, frame: '#ece4d0', trim: '#b6b3ad', out: 0, roof: '#3f6fae', R: new Rng('behind-wall') };
  b.at([-HX + 0.03, UPPER - 0.1, (z0 + z1) / 2], -Math.PI / 2, () => {
    b.add(box(L + 0.06, 0.62, 0.2, { bevel: 0.05, skip: ['-z'] }), 'granite', { at: [0, 0.1, 0.06], color: '#6c7290', jitter: 0.04 });
    for (const x of [-1.5, 1.5]) { b.add(box(0.72, 2.1, 0.62, { bevel: 0.05, skip: ['-z'] }), 'granite', { at: [x, 1.05, 0.28], color: '#8c92ac', jitter: 0.05 }); b.add(box(0.56, 1.3, 0.36, { bevel: 0.05, skip: ['-z'] }), 'granite', { at: [x, 2.7, 0.15], color: '#8c92ac', jitter: 0.05 }); b.add(box(0.82, 0.13, 0.52, { bevel: 0.03 }), 'limestone', { at: [x, 2.2, 0.42], rot: [0.62, 0, 0], color: '#c2c0c4' }); b.add(box(0.66, 0.12, 0.46, { bevel: 0.03 }), 'limestone', { at: [x, 3.34, 0.2], rot: [0.5, 0, 0], color: '#c2c0c4' }); gasLamp(b, glow, [x, 1.5, 0.6], { wall: true, power: 0.5, real: false, hue: 2 }); }
    const full: Rect[] = [banner(b, W, -3.05, 3.2, 1, '#b8344e', 2.75, 1.15), banner(b, W, 3.05, 3.2, 5, '#3a2f7c', 2.75, 1.15)]; for (const x of [-0.45, 0.45]) full.push(light(b, P, W, x, 0.95, 0.56, 1.6, { arch: true, lit: 1, panes: [2, 4] })); ivy(b, W, 4.15, 3.45, 2.5, 1.0, full, GREEN, true); ivy(b, W, -4.2, 0.1, 3.0, 1.0, full, RED);
  });
  const C: Wall = { ...W, w: 3.3, top: () => 2.4, trim: '#b9b8b4', out: 0.05, R: new Rng('behind-cellar') }; b.at([-27.5, 0, 20.5], 0.05, () => b.at([-1.98, 0, -1.7], -Math.PI / 2, () => { const full = [light(b, P, C, -0.35, 0.7, 0.8, 1.0, { lit: 0.9, box: '#ff8ac4' })]; ivy(b, C, 0.95, 0.1, 2.2, 1.0, full, RED); }));
}

export function behind(b: Batch, P: Panes, glow: Glow[]): void {
  for (const h of HOUSES) { const f = FOLK[h.id]; if (!f || !BACK[h.id]) continue; const c = Math.cos(h.rot), s = Math.sin(h.rot), fx = h.x + (s * h.d) / 2, fz = h.z + (c * h.d) / 2; b.at([fx, pavement(fx, fz), fz], h.rot, () => back(b, P, glow, h.id, spec(h, f))); }
  cornerBack(b, P, glow); stones(b, P, glow);
}
