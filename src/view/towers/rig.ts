/** Rigid-skin rig: one small bone texture per tower. Slot 0 of the texture is not a bone but per-tower shader data (heat, boost, what jams it…). */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { LAYER } from '@/render/shared';
import { BRANCH_LEVEL, TOP_LEVEL, type Branch, type Tower, type TowerId } from '@/sim/types';
import { Make, type Anchor, type JointDef } from './make';
import { uberMaterial } from './paint';
import { glassFov, glassMaterial } from './glass';
import type { TowerFx } from './fx';
import { FAR, MID, shadeOf, thin, type Shade } from './lod';
import { TOYS } from './toys';
import type { Orbit } from './toys/orrery';
import { boing } from './toys/common'; // it lives there so that the toys never need this file to run

/** 1, 2, 3, 4 = 4a, 5 = 4b, 6 = a awake, 7 = b awake */
export type Variant = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const variantOf = (level: number, branch: Branch): Variant => ((level < BRANCH_LEVEL ? Math.max(1, level) : (level >= TOP_LEVEL ? 6 : 4) + +(branch === 'b')) as Variant);
export interface Frame {
  /** seconds since the last shot / pulse */ shot: number; /** seconds between shots */ period: number;
  /** 0..1 drawing breath: rises in the last moments before the next shot, only when there is something to shoot at */ ant: number;
  /** turret heading and elevation in the tower's own frame, smoothed */ aim: number; pitch: number;
  /** accumulated working time: runs faster with boost, stops when disabled */ spin: number; /** plain time */ t: number; dt: number;
  /** never multiply `t` or `spin` by something that changes, the phase would whip. Add these instead: ramp summed up over time · extra turns from shots, 1 per shot */ heat: number; whirl: number;
  /** out of action, 0..1 eased */ dis: number; night: number; ramp: number; /** hp fraction */ hp: number; boost: number; /** seconds since the barricade was bitten */ chew: number;
  /** 0..1 value of money invested / whatever grows */ wealth: number; /** a soldier just climbed out, coins just fell in: seconds ago */ event: number;
  live: boolean; tower: Tower | null; seed: number; /** world positions: of pests under a beam, of neighbours a pylon helps, of where an arch has put somebody down */ targets: THREE.Vector3[]; nt: number;
  // ---- the great moment of an awakened one, and who it belongs to
  /** 0..1 how near the next great moment is (1 = ready, or under way) */ act: number; /** the wind-up: runs 1 → 0, and at 0 the blow lands. 0 = it does not wind up */ waking: number; /** seconds since the blow, 99 = none lately */ woke: number; /** the same */ acted: number;
  /** element lent by a pylon, 0 = none, 1..4 as in ELEMENTS */ lent: number; /** whoever ordered it has come as far as regalia in this kind */ gold: boolean; /** their colour, 0xrrggbb */ color: number; /** which ones it aims at (0 first, 1 strongest, 2 flyers); pylon: 0..3 fire frost storm wild */ mode: number;
  /** orrery: where its moons are, by the clock of the game */ orbit?: Orbit; /** musicbox: world positions of the towers that hear it */ links?: THREE.Vector3[]; /** where the nearest road is, radians from the front of the tower, + toward its +X */ road: number; /** toybox a: 1 = the champion is at home */ home: number;
}
export type Anim = (r: Rig, f: Frame, fx: TowerFx | null) => void;
export type Build = (b: Make, v: Variant) => Anim;
export interface LightDef { anchor: string; color: string; intensity: number; radius: number; night: number; flicker?: number }
export interface Design { key: string; type: TowerId; v: Variant; solid: THREE.BufferGeometry; glass: THREE.BufferGeometry | null; joints: JointDef[]; anchors: Record<string, Anchor>; anim: Anim; height: number; tris: number; maxDrop: number; light?: LightDef; ms: number;
  /** once somebody has had time for it (`slim`): where the smaller models lie in the index [first, count], and a thing that only casts */ lod?: { full: number; mid: [number, number]; far: [number, number]; shade: Shade } }

