/** What else is down here: ornaments, plumbing, and three things that were dropped in by accident. Everything 1:1, one unit to the centimetre. */
import * as THREE from 'three';
import { Batch, ball, box, chain, coil, cyl, extrude, lathe, ring, rrect, stone, tube, type Built } from '@/kit';
import type { Geo, V2, V3 } from '@/kit/geo';
import { getLang, onLang } from '@/core/i18n';
import { clamp01, damp, lerp, noise2, smooth } from '@/core/math';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import { CURTAIN, PLACES as P, SURFACE_Y, height, roads } from './land';

const TAU = Math.PI * 2;
/** the arc the air stones lie on, from the valve across both roads to the foot of the castle */
export const ARC: [number, number] = [Math.atan2(P.valve.x - CURTAIN.x, P.valve.z - CURTAIN.z), 1.02];
export const arcAt = (t: number, r = CURTAIN.r): V3 => { const a = lerp(ARC[0], ARC[1], t), x = CURTAIN.x + Math.sin(a) * r, z = CURTAIN.z + Math.cos(a) * r; return [x, height(x, z), z]; };
const g0 = (x: number, z: number, dy = 0): V3 => [x, height(x, z) + dy, z];

function diver(b: Batch): { helmet: V3 } {
  let helmet: V3 = [0, 0, 0];
  b.at(g0(P.diver.x, P.diver.z, -0.06), 0.25, () => {
    const SUIT = '#d9a441', SUIT2 = '#c28a30', K = 'rubber'; void K;
    b.add(lathe([[1.0, 0], [1.02, 0.12], [0.86, 0.26], [0, 0.3]], 24, { bevel: 0.03, shape: (a) => 1 + 0.03 * Math.sin(a * 5) }), 'lacquer', { color: '#6a7a4a' });
    // boots of lead, legs, the comfortable trousers of the period
    for (const s of [-1, 1]) { b.add(box(0.36, 0.24, 0.66, { bevel: 0.08 }), 'iron', { at: [s * 0.27, 0.42, 0.1], rot: s * 0.18, color: '#5a5a60' }); b.add(lathe([[0.16, 0], [0.24, 0.12], [0.26, 0.4], [0.31, 0.72], [0.28, 0.98]], 14, { bevel: 0, shape: (a, t) => 1 + 0.07 * Math.sin(t * 21 + a) }), 'canvas', { at: [s * 0.25, 0.5, 0.02], rot: [0, 0, s * -0.05], color: SUIT }); }
    b.add(lathe([[0.3, 0], [0.52, 0.06], [0.56, 0.35], [0.5, 0.62], [0.54, 0.86], [0.4, 1.02]], 18, { bevel: 0, shape: (a, t) => (1 + 0.05 * Math.sin(t * 17 + a * 2)) * (1 - 0.14 * Math.abs(Math.sin(a) < 0 ? 0 : 0)) }).warp((p) => { p[2] *= 0.8; }).smooth(80), 'canvas', { at: [0, 1.32, 0], color: SUIT });
    b.add(ring(0.55, 0.055, 20, 8), 'leather', { at: [0, 1.62, 0], rot: [0, 0, 0], scale: [1, 1.4, 0.82] }); b.add(box(0.2, 0.18, 0.06, { bevel: 0.03 }), 'brass.polished', { at: [0, 1.62, 0.47] }); b.add(extrude(rrect(0.42, 0.34, 0.1), 0.14, { bevel: 0.04 }), 'iron', { at: [0, 1.98, 0.46], color: '#6a6a70' });
    // the arm that used to wave, and the one with the harpoon
    b.add(tube([[-0.46, 2.12, 0], [-0.86, 2.3, 0.1], [-1.0, 2.62, 0.16], [-0.98, 2.92, 0.18]], (t) => lerp(0.2, 0.14, t), { around: 10 }), 'canvas', { color: SUIT }); b.add(ball(0.17, 10), 'leather', { at: [-0.98, 3.0, 0.18], color: '#7a4a2a' }); for (let i = 0; i < 4; i++) b.add(tube([[-1.08 + i * 0.065, 3.06, 0.18], [-1.12 + i * 0.09, 3.28 - Math.abs(i - 1.5) * 0.03, 0.2]], 0.042, { around: 6 }), 'leather', { color: '#7a4a2a' });
    b.add(tube([[0.46, 2.12, 0], [0.78, 1.95, 0.12], [0.86, 1.66, 0.34]], (t) => lerp(0.2, 0.15, t), { around: 10 }), 'canvas', { color: SUIT2 }); b.add(ball(0.17, 10), 'leather', { at: [0.88, 1.6, 0.4], color: '#7a4a2a' }); b.add(cyl(0.035, 0.035, 2.7, 7), 'steel', { at: [0.88, 0.3, 0.42] }); b.add(extrude([[0, 0.42], [-0.1, 0.12], [-0.03, 0.14], [-0.03, 0], [0.03, 0], [0.03, 0.14], [0.1, 0.12]], 0.04, { bevel: 0.012 }), 'steel', { at: [0.88, 2.95, 0.42] });
    // corselet and helmet: the only parts anybody remembers
    b.add(lathe([[0.62, 0], [0.6, 0.1], [0.44, 0.24], [0.36, 0.3], [0, 0.3]], 24, { bevel: 0.02 }).warp((p) => { p[2] *= 0.82; }), 'copper', { at: [0, 2.16, 0] }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.add(ball(0.045, 7), 'brass.polished', { at: [Math.sin(a) * 0.57, 2.27, Math.cos(a) * 0.46] }); }
    b.add(ball(0.52, 24, 1.03), 'copper', { at: [0, 2.86, 0] }); b.add(ring(0.38, 0.06, 22, 8), 'brass.polished', { at: [0, 2.46, 0] }); helmet = b.point([0.1, 3.3, -0.2]);
    for (const [a, r, y] of [[0, 0.27, 2.88], [1.35, 0.2, 2.9], [-1.35, 0.2, 2.9]] as const) b.at([Math.sin(a) * 0.45, y, Math.cos(a) * 0.45], a, () => { b.add(ring(r, 0.055, 22, 8).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, 0, 0.05] }); b.add(ball(r * 0.98, 16).scale(1, 1, 0.24), 'lacquer', { at: [0, 0, 0.03], color: '#0c1a20' }); for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; b.add(ball(0.03, 6), 'brass.polished', { at: [Math.cos(q) * r, Math.sin(q) * r, 0.1] }); } if (a) for (let k = -1; k <= 1; k++) b.add(cyl(0.012, 0.012, r * 1.9, 5), 'brass', { at: [k * 0.1, -r * 0.95, 0.12] }); });
    b.add(tube([[0.1, 3.1, -0.42], [0.2, 3.5, -0.8], [0.7, 3.0, -1.4], [1.0, 1.2, -1.5], [1.6, 0.16, -1.2], [2.3, 0.10, -0.6]], 0.055, { around: 7 }), 'lacquer', { color: '#c03a2a' });
  });
  return { helmet };
}

