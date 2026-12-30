/** Story and company: a tapir who has found the best spot, a camera whose owner has not come back, spouts that still run, lamps shaped like drops. */
import { Batch, ball, box, cyl, extrude, lathe, log, prism, ring, rope, sheet, tube, type V3 } from '@/kit';
import { JADE, LIME, LIME_COOL, VERDI, disc, dropShape, marker, ripple, rr, stela } from './carve';
import { DAISES, HALF, PLAZA, TIERS, WAY, ground, masonry, roadA, roadB, roadY, toWorld } from './land';
import { tone } from './masonry';

/** asleep on its belly, chin in the shallows. About 1.7 long, nose toward +Z */
export function tapir(b: Batch): void {
  const dark = '#38323a', pale = '#d9d2c4', S = 'felt';
  b.node('tapir', [0, 0, 0], 0, (q) => {
    const body = lathe([[0, -0.72], [0.16, -0.68], [0.3, -0.52], [0.385, -0.25], [0.4, 0.05], [0.35, 0.34], [0.26, 0.55], [0.2, 0.66], [0, 0.7]], 26).rot(Math.PI / 2, 0, 0).scale(1, 0.92, 1); body.paint((_x, _y, z) => (z > 0.24 - 0.05 * Math.sin(_x * 12) || z < -0.6 ? [0.055, 0.05, 0.062] : [0.72, 0.68, 0.6])); q.add(body, S, { at: [0, 0.32, -0.1], color: '#ffffff', jitter: 0 });
    for (const s of [-1, 1]) { q.add(ball(0.2, 14).scale(0.62, 0.95, 1.25), S, { at: [s * 0.33, 0.2, -0.42], rot: [0, s * 0.2, 0], color: '#cfc8ba' }); q.add(tube([[s * 0.36, 0.1, -0.5], [s * 0.42, 0.06, -0.22], [s * 0.4, 0.05, -0.04]], (t) => 0.085 - 0.02 * t, { around: 9 }), S, { color: dark }); q.add(tube([[s * 0.26, 0.2, 0.3], [s * 0.33, 0.07, 0.42], [s * 0.3, 0.05, 0.68]], (t) => 0.1 - 0.035 * t, { around: 9 }), S, { color: dark }); q.add(ball(0.06, 9, 0.6).scale(1, 1, 1.3), S, { at: [s * 0.3, 0.045, 0.72], color: '#1f1b20' }); } q.add(ball(0.05, 8), S, { at: [0, 0.4, -0.84], color: pale });
  }, (o, t) => { const k = Math.sin(t * 1.15); o.scale.set(1 + 0.012 * k, 1 + 0.03 * k, 1); });
  b.node('tapirhead', [0, 0.36, 0.56], 0, (q) => {
    q.add(lathe([[0, -0.2], [0.17, -0.16], [0.215, 0.02], [0.185, 0.2], [0.135, 0.36], [0.11, 0.46], [0.085, 0.52], [0, 0.54]], 20).rot(Math.PI / 2, 0, 0).warp((p) => { p[1] += -0.1 * Math.max(0, p[2]) - 0.35 * Math.max(0, p[2] - 0.3) ** 1.2; p[1] *= 1.06; }).smooth(), S, { color: dark, jitter: 0 }); q.add(tube([[0, -0.02, 0.44], [0, -0.06, 0.58], [0, -0.16, 0.65], [0.02, -0.24, 0.64]], (t) => 0.09 - 0.03 * t, { around: 10 }), S, { color: '#4a4048' }); q.add(ball(0.055, 10, 0.55), S, { at: [0.02, -0.245, 0.64], color: '#6d5a60' });
    for (const s of [-1, 1]) { q.add(tube([[s * 0.165, 0.06, 0.16], [s * 0.18, 0.042, 0.2], [s * 0.168, 0.058, 0.24]], 0.012, { around: 5 }), 'matte', { color: '#0d0b0e' }); }
  }, (o, t) => { const n = Math.max(0, Math.sin(t * 0.23)) ** 24; o.rotation.set(0.14 + 0.02 * Math.sin(t * 1.15 - 0.5) - 0.16 * n, 0.1 * n, 0); });
  for (const s of [-1, 1]) b.node('tapirear' + s, [s * 0.15, 0.53, 0.5], [0, s * 0.3, s * -0.35], (q) => { q.add(ball(0.09, 12).scale(0.75, 1.15, 0.36), S, { at: [0, 0.07, 0], color: dark }); q.add(ball(0.05, 8).scale(0.8, 0.5, 0.45), S, { at: [0, 0.155, 0], color: '#efe9dc' }); }, (o, t) => { const f = (t * 0.31 + (s > 0 ? 0.4 : 0)) % 1; o.rotation.x = f < 0.06 ? 0.6 * Math.sin((f / 0.06) * Math.PI * 4) : 0; });
}

