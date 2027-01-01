/** The stone one walks over: the ramp from the west gate, the west bastion in two storeys, the bridge of light, the mould the last star was cast in, the ramp down, and the quench with its wedge. */
import type { Batch, V3 } from '@/kit';
import { GLYPHS } from '@/view/hearth';
import { BRIDGE, NOTE, RAMP_IN, RAMP_OUT, SLIM, STACK, STACK_LOW, WEDGE, local, stripBox, type Slab, type Strip } from './land';
import type { Shine } from './shine';
import { C, M, ball, banner, beamed, box, climb, emblem, extrude, facet, frame, gem, hoop, grow, gothic, ivy, merlons, quads, rose, sign, signRim, spire, tube, windowed } from './stuff';

/** a body with a foot, a cornice and a gold line; its top is laid by floor.ts */
function block(b: Batch, s: Slab, y0: number, color: string, o: { foot?: boolean; gold?: boolean; wall?: string } = {}): void {
  const h = s.h - y0; b.add(box(2 * s.hx - 0.02, h - 0.03, 2 * s.hz - 0.02, { bevel: 0, skip: ['-y'] }), o.wall ?? M.stone, { at: [0, y0 + (h - 0.03) / 2, 0], color, jitter: 0 });
  const band = (y: number, t: number, out: number, mat: string, col: string): void => { for (const e of [-1, 1]) { b.add(box(2 * s.hx + 2 * out, t, 0.1 + out, { bevel: Math.min(0.03, t * 0.3) }), mat, { at: [0, y, e * (s.hz + out / 2 - 0.05)], color: col, jitter: 0 }); b.add(box(0.1 + out, t, 2 * s.hz, { bevel: Math.min(0.03, t * 0.3) }), mat, { at: [e * (s.hx + out / 2 - 0.05), y, 0], color: col, jitter: 0 }); } };
  if (o.foot !== false) band(y0 + 0.15, 0.3, 0.14, M.stone, C.shade); band(s.h - 0.13, 0.2, 0.12, M.stone, C.white); if (o.gold !== false) band(s.h - 0.27, 0.07, 0.07, M.gold, C.gold);
}
/** a ramp: two walls, kerbs with a gold line, niches where it is high enough */
function ramp(b: Batch, p: Strip, kerb = 0.26): void {
  const q = stripBox(p), w = p.w / 2, L = q.hx, up = p.hb > p.ha; b.within(frame(q.x, 0, q.z, q.rot), () => {
    for (const e of [-1, 1]) { const z = e * (w - 0.01), A: V3 = [-L, -0.05, z], B: V3 = [L, -0.05, z], D: V3 = [L, p.hb - 0.02, z], E: V3 = [-L, p.ha - 0.02, z]; b.add(quads([e > 0 ? [A, B, D, E] : [B, A, E, D]]), M.stone, { color: C.pale, jitter: 0 });
      b.add(beamed([-L, p.ha + kerb / 2 - 0.1, e * (w + 0.1)], [L, p.hb + kerb / 2 - 0.1, e * (w + 0.1)], 0.3, kerb + 0.16), M.stone, { color: C.white, jitter: 0 }); b.add(beamed([-L, p.ha + kerb + 0.0, e * (w + 0.1)], [L, p.hb + kerb + 0.0, e * (w + 0.1)], 0.12, 0.07), M.gold, { color: C.gold, jitter: 0 });
      const hi = up ? L : -L, lo = up ? p.ha : p.hb, top = up ? p.hb : p.ha; for (let k = 0; k < 6; k++) { const t = k * 1.55 + 1.0, h = top - ((top - lo) * t) / (2 * L) - 0.75; if (h < 0.5 || t > 2 * L - 1) break; const x = hi - Math.sign(hi) * t; b.at([x, 0, e * (w + 0.01)], e > 0 ? 0 : Math.PI, () => { const g = gothic(0.9, h); b.add(hoop(grow(g, 0.13), g, 0.16, 0.02), M.stone, { color: C.white }); b.add(extrude(g, 0.04, { bevel: 0 }), M.plain, { color: C.navy }); }); } }
    for (const [x, y] of [[-L, p.ha], [L, p.hb]]) for (const e of [-1, 1]) if (y < 0.5) { b.add(box(0.5, 0.75, 0.5, { bevel: 0.06 }), M.stone, { at: [x, 0.3, e * (w + 0.12)], color: C.white }); b.add(ball(0.24, 12), M.gold, { at: [x, 0.84, e * (w + 0.12)], color: C.gold }); }
  });
}

