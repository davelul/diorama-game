/** A small stave church, twelve paces by eight: aisle, nave, ridge turret with the bell. Local frame: ground at y = 0, portal toward +Z. Joinery shared with the big one of the tower game. */
import { Batch, ball, box, extrude, lathe, stone, tube, window, lantern, type V3 } from '@/kit';
import { bell, cross, gable, post, skirt, staves } from '@/levels/stave/church';
import { HONEY, TAR, TAR_WARM } from '@/levels/stave/carving';
import type { MakeBell } from './art';

const F = 0.5, A = { x: 3.2, z0: -3.9, z1: 4.3 }, N = { x: 1.85, z0: -2.7, z1: 3.1 }, Y = { a: 2.9, s: 4.5, n: 6.3, r: 9.3 };
/** `swing` gives the angle of the bell, radians */
export function church(b: Batch, swing: MakeBell): void {
  const R = b.rng, S = { tw: 0.52, tl: 0.46 }, box4 = (hx: number, z0: number, z1: number, y0: number, y1: number): void => { staves(b, [-hx, z1], [hx, z1], y0, y1, { w: 0.42 }); staves(b, [hx, z1], [hx, z0], y0, y1, { w: 0.42 }); staves(b, [hx, z0], [-hx, z0], y0, y1, { w: 0.42 }); staves(b, [-hx, z0], [-hx, z1], y0, y1, { w: 0.42 }); };
  // boulders under the sill
  const foot = (ax: number, az: number, bx: number, bz: number): void => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.95); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.add(stone((L / n) * 1.05, 0.72, 0.7, { rng: R, round: 0.7, detail: 2 }), 'granite', { at: [ax + (bx - ax) * t, 0.16, az + (bz - az) * t], rot: Math.atan2(-(bz - az), bx - ax), color: '#9aa0ac', jitter: 0.08, top: 'moss', topAmount: 0.4 }); } };
  foot(-A.x, A.z1, -1.2, A.z1); foot(1.2, A.z1, A.x, A.z1); foot(A.x, A.z1, A.x, A.z0); foot(-A.x, A.z0, -A.x, A.z1); foot(A.x, A.z0, -A.x, A.z0); b.add(box(A.x * 2, 0.12, A.z1 - A.z0), 'wood.tar', { at: [0, F - 0.05, (A.z0 + A.z1) / 2], color: TAR_WARM });
  // aisle, with a round-arched door standing open and small lit windows
  staves(b, [-A.x, A.z1], [-0.85, A.z1], F, Y.a, { w: 0.4 }); staves(b, [0.85, A.z1], [A.x, A.z1], F, Y.a, { w: 0.4 }); staves(b, [A.x, A.z1], [A.x, A.z0], F, Y.a, { w: 0.42 }); staves(b, [-A.x, A.z0], [-A.x, A.z1], F, Y.a, { w: 0.42 }); staves(b, [A.x, A.z0], [-A.x, A.z0], F, Y.a, { w: 0.42 });
  for (const x of [-A.x, A.x]) for (const z of [A.z0, A.z1]) post(b, x, z, F - 0.1, Y.a + 0.1, 0.18); for (const s of [-1, 1]) for (const z of [-2.2, 0.2, 2.6]) window(b, { at: [s * (A.x + 0.07), F + 1.0, z], rot: (s * Math.PI) / 2, w: 0.5, h: 0.8, arch: true, style: 'church', lit: 1, frame: HONEY, surface: 'wood.tar', proud: true });
  skirt(b, A.x + 0.55, A.z0 - 0.55, A.z1 + 0.55, N.x, N.z0, N.z1, Y.a - 0.1, Y.s, { moss: 0.55, ...S });
  box4(N.x, N.z0, N.z1, Y.s - 0.2, Y.n + 0.1); for (const x of [-N.x, N.x]) for (const z of [N.z0, N.z1]) post(b, x, z, Y.s - 0.3, Y.n + 0.1, 0.15);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) window(b, { at: [s * (N.x + 0.06), Y.s + 0.55, N.z0 + ((i + 0.5) / 4) * (N.z1 - N.z0)], rot: (s * Math.PI) / 2, w: 0.5, h: 0.5, round: true, style: 'church', lit: 1, frame: HONEY, surface: 'wood.tar', proud: true });
  for (const s of [-1, 1]) window(b, { at: [s * 1.05, Y.s + 0.5, N.z1 + 0.06], w: 0.5, h: 0.5, round: true, style: 'church', lit: 1.1, frame: HONEY, surface: 'wood.tar', proud: true });
  gable(b, N.x, N.z0, N.z1, Y.n, Y.r, { dragons: [true, true], ds: 1.7, og: 0.6, moss: 0.4, crest: 0.6, ...S }); for (const s of [1, -1]) { const w = N.x, z = s > 0 ? N.z1 : N.z0, tri = (t: number): number => Y.n + 0.02 + (Y.r - Y.n - 0.2) * (1 - Math.abs(t * 2 - 1)); if (s > 0) staves(b, [-w, z], [w, z], Y.n - 0.1, tri, { w: 0.4 }); else staves(b, [w, z], [-w, z], Y.n - 0.1, tri, { w: 0.4 }); }
  window(b, { at: [0, Y.n + 0.5, N.z1 + 0.08], w: 0.95, h: 0.95, round: true, style: 'church', lit: 1.2, frame: HONEY, surface: 'wood.tar', proud: true });
  // porch
  const zf = 5.5, w = 1.35; for (const s of [-1, 1]) { b.at([s * w, 0, (A.z1 + zf) / 2], (s * Math.PI) / 2, () => staves(b, [-(zf - A.z1) / 2, 0], [(zf - A.z1) / 2, 0], F, F + 2.1, { w: 0.4 })); post(b, s * w, zf, F - 0.1, F + 2.3, 0.17, HONEY); } b.add(box(w * 2 + 0.3, 0.12, zf - A.z1 + 0.5), 'wood.tar', { at: [0, F - 0.04, (A.z1 + zf) / 2], color: TAR_WARM });
  gable(b, w, A.z1 - 0.9, zf, F + 2.25, F + 4.1, { over: 0.42, og: 0.42, dragons: [true, false], ds: 1.15, crest: 0.4, ...S }); { const tri = (t: number): number => F + 2.25 + 1.65 * (1 - Math.abs(t * 2 - 1)); staves(b, [-w, zf - 0.05], [w, zf - 0.05], F + 2.1, tri, { w: 0.34, color: TAR_WARM }); } cross(b, [0, F + 2.55, zf + 0.08], 0.95);
  for (let i = 0; i < 2; i++) b.add(stone(2.7 + i * 0.5, 0.26, 0.8, { rng: R, round: 0.3, detail: 2 }), 'granite', { at: [0, 0.28 - i * 0.2, zf + 0.35 + i * 0.5], color: '#a4a8b2' });
  // light from inside, painted on a warm back wall you see through the door
  b.add(extrude([[-0.85, 0], [0.85, 0], [0.85, 1.5], [0.5, 2.1], [0, 2.3], [-0.5, 2.1], [-0.85, 1.5]], 0.06), ['glow', { emissive: 1.5, night: 0.9 }], { at: [0, F, A.z1 - 0.3], color: '#ff9a3c' });
  b.add(extrude([[-0.5, 0], [0.5, 0], [0.5, 1.15], [0.3, 1.6], [0, 1.75], [-0.3, 1.6], [-0.5, 1.15]], 0.04), ['glow', { emissive: 1.9, night: 0.9 }], { at: [0, F, A.z1 - 0.25], color: '#ffe2a0' }); b.add(box(0.07, 0.5, 0.04), 'wood.tar', { at: [0, F + 1.05, A.z1 - 0.2], color: TAR }); b.add(box(0.3, 0.07, 0.04), 'wood.tar', { at: [0, F + 1.14, A.z1 - 0.2], color: TAR }); b.add(box(0.62, 0.5, 0.05), 'wood.tar', { at: [0, F + 0.25, A.z1 - 0.2], color: TAR_WARM });
  for (const s of [-1, 1]) b.add(box(0.78, 2.0, 0.09), 'wood.tar', { at: [s * 1.02, F + 1.0, A.z1 + 0.42], rot: [0, s * 1.05, 0], color: HONEY }); // the leaves stand open for (const s of [-1, 1]) lantern(b, { at: [s * (w + 0.1), F + 1.95, zf + 0.1], kind: 'hang', light: 0 });
  b.light([0, 1.9, zf + 1.2], { color: '#ffb562', intensity: 46, radius: 15, priority: 3 }); for (const s of [-1, 1]) b.light([s * 5, 1.6, 0], { color: '#ffb060', intensity: 16, radius: 9 });
  // turret: four posts, the bell between them, and a spire far too proud for the size of the parish
  const y0 = Y.r - 0.5, t = 1.05, y1 = y0 + 2.5, zc = 0.9; b.at([0, 0, zc], 0, () => {
    for (let k = 0; k < 4; k++) b.at([0, 0, 0], (k * Math.PI) / 2, () => { staves(b, [-t, t], [t, t], y0 - 0.5, y0 + 0.62, { w: 0.36 }); b.add(box(t * 2 + 0.2, 0.13, 0.18), 'wood.tar', { at: [0, y0 + 0.66, t], color: HONEY }); b.add(box(t * 2 + 0.2, 0.18, 0.2), 'wood.tar', { at: [0, y1, t], color: TAR_WARM }); });
    for (const x of [-t, t]) for (const z of [-t, t]) post(b, x, z, y0, y1 + 0.05, 0.13); b.add(tube([[-t, y1 - 0.1, 0], [t, y1 - 0.1, 0]], 0.1, { around: 7 }), 'wood.tar', { color: HONEY });
    b.node('bell', [0, y1 - 0.16, 0], 0, (n) => { bell(n, 0.72); }, (o, tm, dt) => { o.rotation.x = swing(tm, dt); });
    const e = t + 0.5, tip = y1 + 5.0; skirt(b, e, -e, e, 0.4, -0.4, 0.4, y1, y1 + 2.0, { moss: 0.2, tw: 0.44, tl: 0.42, rafters: 2 }); b.add(lathe([[0.62, 0], [0.4, 0.6], [0.2, 1.7], [0.06, 2.8], [0, 2.85]], 8), 'shingle.tar', { at: [0, y1 + 1.85, 0], color: '#5a4a40' });
    b.add(ball(0.17, 10), 'gold', { at: [0, tip - 0.35, 0] }); cross(b, [0, tip - 0.3, 0], 1.2);
  }); b.light([0, y0 + 1.4, zc + 1.7], { color: '#ffc070', intensity: 10, radius: 7 });
}
/** what stands about in a churchyard: crosses, slabs, and small red lights that somebody still fills */
export function yard(b: Batch, at: (x: number, z: number, y?: number) => V3, cx: number, cz: number): void {
  const R = b.rng, RED = '#ff7a3a'; const list: [number, number, 'cross' | 'slab'][] = [[-6.4, 2.4, 'cross'], [-8.2, 0.6, 'slab'], [-6.6, -2.2, 'slab'], [-8.6, -4, 'cross'], [6.6, -1.4, 'cross'], [8.4, -3.2, 'slab'], [6.2, -4.6, 'slab'], [-9.8, 3.2, 'slab']];
  for (const [x, z, k] of list) b.at(at(cx + x, cz + z), [R.range(-0.08, 0.08), R.range(-0.3, 0.3), R.range(-0.13, 0.13)], () => {
    if (k === 'cross') { b.add(box(0.2, 1.5, 0.14), 'wood.old', { at: [0, 0.68, 0], color: '#8d8478' }); b.add(box(0.95, 0.2, 0.13), 'wood.old', { at: [0, 1.0, 0.01], color: '#8d8478' }); } else b.add(extrude([[-0.45, -0.2], [0.45, -0.2], [0.45, 0.75], [0.25, 1.0], [0, 1.08], [-0.25, 1.0], [-0.45, 0.75]], 0.22, { smooth: 30 }), 'granite', { color: '#a0a6b4', top: 'moss', topAmount: 0.5 });
    b.add(stone(0.95, 0.28, 1.5, { rng: R, round: 0.8, detail: 2 }), 'moss', { at: [0, 0, 0.9], color: '#5f8f58' }); if (R.chance(0.7)) { b.add(lathe([[0, 0], [0.13, 0], [0.14, 0.26], [0.08, 0.34], [0, 0.34]], 9), 'glow', { at: [0.3, 0.02, 0.45], color: RED }); }
  });
}
