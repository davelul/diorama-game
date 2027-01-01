/** Story and company: a tapir who has found the best spot, spouts that still run, lamps shaped like drops. */
import { Batch, ball, box, cyl, extrude, lathe, tube, type V3 } from '@/kit';
import { JADE, LIME, LIME_COOL, dropShape, marker, stela } from './carve';
import { DAISES, HALF, MOUTHS, PLAZA, TIERS, WAY, ground, masonry, roadA, roadB, roadY, toWorld } from './land';

/** asleep on its belly, chin in the shallows. About 1.7 long, nose toward +Z */
export function tapir(b: Batch): void {
  const dark = '#38323a', pale = '#d9d2c4', S = 'felt';
  b.node('tapir', [0, 0, 0], 0, (q) => {
    const body = lathe([[0, -0.72], [0.16, -0.68], [0.3, -0.52], [0.385, -0.25], [0.4, 0.05], [0.35, 0.34], [0.26, 0.55], [0.2, 0.66], [0, 0.7]], 26).rot(Math.PI / 2, 0, 0).scale(1, 0.92, 1); body.paint((_x, _y, z) => (z > 0.24 - 0.05 * Math.sin(_x * 12) || z < -0.6 ? [0.055, 0.05, 0.062] : [0.72, 0.68, 0.6])); q.add(body, S, { at: [0, 0.32, -0.1], color: '#ffffff', jitter: 0 });
    for (const s of [-1, 1]) { q.add(ball(0.2, 14).scale(0.62, 0.95, 1.25), S, { at: [s * 0.33, 0.2, -0.42], rot: [0, s * 0.2, 0], color: '#cfc8ba' }); q.add(tube([[s * 0.36, 0.1, -0.5], [s * 0.42, 0.06, -0.22], [s * 0.4, 0.05, -0.04]], (t) => 0.085 - 0.02 * t, { around: 9 }), S, { color: dark }); q.add(tube([[s * 0.26, 0.2, 0.3], [s * 0.33, 0.07, 0.42], [s * 0.3, 0.05, 0.68]], (t) => 0.1 - 0.035 * t, { around: 9 }), S, { color: dark }); q.add(ball(0.06, 9, 0.6).scale(1, 1, 1.3), S, { at: [s * 0.3, 0.045, 0.72], color: '#1f1b20' }); } q.add(ball(0.05, 8), S, { at: [0, 0.4, -0.84], color: pale });
  }, (o, t) => { const k = Math.sin(t * 1.15); o.scale.set(1 + 0.012 * k, 1 + 0.03 * k, 1); });
  b.node('tapirhead', [0, 0.36, 0.56], 0, (q) => {
    q.add(lathe([[0, -0.2], [0.17, -0.16], [0.215, 0.02], [0.185, 0.2], [0.135, 0.36], [0.11, 0.46], [0.085, 0.52], [0, 0.54]], 20).rot(Math.PI / 2, 0, 0).warp((p) => { p[1] += -0.1 * Math.max(0, p[2]) - 0.35 * Math.max(0, p[2] - 0.3) ** 1.2; p[1] *= 1.06; }).smooth(), S, { color: dark, jitter: 0 }); q.add(tube([[0, -0.02, 0.44], [0, -0.06, 0.58], [0, -0.16, 0.65], [0.02, -0.24, 0.64]], (t) => 0.09 - 0.03 * t, { around: 10 }), S, { color: '#4a4048' }); q.add(ball(0.055, 10, 0.55), S, { at: [0.02, -0.245, 0.64], color: '#6d5a60' });
    for (const s of [-1, 1]) { q.add(tube([[s * 0.165, 0.06, 0.16], [s * 0.18, 0.042, 0.2], [s * 0.168, 0.058, 0.24]], 0.016, { around: 5 }), S, { color: '#0d0b0e' }); q.at([s * 0.15, 0.17, -0.06], [0, s * 0.3, s * -0.35], () => { q.add(ball(0.09, 12).scale(0.75, 1.15, 0.36), S, { at: [0, 0.07, 0], color: dark }); q.add(ball(0.05, 8).scale(0.8, 0.5, 0.45), S, { at: [0, 0.155, 0], color: '#efe9dc' }); }); }
  }, (o, t) => { const n = Math.max(0, Math.sin(t * 0.23)) ** 24; o.rotation.set(0.14 + 0.02 * Math.sin(t * 1.15 - 0.5) - 0.16 * n, 0.1 * n, 0); });
}

/** the drop on top of these markers is amber: at night they show where the edge is */
export function lamps(b: Batch): V3[] {
  const at: V3[] = []; const lit = (x: number, y: number, z: number, rot: number, h: number, strong = 1): void => { b.at([x, y, z], rot, () => { marker(b, { h, broken: true }); b.add(lathe([[0, 0], [0.2, 0], [0.23, 0.05], [0.2, 0.1], [0.12, 0.12]], 14), 'brass', { at: [0, h - 0.02, 0], color: '#a88446' }); b.add(lathe([[0, 0], [0.09, 0.02], [0.155, 0.11], [0.16, 0.18], [0.115, 0.29], [0.05, 0.38], [0, 0.44]], 14, { crease: 60 }), 'glow', { at: [0, h + 0.08, 0], color: '#ffae4a', jitter: 0 }); b.light([0, h + 0.42, 0], { color: '#ffb050', intensity: 13 * strong, radius: 7.5, night: 1, flicker: 0.12, priority: 1 }); }); at.push([x, y + h + 0.3, z]); };
  const put = (p: typeof roadA, i: number, s: number, side: number): void => { const q = p.at(s, side * (HALF - 0.12)), y = roadY(i, s); if (DAISES.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < d.r + 0.3)) return; lit(q.x, y - 0.06, q.z, Math.atan2(-q.tz * side, q.tx * side), 0.52); };
  for (let k = 0; k < 6; k++) put(roadA, 0, MOUTHS[0].s + 4 + k * 7.9, k % 2 ? 1 : -1); for (let k = 0; k < 4; k++) { const s = WAY.s0 + 1.5 + k * 6.4; put(roadA, 0, s, 1); put(roadA, 0, s, -1); } for (let k = 0; k < 7; k++) put(roadB, 1, MOUTHS[1].s + 4.5 + k * 7.6, k % 2 ? -1 : 1);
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
  const R = b.rng, on = (x: number, z: number): V3 => [x, Math.max(ground(x, z), masonry(x, z)), z]; b.at(on(-21.6, 9.4), 0.9, () => stela(b, 2.1)); b.at(on(26.4, 21.0), -0.4, () => { b.add(box(0.9, 0.36, 1.9, { bevel: 0.06 }), 'limestone', { at: [0, 0.12, 0], rot: [0.08, 0, 0.05], color: LIME_COOL, top: 'moss', topAmount: 0.5 }); });
  for (const [lx, lz, c] of [[-1.7, 4.75, '#d6247f'], [-1.35, 4.85, '#e8d9b0'], [1.55, 4.8, '#d6247f'], [1.95, 4.7, '#4f9486']] as const) { b.at([...on(...toWorld(lx, lz))] as V3, R.range(0, 6), () => { b.add(lathe([[0, 0], [0.09, 0], [0.13, 0.05], [0.15, 0.1], [0.13, 0.1], [0.1, 0.05], [0, 0.04]], 14), 'terracotta', { color: '#a5613c' }); for (let k = 0; k < 5; k++) b.add(ball(0.035, 7), 'matte', { at: [Math.sin(k * 1.3) * 0.06, 0.09, Math.cos(k * 1.3) * 0.06], color: c }); }); }
}
