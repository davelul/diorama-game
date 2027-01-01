/**
 * The Wardens as they go out into the Horde: one weapon each. Seven of them carry what they carry by day. Flint throws embers out of his open hand, Nål a shuttle of light on its thread, Tinn has a hand ballista with a bell mouth in the steel of the sky guard.
 * All of them can be hurt, fall and get up again (`play('hurt', dir)`, `play('fall')` … `stop('fall')`, `play('rise')`).
 */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { clamp01, lerp, smooth, TAU } from '@/core/math';
import type { HeroId } from '@/sim/types';
import { COARSE, HERO_SCALE } from '@/view/heroes';
import { FigureBuilder, M, ball, lathe, loft, plate, tube } from './builder';
import type { ChainDef } from './chain';
import { HeroFigure, NO_BOW, type FigInput, type HeroSpec, type WeaponDef } from './figure';
import { flint, flintBody } from './flint';
import { naal, naalBody } from './naal';
import { BRASS, ribbon } from './parts';
import { ease, ring, type Pose } from './pose';
import { heroes } from './specs';
import { tinn, tinnBody } from './tinn';

const bump = (a: number, b: number, c: number, d: number, x: number): number => smooth(a, b, x) * (1 - smooth(c, d, x));
/** Both throwers: `u` runs from one throw to the next; `fwd` = the arm is where it lets go, `wind` = drawn back. The last tenth of a second before the shot is the throw itself; if the shot is late the arm waits behind the head. */
function beat(i: FigInput): { t: number; T: number; u: number; fwd: number; wind: number } {
  const T = Math.max(0.20, i.shotPeriod), t = i.shotAge, sw = Math.min(0.10, T * 0.36), u = t / T, th = smooth(T - sw, T, t) * (1 - smooth(T + 0.03, T + 0.16, t)); return { t, T, u, fwd: u < 0.5 ? 1 - smooth(0.14, 0.36, u) : th, wind: u < 0.5 ? 0 : smooth(0.52, 0.74, u) * (1 - th) };
}
const sc = new THREE.Vector3();
/** performances made for a bow in the left hand: these three run and wait with theirs in the right */
const inLeft = (perf: HeroSpec['perf']): HeroSpec['perf'] => Object.fromEntries(Object.entries(perf).map(([k, v]) => [k, { ...v, run: (p: Pose, t: number, f: HeroFigure) => { p.lb = 1; p.bw = 0; v.run(p, t, f); } }]));
/** the thing in the hand is gone from the throw until the next one is fetched */
function inHand(f: HeroFigure, dt: number, size = 1): void { const S = f.st, w = S.want ?? 1; S.have = w > 0 ? Math.min(1, (S.have ?? 1) + dt / 0.13) : 0; const r = f.rig, b = f.bi.bow, k = S.have > 0 ? Math.max(0.01, ease.back(S.have)) : 0; if (k) r.set(b, r.pos[b], r.quat[b], sc.setScalar(k * size)); else r.hide(b); S.want = 1; }