const cache = new Map<string, Design>();
/** Build (once) and return a design. A few milliseconds the first time. */
export function design(type: TowerId, v: Variant): Design {
  const key = type + v + detail.name; let d = cache.get(key);
  if (!d) { const t0 = performance.now(), b = new Make(key), anim = TOYS[type](b, v); d = finish(b, key, type, v, anim); d.ms = performance.now() - t0; cache.set(key, d); }
  return d;
}
export function finish(b: Make, key: string, type: TowerId, v: Variant, anim: Anim): Design { if (detail.name === 'low') b.melt(); const f = b.finish(); return { key, type, v, solid: f.solid, glass: f.glass, joints: b.joints, anchors: b.anchors, anim, height: f.height, tris: f.tris, maxDrop: Math.max(...b.joints.map((j) => j.drop)), light: b.light, ms: 0 }; }
export const hasDesign = (type: TowerId, v: Variant): boolean => cache.has(type + v + detail.name);
/** Work out the smaller models of a design and put them behind the large one in its index. Another 15 ms, so at a moment of its own; without them the large one is drawn. */
export function slim(d: Design): void {
  if (d.lod) return; const g = d.solid, full = g.index!.count, casts = typeof g.userData.casts === 'number' ? g.userData.casts : full, [mid, far] = thin(g, [MID, FAR], casts), ix = new (g.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(full + mid.length + far.length); ix.set(g.index!.array.subarray(0, full)); ix.set(mid, full); ix.set(far, full + mid.length);
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, full); d.lod = { full, mid: [full, mid.length], far: [full + mid.length, far.length], shade: shadeOf(g, far) };
}
export const slimmed = (type: TowerId, v: Variant): boolean => !!cache.get(type + v + detail.name)?.lod;

export class Pose { x = 0; y = 0; z = 0; rx = 0; ry = 0; rz = 0; /** uniform scale */ s = 1; /** … times this along y, and the inverse root of it across: volume stays */ sy = 1; /** … and this along y alone: strings, bars, columns of liquid */ ly = 1; reset(): void { this.x = this.y = this.z = this.rx = this.ry = this.rz = 0; this.s = this.sy = this.ly = 1; } }
class RigSkeleton extends THREE.Skeleton { constructor(tex: THREE.DataTexture, m: Float32Array) { super([], []); this.boneTexture = tex; this.boneMatrices = m; } override update(): void { /* the rig writes the matrices */ } override computeBoneTexture(): this { return this; } }
const _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _g = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), NOP = new Pose();
/** a struck spring: 0 → overshoots → 0; n = swings per second */
export { boing };
const back = (u: number, o = 1.9): number => { u = Math.min(1, Math.max(0, u)) - 1; return 1 + u * u * ((o + 1) * u + o); };

