/** A living figurine: geometry + bones + cloth + the shared humanoid animator. Heroes are data (`HeroSpec`) plus a few performances. */
import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, wrapAngle, TAU } from '@/core/math';
import { LAYER, U } from '@/render/shared';
import { FigureBuilder } from './builder';
import { ClothMesh, type Ball, type SheetDef } from './cloth';
import { figUniforms, figureDepth, figureMaterial, type FigUniforms } from './material';
import { Flames } from './flame';
import { LOD } from './sdf';
import { BoneTexture, Rig, Spring, type BoneDef, type FrameDelta } from './rig';
import { Pose, ease, env, ring, track } from './pose';

export interface Dims {
  hipY: number; hipW: number; legU: number; legL: number; ankleY: number; waistY: number; neckY: number; shoulderY: number; shoulderW: number; armU: number; armL: number /* elbow → palm */; eyeY: number; headY: number; headR: number;
}
export interface WeaponDef {
  kind: 'bow' | 'crossbow';
  /** limb tips at rest in weapon space */
  tipU: [number, number, number]; tipL: [number, number, number]; limbAt: number /* pivot distance from the grip */; limbZ?: number;
  /** where the free hand fetches the next arrow (upper frame, arm lengths) */ reach?: [number, number, number];
  brace: number; draw: number; bend: number /* limb rotation at full draw */;
  /** trigger hand / fore hand positions (crossbow) */
  trigger?: [number, number, number]; fore?: [number, number, number];
}
export interface Style {
  /** run: distance per cycle, stride (planted travel), foot lift, bounce, forward lean, feet width factor */
  cycle: number; stride: number; lift: number; bounce: number; lean: number; width: number; sway: number;
  stance: number /* idle feet half width */; limp?: number;
}
export type PerfName = 'q' | 'r' | 'cheer' | 'build' | 'hit' | 'fidget';
export interface HeroSpec {
  id: string; name: string; dims: Dims; weapon: WeaponDef; style: Style;
  bones: BoneDef[]; build(b: FigureBuilder, d: Dims): void;
  sheets?(d: Dims): SheetDef[]; balls?(r: Rig, d: Dims): Ball[]; springs?(r: Rig): Spring[];
  /** Personality: called on top of the generic breathing pose. t = seconds idle */
  idle(p: Pose, t: number, f: HeroFigure): void;
  carry(p: Pose, t: number, f: HeroFigure): void /* arms & weapon while running without a target */;
  perf: Partial<Record<PerfName, { dur: number; run(p: Pose, t: number, f: HeroFigure): void; in?: number; out?: number }>>;
  /** after the core bones are solved, before springs run: extra rigid bones */
  early?(f: HeroFigure, dt: number): void;
  /** living flames, placed in `late` through f.flames */ flames?: number;
  /** after springs: effects that need final positions */
  late?(f: HeroFigure, dt: number): void;
}
export interface FigInput {
  dir: number; aim: number; moving: number; dist: number; hasTarget: boolean; shotAge: number; shotPeriod: number;
  steady: boolean; dash: number /* 0..1 */; pouring: boolean; down: boolean; revive: number; hp: number; shield: number; night: number; ult: number; qReady: number;
  /** ground height at figure-world xz relative to the root, or null on a pedestal */
  ground: ((x: number, z: number) => number) | null;
}
export const idleInput = (): FigInput => ({ dir: 0, aim: 0, moving: 0, dist: 0, hasTarget: false, shotAge: 99, shotPeriod: 0.8, steady: false, dash: 0, pouring: false, down: false, revive: 0, hp: 1, shield: 0, night: 0, ult: 0, qReady: 1, ground: null });

export const COMMON = (d: Dims, w: WeaponDef): BoneDef[] => {
  const s = d.shoulderW, h = d.hipW, sy = d.shoulderY, bo: [number, number, number] = [0, 1, 0];
  const lim = (sg: number): [number, number, number] => (w.kind === 'bow' ? [bo[0], bo[1] + sg * w.limbAt, w.limbZ ?? 0] : [bo[0] + sg * w.limbAt, bo[1] + w.tipU[1], w.limbZ ?? 0]);
  return [
    { name: 'fig', at: [0, 0, 0] }, { name: 'hips', parent: 'fig', at: [0, d.hipY, 0] }, { name: 'chest', parent: 'hips', at: [0, d.waistY, 0] }, { name: 'head', parent: 'chest', at: [0, d.neckY, 0] }, { name: 'eyes', parent: 'head', at: [0, d.neckY + d.eyeY, 0] },
    { name: 'armUL', parent: 'chest', at: [s, sy, 0] }, { name: 'armLL', parent: 'armUL', at: [s, sy - d.armU, 0] }, { name: 'handL', parent: 'armLL', at: [s, sy - d.armU - d.armL, 0] },
    { name: 'armUR', parent: 'chest', at: [-s, sy, 0] }, { name: 'armLR', parent: 'armUR', at: [-s, sy - d.armU, 0] }, { name: 'handR', parent: 'armLR', at: [-s, sy - d.armU - d.armL, 0] },
    { name: 'legUL', parent: 'hips', at: [h, d.ankleY + d.legL + d.legU, 0] }, { name: 'legLL', parent: 'legUL', at: [h, d.ankleY + d.legL, 0] }, { name: 'footL', parent: 'legLL', at: [h, d.ankleY, 0] },
    { name: 'legUR', parent: 'hips', at: [-h, d.ankleY + d.legL + d.legU, 0] }, { name: 'legLR', parent: 'legUR', at: [-h, d.ankleY + d.legL, 0] }, { name: 'footR', parent: 'legLR', at: [-h, d.ankleY, 0] },
    { name: 'bow', parent: 'fig', at: bo }, { name: 'limbU', parent: 'bow', at: lim(1) }, { name: 'limbL', parent: 'bow', at: lim(-1) }, { name: 'strU', parent: 'bow', at: bo }, { name: 'strL', parent: 'bow', at: bo }, { name: 'arrow', parent: 'bow', at: bo },
    { name: 'base', parent: 'fig', at: [0, 0, 0] }, { name: 'purse', parent: 'fig', at: [0, 0, 0] }, { name: 'coin0', parent: 'fig', at: [0, 0, 0] }, { name: 'coin1', parent: 'fig', at: [0, 0, 0] }, { name: 'coin2', parent: 'fig', at: [0, 0, 0] }, { name: 'hammer', parent: 'fig', at: [0, 0, 0] },
  ];
};
/** Bone names every hero has. */
export type CoreBone = 'fig' | 'hips' | 'chest' | 'head' | 'eyes' | 'armUL' | 'armLL' | 'handL' | 'armUR' | 'armLR' | 'handR' | 'legUL' | 'legLL' | 'footL' | 'legUR' | 'legLR' | 'footR' | 'bow' | 'limbU' | 'limbL' | 'strU' | 'strL' | 'arrow' | 'base' | 'purse' | 'coin0' | 'coin1' | 'coin2' | 'hammer';

