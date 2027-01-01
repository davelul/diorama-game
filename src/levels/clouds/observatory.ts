/** The observatory: a round house of pale stone whose dome of gold has opened like a flower, six petals with the night sky painted on the inside. A ring-sphere turns in the cup; the star itself hangs in front of it, over a low step, in its own crown. */
import { Batch, ball, box, cyl, extrude, lathe, ring, sheet, tube, type V2, type V3 } from './kit';
import { damp, lerp, smooth } from '@/core/math';
import { LAMP, PLACES, ground } from './land';
import { FROST, GLYPHS, GOLD, NAVY, PI, gem, lancet, rune, starPoly } from './craft';

const C = PLACES.obs, Q = PLACES.porch, FACE = Math.atan2(Q.x - C.x, Q.z - C.z), BACK = 0.95;
/** the house stands at the back of its terrace, so that the star has air all round it */
const O = { x: C.x - Math.sin(FACE) * BACK, z: C.z - Math.cos(FACE) * BACK }, FLOOR = ground(C.x, C.z) + 0.30, RD = 2.3, WALL = 1.95, CUP = FLOOR + WALL + 0.42;
/** heart of the star over the lamp of the rules: the crown reaches 1.75 under it */
export const HEART: V3 = [LAMP.x, LAMP.y + 0.6, LAMP.z];
export interface Obs { update(dt: number, t: number, night: number): void; open: number }

/** a petal as it stands open: v from the hinge to the tip, s across −1..1. Local: hinge at 0, z outward, r0 = radius of the hinge */
const petal = (s: number, v: number, lift: number, L: number): V3 => { const r = RD + 0.05 + L * (0.20 * v + 0.44 * v * v) + 0.10 * s * s * v, y = L * (1.04 * Math.sin(v * 1.24)) + 0.16 * L * s * s * v * (1 - v), w = 1.21 * L / 3 * (v < 0.38 ? lerp(0.86, 1, v / 0.38) : Math.pow(Math.max(0, 1 - ((v - 0.38) / 0.62) ** 1.9), 0.8)), a = (s * w) / r, q = r - lift * 0.86; return [Math.sin(a) * q, y + lift * 0.5, Math.cos(a) * q - RD]; };