/** how long the three little shows last */
export const BUILD_T = 0.95, UPGRADE_T = 0.75, FOLD_T = 0.55, WRECK_T = 0.75;
export class Rig {
  readonly root = new THREE.Group(); readonly solid: THREE.SkinnedMesh; readonly glass: THREE.SkinnedMesh | null = null;
  /** per tower shader data, see paint.ts */ readonly data = { dis: 0, kind: 0, boost: 0, flash: 0, hover: 0, swirl: 0, heat: 0, charge: 0, /** colour of its owner, 0xrrggbb */ owner: 0, /** 0..1 it wears regalia */ gold: 0, /** 0..4 */ lent: 0, /** 0..1 everything holds its breath */ hush: 0 };
  /** which model is drawn: 0 the whole, 1 the lighter one, 2 the one for small pictures. Only if there are any (`slim`) */ size: 0 | 1 | 2 = 0;
  /** seconds since placed; large = finished */ age = 99; /** it grew out of a smaller one instead of being delivered in parts */ upgrade = false;
  /** seconds since it was sold (fold) or bitten through (wreck), -1 = standing */ gone = -1; wreck = false;
  /** 0..1 crouching, about to change */ crouch = 0; /** leaning, radians: knocked askew */ lean = 0; leanDir = 0; /** shiver along the ground, units */ shake = 0;
  private poses: Pose[]; private world: THREE.Matrix4[]; private buf: Float32Array; private tex: THREE.DataTexture; private names = new Map<string, number>(); private landed = -1; private last = -1;
  constructor(readonly d: Design, shadows = true) {
    const n = d.joints.length, size = Math.max(4, Math.ceil(Math.sqrt(n * 4) / 4) * 4); this.buf = new Float32Array(size * size * 4); this.tex = new THREE.DataTexture(this.buf, size, size, THREE.RGBAFormat, THREE.FloatType);
    this.poses = d.joints.map(() => new Pose()); this.world = d.joints.map(() => new THREE.Matrix4()); d.joints.forEach((j, i) => this.names.set(j.name, i));
    const sk = new RigSkeleton(this.tex, this.buf);
    const mk = (g: THREE.BufferGeometry, m: THREE.Material): THREE.SkinnedMesh => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = THREE.DetachedBindMode; s.skeleton = sk; s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, d.height * 0.5, 0), d.height * 0.62 + 1.6); s.matrixAutoUpdate = false; this.root.add(s); return s; };
    this.solid = mk(d.solid, uberMaterial()); const cast = d.solid.userData.casts as number | false | undefined; this.solid.receiveShadow = shadows; this.solid.castShadow = shadows && cast !== false; const whole = (g: THREE.BufferGeometry): void => g.setDrawRange(0, d.lod?.full ?? Infinity);
    this.solid.onBeforeShadow = (_r, _o, _c, _s, g) => { const L = d.lod; if (L && g === d.solid) g.setDrawRange(L.mid[0], L.mid[1]); else if (cast) g.setDrawRange(0, cast); }; this.solid.onAfterShadow = (_r, _o, _c, _s, g) => whole(g); // loose snow casts none, and the lighter model throws the same shadow
    this.solid.onBeforeRender = (_r, _s, _c, g) => { const L = d.lod; if (L && this.size && g === d.solid) { const q = this.size > 1 ? L.far : L.mid; g.setDrawRange(q[0], q[1]); } }; this.solid.onAfterRender = (_r, _s, _c, g) => { if (this.size) whole(g); };
    if (d.glass) { this.glass = mk(d.glass, glassMaterial()); this.glass.layers.set(LAYER.REFRACT); this.glass.renderOrder = 2; this.glass.onBeforeRender = (_r, _s, cam) => glassFov(cam as THREE.PerspectiveCamera); }
  }
  /** does it throw its own shadow, or does somebody do it for all of them (shade.ts)? */
  casts(own: boolean): void { this.solid.castShadow = own && this.d.solid.userData.casts !== false; }
  has(name: string): boolean { return this.names.has(name); }
  j(name: string): Pose { const i = this.names.get(name); return i === undefined ? NOP : this.poses[i]; }
  /** world position of an anchor (after `update`) */
  at(name: string, out: THREE.Vector3): THREE.Vector3 { const a = this.d.anchors[name]; if (!a) return out.copy(this.root.position); return out.copy(a.pos).applyMatrix4(this.world[a.joint]).applyMatrix4(this.root.matrixWorld); }
  /** height of something that has landed since last asked, -1 = nothing: for dust */
  takeLanding(): number { const v = this.landed; this.landed = -1; return v; }
  update(): void {
    const J = this.d.joints, N = this.d.maxDrop, a = this.age, b0 = this.last; this.last = a; const up = this.upgrade, gap = Math.min(0.1, 0.4 / (N + 1)), fly = 0.24, done = N * gap + fly, busy = a < (up ? UPGRADE_T : BUILD_T);
    // the whole toy as one lump of rubber
    let gy = 1, gx = 1, gr = 0; if (this.crouch > 0) { gy = 1 - 0.42 * this.crouch; gx = 1 + 0.2 * this.crouch; }
    if (busy) { if (up) { const u = a; gy = 1 - 0.5 * boing(u, 7, 2.5); gx = 1 + 0.26 * boing(u, 7.5, 2.5); if (b0 < 0.02 && a >= 0) this.landed = 1.4; } else { const q = a - done; if (q > 0) { gy = 1 - 0.13 * boing(q, 9, 3.2); gx = 1 + 0.08 * boing(q, 9, 3.2); } } }
    const g = this.gone, fold = g >= 0 && !this.wreck; if (fold) { const u = g / FOLD_T; if (u < 0.2) { gy = 1 + 0.12 * Math.sin((u / 0.2) * Math.PI * 0.5); gx = 1 - 0.06 * (u / 0.2); } else { const w = Math.min(1, (u - 0.2) / 0.8), e = w * w * (3 - 2 * w); gy = 1.12 - 1.1 * e; gx = 0.94 + 0.2 * Math.sin(e * Math.PI) - Math.max(0, w - 0.78) * 4.2; gr = e * 3.6; } gx = Math.max(0.001, gx); gy = Math.max(0.001, gy); }
    const whole = gy !== 1 || gx !== 1 || gr !== 0 || this.lean !== 0 || this.shake !== 0; if (whole) { _q.setFromEuler(_e.set(0, gr, 0)); if (this.lean) { const c = Math.cos(this.leanDir), n = Math.sin(this.leanDir); _q.premultiply(_q2.setFromAxisAngle(_p.set(c, 0, -n), this.lean)); _p.set(n * this.lean * 0.4 + this.shake, Math.abs(this.lean) * 0.55, c * this.lean * 0.4); } else _p.set(this.shake, 0, 0); _g.compose(_p, _q, _s.set(gx, gy, gx)); }
    for (let i = 1; i < J.length; i++) {
      const d = J[i], p = this.poses[i], w = this.world[i]; let x = p.x, y = p.y, z = p.z, rx = p.rx, ry = p.ry, rz = p.rz, sy = p.s * p.sy * p.ly, sx = p.sy === 1 ? p.s : p.s / Math.sqrt(Math.max(0.05, p.sy));
      if (d.drop >= 0) {
        if (busy && up) { const u = (a - 0.03 * d.drop) / 0.3, k = u <= 0 ? 0.35 : 0.35 + 0.65 * back(u, 2.6); sx *= k; sy *= k; ry += (1 - Math.min(1, Math.max(0, u))) * (i % 2 ? 0.9 : -0.9) * +(d.drop > 0); }
        else if (busy) {
          const t = a - d.drop * gap; if (t < 0) sx = sy = 0;
          else if (t < fly) { // thrown in from the side, tumbling, stretched along the way
            const u = t / fly, k = 1 - u, A = i * 2.4; x += Math.sin(A) * 2.1 * k * k; z += Math.cos(A) * 2.1 * k * k; y += (d.drop ? 2.3 : 1.5) * Math.sin(k * Math.PI * 0.62) + 0.3 * k; rx += Math.cos(A) * k * 1.7; rz -= Math.sin(A) * k * 1.7; const q = Math.min(1, 0.25 + u * 1.6); sx *= q * (1 - 0.16 * u); sy *= q * (1 + 0.3 * u);
          } else { const q = t - fly, k = boing(q, 11, 3.6); sy *= 1 - 0.34 * k; sx *= 1 + 0.18 * k; if (b0 < a && b0 - d.drop * gap < fly) this.landed = Math.max(this.landed, d.rest.elements[13]); }
        }
        if (fold && i > 1) { const u = Math.min(1, Math.max(0, (g / FOLD_T - 0.18 - 0.07 * (N - d.drop)) / 0.42)), e = u * u, k = 1 - 0.5 * e; y -= d.rest.elements[13] * 0.72 * e; sx *= k; sy *= k; }
        if (g >= 0 && this.wreck && d.parent < 0) { const h = d.rest.elements[13], A = i * 2.4; x += Math.sin(A) * g * (1.5 + h * 0.4); z += Math.cos(A) * g * (1.5 + h * 0.4); y += 3.4 * g - 11 * g * g; if (h + y < 0.05) y = 0.05 - h; rx += g * 5 * Math.cos(A); rz -= g * 5 * Math.sin(A); const q = Math.max(0.001, 1 - Math.max(0, g - 0.4) / (WRECK_T - 0.4)); sx *= q; sy *= q; }
      }
      _l.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sx));
      if (d.parent >= 0) { _m.multiplyMatrices(J[d.parent].inv, d.rest); w.multiplyMatrices(this.world[d.parent], _m).multiply(_l); } else { w.multiplyMatrices(d.rest, _l); if (whole) w.premultiply(_g); }
      _m.multiplyMatrices(w, d.inv); _m.toArray(this.buf, i * 16);
    }
    const b = this.buf, D = this.data; b[0] = D.dis; b[1] = D.kind; b[2] = D.boost; b[3] = D.flash; b[4] = D.hover; b[5] = D.swirl; b[6] = D.heat; b[7] = D.charge; b[8] = D.owner; b[9] = D.gold; b[10] = D.lent; b[11] = D.hush; this.tex.needsUpdate = true;
  }
  /** per joint shader data: 0 = as made, 1 = the resting look (see `aFx` in paint.ts). Call after `update`. */
  tag(name: string, v: number): void { const i = this.names.get(name); if (i !== undefined) this.buf[i * 16 + 3] = v; }
  /** this joint alone flies somebody's colour (`flag` cloth), whatever the rest of it does; −1 = nobody's. Call after `update`. */
  own(name: string, color: number): void { const i = this.names.get(name); if (i !== undefined) this.buf[i * 16 + 7] = color < 0 ? 0 : color + 1; }
  /** the joints as they stand, 16 floats each, in the frame of `root`: for whoever draws a shadow of it */
  get bones(): Float32Array { return this.buf; }
  resetPose(): void { for (const p of this.poses) p.reset(); }
  dispose(): void { this.tex.dispose(); this.root.removeFromParent(); }
}
/** Neutral frame for icons and labs. */
export const stillFrame = (over: Partial<Frame> = {}): Frame => ({ shot: 9, period: 1, ant: 0, aim: 0.5, pitch: 0, spin: 2, t: 2, dt: 0, heat: 0, whirl: 0, dis: 0, night: 0, ramp: 0, hp: 1, boost: 1, chew: 99, wealth: 0.5, event: 99, live: false, tower: null, seed: 1, targets: [], nt: 0, act: 0, waking: 0, woke: 99, acted: 99, lent: 0, gold: false, color: 0xffcf4a, mode: 0, road: 0, home: 1, ...over });
