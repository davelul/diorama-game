/** The lie of the desk: where everything stands and how high it is. Pure data, shared by def.ts (gameplay) and the art. 1 unit ≈ 16 mm: the slab is a real 96 × 83 cm desk top. */
import { clamp, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { pathPlot } from '../helpers';
import type { Bounds, Collider, PathDef, PlotDef } from '../types';

export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 2.2 };
export const LAMP = { x: 14.6, z: -14.6, y: 7.4 };

/** an oriented box on the desk; h = height of its top */
export interface Slab { x: number; z: number; rot: number; hx: number; hz: number; h: number }
/** a straight strip from a to b, climbing from ha to hb */
export interface Strip { a: P2; b: P2; ha: number; hb: number; w: number }

export const MAT: Slab = { x: 1.2, z: 2.6, rot: 0.035, hx: 22.4, hz: 16.6, h: 0.2 };
/** Open atlas: local x across both pages, local z down the page */
export const ATLAS: Slab = { x: -16.0, z: -15.6, rot: -0.045, hx: 11, hz: 7.7, h: 2 };
/** the stack: two novels, the upper one is walked on */
export const STACK_LOW: Slab = { x: -17.9, z: 8.5, rot: 0.05, hx: 5.0, hz: 7.0, h: 1.75 };
export const STACK: Slab = { x: -17.9, z: 7.7, rot: 0.02, hx: 4.5, hz: 6.5, h: 3.15 };
/** the slim volume after the bridge */
export const SLIM: Slab = { x: -4.3, z: 0.4, rot: -0.12, hx: 3.5, hz: 4.7, h: 2.25 };
/** cloth-bound notebook inside the last loop, with a rubber wedge as its stair */
export const NOTE: Slab = { x: 16.2, z: -1.35, rot: 0.06, hx: 3.5, hz: 2.35, h: 1.45 };

export const RAMP_IN: Strip = { a: [-27.35, -2.55], b: [-21.7, 7.7], ha: 0.06, hb: 3.3, w: 2.9 };
export const BRIDGE: Strip = { a: [-14.9, 5.35], b: [-6.5, 2.05], ha: 3.32, hb: 2.44, w: 2.9 };
export const RAMP_OUT: Strip = { a: [-2.2, 0.55], b: [4.6, 1.15], ha: 2.42, hb: 0.28, w: 2.9 };
export const WEDGE: Strip = { a: [9.1, -1.0], b: [13.0, -1.25], ha: 0.2, hb: 1.46, w: 2.6 };

/** low round things one simply walks over: pencils, a brush handle. [ax, az, bx, bz, radius] */
export const RODS: [number, number, number, number, number][] = [
  [9.6, 24.7, 20.0, 23.3, 0.28], [-9.3, 24.4, -19.6, 23.9, 0.28],
];

const X: P2 = [7.8, 2.9];
const LAST: P2[] = [X, [12.8, 4.5], [18.6, 4.6], [22.2, 0.6], [21.2, -5.2], [16.4, -7.4], [10.4, -7.2], [6.9, -11.4], [8.0, -16.0], [12.1, -15.6]];
const lerpP = (s: Strip, t: number): P2 => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
export const CROSSING = { x: X[0], z: X[1], r: 4.4 };

/** Six ways in, and all of them were on the desk already: a row of books with a door, a matchbox nobody lives in any more, a paper theatre that folds out of the atlas; a jar of cobalt, one mitten (left), and the case the hawkmoth got out of. */
export const MATCHBOX = { x: 26.1, z: 9.5, rot: -0.92, w: 2.9, h: 2.1 };
export const THEATRE = { u: -5.5, v: -3.9 };
export const JAR = { x: -28.15, z: -19.4, rot: 0.2, y: 1.12, w: 1.7, h: 1.7 };
export const MITTEN = { x: -26.2, z: 18.4, rot: 0.98, y: 0.98, w: 1.8, h: 1.35 };
export const CASE = { x: 26.5, z: 1.75, rot: -0.07, y: 1.02, w: 1.7, h: 1.45 };
/** the first units of a route: straight out of the opening */
const from = (g: { x: number; z: number; rot: number }, out = 1): P2[] => { const s = Math.sin(g.rot), c = Math.cos(g.rot); return [[g.x - 3 * s, g.z - 3 * c], [g.x, g.z], [g.x + out * s, g.z + out * c]]; };
const BOOKS = { x: -27.95, z: -3.65, rot: Math.atan2(RAMP_IN.b[0] - RAMP_IN.a[0], RAMP_IN.b[1] - RAMP_IN.a[1]) };
const onPage = (u: number, v: number): P2 => { const c = Math.cos(ATLAS.rot), n = Math.sin(ATLAS.rot); return [ATLAS.x + u * c + v * n, ATLAS.z - u * n + v * c]; };

