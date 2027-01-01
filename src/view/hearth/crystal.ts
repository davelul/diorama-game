/**
 * Star crystal: cut glass with a light burning inside, the stuff the Hearth is made of, and the glowing script cut into old stone. Shared by everything that is lit by the Hearth.
 *
 *   const c = new Crystals();                                            // a bench that collects flat cut facets, all in ONE draw call
 *   c.at([0, 1, 0], () => c.gem({ up: .8, down: .3, r: .2 }));           // a crystal standing still
 *   c.orbit({ r: 1.6, a: 0, y: .2, speed: .5 }, () => c.gem({ up: .3, down: .3, r: .09 }));   // one that circles round uHeart
 *   c.stroke(GLYPHS[3], .3, .035, place);                                // a sign of the star script, glowing (place: flat x/y -> where on the stone)
 *   const m = crystalMaterial(); const mesh = new THREE.Mesh(c.build(), m.material);          // m.tint('#a8ecff', …) or m.health(0..1)
 *   each frame: m.tick(engine, dt)
 *
 *   starBody(c)                                                          // the star itself; it always turns its face to the eye (MOVE.STAR), with an ink hull of its own
 *   sunDisc(c)                                                           // the golden sun it stands against: disc, ring and a crown of drawn flames, all geometry, always facing the eye (MOVE.FACE)
 *
 * Opaque on purpose: crisp edges, ink lines, no sorting, no overdraw. What looks like depth is painted: a white-hot core seen through the facets (it shifts as you walk round),
 * three flat tones, light edges and a glint that sweeps across now and then. Colours run from the core (t = 0) to the tip (t = 1).
 */
import * as THREE from 'three';
import { CEL_GLSL, CEL_UNIFORMS, EXPOSURE } from '@/render/cel';
import type { Engine } from '@/render/engine';

export type V3 = [number, number, number];
export type V2 = [number, number];
const TAU = Math.PI * 2;
/** what a facet is: cut crystal · drawn light (script, rings) · the painted sun behind the star · a hull of ink (only its inside shows, as an outline) */
export const KIND = { CRYSTAL: 0, LIGHT: 1, SUN: 2, INK: 3 } as const;
/** how it moves: stands · is the star itself, face to the eye · circles the star on a tilted path · turns flat under the star · a picture behind the star, square to the eye (x right, y up, z how near) */
export const MOVE = { STILL: 0, STAR: 1, ORBIT: 2, WHEEL: 3, FACE: 4 } as const;