export function observatory(b: Batch): Obs {
  const st: Obs = { open: 0, update: () => undefined };
  // ---- terrace: two round steps, a ring of brass let into the floor
  b.at([C.x, ground(C.x, C.z), C.z], FACE, () => { b.add(lathe([[3.86, -0.9], [3.86, 0.13], [3.5, 0.14]], 44, { bevel: 0.03 }), 'limestone', { color: '#d9cdbb' }); b.add(lathe([[3.5, -0.2], [3.5, 0.29], [0, 0.30]], 44, { bevel: 0.03 }), 'limestone', { color: '#e9dfce' }); b.add(ring(3.18, 0.05, 48, 5), 'brass.polished', { at: [0, 0.29, 0], color: GOLD }); });
  b.at([O.x, FLOOR, O.z], FACE, () => {
    b.add(lathe([[RD + 0.16, -0.2], [RD + 0.16, 0.20], [RD + 0.06, 0.30], [RD, 0.30], [RD, WALL]], 44, { bevel: 0.02 }), 'plaster', { color: '#fbf3e6' }); b.add(lathe([[RD, WALL - 0.02], [RD + 0.10, WALL + 0.02], [RD + 0.10, WALL + 0.12], [RD + 0.26, WALL + 0.20], [RD + 0.26, WALL + 0.34], [RD + 0.02, WALL + 0.40]], 44, { bevel: 0.015 }), 'limestone', { color: '#f1e4ea' }); b.add(lathe([[RD + 0.02, WALL + 0.30], [RD + 0.15, WALL + 0.34], [RD + 0.15, WALL + 0.44], [RD - 0.05, WALL + 0.50]], 44, { bevel: 0.01 }), 'brass.polished', { color: GOLD });
    // six pilasters under the six hinges, a pointed window between them, the door in front
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 2 * PI; b.at([Math.sin(a) * RD, 0, Math.cos(a) * RD], a, () => { b.add(box(0.34, WALL - 0.30, 0.18, { bevel: 0.025 }), 'limestone', { at: [0, WALL / 2 + 0.14, 0.03], color: '#efe2e8' }); b.add(box(0.46, 0.13, 0.26, { bevel: 0.025 }), 'brass.polished', { at: [0, WALL - 0.10, 0.05], color: GOLD }); b.at([0, WALL * 0.55, 0.135], 0, () => rune(b, GLYPHS[[2, 4, 7, 9, 5, 8][i]], 0.34, { w: 0.018, color: '#8fd8ff' })); }); }
    for (let i = 1; i < 6; i++) { const a = (i / 6) * 2 * PI; if (i === 3) continue; b.at([Math.sin(a) * (RD - 0.02), 0.62, Math.cos(a) * (RD - 0.02)], a, () => { lancet(b, 0.62, 1.12); if (i === 1 || i === 5) b.light([0, 0.5, 0.6], { color: '#ffb866', intensity: 6, radius: 5, night: 1, priority: 1 }); }); }
    b.at([0, 0, RD - 0.02], 0, () => { const arch = (w: number, h: number): V2[] => [[-w, 0], [w, 0], [w, h * 0.62], [w * 0.72, h * 0.85], [0, h], [-w * 0.72, h * 0.85], [-w, h * 0.62]]; b.add(extrude(arch(0.56, 1.72), 0.16, { bevel: 0.03 }), 'limestone', { at: [0, 0.02, 0.04], color: '#efe2e8' }); b.add(extrude(arch(0.43, 1.5), 0.10, { bevel: 0.02 }), 'enamel', { at: [0, 0.02, 0.11], color: '#2f58b8' }); b.add(extrude(starPoly(0.27, 0.22), 0.04, { bevel: 0.01 }), 'brass.polished', { at: [0, 0.84, 0.18], color: '#ffd76a' }); });
    // floor of the cup: a dark pool with a star of gold in it
    b.add(cyl(RD - 0.02, RD - 0.02, 0.06, 40), 'enamel', { at: [0, WALL + 0.34, 0], color: NAVY }); b.add(extrude(starPoly(RD * 0.92, 0.26), 0.04, { bevel: 0.01 }), 'brass.polished', { at: [0, WALL + 0.42, 0], rot: [-PI / 2, 0, 0], color: GOLD });
  });
  // at night the cup is lit from within, and the petals stand in that light
  b.at([O.x, FLOOR + WALL + 0.40, O.z], FACE, () => { b.add(ring(RD - 0.34, 0.06, 44, 5), ['glow', { emissive: 1.7, night: 0.85 }], { color: '#ffc46a', jitter: 0 }); b.light([0, 0.9, 0.3], { color: '#ffc070', intensity: 16, radius: 8.5, night: 1, priority: 1.8 }); });
  // ---- the six petals
  for (let i = 0; i < 6; i++) { const a = FACE + ((i + 0.5) / 6) * 2 * PI, front = i === 0 || i === 5, L = front ? 2.45 : i === 1 || i === 4 ? 3.0 : 3.35; b.node('petal', [O.x + Math.sin(a) * RD, CUP, O.z + Math.cos(a) * RD], a, (p) => {
    p.add(sheet(10, 12, (u, v) => petal(1 - u * 2, v, 0, L), { thick: 0.07 }), 'brass.polished', { color: '#f0b93e', jitter: 0 }); p.add(sheet(8, 11, (u, v) => petal((u * 2 - 1) * 0.86, lerp(0.03, 0.93, v), 0.13, L), { thick: 0.03 }), 'enamel', { color: '#2a4896', jitter: 0 });
    for (const s of [-1, 1]) p.add(tube(Array.from({ length: 13 }, (_, k) => petal(s, (k / 12) * 0.985, 0.05, L)), 0.05, { around: 6 }), 'brass.polished', { color: '#ffd468' }); p.add(tube(Array.from({ length: 9 }, (_, k) => petal(0, lerp(0.52, 0.99, k / 8), 0.17, L)), 0.028, { around: 5 }), 'brass.polished', { color: '#ffd468' }); { const t = petal(0, 1, 0.02, L); gem(p, t, 0.10, 0.26, 0.10, FROST); }
    // a constellation, and one sign
    const S: [number, number][] = [[-0.5, 0.16], [-0.1, 0.24], [0.42, 0.20], [0.55, 0.42], [-0.52, 0.48], [0.1, 0.60]], R = p.rng; const dots = S.map(([s, v]): V3 => petal(s + R.range(-0.12, 0.12), v + R.range(-0.04, 0.04), 0.18, L)); for (const [x, y] of [[0, 1], [1, 2], [2, 3], [1, 4], [3, 5]]) p.add(tube([dots[x], dots[y]], 0.011, { around: 4 }), ['glow', { emissive: 0.8, night: 0.6 }], { color: '#8fb4ff' }); dots.forEach((d, k) => p.add(ball(k % 3 ? 0.035 : 0.055, 7), ['glow', { emissive: 2.2, night: 0.4 }], { at: d, color: '#fff3c8' }));
  }, (o, t) => { const k = 0.05 * Math.sin(t * 0.5 + i * 1.05) + 0.16 * st.open; o.rotation.set(k + (front ? 0.30 : i === 1 || i === 4 ? 0.06 : -0.06), a, 0, 'YXZ'); }); }
  // ---- what the night watch looks at now: three rings about a stone that shines
  b.at([O.x, CUP + 1.05, O.z], FACE, () => {
    b.add(lathe([[0.42, -1.05], [0.34, -0.98], [0.10, -0.86], [0.08, -0.5], [0.13, -0.46], [0.06, -0.40]], 12), 'brass.polished', { color: GOLD }); const hoop = (n: Batch, R0: number, r: number): void => { n.add(ring(R0, r, 40, 6), 'brass.polished', { color: '#ffcf5c' }); for (let k = 0; k < 4; k++) n.add(ball(r * 2.1, 8), 'brass.polished', { at: [Math.sin(k * PI / 2) * R0, 0, Math.cos(k * PI / 2) * R0], color: GOLD }); };
    b.node('ring', [0, 0, 0], 0, (n) => hoop(n, 1.12, 0.045), (o, t) => { o.rotation.set(1.1, t * 0.16, 0.2); }); b.node('ring', [0, 0, 0], 0, (n) => hoop(n, 0.90, 0.04), (o, t) => { o.rotation.set(0.3 + t * 0.21, 0.4, 1.2); }); b.node('ring', [0, 0, 0], 0, (n) => { hoop(n, 0.68, 0.035); gem(n, [0.68, 0, 0], 0.085, 0.13, 0.13, '#ffd27a'); }, (o, t) => { o.rotation.set(0.5, 1.0 - t * 0.33, t * 0.12); }); b.node('core', [0, 0, 0], 0, (n) => gem(n, [0, 0, 0], 0.26, 0.40, 0.40, '#bfe8ff', ['glow.always', { emissive: 1.5 }]), (o, t) => { o.rotation.y = t * 0.4; o.position.y = 0.04 * Math.sin(t * 1.3); });
  });
  // ---- the step under the star
  const py = ground(Q.x, Q.z), top = HEART[1] - 1.74 - py; b.at([Q.x, py, Q.z], FACE, () => { b.add(lathe([[1.16, -0.6], [1.16, top * 0.45], [1.02, top * 0.55], [1.02, top], [0, top]], 8, { crease: 20, bevel: 0.02 }), 'limestone', { color: '#efe5d6', rot: PI / 8 }); b.add(lathe([[1.0, top - 0.02], [1.05, top + 0.01], [1.05, top + 0.05], [0.92, top + 0.06]], 8, { crease: 20 }), 'brass.polished', { rot: PI / 8, color: GOLD }); });
  st.update = (dt, _t, night) => { st.open = damp(st.open, smooth(0.3, 0.7, night), 0.7, dt); }; return st;
}