export function bastion(b: Batch, s: Shine): void {
  ramp(b, RAMP_IN); const L = STACK_LOW, T = STACK;
  b.within(frame(L.x, 0, L.z, L.rot), () => {
    block(b, L, 0, C.pale, { wall: M.wall }); const z = L.hz + 0.01;
    for (const x of [-3.6, -1.95, 1.95, 3.6]) windowed(b, s, [x, 0.34, z], 0, 0.86, 1.02, { deep: 0.1 }); for (const x of [-4.62, -2.78, -1.1, 1.1, 2.78, 4.62]) { b.add(box(0.38, 1.5, 0.3, { bevel: 0.05 }), M.stone, { at: [x, 0.75, z + 0.08], color: C.white }); }
    b.at([0, 0.02, z], 0, () => { const g = gothic(1.3, 1.36); b.add(hoop(grow(g, 0.2), g, 0.4, 0.03), M.stone, { color: C.white }); b.add(hoop(grow(g, 0.06), g, 0.08, 0.01), M.gold, { at: [0, 0, 0.2], color: C.gold }); b.add(extrude(g, 0.08, { bevel: 0 }), M.bronze, { color: C.bronze_d }); for (const e of [-1, 1]) b.add(box(0.05, 1.1, 0.05), M.gold, { at: [e * 0.06, 0.6, 0.06], color: C.gold }); for (const y of [0.35, 0.85]) b.add(box(1.2, 0.08, 0.05), M.gold, { at: [0, y, 0.06], color: C.gold }); b.add(box(1.9, 0.14, 0.7, { bevel: 0.04 }), M.stone, { at: [0, 0.05, 0.35], color: C.white }); });
    for (const v of [-4.2, -1.6, 1.0, 3.6]) windowed(b, s, [L.hx + 0.01, 0.34, v], Math.PI / 2, 0.8, 0.98, { deep: 0.08 });
    for (const e of [-1, 1]) lampPost(b, s, [e * 4.1, L.h, 6.72], 0.62);
    ivy(b, climb(-4.75, 0.5, 1.5, z + 0.24, 1, 7), () => [0, 0, 1], 1.1, 1); ivy(b, climb(4.7, -0.3, 1.3, z + 0.24, 3, 6), () => [0, 0, 1], 1.0, 3);
  });
  b.within(frame(T.x, 0, T.z, T.rot), () => {
    block(b, T, L.h - 0.02, C.white, { foot: false, wall: M.wall }); const z = T.hz + 0.01, y = L.h;
    for (const x of [-2.55, -0.85, 0.85, 2.55]) windowed(b, s, [x, y + 0.22, z], 0, 0.5, 0.78, { deep: 0.07, bars: false }); for (const x of [-1.7, 1.7]) banner(b, [x, T.h - 0.1, z + 0.16], 0, 0.86, 1.5, { free: 0.3 }); emblem(b, [0, y + 0.62, z + 0.06], 0, 0.34);
    for (const v of [-4.6, -1.4, 1.8, 4.6]) windowed(b, s, [T.hx + 0.01, y + 0.24, v], Math.PI / 2, 0.5, 0.78, { deep: 0.07, bars: false });
    // battlements where no road goes
    const h = T.hz - 0.16, w = T.hx - 0.16; merlons(b, [-w + 0.9, h], [w - 0.9, h], T.h); merlons(b, [-w, -h], [w, -h], T.h); merlons(b, [-w, 2.7], [-w, h - 0.9], T.h); merlons(b, [-w, -h], [-w, -4.3], T.h); merlons(b, [w, -0.7], [w, h - 0.9], T.h); merlons(b, [w, -h], [w, -5.0], T.h);
    for (const e of [-1, 1]) b.at([e * (T.hx - 0.15), 0, T.hz - 0.15], () => { b.add(facet([[0.3, y - 1.1], [0.84, y - 0.5], [0.84, y + 0.1], [0.74, y + 0.2], [0.72, T.h + 0.34], [0.88, T.h + 0.5], [0.88, T.h + 0.72]], 8), M.stone, { color: C.white, jitter: 0 }); b.add(facet([[0.9, T.h + 0.44], [0.92, T.h + 0.5], [0.9, T.h + 0.56]], 8, { cap: false }), M.gold, { color: C.gold }); spire(b, [0, T.h + 0.72, 0], 0.72, 0.95); windowed(b, s, [0, y + 0.4, 0.68], 0, 0.34, 0.66, { deep: 0.06, bars: false, gold: false }); });
  });
}
/** a small lamp of star glass on a post; h = height of the post */
export function lampPost(b: Batch, s: Shine, at: V3, h: number, color = '#ffd98a', k = 1): void { b.at(at, () => { b.add(facet([[0.2 * k, 0], [0.2 * k, 0.1], [0.09 * k, 0.16], [0.07 * k, h], [0.2 * k, h + 0.06]], 6), M.stone, { color: C.white }); b.add(facet([[0.17 * k, h + 0.05], [0.2 * k, h + 0.1], [0.17 * k, h + 0.14]], 6), M.gold, { color: C.gold }); s.add(gem(0.15 * k, 0.5 * k, 6), b.matrix.multiply(frame(0, h + 0.13, 0)), color, 'glass', { k: 1.08, ph: at[0] }); }); }