export class Crystals {
  private p: number[] = []; private n: number[] = []; private a: number[] = []; private e: number[] = []; private o: number[] = []; private r: number[] = []; private f: number[] = [];
  private M = new THREE.Matrix4(); private stack: THREE.Matrix4[] = [];
  private kind = 0; private lv = 0; private seed = 0; private O: [number, number, number, number] = [0, 0, 0, 0]; private R: [number, number, number, number] = [0, 0, 0, -1]; private F = 0; private far = 9;
  get tris(): number { return this.p.length / 9; }
  // ---- where
  at(p: V3, f: () => void, r?: V3, s: number | V3 = 1): this {
    this.stack.push(this.M.clone()); const k = typeof s === 'number' ? [s, s, s] : s;
    this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r ?? [0, 0, 0]))), new THREE.Vector3(k[0], k[1], k[2]))); f(); this.M = this.stack.pop()!; return this;
  }
  /** everything inside belongs to a step of improvement: hidden until the star has it (1, 2, 3; 4 = the spare star) */
  step(lv: number, f: () => void): this { const q = this.lv; this.lv = lv; f(); this.lv = q; return this; }
  /** things inside go dark when health falls below `i` (0..1), one after the other */
  lives(i: number, f: () => void): this { const q = this.R; this.R = [q[0], q[1], q[2], i]; f(); this.R = q; return this; }
  /** things that always show the eye their face. `s` how big the star inside is drawn, `y` how far over the heart it hangs */
  star(f: () => void, s = 1, y = 0): this { const q = this.F, O = this.O; this.F = MOVE.STAR; this.O = [s, 0, y, 0]; f(); this.F = q; this.O = O; return this; }
  wheel(speed: number, f: () => void): this { const q = this.F, o = this.O; this.F = MOVE.WHEEL; this.O = [0, 0, 0, speed]; f(); this.F = q; this.O = o; return this; }
  /** r radius · a angle · y height over the star's heart · speed turns (rad/s) · tilt of the path · spin about itself · bob up and down */
  orbit(o: { r: number; a?: number; y?: number; speed?: number; tilt?: number; spin?: number; bob?: number }, f: () => void): this {
    const q = this.F, O = this.O, R = this.R; this.F = MOVE.ORBIT; this.O = [o.r, o.a ?? 0, o.y ?? 0, o.speed ?? 0.5]; this.R = [o.tilt ?? 0, o.spin ?? 0, o.bob ?? 0, R[3]]; f(); this.F = q; this.O = O; this.R = R; return this;
  }
  // ---- what
  /** one flat facet. t = 0 at the burning heart … 1 at the tip. `edges`: which sides get a light line (ab, bc, ca) */
  tri(a: V3, b: V3, c: V3, ta: number, tb: number, tc: number, edges: [boolean, boolean, boolean] = [true, true, true], seed = this.seed): void {
    const A = new THREE.Vector3(...a).applyMatrix4(this.M), B = new THREE.Vector3(...b).applyMatrix4(this.M), C = new THREE.Vector3(...c).applyMatrix4(this.M), u = B.clone().sub(A), v = C.clone().sub(A), n = u.clone().cross(v), area = n.length(); if (area < 1e-9) return; n.multiplyScalar(1 / area);
    const far = this.far, hc = edges[0] ? area / A.distanceTo(B) : far, ha = edges[1] ? area / B.distanceTo(C) : far, hb = edges[2] ? area / C.distanceTo(A) : far;
    const put = (p: THREE.Vector3, t: number, e: V3): void => { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.a.push(t, this.kind, this.lv, seed); this.e.push(...e); this.o.push(...this.O); this.r.push(...this.R); this.f.push(this.F); };
    // distance to each side, in units: 0 on it, the height of the triangle at the corner across; a side without a line is far away everywhere
    put(A, ta, [ha, edges[2] ? 0 : far, edges[0] ? 0 : far]); put(B, tb, [edges[1] ? 0 : far, hb, edges[0] ? 0 : far]); put(C, tc, [edges[1] ? 0 : far, edges[2] ? 0 : far, hc]);
  }
  /** a pointed blade from the origin along +Y: n sides, hollow-ground (`waist` < 1 makes it slender), rows of facets */
  spike(len: number, r: number, n = 4, o: { waist?: number; t0?: number; t1?: number; roll?: number; flat?: number } = {}): this {
    const w = o.waist ?? 0.6, t0 = o.t0 ?? 0, t1 = o.t1 ?? 1, R = [[0, r], [0.34, r * (1 - 0.34) * w], [1, 0]], P = (k: number, i: number): V3 => { const a = ((i + (o.roll ?? 0)) / n) * TAU, q = R[k][1]; return [Math.sin(a) * q, R[k][0] * len, Math.cos(a) * q * (o.flat ?? 1)]; }, T = (k: number): number => t0 + (t1 - t0) * R[k][0];
    for (let i = 0; i < n; i++) { const sd = ((i * 0.37 + 0.11) % 1); this.tri(P(0, i), P(0, i + 1), P(1, i + 1), T(0), T(0), T(1), [false, true, false], sd); this.tri(P(0, i), P(1, i + 1), P(1, i), T(0), T(1), T(1), [false, false, true], sd); this.tri(P(1, i), P(1, i + 1), [0, len, 0], T(1), T(1), T(2), [false, true, true], sd); }
    return this;
  }
  /** a crystal: point up, point down, a belt between. Stands at the origin with its belt at y = 0 … `belt` */
  gem(o: { up: number; down: number; r: number; belt?: number; n?: number; flat?: number; t0?: number; t1?: number; lean?: number; /** width of a hull of ink round it, for the ones that must be seen from afar */ hull?: number }): this {
    const n = o.n ?? 6, b = o.belt ?? 0, f = o.flat ?? 1, t0 = o.t0 ?? 0.28, t1 = o.t1 ?? 0.95, P = (y: number, i: number, k = 1): V3 => { const a = ((i + 0.5) / n) * TAU; return [Math.sin(a) * o.r * k, y, Math.cos(a) * o.r * k * f]; }, top: V3 = [o.lean ?? 0, b + o.up, 0], low: V3 = [0, -o.down, 0];
    for (let i = 0; i < n; i++) { const sd = ((i * 0.41 + this.seed + 0.07) % 1); this.tri(P(b, i), P(b, i + 1), top, t0 + 0.1, t0 + 0.1, t1, [b <= 0, true, true], sd); if (b > 0) { this.tri(P(0, i, 0.86), P(0, i + 1, 0.86), P(b, i + 1), t0, t0, t0 + 0.1, [false, true, false], (sd + 0.3) % 1); this.tri(P(0, i, 0.86), P(b, i + 1), P(b, i), t0, t0 + 0.1, t0 + 0.1, [false, true, true], (sd + 0.3) % 1); } this.tri(P(0, i + 1, b > 0 ? 0.86 : 1), P(0, i, b > 0 ? 0.86 : 1), low, t0, t0, t1, [true, true, true], (sd + 0.55) % 1); }
    this.seed = (this.seed + 0.317) % 1; if (o.hull) this.ink(() => this.gem({ ...o, hull: 0, r: o.r + o.hull!, up: o.up + o.hull! * 2.4, down: o.down + o.hull! * 2.4 })); return this;
  }
  /** everything inside becomes an outline: build the same shape a little bigger in here */
  ink(f: () => void): this { const k = this.kind; this.kind = KIND.INK; f(); this.kind = k; return this; }
  /** a picture behind the star, square to the eye. Vertices of `fan` and `tongue` only */
  face(f: () => void): this { const q = this.F, O = this.O, k = this.kind; this.F = MOVE.FACE; this.kind = KIND.SUN; this.O = [0, 0, 0, 0]; f(); this.F = q; this.O = O; this.kind = k; return this; }
  /** a flat disc of the painted sun. layer: 0 ink · 1 outer flame · 2 inner flame · 3 the disc */
  fan(r: number, layer: number, z: number, n = 48): this { const e: [boolean, boolean, boolean] = [false, false, false]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; this.tri([0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(b) * r, Math.sin(b) * r, z], layer / 4, layer / 4, layer / 4, e, 0); } return this; }
  /** one drawn flame: from `foot` along `dir` (its length is the flame's), bent by `bend` toward the top, half width w, `grow` fatter all round (for the ink under it). It licks by itself */
  tongue(foot: V2, dir: V2, w: number, bend: number, layer: number, z: number, phase: number, grow = 0, n = 7): this {
    const e: [boolean, boolean, boolean] = [false, false, false], L = Math.hypot(...dir), ux = dir[0] / L, uy = dir[1] / L, len = L + grow * 2.6, O = this.O, C = (k: number): V2 => [foot[0] + ux * len * k - Math.sign(ux || 1) * L * (bend * k * k * 0.5 - 0.10 * Math.sin(k * 4.2)), foot[1] + uy * len * k + Math.abs(bend) * k * k * L * 0.32];
    const at = (i: number, s: number): { p: V3; k: number } => { const k = i / n, c = C(k), d = C(k + 0.02), b = C(k - 0.02), tx = d[0] - b[0], ty = d[1] - b[1], l = Math.hypot(tx, ty) || 1, q = i === n ? 0 : (w * Math.pow(1 - k, 1.25) * (0.9 + 1.35 * k) + grow * (1 - 0.3 * k)) * s; return { p: [c[0] + (ty / l) * q, c[1] - (tx / l) * q, z], k }; };
    const quad = (a: { p: V3; k: number }, b: { p: V3; k: number }, c: { p: V3; k: number }): void => { this.O = [0, phase, dir[0], dir[1]]; const was = this.o.length; this.tri(a.p, b.p, c.p, layer / 4, layer / 4, layer / 4, e, 0); const m = this.o.length; if (m === was) return; this.o[m - 12] = a.k; this.o[m - 8] = b.k; this.o[m - 4] = c.k; };
    for (let i = 0; i < n; i++) { quad(at(i, 1), at(i + 1, 1), at(i + 1, -1)); quad(at(i, 1), at(i + 1, -1), at(i, -1)); } this.O = O; return this;
  }
  /** a family of crystals growing out of one spot, leaning outward: one tall, the others shorter */
  cluster(n: number, h: number, r: number, spread = 0.55, seed = 1): this {
    for (let i = 0; i < n; i++) { const q = i ? 0.42 + 0.26 * ((i * 0.618 + seed * 0.37) % 1) : 1, a = i ? (i / (n - 1)) * TAU + seed : 0, l = i ? spread * (0.7 + 0.5 * ((i * 0.37 + seed * 0.21) % 1)) : spread * 0.12; this.at([Math.sin(a) * r * 1.1 * +(i > 0), 0, Math.cos(a) * r * 1.1 * +(i > 0)], () => this.gem({ up: h * q * 0.4, down: 0.1, belt: h * q * 0.6, r: r * (i ? 0.72 : 1), t0: 0.98, t1: 0.22 }), [Math.cos(a) * l, 0, -Math.sin(a) * l]); } return this;
  }
  /** drawn light: lines of width w through points, laid on any surface by `place` (flat x, y → point in space; seen from the side where x runs right and y up). `t` = when the wave of light reaches it */
  stroke(lines: V2[][], size: number, w: number, place: (x: number, y: number) => V3, t = 0, seed = 0.5, deep = 0.3): this {
    const k = this.kind, far = this.far; this.kind = KIND.LIGHT; this.far = deep;
    for (const l of lines) for (let i = 0; i < l.length - 1; i++) {
      const [ax, ay] = l[i], [bx, by] = l[i + 1], d = Math.hypot(bx - ax, by - ay) || 1, ux = ((bx - ax) / d) * w * 0.5, uy = ((by - ay) / d) * w * 0.5, A: V2 = [ax * size - ux, ay * size - uy], B: V2 = [bx * size + ux, by * size + uy];
      const q = [place(A[0] - uy, A[1] + ux), place(A[0] + uy, A[1] - ux), place(B[0] + uy, B[1] - ux), place(B[0] - uy, B[1] + ux)], e: [boolean, boolean, boolean] = [false, false, false]; this.tri(q[0], q[1], q[2], t, t, t, e, seed); this.tri(q[0], q[2], q[3], t, t, t, e, seed);
    }
    this.kind = k; this.far = far; return this;
  }
  /** drawn light: filled shapes (triangles), laid out like `stroke` */
  fill(tris: [V2, V2, V2][], place: (x: number, y: number) => V3, t = 0, deep = 0.3, seed = 0.3): this {
    const k = this.kind, far = this.far, e: [boolean, boolean, boolean] = [false, false, false]; this.kind = KIND.LIGHT; this.far = deep; for (const [a, b, c] of tris) this.tri(place(...a), place(...c), place(...b), t, t, t, e, seed); this.kind = k; this.far = far; return this;
  }
  /** a flat ring of light round Y, facing up */
  ring(r: number, w: number, y = 0, o: { seg?: number; t?: number; gaps?: number; /** 0 as bright as the star's inside … 1 the blue of its tips */ deep?: number } = {}): this {
    const k = this.kind, n = o.seg ?? 40, far = this.far; this.kind = KIND.LIGHT; this.far = o.deep ?? 0.3; const e: [boolean, boolean, boolean] = [false, false, false];
    for (let i = 0; i < n; i++) { if (o.gaps && i % o.gaps === 0) continue; const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, P = (q: number, c: number): V3 => [Math.sin(c) * q, y, Math.cos(c) * q], t = o.t ?? 0; this.tri(P(r, a), P(r, b), P(r - w, b), t, t, t, e, 0.5); this.tri(P(r, a), P(r - w, b), P(r - w, a), t, t, t, e, 0.5); }
    this.kind = k; this.far = far; return this;
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), s = (k: string, a: number[], n: number): void => { g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); };
    s('position', this.p, 3); s('normal', this.n, 3); s('aA', this.a, 4); s('aE', this.e, 3); s('aO', this.o, 4); s('aR', this.r, 4); s('aF', this.f, 1); g.computeBoundingSphere(); return g;
  }
}

