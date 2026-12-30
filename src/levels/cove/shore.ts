/** Where sea meets land: ice-polished rock, skerries with skirts of wrack, driftwood, shells, stockfish racks and the animals that take an interest in them. */
import * as THREE from 'three';
import { Batch, Geo, ball, beam, log, lathe, rope, sheet, tube, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { clamp01, fbm2, smooth } from '@/core/math';

/**
 * A boulder the ice has been over: a few big flats, one long smooth back, small chips. Centred on the origin, radius ≈ r.
 * `wet` = local height of the tideline: below it the rock turns dark and green.
 */
export function boulder(r: number, seed: number | string, o: { flat?: number; long?: number; cuts?: number; detail?: number; wet?: number } = {}): Geo {
  const R = new Rng(typeof seed === 'number' ? Math.round(seed * 1000) + 17 : seed), g = Geo.from(new THREE.IcosahedronGeometry(1, o.detail ?? (r > 0.9 ? 6 : r > 0.4 ? 4 : 2)));
  const cuts = Array.from({ length: o.cuts ?? 9 }, () => { const n = new THREE.Vector3(R.gauss(), R.gauss() * 0.8 + 0.15, R.gauss()).normalize(); return { n, d: R.range(0.62, 0.92) }; }); const s = R.range(0, 90), ky = o.flat ?? 0.68, kx = o.long ?? R.range(1.0, 1.35), v = new THREE.Vector3();
  g.warp((p) => { v.set(...p); let k = 1 + 0.16 * fbm2(v.x * 1.3 + s, v.z * 1.3 + v.y * 1.7 + s, 2); for (const c of cuts) { const q = v.dot(c.n) * k; if (q > c.d) k *= 1 - (1 - c.d / q) * 0.9; } k += 0.035 * fbm2(v.x * 4.2 + s, v.z * 4.2 - v.y * 3.6, 2); p[0] = v.x * k * r * kx; p[1] = v.y * k * r * ky; p[2] = v.z * k * r; });
  g.smooth(34).remap('x'); if (o.wet !== undefined) { const w = o.wet; g.paint((x, y, z) => { const n = 0.12 * fbm2(x * 2.1 + s, z * 2.1, 2), k = 1 - smooth(w - 0.02, w + 0.3, y + n), m = Math.exp(-(((y + n - w - 0.02) / 0.13) ** 2)); return [1 - 0.66 * k + 0.02 * m, 1 - 0.6 * k + 0.09 * m, 1 - 0.68 * k - 0.05 * m]; }); } return g;
}
/** One tuft of bladder wrack: leathery ribbons that hang off the rock and stir. Grows down along −Y, away from the rock along +Z. */
export function wrack(b: Batch, len = 0.5): void {
  const R = b.rng; for (let i = 0; i < 6; i++) { const a = R.range(-0.7, 0.7), l = len * R.range(0.6, 1.15), w = R.range(0.035, 0.06), x0 = R.range(-0.13, 0.13), tw = R.range(-1.2, 1.2), out = R.range(0.06, 0.2);
    b.add(sheet(1, 5, (u, v) => { const q = (u - 0.5) * w * (1.25 - 0.7 * Math.abs(v - 0.55) * 1.6), c = Math.cos(tw * v), s = Math.sin(tw * v); return [x0 + a * l * v * 0.8 + q * c, 0.03 - l * v * 0.85, 0.02 + out * Math.sin(v * 2.4) + q * s]; }, { sway: (_u, v) => [0.05, 0, 0.05, v * 0.7] }), 'lacquer', { color: R.pick(['#6d5a1e', '#54491d', '#87691f', '#3f401f']), jitter: 0.12 });
    b.add(ball(w * 0.55, 5).move(x0 + a * l * 0.5, 0.03 - l * 0.52, 0.03 + out * 0.95), 'lacquer', { color: '#9a7a2a', bucket: 'sheet' }); }
}
/** wrack around a boulder's tideline. at = the boulder's place, g = its geometry, wet = local tideline */
export function skirt(g: Geo, m: THREE.Matrix4, wet: number, n: number, R: Rng, out: THREE.Matrix4[]): void {
  const c: number[] = []; for (let k = 0; k < g.verts; k++) { const y = g.p[k * 3 + 1]; if (Math.abs(y - wet - 0.04) < 0.13 && g.n[k * 3 + 1] > -0.2) c.push(k); } if (!c.length) return; const p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const k = R.pick(c) * 3; p.set(g.p[k], g.p[k + 1], g.p[k + 2]); const ny = g.n[k + 1]; e.set(-Math.asin(clamp01(ny)) * 0.95, Math.atan2(g.n[k], g.n[k + 2]), R.range(-0.4, 0.4), 'YXZ'); out.push(m.clone().multiply(new THREE.Matrix4().compose(p, q.setFromEuler(e), new THREE.Vector3().setScalar(R.range(0.7, 1.25))))); }
}
/** Bleached log with the stumps of its branches. */
export function driftwood(b: Batch, at: V3, rot: number, L: number, r = 0.1): void { const R = b.rng; b.at(at, [0, rot, R.range(-0.04, 0.04)], () => { b.add(log(L, r, r * 0.65, { wob: r * 0.9, seg: 7, rng: R }), 'wood.drift'); for (let i = 0; i < 3; i++) { const x = R.range(-0.4, 0.35) * L, a = R.range(-0.4, 1.4); b.add(tube([[x, 0, 0], [x + 0.08, Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6], [x + 0.2, Math.cos(a) * r * 2.6, Math.sin(a) * r * 2.8]], (t) => r * 0.36 * (1 - t * 0.6), { around: 6 }), 'wood.drift'); } }); }
/** Shells, sea glass, one starfish. */
export function shells(b: Batch, at: (R: Rng) => V3 | null, n: number): void {
  const R = b.rng, kinds: { at: V3; rot: V3; scale: number }[][] = [[], [], []]; for (let i = 0; i < n; i++) { const p = at(R); if (p) kinds[i % 3].push({ at: p, rot: [R.range(-0.4, 0.4), R.range(0, 6.28), R.range(-0.4, 0.4)], scale: R.range(0.6, 1.3) }); }
  const scallop = lathe([[0.0, 0.05], [0.05, 0.045], [0.1, 0.02], [0.12, 0]], 12, { arc: 3.6, start: -1.8, shape: (a) => 1 + 0.07 * Math.cos(a * 9), bevel: 0 }); b.instanced(kinds[0], (q) => q.add(scallop, 'ceramic', { color: '#f0dcc8', bucket: 'cut' }), { castShadow: false });
  b.instanced(kinds[1], (q) => q.add(ball(0.055, 7, 0.5).scale(1.5, 1, 0.8), 'ceramic', { at: [0, 0.015, 0], color: '#34405a' }), { castShadow: false }); b.instanced(kinds[2], (q) => q.add(ball(0.05, 6, 0.55).scale(1.2, 1, 1), 'matte', { at: [0, 0.012, 0], color: '#eee6d8' }), { castShadow: false });
}
/** A pair of split cod, tied at the tail, head down (heads go to Nigeria; these are the bodies). */
export function codPair(b: Batch): void {
  for (const s of [-1, 1]) { const R = b.rng, L = R.range(0.5, 0.62), g = new Geo(); const nu = 6, nv = 7; const base = g.verts; for (let j = 0; j <= nv; j++) { const v = j / nv, w = 0.028 + 0.085 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.02)) ** 0.8 * (v > 0.9 ? 0.75 : 1), th = 0.022 + 0.03 * Math.sin(Math.PI * v); for (let i = 0; i < nu; i++) { const a = (i / nu) * 6.283, x = Math.cos(a) * th, z = Math.sin(a) * w; g.v(x + s * (0.045 + 0.05 * v), -0.04 - v * L, z, Math.cos(a), 0, Math.sin(a) * 0.5, x * 3, v * L, z); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * nu + i, c = base + j * nu + ((i + 1) % nu); g.quad(a, c, c + nu, a + nu); } g.smooth(); g.sway = []; for (let k = 0; k < g.verts; k++) g.sway.push(0.1, 0, 0.04, clamp01(-g.p[k * 3 + 1] / 0.6)); b.add(g, 'leather', { color: R.pick(['#c9a468', '#b98f55', '#d3b37c']), jitter: 0.16 });
    b.add(sheet(2, 1, (u, v) => [s * 0.03 + (u - 0.5) * 0.02, 0.07 - v * 0.12, (u - 0.5) * 0.17 * (1 - v * 0.7)]), 'leather', { color: '#a88250', bucket: 'sheet' }); }
}
/** Hjell: poles lashed in A-frames, rails, and the winter's catch. Long axis X. Returns nothing; fish are instanced. */
export function rack(b: Batch, L: number, o: { rows?: number; h?: number; fish?: number } = {}): void {
  const R = b.rng, h = o.h ?? 2.35, rows = o.rows ?? 3, half = 0.82, n = Math.max(2, Math.round(L / 1.8)); const pole = (a: V3, c: V3, r: number): void => { const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), l = d.length(); const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); b.add(log(l, r, r * 0.8, { rng: R }), 'log.old', { m, color: '#9b8c78' }); };
  for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * L; for (const s of [-1, 1]) pole([x + R.range(-0.05, 0.05), -0.15, s * half], [x, h + 0.25, -s * 0.12], 0.055); b.add(rope([x - 0.07, h + 0.05, 0.05], [x + 0.07, h + 0.12, -0.05], 0.05, 0, { around: 6 }), 'rope'); pole([x, h * 0.45, -half * 0.55], [x, h * 0.45, half * 0.55], 0.04); }
  pole([-L / 2 - 0.3, h + 0.16, 0], [L / 2 + 0.3, h + 0.16, 0], 0.055); const places: { at: V3; rot: number; scale: number }[] = [];
  for (let r = 0; r < rows; r++) { const y = h * (0.98 - r * 0.24), z0 = half * (1 - y / (h + 0.25)) + 0.02; for (const s of [-1, 1]) { pole([-L / 2 - 0.25, y, s * z0], [L / 2 + 0.25, y, s * z0], 0.04); const m = Math.round(L * (o.fish ?? 3.6)); for (let k = 0; k < m; k++) if (!R.chance(0.08)) places.push({ at: [((k + 0.5) / m - 0.5) * L + R.range(-0.04, 0.04), y + 0.03, s * z0], rot: R.range(-0.95, 0.95) + (R.chance(0.25) ? Math.PI / 2 : 0), scale: R.range(0.72, 1.12) }); } }
  b.instanced(places, (q) => codPair(q), { ground: null }); b.add(beam([-L * 0.5, 0.05, half + 0.02], [-L * 0.2, h * 0.9, 0.2], 0.05), 'wood.old');
}
/** Sits, stares, plans. Facing +Z. */
export function cat(b: Batch, fur = '#c9782e', bib = '#f0e6d4'): void {
  b.add(ball(0.17, 14, 1.2).scale(0.92, 1, 1.08), 'felt', { at: [0, 0.19, -0.03], color: fur }); b.add(ball(0.115, 12, 1.35), 'felt', { at: [0, 0.25, 0.07], color: bib }); for (const s of [-1, 1]) { b.add(ball(0.09, 10).scale(0.8, 0.85, 1.25), 'felt', { at: [s * 0.12, 0.08, 0.03], color: fur }); b.add(tube([[s * 0.055, 0.24, 0.11], [s * 0.058, 0.1, 0.145], [s * 0.058, 0.03, 0.16]], 0.036, { around: 7 }), 'felt', { color: fur }); b.add(ball(0.04, 8, 0.7), 'felt', { at: [s * 0.058, 0.028, 0.18], color: bib }); }
  b.node('cathead', [0, 0.43, 0.075], 0, (q) => { q.add(ball(0.125, 14, 0.88), 'felt', { color: fur }); q.add(ball(0.06, 9, 0.7), 'felt', { at: [0, -0.035, 0.095], color: bib }); q.add(ball(0.014, 6), 'matte', { at: [0, -0.015, 0.153], color: '#c0605a' }); for (const s of [-1, 1]) { q.add(lathe([[0.05, 0], [0.028, 0.055], [0.004, 0.1]], 4, { bevel: 0.004 }).scale(1, 1, 0.5), 'felt', { at: [s * 0.07, 0.08, 0.0], rot: [0, 0, -s * 0.24], color: fur }); q.add(ball(0.021, 8), 'lacquer', { at: [s * 0.047, 0.02, 0.105], color: '#c8b13a' }); q.add(ball(0.011, 6).scale(0.5, 1.3, 1), 'lacquer', { at: [s * 0.049, 0.02, 0.122], color: '#0c0b0a' }); } }, (o, t) => { const look = Math.sin(t * 0.31) > 0.55 ? 1 : 0; o.rotation.y += ((look ? 0.9 : 0) - o.rotation.y) * 0.05; o.rotation.x = -0.32 + 0.03 * Math.sin(t * 0.9); });
  b.node('cattail', [0.02, 0.06, -0.17], 0, (q) => q.add(tube([[0, 0, 0], [0.12, 0.0, -0.1], [0.26, 0.02, -0.02], [0.3, 0.05, 0.12], [0.27, 0.1, 0.2]], (t) => 0.036 - 0.01 * t, { around: 7 }), 'felt', { color: fur }), (o, t) => { o.rotation.y = 0.16 * Math.sin(t * 1.7) * Math.max(0, Math.sin(t * 0.37)); });
}

/** Low posts with a slack rope on the seaward side of the low road, driftwood along the landward one. pts = [x, y, z] posts in order. */
export function ropeRail(b: Batch, pts: V3[]): void {
  const R = b.rng, tops: V3[] = []; for (const [x, y, z] of pts) { const h = R.range(0.55, 0.72), lx = R.range(-0.07, 0.07), lz = R.range(-0.07, 0.07); b.add(tube([[x, y - 0.4, z], [x + lx * 0.4, y + h * 0.5, z + lz * 0.4], [x + lx, y + h, z + lz]], (t) => 0.085 - 0.012 * t, { around: 8 }), 'wood.drift', { jitter: 0.1 }); b.add(rope([x + lx - 0.085, y + h - 0.12, z + lz], [x + lx + 0.085, y + h - 0.1, z + lz], 0.03, 0, { around: 5 }), 'rope'); tops.push([x + lx, y + h - 0.11, z + lz]); }
  for (let i = 0; i < tops.length - 1; i++) b.add(rope(tops[i], tops[i + 1], 0.024, 0.2, { around: 5 }), 'rope');
}
