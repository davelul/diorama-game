/** The landmark: a cast-iron tower in red and white, bolted together ring by ring, with a brass-and-glass lantern on top. */
import { Batch, ball, box, chain, cyl, extrude, lathe, ring, tube, type SurfaceDef, type V2, type V3 } from '@/kit';
import { gableRoof } from '@/kit/build';
import { RED, WHITE, door, lantern, pane, sash } from './parts';

const TAU = Math.PI * 2;
/** heights above the rock. FLAME must match LAMP.y in land.ts */
const FOOT = 0.75, GALLERY = 8.55, GLASS0 = 9.62, GLASS1 = 11.38; export const FLAME = 10.5;
const radius = (y: number): number => 1.72 - 0.62 * ((y - FOOT) / (GALLERY - FOOT)) ** 0.8;
/** ship's paint over cast iron: rust, not bare metal, where it has chipped */
const CAST: [string, Partial<SurfaceDef>] = ['enamel', { core: '#7a4227', coreMetal: 0.1, coreRough: 0.9, wear: 0.1, edge: 0.34, dirt: 0.6, dirtColor: '#6e4a30', macro: 0.35, rough: 1.25 }];
/** prism glass, faked solid: pale sea-green, lit from within */
const PRISM: [string, Partial<SurfaceDef>] = ['lacquer', { color: '#c9e6d6', rough: 0.25, wear: 0, edge: 0, dirt: 0.1, emissive: 1.1, night: 0.8, flicker: 0 }];
const around = (n: number, r: number, y: number, f: (at: V3, yaw: number, i: number) => void, a0 = 0): void => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; f([Math.sin(a) * r, y, Math.cos(a) * r], a, i); } };

