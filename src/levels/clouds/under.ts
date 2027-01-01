/**
 * What is under the seven islands, and round them: the long roots each of them was torn loose with, crystals of frost in every one, chains of light that keep them from drifting apart, islets, and the other islands far out.
 * One mesh of rock, one of green, one of crystal, one of air (the collectors of kit/island), so that the whole sky costs four draw calls. The sea of clouds comes from render/backdrop; it lies just under the roots here.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';
import { lerp } from '@/core/math';
import { Air, CRYSTAL_HUES, Crystals, Paint, Rocks, Spill, bob, islet, type Islet, type RockLook } from '@/kit/island';
import { ISLES, ISLETS, ground, isle, isleAt, shore, type Isle } from './land';
import { depthAt, type Isles, type Loop } from './isles';

type V3 = [number, number, number];
/** level of the sea of clouds: low enough that the longest root, its crystal and the heads of the clouds have air between them */
export const SEA = -31;
export const LOOK: RockLook = { top: '#edc8a8', mid: '#b48fb2', low: '#4d58aa', band: '#a27a9c', moss: '#5f9f4a', moss2: '#9ccb60' };
/** the same green as on the seven */
const TURF: [string, string] = ['#6a9f58', '#9ccb74'], GLOW = CRYSTAL_HUES.frost.glow;
/** how deep the point of each root hangs */
const ROOT: Record<Isle['id'], number> = { dock: 13.5, sheep: 10.5, front: 12, hub: 17.5, falls: 11.5, balloon: 12.5, obs: 16 };
/** chains: from the edge of one island nearest to here, to the edge of another nearest to there */
const CHAINS: [Isle['id'], number, number, Isle['id'], number, number, number][] = [['dock', -14, -3.6, 'hub', -8.6, -2.6, 1.3], ['hub', 9, -2.6, 'balloon', 14, -6.4, 1.3], ['front', -6.4, 14, 'hub', -6.6, 6, 1.1], ['hub', -4, -5.6, 'obs', -6, -11.4, 1.2], ['falls', 17, 13.8, 'front', 10.8, 18.6, 1.2]];
/** neighbours a hand's throw outside, lower than the land */
const NEAR: Islet[] = [
  { x: -38.5, y: -5, z: 2, r: 2.5, crystal: true }, { x: -43, y: -9.5, z: 9, r: 4.9, tree: 1, lantern: true }, { x: 38.5, y: -6.5, z: 13, r: 3.0, kind: 'arch' }, { x: 36.5, y: -2.5, z: -19, r: 5.4, tower: 5.2, roof: '#3a66b8', fall: true }, { x: -33, y: -8, z: -25, r: 3.6, kind: 'twin' },
  { x: -21, y: -13, z: 33, r: 2.6, kind: 'bare' }, { x: 15, y: -14, z: 36, r: 3.4, lantern: true }, { x: 7, y: -6, z: -38, r: 6.2, tree: 1, tower: 5.5, roof: '#b0485e', fall: true }, { x: 46, y: -14, z: -4, r: 3.0, kind: 'bare' },
];

