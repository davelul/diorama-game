/**
 * What every drawing of the night shares: the toolbox of the tower game (Core: particles, debris, ribbons, decals, letters) and the batches of this one.
 * One Kit per run, `kitOf(ctx)` finds it; `crowd` uses it for the shake of its camera and for bits and pieces of the bosses.
 */
import * as THREE from 'three';
import { Core } from '@/view/fx/core';
import { col, vfxSettings } from '@/view/fx/common';
import type { ViewCtx } from '@/view/types';
import type { SwarmHero } from '../../types';
import type { SwarmCtx } from '../types';
import { Flats } from './flats';
import { GUARD, uGuard } from './guard';
import { Glims } from './glims';
import { Numbers } from './numbers';
import { PK, Paint } from './paint';
import { Lit, placeShapes, smallShapes, thingShapes } from './shapes';

/** a flat shape or a drawing on the ground that lives for a moment. Follows a figure when `to` >= 0. */
interface Moment { flat: boolean; over: boolean; kind: number; how: number; x: number; y: number; z: number; rot: number; sx: number; sy: number; hz: number; c1: THREE.Color; c2: THREE.Color; a: number; seed: number; p0: number; p1: number; p2: number; p3: number; to: number; ox: number; oz: number; t: number; dur: number; grow: number; spin: number }
const V = new THREE.Vector3();
export const WHITE = col('#ffffff');
export const TAU = 6.2832;
export const smoothstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Kit {
  readonly core: Core;
  /** drawings on the ground: ours, and danger above everything */ readonly under: Paint; readonly over: Paint;
  /** flat shapes in the air, and those of the enemy above everything */ readonly flats: Flats; readonly top: Flats;
  readonly glims: Glims; /** what flies */ readonly small: Lit; /** what lies about */ readonly things: Lit; /** what one walks to */ readonly places: Lit;
  readonly numbers: Numbers; readonly calm = { value: 0 };
  /** how hard the ground shakes right now, 0..1, already multiplied by the player's setting. The camera reads it. */ shake = 0; private jolt = 0;
  /** 0..1, how far the colour has gone out of everything (the deep bell). The view reads it. */ pale = 0;
  /** 0..1, how much is going on: the more, the less each single thing is allowed to say */ busy = 0; private noise = 0;
  /** the slot whose eyes these are */ slot = 0;
  private list: Moment[] = []; private pool: Moment[] = []; private seen: SwarmCtx['seen']; private ctx: SwarmCtx;
  constructor(ctx: SwarmCtx) {
    this.ctx = ctx; this.seen = ctx.seen; this.slot = ctx.slot; const s = ctx.engine.scene; this.core = new Core({ engine: ctx.engine, def: ctx.stage.land, art: ctx.art } as unknown as ViewCtx);
    this.under = new Paint(s, 200, 11, this.calm, 'swarm-ground'); this.over = new Paint(s, 120, 60, this.calm, 'swarm-danger', true); this.flats = new Flats(s, 900, 46, this.calm, 'swarm-flats'); this.top = new Flats(s, 260, 62, this.calm, 'swarm-top'); this.glims = new Glims(s, 900, 48);
    this.small = new Lit(s, smallShapes(), 700, 'swarm-small', false); this.things = new Lit(s, thingShapes(), 90, 'swarm-things'); this.places = new Lit(s, placeShapes(), 24, 'swarm-places'); this.numbers = new Numbers(this.core.texts);
    // the particles of the tower game, thinned out over the figures (this Core is ours alone)
    const m = this.core.sprites.mesh.material as THREE.ShaderMaterial; m.uniforms.uGuard = uGuard; m.name = 'swarm-sprites'; m.fragmentShader = m.fragmentShader.replace('void main(){', `${GUARD}void drawn(){`) + '\nvoid main(){ drawn(); gl_FragColor *= guard(); }';
  }
  /** height of the ground (or the water on it) */
  y(x: number, z: number): number { return this.core.ground.surface(x, z); }
  /** is it in the picture, with a margin */
  near(x: number, z: number, m = 1): boolean { const s = this.seen; return Math.abs(x - s.x) < s.hx + m && Math.abs(z - s.z) < s.hz + m; }
  /** friends are drawn quieter than oneself */
  loud(by: number): number { return by < 0 || by === this.slot ? 1 : 0.6; }
  /** solid things of ours are small while they pass over one's own figure and grow as they leave it: 0.35 to 1 */
  room(x: number, z: number): number { const h = this.hero(this.slot); if (!h) return 1; const dx = x - this.hx(h), dz = z - this.hz(h) - 0.3; return 0.35 + 0.65 * smoothstep(0.6, 1.9, Math.sqrt(dx * dx + dz * dz)); }
  hero(by: number): SwarmHero | undefined { return by >= 0 ? this.ctx.state.heroes[by] : undefined; }
  hx(h: SwarmHero): number { return h.px + (h.x - h.px) * this.ctx.alpha; }
  hz(h: SwarmHero): number { return h.pz + (h.z - h.pz) * this.ctx.alpha; }
  /** the ground jumps; the farther away, the less */
  bump(x: number, z: number, k: number): void { const s = this.seen, d = Math.sqrt((x - s.x) ** 2 + (z - s.z) ** 2), v = k * Math.max(0, 1 - d / 34); if (v > this.jolt) this.jolt = v; }
  /** counts what happens, for `busy` */
  tick(n = 1): void { this.noise += n; }

  private take(): Moment { const m = this.list.length >= 260 ? this.list.shift()! : this.pool.pop() ?? ({} as Moment); this.list.push(m); m.to = -1; m.ox = m.oz = m.t = m.grow = m.spin = m.hz = 0; m.p0 = m.p1 = m.p2 = m.p3 = 0; m.seed = Math.random(); m.over = false; m.a = 1; return m; }
  /** a flat shape that lives `dur` seconds; what it returns may be changed right away (delay: t = -0.1, to = slot to follow) */
  flat(kind: number, how: number, x: number, y: number, z: number, rot: number, sx: number, sy: number, c1: THREE.Color, c2: THREE.Color, dur: number, p0 = 0, p1 = 0, p2 = 0, p3 = 0): Moment { const m = this.take(); m.flat = true; m.kind = kind; m.how = how; m.x = x; m.y = y; m.z = z; m.rot = rot; m.sx = sx; m.sy = sy; m.c1 = c1; m.c2 = c2; m.dur = dur; m.p0 = p0; m.p1 = p1; m.p2 = p2; m.p3 = p3; return m; }
  /** the same for a drawing on the ground */
  mark(kind: number, x: number, z: number, r: number, c1: THREE.Color, c2: THREE.Color, dur: number, p0 = 0, p1 = 0): Moment { const m = this.take(); m.flat = false; m.kind = kind; m.how = 0; m.x = x; m.y = 0; m.z = z; m.rot = 0; m.sx = r; m.sy = r; m.c1 = c1; m.c2 = c2; m.dur = dur; m.p0 = p0; m.p1 = p1; return m; }
  /** a ring that runs outward over the ground */
  ring(x: number, z: number, r: number, c1: THREE.Color, dur = 0.45, c2: THREE.Color = WHITE, tails = 0, delay = 0): Moment { const m = this.mark(PK.WAVE, x, z, r, c1, c2, dur, tails); m.t = -delay; return m; }

  begin(c: SwarmCtx): void {
    this.ctx = c; this.seen = c.seen; this.slot = c.slot; this.calm.value = vfxSettings.reduceFlashes ? 1 : 0; this.core.begin(c.dt); this.noise *= Math.exp(-3 * c.dt); this.busy = Math.min(1, this.noise / 60); this.jolt *= Math.exp(-7 * c.dt); this.shake = this.jolt * vfxSettings.shake;
  }
  /** where the figures stand in the picture: a quarter is the most that may lie over one's own, half over a friend's */
  private guard(): void {
    const cam = this.ctx.engine.camera, l = this.ctx.state.heroes; cam.updateMatrixWorld(); const f = cam.projectionMatrix.elements[5];
    for (let i = 0; i < 4; i++) { const g = uGuard.value[i], h = l[i]; if (!h || h.state !== 'alive' || (h.hero === 'saga' && h.ultT > 0)) { g.set(9, 9, 0.01, 1); continue; } const x = this.hx(h), z = this.hz(h); V.set(x, this.y(x, z) + 0.85, z).applyMatrix4(cam.matrixWorldInverse); const r = f * 1.15 / Math.max(1, -V.z); V.applyMatrix4(cam.projectionMatrix); g.set(V.x, V.y, r, h.id === this.slot ? 0.22 : 0.5); }
  }
  end(dt: number): void {
    this.guard();
    let w = 0; const l = this.list;
    for (let i = 0; i < l.length; i++) {
      const m = l[i]; m.t += dt; if (m.t >= m.dur) { this.pool.push(m); continue; } l[w++] = m; if (m.t < 0) continue; let x = m.x, z = m.z; const h = this.hero(m.to); if (h) { x = this.hx(h) + m.ox; z = this.hz(h) + m.oz; } if (!this.near(x, z, Math.max(m.sx, m.sy, m.hz) + 1)) continue; const k = m.t / m.dur, g = 1 + m.grow * k;
      if (m.flat) (m.over ? this.top : this.flats).push(m.kind, m.how, x, m.y + (h ? this.y(x, z) : 0), z, m.rot + m.spin * m.t, m.sx * g, m.sy * g, m.c1, m.c2, m.a, k, m.seed, m.p0, m.p1, m.p2, m.p3);
      else (m.over ? this.over : this.under).push(m.kind, x, this.core.ground.y(x, z), z, m.sx * g, m.c1, m.c2, m.a, k, m.t, m.seed, m.p0, m.p1, m.rot, m.hz);
    } l.length = w;
    this.numbers.update(dt); this.core.end(dt); this.under.flush(); this.over.flush(); this.flats.flush(); this.top.flush(); this.glims.flush(); this.small.flush(); this.things.flush(); this.places.flush();
  }
  dispose(): void { this.core.dispose(); for (const o of [this.under, this.over, this.flats, this.top, this.glims, this.small, this.things, this.places]) o.dispose(); this.list.length = 0; }
}

const kits = new WeakMap<SwarmCtx, Kit>();
/** null until the effects are built (they come after the crowd) */
export const kitOf = (c: SwarmCtx): Kit | null => kits.get(c) ?? null;
export function makeKit(c: SwarmCtx): Kit { const k = new Kit(c); kits.set(c, k); return k; }
export function dropKit(c: SwarmCtx): void { kits.get(c)?.dispose(); kits.delete(c); }
