/** What was here before the cabin: stones piled by hand, sticks, reindeer, birches bent by the wind, and round the slab a sea of cotton fog with mountains cut out of paper. */
import { Batch, ball, cyl, extrude, lathe, sheet, stone, tube, xform, type V2, type V3 } from '@/kit';
import { heap } from '@/levels/aurora/hamlet';
import { definePlants } from '@/kit/flora';
import { Path } from '@/sim/path';
import { Rng } from '@/core/rng';
import { TAU, clamp01, lerp, noise2, smooth } from '@/core/math';
import { BIRCHES, BOULDER, CAIRNS, DEER, HALF, ICE_Y, ROUTES, SUMMIT, VARDE, at3, ground, lakeD } from './land';

const GREY = ['#8f94b4', '#7d83a8', '#a3a6bf', '#878aa6', '#9a96ae'];
/** a cairn: courses of flat stones, each a little smaller and turned, one that has slipped */
function cairn(b: Batch, r: number, h: number, seed: number, mark = false): void {
  const R = new Rng('cairn' + seed), t = 0.27 * Math.max(0.8, r / 1.1), n = Math.round(h / t);
  for (let k = 0; k < n; k++) { const v = k / n, q = r * (1 - 0.70 * v ** 1.25), m = Math.max(1, Math.round((TAU * q) / (0.72 * Math.max(0.8, r / 1.15)))); if (q > 0.45) b.add(cyl(q * 0.72, q * 0.66, t * 1.02, 8), 'granite', { at: [0, k * t - 0.05, 0], color: '#6d7298', top: 'none' });
    for (let i = 0; i < (q < 0.42 ? 1 : m); i++) { const a = ((i + (k % 2) * 0.5 + R.range(-0.08, 0.08)) / m) * TAU, w = q < 0.42 ? q * 2.2 : ((TAU * q) / m) * 1.12, d = q < 0.42 ? q * 2 : 0.52 * Math.max(0.8, r / 1.15), c = q < 0.42 ? 0 : q - d * 0.36; b.add(stone(w, t * R.range(0.98, 1.16), d, { rng: R, round: 0.35, cuts: 2 }), 'granite', { at: [Math.sin(a) * c, k * t + t * 0.45, Math.cos(a) * c], rot: [R.range(-0.05, 0.05), a, R.range(-0.05, 0.05)], color: GREY[R.int(0, 4)], top: v > 0.72 || (i + k) % 5 === 0 ? 'snow' : 'none', topAmount: 0.7 }); } }
  // the red T of the marked routes, painted on the course one looks at
  if (mark) { const z = r * 0.66, y = h * 0.52; b.add(stone(1.25, 0.95, 0.34, { rng: R, round: 0.2, cuts: 2 }), 'granite', { at: [0, y, z], rot: [-0.30, 0, 0], color: '#a3a6bf', top: 'snow', topAmount: 0.7 }); b.at([0, y, z], [-0.30, 0, 0], () => { b.add(cyl(0.085, 0.085, 0.66, 6).scale(1, 1, 0.5), 'enamel', { at: [0, -0.36, 0.165], color: '#d8321f', top: 'none' }); b.add(cyl(0.085, 0.085, 0.66, 6).scale(1, 1, 0.5).rot(0, 0, Math.PI / 2), 'enamel', { at: [0.33, 0.27, 0.165], color: '#d8321f', top: 'none' }); }); }
}
export function middle(b: Batch): void {
  b.at(at3(VARDE.x, VARDE.z, -0.05), 0.12, () => { cairn(b, VARDE.r, 2.5, 1, true); heap(b, [1.25, 0, -0.5], 1.4, 0.9, 0.42, 0.2, 3); // an iron lantern on top: the middle of the world, for those who need one
    b.add(lathe([[0, 0], [0.24, 0], [0.24, 0.07], [0.16, 0.10], [0, 0.10]], 8), 'iron', { at: [0, 2.44, 0], color: '#3a3f5c', top: 'none' }); b.add(cyl(0.15, 0.17, 0.36, 8), 'glow.always', { at: [0, 2.54, 0], color: '#ffc266', top: 'none' }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; b.add(cyl(0.028, 0.028, 0.40, 5), 'iron', { at: [Math.sin(a) * 0.20, 2.52, Math.cos(a) * 0.20], color: '#3a3f5c', top: 'none' }); } b.add(lathe([[0.29, 0], [0.22, 0.06], [0.07, 0.24], [0, 0.26]], 8), 'iron', { at: [0, 2.90, 0], color: '#3a3f5c', top: 'snow', topAmount: 1 }); b.light([0, 2.8, 1.3], { color: '#ffb864', intensity: 17, radius: 10, night: 0.9, flicker: 0.03, priority: 2 }); });
  CAIRNS.forEach(([x, z, k], i) => b.at(at3(x, z, -0.05), i * 1.3, () => cairn(b, 0.58 * k, 1.35 * k, i + 5)));
  // birch sticks along the routes, a ribbon on each, thinner the further one gets from people
  for (const r of ROUTES) { const p = new Path(r.pts, 1), n = Math.floor((p.length - 2) / 7.4); let side = 1; for (let i = 0; i <= n; i++) { side = -side; const c = p.at(2 + i * 7.4, side * 1.05), y = lakeD(c.x, c.z) > 0 ? ICE_Y : ground(c.x, c.z), a = Math.sin(c.x * 3 + c.z) * 0.10, e = Math.cos(c.x + c.z * 2) * 0.08; b.at([c.x, y - 0.15, c.z], [e, 0.4 * a * 10, a], () => { b.add(tube([[0, 0, 0], [0.03, 1.2, 0.02], [0.0, 2.25, 0.05]], (t) => 0.058 - 0.022 * t, { around: 6 }), 'birch', { color: '#a88f74', top: 'none' }); b.add(tube([[0.02, 1.55, 0.03], [0.20, 1.95, 0.10]], 0.026, { around: 5 }), 'birch', { color: '#a88f74', top: 'none' }); b.add(sheet(3, 1, (u, v) => [0.03 + u * 0.62, 2.02 - 0.14 * u * u + v * 0.24 * (1 - 0.3 * u), 0.05 + 0.08 * Math.sin(u * 4)], { thick: 0.025, sway: (u) => [0, 0.05, 0.16, u] }), 'silk', { color: r.color, top: 'none' }); }); } }
}
export function summit(b: Batch): void {
  b.at(at3(SUMMIT.x, SUMMIT.z, -0.05), 0, () => cairn(b, SUMMIT.r, 3.3, 2, true)); // a low wall against the wind, open toward the view
  for (let i = 0; i < 9; i++) { const a = lerp(-2.55, -0.6, i / 8), x = SUMMIT.x + 6.4 * Math.sin(a), z = SUMMIT.z + 1 + 6.4 * Math.cos(a) * 0.8; b.at(at3(x, z, 0.12), a, () => { b.add(stone(1.2, 0.5, 0.7, { rng: b.rng, round: 0.3, cuts: 2 }), 'granite', { color: GREY[i % 5], top: 'snow', topAmount: 0.9 }); if (i % 3) b.add(stone(0.9, 0.36, 0.6, { rng: b.rng, round: 0.3, cuts: 2 }), 'granite', { at: [0.1, 0.4, 0], color: GREY[(i + 2) % 5], top: 'snow', topAmount: 0.9 }); }); }
  b.at(at3(SUMMIT.x + 4.2, SUMMIT.z + 1.6), 0, () => { b.add(cyl(0.34, 0.26, 0.95, 10), 'granite', { color: '#8f94b4', top: 'none' }); b.add(cyl(0.62, 0.62, 0.10, 20), 'brass', { at: [0, 0.95, 0], color: '#d8b25a', top: 'none' }); for (let i = 0; i < 8; i++) b.add(cyl(0.02, 0.02, 0.5, 4).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 1.06, 0], rot: (i / 8) * TAU, top: 'none' }); });
}
/** the erratic: carried here by the ice, put down carefully on three small stones */
/** paper lanterns in the birches, for whoever has to wait there */
export function birchLamps(b: Batch): void { for (const [x, z, k] of BIRCHES.slice(0, 4)) b.at(at3(x + 0.55 * k, z + 0.75, 1.15), 0, () => { b.add(ball(0.30, 12, 1.2), 'glow.paper', { color: '#ffe27a', top: 'none' }); for (const s of [1, -1]) b.add(cyl(0.13, 0.13, 0.07, 8), 'wood.dark', { at: [0, s * 0.35 - 0.035, 0], top: 'none' }); b.add(tube([[0, 0.38, 0], [-0.1, 0.95, -0.3]], 0.022, { around: 4 }), 'rope', { top: 'none' }); }); b.light(at3(-32.5, 26.6, 2.4), { color: '#ffd84a', intensity: 15, radius: 11, night: 1, flicker: 0.02, priority: 1.3 }); }
export function erratic(b: Batch): void {
  b.at(at3(BOULDER.x, BOULDER.z), 0.4, () => { for (const a of [0.3, 2.3, 4.5]) b.add(stone(1.1, 0.8, 0.9, { rng: b.rng, round: 0.5, cuts: 1 }), 'granite', { at: [Math.sin(a) * 1.7, 0.25, Math.cos(a) * 1.7], color: '#7d83a8', top: 'none' }); const g = stone(6.6, 4.3, 5.8, { rng: new Rng('erratic'), round: 0.9, rough: 0.14, cuts: 7, detail: 6 }); b.add(g, 'granite', { at: [0, 2.5, 0], rot: [0.06, 0.5, -0.05], color: '#8087b0', top: 'snow', topAmount: 1 }); });
}
/** a reindeer, 1.35 at the shoulder. 0 grazing, 1 looking, 2 lying */
export function reindeer(b: Batch): void {
  DEER.forEach(([x, z, yaw, pose], i) => b.at(at3(x, z, pose === 2 ? -0.62 : 0), yaw, () => {
    const coat = ['#8c7a74', '#a08c7e', '#75686c'][i % 3], pale = '#e8dfd0', S = { top: 'snow', topAmount: 0.35, jitter: 0.02 } as const, k = 1.18; b.within(xform([0, 0, 0], 0, k), () => {
      b.add(tube([[0, 1.05, -0.72], [0, 1.10, -0.35], [0, 1.06, 0.1], [0, 1.12, 0.52], [0, 1.20, 0.70]], (t) => 0.22 + 0.13 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85) ** 0.8, { around: 12 }), 'felt', { color: coat, ...S }); b.add(ball(0.15, 8), 'felt', { at: [0, 1.14, -0.84], color: pale, top: 'none' });
      for (const [lx, lz, f] of [[0.17, 0.52, 1], [-0.17, 0.50, 1], [0.18, -0.58, 0], [-0.18, -0.60, 0]] as const) { if (pose === 2) { b.add(ball(0.12, 7, 0.8).scale(1, 1, 2.4), 'felt', { at: [lx * 1.5, 0.80, lz + (f ? 0.2 : 0.1)], color: coat, top: 'none' }); continue; } b.add(tube([[lx, 1.0, lz], [lx, 0.55, lz + (f ? 0.03 : -0.10)], [lx, 0.06, lz + 0.02]], (t) => 0.105 - 0.055 * t, { around: 7 }), 'felt', { color: coat, top: 'none' }); b.add(ball(0.085, 7, 0.75).scale(1, 1, 1.25), 'felt', { at: [lx, 0.05, lz + 0.04], color: '#4a4250', top: 'none' }); }
      const head = (q: Batch): void => { const d = pose === 0 ? 1 : 0, nx: V3[] = d ? [[0, 0, 0], [0, -0.32, 0.36], [0, -0.72, 0.52]] : [[0, 0, 0], [0, 0.26, 0.26], [0, 0.50, 0.40]], e = nx[2]; q.add(tube(nx, (t) => 0.235 - 0.09 * t, { around: 10 }), 'felt', { color: pale, ...S }); q.at(e, d ? 1.15 : 0.35, () => {}); q.at(e, [d ? 0.95 : 0.25, 0, 0], () => { q.add(ball(0.155, 10, 0.95).scale(0.9, 1, 1.25), 'felt', { at: [0, 0.03, 0.05], color: coat, top: 'none' }); q.add(ball(0.10, 9, 0.9).scale(1, 1, 1.6), 'felt', { at: [0, -0.03, 0.27], color: '#5d525c', top: 'none' }); q.add(ball(0.052, 7), 'felt', { at: [0, -0.01, 0.42], color: '#e9e2d6', top: 'none' });
        for (const s of [1, -1]) { q.add(ball(0.06, 6, 0.6).scale(1.9, 1, 1), 'felt', { at: [s * 0.19, 0.10, -0.03], rot: [0, 0, s * 0.3], color: coat, top: 'none' }); q.add(ball(0.024, 6), 'lacquer', { at: [s * 0.125, 0.07, 0.14], color: '#15121a', top: 'none' }); const an: V3[] = [[s * 0.07, 0.14, 0.0], [s * 0.22, 0.40, -0.22], [s * 0.42, 0.72, -0.16], [s * 0.36, 0.98, 0.10]]; q.add(tube(an, (t) => 0.040 - 0.014 * t, { around: 6 }), 'bone', { color: '#d9c7a4', top: 'none' }); q.add(tube([an[2], [s * 0.58, 0.88, -0.30]], 0.026, { around: 5 }), 'bone', { color: '#d9c7a4', top: 'none' }); q.add(tube([[s * 0.09, 0.18, 0.0], [s * 0.10, 0.34, 0.22], [s * 0.04, 0.40, 0.34]], 0.027, { around: 5 }), 'bone', { color: '#d9c7a4', top: 'none' }); } }); };
      b.node('deer' + i, [0, 1.20, 0.66], 0, head, (o, t) => { const g = Math.sin(t * 0.31 + i * 1.9), l = Math.max(0, g) ** 6; if (pose === 0) { o.rotation.x = -0.10 * l + 0.035 * Math.sin(t * 2.1 + i); o.rotation.y = 0.25 * Math.sin(t * 0.21 + i); } else { o.rotation.y = 0.7 * Math.sin(t * 0.17 + i * 2) * l; o.rotation.x = 0.03 * Math.sin(t * 0.9 + i); } });
    });
  }));
}
/** the small birches of the mountain: several crooked stems from one root, bent away from the wind, and the last rust-red leaves */
definePlants({ fellBirch: { variants: 3, h: 3.6, shade: 0.9, floor: null, vary: 0.05, sink: 0.1, tilt: 0.08, build({ s, r, lod, col }: any) {
  s.swayTop = 3; s.swayAmt = 0.08; const wood = col('bark', '#d9d3da'), n = 3 + (lod < 2 ? 1 : 0), tips: { c: V3; r: V3 }[] = [];
  s.use(null); s.rough = 0.8; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r.range(-0.4, 0.4), H = r.range(2.3, 3.4), q = r.range(0.35, 0.75); const p: V3[] = [[Math.sin(a) * 0.08, -0.15, Math.cos(a) * 0.08], [Math.sin(a) * 0.30 * q, H * 0.3, Math.cos(a) * 0.30 * q], [Math.sin(a) * 0.62 * q + 0.22, H * 0.66, Math.cos(a) * 0.62 * q], [Math.sin(a) * 0.86 * q + 0.62, H, Math.cos(a) * 0.86 * q]]; s.tint = wood; s.tube(p, (t: number) => 0.105 - 0.075 * t, { sides: [8, 6, 5][lod], rng: r, lump: 0.02 });
    for (let k = 0; k < (lod < 2 ? 4 : 2); k++) { const t = 0.45 + k * 0.15, i0 = Math.min(2, Math.floor(t * 3)), f = t * 3 - i0, o: V3 = [lerp(p[i0][0], p[i0 + 1][0], f), lerp(p[i0][1], p[i0 + 1][1], f), lerp(p[i0][2], p[i0 + 1][2], f)], e = a + r.range(-1.5, 1.5), L = r.range(0.5, 0.95); s.tint = col('bark2', '#6d5560'); const q2: V3 = [o[0] + Math.sin(e) * L * 0.7 + 0.25, o[1] + L * 0.55, o[2] + Math.cos(e) * L * 0.7]; s.tube([o, [lerp(o[0], q2[0], 0.5), o[1] + L * 0.34, lerp(o[2], q2[2], 0.5)], q2], (u: number) => 0.040 - 0.018 * u, { sides: 5, rng: r, lump: 0.01 }); if (r.next() < 0.5) tips.push({ c: q2, r: [0.30, 0.17, 0.27] }); } }
  if (tips.length) s.crown(r, tips, { spray: 'birch', size: 0.34, cells: [3, 2, 2][lod], dense: 0.55, leaf: col('leaf', '#b5532c'), sun: col('leaf2', '#e08a3c') });
} } } as never);