export class Under {
  readonly group = new THREE.Group(); private off: (() => void)[] = [];
  constructor(engine: Engine, isles: Isles, more?: (k: { rocks: Rocks; paint: Paint; crystals: Crystals; air: Air }) => void) {
    const R = new Rng('under the clouds'), lite = engine.quality.name === 'low', rocks = new Rocks(R.fork('rock')), paint = new Paint(R.fork('green')), crystals = new Crystals(R.fork('crystal')), spill = new Spill(R.fork('spill')), air = new Air(); this.group.name = 'under'; this.group.userData.noContact = this.group.userData.noFit = true;
    for (const i of ISLES) this.root(R.fork(i.id), i, isles.loops.find((l) => l.isle === i)!, rocks, crystals, air, lite);
    ISLETS.forEach((t, k) => { const r = R.fork('islet' + k), D = t.r * 3.1; rocks.mass(t.y, D + 1); rocks.shard({ x: t.x, z: t.z, top: t.y - t.drop * 0.34, r: t.r * 0.66, depth: D, courses: 2, girth: 0.6, waist: 0.4, lean: [r.range(-0.3, 0.3), r.range(-0.3, 0.3)], moss: 0 }); const e = rocks.tip; for (let j = 0; j < 4; j++) { const a = j * 1.57 + r.next(), d = t.r * 0.5; rocks.shard({ x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d, top: t.y - t.drop * 0.34, r: t.r * r.range(0.26, 0.38), depth: D * r.range(0.4, 0.66), lean: [-Math.cos(a) * d * 0.6, -Math.sin(a) * d * 0.6], sides: 6 }); } if (k % 2 === 0) { crystals.cluster({ at: e, dir: [0, -1, 0], r: 0.16, len: 1.3, n: 3, on: rocks }); air.halo(e[0], e[1] - 0.4, e[2], 1.5, GLOW, 0.8); } });
    // chains of light: links that glow, slack, in step with nobody
    for (const [a, ax, az, c, cx, cz, sag] of CHAINS) { const p = this.edge(isles, a, ax, az), q = this.edge(isles, c, cx, cz); this.chain(paint, [p.x, p.y - 1.5, p.z], [q.x, q.y - 1.5, q.z], sag); for (const e of [p, q]) { paint.ring([e.x + e.nx * 0.05, e.y - 1.5, e.z + e.nz * 0.05], 0.36, 0.07, { tilt: [1.57 * Math.abs(e.nz), 1.57 * Math.abs(e.nx)] }); air.halo(e.x, e.y - 1.5, e.z, 1.1, '#bfe6ff', 0.7); } }
    for (const o of lite ? NEAR.slice(0, 6) : NEAR) islet(R.fork(`near ${o.x}`), { rocks, paint, crystals, spill, air }, o, { turf: TURF, glow: GLOW, lite, bloom: '#ffc6d6' });
    const roofs = ['#3a66b8', '#b0485e', '#3f8f86', '#7a58b4', '#c87a3a', '#3a66b8'], nf = lite ? 3 : 6; for (let i = 0; i < nf; i++) { const a = [-0.62, 0.66, 2.55, -2.3, 0.12, 3.6][i] + R.range(-0.1, 0.1), d = [140, 175, 165, 200, 235, 140][i], r = [13, 17, 12, 15, 20, 11][i]; islet(R.fork(`far ${i}`), { rocks, paint, crystals, spill, air }, { x: Math.sin(a) * d, y: [6, -4, -4, 10, 18, -8][i], z: -Math.cos(a) * d, r, depth: r * 1.9, far: true, tower: r * [1.1, 0.95, 1.2, 0.9, 1.0, 1.1][i], roof: roofs[i], crystal: i % 2 === 0, tree: lite ? 0 : 1 }, { turf: TURF, glow: GLOW, lite }); }
    // mist that hangs round the roots, never before the long one in the middle, sparks that come up past the edges
    for (let i = 0; i < (lite ? 8 : 18); i++) { const a = i * 2.4 + 0.4, d = 20 + 12 * ((i + 0.5) / 18); air.mist(Math.sin(a) * d, R.range(-11, -7), Math.cos(a) * d, R.range(2.6, 4.6), 0.55); }
    // and where the three falls of falls.ts come apart
    for (const [x, y, z, r] of [[24.0, -17.8, 14.7, 2.0], [5.8, -16.2, 9.3, 1.25], [-4.6, -14.2, -10.3, 1.35]] as const) for (let i = 0; i < 5; i++) air.mist(x + r * 0.7 * Math.sin(i * 2.4), y - 0.5 * i * r * 0.5, z + r * 0.5 * Math.cos(i * 2.4), r * (0.75 + 0.14 * i), 0.8);
    for (let i = 0; i < (lite ? 14 : 44); i++) { const a = R.next() * 6.283, d = R.range(6, 33), x = Math.sin(a) * d, z = Math.cos(a) * d; if (shore(Math.max(-30, Math.min(30, x)), Math.max(-30, Math.min(30, z))) < 0.5) continue; air.mote(x, R.range(-9, -4), z, R.range(6, 12), i % 3 ? '#bfe8ff' : '#ffe7b0', 0.08); }
    more?.({ rocks, paint, crystals, air });
    const meshes = [rocks.build(LOOK, crystals.glows, lite ? 9 : 5), paint.build(), crystals.build('frost'), air.build()]; if (spill.falls.length) meshes.push(spill.build(engine, { tones: ['#9fe4ff', '#4fb4f0', '#ffffff'] }) as THREE.Mesh); this.group.add(...meshes); this.off.push(() => { for (const m of meshes) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
    const B = engine.backdrop, was = B.level; B.level = SEA; this.off.push(B.glow(0, -12, 0, 48, GLOW, 0.8), () => { B.level = was; B.rise = 0; });
  }
  private edge(S: Isles, id: Isle['id'], x: number, z: number): { x: number; y: number; z: number; nx: number; nz: number } { const l = S.loops.find((q) => q.isle?.id === id)!; let b = l.pts[0], d = 1e9; for (const p of l.pts) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; b = p; } } return b; }
  private chain(paint: Paint, a: V3, c: V3, sag: number): void {
    const s = 0.5, L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(5, Math.round((L + sag) / (s * 0.74))), P = (t: number): THREE.Vector3 => new THREE.Vector3(lerp(a[0], c[0], t), lerp(a[1], c[1], t) - sag * 4 * t * (1 - t), lerp(a[2], c[2], t));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = P(t), d = P(t + 0.01).sub(P(t - 0.01)).normalize(), u = new THREE.Vector3(0, 1, 0).cross(d).normalize(), w = new THREE.Vector3().crossVectors(d, u), q = i % 2 ? u : w; paint.bob = bob(0.10 * Math.sin(t * 3.14), 0.3); paint.tube(Array.from({ length: 9 }, (_, j): V3 => { const an = (j / 8) * 6.2832, e = Math.cos(an) * s * 0.5, f = Math.sin(an) * s * 0.27; return [p.x + d.x * e + q.x * f, p.y + d.y * e + q.y * f, p.z + d.z * e + q.z * f]; }), s * 0.1, s * 0.1, i % 2 ? '#8fd8ff' : '#e6f8ff', { sides: 4, stuff: 3 }); } paint.bob = 0;
  }
  /** one great stone that runs down to a point, a crowd that leans on it, small ones toward the edge; crystal at the point and on the sunny side */
  private root(r: Rng, i: Isle, l: Loop, rocks: Rocks, crystals: Crystals, air: Air, lite: boolean): void {
    let bx = i.c[0], bz = i.c[1], m = 0; for (let x = i.c[0] - 9; x < i.c[0] + 9; x += 0.5) for (let z = i.c[1] - 7; z < i.c[1] + 7; z += 0.5) { if (Math.hypot(x, z) > 29) continue; const s = -shore(x, z) - 0.05 * Math.hypot(x - i.c[0], z - i.c[1]); if (s > m && isleAt(x, z) === i) { m = s; bx = x; bz = z; } }
    const H = ROOT[i.id], bed = (x: number, z: number): number => ground(x, z) - depthAt(i.drop, Math.max(0.2, -shore(x, z) - 0.35)), top = bed(bx, bz) + 1.6, on = (x: number, z: number): boolean => Math.hypot(x, z) < 29 && -shore(x, z) > 0.9 && isleAt(x, z) === i; rocks.mass(i.y - 0.6, H + i.y);
    rocks.shard({ x: bx, z: bz, top, r: m * 0.62, long: 1.25, turn: r.range(-0.3, 0.3), depth: H + top, lean: [r.range(-0.6, 0.6), r.range(-0.6, 0.6)], courses: lite ? 2 : 4, girth: 0.58, waist: 0.38, sides: 7, moss: -0.6, cut: 0.9 }); const tip = rocks.tip;
    const put = (x: number, z: number, q: number, d: number, pull: number, courses: number): void => { if (!on(x, z)) return; const dx = x - bx, dz = z - bz; rocks.shard({ x, z, top: bed(x, z) + 1.1, r: q, long: r.range(1, 1.3), turn: Math.atan2(dz, dx) + 1.57, depth: d, lean: [-dx * pull, -dz * pull], courses: lite ? 1 : courses, girth: 0.68, waist: 0.42, sides: 6, moss: -0.4 }); };
    const a0 = r.next() * 6.283, n1 = 6, n2 = lite ? 7 : 11, far = (a: number): number => { let d = 1; while (d < 9 && on(bx + Math.cos(a) * d, bz + Math.sin(a) * d)) d += 0.3; return d; }; for (let j = 0; j < n1; j++) { const a = a0 + ((j + r.range(-0.2, 0.2)) / n1) * 6.283, d = Math.min(far(a) * 0.55, m * 0.85); put(bx + Math.cos(a) * d, bz + Math.sin(a) * d, m * r.range(0.30, 0.42), (H + top) * (j ? r.range(0.42, 0.66) : 0.8), 0.55, 3); }
    for (let j = 0; j < n2; j++) { const a = a0 + 0.4 + ((j + r.range(-0.25, 0.25)) / n2) * 6.283, d = far(a) * r.range(0.72, 0.86); put(bx + Math.cos(a) * d, bz + Math.sin(a) * d, r.range(0.9, 1.7), r.range(2.6, 6.2), 0.32, 2); } if (!lite) for (let j = 0; j < 9; j++) { const a = r.next() * 6.283, d = far(a) * r.range(0.9, 0.98); put(bx + Math.cos(a) * d, bz + Math.sin(a) * d, r.range(0.35, 0.7), r.range(1.6, 3), 0.1, 1); }
    // small stones that never quite left
    for (let j = 0; j < (lite ? 2 : 4); j++) { const p = l.at(r.next() * l.len), d = r.range(0.8, 2.0), q = r.range(0.18, 0.42); rocks.mass(i.y - 3, 9, bob(0.2, r.next())).shard({ x: p.x + p.nx * d, z: p.z + p.nz * d, top: i.y - r.range(3.5, 7.5), r: q, depth: q * 2.8, sides: 5 }); } rocks.mass(i.y - 0.6, H + i.y);
    const len = H * 0.17 + 0.6; crystals.cluster({ at: [tip[0], tip[1] + 0.25, tip[2]], dir: [r.range(-0.1, 0.1), -1, r.range(-0.1, 0.1)], r: len * 0.17, len, n: 5, spread: 0.4, on: rocks, glow: 1.8 }); air.halo(tip[0], tip[1] - len * 0.3, tip[2], len * 1.5, GLOW, 0.9);
    // where the sun and the camera look: a family breaks out between the courses
    const n = i.id === 'hub' || i.id === 'obs' ? 3 : 2; let s0 = 0, best = -1; for (const p of l.pts) if (p.nz > best) { best = p.nz; s0 = p.s; } for (let j = 0; j < n; j++) { let p = l.at(s0 + (j - (n - 1) / 2) * l.len * 0.17 + r.range(-0.6, 0.6)); for (let t = 0; t < 5 && p.nz < 0.35; t++) p = l.at(p.s + (j < (n - 1) / 2 ? 1 : -1)); const y = p.y - r.range(1.7, 2.5), sz = r.range(0.9, 1.3); crystals.cluster({ at: [p.x - p.nx * 0.42, y, p.z - p.nz * 0.42], dir: [p.nx * 0.9, 0.15, p.nz * 0.9], r: sz * 0.15, len: sz, n: 5, spread: 0.8 }); air.halo(p.x + p.nx * 0.5, y + 0.1, p.z + p.nz * 0.5, sz * 1.25, GLOW, 0.75); }
  }
  dispose(): void { for (const f of this.off) f(); }
}
