/**
 * What the Lamp wears. Every diorama has its own Lamp, so this is a set of things that float round the flame and fit any of them:
 * step 1 a golden sun ring · step 2 petals of polished brass that throw the light down · step 3 three great lenses and a star; the star goes dark once it has saved the Lamp.
 * One opaque, one glass draw call. Behind the flame a drawn wheel of rays, on the ground a gauge for the coins poured in and the edge of the light (view/plots/rings.ts).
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
function build(b: Make, v: number): (r: Rig, f: Frame) => void {
  b.drop(0, () => b.part('ring', [0, 0, 0], () => { b.torus(GOLD, 1.3, 0.075, 0, 0, 0, { seg: 34, ry: 0.11 }); b.torus(CREAM, 1.3, 0.05, 0, 0.12, 0, { seg: 34 }); b.ring(12, 1.38, (i) => b.at([0, 0, 0], () => b.ext(i % 2 ? RED : GOLD, i % 2 ? [[-0.1, 0], [0.1, 0], [0, 0.3]] : [[-0.13, 0], [0.13, 0], [0.08, 0.26], [0, 0.52], [-0.08, 0.26]], 0.09, { b: 0 }), [Math.PI / 2, 0, 0])); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; b.ball(BRIGHT, 0.1, Math.sin(a) * 1.3, 0.12, Math.cos(a) * 1.3, { seg: 8 }); } }));
  if (v >= 2) b.drop(1, () => b.part('petals', [0, -0.1, 0], () => b.ring(6, 1.72, (i) => b.part('p' + i, [0, 0, 0], () => { b.sheet(GOLD, 4, 5, (u, w) => { const x = (u - 0.5) * 2, k = Math.sin(Math.min(1, 0.16 + w * 0.84) * Math.PI) ** 0.7; return [x * 0.5 * k, w * 1.1 - 0.12, 0.34 * w * w + 0.12 * x * x * k - 0.1]; }, { len: [0.9, 1.1], edge: true }); b.ball(RED, 0.11, 0, -0.12, -0.08, { seg: 8 }); }, [0.35, 0, 0]))));
  if (v >= 3) b.drop(2, () => { b.part('lens', [0, 0.15, 0], () => b.ring(3, 2.35, () => { b.at([0, 0, 0], () => { b.torus(GOLD, 0.56, 0.08, 0, 0, 0, { seg: 20 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.ball(i % 2 ? RED : GOLD, 0.1, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, { seg: 7 }); } }, [Math.PI / 2, 0, 0]); b.glass(() => b.ball(glassS('#fff2b8', 2, 0.5, 0, 0.7), [0.52, 0.52, 0.14], 0, 0, 0, { unit: true, seg: 18 })); })); b.part('star', [0, 1.95, 0], () => { b.ext(GOLD, star(5, 0.52, 0.25), 0.2, { b: 0.05 }); b.ext(glow('#ffe58a', 0.34, 0.8), star(5, 0.34, 0.16), 0.24, { b: 0 }); }); });
  return (r, f) => { const k = Math.sin(f.t * 1.1) * 0.06; const g = r.j('ring'); g.ry = f.spin * 0.35; g.y = -0.35 + k; g.rx = 0.06 * Math.sin(f.t * 0.7); r.j('petals').ry = -f.spin * 0.18; r.j('petals').y = k * 0.8; for (let i = 0; i < 6; i++) r.j('p' + i).rx = 0.28 * Math.sin(f.t * 0.8) * 0.4 - 0.4 * f.ant; r.j('lens').ry = f.spin * 0.42; r.j('lens').y = 0.12 * Math.sin(f.t * 0.9); const s = r.j('star'); s.ry = f.spin * 1.1; s.y = 0.1 * Math.sin(f.t * 1.4); s.s = 0.55 + 0.45 * f.wealth; };
}
const cache = new Map<string, Design>();
export function lampDesign(v: number): Design { const key = 'lamp' + v + detail.name; let d = cache.get(key); if (!d) { const b = new Bench(key), anim = build(b, v); cache.set(key, (d = finish(b, key, 'lens', v as 1, anim))); } return d; }

const SUN = new THREE.Color('#ffd45a'), PALE = new THREE.Color('#fff0b0');
export class LampView {
  private rig: Rig | null = null; private lvl = 0; private age = 99; private f = stillFrame({ live: true }); private flare = 9; private glow = 0;
  constructor(private parent: THREE.Group) {}
  update(c: ViewCtx, fx: TowerFx): void {
    const L = c.state.lamp, l = c.def.lamp, dt = c.dt; if (!L || !l) return; this.age += dt; this.flare += dt;
    if (L.level !== this.lvl) { const first = this.f.t === 0 || L.level < this.lvl; this.rig?.dispose(); this.rig = null; this.lvl = L.level; if (L.level > 0) { this.rig = new Rig(lampDesign(Math.min(3, L.level))); this.rig.root.position.set(l.x, l.y, l.z); this.rig.root.rotation.y = c.def.camera.yaw * (Math.PI / 180); this.rig.root.updateMatrixWorld(true); this.parent.add(this.rig.root); this.rig.upgrade = true; this.age = first ? 99 : 0; } }
    const f = this.f, near = c.localSlots.some((s) => c.state.heroes[s]?.nearLamp); this.glow += ((near && L.cost > 0 ? 1 : 0) - this.glow) * (1 - Math.exp(-9 * dt)); f.t = c.engine.time; f.dt = dt; f.spin += dt * (1 + 4 * Math.exp(-this.age * 1.6) + 8 * Math.exp(-this.flare * 1.2)); f.ant = this.glow; const spare = L.level >= 3 && !L.spare ? 0 : 1; f.wealth += (spare - f.wealth) * (1 - Math.exp(-3 * dt));
    const r = this.rig; if (r) { r.age = this.age < 1 ? this.age : 99; r.data.hover = this.glow * 0.8; r.data.flash = Math.max(0, 1 - this.age * 2.5, 1 - this.flare * 1.6); r.resetPose(); r.d.anim(r, f, null); r.update(); }
    // the wheel of light behind the flame: grows with every step, breathes, turns slowly
    const hp = clamp01(c.state.lampHp / Math.max(1, c.state.lampMaxHp)), n = 0.55 + 0.45 * c.engine.night; if (L.level > 0 && hp > 0) { const s = (1.7 + L.level * 0.75) * (1 + 0.03 * Math.sin(f.t * 1.7) + 0.35 * Math.max(0, boing(this.age, 4, 2)) + 0.6 * Math.exp(-this.flare * 2)); fx.sprite(Q.HALO, l, s, SUN, 0.34 * n * (0.6 + 0.4 * hp), 8 + L.level * 2, f.t * 0.07, -0.8); fx.sprite(Q.HALO, l, s * 0.62, PALE, 0.36 * n, 8 + L.level * 2, -f.t * 0.09, -0.7); }
  }
  lampup(): void { this.age = 0; }
  flared(): void { this.flare = 0; }
  dispose(): void { this.rig?.dispose(); this.rig = null; }
}
