/** The lower town: what was built when there was no more room on top. Four homes on shelves of slate under the front edge, eleven lit windows, a stair of planks, and the pipes of the whole town, which drip into the clouds. */
import { ball, beam, box, cyl, hipRoof, lathe, ring, rope, shade, tube, type Batch, type V3 } from '@/kit';
import { HZ } from './plan';
import { win } from './facade';
import { DRIPS } from './town';
import { HOMES, STAIR, type Home } from './isle';
import type { Panes, SceneName } from './rooms';

const WHO: SceneName[] = ['reader', 'pots', 'cat', 'violin', 'books', 'plants', 'granny', 'none', 'wave', 'books', 'plants'], TINT = ['#ffcf88', '#ffb45e', '#ffd894', '#ff9d72'];
function home(b: Batch, P: Panes, h: Home, no: { n: number }): void {
  const w2 = h.w / 2, T = '#f0e4cc', beamC = '#4a2c48'; b.at([h.x, h.y, h.z], 0, () => {
    b.add(box(h.w, h.h, h.d, { bevel: 0.04 }), 'plaster', { at: [0, h.h / 2, h.d / 2 - 0.5], color: h.wall, jitter: 0.02 }); const zf = h.d - 0.5; b.add(box(h.w + 0.5, 0.14, h.d + 1.2, { bevel: 0.03 }), 'wood.old', { at: [0, 0.02, h.d / 2 - 0.1], color: '#a8846a' });
    for (const x of [-w2 + 0.06, 0, w2 - 0.06]) if (h.panes !== 3 || x !== 0) b.add(box(0.13, h.h, 0.1, { bevel: 0.015 }), 'wood.dark', { at: [x, h.h / 2, zf + 0.02], color: beamC }); for (const y of h.floors > 1 ? [0.1, h.h / 2, h.h - 0.06] : [0.1, h.h - 0.06]) b.add(box(h.w, 0.12, 0.1, { bevel: 0.015 }), 'wood.dark', { at: [0, y, zf + 0.025], color: beamC });
    const per = h.panes / h.floors, fh = h.h / h.floors; for (let f = 0; f < h.floors; f++) for (let k = 0; k < per; k++) { const x = ((k + 0.5) / per - 0.5) * (h.w - 0.3); b.at([0, 0, zf + 0.17], 0, () => win(b, P, { x, y: f * fh + 0.52, w: 0.62, h: 0.86, panes: [2, 2], head: 'none', sill: 'wood', scene: WHO[no.n % WHO.length], tint: TINT[no.n % 4], lit: 1.15, curtain: no.n % 3 ? null : '#c8384a', open: 0.7 }, { frame: T, trim: T })); no.n++; }
    // a rail round the shelf, a roof with lifted corners, a lantern under the eave, struts down to the rock
    for (let k = 0; k <= 4; k++) { const x = (k / 4 - 0.5) * (h.w + 0.3); b.add(box(0.07, 0.5, 0.07, { bevel: 0.01 }), 'lacquer', { at: [x, 0.3, h.d + 0.38], color: '#b8323e' }); } b.add(box(h.w + 0.5, 0.06, 0.08, { bevel: 0.015 }), 'lacquer', { at: [0, 0.56, h.d + 0.38], color: '#b8323e' });
    hipRoof(b, { at: [0, h.h, h.d / 2 - 0.5], w: h.w, d: h.d, rise: 1.05, overEave: 0.55, curve: 0.7, lift: 0.42, cover: 'slate', color: h.roof, timber: beamC, rafters: false, tileW: 0.4, tileL: 0.36, ridgeLen: h.w * 0.5, finial: 'none' }); for (const s of [-1, 1]) b.add(ball(0.1, 8, 1.4), 'gold', { at: [s * h.w * 0.26, h.h + 1.2, h.d / 2 - 0.5] });
    b.add(lathe([[0, -0.2], [0.09, -0.2], [0.15, -0.06], [0.15, 0.06], [0.09, 0.2], [0, 0.2]], 8), ['glow.paper', { emissive: 3, flicker: 0.05 }], { at: [-w2 - 0.25, h.h - 0.42, h.d + 0.1], color: '#ffb0d4' });
    for (const s of [-1, 1]) b.add(beam([s * (w2 - 0.1), -0.02, h.d + 0.3], [s * (w2 - 0.5), -1.7, 0.5], 0.14, 0.14), 'wood.dark', { color: beamC });
  });
}
export function under(b: Batch, P: Panes): void {
  const no = { n: 0 }; for (const h of HOMES) home(b, P, h, no);
  // the stair: planks between two ropes from landing to landing
  for (let i = 0; i < STAIR.length - 1; i++) { const A = STAIR[i], C = STAIR[i + 1], d: V3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], L = Math.hypot(...d), n = Math.round(L / 0.3), yaw = Math.atan2(d[0], d[2]); if (i === 3) continue; const sag = i > 3 ? 0.5 : 0; for (let k = 0; k <= n; k++) { const t = k / n; b.add(box(0.86, 0.07, 0.27, { bevel: 0.015 }), 'wood.old', { at: [A[0] + d[0] * t, A[1] + d[1] * t - sag * 4 * t * (1 - t), A[2] + d[2] * t], rot: yaw, color: k % 2 ? '#c09a72' : '#a8846a' }); }
    const sx = Math.cos(yaw) * 0.45, sz = -Math.sin(yaw) * 0.45; for (const s of [-1, 1]) { b.add(rope([A[0] + sx * s, A[1] + 0.72, A[2] + sz * s], [C[0] + sx * s, C[1] + 0.72, C[2] + sz * s], 0.03, 0.12 + sag), 'rope', { color: '#d8b070' }); for (const q of [A, C]) b.add(cyl(0.05, 0.045, 0.86, 7), 'lacquer', { at: [q[0] + sx * s, q[1], q[2] + sz * s], color: '#b8323e' }); } }
  for (const p of [...STAIR.slice(1, 4), ...STAIR.slice(5, -1)]) { b.add(box(1.1, 0.1, 1.0, { bevel: 0.03 }), 'wood.old', { at: [p[0], p[1] - 0.04, p[2]], color: '#a8846a' }); b.add(beam([p[0] + 0.3, p[1] - 0.06, p[2] + 0.3], [p[0] + 0.1, p[1] - 1.5, p[2] - 1.1], 0.11, 0.11), 'wood.dark'); b.add(beam([p[0] - 0.3, p[1] - 0.06, p[2] + 0.3], [p[0] - 0.1, p[1] - 1.5, p[2] - 1.1], 0.11, 0.11), 'wood.dark'); }
  // pipes of copper out of the rock, each with something to say
  for (const [x, y, r] of [[-16.2, -4.4, 0.26], [4.6, -3.9, 0.3], [25.2, -4.6, 0.24]] as V3[]) { b.add(tube([[x - 1.6, y + 1.1, HZ - 1.6], [x - 1.2, y + 0.9, HZ + 0.9], [x - 0.3, y + 0.8, HZ + 1.6], [x, y + 0.3, HZ + 1.75], [x, y - 0.5, HZ + 1.75]], r, { around: 10, seg: 16 }), 'copper', { color: '#c87a52' }); for (const q of [0.24, -0.4]) b.add(ring(r + 0.03, 0.05, 14, 6), 'gold', { at: [x, y + q, HZ + 1.75] }); b.add(cyl(r * 0.8, r * 0.8, 0.02, 10), 'matte', { at: [x, y - 0.52, HZ + 1.75], color: shade('#4a5aa0', 0.5) }); for (let k = 0; k < 2; k++) DRIPS.push({ x: x + (k - 0.5) * 0.2, y: y - 0.55, z: HZ + 1.8, ground: -18 }); }
}
