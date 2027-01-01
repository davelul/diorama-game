/**
 * THE HEARTH: a splinter of a star burning over a stone cradle, the one thing every island has to keep alight.
 *
 * In a level's art.ts:
 *     import { Hearth } from '@/view/hearth';
 *     const hearth = new Hearth(ctx.engine, { at: [LAMP.x, LAMP.y, LAMP.z], cradle: 'altar', foot: groundY });   group.add(hearth.group);
 *     update(dt) { hearth.update(dt); }      onLamp(hp, age) { hearth.health(hp, age); }      dispose() { hearth.dispose(); }
 * That is all: the star lights its surroundings itself (remove the old lamp's light), and the game finds it (`Hearth.near(def.lamp)`) to show improvements, the flare, coins poured in.
 * Forms and sizes: cradle.ts. What suits each island: SPOTS below; `Hearth.for(engine, def, ground)` builds straight from that list. A level that has none yet is lent a bare star by the game (view/towers/lamp.ts).
 *
 * `at` is the HEART of the star. Keep a ball of 1.8 × size round it free of walls (flames reach 3.4 × size up the screen; 2.9 × size from the third improvement: rings and blades), and nothing in front of it as seen from the play camera.
 * Cost: cradle 1 draw call (+1 shadow) in the towers' material, star 1, fire 1. About 6k triangles together. No update, no light, no shadow beyond that.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import type { LevelDef } from '@/levels/types';
import { Rig } from '../towers/rig';
import { cradle, type CradleKind } from './cradle';
import { Crystals, crystalMaterial, starBody, sunDisc, type CrystalMaterial, type V3 } from './crystal';
import { StarFire } from './fire';
export { Crystals, crystalMaterial, starBody, sunDisc, tintOf, newTint, GLYPHS, KIND } from './crystal';
export { claw, slab, band, STONE, STONE_LOW, INLAY, GOLD, GOLD_LIGHT, GOLD_DEEP, type CradleKind } from './cradle';
export { StarFire } from './fire';

export interface HearthOpts { /** the heart of the star */ at: V3; cradle?: CradleKind; /** height the cradle stands on (altar) */ foot?: number; /** 1 = a star 3.4 tall, 2.2 wide */ size?: number; /** turn of the cradle, radians */ turn?: number; /** strength of the light it throws, 0 = none */ light?: number; /** reach of that light */ reach?: number; /** more crystal in the same draw call: `c` is at the cradle's foot, unscaled, the heart at height R */ extra?: (c: Crystals, R: number) => void }
/** What suits each island, and why (docs/round4/world.md 2.2 has what the island adds round it). `lift`: the star's heart over def.lamp; `out`: pulled toward the viewer (+z), so that it stands free of the wall behind it; `at`: exactly here instead. */
export const SPOTS: Record<string, { cradle: CradleKind; size: number; lift?: number; out?: number; at?: V3; turn?: number; /** where the bare star hangs as long as the level has not built its Hearth */ lent?: V3; note: string }> = {
  cove: { cradle: 'crown', size: 1.3, at: [21.4, 9.01, -14.6], lent: [21.1, 9.01, -10.9], note: 'The lighthouse broke off at its gallery; the star burns in an open crown of four stone ribs on the stump, low enough to be in the picture at the end of the road. All of it is ready in view/hearth/beacon.ts (tower, star, beams).' },
  mill: { cradle: 'altar', size: 0.62, lift: 0.7, out: 1.6, note: 'A small altar in the yard before the mill door, where the lantern hung.' },
  stave: { cradle: 'crescent', size: 0.6, at: [0.08, 5.9, -6.74], turn: -0.42, note: 'In the gable of the porch between the two dragon heads, where the cross was. The road ends under it, so nothing may stand on the steps.' },
  aurora: { cradle: 'crescent', size: 0.8, lift: 0.9, note: 'The ship carries it as her figurehead: the moon is fixed to the bow.' },
  garden: { cradle: 'crescent', size: 0.85, out: 1.1, note: 'The round window becomes the moon that holds it.' },
  oasis: { cradle: 'crown', size: 0.9, lift: 0.3, note: 'The white dome goes; the star floats over the open balcony of the minaret.' },
  temple: { cradle: 'altar', size: 0.85, lift: 0.9, out: -0.6, note: 'The great altar at the top of the steps: the picture of what a Hearth is. Clear of the last step, where the monsters stop.' },
  raincity: { cradle: 'crown', size: 1.1, lift: 4.2, out: -1.6, note: 'Over the clock, where the bell hung. (Or a crescent before the dial, if the tower keeps its roof.)' },
  forge: { cradle: 'none', size: 0.8, out: 0.5, note: 'In the mouth of the furnace: here it is a hearth in the plain sense of the word.' },
  aquarium: { cradle: 'altar', size: 0.8, lift: 0.3, out: -1.4, note: 'In a niche of the palace front, with half a pearl shell behind it as a fan.' },
  clouds: { cradle: 'crown', size: 1, lift: 0.6, note: 'On the observatory, whose golden dome has opened like a flower.' },
  workshop: { cradle: 'altar', size: 1.25, note: 'The last fortress, where stars were forged: the largest altar of all.' },
};