// ------------------------------------------------------------------ Flint: a handful of embers that float over his palm
const FW: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, -0.040, -0.045], fore: [0, 0, 0], root: [0, 0, 0.02], tip: [0, 0, 0.14] };
const flintNight: HeroSpec = {
  ...flint, weapon: FW, perf: inLeft(flint.perf), side: 0.30,
  build(b, d) {
    flintBody(b, d); const E = { bone: 'bow', mat: M.glow, ao: '' };
    // six coals, each a few hard planes, white where they are hottest, and the flame they have in common
    for (let k = 0; k < 6; k++) { const a = k * 2.4, r = k ? 0.050 : 0, s = k ? 0.026 + 0.008 * (k % 3) : 0.046, g = new THREE.IcosahedronGeometry(s, 0); b.add(g, { ...E, at: [Math.sin(a) * r, Math.cos(a) * r * 0.9 + (k % 2) * 0.014, 0.065 + 0.030 * Math.cos(a * 1.7)], rot: [a, a * 1.3, 0], glow: k ? 0.80 : 1, color: k ? (k % 2 ? '#ff7a22' : '#ff4f14') : '#ffe9a8' }); }
    b.add(tube([[0, 0, 0.05], [0.012, 0.055, 0.075], [-0.014, 0.120, 0.060], [0.006, 0.185, 0.045]], (t) => 0.050 * Math.sqrt(1 - t) * (0.75 + 0.5 * Math.sin(t * 3)) + 0.001, 6, 7), { ...E, glow: 0.85, color: (_p, _u, v) => (v < 0.35 ? '#ffd257' : v < 0.7 ? '#ff8a24' : '#ff4f14') }); for (const s of [1, -1]) b.add(tube([[s * 0.030, 0.0, 0.065], [s * 0.060, 0.045, 0.060], [s * 0.048, 0.105, 0.045]], (t) => 0.026 * Math.sqrt(1 - t) + 0.001, 5, 5), { ...E, glow: 0.8, color: '#ff7a22', fine: true });
  },
  attack(p, i, ar, f) {
    const { t, u, fwd, wind } = beat(i), st = bump(0.34, 0.45, 0.54, 0.68, u), late = u > 1.6 ? 1 : 0, W = Math.max(wind, late), F = late ? 0 : fwd, th = smooth(0, 0.14, t) * (u < 0.5 ? 1 : 0); f.st.want = u > 0.36 ? 1 : 0;
    p.uy = ar; p.up = 0.02; p.rn = 1; p.lb = 0; p.dr = p.ar = 0; p.er = 0.65; p.el = 0.35;
    // gathered at the belt → through the flame of his own hair, which wakes them → behind the ear → away, fingers spread
    let x = -0.62, y = -0.40, z = 0.30, pit = -0.9; const to = (a: number, b: number, c: number, q: number, w: number): void => { x = lerp(x, a, w); y = lerp(y, b, w); z = lerp(z, c, w); pit = lerp(pit, q, w); };
    to(-0.74, 0.86, 0.02, -1.35, st); to(-0.70, 0.62, -0.62, -2.25, W); to(lerp(-0.22, 0.30, th), lerp(0.52, -0.50, th), lerp(1.0, 0.78, th), lerp(-0.6, 0.7, th), F); p.bx = x; p.by = y; p.bz = z; p.bp = pit; p.bw = 0; p.br = 0; p.gr = lerp(-0.55, -1, F) + 0.35 * W; p.wr = -0.35 * F + 0.2 * W; p.gl = -0.3 * W;
    const tw = -0.78 * W + 0.62 * F - 0.15 * st; p.cy = ar + tw; p.ny = ar - tw * 0.15; p.hyw += tw * 0.30; p.cp += 0.06 - 0.24 * W + 0.40 * F; p.np = 0.04 + 0.10 * W - 0.18 * F; p.cr += 0.10 * W; p.nr = 0.10 * st - 0.08 * F;
    p.lx = lerp(lerp(0.55, 0.22, W), 0.80, F); p.ly = lerp(lerp(-0.50, 0.24, W), -0.25, F); p.lz = lerp(lerp(0.35, 0.96, W), -0.45, F); const g = 1 - f.mv; p.flz += (0.04 + 0.17 * F) * g; p.frz -= (0.05 + 0.12 * F + 0.06 * W) * g; p.frp += 0.5 * F * g; p.fly += 0.10 * bump(0.80, 0.90, 0.94, 1.0, u) * g; p.hz += (0.06 * F - 0.05 * W) * g; p.hy -= 0.035 * F + 0.02 * W; p.lift += 0.05 * F * (1 - th);
    if (st > 0.5) f.st.burn = Math.max(f.st.burn ?? 0, 0.55); f.glow = Math.max(f.glow, 0.9 + 0.5 * W); if (t < 0.05) f.st.burn = Math.max(f.st.burn ?? 0, 0.9); f.want = F > 0.4 ? 'shout' : st > 0.4 ? 'effort' : W > 0.4 ? 'smirk' : 'determined'; if ((f.st.age ?? 9) > t) f.kick(1.1); f.st.age = t;
  },
  early(f, dt) { inHand(f, dt, 1.3); },
  idle(p, t, f) {
    // bounces on his toes and lets the embers dance over his palm, now and then tosses them up and catches them
    const bo = Math.abs(Math.sin(f.t * 3.3)); p.hy += 0.012 * bo - 0.008; p.cp += 0.03; p.np -= 0.04 * bo; p.nr += Math.sin(f.t * 1.65) * 0.07; p.lb = 0; p.lx = 0.60; p.ly = -0.78; p.lz = 0.10; p.rn = 1; p.bx = -0.66; p.by = -0.46 + 0.03 * bo; p.bz = 0.52; p.bp = -1.15; p.bw = 0.2; p.br = 0; p.gr = -0.62; p.bp = -0.55; f.want = 'smirk';
    const c = (t % 3.4) - 1.6, h = c > 0 && c < 0.72 ? c / 0.72 : -1, dip = bump(-0.22, -0.05, 0, 0.08, c) + bump(0.70, 0.76, 0.80, 1.0, c); p.by -= 0.16 * dip; p.hy -= 0.02 * dip; if (h >= 0) { p.rn = 0; p.rx = p.bx; p.ry = p.by + 0.05; p.rz = p.bz; p.gr = -0.8; p.by += 4 * h * (1 - h) * 1.35; p.bp -= h * TAU; p.np -= 0.30 * 4 * h * (1 - h); f.gaze = [-0.5, 1]; f.want = 'joy'; }
  },
  carry(p) { const w = Math.cos(p.g0 * TAU); p.lb = 0; p.rn = 1; p.lx = 0.72; p.ly = -0.34; p.lz = -0.10 - w * 0.55; p.bx = -0.84; p.by = 0.18 + Math.abs(w) * 0.08; p.bz = 0.10 + w * 0.12; p.bp = -0.9; p.bw = 0; p.br = 0; p.er = 0.6; p.el = 0.5; p.gr = -0.55; },
  dash(p) { p.lb = 0; p.rn = 1; p.bx = -0.66; p.by = -0.10; p.bz = -0.80; p.bw = Math.PI; p.bp = -0.2; p.lx = 0.66; p.ly = -0.10; p.lz = -0.80; },
  offhand(p, f) { p.lb = 1; const up = f.perf?.name === 'cheer' || f.perf?.name === 'victory'; p.bp = up ? -1.45 : -0.4; p.bw = up ? 0 : 0.3; p.br = 0; },
};