/** A star: long points up and down, shorter ones to the sides, small ones between: it is flat like a coin of glass, because it always shows its face. The four-pointed star of every old map, fat enough to be read from fifty metres. `hull`: width of its ink. */
export function starBody(c: Crystals, s = 1, o: { up?: number; side?: number; small?: number; hull?: number } = {}): void {
  const up = (o.up ?? 2.1) * s, sd = (o.side ?? 1.62) * s, sm = (o.small ?? 0.98) * s, h = Math.PI / 2, g = o.hull ?? 0.055, body = (k: number): void => {
    c.spike(up + k * 3.4, 0.64 * s + k, 4, { waist: 0.80 }); c.at([0, 0, 0], () => c.spike(up * 0.9 + k * 3.4, 0.64 * s + k, 4, { waist: 0.80 }), [Math.PI, 0, 0]);
    for (const a of [-h, h]) c.at([0, 0, 0], () => c.spike(sd + k * 3.2, 0.62 * s + k, 4, { waist: 0.78 }), [0, 0, a]);
    for (let i = 0; i < 4; i++) c.at([0, 0, 0], () => c.spike(sm + k * 2.6, 0.40 * s + k, 4, { waist: 0.74, t0: 0.12, t1: 0.8 }), [0, 0, i * h + h / 2]); };
  body(0); if (g > 0) c.ink(() => body(g));
}
/**
 * The golden sun behind the star: blue always stands against warm, whatever lies behind it (sky, sea, roofs, snow). A disc of radius `r` with a crown of flames that are longest at the top.
 * Health eats it like an eclipse: a night-blue shadow slides over it until only a thin sickle is left (FRAG, kind SUN). Everything is drawn geometry, so its edge is as clean as the towers'.
 */