export function bridge(b: Batch, s: Shine): void {
  const q = stripBox(BRIDGE), L = 2 * q.hx, /* drawn a hand higher at the bastion's end, so that nothing of the bastion comes up through it */ LIFT = 0.075, drop = Math.atan2(BRIDGE.hb - BRIDGE.ha - LIFT, L), n = 6, st = L / n; b.within(frame(q.x, (BRIDGE.ha + BRIDGE.hb) / 2, q.z, q.rot), () => b.at([0, LIFT / 2, 0], [0, 0, drop], () => {
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * st - L / 2; s.add(box(st - 0.16, 0.12, 2.5, { bevel: 0.03 }), b.matrix.multiply(frame(x, -0.05, 0)), '#ffffff', 'bridge', { at: (a, _y, z) => [i + 0.5 + (a / (st - 0.16)) * 0.996, z / 2.5 + 0.5] }); const m = b.matrix; const to = (u: number, v: number): V3 => { const p = b.point([x + v, 0.022, u]); return p; }; void m; s.stroke(GLYPHS[(i * 3 + 1) % GLYPHS.length], 1.0, 0.11, to, [0, 1, 0], '#e9a53c', 'etch', { ph: i / n }); }
    for (const e of [-1, 1]) { b.add(box(L + 0.2, 0.26, 0.2, { bevel: 0.04 }), M.stone, { at: [0, -0.04, e * 1.4], color: C.white, jitter: 0 }); b.add(box(L + 0.2, 0.08, 0.1, { bevel: 0.01 }), M.gold, { at: [0, 0.12, e * 1.4], color: C.gold, jitter: 0 });
      // two bows of stone carry it
      const P: V3[] = []; for (let k = 0; k <= 14; k++) { const t = k / 14, x = (t - 0.5) * L; P.push([x, -0.25 - 1.25 * (1 - Math.sin(t * Math.PI)) ** 1.1, e * 1.28]); } b.add(tube(P, 0.15, { around: 6 }), M.stone, { color: C.pale }); for (let k = 2; k <= 12; k += 2) b.add(box(0.14, Math.abs(P[k][1]) - 0.1, 0.14, { bevel: 0 }), M.gold, { at: [P[k][0], P[k][1] / 2 - 0.06, e * 1.28], color: C.bronze }); }
    for (let i = 0; i <= n; i++) b.add(box(0.14, 0.14, 2.7, { bevel: 0.02 }), M.gold, { at: [i * st - L / 2, -0.06, 0], color: C.gold, jitter: 0 }); for (const x of [-L / 2 + 0.1, 0, L / 2 - 0.1]) for (const e of [-1, 1]) lampPost(b, s, [x, 0.06, e * 1.42], 0.26, '#a8dcff', 0.8);
  }));
}