/** plate camera on a tripod: bellows, dark cloth, brass lens, and the hat on top so that it will not be forgotten */
export function plateCamera(b: Batch): void {
  const wood = '#8a4a26', H = 1.28; for (const a of [0.1, 2.2, 4.1]) { const x = Math.sin(a), z = Math.cos(a); b.add(tube([[x * 0.09, H, z * 0.09], [x * 0.3, H * 0.52, z * 0.3]], 0.036, { around: 6 }), 'wood.rough', { color: '#a4713f' }); b.add(tube([[x * 0.28, H * 0.56, z * 0.28], [x * 0.52, -0.04, z * 0.52]], 0.024, { around: 6 }), 'wood.rough', { color: '#b98550' }); b.add(ball(0.045, 8), 'brass', { at: [x * 0.29, H * 0.54, z * 0.29] }); }
  b.add(cyl(0.12, 0.12, 0.05, 16), 'brass', { at: [0, H, 0] }); b.at([0, H + 0.06, 0], [0.05, 0, 0], () => {
    b.add(box(0.4, 0.05, 0.72, { bevel: 0.012 }), 'wood.paint', { at: [0, 0.02, 0.04], color: wood }); b.add(box(0.46, 0.46, 0.13, { bevel: 0.02 }), 'wood.paint', { at: [0, 0.27, -0.26], color: wood }); b.add(box(0.36, 0.36, 0.08, { bevel: 0.015 }), 'wood.paint', { at: [0, 0.26, 0.3], color: wood });
    for (let k = 0; k < 7; k++) { const t = k / 6, w = 0.38 - 0.1 * t; b.add(box(w, w, 0.05, { bevel: 0.02 }), 'leather', { at: [0, 0.265, -0.17 + t * 0.4], color: k % 2 ? '#7a1f22' : '#5d1518', jitter: 0 }); } b.add(lathe([[0, 0], [0.1, 0], [0.1, 0.06], [0.082, 0.07], [0.082, 0.17], [0.098, 0.18], [0.098, 0.22], [0.075, 0.225], [0.06, 0.18], [0, 0.17]], 20).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, 0.26, 0.33] });
    b.add(ball(0.066, 14).scale(1, 1, 0.35), 'lacquer', { at: [0, 0.26, 0.51], color: '#10202c' }); b.add(sheet(10, 12, (u, v): V3 => { const a = (u - 0.5) * 2, r = v; const x = a * (0.27 + 0.05 * r), y = 0.52 - Math.max(0, Math.abs(a) - 0.75) * 1.5 - 0.62 * r * r, z = -0.2 - 0.38 * r + 0.03 * Math.sin(u * 19) * r; return [x, y + 0.02 * Math.sin(u * 13 + v * 5), z]; }, { thick: 0.012 }), 'silk', { color: '#25222a' });
    // the hat
    b.at([0.02, 0.51, -0.24], [0.06, 0.4, -0.09], () => { b.add(lathe([[0, 0.22], [0.1, 0.215], [0.155, 0.16], [0.17, 0.03], [0.24, 0.0], [0.31, 0.015], [0.31, 0.0], [0.17, -0.012], [0, -0.012]].reverse() as [number, number][], 26).warp((p) => { const r = Math.hypot(p[0], p[2]); if (r > 0.2) p[1] += 0.045 * Math.cos(2 * Math.atan2(p[0], p[2])) * ((r - 0.2) / 0.1); }).smooth(50), 'canvas', { color: '#d8c79a', jitter: 0 }); b.add(ring(0.168, 0.014, 24, 6), 'leather', { at: [0, 0.045, 0], color: '#5a3320' }); });
  });
  // his satchel and the notebook, one page further than last week
  b.at([0.62, 0.0, 0.2], 0.6, () => { b.add(box(0.42, 0.3, 0.17, { bevel: 0.04 }), 'leather', { at: [0, 0.15, 0], rot: [-0.2, 0, 0], color: '#8c5630' }); b.add(box(0.43, 0.18, 0.03, { bevel: 0.012 }), 'leather', { at: [0, 0.22, 0.1], rot: [-0.24, 0, 0], color: '#a0673a' }); b.add(ring(0.022, 0.008, 8, 5), 'brass', { at: [0, 0.14, 0.125], rot: [Math.PI / 2, 0, 0] }); }); b.add(box(0.26, 0.018, 0.19, { bevel: 0.004 }), 'paper', { at: [0.3, 0.02, 0.62], rot: [0, 0.4, 0.03], color: '#efe4c4' });
}