/** three sheets of blue paper with torn snow, standing on the table behind the slab: the mountains one never gets to */
export function paperRange(b: Batch, y0: number, reach: number): void {
  const card = (at: V3, yaw: number, L: number, H: number, f: number, seed: number, dark: string, snow: string): void => {
    const n = Math.round(L / 1.6), top: V2[] = [], line: V2[] = []; for (let i = 0; i <= n; i++) { const u = i / n, x = (u - 0.5) * L, a = 1 - Math.abs((((u * f + seed * 0.37) % 1) + 1) % 1 * 2 - 1), c = 1 - Math.abs((((u * f * 2.3 + seed * 0.71) % 1) + 1) % 1 * 2 - 1), e = smooth(0, 0.14, u) * smooth(1, 0.86, u), h = H * (0.22 + 0.78 * Math.max(a, c * 0.72)) * (0.35 + 0.65 * e); top.push([x, h]); line.push([x, h * (0.60 + 0.16 * noise2(i * 0.9, seed * 5)) + 0.35 * (i % 2)]); }
    b.at(at, yaw, () => { b.add(extrude([[L / 2, 0], ...top.slice().reverse(), [-L / 2, 0]], 0.18), 'paper', { color: dark, top: 'none', jitter: 0 }); b.add(extrude([...line, ...top.map(([x, h]): V2 => [x, h + 0.05]).reverse()], 0.10), 'paper', { at: [0, 0, 0.14], color: snow, top: 'none', jitter: 0 }); });
  };
  const e = HALF + reach; card([-8, y0, -e - 9], 0, 136, 25, 4.2, 1, '#8f9fcc', '#d6dff5'); card([14, y0, -e - 5.4], 0, 112, 17.5, 5.1, 2, '#7286bc', '#e2e9f8'); card([-20, y0, -e - 2.2], 0, 84, 11, 5.6, 3, '#586da8', '#edf1fa');
}
/** cotton wool for fog: lumps along the foot of the slab, flat in front so that nothing hides the edge */
export function cotton(b: Batch, y0: number, reach: number): void {
  const R = new Rng('cotton'), e = HALF + reach, P: { at: V3; rot: V3; scale: V3 }[] = []; for (let i = 0; i < 118; i++) { const side = i % 4, u = R.range(-1, 1) * (e + 3), d = e + R.range(0.2, 3.4) + (side === 2 ? 0.8 : 0), r = R.range(1.3, 3.0) * (side === 2 ? 0.62 : 1), x = side === 0 ? u : side === 1 ? -d : side === 2 ? u : d, z = side === 0 ? -d : side === 2 ? d : u; if (side === 2 && clamp01(noise2(u * 0.09, 3) * 1.6 - 0.35) < R.next() * 0.8) continue; P.push({ at: [x, y0 + r * 0.12, z], rot: [0, R.range(0, TAU), 0], scale: [r * R.range(1, 1.5), r * 0.62, r] }); }
  b.instanced(P, (q) => q.add(ball(1, 14, 1), 'snow', { color: '#e9effc', top: 'none', jitter: 0 }), { ground: null });
}
