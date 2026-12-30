/**
 * What the Lamp wears. Every diorama has its own Lamp (a lighthouse, a bowl of fire, a window), so this is a wreath that hangs between the flame and whoever looks,
 * always turned to the viewer: it fits any of them and never cuts through a wall.
 * Step 1 a golden sun ring · step 2 petals of polished brass · step 3 three great lenses circling and a star on top; the star goes dark once it has saved the Lamp.
 * One opaque, one glass draw call. With it a drawn wheel of rays and the gauge of poured coins. The edge of its light on the ground: view/plots/rings.ts.
 */
import * as THREE from 'three';
import type { ViewCtx } from '../types';
import { star, type Make } from './make';
import { gloss, glow, metal } from './paint';
import { glassS } from './glass';
import { Make as Bench } from './make';
import { Rig, finish, stillFrame, type Design, type Frame } from './rig';
import { Q, type TowerFx } from './fx';
import { detail } from '@/core/detail';
import { TAU, boing, clamp01 } from './toys/common';

const GOLD = metal('#ffbe3d', 0.86), RED = gloss('#ee3140', 0.6), BRIGHT = glow('#ffe08a', 0.4, 0.7), CREAM = gloss('#fff3dc', 0.5);
/** how far in front of the flame it hangs, and how large it is */
const AHEAD = 4, SIZE = 0.78, UP: [number, number, number] = [-Math.PI / 2, 0, 0];
/** lies in XZ: +Y looks at the viewer, -Z is up on the screen */
function build(b: Make, v: number): (r: Rig, f: Frame) => void {
  b.drop(0, () => b.part('ring', [0, 0, 0], () => { b.torus(GOLD, 1.3, 0.095, 0, 0, 0, { seg: 34, ry: 0.13 }); b.torus(CREAM, 1.16, 0.05, 0, 0.04, 0, { seg: 34 }); b.ring(12, 1.36, (i) => b.at([0, 0, 0], () => b.ext(i % 2 ? RED : GOLD, i % 2 ? [[-0.12, 0], [0.12, 0], [0, 0.3]] : [[-0.15, 0], [0.15, 0], [0.09, 0.26], [0, 0.55], [-0.09, 0.26]], 0.1, { b: 0 }), [Math.PI / 2, 0, 0])); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; b.ball(BRIGHT, 0.12, Math.sin(a) * 1.3, 0.12, Math.cos(a) * 1.3, { seg: 8 }); } }));
  if (v >= 2) b.drop(1, () => b.part('petals', [0, -0.16, 0], () => b.ring(6, 1.6, (i) => b.part('p' + i, [0, 0, 0], () => { b.sheet(GOLD, 4, 5, (u, w) => { const x = (u - 0.5) * 2, k = Math.sin(Math.min(1, 0.16 + w * 0.84) * Math.PI) ** 0.7; return [x * 0.56 * k, w * 1.2 - 0.12, -0.2 * w * w - 0.16 * x * x * k]; }, { len: [0.9, 1.1], edge: true }); b.ball(RED, 0.12, 0, -0.04, -0.1, { seg: 8 }); }, [1.36, 0, 0]))));
  if (v >= 3) b.drop(2, () => { b.part('lens', [0, 0.3, 0], () => b.ring(3, 2.2, () => b.at([0, 0, 0], () => { b.at([0, 0, 0], () => { b.torus(GOLD, 0.6, 0.09, 0, 0, 0, { seg: 20 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.ball(i % 2 ? RED : GOLD, 0.11, Math.sin(a) * 0.68, 0, Math.cos(a) * 0.68, { seg: 7 }); } }, [Math.PI / 2, 0, 0]); b.glass(() => b.ball(glassS('#fff2b8', 2, 0.5, 0, 0.7), [0.56, 0.56, 0.15], 0, 0, 0, { unit: true, seg: 18 })); }, UP))); b.at([0, 0.5, -3.15], () => b.part('star', [0, 0, 0], () => { b.ext(GOLD, star(5, 0.58, 0.28), 0.2, { b: 0.05 }); b.ext(glow('#ffe58a', 0.34, 0.8), star(5, 0.38, 0.18), 0.24, { b: 0 }); }), UP); });
  return (r, f) => { const g = r.j('ring'); g.ry = f.spin * 0.3; r.j('petals').ry = -f.spin * 0.16; for (let i = 0; i < 6; i++) r.j('p' + i).rx = 0.07 * Math.sin(f.t * 0.8 + i) - 0.3 * f.ant; r.j('lens').ry = f.spin * 0.38; const s = r.j('star'); s.ry = 0.5 * Math.sin(f.t * 0.9); s.y = 0.08 * Math.sin(f.t * 1.4); s.s = 0.55 + 0.45 * f.wealth; };
}
const cache = new Map<string, Design>();
export function lampDesign(v: number): Design { const key = 'lamp' + v + detail.name; let d = cache.get(key); if (!d) { const b = new Bench(key), anim = build(b, v); cache.set(key, (d = finish(b, key, 'lens', v as 1, anim))); } return d; }

