/** Charms you can see: small finds tied to a hero. All of them are modelled into the figure and hidden until drafted, so they cost no draw calls. */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import type { HeroId } from '@/sim/types';
import { FigureBuilder, M, ball, lathe, plate, rbox, rod, tube } from './builder';
import { ease } from './pose';
import type { BoneDef } from './rig';
import type { Dims, HeroFigure } from './figure';
import { BRASS } from './parts';

type P3 = [number, number, number];
interface Mount { bone: string; at: P3 /* figure space at rest */; rot?: P3; s?: number }
type Slot = 'helm' | 'beltL' | 'beltR' | 'beltB' | 'chest' | 'back' | 'quills' | 'shield' | 'needle' | 'tip';
/** where things hang on each figure */
const MOUNT: Record<HeroId, Record<Slot, Mount>> = {
  linnea: { helm: { bone: 'head', at: [0.13, 1.44, 0.10], rot: [0.32, 0, -0.42], s: 1 }, beltL: { bone: 'hips', at: [0.175, 0.56, 0.05], rot: [0, 1.25, 0] }, beltR: { bone: 'hips', at: [-0.165, 0.56, 0.085], rot: [0, -1.1, 0] }, beltB: { bone: 'hips', at: [0.06, 0.57, -0.185], rot: [0, 2.8, 0] }, chest: { bone: 'chest', at: [-0.055, 0.745, 0.155] }, back: { bone: 'chest', at: [0, 0.78, -0.20], rot: [0, Math.PI, 0] }, quills: { bone: 'hips', at: [-0.185, 0.60, -0.10], rot: [-0.35, 0, 0.25] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0.0, 0.74, -0.235], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.435] } },
  tinn: { helm: { bone: 'head', at: [0.20, 1.20, 0.02], rot: [0.1, 0, -1.0], s: 0.6 }, beltL: { bone: 'hips', at: [0.165, 0.55, 0.06], rot: [0, 1.25, 0] }, beltR: { bone: 'hips', at: [-0.165, 0.55, 0.06], rot: [0, -1.25, 0] }, beltB: { bone: 'hips', at: [0.05, 0.56, -0.165], rot: [0, 2.8, 0] }, chest: { bone: 'chest', at: [-0.075, 0.735, 0.140], rot: [0, -0.35, 0] }, back: { bone: 'chest', at: [0, 0.76, -0.155], rot: [0, Math.PI, 0] }, quills: { bone: 'hips', at: [-0.180, 0.60, -0.08], rot: [-0.35, 0, 0.25] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.72, -0.185], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.385] } },
  flint: { helm: { bone: 'head', at: [0.215, 1.12, 0.03], rot: [0.1, 0, -1.1], s: 0.6 }, beltL: { bone: 'hips', at: [0.145, 0.555, 0.06], rot: [0, 1.4, 0] }, beltR: { bone: 'hips', at: [-0.145, 0.555, 0.06], rot: [0, -1.4, 0] }, beltB: { bone: 'hips', at: [0.06, 0.555, -0.150], rot: [0, 2.9, 0] }, chest: { bone: 'chest', at: [0.080, 0.790, 0.135] }, back: { bone: 'chest', at: [0, 0.60, -0.23], rot: [0, Math.PI, 0] }, quills: { bone: 'hips', at: [-0.160, 0.60, -0.10], rot: [-0.35, 0, 0.25] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.69, -0.225], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.400] } },
  naal: { helm: { bone: 'head', at: [0.165, 1.345, 0.06], rot: [0.22, 0, -0.62], s: 0.75 }, beltL: { bone: 'chest', at: [0.118, 0.605, 0.055], rot: [0, 1.1, 0] }, beltR: { bone: 'chest', at: [-0.118, 0.605, 0.055], rot: [0, -1.1, 0] }, beltB: { bone: 'chest', at: [0.03, 0.605, -0.115], rot: [0, 2.9, 0] }, chest: { bone: 'chest', at: [0.0, 0.790, 0.142] }, back: { bone: 'chest', at: [0, 0.76, -0.135], rot: [0, Math.PI, 0] }, quills: { bone: 'chest', at: [-0.130, 0.64, -0.08], rot: [-0.35, 0, 0.25] }, shield: { bone: 'armLL', at: [0, 0, 0] }, needle: { bone: 'chest', at: [0, 0.73, -0.155], rot: [0, 0, -0.72] }, tip: { bone: 'arrow', at: [0, 1, 0.400] } },
};
/** bone → [slot, charm ids that show it] */
const ITEMS: Record<string, [Slot, string[]]> = {
  c_helm: ['helm', ['thimblehelm', 'hardwood']], c_watch: ['beltR', ['pocketwatch', 'grandfatherclock', 'encore']], c_lamp: ['beltL', ['lampkeeper', 'lastmatch']], c_sachet: ['beltL', ['lavendersachet']], c_key: ['beltR', ['masterkey']], c_pouch: ['beltB', ['deeppockets', 'hotpennies', 'gilder', 'thrift']],
  c_bead: ['chest', ['snowbead', 'coldthread']], c_moon: ['chest', ['nightcap']], c_quills: ['quills', ['splitquill', 'sparehands']], c_button: ['shield', ['ricochet', 'bigbuttons']], c_needle: ['needle', ['pinningneedle', 'sewingkit']], c_brass: ['tip', ['brasstip', 'whetstone', 'firstimpression']], c_ember: ['tip', ['sulphurtip']],
};
const PAIRS = ['c_sockL', 'c_sockR', 'c_springL', 'c_springR'], CRANE = ['c_crane', 'c_craneL', 'c_craneR'];
export const charmBones = (hero: HeroId, d: Dims): BoneDef[] => [
  ...Object.entries(ITEMS).map(([n, [s]]) => { const m = MOUNT[hero][s]; return { name: n, parent: m.bone, at: (m.bone === 'arrow' ? [0, 1, m.at[2]] : m.bone === 'armLL' ? [d.shoulderW + 0.050, d.shoulderY - d.armU - d.armL * 0.42, 0] : m.at) as P3 }; }),
  { name: 'c_sockL', parent: 'legLL', at: [d.hipW, d.ankleY + 0.075, 0] }, { name: 'c_sockR', parent: 'legLR', at: [-d.hipW, d.ankleY + 0.075, 0] }, { name: 'c_springL', parent: 'footL', at: [d.hipW, d.ankleY, 0] }, { name: 'c_springR', parent: 'footR', at: [-d.hipW, d.ankleY, 0] },
  { name: 'c_crane', parent: 'fig', at: [0, 0, 0] }, { name: 'c_craneL', parent: 'c_crane', at: [0.012, 0.012, 0] }, { name: 'c_craneR', parent: 'c_crane', at: [-0.012, 0.012, 0] },
];
/** all items hang down (−Y) from their origin and face +Z */
export function buildCharms(b: FigureBuilder, d: Dims): void {
  const no = { ao: '' } as const, ring = (r: number, t: number): THREE.BufferGeometry => new THREE.TorusGeometry(r, t, 5, 12);
  // thimble
  b.add(lathe([[0.092, 0.0], [0.104, -0.002, 0.004], [0.105, 0.010, 0.004], [0.094, 0.014, 0.003], [0.082, 0.070, 0.01], [0.062, 0.118, 0.02], [0.0, 0.132]], 22), { bone: 'c_helm', mat: M.brass, color: '#cfa352', ...no }); for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const a = ((i + r * 0.5) / 12) * TAU, R = [0.0895, 0.0845, 0.0765][r]; b.add(ball(0.0075, 5), { bone: 'c_helm', at: [Math.sin(a) * R, 0.036 + r * 0.026, Math.cos(a) * R], scale: [1, 1, 0.5], rot: [0, a, 0], mat: M.brass, color: '#6b4a1e', ...no }); }
  // pocket watch
  b.add(ring(0.013, 0.0038), { bone: 'c_watch', at: [0, -0.012, 0.006], mat: M.brass, color: BRASS, ...no }); b.add(lathe([[0, -0.014], [0.036, -0.014, 0.006], [0.043, 0, 0.006], [0.040, 0.012, 0.004], [0.034, 0.010, 0.002], [0, 0.010]], 20).rotateX(Math.PI / 2), { bone: 'c_watch', at: [0, -0.070, 0.014], mat: M.brass, color: BRASS, ...no }); b.add(lathe([[0, 0.0135], [0.0335, 0.0125, 0.002], [0.0335, 0.008]], 18).rotateX(Math.PI / 2), { bone: 'c_watch', at: [0, -0.070, 0.014], mat: M.porcelain, color: '#f3ead6', ...no });
  b.add(rbox(0.0022, 0.012, 0.0012, 0.001, 1), { bone: 'c_watch', at: [0, -0.060, 0.029], mat: M.matte, color: '#1c1310', ...no }); b.add(rbox(0.0022, 0.008, 0.0012, 0.001, 1), { bone: 'c_watch', at: [0.007, -0.071, 0.029], rot: [0, 0, 1.3], mat: M.matte, color: '#1c1310', ...no });
  // lantern
  b.add(ring(0.014, 0.0032), { bone: 'c_lamp', at: [0, -0.008, 0.02], mat: M.brass, color: BRASS, ...no }); b.add(lathe([[0, -0.022], [0.016, -0.024, 0.004], [0.032, -0.042, 0.004], [0.028, -0.046]], 10), { bone: 'c_lamp', at: [0, 0, 0.02], mat: M.brass, color: BRASS, ...no }); b.add(lathe([[0.022, -0.046], [0.026, -0.060, 0.01], [0.022, -0.090]], 10), { bone: 'c_lamp', at: [0, 0, 0.02], mat: M.glow, color: '#ff9a3a', ...no }); b.add(lathe([[0, -0.088], [0.031, -0.090, 0.004], [0.031, -0.100, 0.004], [0, -0.103]], 10), { bone: 'c_lamp', at: [0, 0, 0.02], mat: M.brass, color: BRASS, ...no }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.add(rod(0.0026, 0.0026, -0.092, -0.044, 4), { bone: 'c_lamp', at: [Math.sin(a) * 0.027, 0, 0.02 + Math.cos(a) * 0.027], mat: M.brass, color: BRASS, ...no }); }
  // lavender sachet
  b.add(ball(0.046, 12, 1.05, 0.62), { bone: 'c_sachet', at: [0, -0.078, 0.02], mat: M.cloth, color: '#8f7fb8', ...no }); b.add(lathe([[0.013, -0.040], [0.017, -0.034, 0.003], [0.013, -0.028]], 8), { bone: 'c_sachet', at: [0, 0, 0.02], mat: M.thread, color: '#e9dfc4', ...no }); b.add(lathe([[0.012, -0.030], [0.030, -0.004, 0.004], [0.026, -0.004]], 9), { bone: 'c_sachet', at: [0, 0, 0.02], mat: M.cloth, color: '#8f7fb8', ...no });
  for (let i = 0; i < 4; i++) { const an = (i - 1.5) * 0.28; b.add(rod(0.0022, 0.0022, -0.02, 0.045, 4), { bone: 'c_sachet', at: [0, 0, 0.022], rot: [0.12, 0, an], mat: M.matte, color: '#6f8452', ...no }); for (let k = 0; k < 3; k++) b.add(ball(0.0082 - k * 0.0014, 5, 1.3), { bone: 'c_sachet', at: [-Math.sin(an) * (0.036 + k * 0.011), (0.036 + k * 0.011) * Math.cos(an), 0.026], mat: M.velvet, color: '#7a57b5', ...no }); }
  // key
  b.add(ring(0.020, 0.0058), { bone: 'c_key', at: [0, -0.026, 0.010], mat: M.brass, color: '#a87838', ...no }); b.add(rod(0.0058, 0.0058, -0.125, -0.044, 7), { bone: 'c_key', at: [0, 0, 0.010], mat: M.brass, color: '#a87838', ...no }); b.add(rbox(0.013, 0.006, 0.004, 0.002, 1), { bone: 'c_key', at: [0.014, -0.118, 0.010], mat: M.brass, color: '#a87838', ...no }); b.add(rbox(0.010, 0.005, 0.004, 0.002, 1), { bone: 'c_key', at: [0.012, -0.100, 0.010], mat: M.brass, color: '#a87838', ...no });
  // coin pouch
  b.add(ball(0.052, 12, 1.05, 0.72), { bone: 'c_pouch', at: [0, -0.072, 0.028], mat: M.leather, color: '#7d4a26', ...no }); b.add(lathe([[0.014, -0.030], [0.036, -0.006, 0.004], [0.030, -0.006]], 10), { bone: 'c_pouch', at: [0, 0, 0.026], mat: M.leather, color: '#7d4a26', ...no }); b.add(new THREE.TorusGeometry(0.018, 0.005, 5, 10).rotateX(Math.PI / 2), { bone: 'c_pouch', at: [0, -0.028, 0.026], mat: M.thread, color: '#d8b25c', ...no }); b.add(rod(0.021, 0.021, -0.003, 0.003, 12, 0.001), { bone: 'c_pouch', at: [0.006, 0.004, 0.030], rot: [1.2, 0.3, 0], mat: M.brass, color: '#e0b04a', ...no });
  // glass bead on a thread, moon brooch
  b.add(ball(0.0245, 12), { bone: 'c_bead', at: [0, -0.016, 0.012], mat: M.eye, color: '#8fc9ec', ...no }); b.add(ball(0.0085, 6), { bone: 'c_bead', at: [-0.007, -0.009, 0.032], mat: M.glow, color: '#dff4ff', ...no }); b.add(ring(0.0085, 0.003), { bone: 'c_bead', at: [0, 0.012, 0.010], mat: M.brass, color: '#c9ccd0', ...no });
  { const pts: [number, number][] = []; for (let i = 0; i <= 9; i++) { const a = 0.75 + (i / 9) * (TAU - 1.5); pts.push([Math.cos(a) * 0.036, Math.sin(a) * 0.036]); } for (let i = 0; i <= 7; i++) { const a = TAU - 1.12 - (i / 7) * (TAU - 2.24); pts.push([0.0165 + Math.cos(a) * 0.0275, Math.sin(a) * 0.0275]); } b.add(plate(pts, 0.009, 0.0022, 1), { bone: 'c_moon', at: [0, 0, 0.008], rot: [0, 0, 0.35], mat: M.brass, color: '#d9dade', ...no }); }
  // a second bundle of quills
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.020, l = 0.10 + (i % 2) * 0.022; b.add(rod(0.0055, 0.0055, -0.10, l, 5), { bone: 'c_quills', at: [x, 0, (i % 2) * 0.016], rot: [0, 0, -x * 3], mat: M.birch, color: '#d8b682', ...no }); for (const r of [0, 2.1, 4.2]) b.add(plate([[0, 0], [0.010, 0.012], [0.050, 0.014], [0.058, 0.003], [0.058, 0]], 0.003, 0.0008, 1), { bone: 'c_quills', at: [x - x * -0 , l - 0.058, (i % 2) * 0.016], rot: [0, r, Math.PI / 2], mat: M.felt, color: '#f0e6d0', ...no }); }
  b.add(lathe([[0.030, -0.05], [0.041, -0.046, 0.004], [0.041, -0.022, 0.004], [0.030, -0.018]], 12), { bone: 'c_quills', scale: [1.1, 1, 0.75], at: [0, 0, 0.008], mat: M.leather, color: '#7d4a26', ...no });
  // button shield on the bow arm
  b.add(lathe([[0, 0.004], [0.070, 0.004, 0.006], [0.082, 0.016, 0.008], [0.100, 0.014, 0.008], [0.104, 0.0, 0.008], [0.090, -0.010, 0.006], [0, -0.010]], 26).rotateZ(-Math.PI / 2), { bone: 'c_button', mat: M.enamel, color: '#d8c7a0', wear: 0.2, ...no }); for (const [y, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.add(ball(0.0125, 8, 1, 1), { bone: 'c_button', at: [0.004, y * 0.023, z * 0.023], scale: [0.25, 1, 1], mat: M.matte, color: '#221813', ...no }); for (const s of [1, -1]) b.add(tube([[0.002, 0.023, 0.023 * s], [0.012, 0, 0], [0.002, -0.023, -0.023 * s]], 0.0050, 5, 6), { bone: 'c_button', mat: M.thread, color: '#b32a35', ...no, uv: () => [-1, -1] });
  // a great needle with a tail of red thread, slung across the back
  b.add(rod(0.0085, 0.0085, -0.32, 0.30, 8, 0.002), { bone: 'c_needle', mat: M.steel, color: '#cdd2d4', ...no }); b.add(rod(0.0085, 0.0010, 0, -0.10, 8, 0.0005), { bone: 'c_needle', at: [0, -0.32, 0], mat: M.steel, color: '#cdd2d4', ...no }); b.add(ring(0.013, 0.0055).scale(0.8, 1.7, 1), { bone: 'c_needle', at: [0, 0.318, 0], mat: M.steel, color: '#cdd2d4', ...no }); b.add(tube([[0, 0.318, 0], [0.03, 0.28, -0.02], [-0.02, 0.20, -0.014], [0.025, 0.12, -0.014], [-0.01, 0.04, -0.012]], 0.0048, 5, 18), { bone: 'c_needle', mat: M.thread, color: '#b32a35', ...no, uv: () => [-1, -1] });
  // arrow heads
  b.add(lathe([[0, 0.085], [0.024, 0.012, 0.004], [0.010, 0.0, 0.002], [0, 0]], 4).rotateX(Math.PI / 2), { bone: 'c_brass', scale: [1, 0.45, 1], mat: M.brass, color: '#e0ac4e', ...no }); b.add(lathe([[0, 0.085], [0.024, 0.012, 0.004], [0.010, 0.0, 0.002], [0, 0]], 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), { bone: 'c_brass', scale: [0.45, 1, 1], mat: M.brass, color: '#e0ac4e', ...no });
  b.add(ball(0.019, 8), { bone: 'c_ember', at: [0, 0, -0.022], scale: [1, 1, 1.7], mat: M.glow, color: '#ff5a1c', ...no });
  // wool socks and spring heels
  for (const t of ['L', 'R']) { for (let i = 0; i < 2; i++) b.add(new THREE.TorusGeometry(0.043, 0.0165, 7, 14).rotateX(Math.PI / 2), { bone: 'c_sock' + t, at: [0, i * 0.024, 0], mat: M.wool, color: i ? '#c94a3a' : '#efe4cc', ...no }); b.add(tube([...Array(28)].map((_, i) => { const a = (i / 27) * TAU * 3.2; return [Math.sin(a) * 0.026, -0.052 + (i / 27) * 0.072, -0.078 + Math.cos(a) * 0.026] as P3; }), 0.0052, 5, 60), { bone: 'c_spring' + t, mat: M.steel, color: '#c9ccd0', ...no, uv: () => [-1, -1] }); }
  // paper crane
  const pap = { mat: M.paper, color: '#f6efe0', ...no }; b.add(plate([[-0.085, 0.075], [-0.030, 0], [0.030, 0], [0.100, 0.085], [0.040, 0.022], [0, 0.034], [-0.042, 0.022]], 0.014, 0.003, 1).rotateY(-Math.PI / 2), { bone: 'c_crane', ...pap }); b.add(plate([[0.100, 0.085], [0.128, 0.066], [0.092, 0.070]], 0.010, 0.002, 1).rotateY(-Math.PI / 2), { bone: 'c_crane', ...pap, color: '#c23a26' });
  for (const s of [1, -1]) b.add(plate([[0, -0.036], [0, 0.036], [0.150, -0.006]].map(([x, y]) => [x * s, y] as [number, number]), 0.006, 0.0015, 1).rotateX(-Math.PI / 2), { bone: s > 0 ? 'c_craneL' : 'c_craneR', ...pap }); void d;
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
    if (has.has('woolsocks') || has.has('feltsoles')) { w.add('c_sockL'); w.add('c_sockR'); } if (has.has('springheel') || has.has('afterdash')) { w.add('c_springL'); w.add('c_springR'); } if (has.has('papercrane')) w.add('c_crane');
  }
  update(f: HeroFigure, dt: number): void {
    const r = f.rig, t = f.t, sw = f.mv; this.lamp = 0;
    for (const [k, k0] of this.on) {
      const i = r.index(k), g = damp(k0, this.want.has(k) ? 1 : 0, 7, dt); this.on.set(k, g < 0.004 ? 0 : g); if (g < 0.01) { r.hide(i); if (k === 'c_crane') { r.hide(r.index('c_craneL')); r.hide(r.index('c_craneR')); this.live = false; } continue; }
      const s = ease.back(clamp01(g)); if (k === 'c_crane') { this.flyCrane(f, dt, s); continue; }
      const it = ITEMS[k]; if (!it) { r.fk(i, 0, 0, 0, s); continue; }
      const m = this.mounts[it[0]], rot = m.rot ?? [0, 0, 0], hang = it[0].startsWith('belt'); if (it[0] === 'tip' && f.pose.ar < 0.05) { r.hide(i); continue; }
      const a = hang ? Math.sin(f.phase * TAU * 2 + 1) * 0.34 * sw + Math.sin(t * 1.7) * 0.03 - 0.12 : 0, z = hang ? Math.sin(f.phase * TAU) * 0.26 * sw : 0; r.fk(i, rot[0] + a, rot[1], rot[2] + z, s * (m.s ?? 1.25)); if (it[0] === 'tip') r.set(i, r.pos[i], r.quat[i], sc.setScalar(s)); if (k === 'c_lamp') this.lamp = s;
    }
  }
  /** the crane flies beside the shoulder in figure space but lags behind the walk */
  private flyCrane(f: HeroFigure, dt: number, s: number): void {
    const r = f.rig, t = f.t; v.set(0.50 + Math.sin(t * 0.9) * 0.10, 1.52 + Math.sin(t * 2.3) * 0.06, -0.20 + Math.cos(t * 0.7) * 0.16); if (!this.live || f.frame.teleport) { this.crane.copy(v); this.live = true; } else { this.crane.applyMatrix4(f.frame.m); this.crane.lerp(v, 1 - Math.exp(-4.5 * dt)); }
    const i = r.index('c_crane'), fl = Math.sin(t * lerp(7, 13, f.mv)), ar = f.aimW * (f.arNow || 0); r.set(i, v.copy(this.crane).setY(this.crane.y - fl * 0.018), q.setFromEuler(e.set(-0.10 - 0.15 * f.mv, ar * 0.8, Math.sin(t * 0.9) * 0.15, 'YXZ')), sc.setScalar(s * 1.35)); r.fk(r.index('c_craneL'), 0, 0, 0.25 + fl * 0.62); r.fk(r.index('c_craneR'), 0, 0, -0.25 - fl * 0.62); void smooth;
  }
}