export const paths: PathDef[] = [
  // out of the bookcase, up the folding rule, over the stack, across the steel ruler
  { width: 3, gate: { s: 3, style: 'book', w: 2.9, h: 2.4 }, pts: [...from(BOOKS), lerpP(RAMP_IN, 0.3), lerpP(RAMP_IN, 0.65), lerpP(RAMP_IN, 1), [-19.7, 9.5], [-17.0, 8.4], lerpP(BRIDGE, 0), lerpP(BRIDGE, 0.33), lerpP(BRIDGE, 0.67), lerpP(BRIDGE, 1), [-4.4, 1.05], lerpP(RAMP_OUT, 0), lerpP(RAMP_OUT, 0.5), lerpP(RAMP_OUT, 0.92), ...LAST] },
  // out of the matchbox and along the tailor's tape
  { width: 3, gate: { s: 3, style: 'crate', w: MATCHBOX.w, h: MATCHBOX.h }, pts: [...from(MATCHBOX), [22.2, 13.2], [15.8, 16.4], [8.6, 16.3], [1.0, 18.2], [-5.4, 16.4], [-5.0, 11.4], [0.6, 8.9], [4.4, 5.2], ...LAST] },
  // out of the paper theatre and across the open atlas
  { width: 3, gate: { s: 3, style: 'culvert', w: 2.9, h: 2.4 }, pts: [onPage(THEATRE.u, THEATRE.v - 3), onPage(THEATRE.u, THEATRE.v), onPage(THEATRE.u, THEATRE.v + 1), onPage(-4.6, 0.6), onPage(-0.4, 2.3), onPage(5.2, 2.3), onPage(10.9, 2.6), [0.2, -11.0], [2.4, -6.4], [4.6, -1.0], ...LAST] },
];
export const airPaths: PathDef[] = [
  { width: 4, gate: { s: 3, style: 'vent', w: JAR.w, h: JAR.h, y: JAR.y }, pts: [...from(JAR), [-24.8, -13], [-15.6, -9.4], [-5.6, -4.2], [4, 2.4], [12.4, 3], [18, -4], [LAMP.x, LAMP.z]] },     // blue feet, over the atlas
  { width: 4, gate: { s: 3, style: 'hollow', w: MITTEN.w, h: MITTEN.h, y: MITTEN.y }, pts: [...from(MITTEN), [-19.4, 20.2], [-11.4, 15.6], [-3.6, 9], [5, 4], [11, -4], [LAMP.x, LAMP.z]] },   // wool, over the front of the stack
  { width: 4, gate: { s: 3, style: 'nest', w: CASE.w, h: CASE.h, y: CASE.y }, pts: [...from(CASE), [24.6, 6.6], [18.6, 10.6], [10.6, 9.6], [5.2, 3.6], [7.6, -4.4], [LAMP.x, LAMP.z]] },         // number 88, back for the lamp
];

export const plots: PlotDef[] = [
  // the stack and the canyon (ruler road)
  { x: -26.2, z: 8.6, kind: 'std' }, { x: -17.4, z: 12.3, kind: 'std', bonus: 'high' }, { x: -18.6, z: 3.6, kind: 'std', bonus: 'high' }, { x: -10.2, z: -0.8, kind: 'std' },
  // the atlas (book road)
  { x: -10.4, z: -18.2, kind: 'std', bonus: 'high' }, { x: -2.0, z: -16.3, kind: 'std' }, { x: 3.6, z: -12.4, kind: 'std' }, { x: -2.9, z: -7.6, kind: 'std' },
  // the spools (tape road)
  { x: -0.8, z: 13.7, kind: 'std' }, { x: -9.6, z: 13.2, kind: 'std' }, { x: 8.6, z: 20.6, kind: 'std' }, { x: 8.4, z: 12.2, kind: 'std' }, { x: -2.6, z: 22.0, kind: 'std' },
  // around the last loop
  { x: 15.6, z: -1.3, kind: 'std', bonus: 'high' }, { x: 18.0, z: 9.0, kind: 'std' }, { x: 6.7, z: -4.2, kind: 'std' }, { x: 12.0, z: -11.2, kind: 'std' },
];
const lines = paths.map((p) => new Path(p.pts, p.width));
/** arc length of road `i` where it passes (x, z) */
export const along = (i: number, x: number, z: number): number => lines[i].nearest(x, z).s;
plots.push(...([[0, -10.7, 3.7], [1, -2.6, 10.3], [2, 1.5, -8.4], [1, 14, -7.3]] as const).map(([i, x, z]) => pathPlot(paths, i, along(i, x, z))));
/** the last stretch, from beyond the crossing to the brass end: what a tug at the tape shakes */
export const LAST_STRETCH = { path: 1, from: along(1, X[0], X[1]) + 6, to: lines[1].length + 1 };