const _b = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), SUN = new THREE.Color('#ffd45a'), PALE = new THREE.Color('#fff0b0');
export class LampView {
  private rig: Rig | null = null; private lvl = 0; private age = 99; private f = stillFrame({ live: true }); private flare = 9; private glow = 0; private k = 0; private at = new THREE.Vector3();
  constructor(private parent: THREE.Group) {}
  update(c: ViewCtx, fx: TowerFx): void {
    const L = c.state.lamp, l = c.def.lamp, dt = c.dt; if (!L || !l) return; this.age += dt; this.flare += dt;
    if (L.level !== this.lvl) { const first = this.f.t === 0 || L.level < this.lvl; this.rig?.dispose(); this.rig = null; this.lvl = L.level; if (L.level > 0) { this.rig = new Rig(lampDesign(Math.min(3, L.level)), false); this.rig.root.scale.setScalar(SIZE); this.parent.add(this.rig.root); this.rig.upgrade = true; this.age = first ? 99 : 0; } }
    const f = this.f, near = c.localSlots.some((s) => c.state.heroes[s]?.nearLamp); this.glow += ((near && L.cost > 0 ? 1 : 0) - this.glow) * (1 - Math.exp(-9 * dt)); f.t = c.engine.time; f.dt = dt; f.spin += dt * (1 + 4 * Math.exp(-this.age * 1.6) + 8 * Math.exp(-this.flare * 1.2)); f.ant = this.glow; const spare = L.level >= 3 && !L.spare ? 0 : 1; f.wealth += (spare - f.wealth) * (1 - Math.exp(-3 * dt));
    { const cam = c.engine.camera; _b.copy(cam.position).sub(l as THREE.Vector3).normalize(); _x.set(1, 0, 0).applyQuaternion(cam.quaternion); _z.crossVectors(_x, _b).normalize(); _x.crossVectors(_b, _z); this.at.copy(l as THREE.Vector3).addScaledVector(_b, AHEAD); }
    const r = this.rig; if (r) { r.root.position.copy(this.at); r.root.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _b, _z)); r.age = this.age < 1 ? this.age : 99; r.data.hover = this.glow * 0.8; r.data.flash = Math.max(0, 1 - this.age * 2.5, 1 - this.flare * 1.6); r.resetPose(); r.d.anim(r, f, null); r.update(); }
    // the wheel of light behind the flame: grows with every step, breathes, turns slowly
    const hp = clamp01(c.state.lampHp / Math.max(1, c.state.lampMaxHp)), n = 0.55 + 0.45 * c.engine.night; if (L.level > 0 && hp > 0) { const s = (1.9 + L.level * 0.6) * (1 + 0.03 * Math.sin(f.t * 1.7) + 0.35 * Math.max(0, boing(this.age, 4, 2)) + 0.6 * Math.exp(-this.flare * 2)); fx.sprite(Q.HALO, this.at, s, SUN, 0.34 * n * (0.6 + 0.4 * hp), 8 + L.level * 2, f.t * 0.07, -0.8); fx.sprite(Q.HALO, this.at, s * 0.62, PALE, 0.36 * n, 8 + L.level * 2, -f.t * 0.09, -0.7); }
    // coins poured in: a band of gold closes round the flame
    const k = L.cost > 0 ? Math.min(1, L.poured / L.cost) : 0; this.k = k < this.k - 0.02 ? k : this.k + (k - this.k) * (1 - Math.exp(-18 * dt)); const show = Math.max(this.glow, k > 0 ? 0.5 : 0); if (show > 0.02 && L.cost > 0) fx.sprite(Q.GAUGE, this.at, 1.0 * (0.7 + 0.3 * show), SUN, show * 1.2, this.k, 0, 0.6);
  }
  lampup(): void { this.age = 0; }
  flared(): void { this.flare = 0; }
  dispose(): void { this.rig?.dispose(); this.rig = null; }
}