/** Origin on the rock, door toward local +Z. The rotating optic is the node 'optic', the vane is 'vane'. */
export function lighthouse(b: Batch): void {
  const R = b.rng;
  // --- footing: two courses of dressed granite on the living rock, three steps up to the door
  for (const [y, h, r, n] of [[0.0, 0.42, 2.12, 18], [0.42, 0.36, 1.98, 17]]) around(n, r - 0.24, y + h / 2 - 0.06, (at, yaw) => { b.add(box((TAU * r) / n - 0.02, h, 0.5, { rng: R, bevel: 0.045, wobble: 0.02 }), 'granite', { at, rot: yaw + R.range(-0.02, 0.02), color: '#a19c95', jitter: 0.14 }); }, y);
  b.add(cyl(1.9, 1.86, 0.1, 40), 'granite', { at: [0, FOOT - 0.09, 0], color: '#96918b' });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.add(box(0.66, 0.24, 0.42, { rng: R, bevel: 0.035, wobble: 0.02 }), 'granite', { at: [s * 0.33, FOOT - 0.12 - i * 0.2, 1.86 + i * 0.3], jitter: 0.12, color: '#a6a198' });
  // --- tower: eight rings of plates, flanged and bolted
  const N = 8, dh = (GALLERY - FOOT) / N, bolts: { at: V3; rot: V3 }[] = [], band = [WHITE, WHITE, RED, RED, WHITE, WHITE, RED, RED];
  for (let k = 0; k < N; k++) {
    const y0 = FOOT + k * dh, y1 = y0 + dh, r0 = radius(y0), r1 = radius(y1), c = band[k];
    b.add(lathe([[r0, y0 + 0.03], [(r0 + r1) / 2 + 0.004, (y0 + y1) / 2], [r1, y1 - 0.03]], 48, { bevel: 0 }), CAST, { color: c, jitter: 0.03 });
    b.add(lathe([[r1 - 0.02, y1 - 0.055], [r1 + 0.045, y1 - 0.045], [r1 + 0.045, y1 + 0.045], [r1 - 0.02, y1 + 0.055]], 48, { bevel: 0.012 }), CAST, { color: c, wear: 0.12 });
    around(8, 1, 0, (_at, yaw) => { const p = (y: number): V3 => { const r = radius(y) + 0.012; return [Math.sin(yaw) * r, y, Math.cos(yaw) * r]; }; const mid = p((y0 + y1) / 2); b.add(box(0.075, dh - 0.09, 0.045, { bevel: 0.012 }), CAST, { at: mid, rot: [-(r0 - r1) / dh, yaw, 0], color: c, wear: 0.1 }); }, (k % 2) * (TAU / 16));
    around(24, r1 + 0.05, y1, (at, yaw) => bolts.push({ at, rot: [Math.PI / 2, yaw, 0] }), 0.07);
  }
  b.instanced(bolts, (q) => q.add(cyl(0.026, 0.02, 0.028, 6, { bevel: 0.006 }), 'iron', { color: '#7d5a4a' }), { ground: null });
  // stair windows winding up the tower, each with a little iron hood
  for (const [a, y] of [[0.62, 2.55], [-0.42, 4.35], [0.5, 6.15], [-0.5, 7.5]] as V2[]) { const r = radius(y + 0.3) + 0.0, tilt = -0.08; b.at([Math.sin(a) * r, y, Math.cos(a) * r], [tilt, a, 0], () => {
    b.add(box(0.5, 0.86, 0.12, { bevel: 0.03 }), CAST, { at: [0, 0.36, -0.02], color: WHITE }); pane(b, 0.32, 0.64, [0, 0.04, 0.05], { style: 1, light: 0.95 }); for (const x of [-0.18, 0.18]) b.add(box(0.05, 0.72, 0.06), CAST, { at: [x, 0.36, 0.06], color: WHITE }); for (const h of [0.02, 0.36, 0.7]) b.add(box(0.4, 0.04, 0.06), CAST, { at: [0, h, 0.06], color: WHITE }); b.add(box(0.6, 0.05, 0.26, { bevel: 0.015 }), CAST, { at: [0, 0.82, 0.08], rot: [0.32, 0, 0], color: RED }); }); }
  // --- the door the road leads to
  b.at([0, FOOT - 0.02, radius(FOOT) - 0.1], 0, () => {
    b.add(box(1.24, 1.98, 0.34, { bevel: 0.04 }), CAST, { at: [0, 0.98, 0.0], color: WHITE }); door(b, 0.84, 1.62, [0, 0.02, 0.17], { color: '#2f5d57', pane: true });
    const tri: V2[] = [[-0.76, 0], [0.76, 0], [0, 0.42]]; b.add(extrude(tri, 0.5, { bevel: 0.03 }), CAST, { at: [0, 1.96, 0.06], color: RED }); b.add(cyl(0.12, 0.12, 0.03, 20), 'brass.polished', { at: [0, 2.08, 0.31], rot: [Math.PI / 2, 0, 0] });
    b.add(tube([[0.72, 1.62, 0.12], [0.74, 1.8, 0.24], [0.74, 1.78, 0.42]], 0.018, { around: 6 }), 'iron'); lantern(b, [0.74, 1.79, 0.42], { s: 1.05, power: 16, radius: 7, priority: 3 });
    for (const s of [-1, 1]) { b.add(cyl(0.03, 0.03, 0.95, 8), 'iron', { at: [s * 0.62, -0.1, 0.55] }); b.add(cyl(0.03, 0.03, 0.95, 8), 'iron', { at: [s * 0.62, -0.72, 1.5] }); b.add(ball(0.05, 8), 'brass', { at: [s * 0.62, 0.87, 0.55] }); b.add(ball(0.05, 8), 'brass', { at: [s * 0.62, 0.25, 1.5] }); b.add(chain([s * 0.62, 0.78, 0.55], [s * 0.62, 0.16, 1.5], { sag: 0.12, link: 0.1, r: 0.012 }), 'iron'); }
  });
  // --- gallery on sixteen brackets
  const rg = 1.92, rt = radius(GALLERY);
  around(16, rt - 0.02, GALLERY - 0.62, (at, yaw) => b.add(extrude([[0, 0], [0.09, 0.05], [0.2, 0.22], [0.45, 0.42], [0.74, 0.5], [0.74, 0.6], [0, 0.6]], 0.07, { bevel: 0.015, smooth: 50 }), CAST, { at, rot: yaw - Math.PI / 2, color: WHITE }));
  b.add(lathe([[rt - 0.1, GALLERY - 0.03], [rg - 0.06, GALLERY - 0.03], [rg, GALLERY + 0.01], [rg, GALLERY + 0.09], [rg - 0.05, GALLERY + 0.12], [0.6, GALLERY + 0.12]], 48, { bevel: 0.015 }), CAST, { color: WHITE });
  around(20, rg - 0.1, GALLERY + 0.1, (at, yaw, i) => { b.add(cyl(0.024, 0.02, 0.98, 7), CAST, { at, rot: yaw, color: WHITE }); b.add(ball(0.042, 8), CAST, { at: [at[0], at[1] + 1.0, at[2]], color: i % 5 ? WHITE : RED }); });
  for (const [h, r] of [[0.34, 0.013], [0.64, 0.013], [0.95, 0.022]]) b.add(ring(rg - 0.1, r, 48, 6), CAST, { at: [0, GALLERY + 0.1 + h, 0], color: WHITE });
  // --- lantern room: parapet, lattice glazing, dome
  const rl = 0.98; b.add(lathe([[rl + 0.1, GALLERY + 0.1], [rl + 0.1, GALLERY + 0.2], [rl, GALLERY + 0.26], [rl, GLASS0 - 0.1], [rl + 0.07, GLASS0 - 0.06], [rl + 0.07, GLASS0], [rl - 0.1, GLASS0 + 0.02]], 40, { bevel: 0.015 }), CAST, { color: RED });
  b.at([0, GALLERY + 0.12, 0], 2.4, () => { b.add(box(0.46, 0.84, 0.05), CAST, { at: [0, 0.46, rl + 0.01], color: WHITE }); b.add(ball(0.03, 8), 'brass', { at: [0.16, 0.46, rl + 0.05] }); });
  const H = GLASS1 - GLASS0, nb = 12, sl = Math.PI / nb;
  around(nb, rl, GLASS0 + H / 2, (at, yaw) => { b.add(box(0.036, H, 0.045, { bevel: 0.01 }), 'brass', { at, rot: yaw }); });
  for (let i = 0; i < nb; i++) for (const s of [1, -1]) { const pts: V3[] = []; for (let k = 0; k <= 4; k++) { const a = (i / nb) * TAU + s * (k / 4) * sl * 2, y = GLASS0 + (k / 4) * H; pts.push([Math.sin(a) * rl, y, Math.cos(a) * rl]); } b.add(tube(pts, 0.011, { around: 5, caps: false }), 'brass'); }
  for (const y of [GLASS0 + H * 0.5]) b.add(ring(rl, 0.018, 40, 5), 'brass', { at: [0, y, 0] });
  b.add(lathe([[rl - 0.02, GLASS0], [rl - 0.02, GLASS1]], 36, { bevel: 0 }), 'glow', { bucket: 'glass', color: '#eef6f2', data: [0, 1, 0, 40] });
  b.add(lathe([[rl - 0.08, GLASS1 - 0.02], [rl + 0.12, GLASS1], [rl + 0.17, GLASS1 + 0.06], [rl + 0.12, GLASS1 + 0.12], [rl + 0.02, GLASS1 + 0.2], [0.84, GLASS1 + 0.44], [0.55, GLASS1 + 0.72], [0.26, GLASS1 + 0.87], [0.2, GLASS1 + 0.95], [0.17, GLASS1 + 1.06], [0, GLASS1 + 1.06]], 36, { crease: 40 }), CAST, { color: RED });
  around(12, 1, 0, (_a, yaw) => { const P: V2[] = [[rl + 0.04, 0.19], [0.86, 0.44], [0.57, 0.73], [0.27, 0.885]]; b.add(tube(P.map(([r, y]): V3 => [Math.sin(yaw) * r, GLASS1 + y, Math.cos(yaw) * r]), 0.022, { around: 5 }), CAST, { color: RED, wear: 0.1 }); });
  b.add(lathe([[0.12, 0], [0.2, 0.05], [0.24, 0.16], [0.2, 0.27], [0.08, 0.33], [0.04, 0.42], [0, 0.42]], 18), 'brass', { at: [0, GLASS1 + 1.04, 0] });
  // lightning rod with its cable down the tower
  b.add(cyl(0.016, 0.008, 0.95, 6), 'copper', { at: [0, GLASS1 + 1.44, 0] }); { const a = 2.0, pts: V3[] = [[Math.sin(a) * (rg + 0.02), GALLERY + 0.05, Math.cos(a) * (rg + 0.02)]]; for (let y = GALLERY - 0.7; y > 0.2; y -= 0.6) pts.push([Math.sin(a) * (radius(Math.max(FOOT, y)) + 0.07), y, Math.cos(a) * (radius(Math.max(FOOT, y)) + 0.07)]); b.add(tube(pts, 0.014, { around: 5 }), 'copper.patina'); }
  // the vane is a cod, naturally
  b.node('vane', [0, GLASS1 + 1.95, 0], 0, (v) => {
    const cod: V2[] = [[0.62, 0.02], [0.5, 0.1], [0.3, 0.15], [0.16, 0.25], [0.1, 0.15], [-0.05, 0.14], [-0.12, 0.2], [-0.2, 0.11], [-0.38, 0.05], [-0.6, 0.18], [-0.54, 0], [-0.6, -0.17], [-0.38, -0.04], [-0.16, -0.1], [-0.2, -0.17], [0.02, -0.12], [0.3, -0.13], [0.52, -0.07]];
    v.add(extrude(cod, 0.03, { bevel: 0.008 }), 'copper.patina', { wear: 0.1 }); v.add(ball(0.045, 8), 'brass.polished', { at: [0, -0.2, 0] });
  }, (o, t) => { o.rotation.y = -0.65 + Math.sin(t * 0.23) * 0.16 + Math.sin(t * 0.71) * 0.07; });
  // --- the optic: a barrel of prisms round one bulb, two bull's-eyes, turning on its brass table
  b.add(lathe([[0, GALLERY + 0.1], [0.3, GALLERY + 0.1], [0.16, GALLERY + 0.3], [0.13, FLAME - 0.78], [0.4, FLAME - 0.72], [0.4, FLAME - 0.66], [0, FLAME - 0.66]], 20), 'brass', {});
  b.node('optic', [0, FLAME, 0], 0, (v) => {
    for (let k = 0; k < 11; k++) { const y = -0.55 + k * 0.11, r = 0.5 - 0.19 * (Math.abs(y) / 0.56) ** 2.2, t = -Math.sign(y) * 0.02; v.add(lathe([[r - 0.045, y - 0.032 + t], [r + 0.018, y - 0.022], [r + 0.018, y + 0.022], [r - 0.045, y + 0.032 + t]], 26, { bevel: 0.006 }), PRISM, { jitter: 0.02 }); }
    for (const s of [0, 1]) v.at([0, 0, 0], s * Math.PI, () => { for (const [r0, z] of [[0.0, 0.63], [0.13, 0.605], [0.21, 0.57]]) v.add(lathe([[r0, 0.03], [r0 + 0.065, 0], [r0 + 0.065, -0.04], [r0, -0.04]], 22, { bevel: 0.006 }), PRISM, { at: [0, 0, z], rot: [Math.PI / 2, 0, 0], jitter: 0.02 }); v.add(ring(0.3, 0.022, 24, 6), 'brass.polished', { at: [0, 0, 0.5], rot: [Math.PI / 2, 0, 0] }); });
    for (const y of [-0.62, 0.62]) v.add(ring(0.34, 0.03, 24, 6), 'brass.polished', { at: [0, y, 0] }); for (let i = 0; i < 6; i++) { const a = (i / 6 + 1 / 12) * TAU; v.add(tube([-1, -0.5, 0, 0.5, 1].map((k): V3 => { const r = 0.51 - 0.17 * Math.abs(k) ** 2.4; return [Math.sin(a) * r, k * 0.62, Math.cos(a) * r]; }), 0.013, { around: 5 }), 'brass.polished'); }
    v.add(ball(0.11, 12, 1.4), 'glow.always', { color: '#ffd59a' });
  });
}