// ------------------------------------------------------------------ Nål: a shuttle of light, with the thread it draws after it
const NW: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, 0, 0], fore: [0, 0, 0], root: [0, 0, 0.06], tip: [0, 0, 0.40] };
/** bones hang at (0, 1, 0) at rest, like the weapon itself */
const YARN: ChainDef[] = [{ name: 'yarn', parent: 'bow', pts: [[0, 1, -0.28], [0.010, 0.985, -0.42], [0.020, 0.965, -0.57], [0.025, 0.945, -0.72], [0.030, 0.925, -0.88]], hz: 1.5, damp: 0.26, lag: 0.075, max: 2.4, hang: 0.65, wave: 0.10, soft: 0.86 }];
const naalNight: HeroSpec = {
  ...naal, weapon: NW, perf: inLeft(naal.perf), side: 0.30, chains: [...(naal.chains ?? []), ...YARN],
  build(b, d) {
    naalBody(b, d); const S = { bone: 'bow', ao: '' }, hull = (w: number, h: number, L: number, y: number): THREE.BufferGeometry => loft([{ y: -L, w: 0 }, { y: -L * 0.80, w: w * 0.34, f: h * 0.40, e: 1.5 }, { y: -L * 0.36, w: w * 0.88, f: h * 0.95, e: 1.6 }, { y: 0, w, f: h, e: 1.7 }, { y: L * 0.36, w: w * 0.88, f: h * 0.95, e: 1.6 }, { y: L * 0.80, w: w * 0.34, f: h * 0.40, e: 1.5 }, { y: L, w: 0 }], { seg: 8, sub: 1 }).rotateX(Math.PI / 2).translate(0, y, 0.06);
    // a slender boat of silver with a window in its side; what lies in the window is the thread, and the thread is light
    b.add(hull(0.030, 0.056, 0.335, 0), { ...S, mat: M.steel, color: (p) => (Math.abs(p.z - 0.06) > 0.245 ? '#ffd873' : '#eee6fb') }); b.add(hull(0.034, 0.034, 0.170, 0), { ...S, mat: M.glow, glow: 0.95, color: '#ff9fd2' }); b.add(hull(0.038, 0.014, 0.125, 0), { ...S, mat: M.glow, glow: 1.1, color: '#fff3fb', fine: true });
    for (const z of [-0.135, 0.255]) b.add(lathe([[0.030, -0.012], [0.048, 0, 0], [0.030, 0.012]], 8).scale(0.72, 1, 1.05).rotateX(Math.PI / 2), { ...S, at: [0, 0, z], mat: M.brass, color: BRASS }); b.add(new THREE.TorusGeometry(0.020, 0.008, 4, 8).rotateY(Math.PI / 2), { ...S, at: [0, 0, -0.285], mat: M.brass, color: BRASS });
    ribbon(b, 'yarn', 4, YARN[0].pts, (t) => 0.013 * (1 - t * 0.6), { mat: M.glow, glow: 0.9, color: '#ff9fd2', ao: '', nv: 11, thick: 0.016, side: [1, 0, 0] });
  },
  attack(p, i, ar, f) {
    const { t, u, fwd, wind } = beat(i), late = u > 1.6 ? 1 : 0, W = Math.max(wind, late), F = late ? 0 : fwd, pull = bump(0.18, 0.34, 0.44, 0.62, u), twirl = clamp01((u - 0.40) / 0.26); f.st.want = u > 0.38 ? 1 : 0;
    p.uy = ar; p.up = 0.02; p.rn = 1; p.lb = 0; p.dr = p.ar = 0; p.er = 0.75; p.el = 0.4;
    // a flick from behind the ear, the whole body after it; then the thread is hauled in and the shuttle turns once in her fingers
    let x = -0.62, y = -0.10, z = 0.40, pit = -0.15; const to = (a: number, b: number, c: number, q: number, w: number): void => { x = lerp(x, a, w); y = lerp(y, b, w); z = lerp(z, c, w); pit = lerp(pit, q, w); };
    to(-0.74, -0.18, -0.30, 0.25, pull); to(-0.66, 0.52, -0.40, -0.06, W); to(-0.04, 0.10, 1.08, 0.02, F); p.bx = x; p.by = y; p.bz = z; p.bp = pit - (u > 0.4 && u < 0.7 ? ease.io(twirl) * TAU : 0); p.bw = 0.05; p.br = 0;
    const tw = -0.72 * W + 0.74 * F - 0.55 * pull; p.cy = ar + tw; p.ny = ar - tw * 0.10; p.hyw += tw * 0.28; p.cp += 0.03 - 0.12 * W + 0.30 * F - 0.12 * pull; p.np = 0.03 - 0.10 * F; p.nr = 0.12 * W - 0.05 * F; p.cr += 0.06 * W;
    p.lx = lerp(lerp(lerp(0.45, 0.05, pull), 0.18, W), 0.80, F); p.ly = lerp(lerp(lerp(-0.20, -0.05, pull), 0.16, W), 0.30, F); p.lz = lerp(lerp(lerp(0.55, 0.85, pull), 1.0, W), -0.62, F); const g = 1 - f.mv; p.flz += (0.03 + 0.18 * F) * g; p.frz -= (0.04 + 0.16 * F) * g; p.frp += 0.6 * F * g; p.hz += (0.08 * F - 0.04 * W - 0.05 * pull) * g; p.hy -= 0.045 * F + 0.012 * W;
    if (pull > 0.2) f.st.spinV = Math.max(f.st.spinV ?? 0, 15 * pull); if (t < 0.06) f.st.spinV = -13; f.want = W > 0.5 ? 'cool' : F > 0.4 ? 'determined' : 'focused'; if (W > 0.75 && i.shotPeriod > 0.55) f.wink = 1; if ((f.st.age ?? 9) > t) f.kick(-0.9); f.st.age = t;
  },
  early(f, dt) { inHand(f, dt, 1.08); naal.early!(f, dt); },
  late(f) { if ((f.st.have ?? 1) > 0) return; for (let k = 0; k < 4; k++) f.rig.hide(f.rig.index('yarn' + k)); },
  idle(p, t, f) {
    // the shuttle floats over her hand and turns, drawing its thread in a slow figure of eight; once in a while she catches it, looks along it, or winks
    const s = Math.sin(f.t * 0.9), c = t % 9, k = bump(3.4, 3.8, 5.0, 5.5, c), l = bump(7.2, 7.5, 8.4, 8.7, c); p.hr -= s * 0.02; p.hyw += s * 0.10; p.lb = 0; p.lx = 0.55; p.ly = -0.62; p.lz = 0.30 + s * 0.02; p.el = 0.3; p.er = 0.45; p.nr += 0.05; p.cr -= 0.03; f.want = 'cool'; f.glow = Math.max(f.glow, 0.9);
    p.rn = k; p.rx = -0.50; p.ry = -0.20 + 0.03 * Math.sin(f.t * 1.7); p.rz = 0.68; p.wr = -0.5 * (1 - k); p.gr = -0.5 * (1 - k); p.bx = lerp(-0.50, -0.50, k); p.by = lerp(0.06 + 0.05 * Math.sin(f.t * 1.7), 0.30, k); p.bz = lerp(0.72, 0.74, k); p.bp = lerp(-0.25 + 0.20 * Math.sin(f.t * 1.1), -1.20, k); p.bw = lerp(f.t * 1.6 % TAU, 0, k); p.br = 0.10 * s;
    if (k > 0) { p.ny += 0.10 * k; p.np -= 0.12 * k; f.gaze = [-0.4, 0.8]; } if (l > 0.5) { f.want = 'happy'; f.wink = 1; } p.lx = lerp(p.lx, 0.30, l); p.ly = lerp(p.ly, 0.35, l); p.lz = lerp(p.lz, 0.82, l); p.gl = -0.3 * l;
  },
  carry(p) { const w = Math.cos(p.g0 * TAU); p.lb = 0; p.rn = 1; p.lx = 0.72; p.ly = -0.60; p.lz = 0.06 - w * 0.22; p.bx = -0.76; p.by = -0.42 + 0.02 * w; p.bz = 0.16 + w * 0.10; p.bw = 0.10; p.bp = -0.10 - 0.04 * w; p.br = 0; p.er = 0.55; p.hyw *= 0.4; },
  dash(p) { p.lb = 0; p.rn = 1; p.cp = 0.80; p.bx = -0.12; p.by = 0.02; p.bz = 1.0; p.bw = 0; p.bp = 0; p.lx = 0.60; p.ly = -0.05; p.lz = -0.85; },
  offhand(p, f) { p.lb = 1; const up = f.perf?.name === 'cheer' || f.perf?.name === 'victory'; p.bp = up ? -1.35 : 1.30; p.bw = up ? -0.2 : 0; p.br = 0; },
};