export function mould(b: Batch, s: Shine): void {
  const q = SLIM; b.within(frame(q.x, 0, q.z, q.rot), () => {
    block(b, q, 0, '#7c84bd'); const z = q.hz + 0.02, y = q.h;
    // gold clamps that hold the two halves together, and a seam between them
    for (const e of [-1, 1]) for (const v of [-3.2, 3.4]) b.add(box(0.16, 1.5, 0.6, { bevel: 0.04 }), M.gold, { at: [e * (q.hx + 0.06), 0.98, v], color: C.bronze }); for (const x of [-2.3, 2.3]) { b.add(box(0.62, 1.55, 0.18, { bevel: 0.05 }), M.gold, { at: [x, 0.98, z + 0.06], color: C.bronze }); for (const h of [0.45, 1.5]) b.add(ball(0.13, 10), M.gold, { at: [x, h, z + 0.18], color: C.gold }); }
    rose(b, s, [0, 1.08, z + 0.05], 0, 0.62, { color: '#ffb84e' }); for (const e of [-1, 1]) windowed(b, s, [e * 1.25, 0.36, z], 0, 0.5, 0.9, { deep: 0.08, bars: false, kind: 'furnace' });
    const cope = (x0: number, z0: number, x1: number, z1: number): void => { b.add(box(Math.max(0.34, Math.abs(x1 - x0)), 0.12, Math.max(0.34, Math.abs(z1 - z0)), { bevel: 0.03 }), M.stone, { at: [(x0 + x1) / 2, y + 0.04, (z0 + z1) / 2], color: C.white, jitter: 0 }); }, X = q.hx - 0.1, Z = q.hz - 0.1; cope(-X, Z, X, Z); cope(-X, -Z, X, -Z); cope(-X, -Z, -X, -0.25); cope(X, -Z, X, -1.35); cope(-X, 3.4, -X, Z); cope(X, 2.2, X, Z);
    // the hollow of a star, still full; and the small one, long cold
    b.at([0, y, -2.55], [-Math.PI / 2, 0, 0], () => { const R = 1.5; b.add(signRim(R + 0.12, R + 0.55, 0, 0.16), M.stone, { color: C.white, jitter: 0 }); b.add(signRim(R - 0.04, R + 0.26, 0, 0.2), M.gold, { color: C.gold, jitter: 0 }); s.add(extrude(sign(R), 0.02, { bevel: 0 }), b.matrix.multiply(frame(0, 0, 0.05)), C.star, 'molten', { at: (x, v) => [x * 1.4 + v * 0.6, 0.5 + 0.25 * (Math.hypot(x, v) / R)], k: 1.06 }); });
    b.at([-0.1, y, 3.4], [-Math.PI / 2, 0, 0.3], () => { const R = 0.72; b.add(signRim(R, R + 0.3, 0, 0.12), M.stone, { color: C.white, jitter: 0 }); b.add(extrude(sign(R), 0.02, { bevel: 0 }), M.plain, { at: [0, 0, 0.02], color: C.navy }); });
  });
  ramp(b, RAMP_OUT, 0.2);
}

