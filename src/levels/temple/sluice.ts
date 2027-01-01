/**
 * The sluice: one last face, and the only one that ever lets go of its breath. Its mouth is the gate.
 * Wheel → drum → rope over the right-hand sheave → gate; a stone counterweight goes down on the left while the gate goes up.
 * Everything is built in the dam's frame: x along the wall, +z downstream, y in world units.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Motes, createWater, createWaterfall, type Source, type Water, type Waterfall } from '@/render/water';
import { Batch, ball, box, convex, cyl, lathe, log, prism, ring, rope, tube, type V3 } from '@/kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { LIME, LIME_COOL, LIME_DARK, VERDI, brow, disc, head, ripple, rr } from './carve';
import { basinD, DAM, GATE, RESERVOIR, SWEPT, WAY, WHEEL, damLocal, damWorld, ground, roadA, roadB } from './land';
import { drowned, split, tone } from './masonry';

const LIFT = 1.75, DRUM = 0.3, SHEAVE_Y = 5.75, WX = 3.35, WZ = 1.55, WY = 1.98, GATE_H = 2.45, CW_Y = 5.0;
const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, bevel = 0.06, slope = 0): ReturnType<typeof convex> => convex([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1 - slope], [x0, y1, z1 - slope], [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]], { bevel, skip: [1] });

export function sluice(b: Batch): void {
  const R = b.rng; b.at([GATE.x, 0, GATE.z], GATE.yaw, () => {
    // the dam: battered courses, a coping like the temple's lips, weeping joints
    for (const [x0, x1] of [[DAM.left - 1.3, -GATE.w / 2 - 0.02], [GATE.w / 2 + 0.02, DAM.right + 1.2]]) {
      b.add(box(x1 - x0, 4.6, 0.9, { bevel: 0 }), 'limestone', { at: [(x0 + x1) / 2, 1.3, -0.18], color: LIME_DARK }); const ys = split(R, -0.35, DAM.top - 0.5, 5, 0.08); for (let c = 0; c < 5; c++) { let x = x0 + (c % 2) * 0.35; while (x < x1 - 0.05) { let w = R.range(0.85, 1.45); if (x1 - x - w < 0.4) w = x1 - x; const o = 0.78 + (4 - c) * 0.045 + R.range(-0.02, 0.02); b.add(block(x + 0.012, x + w - 0.012, ys[c] + 0.012, ys[c + 1] - 0.012, 0.2, o, 0.055, 0.03), 'limestone', { color: c < 2 ? R.pick(['#9fa588', '#a9ab8d', '#959f84']) : tone(R), jitter: 0.1, top: 'moss', topAmount: 0.36 }); x += w; } }
      let x = x0; while (x < x1 - 0.05) { let w = R.range(1.2, 1.9); if (x1 - x - w < 0.6) w = x1 - x; b.add(box(w - 0.025, 0.27, 1.5, { bevel: 0.05, wobble: 0.01, rng: R }), 'limestone', { at: [x + w / 2, DAM.top - 0.4, 0.05], color: tone(R) }); b.add(box(w - 0.025, 0.36, 1.78, { bevel: 0.1, wobble: 0.012, rng: R }), 'limestone', { at: [x + w / 2, DAM.top - 0.12 + R.range(-0.02, 0.02), 0.05], color: tone(R), jitter: 0.09, top: 'moss', topAmount: 0.45 }); x += w; }
      const n = Math.max(1, Math.round((x1 - x0) / 1.7)); for (let k = 0; k < n; k++) { const q = lerp(x0, x1, (k + 0.5) / n); if (Math.abs(q - WX) < 0.8 || Math.abs(q) < 2.4) continue; b.at([q, 2.05, 0.83], 0, () => ripple(b, 1.05, { depth: 0.12, color: '#d8cfb1' })); }
    }
    // the mouth: sill, jambs, and cheeks blown out on either side of it
    b.add(box(GATE.w + 1.3, 0.5, 2.1, { bevel: 0.07, wobble: 0.01, rng: R }), 'limestone', { at: [0, GATE.sill - 0.25, 0.35], color: '#a7ab8d' }); b.add(box(GATE.w + 0.5, 0.42, 0.9, { bevel: 0.07 }), 'limestone', { at: [0, GATE.sill - 0.62, 1.5], color: '#93a083' });
    for (const s of [-1, 1]) { b.add(prism(rr(0.62, 0.78, 0.16), 3.35, { bevel: 0.05, top: 0.94 }), 'limestone', { at: [s * 1.86, 0.55, 0.12], color: LIME, top: 'moss', topAmount: 0.22 }); b.add(prism(rr(0.7, 0.86, 0.14), 0.3, { bevel: 0.06 }), 'limestone', { at: [s * 1.86, 0.4, 0.14], color: '#a2a78a' });
      b.add(ball(1.1, 34), 'limestone', { at: [s * 1.98, 2.62, 0.62], scale: [0.86, 1, 0.74], color: '#dad0b2', jitter: 0.02, top: 'moss', topAmount: 0.25 }); b.at([s * 2.06, 2.58, 1.4], [0, s * 0.16, 0], () => b.add(disc(0.5, 0.1, 26, 3), 'limestone', { color: '#d9cfb1', jitter: 0 })); }
    // spillway: a chute that spreads from the lower lip on to the road
    for (let r = 0; r < 4; r++) { const z0 = 1.35 + r * 0.42, w0 = 1.42 + r * 0.16, y0 = r === 3 ? 0.56 : 0.98 - r * 0.085, J = split(R, -w0, w0, r % 2 ? 3 : 4, 0.1); for (let k = 0; k < J.length - 1; k++) b.add(block(J[k] + 0.015, J[k + 1] - 0.015, 0.1, y0 + R.range(-0.015, 0.01), z0 + 0.012, z0 + 0.408, 0.04), 'limestone', { color: R.pick(['#8fa38a', '#9aab90', '#87997f']), jitter: 0.07 }); }
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) b.add(box(0.42, 1.1 - r * 0.22, 0.72, { bevel: 0.06, wobble: 0.015, rng: R }), 'limestone', { at: [s * (1.72 + r * 0.16), 0.72 - r * 0.12, 1.55 + r * 0.74], rot: [0, s * 0.2, 0], color: tone(R), top: 'moss', topAmount: 0.4 });
    // lips, stretched round the opening
    b.add(tube([[-1.42, 1.2, 0.86], [-1.36, 2.3, 0.98], [-1.12, 3.0, 1.06], [-0.55, 3.34, 1.12], [0, 3.42, 1.14], [0.55, 3.34, 1.12], [1.12, 3.0, 1.06], [1.36, 2.3, 0.98], [1.42, 1.2, 0.86]], (t) => 0.2 + 0.07 * Math.sin(Math.PI * t), { around: 14, seg: 40 }), 'limestone', { color: '#d9cfb1', jitter: 0, top: 'none' });
    // nose, lids and brows in one slab over the gate, with ears like wheels
    b.add(box(4.5, 2.05, 0.7, { bevel: 0.08 }), 'limestone', { at: [0, 4.5, 0.4], color: '#cbc1a3', jitter: 0 }); b.add(brow(4.7, 2.05, 0.75, 110, 60), 'limestone', { at: [0, 3.5, 0.78], color: '#d9cfb1', jitter: 0, top: 'moss', topAmount: 0.18 });
    for (const s of [-1, 1]) b.at([s * 2.46, 4.5, 0.4], [0, (s * Math.PI) / 2, 0], () => b.add(disc(0.66, 0.26, 28, 3), 'limestone', { color: '#d5cbad' }));
    // the stepped hat, with a slot behind it for the gate
    [[2.45, 0.62, 0.34], [1.85, 0.5, 0.32], [1.2, 0.4, 0.3]].reduce((y, [w, d, h]) => { b.add(prism(rr(w, d, 0.2), h, { bevel: 0.07 }), 'limestone', { at: [0, y, 0.5], color: tone(R), top: 'moss', topAmount: 0.45 }); return y + h - 0.01; }, 5.46); b.at([0, 5.5, 1.1], 0, () => ripple(b, 0.9, { rings: 2, depth: 0.1, drop: true }));
    // rope posts with bronze sheaves
    for (const s of [-1, 1]) { b.add(prism(rr(0.3, 0.42, 0.1), 2.25, { bevel: 0.05, top: 0.82 }), 'limestone', { at: [s * WX, DAM.top - 0.05, -0.1], color: LIME_COOL, top: 'moss', topAmount: 0.29 }); b.add(cyl(0.05, 0.05, 1.5, 8), 'brass', { at: [s * WX, SHEAVE_Y, -0.45], rot: [Math.PI / 2, 0, 0] }); b.add(rope([s * (WX - 0.05), SHEAVE_Y + 0.33, 0.62 * 0], [s * 0.36, SHEAVE_Y + 0.33, -0.28], 0.045, 0.05), 'rope'); }
    for (const s of [-1, 1]) b.add(box(0.16, 1.6, 0.16, { bevel: 0.03 }), 'wood.rough', { at: [s * 0.62, 5.35, -0.3], color: '#6a563c' }); b.add(log(1.6, 0.07), 'wood.rough', { at: [0, 6.08, -0.3], color: '#6a563c' });
    // the wheel's bearing block
    b.add(box(1.0, 1.55, 0.7, { bevel: 0.07, wobble: 0.015, rng: R }), 'limestone', { at: [WX, 1.18, 0.95], color: LIME_COOL, top: 'moss', topAmount: 0.29 }); b.add(box(1.7, 0.3, 1.7, { bevel: 0.06 }), 'limestone', { at: [WX, 0.55, 1.5], color: tone(R), top: 'moss', topAmount: 0.25 }); b.add(rope([WX + DRUM, WY, 0.52 + 0.32], [WX + 0.33, SHEAVE_Y, 0.52 - 0.1], 0.045), 'rope'); b.add(rope([WX + 0.33, SHEAVE_Y, 0.42], [WX, SHEAVE_Y + 0.33, 0.02], 0.045), 'rope');
    b.light([WX + 1.0, 2.7, 1.7], { color: '#ffb45e', intensity: 9, radius: 6, night: 1, flicker: 0.3 });
  });
  const turn = (name: string, at: V3, fn: (q: Batch) => void): void => { b.at([GATE.x, 0, GATE.z], GATE.yaw, () => b.node(name, at, 0, fn)); };
  turn('gate', [0, GATE.sill, -0.28], (q) => { q.add(box(GATE.w + 0.3, GATE_H, 0.3, { bevel: 0.05 }), 'limestone', { at: [0, GATE_H / 2, 0], color: '#b7b89b', top: 'moss', topAmount: 0.36 }); for (const s of [-1, 1]) q.add(box(0.16, GATE_H - 0.06, 0.06, { bevel: 0.02 }), 'copper.patina', { at: [s * 0.86, GATE_H / 2, 0.17], color: VERDI }); q.at([0, 0.34, 0.15], 0, () => ripple(q, 1.35, { rings: 3, depth: 0.09, color: '#cfc8aa' })); for (const s of [-1, 1]) q.add(ring(0.12, 0.03, 12, 6), 'brass', { at: [s * 0.36, GATE_H + 0.1, 0], rot: [Math.PI / 2, 0, 0] }); });
  turn('gateRope', [0, SHEAVE_Y + 0.33, -0.28], (q) => { for (const s of [-1, 1]) q.add(rope([s * 0.36, 0, 0], [s * 0.36, -1, 0], 0.045), 'rope'); });
  turn('wheel', [WX, WY, WZ], (q) => {
    q.add(disc(WHEEL.r, 0.3, 40, 3), 'limestone', { color: '#d9cfb0', jitter: 0, top: 'none' }); q.add(disc(WHEEL.r * 0.97, 0.12, 30, 1).rot(0, Math.PI, 0), 'limestone', { color: LIME }); q.add(cyl(0.13, 0.13, 1.3, 14), 'wood.rough', { at: [0, 0, -0.95], rot: [Math.PI / 2, 0, 0], color: '#5b4a35' }); q.add(cyl(DRUM - 0.03, DRUM - 0.03, 0.32, 18), 'wood.rough', { at: [0, 0, -0.86], rot: [Math.PI / 2, 0, 0], color: '#7a6244' }); for (let k = 0; k < 5; k++) q.add(ring(DRUM - 0.01, 0.045, 20, 6), 'rope', { at: [0, 0, -0.83 + k * 0.065], rot: [Math.PI / 2, 0, 0] });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; q.add(log(0.62, 0.062, 0.05), 'wood.rough', { at: [Math.cos(a) * (WHEEL.r + 0.2), Math.sin(a) * (WHEEL.r + 0.2), 0.14], rot: [0, 0, a], color: '#8a6a44' }); q.add(ring(0.075, 0.022, 10, 5), 'brass', { at: [Math.cos(a) * (WHEEL.r + 0.02), Math.sin(a) * (WHEEL.r + 0.02), 0.14], rot: [0, 0, a - Math.PI / 2] }); }
    q.add(lathe([[0, 0], [0.2, 0], [0.17, 0.09], [0, 0.13]], 16), 'brass', { at: [0, 0, 0.29], rot: [Math.PI / 2, 0, 0] });
  });
  for (const s of [-1, 1]) b.at([GATE.x, 0, GATE.z], GATE.yaw, () => b.at([s * WX, SHEAVE_Y, 0.02], 0, () => { const q = b; q.add(lathe([[0, -0.08], [0.33, -0.08], [0.35, -0.05], [0.28, 0], [0.35, 0.05], [0.33, 0.08], [0, 0.08]], 22), 'brass', { rot: [Math.PI / 2, 0, 0], color: '#a8854a' }); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; q.add(cyl(0.05, 0.05, 0.2, 8), 'iron', { at: [Math.cos(a) * 0.17, Math.sin(a) * 0.17, -0.1], rot: [Math.PI / 2, 0, 0] }); } }));
  turn('weight', [-WX - 0.33, CW_Y, 0.1], (q) => q.at([0, -1.72, 0.95], 0, () => { q.within(new THREE.Matrix4().makeScale(0.42, 0.42, 0.42), () => head(q, { cap: true, ears: true, moss: 0.35, detail: [44, 34] })); q.add(ring(0.12, 0.035, 12, 6), 'brass', { at: [0, 1.34, 0], rot: [Math.PI / 2, 0, 0] }); }));
  turn('weightRope', [-WX - 0.33, SHEAVE_Y, 0.35], (q) => q.add(rope([0, 0, 0], [0, -1, 0.7], 0.045), 'rope'));
}

/** runtime: gate, wheel, basin, jet and the wave that runs down the processional way */
/** u³/s fed in at each spring: enough to stand knee-deep on the paving and pour over both kerbs, not enough to raise the lagoon */
const RATE = 1.3;
/** how fast the front runs, u/s: when the flood takes hold it has cleared the processional way, half a second later it is across the lagoon and over the other road */
const FRONT = 20;
export class Sluice {
  readonly group = new THREE.Group(); readonly basin: Water; readonly jet: Waterfall; private open = 0; private want = 0; private src: { s: Source; d: number }[] = []; private mist: { m: Motes; d: number }[] = []; private phase: 'warn' | 'active' | 'idle' = 'idle'; private t = 0; private low = false; private leak: Waterfall[] = [];
  /** seconds since the water broke loose, -1 = not running */
  private run = -1;
  constructor(engine: Engine, private nodes: Record<string, THREE.Group>, private lagoon: Water, bounds: Parameters<typeof createWater>[1]['bounds']) {
    const bed = (x: number, z: number): number => { const [lx, lz] = damLocal(x, z); /* dry beyond the rim: the ground falls away there, and the basin's surface would hang over the grass */ return (lz > -0.75 && Math.abs(lx) < 8) || basinD(x, z) < -0.75 ? 6 : ground(x, z); };
    this.basin = createWater(engine, { kind: 'lagoon', bed, waterY: RESERVOIR.y, bounds, rect: [-24.5, -16.8, -11, -4.2], ...(engine.quality.name === 'low' ? { cells: 40, spray: 0 } : { cells: 64 }), swell: null, side: false, global: false, runup: 0.8, edges: { '-x': 'wall', '+x': 'wall', '-z': 'wall', '+z': 'wall' } }); this.group.add(this.basin.group);
    const [jx, jz] = damWorld(0, 0.95), deg = (GATE.yaw * 180) / Math.PI; this.jet = createWaterfall(engine, { x: jx, y: GATE.sill + 0.5, z: jz, dir: deg, width: 2.15, bottomY: 0.72, speed: 3.6, flow: 1.3, breakup: 0.75, kind: 'lagoon', into: lagoon, rate: 0, mist: 1.3 }); this.jet.setFlow(0); this.group.add(this.jet.group);
    for (const [lx, w, y] of ([[-0.55, 0.5, 0.06], [-4.35, 0.42, 1.9]] as const).slice(0, engine.quality.name === 'low' ? 1 : 2)) { const [x, z] = damWorld(lx, lx < -2 ? 0.98 : 1.38), f = createWaterfall(engine, { x, y: lx < -2 ? y : GATE.sill + y, z, dir: deg, width: w, bottomY: lx < -2 ? 0.55 : 0.68, speed: lx < -2 ? 0.9 : 0.55, flow: lx < -2 ? 1.0 : 0.7, breakup: lx < -2 ? 0.15 : 0.8, kind: 'lagoon', mist: 0, pool: false }); this.leak.push(f); this.group.add(f.group); }
    // springs along the way, switched on as the front passes: the wave overtakes the walkers and spills over both kerbs
    const p = roadA, S1 = WAY.s1 + 1.2; for (let d = 0; d <= S1 - WAY.s0 + 4.5; d += 1.45) { const q = p.at(S1 - d), k = d < 1 ? 1.5 : 1; const s = lagoon.addSource({ x: q.x, z: q.z, r: 1.25, rate: RATE * k, vx: -q.tx * 5.6, vz: -q.tz * 5.6, foam: 0.3 }); s.enabled = false; this.src.push({ s, d }); }
    // it does not stop there: on across the open water, and over the road on the other side
    { const a = p.at(WAY.s0), D = S1 - WAY.s0; const out = (x: number, z: number, r: number, k: number): void => { const s = lagoon.addSource({ x, z, r, rate: RATE * k, vx: -a.tx * 5.6, vz: -a.tz * 5.6, foam: 0.3 }); s.enabled = false; this.src.push({ s, d: D + Math.hypot(x - a.x, z - a.z) }); }; for (const q of [3.4, 6.4]) out(a.x - a.tx * q, a.z - a.tz * q, 1.7, 1.2); for (let s = SWEPT.from + 0.6; s < SWEPT.to; s += 1.5) { const q = roadB.at(s); out(q.x + a.tx * 0.5, q.z + a.tz * 0.5, 1.25, 1); } }
    for (let d = 1.5; d <= S1 - WAY.s0 + 3; d += 7.4) { const q = p.at(S1 - d), l: V3 = [q.x + q.tz * 1.5, 0.75, q.z - q.tx * 1.5], r: V3 = [q.x - q.tz * 1.5, 0.75, q.z + q.tx * 1.5]; const m = new Motes(engine, { kind: 'mist', count: 26, from: l, to: r, jitter: 1.2, vel: [-q.tx * 3.4, 1.0, -q.tz * 3.4], spread: 1.0, size: 1.0, opacity: 0.2, life: 1.6 }), k = new Motes(engine, { kind: 'drops', count: 60, from: l, to: r, jitter: 1.0, vel: [-q.tx * 4, 2.6, -q.tz * 4], spread: 1.5, life: 0.8 }); for (const o of [m, k]) { o.amount = 0; this.mist.push({ m: o, d }); this.group.add(o.object); } }
    this.pose();
  }
  onMech(phase: 'warn' | 'active' | 'idle', p: number): void {
    if (phase === 'warn') { this.want = 0.12 + 0.88 * smooth(0.15, 0.95, p); if (p > 0.30 && this.run < 0) this.run = 0; }
    else if (phase === 'active') { this.want = 1; if (this.run < 0) this.run = 1.05; if (p > 0.72) this.want = 1 - smooth(0.72, 1, p); }
    else { this.want = 0; if (this.phase === 'warn') this.run = -1; }
    this.phase = phase;
  }
  private pose(): void {
    const y = this.open * LIFT, n = this.nodes, a = y / DRUM; if (n.gate) n.gate.position.y = GATE.sill + y; if (n.gateRope) n.gateRope.scale.y = Math.max(0.05, SHEAVE_Y + 0.33 - (GATE.sill + y + GATE_H + 0.15)); if (n.wheel) n.wheel.rotation.z = -a; if (n.weight) n.weight.position.y = CW_Y - y; if (n.weightRope) n.weightRope.scale.y = SHEAVE_Y - (CW_Y - y) + 0.36;
  }
  /** 0..1 how far the water has come down the processional way; 0 once it has gone */
  get front(): number { return this.run < 0 ? 0 : clamp01((this.run * FRONT) / (WAY.s1 - WAY.s0 + 2)) * smooth(6.2, 5.2, this.run); }
  update(dt: number, t: number): void {
    this.t += dt; const was = this.open; this.open = damp(this.open, this.want, this.want > this.open ? 6 : 2.2, dt); if (Math.abs(this.open - this.want) < 0.002) this.open = this.want; if (was !== this.open) this.pose();
    this.basin.update(dt, t); this.jet.update(dt, t); for (const f of this.leak) f.update(dt, t);
    if (this.run >= 0) { this.run += dt; const front = this.run * FRONT, pour = smooth(0, 0.25, this.run) * smooth(5.6, 4.2, this.run); this.jet.setFlow(1.35 * pour);
      for (const k of this.src) { const on = clamp01((front - k.d) / 1.2) * smooth(5.4 - 0.5 + k.d * 0.03, 3.6 + k.d * 0.03, this.run); k.s.enabled = on > 0.02; k.s.rate = RATE * on * (k.d < 1 ? 1.5 : 1); const since = this.run - k.d / FRONT; k.s.foam = 0.02 + 1.3 * smooth(0.45, 0.08, since); }
      for (const k of this.mist) k.m.amount = clamp01((front - k.d) / 2) * smooth(4.6, 2.6, this.run - k.d / FRONT) * 0.9;
      if (!this.low) { this.low = true; this.basin.setLevel(RESERVOIR.y - 0.75, 3.2); }
      if (this.run > 6.2) { this.run = -1; this.low = false; this.basin.setLevel(RESERVOIR.y, 14); this.jet.setFlow(0); for (const k of this.src) k.s.enabled = false; for (const k of this.mist) k.m.amount = 0; }
    }
    void this.lagoon;
  }
  dispose(): void { this.basin.dispose(); this.jet.dispose(); for (const f of this.leak) f.dispose(); for (const k of this.src) this.lagoon.sources.delete(k.s); }
}
void drowned;