const all = new Set<Hearth>(), _c = new THREE.Color();
const damp = (a: number, b: number, k: number, dt: number): number => b + (a - b) * Math.exp(-k * dt), clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** out with a little too much enthusiasm */
const pop = (u: number): number => { u = clamp01(u) - 1; return 1 + u * u * (3.1 * u + 2.1); };

export class Hearth {
  readonly group = new THREE.Group(); /** the heart of the star in the world, where it is now */ readonly heart = new THREE.Vector3();
  readonly size: number; readonly R: number; readonly kind: CradleKind;
  private star: CrystalMaterial; private mesh: THREE.Mesh; private fire: StarFire; private rig: Rig; private lamp: LogicalLight | null = null; private power: number;
  private hp = 1; private want = 1; private hit = 99; private lv = 0; private born = [99, 99, 99]; private spare = true; private spareK = 0; private flareT = 99; private joyT = 99; private t = Math.random() * 9; private spin = 1; private hover = 0;
  constructor(private engine: Engine, o: HearthOpts) {
    const s = (this.size = o.size ?? 1), kind = (this.kind = o.cradle ?? 'altar'); this.R = kind === 'altar' ? Math.max(3.1, o.foot === undefined ? 3.6 : (o.at[1] - o.foot) / s) : 3; this.power = o.light ?? 1;
    const c = new Crystals(), d = cradle(kind, this.R, c), g = this.group; o.extra?.(c, this.R); g.name = 'hearth'; g.position.set(o.at[0], o.at[1] - this.R * s, o.at[2]); g.rotation.y = o.turn ?? 0; g.scale.setScalar(s);
    sunDisc(c); c.star(() => starBody(c)); // and four large shards on one clear path, a quarter of the health each
    for (let i = 0; i < 4; i++) c.lives(0.12 + 0.22 * i, () => c.orbit({ r: 2.3, a: (i / 4) * 6.283 + 0.5, y: 0.35, speed: 0.42, tilt: 0.24, spin: 0.7, bob: 0.1 }, () => c.gem({ up: 0.62, down: 0.44, r: 0.2, n: 4, hull: 0.035 })));
    c.step(4, () => c.star(() => starBody(c, 0.40, { hull: 0.045 }), 0.40, 3.5));
    this.star = crystalMaterial(s, 0.9); this.star.heart.set(0, this.R, 0); this.mesh = new THREE.Mesh(c.build(), this.star.material); this.mesh.frustumCulled = false; this.mesh.name = 'hearth star'; g.add(this.mesh);
    this.rig = new Rig(d); g.add(this.rig.root); if (kind === 'none') this.rig.solid.castShadow = false; this.fire = new StarFire(this.star, s); g.add(this.fire.mesh);
    if (this.power > 0) this.lamp = engine.lights.add({ x: o.at[0], y: o.at[1], z: o.at[2], color: '#8fd4ff', intensity: 0, radius: (o.reach ?? 9) * Math.sqrt(s), priority: 4 }); all.add(this); this.heart.set(...o.at); this.update(0);
  }
  /** straight from SPOTS. `ground` = height of the floor under the star, for altars */
  static for(engine: Engine, def: Pick<LevelDef, 'id' | 'lamp'>, ground?: number, o: Partial<HearthOpts> = {}): Hearth { const q = SPOTS[def.id] ?? { cradle: 'altar', size: 1 }; return new Hearth(engine, { at: Hearth.spot(def), cradle: q.cradle, size: q.size, turn: q.turn, foot: ground, ...o }); }
  /** where SPOTS puts the heart of the star on this island */
  static spot(def: Pick<LevelDef, 'id' | 'lamp'>): V3 { const q = SPOTS[def.id], l = def.lamp; return q?.at ?? [l.x, l.y + (q?.lift ?? 0), l.z + (q?.out ?? 0)]; }
  /** the one that burns at this spot, if the level has built one */
  static near(p: { x: number; z: number }, r = 6): Hearth | null { let b: Hearth | null = null, d = r * r; for (const h of all) { const q = (h.heart.x - p.x) ** 2 + (h.heart.z - p.z) ** 2; if (q < d) { d = q; b = h; } } return b; }
  /** health 0..1 and seconds since it was last hurt: the level's `onLamp` */
  health(hp: number, age = 99): void { this.want = hp; if (age < this.hit || age < 0.05) this.hit = age; }
  /** improvements 0..3, and whether the spare star over it is still there. `quiet`: no show (somebody joined late) */
  improve(level: number, spare = true, quiet = false): void { if (level !== this.lv) { for (let i = 0; i < 3; i++) if (level > i && this.lv <= i) this.born[i] = quiet ? 99 : 0; this.lv = level; } this.spare = spare; }
  /** it blazes up instead of going out */
  flare(): void { this.flareT = 0; }
  /** the island is saved: a pillar of light */
  triumph(): void { this.joyT = 0; }
  /** 0..1 somebody stands at it: it leans toward them, so to speak */
  set near(v: number) { this.hover = v; }
  update(dt: number): void {
    const S = this.star, st = S.state, mv = S.move, E = this.engine; this.t += dt; this.hit += dt; this.flareT += dt; this.joyT += dt; this.hp = damp(this.hp, this.want, this.want < this.hp ? 9 : 2.5, dt); if (dt === 0) this.hp = this.want; const hp = this.hp; S.health(hp);
    // the heartbeat: slow and deep when it is well, quick and shallow when it is failing
    const rate = 0.55 + 1.5 * (1 - hp) ** 2, ph = (mv.x * rate) % 1, beat = Math.exp(-ph * 5) + 0.45 * Math.exp(-((ph + 0.78) % 1) * 7), low = clamp01((0.34 - hp) / 0.3), fl = Math.exp(-this.flareT * 1.7) * (1 - Math.exp(-this.flareT * 30)) * 1.15, joy = clamp01(this.joyT * 2) * Math.exp(-Math.max(0, this.joyT - 3) * 0.6), out = hp <= 0.001 ? 1 : 0;
    const gut = low * (0.5 + 0.5 * Math.sin(this.t * 23) * Math.sin(this.t * 7.3)) * 0.35; st.x = (beat - gut) * (1 - out); st.y = Math.max(0, 1 - this.hit * 2.6) * +(this.hit < 2); st.z = fl + 0.25 * joy; this.spin = damp(this.spin, (0.25 + 0.75 * hp) * (1 + 0.5 * this.hover) * (1 - out) + 7 * fl, 4, dt); mv.y += dt * this.spin; mv.z += dt * this.spin * 0.34; mv.w = damp(mv.w, out * 1.15 + low * 0.28 - 0.07 * Math.sin(this.t * 1.25) * (1 - out), 3, dt); if (dt === 0) mv.w = 0;
    for (let i = 0; i < 3; i++) this.born[i] += dt; const k = (i: number): number => (this.lv > i ? pop(this.born[i] / 0.7) : 0); S.steps.set(k(0), k(1), k(2), (this.spareK = damp(this.spareK, this.lv >= 3 && this.spare ? 1 : 0, 6, dt))); S.tick(E, dt); this.fire.more.y = this.lv; this.fire.more.z = Math.max(joy, fl * 0.8); this.fire.more.w = this.flareT < 2 ? Math.exp(-this.flareT * 2.1) : this.joyT < 4.2 ? Math.exp(-(this.joyT % 1.4) * 2.1) : 0;
    const r = this.rig, a = mv.y; r.resetPose(); { const q = r.j('r1'), n = k(0); q.s = Math.max(0.001, n); q.rx = 0.20 + 0.06 * Math.sin(this.t * 0.37); q.rz = 0.13 * Math.cos(this.t * 0.29); q.ry = a * 0.5; q.y = -0.80 - mv.w; } { const q = r.j('r2'), n = k(1); q.s = Math.max(0.001, n); q.ry = -a * 0.24; q.rx = 0.07 * Math.sin(this.t * 0.5); q.rz = 0.07 * Math.cos(this.t * 0.41); q.y = -0.5 - mv.w; } { const q = r.j('r3'), n = k(2); q.s = Math.max(0.001, n); q.ry = a * 0.3; q.y = 0.08 * Math.sin(this.t * 1.1) - mv.w; } r.data.flash = Math.max(0, 0.9 * fl, ...this.born.map((b) => 1 - b * 2.5)); r.data.hover = this.hover * 0.6; r.update();
    this.group.updateWorldMatrix(true, false); this.heart.copy(S.heart); this.heart.y -= mv.w; this.heart.applyMatrix4(this.group.matrixWorld);
    if (this.lamp) { const n = E.night; this.lamp.pos.copy(this.heart); this.lamp.color.copy(S.tint.light).lerp(_c.setRGB(1, 1, 1), 0.12 + 0.3 * fl); this.lamp.intensity = this.power * (1 - out) * (1.6 + 7.5 * n) * (0.45 + 0.55 * hp) * (1 + 0.16 * st.x + 2.2 * fl + joy) * (1 + 0.15 * this.lv); }
  }
  dispose(): void { all.delete(this); if (this.lamp) this.engine.lights.remove(this.lamp); this.rig.dispose(); this.fire.dispose(); this.mesh.geometry.dispose(); this.star.material.dispose(); this.group.removeFromParent(); }
}
