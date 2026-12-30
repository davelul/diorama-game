/** Rigid-skin rig: one small bone texture per tower. Slot 0 of the texture is not a bone but per-tower shader data (heat, boost, damage…). */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { LAYER } from '@/render/shared';
import type { Branch, Tower, TowerId } from '@/sim/types';
import { Mod, type Anchor, type JointDef } from './mod';
import { uberMaterial } from './surf';
import { glassFov, glassMaterial } from './glass';
import type { TowerFx } from './fx';
import { MODELS } from './models';

/** 1, 2, 3, 4 = 4a, 5 = 4b */
export type Variant = 1 | 2 | 3 | 4 | 5;
export const variantOf = (level: number, branch: Branch): Variant => (level >= 4 ? (branch === 'b' ? 5 : 4) : (level as Variant));
export interface Frame {
  /** seconds since the last shot / pulse */ shot: number; /** seconds between shots */ period: number;
  /** turret heading and elevation in the tower's own frame, smoothed */ aim: number; pitch: number;
  /** accumulated working time: runs faster with boost, stops when disabled */ spin: number; /** plain time */ t: number; dt: number;
  /** 0..1 eased */ dis: number; night: number; ramp: number; /** hp fraction */ hp: number; boost: number; /** age since the last thing was bitten (barricade) */ chew: number;
  /** 0..1 value of money invested / whatever grows */ wealth: number; /** a soldier just climbed out, seconds ago */ event: number;
  live: boolean; tower: Tower | null; seed: number;
  /** world positions of pests under a beam */ targets: THREE.Vector3[]; nt: number;
}
export type Anim = (r: Rig, f: Frame, fx: TowerFx | null) => void;
export type Build = (b: Mod, v: Variant) => Anim;
export interface LightDef { anchor: string; color: string; intensity: number; radius: number; night: number; flicker?: number }
export interface Design { key: string; type: TowerId; v: Variant; solid: THREE.BufferGeometry; glass: THREE.BufferGeometry | null; joints: JointDef[]; anchors: Record<string, Anchor>; anim: Anim; height: number; tris: number; maxDrop: number; light?: LightDef; ms: number }

const cache = new Map<string, Design>();
/** Build (once) and return a design. ~10–25 ms the first time. */
export function design(type: TowerId, v: Variant): Design {
  const key = type + v + detail.name; let d = cache.get(key);
  if (!d) {
    const t0 = performance.now(), b = new Mod(key), anim = MODELS[type](b, v), f = b.finish();
    d = { key, type, v, solid: f.solid, glass: f.glass, joints: b.joints, anchors: b.anchors, anim, height: f.height, tris: f.tris, maxDrop: Math.max(...b.joints.map((j) => j.drop)), light: b.light, ms: performance.now() - t0 }; cache.set(key, d);
  }
  return d;
}
export const hasDesign = (type: TowerId, v: Variant): boolean => cache.has(type + v + detail.name);

export class Pose { x = 0; y = 0; z = 0; rx = 0; ry = 0; rz = 0; s = 1; sy = 1; reset(): void { this.x = this.y = this.z = this.rx = this.ry = this.rz = 0; this.s = this.sy = 1; } }
class RigSkeleton extends THREE.Skeleton { constructor(tex: THREE.DataTexture, m: Float32Array) { super([], []); this.boneTexture = tex; this.boneMatrices = m; } override update(): void { /* the rig writes the matrices */ } override computeBoneTexture(): this { return this; } }
const _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), NOP = new Pose();

