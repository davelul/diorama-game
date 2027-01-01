/**
 * The island under the drowned temple. Pure numbers and no renderer, like land.ts (see kit/island).
 * The composition: the temple stands heavy at the back, so the keel hangs under the lagoon in front of it; two springs float behind the cliffs and pour into the brooks; the lagoon leaves over two bites in the front edge,
 * and between those, under a shelf of its own, the eldest of the faces looks out over the clouds. It is the only one that ever wept.
 */
import type { V3 } from '@/kit';
import type { IslandKit, IslandOpts } from '@/kit/island';
import { noise2, smooth } from '@/core/math';
import { seam } from './seam';
import { AIR, MOUTHS, WATER_Y, basinD, ground, masonry } from './land';

/** the same two greens as the moss on land (GREEN in art.ts): one island, one lawn */
export const TURF: [string, string] = ['#4b8a4c', '#86b64e'];
/** darker and lighter cushions of moss that lie over the line where the land ends */
const MOSS: [string, string][] = [['#3f7c48', '#6b9f4a'], ['#4b8a4c', '#86b64e'], ['#447f52', '#74a856'], ['#5b8f48', '#97bd58']];
/** the face in the flank: middle of the brow's shelf, how wide it is from the middle to the cheek, height of the chin */
export const ELDER = { x: 6.3, z: 25.3, s: 4.3, y: -14.2 };
/** where the two springs float, and where their water comes down on the cliff */
const SPRINGS: { x: number; y: number; z: number; r: number; to: V3; w: number }[] = [
  { x: -22.6, y: 14.6, z: -30.6, r: 3.5, to: [-21.8, 10.2, -23.2], w: 1.9 },
  { x: 22.6, y: 12.0, z: -30.6, r: 3.3, to: [21.8, 7.9, -23.4], w: 1.7 },
];
export const ISLE: IslandOpts = {
  look: { top: '#d6c8a4', mid: '#8c9a98', low: '#465c8e', band: '#6d7f84', moss: '#467f46', moss2: '#79a74a' }, crystal: 'aether', turf: TURF, bloom: '#ff9a5a', depth: 37, tones: ['#d2fbe9', '#63dccd', '#25a5c0'],
  grown: (x, z) => smooth(7.5, 5.5, ground(x, z)) * (basinD(x, z) > -1 ? 0.3 : 1),
  peaks: [{ x: -6, z: 3, h: 37, r: 20 }, { x: 15, z: -6, h: 23, r: 13 }, { x: -19, z: -12, h: 16, r: 10 }],
  // the lagoon has eaten two bites out of the front; behind, the cliffs have come down where nobody climbs
  bays: [{ x: -3.4, z: 31.4, r: 7.0 }, { x: 15.2, z: 31.2, r: 5.8 }, { x: -35, z: -31, r: 11.2 }, { x: -12.6, z: -31.6, r: 6.6 }, { x: -35, z: -18, r: 6.3 }, { x: 34.8, z: -30.6, r: 10.6 }, { x: 35, z: -19.5, r: 5.9 }, { x: 16.8, z: -31, r: 5.4 }],
  outcrops: [
    // the front: the elder's brow in the middle, a low shelf at each end
    { x: ELDER.x, z: 26, w: 11.4, out: 1.6, drop: -0.35, lean: 1, turf: true, depth: 3.4 } /* the rest of the brow is our own (brow), so that nothing hangs or floats in front of the face */, { x: -13.5, z: 26, w: 8, out: 3.6, drop: -0.3, lean: -1, turf: true }, { x: -24.5, z: 26, w: 11, out: 5.4, drop: 0.4, turf: true, lean: 1, lantern: 1.6 }, { x: 25, z: 26, w: 10.5, out: 4.8, drop: 0.5, turf: true, lean: -1 },
    // the right side: a step under the yawning head, a green tongue with a tree, a broken stair of stone below the cliff
    { x: 30, z: 20, w: 7, out: 3.0, drop: 0.9, turf: true, lean: 1 }, { x: 30, z: 7.5, w: 9, out: 5.8, drop: 0.7, turf: true, lean: -1, tree: 3.4 }, { x: 30, z: -4, w: 8, out: 3.0, drop: 1.6, lean: 1 }, { x: 30, z: -12.5, w: 7, out: 5.0, drop: 0.4, spire: 4.6, turf: false },
    // the left side, always in the picture
    { x: -30, z: 17.5, w: 10, out: 5.6, drop: 0.5, turf: true, lean: 1, tree: 3.0 }, { x: -30, z: 7.5, w: 6, out: 2.4, drop: 1.6, turf: true }, { x: -30, z: -2.5, w: 9, out: 4.6, drop: 2.6, turf: true, crystal: 2.4, lean: -1 }, { x: -30, z: -11, w: 7, out: 3.4, drop: 1.0, turf: true },
    // behind: needles by the left spring, the gate the builders came through
    { x: -6, z: -26, w: 8, out: 4.4, drop: 0.5, turf: true, tree: 3.2 }, { x: 4.5, z: -26, w: 10, out: 6.0, drop: 0.3, turf: true, arch: 5.4, lean: 1 }, { x: 28, z: -24, w: 5, out: 3, drop: 2, spire: 3.4, turf: false },
  ],
  falls: [{ x: -3.4, z: 24.4, width: 7.4, flow: 1.1 }, { x: 15.2, z: 25.4, width: 3.0 }],
  veins: [[-22, 26], [30, 1], [-30, 11], [22, 26]],
  islets: [
    ...SPRINGS.map(({ x, y, z, r }, i) => ({ x, y, z, r, tree: 2 - i, crystal: true, depth: r * 1.7, bob: 0.06 })),
    { x: 41, y: -3.5, z: -7, r: 4.6, kind: 'twin' as const, tree: 2, lantern: true, crystal: true }, { x: -40, y: -4.5, z: 4, r: 4.0, tree: 1, lantern: true, chain: true }, { x: 7, y: 3.5, z: -45, r: 6, kind: 'arch' as const, fall: true },
    { x: -17, y: -13, z: 38, r: 3.6, kind: 'arch' as const }, { x: 27, y: -15, z: 40, r: 3.4, kind: 'bare' as const }, { x: 53, y: -16, z: 14, r: 5.2, tree: 2, fall: true }, { x: -52, y: -17, z: -18, r: 5.4, tree: 1, kind: 'twin' as const },
  ],
};
/** is there a gate or its throat here? */
const gate = (x: number, z: number): boolean => MOUTHS.some(({ at: [a, b], out: [u, v] }) => { const dx = x - a, dz = z - b, d = dx * u + dz * v; return d > -6 && d < 7 && Math.abs(dx * v - dz * u) < 3.0; });
/** The head that yawns stands with its back to the sky. The rock it was cut from still grows up behind it, in shelves, with moss on each and creepers down the face: nobody sees a wall from out there */
function nape(k: IslandKit): void {
  const { at: [ax, az], out: [u, v] } = MOUTHS[1], R = k.rng.fork('nape'), P = (side: number, back: number): [number, number] => [ax + v * side - u * back, az - u * side - v * back]; const marks: [number, number, number, number][] = [];
  for (const [side, back, top, r, long] of [[0.3, 4.3, 4.9, 2.1, 1.25], [2.9, 3.5, 3.9, 1.9, 1.1], [-2.7, 3.9, 3.7, 1.75, 1.1], [4.3, 1.5, 2.7, 1.55, 1.0], [-3.9, 2.6, 2.2, 1.3, 1.0], [1.4, 5.6, 2.9, 1.8, 1.2], [3.9, 4.9, 1.9, 1.7, 1.1], [-1.5, 5.7, 1.9, 1.6, 1.1], [4.9, 2.9, 0.9, 1.6, 1.1], [0.2, 6.9, 0.7, 1.7, 1.3]] as const) { const [x, z] = P(side, back), m = k.rocks.count; k.rocks.mass(top + 0.5, 11, 0).shard({ x, z, top, r, long, turn: Math.atan2(-u, v), depth: top + R.range(5.5, 8.5), lean: [-u * -1.2, -v * -1.2], waist: 0.55, girth: 0.9, courses: 3, sides: 7, moss: 0.5, tilt: 0.1, chisel: 0.5 }); marks.push([x, z, r, m]); }
  for (const [x, z, r, m] of marks) { const h = k.rocks.top(x, z, m); if (h === null) continue; const ph = R.next() * 9; k.paint.cap({ at: [x, h, z], r: r * 0.92, colors: R.pick(MOSS), seg: 12, hang: 0.5, y: (a, b) => Math.min(h + 0.6, Math.max(h - 0.75, k.rocks.top(a, b, m) ?? h - 0.2)) + 0.08, out: (a) => { const c = Math.cos(a), q = Math.sin(a); let l = r * (0.82 + 0.5 * noise2(c * 1.5 + ph, q * 1.5 + ph)); for (let p = 0.3; p < l; p += 0.15) { const t = k.rocks.top(x + c * p, z + q * p, m); if (t === null || Math.abs(t - h) > 0.7) { l = p; break; } } return l / (r * 0.92); } });
    k.paint.tufts(Array.from({ length: 7 }, (_, i): V3 => { const a = i * 2.4, q = r * 0.75 * Math.sqrt((i + 0.5) / 7), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; return [X, (k.rocks.top(X, Z) ?? h) + 0.05, Z]; }), 0.5, TURF, ['#ffe08a', '#ff9a5a']);
    for (let i = 0; i < 3; i++) { const a = Math.atan2(-v, -u) + R.range(-1.1, 1.1), c = Math.cos(a), q = Math.sin(a), hit = k.rocks.touch([x + c * r * 2.4, h - 0.35, z + q * r * 2.4], [-c, 0, -q], r * 2.4); if (hit) k.paint.vine([hit[0], hit[1], hit[2]], [c, q], R.range(1.2, 3.4), TURF, R.chance(0.4) ? '#ff9a5a' : undefined); } }
  { const [x, z] = P(0.5, 4.5); k.paint.tree([x, (k.rocks.top(x, z) ?? 4.9) - 0.05, z], 2.9, TURF, { lean: [0.22, -0.1] }); } k.rocks.mass(2.5, 20, 0);
}
/** The hollow kapok on the right bank is a stump, and stumps are nurseries. Its roots stand out from it like fins and go over the edge of the world to look for water; young trees have taken the top, and creepers hang down its back */
function kapok(k: IslandKit): void {
  const { at: [ax, az], out: [u, v], y: mid } = AIR[0], R = k.rng.fork('kapok'), cx = ax - u * 1.05, cz = az - v * 1.05, top = mid + 2.3, bark = '#86643f', pale = '#b08c60', front = Math.atan2(v, u); const g = ground(cx, cz);
  for (let i = 0; i < 7; i++) { const a = front + 0.85 + (i / 6) * (6.2832 - 1.7), c = Math.cos(a), q = Math.sin(a), reach = R.range(1.9, 2.9) * (i % 6 ? 1 : 0.68), P = (r: number, y: number, t = 0): V3 => [cx + c * r - q * t, y, cz + q * r + c * t], X = cx + c * reach, Z = cz + q * reach, over = X > 29.7, t = R.range(-0.35, 0.35);
    const pts: V3[] = [P(0.90, mid + 1.5), P(1.06, mid + 0.3), P(1.34, g + (mid - g) * 0.52, t * 0.15), P(1.70, g + 0.85, t * 0.35), P(reach * 0.78, (over ? g : ground(cx + c * reach * 0.78, cz + q * reach * 0.78)) + 0.32, t * 0.7)]; if (over) pts.push(P(reach + 0.35, g + 0.05, t), P(reach + 0.75, g - 1.3, t * 1.6), P(reach + 0.55, g - 3.0, t * 2.4)); else pts.push(P(reach * 1.25, ground(X, Z) - 0.12, t * 1.3)); k.paint.tube(pts, 0.40, over ? 0.12 : 0.16, bark, { sides: 7, end: pale }); }
  // broken limbs with a bush on each, all of them on the side away from the mouth, and a crown in the middle
  for (const [a, y, r, h, s] of [[2.3, -0.55, 1.9, 1.15, 1.5], [3.6, -0.15, 1.7, 1.3, 1.8], [-1.9, -0.7, 1.75, 0.9, 1.35]] as const) { const c = Math.cos(front + a), q = Math.sin(front + a), e: V3 = [cx + c * r, top + y + h * 0.5, cz + q * r]; k.paint.tube([[cx + c * 0.6, top + y - 0.9, cz + q * 0.6], [cx + c * 1.25, top + y - 0.2, cz + q * 1.25], e], 0.34, 0.15, bark, { sides: 6, end: pale }); k.paint.tree([e[0], e[1] - s * 0.34, e[2]], s, ['#3f8a4c', '#9cc65a'], { lean: [c * 0.14, q * 0.14] }); }
  k.paint.tree([cx, top - 0.5, cz], 3.1, ['#3b8449', '#94c258'], { lean: [0.10, -0.12] });
  for (let i = 0; i < 9; i++) { const a = front + 1.3 + (i / 8) * (6.2832 - 2.6), c = Math.cos(a), q = Math.sin(a); k.paint.vine([cx + c * 1.06, top - R.range(0, 0.5), cz + q * 1.06], [c, q], R.range(1.1, 3.3), TURF, R.chance(0.45) ? '#ff9a5a' : undefined); }
}
const BROW = { x: ELDER.x, z: 26, w: 11.4, out: 5.5, y: 0 };
/** the rock over the elder's forehead: one broad shelf and a broken step on each side. Creepers only past his temples */
function brow(k: IslandKit): void {
  const { x, z, w, out } = BROW, R = k.rng.fork('brow'), y = ground(x, z - 0.6) + 0.32, m = k.rocks.count; k.rocks.mass(y + 1, 9, 0).shard({ x: x + 0.2, z: z + out * 0.5 - 0.6, top: y, r: out * 0.5 + 0.9, long: 1.42, turn: 0, depth: 3.2, lean: [0, -1.5], waist: 0.3, girth: 0.86, courses: 2, sides: 8, moss: 0.5, tilt: 0.04, chisel: 0.6 }).shard({ x: x + w * 0.44, z: z + 1.3, top: y - 0.8, r: 1.9, long: 1.15, turn: 0, depth: 3.0, lean: [0.3, -0.9], waist: 0.35, girth: 0.9, sides: 7, moss: 0.5, tilt: 0.06, chisel: 0.6 }).shard({ x: x - w * 0.45, z: z + 1.0, top: y - 0.5, r: 1.7, long: 1.1, turn: 0, depth: 2.6, lean: [-0.3, -0.8], waist: 0.35, girth: 0.9, sides: 7, moss: 0.5, tilt: 0.06, chisel: 0.6 });
  const top = (a: number, b: number): number | null => { const t = k.rocks.top(a, b, m); return t !== null && t > y - 0.5 ? t : null; }, land = (a: number, b: number): number => (b <= z ? Math.max(ground(a, b), WATER_Y) + 0.06 : (top(a, b) ?? y) + 0.07), ph = R.next() * 9, cz = z + (out - 1.5) * 0.5, A = w * 0.43, B = (out + 1.5) * 0.5;
  const G = k.paint.cap({ at: [x, y, cz], r: B, colors: TURF, seg: 26, hang: 0.5, y: land, hem: (a) => (Math.sin(a) > -0.3 ? 1 : 0), out: (a) => { const c = Math.cos(a), q = Math.sin(a); let l = (1 / Math.hypot(c / A, q / B)) * (0.84 + 0.30 * noise2(c * 2.1 + ph, q * 2.1 + ph)); while (l > 0.4 && cz + q * l > z + 0.1 && top(x + c * (l + 0.12), cz + q * (l + 0.12)) === null) l -= 0.12; return l / B; } });
  k.paint.tufts(Array.from({ length: 44 }, (_, i): V3 => { const q = Math.sqrt((i + 0.5) / 44) * 0.84, a = i * 2.39996, X = x + Math.cos(a) * A * q, Z = cz + Math.sin(a) * B * q; return [X, G(X, Z), Z]; }), 0.44, TURF, ['#ffffff', '#ffe08a', '#ff9a5a']);
  for (let i = 0; i < 8; i++) { const X = x + (i % 2 ? 1 : -1) * w * R.range(0.36, 0.50), h = k.rocks.touch([X, y - 0.9 - R.next() * 0.4, z + out + 1], [0, 0, -1], out + 2); if (h) k.paint.vine([h[0], h[1], h[2]], [0, 1], R.range(1.4, 4.2), TURF, R.chance(0.5) ? '#ff9a5a' : undefined); } k.rocks.mass(2.5, 20, 0);
}
/** what hangs, grows and runs besides: the springs, the elder's tears, crystal in the cliffs, lilies that open in stone */
export function grow(k: IslandKit): void {
  nape(k); kapok(k); brow(k);
  seam(k, { hx: 30, hz: 26, ground, free: (x, z) => ground(x, z) > WATER_Y + 0.22 && basinD(x, z) < -0.4 && !gate(x, z) && masonry(x, z) <= ground(x, z), pads: MOSS, short: TURF, long: ['#3f7c48', '#9cc060'], bloom: ['#ffffff', '#ffe08a', '#ff9a5a'], outcrops: ISLE.outcrops!.map((o) => (o.x === BROW.x ? { ...o, out: BROW.out } : o)), on: (_x, z) => z > -20 });
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6, thick = 0.16): void => { const y = ground(x, z) - 0.25; k.crystals.cluster({ at: [x, y - 0.12 * len, z], dir: lean, r: len * thick, len: len * 1.1, n, spread: 0.55 }); k.air.halo(x, Math.max(y, WATER_Y) + len * 0.45, z, len * 1.1, k.glow, 0.7); };
  up(24.3, -21.9, 4.6, [0.12, 1, 0.3], 8); up(18.0, -21.6, 2.3, [-0.25, 1, 0.3], 5); up(-16.2, -18.6, 3.0, [0.3, 1, 0.3], 7); up(-25.4, -18.9, 2.4, [-0.2, 1, 0.35], 6); up(-26.9, -12.2, 2.0, [0.2, 1, 0.3], 6); up(-11.3, -17.0, 1.8, [0.2, 1, 0.3], 5); up(28.4, 8.0, 1.7, [-0.15, 1, 0.2], 5); up(-13.4, -2.0, 1.2, [0.1, 1, 0.3], 4);
  // stone lilies on the lagoon: seven blades laid open round a tall one
  for (const [x, z, s] of [[-19.1, 4.2, 1.0], [-17.4, 2.6, 0.66], [-20.0, 6.5, 0.55], [12.4, -2.9, 0.6], [6.6, 3.9, 0.5]] as const) { for (let i = 0; i < 7; i++) { const a = i * 0.8976 + x, c = Math.cos(a), q = Math.sin(a); k.crystals.one([x + c * 0.18 * s, WATER_Y - 0.10, z + q * 0.18 * s], [c, 0.42 + 0.2 * (i % 2), q], 0.20 * s, (1.05 + 0.2 * (i % 2)) * s, 0, 0.75); } k.crystals.one([x, WATER_Y - 0.1, z], [0.05, 1, 0.08], 0.15 * s, 0.95 * s, 0, 1); k.air.halo(x, WATER_Y + 0.35 * s, z, 1.9 * s, k.glow, 0.75); }
  // the springs: a pool on each islet, and a jet that reaches the cliff
  for (const s of SPRINGS) { const dx = s.to[0] - s.x, dz = s.to[2] - s.z, l = Math.hypot(dx, dz), nx = dx / l, nz = dz / l, e = s.r * 0.94, x = s.x + nx * e, z = s.z + nz * e, y = s.y + 0.22, t = Math.sqrt((2 * (y - s.to[1])) / 6.5); k.spill.fall({ x, y, z, nx, nz, width: s.w, bottomY: s.to[1] - 0.3, speed: (l - e) / t, flow: 1.1, lead: e * 0.6 }); k.paint.cap({ at: [s.x + nx * e * 0.45, y - 0.07, s.z + nz * e * 0.45], r: s.w * 0.86, colors: ['#2f9fd0', '#58d2e0'], rise: 0.02, hang: 0.01, seg: 14, hem: () => 0 }); for (let i = 0; i < 4; i++) k.air.mist(s.to[0] + (i - 1.5) * 0.7, s.to[1] + 0.3 + (i % 2) * 0.4, s.to[2] + 0.3, 1.5, 0.7); }
  // the serpent in the lagoon has never run dry (its mouth: wonders.ts)
  k.spill.fall({ x: 15.24, y: 3.02, z: 1.73, nx: -0.479, nz: 0.878, width: 0.34, bottomY: WATER_Y - 0.1, speed: 1.15, flow: 1.1, lead: 0.5 }); k.air.mist(15.02, WATER_Y + 0.08, 2.05, 0.42, 0.5);
  // the elder weeps: two thin threads from under closed lids
  { const { x, z, s, y } = ELDER; for (const q of [-1, 1]) k.spill.fall({ x: x + q * 0.46 * s, y: y + 1.13 * s, z: z + 1.06 * s, nx: q * 0.10, nz: 0.995, width: 0.62, bottomY: y - 11, speed: 0.55, flow: 0.9, lead: 0.5 });
    // the rock has grown round it, and things have grown on the rock
    for (const [q, r, top, zz] of [[-1.22, 2.3, -5.2, 24.3], [1.24, 2.6, -4.4, 24.0], [-1.10, 1.5, -9.6, 23.6], [1.12, 1.7, -10.2, 23.4], [0.1, 2.8, -13.6, 21.6]] as const) k.rocks.mass(top, r * 3.2, 0).shard({ x: x + q * s, z: zz, top, r, depth: r * 3.2, sides: 7, courses: 2, moss: 0.5 });
    for (let i = 0; i < 13; i++) { const q = -1 + i / 6; if (Math.abs(Math.abs(q) - 0.46) < 0.1) continue; k.paint.vine([x + q * s * 1.04, y + 2.24 * s, z + 0.78 * s], [q * 0.3, 1], k.rng.range(1.0, 3.6), TURF, i % 3 ? undefined : '#ff9a5a'); }
    for (let i = 0; i < 3; i++) k.air.mist(x + (i - 1) * 2.4, y - 8 - i, z + s * 1.5, 2.2, 0.6); }
  // lanterns the gardeners hang out: they still come, at night, whoever they are
  for (const [x, z, h] of [[-28.2, 20.6, 1.3], [27.4, 22.6, 1.3]] as const) { const y = ground(x, z); k.paint.lantern([x, y, z], h); k.air.light(x, y + h * 0.7, z, h * 1.3, '#ffbe62', 0.8); }
}