export function sunDisc(c: Crystals, r = 1.56, o: { crown?: number; ink?: number } = {}): void {
  const g = o.ink ?? 0.055, H = o.crown ?? 1, T: [number, number, number, number][] = [ // angle from the top · length · half width · lean toward the top
    [-0.05, 2.0, 0.50, 0.06], [0.42, 1.34, 0.42, 0.30], [-0.48, 1.50, 0.44, 0.30], [0.90, 1.16, 0.38, 0.55], [-0.96, 0.98, 0.37, 0.55], [1.38, 0.74, 0.33, 0.75], [-1.42, 0.88, 0.34, 0.75], [1.84, 0.58, 0.27, 0.9], [-1.90, 0.46, 0.27, 0.9]];
  c.face(() => {
    c.fan(r + g, 0, 0); for (const [i, [a, l, w, b]] of T.entries()) { const d: V2 = [Math.sin(a), Math.cos(a)], f: V2 = [d[0] * r * 0.80, d[1] * r * 0.80], v: V2 = [d[0] * l * H, (d[1] * 0.9 + 0.22) * l * H]; c.lives(a === T[0][0] ? -1 : 0.06 + 0.10 * i, () => {
      c.tongue(f, v, w, b, 0, 0, i * 2.1, g); c.tongue(f, v, w, b, 1, 0.035, i * 2.1); c.tongue(f, [v[0] * 0.66, v[1] * 0.66], w * 0.58, b, 2, 0.06, i * 2.1); }); }
    c.fan(r, 3, 0.09);
  });
}