// ------------------------------------------------------------------ Tinn: a hand ballista that is mostly bell
const TW: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, -0.052, -0.115], fore: [0, -0.036, 0.215], root: [0, 0, 0.30], tip: [0, 0, 0.79] };
const tinnNight: HeroSpec = {
  ...tinn, weapon: TW, perf: inLeft(tinn.perf), side: 0.55,
  build(b, d) {
    tinnBody(b, d); const X = { bone: 'bow', ao: '' }, W = '#f2f6ff', B = '#3f76dc', G = '#f2bd48', along = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(Math.PI / 2).rotateZ(Math.PI);
    // a white stock with a blue grip, straight out of the armoury of the sky guard
    b.add(along(loft([{ y: -0.330, w: 0.025, f: 0.030, b: 0.088, z: -0.020, e: 3 }, { y: -0.200, w: 0.027, f: 0.032, b: 0.052, z: -0.012, e: 3 }, { y: -0.090, w: 0.026, f: 0.030, b: 0.036, e: 3 }, { y: 0.050, w: 0.034, f: 0.026, b: 0.040, e: 3 }, { y: 0.400, w: 0.030, f: 0.016, b: 0.032, e: 3 }], { seg: 8, sub: 1, top: true, bot: true })), { ...X, mat: M.enamel, color: (p) => (p.y > 0.20 || p.y < -0.30 ? B : W) }); b.add(along(loft([{ y: -0.345, w: 0.029, f: 0.036, b: 0.096, z: -0.020, e: 3 }, { y: -0.318, w: 0.030, f: 0.036, b: 0.095, z: -0.020, e: 3 }], { seg: 8, sub: 1, top: true, bot: true })), { ...X, mat: M.brass, color: G });
    // barrel and bell, with the charge already glowing at the bottom of it
    b.add(lathe([[0.030, -0.060], [0.038, -0.050, 0], [0.033, 0.300, 0.004], [0.036, 0.520, 0.01], [0.054, 0.660, 0.02], [0.108, 0.780, 0.006], [0.110, 0.798, 0.004], [0.092, 0.794, 0], [0.040, 0.660, 0], [0, 0.640]], 12).rotateX(Math.PI / 2), { ...X, at: [0, 0.030, 0], mat: M.steel, color: '#dfe8fb' }); b.add(lathe([[0.104, 0.776], [0.118, 0.790, 0], [0.104, 0.806]], 12).rotateX(Math.PI / 2), { ...X, at: [0, 0.030, 0], mat: M.brass, color: G }); b.add(lathe([[0.060, 0.712], [0, 0.700]], 9).rotateX(Math.PI / 2), { ...X, at: [0, 0.030, 0], mat: M.glow, glow: 1, color: '#8fe6ff' });
    for (const z of [0.10, 0.345, 0.545]) b.add(lathe([[0.034, -0.014], [0.046, 0, 0], [0.034, 0.014]], 9).rotateX(Math.PI / 2), { ...X, at: [0, 0.030, z], mat: M.brass, color: G });
    // two short arms like wings, drawn by a string of light; a window where the bolt of hail is made
    for (const s of [1, -1]) { b.add(plate([[0, -0.036], [0.150, 0.000], [0.330, -0.130], [0.262, 0.016], [0.150, 0.074], [0, 0.050]].map(([x, y]) => [x * s, y] as [number, number]), 0.022, 0.005).rotateX(-Math.PI / 2), { ...X, at: [s * 0.026, 0.018, 0.330], mat: M.steel, color: W }); b.add(plate([[0.022, -0.014], [0.145, 0.018], [0.262, -0.058], [0.146, 0.050], [0.022, 0.026]].map(([x, y]) => [x * s, y] as [number, number]), 0.030, 0).rotateX(-Math.PI / 2), { ...X, at: [s * 0.026, 0.018, 0.330], mat: M.enamel, color: B, fine: true }); b.add(tube([[s * 0.346, 0.018, 0.452], [s * 0.030, 0.034, 0.080]], 0.0065, 4, 1), { ...X, mat: M.glow, glow: 1, color: '#8fe6ff' }); }
    b.add(ball(0.030, 6, 0.9, 1.9), { ...X, at: [0, 0.060, 0.020], mat: M.glow, glow: 0.95, color: '#8fe6ff' }); b.add(new THREE.TorusGeometry(0.030, 0.007, 4, 8, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), { ...X, at: [0, -0.036, -0.060], mat: M.brass, color: G });
    b.add(tube([[0, -0.044, 0.375], [0.012, -0.130, 0.220], [0.014, -0.165, 0.030], [0.008, -0.130, -0.170], [0, -0.062, -0.255]], 0.017, 5, 9, 0.45, [1, 0, 0]), { ...X, mat: M.cloth, tint: true });
  },
  attack(p, i, ar, f) {
    // fires from the shoulder and is pushed back by it; then the lever, twice, if there is time; and up again
    const T = Math.max(0.25, i.shotPeriod), t = i.shotAge, u = t / T, rec = t < 0.55 ? ring(t, 2.3, 7.5) * smooth(0, 0.02, t) : 0, load = T > 0.75 && u < 1.2 ? bump(0.28, 0.40, 0.72, 0.86, u) : 0, dip = load ? 0 : bump(0.30, 0.45, 0.55, 0.75, u) * 0.5, rod_ = load * (0.5 - 0.5 * Math.cos(clamp01((u - 0.40) / 0.32) * TAU * 2));
    p.uy = ar; p.up = 0.02; p.dr = p.ar = 0; p.lb = 1; p.er = 0.55; p.el = 0.25; const R = Math.max(0, rec); p.cy = ar - 0.42 + 0.24 * load; p.ny = ar - 0.02 - 0.25 * load; p.np = 0.07 - rec * 0.10 + 0.24 * load + 0.1 * dip; p.nr = -0.14 * (1 - load); p.cp += 0.10 - rec * 0.34 + 0.05 * load; p.hyw -= 0.10;
    p.bx = lerp(-0.30, 0.10, load); p.by = lerp(-0.06 - 0.22 * dip, -0.44, load) + rec * 0.12; p.bz = lerp(0.52, 0.62, load) - R * 0.34; p.bp = lerp(0.02 + 0.5 * dip, -1.18, load) - R * 0.62; p.bw = lerp(0, 0.25, load); p.br = lerp(0, 0.1, load) + R * 0.08;
    p.rn = 1 - load; p.rx = lerp(-0.45, -0.10, load); p.ry = lerp(-0.3, 0.62 - 0.40 * rod_, load); p.rz = 0.78; p.er = lerp(p.er, 0.85, load); const g = 1 - f.mv; p.flz += 0.13 * g; p.frz -= 0.13 * g; p.hz -= R * 0.07; p.hy -= 0.025 + 0.02 * load; f.want = t < 0.18 ? 'shout' : load > 0.4 ? 'effort' : 'determined'; if ((f.st.age ?? 9) > t) { f.kick(-2.0); f.st.hat = 1.35; } f.st.age = t;
  },
  idle(p, t, f) {
    // shoulders arms, more or less; pushes the hair out of his eyes, or salutes, with the hand that is free
    p.hy -= 0.008; p.hr += 0.045; p.cr -= 0.05; p.cp -= 0.06; p.np += 0.02; p.frz += 0.05; p.rn = 1; p.bx = -0.74; p.by = -0.62; p.bz = 0.34; p.bp = -1.42 + 0.02 * Math.sin(f.t * 1.9); p.bw = 0.25; p.br = 0.2; p.er = 0.15; p.lb = 0; p.lx = 0.56; p.ly = -0.90; p.lz = 0.08; p.dr = p.ar = 0;
    const c = t % 11, tw = bump(3.2, 3.5, 4.6, 5.0, c); if (tw > 0) { const s = ring(Math.max(0, c - 3.6), 2, 4) * 0.05; p.lx = lerp(p.lx, 0.30, tw); p.ly = lerp(p.ly, 1.16 + s, tw); p.lz = lerp(p.lz, 0.62, tw); p.el = tw; p.np -= 0.12 * tw; if (f.idleT > 0 && c > 3.5 && c < 3.6) f.st.hat = 0.9; f.gaze = [0, 0.9]; }
    const sal = bump(8.1, 8.3, 9.5, 9.8, c); if (sal > 0) { p.lx = lerp(p.lx, 0.66, sal); p.ly = lerp(p.ly, 0.92, sal); p.lz = lerp(p.lz, 0.55, sal); p.el = lerp(p.el, 1, sal); p.hy += 0.018 * sal; p.cp -= 0.06 * sal; p.ny *= 1 - sal; if (sal > 0.5) f.want = 'proud'; if (c > 8.28 && c < 8.31) f.kick(0.4); }
  },
  carry(p) { const w = Math.cos(p.g0 * TAU); p.lb = 1; p.rn = 1; p.bx = -0.16 - w * 0.06; p.by = -0.52 + Math.abs(w) * 0.05; p.bz = 0.66; p.bp = -0.62 - w * 0.06; p.bw = 0.85; p.br = -0.1; p.dr = p.ar = 0; },
  dash(p) { p.lb = 1; p.rn = 1; p.cp = 0.75; p.bx = -0.18; p.by = -0.20; p.bz = 0.62; p.bp = 0.02; p.bw = 0.05; p.br = 0; },
  offhand(p, f) { p.lb = 1; const up = f.perf?.name === 'cheer' || f.perf?.name === 'victory'; p.bp = up ? -1.30 : -1.42; p.bw = up ? -0.25 : -0.2; p.br = 0; if (!up) { p.bx = 0.66; p.by = -0.66; p.bz = 0.36; } },
};
/** the figures of the second game */
export const swarmHeroes: Record<HeroId, HeroSpec> = { ...heroes, flint: flintNight, naal: naalNight, tinn: tinnNight };
export const makeSwarmHero = (hero: HeroId, color: THREE.ColorRepresentation): HeroFigure => new HeroFigure(swarmHeroes[hero], color, { key: '+night' + detail.name, low: true, coarse: COARSE[detail.name] ?? 1, scale: HERO_SCALE });