/** how he got here. Not how he left, evidently. ~2.5 long, bow toward +Z, waterline at y = 0 */
export function canoe(b: Batch): void {
  const L = 1.28, B = (u: number): number => 0.35 * (1 - Math.abs(u) ** 2.4) + 0.012, S = (u: number): number => 0.17 + 0.17 * Math.abs(u) ** 3.2, K = (u: number): number => -0.12 + 0.13 * Math.abs(u) ** 5; const hull = (inset: number) => (u0: number, v0: number): V3 => { const u = u0 * 2 - 1, a = (v0 - 0.5) * Math.PI, k = B(u) - inset * 0.7; return [Math.sign(a) * Math.pow(Math.abs(Math.sin(a)), 0.85) * Math.max(0.004, k), S(u) - (S(u) - K(u) - inset) * Math.pow(Math.cos(a), 0.6), u * (L - inset)]; };
  b.add(sheet(26, 14, hull(0), { thick: 0.022 }), 'wood.paint', { color: '#8c3a24', wear: 0.35, jitter: 0 }); b.add(sheet(26, 14, hull(0.03), { thick: 0.012 }), 'wood.rough', { color: '#c08f5a', jitter: 0 });
  for (const s of [-1, 1]) b.add(tube(Array.from({ length: 15 }, (_, i): V3 => { const u = (i / 14) * 2 - 1; return [s * B(u), S(u) + 0.008, u * L]; }), 0.021, { around: 6 }), 'wood.rough', { color: '#d9b27a', jitter: 0 });
  for (const z of [-0.62, 0.55]) b.add(box(B(z / L) * 1.94, 0.03, 0.15, { bevel: 0.01 }), 'wood.rough', { at: [0, 0.13, z], color: '#d2a769' }); for (let k = -4; k <= 4; k++) b.add(tube(Array.from({ length: 9 }, (_, i): V3 => { const u = (k * 0.2) / L * 1.05, [x, y] = hull(0.045)((u + 1) / 2, 0.08 + (i / 8) * 0.84); return [x, y, u * L]; }), 0.013, { around: 5 }), 'wood.rough', { color: '#a87a48' });
  b.at([0.1, 0.17, -0.1], [0.06, 0.18, 0.1], () => { b.add(log(1.5, 0.02, 0.02), 'wood.rough', { rot: [0, Math.PI / 2, 0], color: '#e0bd84' }); b.add(ball(0.1, 12).scale(1, 0.14, 1.9), 'wood.paint', { at: [0, 0, 0.82], color: '#e8dfc8' }); }); b.add(box(0.3, 0.17, 0.24, { bevel: 0.03 }), 'canvas', { at: [-0.05, 0.06, 0.12], rot: 0.3, color: '#b9a878' }); b.add(ring(0.1, 0.018, 16, 5), 'rope', { at: [0.02, 0.1, 0.92] }); b.add(ring(0.085, 0.018, 16, 5), 'rope', { at: [0.03, 0.13, 0.93] });
}
/** the drop on top of these markers is amber: at night they show where the edge is */
export function lamps(b: Batch): V3[] {
  const at: V3[] = []; const lit = (x: number, y: number, z: number, rot: number, h: number, strong = 1): void => { b.at([x, y, z], rot, () => { marker(b, { h, broken: true }); b.add(lathe([[0, 0], [0.2, 0], [0.23, 0.05], [0.2, 0.1], [0.12, 0.12]], 14), 'brass', { at: [0, h - 0.02, 0], color: '#a88446' }); b.add(lathe([[0, 0], [0.09, 0.02], [0.155, 0.11], [0.16, 0.18], [0.115, 0.29], [0.05, 0.38], [0, 0.44]], 14, { crease: 60 }), 'glow', { at: [0, h + 0.08, 0], color: '#ffae4a', jitter: 0 }); b.light([0, h + 0.42, 0], { color: '#ffb050', intensity: 13 * strong, radius: 7.5, night: 1, flicker: 0.12, priority: 1 }); }); at.push([x, y + h + 0.3, z]); };
  const put = (p: typeof roadA, i: number, s: number, side: number): void => { const q = p.at(s, side * (HALF - 0.12)), y = roadY(i, s); if (DAISES.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < d.r + 0.3)) return; lit(q.x, y - 0.06, q.z, Math.atan2(-q.tz * side, q.tx * side), 0.52); };
  for (let k = 0; k < 6; k++) put(roadA, 0, 3.5 + k * 8.2, k % 2 ? 1 : -1); for (let k = 0; k < 4; k++) { const s = WAY.s0 + 1.5 + k * 6.4; put(roadA, 0, s, 1); put(roadA, 0, s, -1); } for (let k = 0; k < 7; k++) put(roadB, 1, 3 + k * 8.4, k % 2 ? -1 : 1);
  for (const [lx, lz] of [[-8.9, 11.7], [8.9, 11.7], [-3.6, 11.75], [3.6, 11.75]]) { const [x, z] = toWorld(lx, lz); lit(x, PLAZA.y, z, 0.2, 0.62, 1.2); } return at;
}