const X = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const a = X(), b = X(), c = X(), pole = X(), endL = X(), endR = X(), tU = X(), tL = X(), nk = X(), sh = X(), q = new THREE.Quaternion(), qu = new THREE.Quaternion(), qb = new THREE.Quaternion(), e = new THREE.Euler(), sc = X(), inv = new THREE.Matrix4(), old = new THREE.Matrix4(), down = X(), wind = X(), I = new THREE.Quaternion();
const qE = (out: THREE.Quaternion, p: number, y: number, r: number): THREE.Quaternion => out.setFromEuler(e.set(p, y, r, 'YXZ'));

const DEF_REACH: [number, number, number] = [-0.62, -0.92, -0.38];
interface Cached { rig: BoneDef[]; geo: THREE.BufferGeometry; low: THREE.BufferGeometry | null; make(): THREE.BufferGeometry }
const cache = new Map<string, Cached>();

export class HeroFigure {
  readonly object = new THREE.Group();
  /** tilts & squashes the figure about its base */
  readonly pivot = new THREE.Group();
  readonly rig: Rig; readonly bones: BoneTexture; readonly uniforms: FigUniforms; readonly material: THREE.MeshPhysicalMaterial; readonly mesh: THREE.InstancedMesh; readonly cloth: ClothMesh | null; readonly clothMesh: THREE.InstancedMesh | null;
  readonly geometry: THREE.BufferGeometry; readonly springs: Spring[]; readonly bi: Record<CoreBone, number>; readonly d: Dims;
  readonly pose = new Pose(); private tmp = new Pose(); private aimP = new Pose(); private per = new Pose();
  /** clocks */
  t = Math.random() * 0; idleT = 0; phase = 0;
  mv = 0; aimW = 0; steadyW = 0; dashW = 0; pourW = 0; hipYaw = 0; private back = false; private yawInit = false; private lastAimRel = 0;
  /** squash spring */ sq = 1; private sqV = 0;
  private foot = [{ x: 0, z: 0, yaw: 0, t: 1, fx: 0, fz: 0, fy: 0 }, { x: 0, z: 0, yaw: 0, t: 1, fx: 0, fz: 0, fy: 0 }]; private feetLive = false;
  perf: { name: PerfName; t: number; dur: number } | null = null; private hitT = 9; private hitDir = 0;
  downT = -1; upT = 9; private toppleSide = 1; baseShow = 0;
  private prev = new THREE.Matrix4(); private hasPrev = false; readonly frame: FrameDelta = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), teleport: true };
  readonly rootVel = X(); private lastPos = X(); private blinkT = 2;
  /** step callback: world position of a foot plant */
  onStep: ((x: number, z: number, side: number, force: number) => void) | null = null; private wasStance = [true, true];
  ember = 0; glow = 1; flash = 0; soot = 0; /** strength of the edge light that lifts a hero off the ground (in exposed units) */ rim = 0;
  /** world-space points for effects, updated every frame (figure space) */
  readonly arrowTip = X(); readonly headTop = X();

  /** low-detail copy sharing the same bones (shadows, silhouettes, afterimages); null unless asked for */ readonly low: THREE.BufferGeometry | null; readonly lowMesh: THREE.InstancedMesh | null = null;
  /** world units per figure unit */ readonly size: number;
  readonly flames: Flames | null; /** runs after everything rigid is placed (charms) */ onRigid: ((f: HeroFigure, dt: number) => void) | null = null;
  constructor(readonly spec: HeroSpec, color: THREE.ColorRepresentation, extra: { bones?: BoneDef[]; build?(b: FigureBuilder, d: Dims): void; key?: string; low?: boolean; /** coarser modelling for figures seen from afar (1 = full) */ coarse?: number; /** size in the world; everything inside stays in figure units */ scale?: number } = {}) {
    const key = spec.id + (extra.key ?? ''); let k = cache.get(key);
    if (!k) { const defs = [...COMMON(spec.dims, spec.weapon), ...spec.bones, ...(extra.bones ?? [])]; const make = (all = true): FigureBuilder => { const fb = new FigureBuilder(new Rig(defs)); spec.build(fb, spec.dims); if (all) extra.build?.(fb, spec.dims); return fb; }; LOD.k = extra.coarse ?? 1; let fb: FigureBuilder; try { fb = make(); } finally { LOD.k = 1; } k = { rig: defs, geo: fb.build(), low: null, make: () => { LOD.k = 2.7; try { return make(false).build({ ao: false }); } finally { LOD.k = 1; } } }; k.geo.userData.byBone = fb.tris; cache.set(key, k); }
    if (extra.low && !k.low) k.low = k.make(); this.low = extra.low ? k.low : null;
    this.size = extra.scale ?? 1; this.object.scale.setScalar(this.size); this.d = spec.dims; this.geometry = k.geo; this.rig = new Rig(k.rig); this.bones = new BoneTexture(this.rig.n, 1); this.uniforms = figUniforms(this.bones); this.uniforms.uPlayer.value.set(color);
    this.bi = Object.fromEntries(this.rig.names.map((n, i) => [n, i])) as Record<CoreBone, number>;
    this.material = figureMaterial(this.uniforms); const depth = figureDepth(this.material);
    const mk = (g: THREE.BufferGeometry, side: THREE.Side): THREE.InstancedMesh => { const m = new THREE.InstancedMesh(g, this.material, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = depth; void side; return m; };
    this.mesh = mk(this.geometry, THREE.FrontSide); this.pivot.add(this.mesh);
    if (spec.sheets) { this.cloth = new ClothMesh(this.rig, spec.sheets(spec.dims), spec.balls?.(this.rig, spec.dims) ?? []); this.clothMesh = mk(this.cloth.geometry, THREE.FrontSide); this.pivot.add(this.clothMesh); } else { this.cloth = null; this.clothMesh = null; }
    if (this.low) { const m = mk(this.low, THREE.FrontSide); m.layers.set(LAYER.SHADOW); m.receiveShadow = false; this.mesh.castShadow = false; this.lowMesh = m; this.pivot.add(m); }
    this.flames = spec.flames ? new Flames(spec.flames) : null; if (this.flames) this.pivot.add(this.flames.mesh);
    this.springs = spec.springs?.(this.rig) ?? []; this.object.add(this.pivot); this.object.layers.set(LAYER.OPAQUE);
    this.blinkT = 1 + (spec.id.length % 3);
  }
  setColor(col: THREE.ColorRepresentation): void { this.uniforms.uPlayer.value.set(col); }
  play(name: PerfName, dir = 0): void {
    if (name === 'hit') { this.hitT = 0; this.hitDir = dir; this.flash = 1; this.kick(-1.2); if (this.perf && this.perf.name !== 'fidget') return; }
    const s = this.spec.perf[name] ?? GENERIC[name]; if (!s) return; if (this.perf && (this.perf.name === 'q' || this.perf.name === 'r') && name !== 'q' && name !== 'r') return; this.perf = { name, t: 0, dur: s.dur };
  }
  kick(v: number): void { this.sqV += v; }
  get rootY(): number { return this.object.position.y; }

  update(dt: number, i: FigInput): void {
    dt = Math.min(dt, 0.06); this.t += dt; const s = this.spec.style, D = this.d, k = this.pose;
    // ---- state weights
    this.mv = damp(this.mv, i.down ? 0 : i.moving, 13, dt); const mv = this.mv;
    const wantAim = !i.down && !i.pouring && (i.hasTarget || i.shotAge < Math.min(0.5, i.shotPeriod)); this.aimW = damp(this.aimW, wantAim ? 1 : 0, wantAim ? 16 : 4.5, dt); if (i.shotAge < 0.05 && !i.down) this.aimW = Math.max(this.aimW, 0.9);
    this.steadyW = damp(this.steadyW, i.steady && !i.down ? 1 : 0, 7, dt); this.dashW = damp(this.dashW, i.dash > 0 ? 1 : 0, i.dash > 0 ? 30 : 9, dt); this.pourW = damp(this.pourW, i.pouring ? 1 : 0, 9, dt);
    this.idleT = mv > 0.15 || this.aimW > 0.4 || i.down || i.pouring ? 0 : this.idleT + dt; const aw = this.aimW;
    // ---- hips: face travel, compromise with the aim, back-pedal when shooting behind
    let hip = i.dir; const side = this.spec.weapon.kind === 'bow' ? 0.72 : 0.25;
    if (aw > 0.25 && !i.down) {
      if (mv > 0.2) { const dl = wrapAngle(i.aim - side * 0.7 - i.dir); if (Math.abs(dl) > (this.back ? 1.75 : 2.15)) this.back = true; else this.back = false; hip = this.back ? i.dir + Math.PI + wrapAngle(dl - Math.PI) * 0.45 : i.dir + dl * 0.42; } else { hip = i.aim - side; this.back = false; }
    } else this.back = false;
    if (this.dashW > 0.5) hip = i.dir;
    if (!this.yawInit) { this.hipYaw = hip; this.yawInit = true; }
    const turn = wrapAngle(hip - this.hipYaw), dy = turn * (1 - Math.exp(-(mv > 0.2 ? 15 : 9) * dt)); this.hipYaw = wrapAngle(this.hipYaw + dy); this.object.rotation.y = this.hipYaw; const yawRate = clamp(dy / Math.max(dt, 1e-3), -8, 8);
    const md = wrapAngle(i.dir - this.hipYaw), mx = Math.sin(md), mz = Math.cos(md); let ar = wrapAngle(i.aim - this.hipYaw); if (ar - this.lastAimRel > Math.PI) ar -= TAU; else if (this.lastAimRel - ar > Math.PI) ar += TAU; if (Math.abs(ar) > 3.4) ar = wrapAngle(ar); this.lastAimRel = ar;
    // ---- base: idle + run
    k.reset(); this.idlePose(k, i); if (mv > 0.01) { this.runPose(this.tmp.reset(), i, mx, mz, yawRate, dt); k.mix(this.tmp, smooth(0.05, 0.75, mv)); } else this.feet(k, i, dt, 1);
    if (mv > 0.01) this.feet(this.tmp, i, dt, 0);
    // ---- upper body aim
    if (aw > 0.01) { this.aimPose(this.aimP.copy(k), i, ar); k.mix(this.aimP, aw); }
    if (this.pourW > 0.01) { pourPose(this.aimP.copy(k), this.t); k.mix(this.aimP, this.pourW); }
    // ---- performances
    if (this.perf) { const p = this.perf, sp = this.spec.perf[p.name] ?? GENERIC[p.name]!; p.t += dt; if (p.t >= p.dur) this.perf = null; else { this.arNow = ar; sp.run(this.per.copy(k), p.t, this); k.mix(this.per, env(p.t, p.dur, sp.in ?? 0.08, sp.out ?? 0.2)); } }
    if (this.dashW > 0.01) { this.dashPose(this.per.copy(k), i); k.mix(this.per, this.dashW); }
    this.hitT += dt; if (this.hitT < 0.5) { const h = ring(this.hitT, 2.6, 8), r = wrapAngle(this.hitDir - this.hipYaw); k.cp += -h * 0.32 * Math.cos(r); k.cr += h * 0.32 * Math.sin(r); k.np += -h * 0.45 * Math.cos(r); k.nr += h * 0.4 * Math.sin(r); k.hy -= 0.03 * Math.abs(h); k.bl = Math.max(k.bl, this.hitT < 0.22 ? 1 : 0); }
    if (this.slopeF || this.slopeS) { const sl = 1 - 0.6 * this.dashW; k.cp += clamp(this.slopeF, -0.8, 0.8) * 0.34 * sl; k.hp += clamp(this.slopeF, -0.8, 0.8) * 0.12 * sl; k.cr += clamp(this.slopeS, -0.8, 0.8) * 0.22 * sl; k.hy -= Math.min(0.10, (Math.abs(this.slopeF) * 0.10 + Math.abs(this.slopeS) * 0.07)); }
    // blink
    this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.6 + 3 * Math.abs(Math.sin(this.t * 12.9898)); if (this.blinkT < 0.11 && !i.down) k.bl = Math.max(k.bl, Math.sin((this.blinkT / 0.11) * Math.PI));
    // ---- figurine topple
    this.topple(k, i, dt);
    // ---- squash spring
    this.sqV += (-(this.sq - 1) * 420 - this.sqV * 19) * dt; this.sq = clamp(this.sq + this.sqV * dt, 0.72, 1.3); const st = this.sq * (1 + this.dashW * 0.03), w = 1 / Math.sqrt(st);
    this.pivot.scale.set(w, st, w); this.pivot.position.y = k.lift;
    // ---- inertia frame
    this.object.updateWorldMatrix(true, true); const W = this.pivot.matrixWorld; inv.copy(W).invert(); if (this.hasPrev) { this.frame.m.multiplyMatrices(inv, this.prev); old.copy(this.frame.m); this.frame.q.setFromRotationMatrix(old); const tr = Math.hypot(old.elements[12], old.elements[13], old.elements[14]); this.frame.teleport = tr > 1.6; } else this.frame.teleport = true;
    this.prev.copy(W); this.hasPrev = true;
    down.set(0, -1, 0).transformDirection(inv); const uw = U.uWind.value, g = uw.z * (1.2 + uw.w * Math.sin(this.t * 1.3) * Math.sin(this.t * 0.37 + 2)); wind.set(uw.x, 0.1, uw.y).transformDirection(inv).multiplyScalar(g * 2.2);
    if (this.frame.teleport) { this.lastPos.copy(this.object.position); this.rootVel.set(0, 0, 0); } else { a.subVectors(this.object.position, this.lastPos).divideScalar(Math.max(dt, 1e-3)); this.rootVel.lerp(a, 1 - Math.exp(-9 * dt)); this.lastPos.copy(this.object.position); }
    this.solve(k, dt); this.spec.early?.(this, dt); this.onRigid?.(this, dt);
    for (const s2 of this.springs) s2.update(this.rig, dt, this.frame, wind); this.spec.late?.(this, dt); this.flames?.update();
    this.cloth?.update(dt, this.frame, down, wind); this.bones.put(this.rig, 0);
    this.flash = Math.max(0, this.flash - dt * 5); const f = this.uniforms.uFx.value; f.x = this.flash * this.flash; f.y = this.ember; f.z = this.glow; const f2 = this.uniforms.uFx2.value; f2.x = this.baseShow; f2.y = damp(f2.y, i.shield > 0 ? 1 : 0, 6, dt); f2.z = this.soot; f2.w = this.rim; void s; void D;
  }
  /** heads tip back a little: the audience sits above */ lookUp = 0.05;
  arNow = 0; /** scratch state for specs */ readonly st: Record<string, number> = {};

  // ---- clips -----------------------------------------------------------------------------------------------------
  private idlePose(p: Pose, i: FigInput): void {
    const t = this.t, st = this.spec.style, br = Math.sin(t * 1.9), sw = Math.sin(t * 0.62);
    p.hx = sw * 0.022 * st.sway; p.hy = -0.012 + br * 0.004; p.hr = -sw * 0.035 * st.sway; p.cr = sw * 0.03 * st.sway; p.cp = 0.02 + br * 0.018; p.cy = Math.sin(t * 0.41) * 0.06; p.nr = -sw * 0.05; p.np = -br * 0.012;
    const lk = Math.sin(t * 0.33) * Math.sin(t * 0.71 + 1.3); p.ny = clamp(lk * 1.4, -0.6, 0.6) * 0.8; p.flw = 0.22; p.frw = -0.22; p.uy = p.cy;
    this.spec.idle(p, this.idleT, this); void i;
  }
  /** Idle feet stay where they are in the world until the body has turned or drifted too far; then they step. blend=0 just re-seeds them. */
  private feet(p: Pose, i: FigInput, dt: number, blend: number): void {
    const st = this.spec.style, D = this.d, sn = Math.sin(this.hipYaw), cs = Math.cos(this.hipYaw), ox = this.object.position.x / this.size, oz = this.object.position.z / this.size, stag = lerp(0.02, 0.09, this.aimW), wide = st.stance - D.hipW + this.steadyW * 0.05;
    for (let s = 0; s < 2; s++) {
      const f = this.foot[s], sg = s ? -1 : 1, lx = sg * st.stance + sg * this.steadyW * 0.05, lz = sg * stag, wx = ox + lx * cs + lz * sn, wz = oz - lx * sn + lz * cs;
      if (!this.feetLive || !blend || this.frame.teleport || i.down) { f.x = f.fx = wx; f.z = f.fz = wz; f.yaw = f.fy = this.hipYaw; f.t = 1; if (!blend) continue; }
      const err = Math.hypot(wx - f.x, wz - f.z) + Math.abs(wrapAngle(this.hipYaw - f.yaw)) * 0.16, o = this.foot[1 - s];
      if (f.t >= 1 && o.t >= 0.75 && err > 0.075) { f.t = 0; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; }
      let up = 0; if (f.t < 1) { f.t = Math.min(1, f.t + dt / 0.17); const u = ease.io(f.t); f.x = lerp(f.fx, wx, u); f.z = lerp(f.fz, wz, u); f.yaw = f.fy + wrapAngle(this.hipYaw - f.fy) * u; up = Math.sin(f.t * Math.PI) * 0.07; if (f.t >= 1) this.onStep?.(f.x * this.size, f.z * this.size, sg, 0.25); }
      const dx = f.x - ox, dz = f.z - oz, X0 = dx * cs - dz * sn - sg * D.hipW, Z0 = dx * sn + dz * cs, yw = clamp(wrapAngle(f.yaw - this.hipYaw), -0.9, 0.9) + sg * 0.25;
      if (s) { p.frx = X0; p.frz = Z0; p.fry = up; p.frp = up * 3; p.frw = yw; } else { p.flx = X0; p.flz = Z0; p.fly = up; p.flp = up * 3; p.flw = yw; }
    }
    this.feetLive = blend > 0; void wide;
  }
  private runPose(p: Pose, i: FigInput, mx: number, mz: number, yawRate: number, dt: number): void {
    const s = this.spec.style, sp = clamp(i.moving, 0.25, 1), L = s.cycle * lerp(0.55, 1, sp), S = s.stride * lerp(0.7, 1, sp), duty = S / L; this.phase = (this.phase + i.dist / this.size / L) % 1; void dt;
    const ph = this.phase, tw = Math.cos(ph * TAU), lim = s.limp ?? 0;
    for (let k = 0; k < 2; k++) {
      const sg = k ? -1 : 1, f = (ph + k * 0.5) % 1; let along: number, up = 0, pit = 0;
      if (f < duty) { const u = f / duty; along = S * (0.5 - u); pit = lerp(-0.28, 0, clamp01(u * 5)) + smooth(0.55, 1, u) * 0.75; up = smooth(0.7, 1, u) * 0.03; }
      else { const u = (f - duty) / (1 - duty), v = ease.io(u); along = S * lerp(-0.5, 0.5, v) + Math.sin(u * Math.PI) * 0.03; up = s.lift * (Math.sin(Math.PI * Math.pow(u, 0.72)) + 0.35 * Math.sin(TAU * u) * 0.5); if (k === 1 && lim) up *= 1 - lim; pit = lerp(0.9, -0.3, smooth(0, 0.95, u)) * (1 - 0.15 * u); }
      const st = f < duty; if (st && !this.wasStance[k] && this.mv > 0.4) { const sn = Math.sin(this.hipYaw), cs = Math.cos(this.hipYaw), lx = sg * this.d.hipW * s.width + mx * along, lz = mz * along; this.onStep?.(this.object.position.x + (lx * cs + lz * sn) * this.size, this.object.position.z + (lz * cs - lx * sn) * this.size, sg, sp); } this.wasStance[k] = st;
      const fx = mx * along + sg * this.d.hipW * (s.width - 1), fz = mz * along; if (k) { p.frx = fx; p.frz = fz; p.fry = up; p.frp = pit * mz; p.frw = clamp(Math.asin(clamp(mx, -1, 1)) * (mz < 0 ? -1 : 1), -0.7, 0.7) - 0.05; } else { p.flx = fx; p.flz = fz; p.fly = up; p.flp = pit * mz; p.flw = clamp(Math.asin(clamp(mx, -1, 1)) * (mz < 0 ? -1 : 1), -0.7, 0.7) + 0.05; }
    }
    // body rides the legs: lowest just after contact, floating in the air phase
    const bob = -Math.cos((ph - duty * 0.55) * 2 * TAU); p.hy = bob * s.bounce - 0.035 * sp + (lim ? -lim * 0.05 * Math.max(0, Math.cos((ph - 0.5) * TAU)) : 0); p.hx = -tw * 0.018 * s.sway; p.hr = tw * 0.06 * s.sway; p.hyw = tw * 0.16 * mz; p.hp = s.lean * 0.5 * mz;
    p.cp = s.lean * mz + 0.03 * bob; p.cr = -s.lean * mx * 0.8 - tw * 0.05 * s.sway - clamp(yawRate, -6, 6) * 0.045; p.cy = -tw * 0.24 * mz; p.np = -s.lean * 0.25 - 0.05 * bob; p.ny = clamp(yawRate * 0.06, -0.35, 0.35); p.nr = -clamp(yawRate, -6, 6) * 0.03 + tw * 0.03;
    p.uy = p.cy; p.g0 = ph; p.lz = -0.15 - tw * 0.55; p.ly = -0.72; p.lx = 0.42; p.rz = -0.15 + tw * 0.6; p.ry = -0.66 + Math.abs(tw) * 0.14; p.rx = -0.40; p.lb = 1; this.spec.carry(p, this.t, this);
  }
  /** Draw – hold – release, driven only by the age of the last shot so it can never drift from the sim. */
  private aimPose(p: Pose, i: FigInput, ar: number): void {
    const cross = this.spec.weapon.kind === 'crossbow', T = Math.max(0.16, i.shotPeriod), age = i.shotAge, u = clamp(age / T, 0, 1.4), sd = this.steadyW, idleish = age > T + 0.6 && !i.hasTarget ? 1 : 0;
    p.uy = ar; p.lb = 1; const rec = age < 0.4 ? ring(age, 3.2, 11) * smooth(0, 0.02, age) : 0;
    if (!cross) {
      const twist = 0.92; p.cy = ar - twist; p.cp += 0.03 + sd * 0.05; p.cr += 0.04; p.ny = ar - 0.10 - sd * 0.03; p.np = 0.04 + sd * 0.03; p.nr = 0.16 + sd * 0.05;
      const hold = 1 - idleish, reach = track([0, 0], [0.10, 0.16, 'out'], [0.34, 1], [0.46, 1])(u), nock = smooth(0.46, 0.62, u), dr = ease.io(smooth(0.60, 0.94, u)) * hold;
      p.dr = u < 0.10 ? ring(age, 9, 14) * -0.10 : dr; p.ar = u < 0.40 ? 0 : smooth(0.40, 0.46, u); p.rn = u < 0.02 ? 1 - u * 50 : nock;
      // release: hand flicks back past the ear, then a round arc down to the quiver at the right hip and up to the string
      const Q = this.spec.weapon.reach ?? DEF_REACH; p.rx = lerp(lerp(-0.42, -0.95, smooth(0, 0.12, u)), Q[0], reach); p.ry = lerp(0.10 + 0.22 * Math.sin(clamp01(u / 0.2) * Math.PI), Q[1], reach); p.rz = lerp(-0.45, Q[2], reach);
      const br = smooth(0.46, 0.60, u); p.rx = lerp(p.rx, -0.30, br); p.ry = lerp(p.ry, -0.1 + 0.3 * Math.sin(br * Math.PI), br); p.rz = lerp(p.rz, 0.45, br);
      const ext = lerp(1.02, 1.2, Math.max(p.dr, 0)); p.bx = -0.10; p.by = -0.02 - rec * 0.05 + (1 - smooth(0.4, 0.75, u)) * -0.10; p.bz = ext + rec * 0.05; p.bp = rec * 0.34; p.bw = 0; p.br = 0.62 + sd * -0.04 + rec * 0.10; p.er = lerp(0.55, 1, dr); p.el = 0.35;
      p.cp += -0.05 * dr + rec * 0.07; p.hy += -0.012 * dr - sd * 0.055; p.hz += -0.015 * dr; if (dr > 0.98 && !i.hasTarget) p.by += Math.sin(this.t * 9) * 0.004;
    } else {
      p.cy = ar - 0.34; p.ny = ar - 0.04; p.cp += 0.06 + sd * 0.06 - rec * 0.22; p.np = 0.06 + sd * 0.05; p.nr = -0.12 - sd * 0.06;
      const lo = smooth(0.14, 0.32, u) * (1 - smooth(0.68, 0.86, u)) * (1 - idleish), pull = smooth(0.34, 0.62, u); p.rn = 1; p.lb = 1; p.er = 0.35 + lo * 0.5; p.el = 0.1;
      p.dr = age < 0.03 ? 1 - age / 0.03 : pull; p.ar = smooth(0.66, 0.72, u); p.bx = lerp(-0.22, -0.02, lo); p.by = lerp(-0.10, -0.62, lo) + rec * 0.05; p.bz = lerp(0.62, 0.52, lo) - Math.max(0, rec) * 0.26; p.bp = lerp(0, 0.62, lo) - Math.max(0, rec) * 0.30; p.bw = 0; p.br = lerp(0, 0.10, lo); p.g1 = lo * pull; p.g0 = lo;
      p.cp += lo * 0.16 - Math.sin(clamp01((u - 0.34) / 0.28) * Math.PI) * 0.12 * lo; p.np += lo * 0.28; p.hy -= lo * 0.03 + sd * 0.05; p.hz -= Math.max(0, rec) * 0.03;
    }
    p.up = 0.02;
  }
  private dashPose(p: Pose, i: FigInput): void { p.cp = 0.95; p.hp = 0.6; p.np = 0.15; p.cy = 0; p.ny = 0; p.hy = -0.10; p.hz = 0.02; p.uy = 0; p.lb = 1; p.bx = 0.75; p.by = -0.35; p.bz = -0.75; p.bp = -1.2; p.br = 0.3; p.rn = 0; p.rx = -0.55; p.ry = -0.35; p.rz = -0.8; p.flz = -0.34; p.fly = 0.18; p.flp = 1.2; p.frz = 0.26; p.fry = 0.14; p.frp = -0.2; p.ar = 0; p.dr = 0; void i; }
  /** Defeat: the hero turns back into a figurine on its base, wobbles, topples, bounces. Revive runs it backwards with a hop. */
  private topple(p: Pose, i: FigInput, dt: number): void {
    if (i.down && this.downT < 0) { this.downT = 0; this.upT = 9; this.toppleSide = Math.sin(this.t * 7) > 0 ? 1 : -1; this.perf = null; } else if (!i.down && this.downT >= 0) { this.downT = -1; this.upT = 0; this.kick(2.4); }
    if (this.downT >= 0) {
      this.downT += dt; const t = this.downT, w = ease.io(clamp01(t / 0.14)); this.per.reset(); figurine(this.per); p.mix(this.per, w); this.baseShow = Math.max(this.baseShow, ease.back(clamp01(t / 0.22)));
      // rim wobble, then fall with two bounces
      let an = 0; const t0 = 0.75; if (t < t0) an = Math.sin(t * 13) * 0.10 * smooth(0.05, 0.6, t) * (1 + t); else { const u = t - t0, F = Math.PI / 2 + 0.05; const f1 = 0.36; an = u < f1 ? lerp(0.07, F, (u / f1) ** 2.4) : F - Math.abs(Math.sin(((u - f1) / 0.26) * Math.PI)) * 0.20 * Math.exp(-(u - f1) * 5.2); if (u >= f1 && u - dt < f1) this.kick(-1.5); }
      const wig = i.revive > 0 ? Math.sin(this.t * 26) * 0.05 * i.revive : 0, ang = (an + wig) * this.toppleSide, R = 0.34; this.pivot.rotation.z = -ang; const sg = Math.sign(ang) || 1; this.pivot.position.x = sg * R * (1 - Math.cos(ang)); p.lift += Math.abs(Math.sin(ang)) * R; this.pivot.rotation.y = 0; p.bl = 0;
    } else {
      if (this.upT < 1) { this.upT += dt; const u = clamp01(this.upT / 0.42), ang = (Math.PI / 2) * (1 - ease.back(u)) * this.toppleSide, R = 0.34; this.pivot.rotation.z = -ang; this.pivot.position.x = (Math.sign(ang) || 1) * R * (1 - Math.cos(ang)); p.lift += Math.abs(Math.sin(ang)) * R + Math.sin(u * Math.PI) * 0.45; this.per.reset(); figurine(this.per); p.mix(this.per, 1 - smooth(0.7, 1, this.upT / 0.6)); if (this.upT >= 0.42 && this.upT - dt < 0.42) { this.kick(-2.6); } this.baseShow = 1 - ease.io(clamp01((this.upT - 0.42) / 0.3)); }
      else { this.pivot.rotation.z = 0; this.pivot.position.x = 0; this.baseShow = 0; }
    }
  }

  // ---- solver ------------------------------------------------------------------------------------------------------
  private solve(p: Pose, dt: number): void {
    const r = this.rig, B = this.bi, D = this.d, A = D.armU + D.armL, W = this.spec.weapon; void dt;
    r.set(B.fig, a.set(0, 0, 0), I);
    r.set(B.hips, a.set(p.hx, D.hipY + p.hy, p.hz), qE(q, p.hp, p.hyw + p.spin, p.hr));
    r.anchor(B.chest, a); r.set(B.chest, a, qE(q, p.cp, p.cy + p.spin, p.cr)); r.anchor(B.head, a); r.set(B.head, a, qE(q, p.np - this.lookUp, p.ny + p.spin, p.nr));
    r.anchor(B.eyes, a); r.set(B.eyes, a, r.quat[B.head], sc.set(1, lerp(1, 0.1, clamp01(p.bl)), 1)); this.headTop.set(0, D.headY + D.headR, 0).applyMatrix4(r.world[B.head]);
    // upper frame
    sh.set(0, D.shoulderY - D.waistY, 0).applyMatrix4(r.world[B.chest]); qE(qu, -p.up, p.uy + p.spin, 0);
    a.set(p.bx * A, p.by * A, p.bz * A).applyQuaternion(qu).add(sh); qE(qb, p.bp, p.bw, p.br).premultiply(qu); r.set(B.bow, a, qb);
    // string & limbs
    const cross = W.kind === 'crossbow', bend = p.dr * W.bend; if (cross) { r.fk(B.limbU, 0, bend, 0); r.fk(B.limbL, 0, -bend, 0); } else { r.fk(B.limbU, -bend, 0, 0); r.fk(B.limbL, bend, 0, 0); }
    const lim = W.limbAt, bw = r.world[B.bow]; const lz = W.limbZ ?? 0; if (cross) { tU.set(W.tipU[0] - lim, 0, W.tipU[2] - lz); tL.set(W.tipL[0] + lim, 0, W.tipL[2] - lz); } else { tU.set(W.tipU[0], W.tipU[1] - lim, W.tipU[2] - lz); tL.set(W.tipL[0], W.tipL[1] + lim, W.tipL[2] - lz); }
    tU.applyMatrix4(r.world[B.limbU]); tL.applyMatrix4(r.world[B.limbL]); nk.set(0, cross ? W.tipU[1] : 0, cross ? W.brace - p.dr * W.draw : -W.brace - p.dr * W.draw).applyMatrix4(bw);
    r.span(B.strU, tU, nk); r.span(B.strL, tL, nk);
    if (p.ar > 0.02) { if (p.rn > 0.3 || cross) c.copy(nk); r.set(B.arrow, c, r.quat[B.bow], sc.setScalar(p.ar)); this.arrowTip.set(0, 0, 0.6).applyMatrix4(r.world[B.arrow]); } else { r.hide(B.arrow); this.arrowTip.set(0, -99, 0); }
    // arms
    const tl = b; if (cross) tl.set(...W.fore!).applyMatrix4(bw); else tl.copy(r.pos[B.bow]); if (p.lb < 1) { a.set(p.lx * A, p.ly * A, p.lz * A).applyQuaternion(qu).add(sh); tl.lerp(a, 1 - p.lb); }
    pole.set(lerp(0.55, 0.9, p.el), lerp(-0.75, 0.35, p.el), -0.55).applyQuaternion(r.quat[B.chest]); r.anchor(B.armUL, sh); r.limb(B.armUL, B.armLL, sh, tl, D.armU, D.armL, pole, -1, endL); r.fk(B.handL);
    sh.set(0, D.shoulderY - D.waistY, 0).applyMatrix4(r.world[B.chest]); a.set(p.rx * A, p.ry * A, p.rz * A).applyQuaternion(qu).add(sh); if (p.rn > 0) { if (cross) { b.set(...W.trigger!).applyMatrix4(bw); if (p.g1 > 0) b.lerp(nk, clamp01(p.g1 * 1.2)); } else b.copy(nk); a.lerp(b, clamp01(p.rn)); }
    pole.set(-lerp(0.55, 0.85, p.er), lerp(-0.75, 0.42, p.er), lerp(-0.55, -0.6, p.er)).applyQuaternion(r.quat[B.chest]); r.anchor(B.armUR, sh); r.limb(B.armUR, B.armLR, sh, a, D.armU, D.armL, pole, -1, endR); r.fk(B.handR);
    if (p.ar > 0.02 && p.rn <= 0.3 && !cross) { qE(q, 0.35, 0, 0).premultiply(qu); r.set(B.arrow, endR, q, sc.setScalar(p.ar)); }
    // legs
    const G = this.ground; const cs = Math.cos(this.hipYaw), sn = Math.sin(this.hipYaw), ox = this.object.position.x / this.size, oz = this.object.position.z / this.size, sp = p.spin, cS = Math.cos(sp), sS = Math.sin(sp);
    for (let k = 0; k < 2; k++) {
      const sg = k ? -1 : 1; let fx = sg * D.hipW + (k ? p.frx : p.flx), fz = k ? p.frz : p.flz; if (sp) { const t = fx * cS + fz * sS; fz = -fx * sS + fz * cS; fx = t; } const fy = D.ankleY + (k ? p.fry : p.fly), pit = k ? p.frp : p.flp, yw = (k ? p.frw : p.flw) + sp;
      let gy = 0; if (G) gy = clamp(G((ox + fx * cs + fz * sn) * this.size, (oz - fx * sn + fz * cs) * this.size) / this.size, -0.32, 0.32);
      const pi = Math.max(0, pit) * 0.10; a.set(fx, fy + gy + pi, fz); const U_ = k ? B.legUR : B.legUL, L_ = k ? B.legLR : B.legLL, F_ = k ? B.footR : B.footL; pole.set(Math.sin(yw) * 0.6 + sg * 0.12, 0.1, 1).applyQuaternion(r.quat[B.hips]); r.anchor(U_, sh); r.limb(U_, L_, sh, a, D.legU, D.legL, pole, 1, c); r.set(F_, c, qE(q, pit, yw, 0));
    }
    // base & props
    const bs = Math.max(this.baseShow, 0); if (bs > 0.02) r.set(B.base, a.set(0, 0, 0), I, sc.set(bs, Math.min(1, bs), bs)); else r.hide(B.base);
    if (p.pu > 0.02) { qE(q, 0.2, 0, p.pt).premultiply(qu); r.set(B.purse, endR, q, sc.setScalar(p.pu)); a.set(-0.075, 0.03, 0).applyMatrix4(r.world[B.purse]); for (let k = 0; k < 3; k++) { const u = (this.t * 1.9 + k / 3) % 1, bi = B.coin0 + k; if (p.pt > 1.2 && p.pu > 0.8) { b.copy(a); b.y -= u * u * 0.95; b.x += (k - 1) * 0.02 - u * 0.06; if (b.y < 0.02) r.hide(bi); else r.set(bi, b, qE(q, u * 9 + k, k, u * 5), sc.setScalar(smooth(0, 0.1, u))); } else r.hide(bi); } } else { r.hide(B.purse); r.hide(B.coin0); r.hide(B.coin1); r.hide(B.coin2); }
    if (p.hm > 0.02) r.set(B.hammer, endR, r.quat[B.armLR], sc.setScalar(p.hm)); else r.hide(B.hammer);
  }
  /** ground rise per unit walked forward / to the figure's left: leans into hills */ slopeF = 0; slopeS = 0;
  /** relative ground sampler (set by the view each frame) */
  ground: ((x: number, z: number) => number) | null = null;
  dispose(): void { this.bones.tex.dispose(); this.material.dispose(); this.cloth?.geometry.dispose(); this.flames?.dispose(); this.mesh.dispose(); this.lowMesh?.dispose(); this.clothMesh?.dispose(); }
}
/** Straight-backed museum pose. */
function figurine(p: Pose): void { p.flw = 0.3; p.frw = -0.3; p.lb = 1; p.bx = 0.75; p.by = -0.62; p.bz = 0.22; p.br = -0.06; p.rx = -0.5; p.ry = -0.8; p.rz = 0.12; }
function pourPose(p: Pose, t: number): void { p.cp = 0.30; p.np = 0.34; p.ny = -0.1; p.cy = 0.2; p.uy = 0; p.hy -= 0.05; p.rn = 0; p.rx = -0.22; p.ry = 0.02 + Math.sin(t * 11) * 0.03; p.rz = 0.82; p.er = 0.9; p.pu = 1; p.pt = 1.95 + Math.sin(t * 13) * 0.22; p.ar = 0; p.dr = 0; p.bx = 0.75; p.by = -0.6; p.bz = 0; }