/**
 * The star script: signs cut into cradles, towers and gates, made of bars, chevrons, arcs and small diamonds. Invented: real runes are left alone, several have been taken by people one would not want on one's wall.
 * Each sign is a list of lines in a box of about 0.7 × 1, centre at 0.
 */
const arc = (r: number, a0: number, a1: number, n: number, x = 0, y = 0): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.sin(a) * r, y + Math.cos(a) * r]; }), dia = (r: number, x = 0, y = 0, q = 0.7): V2[] => [[x, y + r], [x + r * q, y], [x, y - r], [x - r * q, y], [x, y + r]];
export const GLYPHS: V2[][][] = [
  [dia(0.46), [[0, 0.1], [0, -0.1]]],
  [[[0, -0.5], [0, 0.12]], dia(0.19, 0, 0.31)],
  [[[-0.3, 0.42], [0, 0.14], [0.3, 0.42]], [[-0.3, 0.04], [0, -0.24], [0.3, 0.04]], [[0, -0.4], [0, -0.5]]],
  [arc(0.42, 0.7, 5.5, 6), dia(0.13, 0.04, 0.02)],
  [[[0, 0.5], [0, -0.5]], [[-0.26, 0.2], [0.26, 0.2]], [[-0.16, -0.14], [0.16, -0.14]]],
  [[[-0.28, 0.46], [0.28, 0.46], [-0.28, -0.46], [0.28, -0.46], [-0.28, 0.46]]],
  [dia(0.16, 0, 0.34), dia(0.16, 0, -0.34), [[-0.3, 0], [-0.1, 0]], [[0.1, 0], [0.3, 0]]],
  [[[-0.3, -0.16], [0, 0.48], [0.3, -0.16], [-0.3, -0.16]], [[0, -0.32], [0, -0.5]]],
  [arc(0.3, 1.9, 4.4, 5, 0, 0.1), [[0, 0.5], [0, -0.5]]],
  [[[-0.26, 0.48], [-0.26, -0.1], [0, -0.44], [0.26, -0.1], [0.26, 0.48]], [[0, 0.24], [0, 0.02]]],
];