/** big still things: heroes walk round them */
export const PROPS = {
  lampBase: { x: 24.4, z: -20.4, r: 3.9 }, house: { x: LAMP.x, z: LAMP.z, r: 1.9 },
  mug: { x: 2.9, z: -22.6, r: 2.6 }, saucer: { x: 25.1, z: 20.7, r: 4.1 }, candle: { x: -2.6, z: -22.7, r: 1.8 },
  drawer: { x: CASE.x - Math.sin(CASE.rot) * 6.15, z: CASE.z - Math.cos(CASE.rot) * 6.15, rot: CASE.rot, hx: 2.3, hz: 6.1 },
  glue: { a: [8.7, 6.4] as P2, b: [14.4, 13.0] as P2 },
  /** laid down on their front, below the road over the atlas: standing up they hid whoever walked behind them */
  glasses: { x: -10.2, z: -9.95, rot: -0.06, hx: 3.0, hz: 1.4 },
  /** thimble, eraser, sharpener */
  small: [[-6.0, 21.4, 0.65], [-27.6, 4.2, 0.85], [21.0, 24.2, 0.75]] as [number, number, number][],
  pigment: { x: JAR.x - Math.sin(JAR.rot) * 1.6, z: JAR.z - Math.cos(JAR.rot) * 1.6, r: 1.25 }, letter: { x: -23.4, z: 20.6 },
  jars: [{ x: 7.0, z: -23.2, r: 1.2 }, { x: 9.8, z: -24.0, r: 1.2 }, { x: 12.6, z: -23.2, r: 1.2 }, { x: 15.4, z: -24.0, r: 1.2 }, { x: 21.6, z: 8.6, r: 1.15 }] as { x: number; z: number; r: number }[],
  spools: [{ x: -13.2, z: 19.8, r: 1.2 }, { x: -16.0, z: 21.4, r: 1.2 }, { x: -12.2, z: 22.7, r: 1.2 }, { x: 3.4, z: 13.2, r: 1.15 }, { x: 16.6, z: 20.4, r: 1.2 }, { x: 5.0, z: 23.4, r: 1.15 }] as { x: number; z: number; r: number }[],
};
export const SPAWN = { x: 3.2, z: -1.2 };

// ------------------------------------------------------------------ heights
/** world → local of a slab (same convention as rotation.y) */
export const local = (s: { x: number; z: number; rot: number }, x: number, z: number): P2 => { const c = Math.cos(s.rot), n = Math.sin(s.rot), dx = x - s.x, dz = z - s.z; return [dx * c - dz * n, dx * n + dz * c]; };
export const world = (s: { x: number; z: number; rot: number }, u: number, v: number): P2 => { const c = Math.cos(s.rot), n = Math.sin(s.rot); return [s.x + u * c + v * n, s.z - u * n + v * c]; };
/** the same strip seen as a slab: local x runs from a to b */
export const stripBox = (s: Strip): Slab => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1]; return { x: (s.a[0] + s.b[0]) / 2, z: (s.a[1] + s.b[1]) / 2, rot: Math.atan2(-dz, dx), hx: Math.hypot(dx, dz) / 2, hz: s.w / 2, h: Math.max(s.ha, s.hb) }; };

/** Page surface of the open atlas over local u (-11..11): fanned fore-edge, plateau, roll into the gutter. The left half is a little thinner: it is open at plate XII of XX. */
export function pageY(u: number): number {
  const a = Math.abs(u), top = u < 0 ? 1.75 : 2.05; const edge = u < 0 ? 0.32 : 0.36;
  const fan = smooth(11.0, 7.7, a), hump = 1 + 0.09 * smooth(7.4, 3.4, a) - 0.44 * smooth(2.7, 0, a);
  return edge * smooth(11.05, 10.95, a) + (top * hump - edge) * fan;
}
const onSlab = (s: Slab, x: number, z: number): boolean => { const [u, v] = local(s, x, z); return Math.abs(u) <= s.hx && Math.abs(v) <= s.hz; };
const strips = [RAMP_IN, BRIDGE, RAMP_OUT, WEDGE].map((s) => ({ s, box: stripBox(s) }));
const blocks = [STACK_LOW, STACK, SLIM, NOTE];