const hm = track([0, 0], [0.16, 1, 'out'], [0.25, -0.35, 'in'], [0.42, 0.95, 'out'], [0.51, -0.35, 'in'], [0.69, 1.1, 'out'], [0.78, -0.4, 'in'], [1, 0.1]);
const ch = track([0, 0], [0.14, -1, 'out'], [0.42, 1.6, 'out'], [0.72, -0.7, 'in'], [0.82, -0.2], [1.1, 1.1, 'out'], [1.36, -0.5, 'in'], [1.6, 0]);
const GENERIC: Partial<Record<PerfName, { dur: number; run(p: Pose, t: number, f: HeroFigure): void; in?: number; out?: number }>> = {
  build: { dur: 1, run(p, t, f) { const h = hm(t); p.hm = 1; p.rn = 0; p.ar = 0; p.dr = 0; p.uy = 0; p.cy = 0.25 * h; p.cp = 0.28 - 0.22 * h; p.np = 0.3; p.ny = 0; p.rx = -0.28; p.ry = lerp(-0.42, 0.85, clamp01(h * 0.5 + 0.35)); p.rz = lerp(0.95, 0.15, clamp01(h)); p.er = 0.5 + h * 0.5; p.bx = 0.8; p.by = -0.55; p.bz = -0.15; p.hy -= 0.04 - 0.03 * h; for (const k of [0.25, 0.51, 0.78]) if (t >= k && t - 0.034 < k) f.kick(-0.9); } },
  cheer: { dur: 1.6, run(p, t, f) { const h = ch(t), j = Math.max(0, h); p.lift += j * 0.28; p.hy += Math.min(0, h) * 0.12; p.uy = p.cy = Math.sin(t * 8) * 0.2; p.ny = p.cy * 0.5; p.np = -0.3 * j; p.cp = -0.12 * j + 0.1 * Math.max(0, -h); p.rn = 0; p.ar = 0; p.dr = 0; p.rx = -0.55; p.ry = lerp(-0.3, 1.05, clamp01(j + 0.3)); p.rz = 0.15; p.er = 0.9; p.el = 0.9; p.bx = 0.55; p.by = lerp(-0.3, 1.0, clamp01(j + 0.3)); p.bz = 0.12; p.bp = -0.3; p.br = -0.5 + Math.sin(t * 16) * 0.12; p.flz = 0.05 * j; p.fly = 0.12 * j; p.flp = 0.7 * j; p.frz = -0.10 * j; p.fry = 0.05 * j; p.frp = 0.8 * j; p.bl = j > 0.5 ? 1 : p.bl; p.spin = 0; if (t > 0.72 && t - 0.034 < 0.72) f.kick(-2); if (t > 1.36 && t - 0.034 < 1.36) f.kick(-1.4); } },
  hit: { dur: 0.01, run() { /* additive, see update */ } },
};
export { ring, track, env, ease };