export interface Props {
  group: THREE.Group; built: Built; vents: { diver: V3; chest: V3 }; chestOpen: number; update(dt: number, t: number, night: number): void; onMech(phase: 'warn' | 'active' | 'idle', p: number): void; dispose(): void;
}
export function buildProps(engine: Engine): Props {
  const b = new Batch({ seed: 'props', ground: height, ao: 0.85, jitter: 0.05 }), hi = new Batch({ seed: 'walls', ground: null, ao: 0, jitter: 0.03 }), R = b.rng, bin: { dispose(): void }[] = [];
  const { helmet } = diver(b);

  // ---------------------------------------------------------------- the chest that breathes
  let vent: V3 = [0, 0, 0], chestOpen = 0;
  b.at(g0(P.chest.x, P.chest.z, -0.1), P.chest.rot, () => {
    const w = 2.3, d = 1.45, h = 0.95; const planks = (n: number, len: number, y: number, z: number, rot: V3): void => { for (let i = 0; i < n; i++) b.add(box(len, h / n - 0.02, 0.12, { bevel: 0.025 }), 'wood.rough', { at: [0, y + (i + 0.5) * (h / n), z], rot, color: R.pick(['#8a5a34', '#7a4c2c', '#96643c']) }); };
    planks(3, w, 0, d / 2, [0, 0, 0]); planks(3, w, 0, -d / 2, [0, 0, 0]); for (const s of [-1, 1]) b.at([s * w / 2, 0, 0], Math.PI / 2, () => planks(3, d, 0, 0, [0, 0, 0])); b.add(box(w, 0.1, d), 'wood.dark', { at: [0, 0.06, 0] });
    for (const x of [-0.95, 0, 0.95]) b.add(box(0.17, h + 0.04, d + 0.28, { bevel: 0.03 }), 'brass', { at: [x, h / 2, 0] }); for (const s of [-1, 1]) { b.add(ring(0.2, 0.035, 14, 6).rot(0, 0, Math.PI / 2), 'brass', { at: [s * (w / 2 + 0.12), 0.55, 0] }); }
    b.add(ball(1, 22, 0.42).warp((p) => { p[0] *= w * 0.47; p[2] *= d * 0.44; p[1] += noise2(p[0] * 5, p[2] * 5) * 0.09; }).smooth(60), 'gold', { at: [0, h - 0.16, 0], color: '#f0b040' });
    for (let i = 0; i < 80; i++) { const a = R.range(0, TAU), r = Math.sqrt(R.next()), x = Math.sin(a) * r * w * 0.44, z = Math.cos(a) * r * d * 0.40; b.add(cyl(0.15, 0.15, 0.035, 12), 'gold', { at: [x, h + 0.24 * (1 - r * r) + 0.02, z], rot: [R.range(-0.5, 0.5), 0, R.range(-0.5, 0.5)], color: R.chance(0.15) ? '#dfe4e8' : '#ffcf6a', wear: -0.3 }); }
    for (const [x, z, c, s] of [[-0.5, 0.35, '#c8203c', 0.15], [0.3, 0.42, '#1f9a6a', 0.13], [0.7, 0.1, '#3a5ad0', 0.14], [-0.15, 0.5, '#e8e4f0', 0.1]] as const) b.add(stone(s * 2, s * 1.5, s * 2, { rng: R }), 'lacquer', { at: [x, h + 0.22, z], color: c });
    b.add(tube([[-0.8, h + 0.1, 0.5], [-0.95, h + 0.05, 0.75], [-0.9, 0.62, 0.86], [-0.62, 0.42, 0.88], [-0.45, 0.6, 0.87], [-0.4, h + 0.02, 0.7]], 0.035, { around: 5 }), 'lacquer', { color: '#fff4e6' });
    b.node('lid', [0, h, -d / 2], 0, (l) => { const prof: V2[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; prof.push([Math.cos(a) * d * 0.54, Math.sin(a) * 0.62]); } for (let i = 7; i >= 1; i--) { const a = (i / 8) * Math.PI; prof.push([Math.cos(a) * d * 0.46, Math.sin(a) * 0.53]); } l.at([0, 0, d / 2], Math.PI / 2, () => { l.add(extrude(prof, w + 0.06, { bevel: 0.03, smooth: 30 }), 'wood.rough', { color: '#86562f' }); for (const x of [-0.95, 0, 0.95]) l.add(extrude(prof.map(([a, c]): V2 => [a * 1.07, c * 1.09]), 0.17, { bevel: 0.03, smooth: 30 }), 'brass', { at: [0, 0, x] }); }); l.add(box(0.34, 0.42, 0.12, { bevel: 0.04 }), 'brass.polished', { at: [0, -0.02, d + 0.12] }); l.add(cyl(0.05, 0.05, 0.05, 8).rot(Math.PI / 2, 0, 0), 'lacquer', { at: [0, 0.02, d + 0.16], color: '#14100c' }); });
    vent = b.point([0, h + 0.3, 0.2]); b.light([0, h + 0.7, 0.4], { color: '#ffc860', intensity: 9, radius: 4.5, night: 0.7, priority: 2 });
  });
  for (let i = 0; i < 26; i++) { const a = R.range(0, TAU), r = R.range(1.4, 2.7), x = P.chest.x + Math.sin(a) * r, z = P.chest.z + Math.cos(a) * r; b.add(cyl(0.15, 0.15, 0.035, 12), 'gold', { at: g0(x, z, 0.03), rot: [R.range(-0.4, 0.4), 0, R.range(-0.4, 0.4)], color: '#ffcf6a', wear: -0.3 }); }

  // ---------------------------------------------------------------- plumbing
  // left: a terracotta drain, broken at the end so you can see who is coming
  b.at([-30.0, height(-28.4, 13.9) + 1.42, 14.15], -0.24, () => {
    const pipe = (x0: number, x1: number, r: number, jag: number, cut: number): Geo => { const N = 34, M = 5, g = lathe([[r, 0], [r, 0.5], [r, 1]], N, { bevel: 0 }); void M; void g; const pts = (a: number): number => x1 - jag * (0.5 + 0.5 * Math.sin(a * 5.3 + 1.2)) - cut * smooth(-0.55, 0.65, Math.sin(a)); const s = [r, r - 0.26]; const G = extrude([[0, 0], [1, 0], [1, 1], [0, 1]], 0.1); G.p = []; G.n = []; G.l = []; G.ln = []; G.m = []; G.i = [];
      const v = (rr: number, a: number, x: number): number => G.v(x, Math.sin(a) * rr, Math.cos(a) * rr, 0, 1, 0, x, a * r, rr, 0, 0, 1, 2); const rows: number[][] = []; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, e = pts(a); rows.push([v(s[0], a, x0), v(s[0], a, lerp(x0, e, 0.5)), v(s[0], a, e), v(s[0], a, e), v(s[1], a, e - 0.05), v(s[1], a, e - 0.05), v(s[1], a, lerp(x0, e, 0.5)), v(s[1], a, x0)]); } for (let i = 0; i < N; i++) for (const k of [0, 1, 3, 5, 6]) { G.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]); } return G.smooth(50); };
    b.add(pipe(-0.2, 4.6, 1.95, 0.55, 2.1), 'terracotta', { wear: 0.25 }); b.add(lathe([[1.9, 0], [2.22, 0], [2.26, 0.1], [2.26, 0.75], [2.18, 0.85], [1.95, 0.85]], 34, { bevel: 0.03 }).rot(0, 0, -Math.PI / 2), 'terracotta', { at: [0, 0, 0], color: '#b05a38' });
    b.add(cyl(1.7, 1.7, 0.1, 24).rot(0, 0, -Math.PI / 2), 'matte', { at: [0.02, 0, 0], color: '#06090a' });
    for (let i = 0; i < 40; i++) { const a = R.range(0.3, 2.9), x = R.range(0.2, 2.4); b.add(ball(R.range(0.1, 0.26), 7, 0.5), 'moss', { at: [x, Math.sin(a) * 1.96, Math.cos(a) * 1.96], rot: [Math.PI / 2 - a, 0, 0], color: R.pick(['#4f7a4a', '#6f8f4a', '#3f6a55']) }); }
  });
  for (const [x, z, r, w] of [[-25.2, 16.6, 0.5, 1.2], [-24.6, 11.5, -0.7, 0.9], [-26.4, 17.3, 1.4, 0.7]] as const) b.add(box(w, 0.24, w * 0.7, { bevel: 0.05 }), 'terracotta', { at: g0(x, z, 0.12), rot: [R.range(-0.4, 0.4), r, R.range(-0.4, 0.4)] });
  // right: the filter outlet. The grille has been off since the spring; nobody has found the fourth screw
  b.at([30.2, height(29, -9.4) + 1.75, -9.4], [0, -Math.PI / 2, 0], () => {
    b.add(lathe([[1.75, 0], [2.35, 0], [2.42, 0.08], [2.42, 0.28], [2.3, 0.4], [2.02, 0.46], [1.9, 0.7], [1.75, 0.7]], 40, { bevel: 0.03 }).rot(Math.PI / 2, 0, 0), 'brass', {}); b.add(cyl(1.8, 1.8, 0.1, 30).rot(Math.PI / 2, 0, 0), 'matte', { at: [0, 0, 0.0], color: '#05080a' }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; if (i !== 2) b.add(lathe([[0, 0], [0.17, 0], [0.16, 0.1], [0.1, 0.16], [0, 0.17]], 12).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [Math.cos(a) * 2.18, Math.sin(a) * 2.18, 0.38] }); else b.add(ball(0.09, 8), 'matte', { at: [Math.cos(a) * 2.18, Math.sin(a) * 2.18, 0.38], color: '#0c0a06' }); }
  });
  b.at(g0(27.6, -12.9, 0.3), [-1.18, 0.5, 0.1], () => { b.add(ring(1.72, 0.13, 32, 8).rot(Math.PI / 2, 0, 0), 'brass'); for (let i = -4; i <= 4; i++) { const h = Math.sqrt(1.72 ** 2 - (i * 0.38) ** 2); b.add(cyl(0.055, 0.055, h * 2, 6), 'brass', { at: [i * 0.38, -h, 0] }); } b.add(box(3.3, 0.16, 0.07), 'brass', { at: [0, 0, 0.03] }); });
  // the pump: hand wheel, gauge, a green hose from over the back edge, and the stones it feeds
  b.at(g0(P.valve.x, P.valve.z, -0.05), 0.35, () => {
    b.add(lathe([[0.62, 0], [0.62, 0.14], [0.42, 0.24], [0.3, 0.3], [0.24, 0.9], [0.34, 1.0], [0.34, 1.12], [0, 1.12]], 18, { bevel: 0.02 }), 'brass'); b.add(ball(0.36, 16), 'brass', { at: [0, 1.36, 0] }); b.add(cyl(0.16, 0.16, 1.1, 12).rot(0, 0, Math.PI / 2), 'brass', { at: [0.55, 1.36, 0] }); for (const x of [-0.55, 0.5]) b.add(cyl(0.22, 0.22, 0.12, 6).rot(0, 0, Math.PI / 2), 'brass.polished', { at: [x, 1.36, 0] });
    b.add(cyl(0.07, 0.07, 0.62, 8).rot(0.5, 0, 0), 'steel', { at: [0, 1.6, 0.1] }); b.node('wheel', [0, 2.12, 0.4], [0.5, 0, 0], (w) => { w.add(ring(0.62, 0.075, 30, 9), 'enamel', { color: '#d23c30' }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; w.add(tube([[0, 0, 0], [Math.sin(a) * 0.32, 0.05, Math.cos(a) * 0.32], [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62]], 0.045, { around: 6 }), 'enamel', { color: '#d23c30' }); } w.add(cyl(0.13, 0.1, 0.14, 10), 'brass.polished', { at: [0, -0.05, 0] }); });
    b.at([-0.42, 1.95, 0.1], [0.12, 0, 0], () => { b.add(cyl(0.3, 0.3, 0.14, 22).rot(Math.PI / 2, 0, 0), 'brass.polished'); b.add(cyl(0.25, 0.25, 0.02, 22).rot(Math.PI / 2, 0, 0), 'ceramic', { at: [0, 0, 0.14], color: '#fbf6e6' }); b.add(cyl(0.05, 0.05, 0.6, 7), 'brass', { at: [0, -0.7, 0.05] }); });
  });
  b.at([-7.6 - 0.42 * Math.cos(0.35), height(P.valve.x, P.valve.z) + 1.9, P.valve.z + 0.16 + 0.42 * Math.sin(0.35)], [0.12, 0.35, 0], () => { b.node('needle', [0, 0, 0.17], 0, (n) => { n.add(box(0.035, 0.24, 0.015, { bevel: 0.004 }), 'enamel', { at: [0, 0.08, 0], color: '#c02a20' }); }); });
  { const h: V3[] = [[-9.6, 19.6, -26.9], [-9.7, 19.55, -26.0], [-9.7, 18.6, -25.35], [-9.8, 12, -25.3], [-9.6, 6, -25.2], [-9.9, height(-9.9, -24.2) + 0.3, -24.2]]; for (const [x, z] of [[-10.6, -21], [-10.2, -17], [-10.8, -13.4], [-9.2, -10.4]]) h.push(g0(x, z, 0.12)); h.push([P.valve.x - 0.5, height(P.valve.x, P.valve.z) + 1.31, P.valve.z + 0.15]); hi.add(tube(h, 0.13, { around: 8, seg: 60 } as never), 'lacquer', { color: '#5fae6a' }); }
  { const h: V3[] = [[P.valve.x + 0.9, height(P.valve.x, P.valve.z) + 1.31, P.valve.z - 0.35], [P.valve.x + 1.15, height(P.valve.x, P.valve.z) + 0.5, P.valve.z + 0.1]]; for (let i = 1; i <= 40; i++) { const p = arcAt(i / 40); h.push([p[0], p[1] + 0.02, p[2]]); } b.add(tube(h, 0.12, { around: 7, seg: 110 } as never), 'lacquer', { color: '#5fae6a' }); }
  for (let i = 1; i < 20; i++) { const p = arcAt(i / 20), q = arcAt(i / 20 + 0.01); b.add(box(0.74, 0.3, 0.32, { bevel: 0.12 }), 'coral', { at: [p[0], p[1] + 0.04, p[2]], rot: Math.atan2(-(q[2] - p[2]), q[0] - p[0]), color: '#6f93b8', jitter: 0.05 }); }

  // ---------------------------------------------------------------- the arch: "Capri", according to the box
  b.at(g0(P.arch.x, P.arch.z, -0.3), -0.35, () => { const pts: V3[] = [[-2.3, 0, 0], [-2.2, 2.0, 0.1], [-1.7, 4.0, 0.1], [-0.4, 5.2, 0], [1.1, 4.8, -0.1], [2.1, 3.2, 0], [2.4, 1.2, 0], [2.3, 0, 0]]; b.add(tube(pts, (t) => 1.0 - 0.28 * Math.sin(t * Math.PI), { around: 16, seg: 40 } as never).warp((p) => { const n = noise2(p[0] * 1.3 + 5, p[1] * 1.3 + p[2]) * 0.34 + noise2(p[0] * 3.1, p[1] * 3.1 - p[2] * 2) * 0.14; p[0] += n * 0.8; p[1] += n * 0.7; p[2] += noise2(p[1] * 1.7, p[0] * 1.7) * 0.4; }).smooth(75), 'terracotta.glazed', { color: '#b98a86', wear: 0.1 });
    for (let i = 0; i < 26; i++) { const a = R.range(0, TAU), s = R.sign(), r = R.range(0.9, 1.7); b.add(ball(R.range(0.3, 0.75), 10, 0.7).warp((p) => { p[1] += noise2(p[0] * 3 + i, p[2] * 3) * 0.16; }).smooth(70), 'terracotta.glazed', { at: [s * 2.3 + Math.sin(a) * r, 0.25, Math.cos(a) * r], color: R.pick(['#a98a8c', '#8f8a94', '#b49a86']) }); } });

  // ---------------------------------------------------------------- things people dropped
  // an earbud. It still thinks it is connected
  const bud: V3 = g0(20.4, 21.6, 0.42); b.at(bud, [0.1, 0.9, -0.22], () => { b.add(cyl(0.33, 0.36, 2.9, 20).rot(0, 0, Math.PI / 2), 'enamel', { at: [1.6, 0, 0], color: '#f6f5f2', wear: -0.6 }); b.add(ball(0.34, 18), 'enamel', { at: [1.55, 0, 0], color: '#f6f5f2', wear: -0.6 }); b.add(ball(0.78, 24).warp((p) => { p[0] *= 1.05; p[1] *= 0.95; p[2] = p[2] * 1.05 + Math.max(0, p[2]) * 0.35; }).smooth(80), 'enamel', { at: [-1.35, 0.28, 0.12], color: '#f6f5f2', wear: -0.6 }); b.add(ball(0.3, 14).scale(1, 0.5, 0.2), 'matte', { at: [-1.35, 0.55, 1.08], color: '#26282c' }); b.add(ring(0.34, 0.03, 20, 6).rot(0, 0, Math.PI / 2), 'steel', { at: [-1.28, 0, 0] }); });
  // a wedding ring, inscription inwards
  b.at(g0(-15.6, 22.9, 0.62), [0.35, 0.5, 0.1], () => { b.add(lathe([[0.9, -0.17], [0.98, -0.17], [1.04, 0], [0.98, 0.17], [0.9, 0.17]], 48, { bevel: 0.03, loop: true }).rot(Math.PI / 2, 0, 0), 'gold', { color: '#ffd27a', wear: -0.5 }); });
  // nuggets of glass along the roads, the sort you buy in a net
  { const cols = ['#3fb8a8', '#ff8a6a', '#ffd95a', '#8fb8f0', '#f0a0c0', '#dff2ea'], sets: THREE.Matrix4[][] = cols.map(() => []); for (const [pi, r] of roads.entries()) for (let s = 3; s < r.length - 6; s += R.range(0.7, 2.2)) for (const sd of [-1, 1]) { if (!R.chance(0.3)) continue; const q = r.at(s), o = sd * R.range(2.2, 3.4), x = q.x - q.tz * o, z = q.z + q.tx * o; if (roads[1 - pi].nearest(x, z).d < 1.75) continue; const k = R.range(0.7, 1.35); sets[Math.floor(R.next() * cols.length)].push(new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) + 0.03, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R.range(-0.2, 0.2), R.range(0, 6), R.range(-0.2, 0.2))), new THREE.Vector3(k, k, k))); }
    sets.forEach((ms, i) => { for (const m of ms) b.add(ball(0.21, 10, 0.55), 'lacquer', { m, color: cols[i], jitter: 0.08 }); }); }
  // on the wall: a thermometer, and a heater that has opinions about the thermometer
  hi.at([29.75, 9.6, 4.5], [0, -Math.PI / 2, 0.02], () => { hi.add(cyl(0.34, 0.34, 7.4, 16), 'ceramic', { at: [0, -3.7, 0], color: '#eef4f0' }); hi.add(ball(0.34, 12), 'ceramic', { at: [0, 3.7, 0], color: '#eef4f0' }); hi.add(ball(0.42, 14), 'enamel', { at: [0, -3.7, 0.05], color: '#d8322a' }); hi.add(box(0.13, 4.6, 0.06), 'enamel', { at: [0, -1.4, 0.34], color: '#d8322a' }); for (let i = 0; i < 22; i++) hi.add(box(i % 5 ? 0.16 : 0.3, 0.035, 0.03, { bevel: 0.005 }), 'matte', { at: [0.17, -2.9 + i * 0.28, 0.33], color: '#22282c' }); hi.add(lathe([[0.75, 0], [0.7, 0.1], [0.35, 0.3], [0.25, 0.42], [0, 0.44]], 20).rot(Math.PI / 2, 0, 0), 'lacquer', { at: [0, 2.6, -0.5], color: '#2c3a38' }); });
  const heat: V3 = [-29.6, 5.2, -13.5]; hi.at(heat, [0.5, Math.PI / 2, 0], () => { hi.add(cyl(0.42, 0.42, 7, 18), 'lacquer', { at: [0, -3.2, 0], color: '#26343a' }); hi.add(cyl(0.5, 0.5, 1.5, 18), 'enamel', { at: [0, 3.6, 0], color: '#2a2c30' }); for (let i = 0; i < 14; i++) hi.add(ring(0.44, 0.045, 18, 6), 'copper', { at: [0, -2.2 + i * 0.3, 0] }); for (const y of [-2.6, 2.6]) hi.add(lathe([[0.7, 0], [0.66, 0.1], [0.34, 0.3], [0, 0.34]], 18).rot(Math.PI / 2, 0, 0), 'lacquer', { at: [0, y, -0.62], color: '#1c2020' }); });
  hi.add(tube([[-29.7, 10.0, -11.0], [-29.8, 14, -10.6], [-29.9, 18.8, -10.9], [-30.5, 19.6, -11], [-31.4, 18.6, -11.2]], 0.1, { around: 7 }), 'lacquer', { color: '#1c1e20' });

  // ---------------------------------------------------------------- the notice
  const sgn = document.createElement('canvas'); sgn.width = 384; sgn.height = 224; const tex = new THREE.CanvasTexture(sgn); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const paintSign = (): void => { const g = sgn.getContext('2d')!, no = getLang() === 'no'; g.fillStyle = '#f7f3e6'; g.fillRect(0, 0, 384, 224); g.strokeStyle = '#1f4f7a'; g.lineWidth = 12; g.strokeRect(12, 12, 360, 200); g.fillStyle = '#1f4f7a'; g.textAlign = 'center'; g.font = 'bold 58px "Helvetica Neue", Arial, sans-serif'; g.fillText(no ? 'FISKE' : 'NO', 192, 84); g.fillText(no ? 'FORBUDT' : 'FISHING', 192, 142); g.font = '23px "Helvetica Neue", Arial, sans-serif'; g.fillText(no ? 'gjelder også fiskene' : 'this includes the fish', 192, 186); tex.needsUpdate = true; }; paintSign(); const offLang = onLang(paintSign);
  const sg = new THREE.Group(); sg.position.set(...g0(P.sign.x, P.sign.z)); sg.rotation.y = 0.12; const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.875), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })); face.position.set(0, 1.5, 0.085); face.rotation.x = -0.22; face.receiveShadow = true; sg.add(face);
  b.at(g0(P.sign.x, P.sign.z), 0.12, () => { b.add(cyl(0.05, 0.05, 1.5, 8), 'iron.rusty', { at: [0, 0, -0.02] }); b.add(box(1.6, 0.97, 0.07, { bevel: 0.03 }), 'enamel', { at: [0, 1.5, 0.045], rot: [-0.22, 0, 0], color: '#1f4f7a' }); });

  const built = b.build(), walls = hi.build(); built.group.name = 'props'; built.install(engine); built.group.add(sg, walls.group); bin.push(built, walls, tex);
  // ---- small lights
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); led.position.set(bud[0] - 0.4, bud[1] + 0.40, bud[2] + 0.9); built.group.add(led); const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); pilot.position.set(-28.95, 8.55, -11.7); built.group.add(pilot);
  const hl: LogicalLight = engine.lights.add({ x: -28.4, y: 8.4, z: -11.5, color: '#ff4a30', intensity: 14, radius: 6, night: 0.8, priority: 1 });
  const wheel = built.nodes.wheel, needle = built.nodes.needle, lid = built.nodes.lid; let phase: 'warn' | 'active' | 'idle' = 'idle', prog = 0, press = 0, spin = 0, ledK = 0;
  const api: Props = {
    group: built.group, built, vents: { diver: helmet, chest: vent }, chestOpen: 0,
    onMech(p, a) { phase = p; prog = Math.max(0, a); },
    update(dt, t, night) {
      built.update(dt, t, night); const want = phase === 'warn' ? prog : phase === 'active' ? 1 - 0.25 * prog : 0; press = damp(press, want, 5, dt); spin += dt * (phase === 'warn' ? 7 : phase === 'active' ? 1.2 : press > 0.02 ? -3 : 0); if (wheel) wheel.rotation.y = spin; if (needle) needle.rotation.z = 2.1 - press * 4.2 + Math.sin(t * 31) * 0.05 * press + Math.sin(t * 1.3) * 0.04;
      // the chest takes a breath every eleven seconds
      const c = t % 11, up = smooth(0, 0.7, c) * (1 - smooth(2.4, 3.6, c)); chestOpen = up; api.chestOpen = up; if (lid) lid.rotation.x = -(0.32 + 0.62 * up + 0.03 * Math.sin(c * 9) * up);
      ledK = t % 5.2 < 0.16 ? 1 : ledK * Math.exp(-dt * 9); (led.material as THREE.MeshBasicMaterial).color.setRGB(0.06 + ledK * 0.6, 0.08 + ledK * 7, 0.07 + ledK * 3); const on = 0.5 + 0.5 * smooth(-0.2, 0.2, Math.sin(t * 0.21)); (pilot.material as THREE.MeshBasicMaterial).color.setRGB(2.2 * on + 0.1, 0.25 * on, 0.12 * on); hl.intensity = 14 * on * (0.35 + 0.65 * night);
    },
    dispose() { offLang(); for (const x of bin) x.dispose(); face.geometry.dispose(); (face.material as THREE.Material).dispose(); led.geometry.dispose(); (led.material as THREE.Material).dispose(); pilot.geometry.dispose(); (pilot.material as THREE.Material).dispose(); },
  };
  void clamp01; void chain; void coil; void SURFACE_Y; return api;
}
