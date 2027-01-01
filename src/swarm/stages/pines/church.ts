/** A small stave church, twelve paces by eight: aisle, nave, dragons on every gable, and a tree without leaves that has grown over the roof and holds the bell. Local frame: ground at y = 0, portal toward +Z. Joinery shared with the big one of the tower game. */
import { Batch, ball, box, chain, extrude, lantern, lathe, ring, stone, tube, window, type V3 } from '@/kit';
import { GOLD, gem, starPoly } from '@/levels/clouds/craft';
import { rune } from '../kit/runes';
import { drakeHead } from '../meadow/beasts';
import { gable, post, skirt, staves } from '@/levels/stave/church';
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
  gable(b, w, A.z1 - 0.9, zf, F + 2.25, F + 4.1, { over: 0.42, og: 0.42, dragons: [true, false], ds: 1.15, crest: 0.4, ...S }); { const tri = (t: number): number => F + 2.25 + 1.65 * (1 - Math.abs(t * 2 - 1)); staves(b, [-w, zf - 0.05], [w, zf - 0.05], F + 2.1, tri, { w: 0.34, color: TAR_WARM }); } b.at([0, F + 2.95, zf + 0.10], 0, () => b.add(extrude(starPoly(0.62, 0.24), 0.07, { bevel: 0.015 }), 'brass.polished', { color: '#ffd35e' }));
  for (let i = 0; i < 2; i++) b.add(stone(2.7 + i * 0.5, 0.26, 0.8, { rng: R, round: 0.3, detail: 2 }), 'granite', { at: [0, 0.28 - i * 0.2, zf + 0.35 + i * 0.5], color: '#a4a8b2' });
  // light from inside, painted on a warm back wall you see through the door
  b.add(extrude([[-0.85, 0], [0.85, 0], [0.85, 1.5], [0.5, 2.1], [0, 2.3], [-0.5, 2.1], [-0.85, 1.5]], 0.06), ['glow', { emissive: 1.5, night: 0.9 }], { at: [0, F, A.z1 - 0.3], color: '#ff9a3c' });
  b.add(extrude([[-0.5, 0], [0.5, 0], [0.5, 1.15], [0.3, 1.6], [0, 1.75], [-0.3, 1.6], [-0.5, 1.15]], 0.04), ['glow', { emissive: 1.9, night: 0.9 }], { at: [0, F, A.z1 - 0.25], color: '#ffe2a0' }); b.at([0, F + 1.05, A.z1 - 0.2], 0, () => b.add(extrude(starPoly(0.36, 0.2), 0.04, { bevel: 0 }), 'wood.tar', { color: TAR })); b.add(box(0.62, 0.5, 0.05), 'wood.tar', { at: [0, F + 0.25, A.z1 - 0.2], color: TAR_WARM });
  for (const s of [-1, 1]) b.add(box(0.78, 2.0, 0.09), 'wood.tar', { at: [s * 1.02, F + 1.0, A.z1 + 0.42], rot: [0, s * 1.05, 0], color: HONEY }); // the leaves stand open for (const s of [-1, 1]) lantern(b, { at: [s * (w + 0.1), F + 1.95, zf + 0.1], kind: 'hang', light: 0 });
  b.light([0, 1.9, zf + 1.2], { color: '#ffb562', intensity: 46, radius: 15, priority: 3 }); for (const s of [-1, 1]) b.light([s * 5, 1.6, 0], { color: '#ffb060', intensity: 16, radius: 9 });
  for (const e of [-1, 1]) drakeHead(b, [0, Y.r - 0.35, e > 0 ? N.z1 + 0.35 : N.z0 - 0.35], -e * Math.PI / 2, 0.82, { skin: HONEY, surf: 'wood.tar', fin: '#3f8f86', eye: '#ffd27a' });
  arch(b, Y.r, swing);
}
/** Two roots came up on either side of the nave, went over the roof and met. The bell is theirs now. Nobody has hung it there; it was up in the turret one night, and the next there was no turret. */
function arch(b: Batch, ridge: number, swing: MakeBell): void {
  const T = Math.PI * 2, top = ridge + 4.6, BARK = ['#7a6070', '#8c7280', '#6a5262'], way = (s: number, o: number, t: number): V3 => { const P: V3[] = [[3.95, -0.4, 1.9], [3.75, 1.8, 1.5], [3.5, 3.4, 1.1], [2.55, 5.0, 0.9], [2.15, 7.2, 0.9], [2.05, ridge + 0.4, 0.9], [1.95, ridge + 2.4, 0.9], [1.1, ridge + 4.1, 0.9], [-0.35, top, 0.9]], f = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, a = P[i], c = P[i + 1], w = 0.24 * (1 - 0.5 * t), q = t * 15 + o * T / 3 + (s > 0 ? 0 : 1); return [s * (a[0] + (c[0] - a[0]) * k) + Math.cos(q) * w, a[1] + (c[1] - a[1]) * k + 0.1 * Math.sin(q * 1.3), a[2] + (c[2] - a[2]) * k * 1 + Math.sin(q) * w * 1.3]; };
  for (const s of [-1, 1]) for (let o = 0; o < 3; o++) b.add(tube(Array.from({ length: 30 }, (_, i) => way(s, o, i / 29)), (t) => (0.34 - 0.06 * o) * (1 - 0.52 * t), { around: 7 }), 'bark', { color: BARK[o], top: 'moss', topAmount: 0.55 });
  // feet in the ground, twigs at the top, a few leaves that should not be there in the dark
  for (const s of [-1, 1]) for (const [x, z] of [[4.9, 2.9], [5.2, 1.3], [4.3, 3.5]]) b.add(tube([[s * 3.9, 0.9, 1.8], [s * (3.9 + (x - 3.9) * 0.6), 0.35, 1.8 + (z - 1.8) * 0.6], [s * x, -0.15, z]], (t) => 0.24 * (1 - 0.7 * t), { around: 6 }), 'bark', { color: BARK[1] }); const R = b.rng;
  for (let i = 0; i < 9; i++) { const a = -1.25 + (i / 8) * 2.5, x = Math.sin(a) * 1.5, y = ridge + 3.1 + Math.cos(a) * 1.4, l = 1.0 + 0.9 * ((i * 5) % 4) / 3, z = 0.9 + ((i % 3) - 1) * 0.35, e: V3 = [x + Math.sin(a) * l, y + Math.cos(a) * l + 0.35, z + ((i % 3) - 1) * 0.5]; b.add(tube([[x, y, z], [x + Math.sin(a + 0.25) * l * 0.6, y + Math.cos(a + 0.25) * l * 0.6, z], e], (t) => 0.13 * (1 - 0.8 * t), { around: 5 }), 'bark', { color: BARK[i % 3] }); for (let k = 0; k < 5; k++) { const q = R.range(0, T), d = R.range(0.1, 0.4); b.add(ball(0.17, 6), ['glow', { emissive: 0.9, night: 0.9 }], { at: [e[0] + Math.cos(q) * d, e[1] + R.range(-0.2, 0.3), e[2] + Math.sin(q) * d], scale: [1.2, 0.35, 0.8], rot: [R.range(-0.5, 0.5), q, R.range(-0.5, 0.5)], color: k % 2 ? '#8ff0c0' : '#c8f7a0' }); } }
  for (const s of [-1, 1]) gem(b, [s * 1.95, ridge + 1.6, 1.35], 0.15, 0.42, 0.3, '#9ff2cc', ['glow.always', { emissive: 1.5 }]); b.add(chain([0, top - 0.1, 0.9], [0, top - 0.95, 0.9], { link: 0.2, r: 0.035, sag: 0 }), 'brass.polished', { color: GOLD });
  b.node('bell', [0, top - 0.85, 0.9], 0, (n) => {
    n.add(ring(0.16, 0.05, 14, 6).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, -0.1, 0], color: GOLD }); n.add(lathe([[0, -0.2], [0.34, -0.24], [0.52, -0.42], [0.60, -0.9], [0.72, -1.45], [1.02, -1.95], [1.08, -2.08], [0.98, -2.08], [0.64, -1.5], [0.5, -0.5], [0, -0.35]], 26), 'brass.polished', { color: '#e0a23c' }); for (const [y, q] of [[-0.62, 0.575], [-1.38, 0.72], [-1.98, 1.06]]) n.add(ring(q, 0.045, 28, 6), 'brass.polished', { at: [0, y, 0], color: '#ffd76e' });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * T; n.at([Math.sin(a) * 0.645, -1.0, Math.cos(a) * 0.645], [-0.14, a, 0], () => rune(n, k + 1, 0.42, { deep: 0.03, color: '#9ff2cc' })); } gem(n, [0, -2.1, 0], 0.2, 0.5, 0.34, '#c8ffe4', ['glow.always', { emissive: 1.8 }]);
  }, (o, tm, dt) => { o.rotation.x = swing(tm, dt); }); b.light([0, ridge + 1.5, 2.9], { color: '#a8f0cc', intensity: 20, radius: 10, priority: 2 });
}
/** what stands about in a churchyard: slabs with a sign on them, stones with a hole to look through, and small lights that somebody still fills */
export function yard(b: Batch, at: (x: number, z: number, y?: number) => V3, cx: number, cz: number): void {
  const R = b.rng, LIGHT = ['#ffb45e', '#9ff2cc']; const list: [number, number, 'eye' | 'slab'][] = [[-6.4, 2.4, 'eye'], [-8.2, 0.6, 'slab'], [-6.6, -2.2, 'slab'], [-8.6, -4, 'eye'], [6.6, -1.4, 'eye'], [8.4, -3.2, 'slab'], [6.2, -4.6, 'slab'], [-9.8, 3.2, 'slab']];
  for (const [x, z, k] of list) b.at(at(cx + x, cz + z), [R.range(-0.08, 0.08), R.range(-0.3, 0.3), R.range(-0.13, 0.13)], () => {
    if (k === 'eye') { b.add(extrude([[-0.24, -0.2], [0.24, -0.2], [0.17, 0.75], [-0.17, 0.75]], 0.2, { bevel: 0.03 }), 'granite', { color: '#a0a6b4' }); b.add(ring(0.42, 0.14, 22, 7).rot(Math.PI / 2, 0, 0), 'granite', { at: [0, 1.08, 0.1], color: '#b0b6c6', top: 'moss', topAmount: 0.4 }); gem(b, [0, 1.08, 0.1], 0.12, 0.2, 0.2, '#9ff2cc', ['glow', { emissive: 1.4, night: 0.9 }]); } else { b.add(extrude([[-0.45, -0.2], [0.45, -0.2], [0.45, 0.75], [0.25, 1.0], [0, 1.08], [-0.25, 1.0], [-0.45, 0.75]], 0.22, { smooth: 30 }), 'granite', { color: '#a0a6b4', top: 'moss', topAmount: 0.5 }); b.at([0, 0.52, 0.225], 0, () => rune(b, Math.round(x + 20) % 10, 0.5, { deep: 0.02, color: '#9ff2cc' })); }
    b.add(stone(0.95, 0.28, 1.5, { rng: R, round: 0.8, detail: 2 }), 'moss', { at: [0, 0, 0.9], color: '#5f8f58' }); if (R.chance(0.7)) { b.add(lathe([[0, 0], [0.13, 0], [0.14, 0.26], [0.08, 0.34], [0, 0.34]], 9), 'glow', { at: [0.3, 0.02, 0.45], color: R.pick(LIGHT) }); }
  });
}