function exact(x: number, z: number): number {
  let h = 0; const [mu, mv] = local(MAT, x, z); h = MAT.h * smooth(0.16, -0.16, Math.max(Math.abs(mu) - MAT.hx, Math.abs(mv) - MAT.hz));
  for (const b of blocks) if (onSlab(b, x, z)) h = Math.max(h, b.h);
  const [au, av] = local(ATLAS, x, z); if (Math.abs(au) <= ATLAS.hx && Math.abs(av) <= ATLAS.hz) h = Math.max(h, pageY(au));
  for (const { s, box } of strips) { const [u, v] = local(box, x, z); if (Math.abs(u) <= box.hx + 0.1 && Math.abs(v) <= box.hz) { const t = clamp((u + box.hx) / (2 * box.hx), 0, 1); h = Math.max(h, s.ha + (s.hb - s.ha) * t); } }
  for (const [ax, az, bx, bz, r] of RODS) { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < r * 2) h = Math.max(h, r * 1.8 * smooth(r * 2, r * 0.4, d)); }
  return h;
}
const STEP = 0.125, NX = Math.round(62 / STEP) + 1, NZ = Math.round(54 / STEP) + 1;
const H = new Float32Array(NX * NZ).fill(NaN), B = new Uint8Array(NX * NZ);
const cell = (i: number, j: number): number => { const k = j * NX + i; let v = H[k]; if (v !== v) v = H[k] = exact(i * STEP - 31, j * STEP - 27); return v; };
/** Ground height, bilinear in a 2 mm grid (edges of books are one cell wide). */
export function height(x: number, z: number): number {
  const u = clamp((x + 31) / STEP, 0, NX - 1.001), v = clamp((z + 27) / STEP, 0, NZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j; const p = cell(i, j), q = cell(i + 1, j), r = cell(i, j + 1), s = cell(i + 1, j + 1);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
}
/** Too steep to climb: anything that rises more than half a unit within half a unit. Worked out lazily per cell. */
export function blocked(x: number, z: number): boolean {
  const i = Math.round((x + 31) / STEP), j = Math.round((z + 27) / STEP); if (i < 4 || j < 4 || i >= NX - 4 || j >= NZ - 4) return true;
  const k = j * NX + i; if (!B[k]) { let lo = 1e9, hi = -1e9; for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const h = cell(i + a, j + b); lo = Math.min(lo, h); hi = Math.max(hi, h); } B[k] = hi - lo > 0.55 ? 2 : 1; }
  return B[k] === 2;
}

const glueBox = ((): Collider => { const { a, b } = PROPS.glue, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { c: [a[0] + dx * 0.54, a[1] + dz * 0.54], h: [l * 0.44, 1.0], rot: Math.atan2(-dz, dx) }; })();
export const colliders: Collider[] = [
  ...[PROPS.lampBase, PROPS.house, PROPS.mug, PROPS.saucer, PROPS.candle, PROPS.pigment, { x: MITTEN.x - Math.sin(MITTEN.rot) * 1.7, z: MITTEN.z - Math.cos(MITTEN.rot) * 1.7, r: 1.1 }, ...PROPS.jars, ...PROPS.spools].map((p): Collider => ({ c: [p.x, p.z], r: p.r })),
  { c: [PROPS.drawer.x, PROPS.drawer.z], h: [PROPS.drawer.hx, PROPS.drawer.hz], rot: PROPS.drawer.rot }, { c: [PROPS.glasses.x, PROPS.glasses.z], h: [PROPS.glasses.hx, PROPS.glasses.hz], rot: PROPS.glasses.rot }, glueBox,
  ...PROPS.small.map(([x, z, r]): Collider => ({ c: [x, z], r })),
  // anvil · stone hand · two heaps of star splinters · rune stele · two lanterns · standing banner · rack of moulds
  { c: [21.2, -12.6], r: 1.6 }, { c: [-20.4, 18.4], r: 1.9 }, { c: [13, 23], r: 1.2 }, { c: [-8.5, 23.4], r: 0.9 }, { c: [27.2, -13.8], r: 0.8 }, { c: [17.2, -20.4], r: 0.6 }, { c: [-28.3, -12.5], r: 0.6 }, { c: [-24.5, 13.4], r: 0.6 }, { c: [18.2, -23.6], r: 1.2 },
];