// ------------------------------------------------------------------ colour
/** from the star's heart to its tips, by health. Blue-white → violet → rose → ember → dead coal: one way round the circle of hues, so every hurt is seen */
const KEYS: [number, string[], number, string, string[]][] = [
  //     core       inner      body       tip       how bright  the light it throws   the sun behind: near the star, gold, rim
  [0.00, ['#6d6886', '#57526f', '#413f60', '#2c2d4c'], 0.55, '#2a2a48', ['#2b2a50', '#35345c', '#4a4870']],
  [0.05, ['#ffb070', '#f2502c', '#a81c34', '#4f1038'], 1.0, '#ff4a22', ['#8a2036', '#c83a30', '#ff8a4c']],
  [0.22, ['#fff0c8', '#ff9440', '#f2302e', '#9c0f40'], 1.5, '#ff5a30', ['#c4402e', '#f2702e', '#ffc07a']],
  [0.45, ['#fff4ee', '#ffb0b4', '#f4508e', '#9a2a9c'], 1.6, '#ff6f9c', ['#f59a44', '#ffbe62', '#ffe9c4']],
  [0.70, ['#ffffff', '#dccbff', '#7f6cff', '#4326c8'], 1.7, '#a394ff', ['#ffb644', '#ffcf5c', '#fff3d0']],
  [1.00, ['#ffffff', '#b6f0ff', '#2b9bff', '#163fd8'], 1.8, '#8fd4ff', ['#ffbe3e', '#ffdb5e', '#fff8da']],
];
const KC = KEYS.map(([h, c, b, l, s]) => ({ h, c: c.map((x) => new THREE.Color(x)), b, l: new THREE.Color(l), s: s.map((x) => new THREE.Color(x)) }));
export interface Tint { c: [THREE.Color, THREE.Color, THREE.Color, THREE.Color]; light: THREE.Color; /** the sun behind it: near the star, gold, rim */ sun: [THREE.Color, THREE.Color, THREE.Color]; /** how far over white the heart burns */ hot: number }
export const newTint = (): Tint => ({ c: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()], light: new THREE.Color(), sun: [new THREE.Color(), new THREE.Color(), new THREE.Color()], hot: 1 });
export function tintOf(hp: number, out: Tint): Tint {
  const h = Math.min(1, Math.max(0, hp)); let i = 0; while (i < KC.length - 2 && h > KC[i + 1].h) i++; const a = KC[i], b = KC[i + 1], k = (h - a.h) / (b.h - a.h); for (let j = 0; j < 4; j++) out.c[j].copy(a.c[j]).lerp(b.c[j], k); for (let j = 0; j < 3; j++) out.sun[j].copy(a.s[j]).lerp(b.s[j], k); out.light.copy(a.l).lerp(b.l, k); out.hot = a.b + (b.b - a.b) * k; return out;
}