export class Rig {
  readonly root = new THREE.Group(); readonly solid: THREE.SkinnedMesh; readonly glass: THREE.SkinnedMesh | null = null;
  /** per tower shader data */ readonly data = { dis: 0, boost: 0, heat: 0, flash: 0, hover: 0, swirl: 0, hurt: 0, charge: 0 };
  /** seconds since placed (build-up animation); large = finished */ age = 99; upgrade = false; /** seconds since sold, -1 = alive */ fall = -1;
  private poses: Pose[]; private world: THREE.Matrix4[]; private buf: Float32Array; private tex: THREE.DataTexture; private names = new Map<string, number>(); private landed = -1;
  constructor(readonly d: Design, shadows = true) {
    const n = d.joints.length, size = Math.max(4, Math.ceil(Math.sqrt(n * 4) / 4) * 4); this.buf = new Float32Array(size * size * 4); this.tex = new THREE.DataTexture(this.buf, size, size, THREE.RGBAFormat, THREE.FloatType);
    this.poses = d.joints.map(() => new Pose()); this.world = d.joints.map(() => new THREE.Matrix4()); d.joints.forEach((j, i) => this.names.set(j.name, i));
    const sk = new RigSkeleton(this.tex, this.buf);
    const mk = (g: THREE.BufferGeometry, m: THREE.Material): THREE.SkinnedMesh => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = THREE.DetachedBindMode; s.skeleton = sk; s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, d.height * 0.5, 0), d.height * 0.62 + 1.6); s.matrixAutoUpdate = false; this.root.add(s); return s; };
    this.solid = mk(d.solid, uberMaterial()); this.solid.castShadow = this.solid.receiveShadow = shadows; const cast = d.solid.userData.casts as number | undefined; if (cast) { this.solid.onBeforeShadow = (_r, _o, _c, _s, g) => g.setDrawRange(0, cast); this.solid.onAfterShadow = (_r, _o, _c, _s, g) => g.setDrawRange(0, Infinity); } // loose snow casts none
    if (d.glass) { this.glass = mk(d.glass, glassMaterial()); this.glass.layers.set(LAYER.REFRACT); this.glass.renderOrder = 2; this.glass.onBeforeRender = (_r, _s, cam) => glassFov(cam as THREE.PerspectiveCamera); }
  }
  has(name: string): boolean { return this.names.has(name); }
  j(name: string): Pose { const i = this.names.get(name); return i === undefined ? NOP : this.poses[i]; }
  /** world position of an anchor (after `update`) */
  at(name: string, out: THREE.Vector3): THREE.Vector3 { const a = this.d.anchors[name]; if (!a) return out.copy(this.root.position); return out.copy(a.pos).applyMatrix4(this.world[a.joint]).applyMatrix4(this.root.matrixWorld); }
  /** height of the lowest order that has landed since last asked, for dust */
  takeLanding(): number { const v = this.landed; this.landed = -1; return v; }
  update(): void {
    const J = this.d.joints, sp = Math.min(0.085, 0.5 / (this.d.maxDrop + 1)), fall = 0.24, up = this.upgrade ? 0.5 : 1; const hammer = (t: number): number => (t > 0 && t < 0.13 ? Math.sin((t / 0.13) * Math.PI) : 0), done = sp * this.d.maxDrop + fall;
    const knock = this.age < 2 ? hammer(this.age - done - 0.1) * 0.07 + hammer(this.age - done - 0.27) * 0.05 : 0;
    for (let i = 1; i < J.length; i++) {
      const d = J[i], p = this.poses[i], w = this.world[i]; let x = p.x, y = p.y, z = p.z, rx = p.rx, ry = p.ry, rz = p.rz, sx = p.s, sy = p.s * p.sy;
      if (d.drop >= 0) {
        if (this.age < 2) {
          const a = this.age - d.drop * sp; if (a < 0) sx = sy = 0; else if (a < fall) { const u = a / fall; y += d.fromY * up * (1 - u * u); rz += (1 - u) * (i % 2 ? 0.22 : -0.22) * up; rx += (1 - u) * (i % 3 ? 0.14 : -0.18) * up; const g = Math.min(1, u * 3); sx *= g; sy *= g; } else { const q = a - fall, k = Math.exp(-q * 15) * Math.cos(q * 40) * 0.17; sy *= 1 - k; sx *= 1 + k * 0.5; if (q < 0.034) this.landed = Math.max(this.landed, d.rest.elements[13]); }
        }
        if (this.fall >= 0 && d.parent < 0) { const t = this.fall, h = d.rest.elements[13], a = i * 2.4; x += Math.sin(a) * t * (1.2 + h * 0.3); z += Math.cos(a) * t * (1.2 + h * 0.3); y += 2.2 * t - 9 * t * t + Math.max(0, 0) - Math.min(0, h * 0); if (h + y < 0) y = -h; rx += t * 3.1 * Math.cos(a); rz -= t * 3.1 * Math.sin(a); const g = Math.max(0, 1 - Math.max(0, t - 0.28) / 0.34); sx *= g; sy *= g; }
      }
      _l.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sx)); _m.copy(d.rest); if (d.parent >= 0) _m.premultiply(J[d.parent].inv); // rest relative to parent
      if (d.parent >= 0) w.multiplyMatrices(this.world[d.parent], _m).multiply(_l); else { w.multiplyMatrices(_m, _l); if (knock) { _l.makeScale(1 + knock * 0.4, 1 - knock, 1 + knock * 0.4); w.premultiply(_l); } }
      _m.multiplyMatrices(w, d.inv); _m.toArray(this.buf, i * 16);
    }
    const b = this.buf, D = this.data; b[0] = D.dis; b[1] = D.boost; b[2] = D.heat; b[3] = D.flash; b[4] = D.hover; b[5] = D.swirl; b[6] = D.hurt; b[7] = D.charge; this.tex.needsUpdate = true;
  }
  /** per joint shader data: 0 = as made, 1 = the resting look (see `aFx` in surf.ts). Call after `update`. */
  tag(name: string, v: number): void { const i = this.names.get(name); if (i !== undefined) this.buf[i * 16 + 3] = v; }
  resetPose(): void { for (const p of this.poses) p.reset(); }
  dispose(): void { this.tex.dispose(); this.root.removeFromParent(); }
}
/** Neutral frame for icons and labs. */
export const stillFrame = (over: Partial<Frame> = {}): Frame => ({ shot: 9, period: 1, aim: 0.5, pitch: 0, spin: 2, t: 2, dt: 0, dis: 0, night: 0, ramp: 0, hp: 1, boost: 1, chew: 99, wealth: 0.5, event: 99, live: false, tower: null, seed: 1, targets: [], nt: 0, ...over });