export function quench(b: Batch, s: Shine): { steam: [V3, V3] } {
  const q = NOTE; ramp(b, WEDGE, 0.2); let st: [V3, V3] = [[0, 0, 0], [0, 0, 0]]; b.within(frame(q.x, 0, q.z, q.rot), () => {
    block(b, q, 0, C.pale); const y = q.h, z = q.hz + 0.02; for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) { b.at([x, 0.3, z], () => { const g = gothic(0.72, 0.82); b.add(hoop(grow(g, 0.12), g, 0.14, 0.02), M.stone, { color: C.white }); b.add(extrude(g, 0.04, { bevel: 0 }), M.plain, { color: '#4d5aa6' }); }); } for (const x of [-3.28, -1.95, -0.65, 0.65, 1.95, 3.28]) b.add(box(0.26, 1.15, 0.2, { bevel: 0.04 }), M.stone, { at: [x, 0.58, z + 0.06], color: C.white });
    // the basin: eight sides, a broad white rim, cold water, and in it, upright and half sunk, a star that was white a moment ago
    const [x0, x1, z0, z1] = [1.42, 3.22, -2.0, 2.0], mx = (x0 + x1) / 2, A = (x1 - x0) / 2 + 0.16, Z = (z1 - z0) / 2 + 0.14, sz = -0.25, oct = (k: number, y: number): V3[] => { const a = A - k, d = Z - k, c = 0.62 - k * 0.42; return [[a, y, d - c], [a, y, -d + c], [a - c, y, -d], [-a + c, y, -d], [-a, y, -d + c], [-a, y, d - c], [-a + c, y, d], [a - c, y, d]]; };
    const hoops = (a: V3[], c: V3[]): [V3, V3, V3, V3][] => a.map((p, i) => [p, a[(i + 1) % 8], c[(i + 1) % 8], c[i]]); b.at([mx, y, 0], () => { const R = [oct(0.06, -0.02), oct(0.02, 0.13), oct(0, 0.15), oct(0, 0.25), oct(0.04, 0.29), oct(0.40, 0.29), oct(0.45, 0.25), oct(0.45, 0.05)]; for (let i = 0; i + 1 < R.length; i++) b.add(quads(hoops(R[i], R[i + 1])), M.stone, { color: i < 2 ? C.pale : C.white, jitter: 0 }); b.add(quads(hoops(oct(0.452, 0.175), oct(0.462, 0.125))), M.gold, { color: C.gold, jitter: 0 });
      const W = oct(0.455, 0.14), o: V3 = [0, 0.14, 0], star = b.point([0, 0, sz]); s.add(quads(W.map((p, i): [V3, V3, V3, V3] => [o, p, W[(i + 1) % 8], o])), b.matrix, '#ffffff', 'pool', { k: 2, raw: [star[0], star[2], 0], at: (x, _y, v) => [0, x * x + v * v < 1e-4 ? 0 : 1] });
      const S = Array.from({ length: 16 }, (_, i): [number, number] => { const a = -(i / 16) * Math.PI * 2, r = i % 2 ? 0.31 : i % 8 === 0 ? 1.30 : i % 4 ? 0.50 : 0.62; return [Math.sin(a) * r, Math.cos(a) * r]; }); b.at([-0.05, 0.36, sz], [-0.50, 0.12 - q.rot, 0.12], () => s.add(extrude(S, 0.24, { bevel: 0.08 }), b.matrix, C.star, 'ingot', { k: 1, at: (_x, v) => [0, (v + 0.66) / 1.25] })); st = [b.point([0.42, 0.34, sz - 1.0]), b.point([0.50, 0.34, sz + 0.4])]; });
  }); return { steam: st };
}
void local;