/** The keeper's store: one room, one stove, no visitors. Origin on the ground; gable along local Z. */
export function keeperStore(b: Batch, hx: number, hz: number): void {
  const w = hx * 2, d = hz * 2, h = 1.75, R = b.rng;
  b.add(box(w + 0.16, 0.7, d + 0.16, { bevel: 0.05 }), 'wall.rubble', { at: [0, -0.2, 0], color: '#a39d94' });
  b.add(box(w, h, d, { bevel: 0.06 }), 'plaster', { at: [0, h / 2 + 0.1, 0], color: '#f0eadc' });
  for (const s of [-1, 1]) { const g: V2[] = [[-hx, 0], [hx, 0], [0, hx * 0.95]]; b.add(extrude(g, 0.12, { bevel: 0.02 }), 'plaster', { at: [0, h + 0.1, s * (hz - 0.06)], color: '#f0eadc' }); for (const x of [-hx, hx]) for (let k = 0; k < 5; k++) b.add(box(0.3 + (k % 2) * 0.12, 0.31, 0.2, { rng: R, bevel: 0.03, wobble: 0.015 }), 'granite', { at: [x - Math.sign(x) * (0.13 + (k % 2) * 0.05), 0.28 + k * 0.34, s * (hz - 0.08)], color: '#a9a49b' }); }
  gableRoof(b, { at: [0, h + 0.1, 0], rot: Math.PI / 2, w: d, d: w, rise: hx * 0.95, cover: 'slate', overGable: 0.18, overEave: 0.24, barge: RED, sag: 0.03, color: '#56606b' });
  door(b, 0.74, 1.42, [0, 0.14, hz + 0.01], { color: RED }); b.add(box(1.0, 0.2, 0.5, { rng: R, bevel: 0.04, wobble: 0.03 }), 'granite', { at: [0, 0.03, hz + 0.32] });
  for (const s of [-1, 1]) sash(b, 0.52, 0.6, [s * (hx + 0.005), 0.85, 0.35 * s], { rot: (s * Math.PI) / 2 });
  // chimney, water butt, ladder to nowhere in particular
  b.add(box(0.42, 1.0, 0.42, { bevel: 0.03 }), 'wall.brick', { at: [0.1, h + hx * 0.95 + 0.1, -hz * 0.45], tex: 0.6 }); b.add(box(0.52, 0.1, 0.52, { bevel: 0.03 }), 'granite', { at: [0.1, h + hx * 0.95 + 0.62, -hz * 0.45] }); b.anchor('smoke', [0.1, h + hx * 0.95 + 0.75, -hz * 0.45]);
}
