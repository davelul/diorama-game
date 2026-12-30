/** Charms you can see: small finds tied to a hero, simplified to one clear shape each. All are modelled into the figure and hidden until drafted, so they cost no draw calls. */
import * as THREE from 'three';
import { clamp01, damp, lerp, TAU } from '@/core/math';
import type { HeroId } from '@/sim/types';
import { FigureBuilder, LOD, M, ball, lathe, plate, rod, tube } from './builder';
import { ease } from './pose';
import type { BoneDef } from './rig';
import type { Dims, HeroFigure } from './figure';
import { BRASS } from './parts';

type P3 = [number, number, number];
interface Mount { bone: string; at: P3 /* figure space at rest */; rot?: P3; s?: number }
type Slot = 'beltL' | 'beltR' | 'beltB' | 'chest' | 'quills' | 'shield' | 'needle' | 'tip';
/** where things hang on each figure */
const MOUNT: Record<HeroId, Record<Slot, Mount>> = {
  linnea: { beltL: { bone: 'hips', at: [0.150, 0.530, -0.045], rot: [0, 1.75, 0] }, beltR: { bone: 'hips', at: [-0.140, 0.535, 0.040], rot: [0, -1.25, 0] }, beltB: { bone: 'hips', at: [0.050, 0.530, 0.135], rot: [0, 0.3, 0] }, chest: { bone: 'chest', at: [0, 0.770, 0.155] }, quills: { bone: 'hips', at: [-0.150, 0.62, -0.125], rot: [-0.5, 0, 0.42] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.70, -0.260], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.500] } },
  tinn: { beltL: { bone: 'hips', at: [0.145, 0.570, 0.050], rot: [0, 1.25, 0] }, beltR: { bone: 'hips', at: [-0.145, 0.570, 0.050], rot: [0, -1.25, 0] }, beltB: { bone: 'hips', at: [0.060, 0.565, 0.130], rot: [0, 0.4, 0] }, chest: { bone: 'chest', at: [0, 0.800, 0.140] }, quills: { bone: 'hips', at: [-0.160, 0.60, -0.10], rot: [-0.35, 0, 0.25] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.72, -0.200], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.300] } },
  flint: { beltL: { bone: 'hips', at: [0.125, 0.480, 0.055], rot: [0, 1.4, 0] }, beltR: { bone: 'hips', at: [-0.125, 0.480, 0.055], rot: [0, -1.4, 0] }, beltB: { bone: 'hips', at: [0.050, 0.480, 0.115], rot: [0, 0.4, 0] }, chest: { bone: 'chest', at: [0.0, 0.690, 0.120] }, quills: { bone: 'hips', at: [-0.150, 0.54, -0.11], rot: [-0.35, 0, 0.25] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.62, -0.215], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.440] } },
  naal: { beltL: { bone: 'chest', at: [0.105, 0.625, 0.050], rot: [0, 1.1, 0] }, beltR: { bone: 'chest', at: [-0.105, 0.625, 0.050], rot: [0, -1.1, 0] }, beltB: { bone: 'chest', at: [0, 0.625, 0.100], rot: [0, 0, 0] }, chest: { bone: 'chest', at: [0, 0.832, 0.112] }, quills: { bone: 'chest', at: [-0.125, 0.66, -0.09], rot: [-0.35, 0, 0.25] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.73, -0.150], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.480] } },
  saga: { beltL: { bone: 'hips', at: [0.150, 0.628, 0.030], rot: [0, 1.35, 0] }, beltR: { bone: 'hips', at: [-0.150, 0.628, 0.030], rot: [0, -1.35, 0] }, beltB: { bone: 'hips', at: [0.070, 0.622, 0.125], rot: [0, 0.5, 0] }, chest: { bone: 'chest', at: [0, 0.835, 0.140] }, quills: { bone: 'hips', at: [-0.150, 0.66, -0.135], rot: [-0.45, 0, 0.42] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.76, -0.190], rot: [0, 0, -0.72] }, tip: { bone: 'bow', at: [0, 1, 1.075] } },
  rune: { beltL: { bone: 'chest', at: [0.040, 0.512, 0.128], rot: [0, 0.3, 0] }, beltR: { bone: 'chest', at: [-0.105, 0.512, 0.090], rot: [0, -0.8, 0] }, beltB: { bone: 'chest', at: [-0.030, 0.512, 0.130], rot: [0, -0.2, 0] }, chest: { bone: 'chest', at: [0, 0.775, 0.128] }, quills: { bone: 'head', at: [-0.205, 1.345, -0.030], rot: [-0.25, -1.2, 0.50] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.64, -0.262], rot: [0, 0, -0.72] }, tip: { bone: 'bow', at: [0, 1, 0.560] } },
};
/** bone → [slot, charm ids that show it] */
const ITEMS: Record<string, [Slot, string[]]> = {
  c_watch: ['beltR', ['pocketwatch', 'grandfatherclock', 'restless', 'baton']], c_lamp: ['beltL', ['lampkeeper', 'readinglight', 'oilcan', 'beacon']], c_sachet: ['beltL', ['lavendersachet', 'perfume']], c_key: ['beltR', ['masterkey']], c_pouch: ['beltB', ['deeppockets', 'hotpennies', 'gilder', 'thrift', 'openpurse', 'advance', 'collector']],
  c_bead: ['chest', ['snowbead', 'coldthread', 'frostriders']], c_moon: ['chest', ['nightcap']], c_quills: ['quills', ['splitquill', 'sparehands']], c_button: ['shield', ['ricochet', 'bigbuttons']], c_needle: ['needle', ['pinningneedle', 'sewingkit']], c_brass: ['tip', ['brasstip', 'whetstone', 'firstimpression']], c_ember: ['tip', ['sulphurtip']],
};
const PAIRS = ['c_sockL', 'c_sockR', 'c_springL', 'c_springR'], CRANE = ['c_crane', 'c_craneL', 'c_craneR'];
export const charmBones = (hero: HeroId, d: Dims): BoneDef[] => [
  ...Object.entries(ITEMS).map(([n, [s]]) => { const m = MOUNT[hero][s]; return { name: n, parent: m.bone, at: (m.bone === 'arrow' ? [0, 1, m.at[2]] : m.bone === 'armLL' ? [d.shoulderW + 0.056, d.shoulderY - d.armU - d.armL * 0.42, 0] : m.at) as P3 }; }),
  { name: 'c_sockL', parent: 'legLL', at: [d.hipW, d.ankleY + 0.095, 0] }, { name: 'c_sockR', parent: 'legLR', at: [-d.hipW, d.ankleY + 0.095, 0] }, { name: 'c_springL', parent: 'footL', at: [d.hipW, d.ankleY, 0] }, { name: 'c_springR', parent: 'footR', at: [-d.hipW, d.ankleY, 0] },
  { name: 'c_crane', parent: 'fig', at: [0, 0, 0] }, { name: 'c_craneL', parent: 'c_crane', at: [0.012, 0.012, 0] }, { name: 'c_craneR', parent: 'c_crane', at: [-0.012, 0.012, 0] },
];
/** all items hang down (−Y) from their origin and face +Z */
export function buildCharms(b: FigureBuilder, d: Dims): void {
  const fine = LOD.k; LOD.k *= 1.35; // seen from afar only
  const no = { ao: '' } as const, disc = (r: number, t: number, n = 10): THREE.BufferGeometry => rod(r, r, -t / 2, t / 2, n, 0.003).rotateX(Math.PI / 2);
  // pocket watch
  b.add(disc(0.046, 0.024), { bone: 'c_watch', at: [0, -0.066, 0.016], mat: M.brass, color: BRASS, ...no }); b.add(disc(0.034, 0.006), { bone: 'c_watch', at: [0, -0.066, 0.030], mat: M.flat, color: '#fff9ea', ...no, ink: 0.4 }); b.add(plate([[-0.004, 0], [-0.004, 0.026], [0.004, 0.026], [0.004, 0.004], [0.020, 0.004], [0.020, -0.004], [-0.004, -0.004]], 0.004, 0), { bone: 'c_watch', at: [0, -0.066, 0.035], mat: M.flat, color: '#2b2028', ...no, ink: 0 }); b.add(rod(0.008, 0.012, -0.024, 0.004, 5, 0), { bone: 'c_watch', at: [0, 0, 0.016], mat: M.brass, color: BRASS, ...no });
  // lantern
  b.add(lathe([[0, 0.0], [0.010, -0.006, 0], [0.038, -0.036, 0], [0.030, -0.044]], 6), { bone: 'c_lamp', at: [0, 0, 0.026], mat: M.brass, color: BRASS, ...no }); b.add(lathe([[0.025, -0.042], [0.030, -0.066, 0], [0.025, -0.092]], 6), { bone: 'c_lamp', at: [0, 0, 0.026], mat: M.glow, color: '#ffc04a', ...no }); b.add(lathe([[0.024, -0.088], [0.037, -0.092, 0], [0.037, -0.106, 0], [0, -0.106]], 6), { bone: 'c_lamp', at: [0, 0, 0.026], mat: M.brass, color: BRASS, ...no });
  // lavender sachet
  b.add(ball(0.050, 8, 1.05, 0.66), { bone: 'c_sachet', at: [0, -0.078, 0.022], mat: M.cloth, color: '#b28ae0', ...no }); b.add(lathe([[0.012, -0.032], [0.032, -0.004, 0], [0, -0.010]], 7), { bone: 'c_sachet', at: [0, 0, 0.022], mat: M.cloth, color: '#e9d9ff', ...no }); for (const x of [-0.3, 0, 0.3]) b.add(ball(0.012, 5, 2.6), { bone: 'c_sachet', at: [x * 0.06, 0.028, 0.022], rot: [0, 0, -x], mat: M.flat, color: '#7e4fd0', ...no });
  // key
  b.add(new THREE.TorusGeometry(0.022, 0.0075, 4, 9), { bone: 'c_key', at: [0, -0.026, 0.012], mat: M.brass, color: BRASS, ...no }); b.add(plate([[-0.007, 0], [-0.007, -0.085], [0.026, -0.085], [0.026, -0.070], [0.007, -0.070], [0.007, -0.058], [0.022, -0.058], [0.022, -0.046], [0.007, -0.046], [0.007, 0]], 0.012, 0.003), { bone: 'c_key', at: [0, -0.046, 0.012], mat: M.brass, color: BRASS, ...no });
  // coin pouch
  b.add(ball(0.054, 8, 1.0, 0.72), { bone: 'c_pouch', at: [0, -0.068, 0.030], mat: M.leather, color: '#a9633a', ...no }); b.add(lathe([[0.014, -0.028], [0.034, -0.002, 0], [0, -0.008]], 7), { bone: 'c_pouch', at: [0, 0, 0.028], mat: M.leather, color: '#c97c48', ...no }); b.add(disc(0.022, 0.008, 8), { bone: 'c_pouch', at: [0.004, -0.066, 0.070], mat: M.brass, color: '#ffc94d', ...no });
  // bead, moon
  b.add(ball(0.030, 8), { bone: 'c_bead', at: [0, -0.016, 0.014], mat: M.glass, color: '#7fd4ff', ...no }); { const p: [number, number][] = []; for (let i = 0; i <= 6; i++) { const a = 0.75 + (i / 6) * (TAU - 1.5); p.push([Math.cos(a) * 0.040, Math.sin(a) * 0.040]); } for (let i = 0; i <= 5; i++) { const a = TAU - 1.12 - (i / 5) * (TAU - 2.24); p.push([0.018 + Math.cos(a) * 0.030, Math.sin(a) * 0.030]); } b.add(plate(p, 0.014, 0.003), { bone: 'c_moon', at: [0, 0, 0.010], rot: [0, 0, 0.35], mat: M.brass, color: '#ffe48a', ...no }); }
  // a second bundle of quills
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.026; b.add(plate([[-0.004, -0.09], [-0.004, 0.02], [-0.022, 0.04], [-0.018, 0.12], [0, 0.145], [0.018, 0.12], [0.022, 0.04], [0.004, 0.02], [0.004, -0.09]], 0.008, 0), { bone: 'c_quills', at: [x, 0, (i % 2) * 0.018], rot: [0, 0.4 * i, -x * 4], mat: M.flat, color: i === 1 ? '#7cc6e8' : '#fff6e2', ...no }); }
  // button on the bow arm
  b.add(rod(0.092, 0.092, -0.010, 0.010, 14, 0.005).rotateZ(-Math.PI / 2), { bone: 'c_button', mat: M.enamel, color: '#fff0c8', ...no }); b.add(rod(0.066, 0.066, -0.012, 0.0135, 12, 0).rotateZ(-Math.PI / 2), { bone: 'c_button', mat: M.enamel, color: '#e8495a', ...no, ink: 0.5 }); for (const [y, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.add(ball(0.013, 6), { bone: 'c_button', at: [0.014, y * 0.024, z * 0.024], scale: [0.25, 1, 1], mat: M.flat, color: '#4a1828', ...no, ink: 0 });
  // a great needle with a tail of red thread, slung across the back
  b.add(rod(0.013, 0.013, -0.30, 0.30, 5, 0), { bone: 'c_needle', mat: M.steel, color: '#dfe6f6', ...no }); b.add(rod(0.0010, 0.013, -0.42, -0.30, 5, 0), { bone: 'c_needle', mat: M.steel, color: '#dfe6f6', ...no }); b.add(new THREE.TorusGeometry(0.016, 0.008, 4, 8).scale(0.9, 1.8, 1), { bone: 'c_needle', at: [0, 0.32, 0], mat: M.steel, color: '#dfe6f6', ...no }); b.add(tube([[0, 0.32, 0], [0.05, 0.27, -0.02], [-0.03, 0.17, -0.02], [0.03, 0.06, -0.02]], 0.0075, 4, 8), { bone: 'c_needle', mat: M.flat, color: '#e8495a', ...no });
  // arrow heads
  b.add(lathe([[0, 0], [0.034, 0.012, 0], [0.026, 0.050, 0], [0, 0.125]], 4).rotateX(Math.PI / 2), { bone: 'c_brass', scale: [1, 0.55, 1], mat: M.brass, color: '#ffcf5a', ...no }); b.add(ball(0.030, 7, 1, 1.5), { bone: 'c_ember', at: [0, 0, 0.005], mat: M.glow, color: '#ff7a2a', ...no });
  // wool socks and spring heels
  for (const t of ['L', 'R']) { b.add(lathe([[0.046, 0], [0.066, 0.008, 0], [0.066, 0.040, 0], [0.046, 0.048]], 9), { bone: 'c_sock' + t, mat: M.wool, color: '#fff0da', pat: 'stripes', pal: 'red', uv: (_p, _u, v) => [0, v * 0.5], ...no }); for (let i = 0; i < 2; i++) b.add(new THREE.TorusGeometry(0.030, 0.0080, 3, 7).rotateX(Math.PI / 2 + 0.2), { bone: 'c_spring' + t, at: [0, -0.046 + i * 0.034, -0.088], mat: M.steel, color: '#dfe6f6', ...no }); }
  // paper crane
  const pap = { mat: M.paper, color: '#fffaf0', ...no }; b.add(plate([[-0.095, 0.080], [-0.030, 0], [0.030, 0], [0.105, 0.090], [0.040, 0.024], [0, 0.038], [-0.042, 0.024]], 0.020, 0).rotateY(-Math.PI / 2), { bone: 'c_crane', ...pap }); b.add(plate([[0.100, 0.094], [0.140, 0.066], [0.090, 0.068]], 0.016, 0).rotateY(-Math.PI / 2), { bone: 'c_crane', mat: M.paper, tint: true, ...no });
  for (const s of [1, -1]) b.add(plate([[0, -0.040], [0, 0.040], [0.170, -0.006]].map(([x, y]) => [x * s, y] as [number, number]), 0.010, 0).rotateX(-Math.PI / 2), { bone: s > 0 ? 'c_craneL' : 'c_craneR', ...pap }); LOD.k = fine; void d;
}

const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
/** Shows and swings whatever the hero has drafted. */
export class CharmRack {
  private on = new Map<string, number>(); private want = new Set<string>(); private n = -1; private mounts: Record<Slot, Mount>; private crane = new THREE.Vector3(); private live = false;
  /** 0..1 lantern light, for the view's light pool */ lamp = 0;
  constructor(hero: HeroId) { this.mounts = MOUNT[hero]; for (const k of [...Object.keys(ITEMS), ...PAIRS, CRANE[0]]) this.on.set(k, 0); }
  set(charms: readonly string[]): void {
    if (charms.length === this.n) return; this.n = charms.length; const w = this.want; w.clear(); const used = new Set<Slot>(), has = new Set(charms);
    // the rarer or later find takes the hook when two want the same one
    for (const [bone, [slot, ids]] of Object.entries(ITEMS).reverse()) if (!used.has(slot) && ids.some((i) => has.has(i))) { used.add(slot); w.add(bone); }
    if (has.has('woolsocks') || has.has('feltsoles')) { w.add('c_sockL'); w.add('c_sockR'); } if (has.has('afterdash')) { w.add('c_springL'); w.add('c_springR'); } if (has.has('papercrane') || has.has('followingrain')) w.add('c_crane');
  }
  update(f: HeroFigure, dt: number): void {
    const r = f.rig, t = f.t, sw = f.mv; this.lamp = 0;
    for (const [k, k0] of this.on) {
      const i = r.index(k), g = damp(k0, this.want.has(k) ? 1 : 0, 7, dt); this.on.set(k, g < 0.004 ? 0 : g); if (g < 0.01) { r.hide(i); if (k === 'c_crane') { r.hide(r.index('c_craneL')); r.hide(r.index('c_craneR')); this.live = false; } continue; }
      const s = ease.back(clamp01(g)); if (k === 'c_crane') { this.flyCrane(f, dt, s); continue; }
      const it = ITEMS[k]; if (!it) { r.fk(i, 0, 0, 0, s); continue; }
      const m = this.mounts[it[0]], rot = m.rot ?? ZERO, hang = it[0].startsWith('belt'); if (m.bone === 'arrow' && f.pose.ar < 0.05) { r.hide(i); continue; }
      const a = hang ? Math.sin(f.phase * TAU * 2 + 1) * 0.34 * sw + Math.sin(t * 1.7) * 0.03 - 0.12 : 0, z = hang ? Math.sin(f.phase * TAU) * 0.26 * sw : 0; r.fk(i, rot[0] + a, rot[1], rot[2] + z, s * (m.s ?? 1.25)); if (it[0] === 'tip') r.set(i, r.pos[i], r.quat[i], sc.setScalar(m.bone === 'bow' ? s * 1.25 : s)); if (k === 'c_lamp') this.lamp = s;
    }
  }
  /** phase of its wings, added up: time × a speed that changes would whip */ private flap = 0;
  /** the crane flies beside the shoulder in figure space but lags behind the walk */
  private flyCrane(f: HeroFigure, dt: number, s: number): void {
    const r = f.rig, t = f.t; v.set(0.56 + Math.sin(t * 0.9) * 0.10, 1.42 + Math.sin(t * 2.3) * 0.06, -0.20 + Math.cos(t * 0.7) * 0.16); if (!this.live || f.frame.teleport) { this.crane.copy(v); this.live = true; } else { this.crane.applyMatrix4(f.frame.m); this.crane.lerp(v, 1 - Math.exp(-4.5 * dt)); }
    const i = r.index('c_crane'), fl = Math.sin(this.flap += dt * lerp(7, 13, f.mv)), ar = f.aimW * (f.arNow || 0); r.set(i, v.copy(this.crane).setY(this.crane.y - fl * 0.018), q.setFromEuler(e.set(-0.10 - 0.15 * f.mv, ar * 0.8, Math.sin(t * 0.9) * 0.15, 'YXZ')), sc.setScalar(s * 1.5)); r.fk(r.index('c_craneL'), 0, 0, 0.25 + fl * 0.62); r.fk(r.index('c_craneR'), 0, 0, -0.25 - fl * 0.62);
  }
}
const ZERO: P3 = [0, 0, 0];