const VERT = /* glsl */`
attribute vec4 aA, aO, aR; attribute vec3 aE; attribute float aF;
uniform vec3 uHeart; uniform float uSize; uniform vec4 uMove, uState, uSteps; // move: clock, orbit clock, star's own turn, sink · state: beat, hurt, flare, health · steps: how far out each improvement is
varying vec3 vN, vW, vE, vL, vC; varying vec4 vA; varying float vLive;
vec3 ry(vec3 p, float a){ float s = sin(a), c = cos(a); return vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c); }
vec3 rx(vec3 p, float a){ float s = sin(a), c = cos(a); return vec3(p.x, p.y*c - p.z*s, p.y*s + p.z*c); }
void main(){
  vec3 p = position, n = normal; float lv = aA.z, on = lv < .5 ? 1. : lv < 1.5 ? uSteps.x : lv < 2.5 ? uSteps.y : lv < 3.5 ? uSteps.z : uSteps.w; vec3 h = uHeart - vec3(0., uMove.w, 0.);
  vLive = aR.w < 0. ? 1. : smoothstep(aR.w - .04, aR.w + .04, uState.w); vL = p; vC = vec3(0.);
  if (aF > .5 && aF < 1.5) { // the star: beats, turns, shivers when struck, swells when it flares
    float k = 1. + .03*uState.x + .40*uState.z - .05*uState.y; p *= k*on; vec3 e = (vec4(cameraPosition - (modelMatrix*vec4(h, 1.)).xyz, 0.)*modelMatrix).xyz; // it shows the eye its face and leans back to look up at it; a slow sway keeps the facets alive
    float yw = atan(e.x, e.z) + .24*sin(uMove.z*1.9) + 6.2832*smoothstep(.27, .95, uState.z), pt = -.62*atan(e.y, length(e.xz)) + .05*sin(uMove.z*1.3); vL = position/max(aO.x, .01); p = ry(rx(p, pt), yw); n = ry(rx(n, pt), yw); float q = uState.y*.10; p.xz += q*vec2(sin(uMove.x*61.), cos(uMove.x*47.)); h.y += aO.z + .07*step(.01, aO.z)*sin(uMove.x*1.3); p += h; vC = h; }
  else if (aF > 1.5 && aF < 2.5) { float s = aA.w*6.28, ph = aO.y + uMove.y*aO.w, sp = uMove.x*aR.y; // a shard: turns about itself, leans a little, circles on a tilted path
    p *= on*mix(.55, 1., vLive); p = ry(p, sp); n = ry(n, sp); float y = aO.z + aR.z*sin(uMove.x*1.3 + aO.y*3.) - (1. - vLive)*.5, r = aO.x*(1. + .55*uState.z - .06*uState.x); vec3 c = ry(vec3(0., y, r), ph); p = ry(p, ph) + c; n = ry(n, ph); p = rx(p, aR.x); n = rx(n, aR.x); c = rx(c, aR.x); p += h; vC = c + h; }
  else if (aF > 3.5) { // the sun: a picture square to the eye, a little behind the star. Flames lick on twos and shrink as the star fails
    float tw = floor(uMove.x*12.)/12., k = aO.x, L = mix(.30, 1., smoothstep(.0, .9, uState.w))*mix(.35, 1., vLive); vec2 q = p.xy; q += aO.zw*k*(L - 1. + .13*L*sin(tw*4.3 + aO.y) + .30*uState.z) + vec2(aO.w, -aO.z)*k*k*.13*sin(tw*3.3 - k*2.2 + aO.y*1.7);
    q *= mix(.86, 1., uState.w)*(1. + .025*uState.x + .22*uState.z - .05*uState.y); vL = vec3(q, k); vec4 v = viewMatrix*modelMatrix*vec4(h, 1.); v.xy += q*uSize; v.z -= (.62 - p.z)*uSize; vA = vec4(aA.xy, aF, aA.w); vE = aE; vN = vec3(0., 0., 1.); vW = vec3(0.); gl_Position = projectionMatrix*v; return; }
  else if (aF > 2.5) { p = vec3(p.x*on, p.y, p.z*on); p = ry(p, uMove.y*aO.w); n = ry(n, uMove.y*aO.w); p += h; vC = h; }
  else { p = mix(vec3(0.), p, on); }
  vec4 w = modelMatrix*vec4(p, 1.); vC = (modelMatrix*vec4(vC, 1.)).xyz; vW = w.xyz; vN = normalize(mat3(modelMatrix)*n); vA = vec4(aA.xy, aF, aA.w); vE = aE; gl_Position = projectionMatrix*viewMatrix*w;
}`;
const FRAG = /* glsl */`
${CEL_GLSL}
uniform vec3 uC[4], uSun[3], uInk; uniform vec4 uMove, uState; uniform float uInvExp, uHot, uNight, uSize, uInkK; varying vec3 vN, vW, vE, vL, vC; varying vec4 vA; varying float vLive;
vec3 ramp(float t){ vec3 c = mix(uC[0], uC[1], smoothstep(.05, .30, t)); c = mix(c, uC[2], smoothstep(.30, .62, t)); return mix(c, uC[3], smoothstep(.64, 1.02, t)); }
void main(){
  if (vA.y > 2.5) { if (gl_FrontFacing) discard; gl_FragColor = vec4(mix(uInk, vec3(1.3), clamp(uState.z*.5, 0., 1.))*uInvExp, 0.); return; } // the inside of a slightly larger star: an outline that no background can take away
  if (vA.y > 1.5) { float y = vA.x*4., r = length(vL.xy), R = 1.56*mix(.86, 1., uState.w); if (y < .5) { gl_FragColor = vec4(uInk*uInvExp, 0.); return; }
    // the sun: gold, with a pale rim, an engraved ring, and eight broad rays that turn behind the star
    vec3 c = y < 1.5 ? mix(uSun[1], uSun[0], .55*smoothstep(.15, .95, vL.z)) : y < 2.5 ? mix(uSun[2], uSun[1], .45) : uSun[1]; float u = r/R;
    if (y > 2.5) { c = mix(uSun[0], uSun[1], smoothstep(.45, .95, u)); float a = atan(vL.y, vL.x) + uMove.y*.16, ray = abs(fract(a*8./6.2831853) - .5)*2.; c = mix(c, mix(uSun[1], uSun[2], .45), .8*celStep(0., .80 - ray - .55*u, .02)); c = mix(c, uSun[0]*vec3(.86, .74, .62), celStep(.865, u, .004)); c = mix(c, uSun[2], celStep(.895, u, .004)); }
    // the eclipse: night slides over it from the upper right as health falls; a bright line runs along its edge
    float q = length(vL.xy/R - normalize(vec2(.62, .46))*2.16*smoothstep(.02, 1.04, uState.w)), d = 1.03 - q; if (y > 2.5) { c = mix(c, uSun[2]*1.1, celStep(-.055, d, .006)*(1. - step(.999, uState.w))); c = mix(c, mix(uInk*1.5, uC[3], .16), celStep(0., d, .006)); }
    c = mix(c, vec3(1.35), clamp(uState.y*.35 + uState.z*.45, 0., 1.)); gl_FragColor = vec4(c*(1.24 + .36*uNight)*uInvExp, 0.); return; }
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (vA.y > .5) { // script: a wave of light runs out through it; the signs go dark one by one as the star fails
    float wv = fract(vA.x - uMove.x*.16), on = smoothstep(vA.w*.86 - .03, vA.w*.86 + .05, uState.w), k = .62 + .75*smoothstep(.70, .98, wv)*smoothstep(1., .985, wv) + .25*uState.x + .8*uState.z; vec3 c = mix(mix(uC[0], uC[1], .75), ramp(.30 + .70*vE.x), smoothstep(.0, .3, vE.x))*k; c = mix(uC[3]*.45, c, on);
    gl_FragColor = vec4(c*uInvExp, 0.); return; }
  float core = 0., t = vA.x, sd = vA.w, star = step(.5, vA.z)*step(vA.z, 1.5); vec3 nV = (viewMatrix*vec4(N, 0.)).xyz;
  // three flat tones: a painter's lamp up on the left, the real sun a little
  float d = dot(nV, normalize(vec3(-.42, .70, .58)))*.75 + dot(N, uCelDir)*.25, hi = celStep(.56, d, .01), lo = celStep(.02, d, .01);
  float tt = star > .5 ? .16 + t*.80 : t; vec3 c = ramp(clamp(tt + (sd - .5)*.12 + (1. - lo)*.26 - hi*.12, 0., 1.)); c *= mix(.86, 1., lo); c = mix(c, c + uC[1]*.34 + .08, hi*.8);
  // the burning heart: white, running a little way out into the four points
  if (star > .5) { vec2 q = abs(vL.xy); float r = length(q), R = (1. + .07*uState.x + .5*uState.z)*mix(.66, 1., uState.w), as = pow(q.x + 1e-4, .6) + pow(q.y*.86 + 1e-4, .6); float a = celStep(0., max(R*.70 - r, pow(1.36*R, .6) - as), .012), b = celStep(0., max(R*.55 - r, pow(1.03*R, .6) - as), .012); c = mix(c, uC[1]*1.12, a*.80); c = mix(c, uC[0]*uHot, b); core = b; }
  else { float b = celStep(0., .10 - abs(t - .30), .01); c = mix(c, uC[0]*1.1, b*.55); }
  // light lines along the cut, then one slanting glint that wanders over the whole thing
  float e = min(vE.x, min(vE.y, vE.z)), px = max(fwidth(e), 1e-4), w = (star > .5 ? .030 : .018)*uSize + .002; c = mix(c, mix(uC[1], uC[0], .6)*1.18, (1. - smoothstep(w - px*.5, w + px*.7, e))*clamp(w*1.6/px, 0., .9)*(1. - core));
  float g = fract((vW.x*.5 + vW.y*.8 - vW.z*.2)*.16/uSize - uMove.x*.13), gl = celStep(.945, g, .004) + celStep(.915, g, .003)*(1. - celStep(.930, g, .003)); c = mix(c, vec3(1.25), gl*.42*uState.w);
  float f = 1. - max(dot(N, V), 0.); c += uC[1]*.34*celStep(.72, f, .02);
  c = mix(c, vec3(1.35), clamp(uState.y*.55 + uState.z*.6, 0., 1.)); vec3 dead = celPaint(vec3(.16, .17, .30)*(.8 + .5*hi), lo, N.y); c *= uInvExp*(1. + .30*uNight*star); c = mix(dead, c, vLive);
  gl_FragColor = vec4(c, core > .02 ? 0. : celInk(uInkK*(1. - .5*star), nV));
}`;