/** the stepped cascade on the right-hand corner: spout, basin, spout, basin. Returns lips for the water: x, y, z, bottom, width */
export interface Trickle { x: number; y: number; z: number; to: number; w: number; dir: number }
export function cascade(b: Batch, rot: number): Trickle[] {
  const o: Trickle[] = [], spout = (lx: number, lz: number, y: number, to: number): void => { b.at([lx, y, lz], 0, () => { b.add(box(0.62, 0.2, 0.95, { bevel: 0.04 }), 'limestone', { at: [0, -0.16, 0.02], color: LIME }); for (const s of [-1, 1]) b.add(box(0.13, 0.26, 0.95, { bevel: 0.035 }), 'limestone', { at: [s * 0.27, 0.0, 0.02], color: LIME }); b.add(extrude(dropShape(0.3, 0.42), 0.12, { bevel: 0.03 }), 'limestone', { at: [0, -0.42, 0.4], color: '#d8cfb1' }); }); const [x, z] = toWorld(lx, lz + 0.5); o.push({ x, y: y + 0.02, z, to, w: 0.4, dir: (rot * 180) / Math.PI }); };
  const bowl = (lx: number, lz: number, y: number, r: number): void => { b.at([lx, y, lz], 0, () => { b.add(lathe([[0, 0.05], [r * 0.8, 0.05], [r * 0.84, 0.26], [r, 0.28], [r * 1.02, 0.16], [r * 0.92, 0], [0, 0]].reverse() as [number, number][], 22), 'limestone', { color: '#a6ab8c', top: 'moss', topAmount: 0.22 }); b.add(cyl(r * 0.83, r * 0.83, 0.03, 22), 'lacquer', { at: [0, 0.17, 0], color: '#2f6d64' }); }); };
  const [t0, t1, t2] = TIERS; spout(3.9, t2.cz + t2.hz + 0.1, t2.y1 + 0.2, t1.y1 + 0.2); bowl(3.9, t2.cz + t2.hz + 0.95, t1.y1 - 0.06, 0.52); spout(4.9, t1.cz + t1.hz + 0.1, t1.y1 + 0.2, t0.y1 + 0.2); bowl(4.9, t1.cz + t1.hz + 0.95, t0.y1 - 0.06, 0.6); spout(6.0, t0.cz + t0.hz + 0.1, t0.y1 + 0.2, PLAZA.y + 0.2); bowl(6.0, t0.cz + t0.hz + 1.0, PLAZA.y - 0.02, 0.72); return o;
}
/** little caps that hold their light until dark: on the roots, at the foot of walls, along the bank */
export function glowcaps(b: Batch, at: V3[]): void {
  const R = b.rng, all: { at: V3; rot: V3; scale: number }[] = []; for (const p of at) for (let k = R.int(3, 6); k > 0; k--) all.push({ at: [p[0] + R.range(-0.38, 0.38), p[1], p[2] + R.range(-0.38, 0.38)], rot: [R.range(-0.2, 0.2), R.range(0, 6), R.range(-0.2, 0.2)], scale: R.range(0.5, 1.15) });
  b.instanced(all, (q) => { q.add(cyl(0.022, 0.016, 0.2, 7), 'bone', { color: '#d8dcc0' }); q.add(lathe([[0, 0.17], [0.1, 0.165], [0.115, 0.19], [0.08, 0.245], [0, 0.27]], 12, { crease: 60 }), JADE, { color: '#58e0c0', jitter: 0 }); }, { ground: null, castShadow: false });
}
/** odds and ends that carry the language outwards: a stela by each gate of the jungle, an unfinished one, offerings on the altar stair */
export function relics(b: Batch): void {
  const R = b.rng, on = (x: number, z: number): V3 => [x, Math.max(ground(x, z), masonry(x, z)), z]; b.at(on(-26.6, 14.6), 1.1, () => stela(b, 2.1)); b.at(on(27.8, 9.6), -0.9, () => stela(b, 1.8)); b.at(on(26.4, 21.0), -0.4, () => { b.add(box(0.9, 0.36, 1.9, { bevel: 0.06 }), 'limestone', { at: [0, 0.12, 0], rot: [0.08, 0, 0.05], color: LIME_COOL, top: 'moss', topAmount: 0.5 }); });
  for (const [lx, lz, c] of [[-1.7, 4.75, '#d6247f'], [-1.35, 4.85, '#e8d9b0'], [1.55, 4.8, '#d6247f'], [1.95, 4.7, '#4f9486']] as const) { b.at([...on(...toWorld(lx, lz))] as V3, R.range(0, 6), () => { b.add(lathe([[0, 0], [0.09, 0], [0.13, 0.05], [0.15, 0.1], [0.13, 0.1], [0.1, 0.05], [0, 0.04]], 14), 'terracotta', { color: '#a5613c' }); for (let k = 0; k < 5; k++) b.add(ball(0.035, 7), 'matte', { at: [Math.sin(k * 1.3) * 0.06, 0.09, Math.cos(k * 1.3) * 0.06], color: c }); }); }
  void tone; void prism; void rr; void rope; void disc; void ripple; void VERDI;
}