export interface CrystalMaterial {
  material: THREE.ShaderMaterial; tint: Tint;
  /** x clock · y orbit clock · z the star's own turn · w how far it has sunk */ move: THREE.Vector4;
  /** x beat · y struck · z flare · w health */ state: THREE.Vector4; /** how far out each improvement is, 0..1 */ steps: THREE.Vector4; heart: THREE.Vector3;
  health(hp: number): void; /** run the clocks and follow the screen's exposure */ tick(engine: Engine, dt: number): void;
}
/** One per thing that has a colour of its own; all share one shader program. */
export function crystalMaterial(size = 1, ink = 0.62): CrystalMaterial {
  const tint = newTint(), move = new THREE.Vector4(), state = new THREE.Vector4(0, 0, 0, 1), steps = new THREE.Vector4(0, 0, 0, 0), heart = new THREE.Vector3();
  const material = new THREE.ShaderMaterial({ name: 'star crystal', vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, uC: { value: tint.c }, uMove: { value: move }, uState: { value: state }, uSteps: { value: steps }, uHeart: { value: heart }, uInvExp: { value: 1 }, uHot: { value: 1 }, uNight: { value: 0 }, uSize: { value: size }, uInkK: { value: ink }, uSun: { value: tint.sun }, uInk: { value: new THREE.Color('#141a5c') } } });
  const m: CrystalMaterial = { material, tint, move, state, steps, heart, health(hp) { tintOf(hp, tint); state.w = hp; material.uniforms.uHot.value = tint.hot; }, tick(engine, dt) { move.x += dt; material.uniforms.uInvExp.value = 1 / Math.max(0.05, engine.air.exposure * EXPOSURE); material.uniforms.uNight.value = engine.night; } }; m.health(1); return m;
}
