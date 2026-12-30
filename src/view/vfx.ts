/**
 * VFX hub. Other systems call burst/ring/text/addShake (safe at any time) or, for richer things, `vfx.fx` + the recipes in ./fx/recipes.
 * Everything visible shares six draw calls: sprites, light solids, rich solids, decals, ribbons, text (+ weather).
 */
import * as THREE from 'three';
import { EF, HF, type Enemy, type SimEvent } from '@/sim/types';
import type { MechShape } from '@/levels/types';
import { Path } from '@/sim/path';
import type { ViewCtx, ViewSystem } from './types';
import { col, rnd, vfxSettings } from './fx/common';
import { Core } from './fx/core';
import { D } from './fx/decals';
import * as R from './fx/recipes';
import { RB } from './fx/ribbons';
import { RS, SH } from './fx/shapes';
import { Q, mulQ, yawQ } from './fx/solids';
import type { SpriteDef } from './fx/sprites';

export { vfxSettings } from './fx/common';
export interface BurstOpts { x: number; y: number; z: number; count?: number; color?: string; color2?: string; speed?: number; size?: number; life?: number; gravity?: number; up?: number; spread?: number; kind?: 'dust' | 'spark' | 'smoke' | 'lint' | 'splinter' | 'button' | 'petal' | 'ice' | 'fire' | 'star' | 'splash' }

/** letterpress ink colours for damage by source */
const INK: Record<string, string> = { arrow: '#fff6e2', bolt: '#fff6e2', needle: '#fff6e2', melee: '#fff6e2', thorn: '#e9d3a8', blast: '#ffdc9a', mech: '#ffdc9a', fire: '#ffb067', beam: '#ffe07a', spark: '#bcd9ff', frost: '#d3ecff', smoke: '#dcc8f5' };
const tmp: Enemy[] = [];

export class Vfx implements ViewSystem {
  /** camera shake request, 0..1 */
  shake = 0;
  /** the effect toolbox; null until the first system touched it */
  fx: Core | null = null;
  /** standing props with a life of their own: map pins (ping) and Tinn's banners. Drawn by projectiles.ts. */
  pins: { x: number; z: number; t: number; c: THREE.Color }[] = []; banners: { x: number; z: number; t: number; dir: number }[] = [];
  private ctx: ViewCtx | null = null;
  private byId = new Map<number, Enemy>(); private mapTick = -1;
  private hits = 0; private spawns = 0; private deaths = 0; private numbers = 0; private pickups = 0; private goldT = 0; private gold = 0; private paths: Path[] | null = null;
  private acc = 0; private lampFlick = -9; private warned = new Map<number, number>();
  private goldText: ReturnType<Core['texts']['add']> | null = null;

  /** called by the systems that share this toolbox; idempotent */
  init(ctx: ViewCtx): Core { this.ctx = ctx; if (!this.fx) { const c = this.fx = new Core(ctx); c.debris.onSplash = (x, y, z, s) => R.splash(c, x, y, z, 0.35 + s); } return this.fx; }

  burst(o: BurstOpts): void {
    const c = this.fx; if (!c) return; const n = o.count ?? 10, v = o.speed ?? 3, up = o.up ?? v * 0.8, s = o.size ?? 1, life = o.life ?? 1, a = o.color ? col(o.color) : null, b = o.color2 ? col(o.color2) : a; const { x, y, z } = o, r = 0.12 + (o.spread ?? 0) * 0.5;
    const g = (d: SpriteDef): SpriteDef => (o.gravity === undefined ? d : { ...d, gravity: o.gravity });
    switch (o.kind ?? 'dust') {
      case 'dust': c.puff(g(R.P.dust), n * 0.6, x, y, z, v, up * 0.7, r, s, a ?? c.dust, b === a ? null : b, 0, life); break;
      case 'spark': c.puff(g(R.P.spark), n, x, y, z, v * 1.4, up * 1.2, r, s, a, b === a ? null : b, 0, life); c.puff(R.P.flare, 1, x, y, z, 0, 0, 0, 0.7 * s, a); break;
      case 'smoke': c.puff(g(R.P.smoke), n * 0.5, x, y, z, v * 0.5, up * 0.6, r, s, a, b === a ? null : b, 0, life); break;
      case 'lint': c.puff(g(R.P.lint), n * 0.7, x, y, z, v, up, r, s, a, b, 0, life); c.puff(g(R.P.fibre), n * 0.4, x, y, z, v, up, r, s, a, b, 0, life); break;
      case 'splinter': c.toss(R.T.splinter, n * 0.4, x, y, z, v, up * 1.3, a ?? col('#d8b27c'), b ?? col('#a87842'), s); c.toss(R.T.sliver, n * 0.4, x, y, z, v, up * 1.2, a ?? col('#d8b27c'), b ?? col('#a87842'), s); c.puff(R.P.sawdust, n, x, y, z, v * 0.8, up, r, s); break;
      case 'button': c.toss(R.T.button, n, x, y, z, v, up * 1.4, a ?? R.C_BUTTONS, undefined, s); break;
      case 'petal': c.puff(g(R.P.petal), n, x, y, z, v, up, r, s, a, b, 0, life); break;
      case 'ice': c.toss(R.T.ice, n * 0.35, x, y, z, v, up * 1.2, a ?? col('#d8efff'), col('#ffffff'), s); c.puff(g(R.P.rime), n * 0.8, x, y, z, v, up, r, s, null, a, 0, life); break;
      case 'fire': c.puff(g(R.P.flame), n * 0.6, x, y, z, v * 0.5, up * 0.6, r, s, a, b, 0, life); c.puff(R.P.ember, n * 0.6, x, y, z, v, up, r, s, null, null, 0, life); break;
      case 'star': c.puff(g(R.P.foil), n * 0.8, x, y, z, v, up, r, s, a, b, 0, life); c.puff(R.P.glint, n * 0.2, x, y, z, v * 0.5, up * 0.5, r, s, a); break;
      case 'splash': R.splash(c, x, y, z, s * (0.6 + n * 0.04)); c.puff(g(R.P.drop), n, x, y, z, v, up * 1.3, r, s, a, null, 0, life); break;
    }
  }
  /** expanding ground ring */
  ring(x: number, z: number, r: number, color: string, dur = 0.6): void { this.fx?.decals.add(D.RING, x, z, r, col(color), dur, { p: 0.35 }); }
  /** floating combat text in world space */
  text(x: number, y: number, z: number, s: string, color = '#fff6e2', size = 1): void { this.fx?.texts.add(s, x, y, z, col(color), size * 0.8, 1.3, 0.95, 2); }
  addShake(a: number): void { this.shake = Math.min(1, this.shake + a * vfxSettings.shake); }
  /** light that decays over `dur` seconds and also lights smoke */
  flash(x: number, y: number, z: number, color: string, intensity: number, radius: number, dur = 0.25): void { this.fx?.flash(x, y, z, color, intensity, radius, dur); }

  private enemy(id: number, c: ViewCtx): Enemy | undefined { if (this.mapTick !== c.state.tick) { this.mapTick = c.state.tick; this.byId.clear(); for (const e of c.state.enemies) this.byId.set(e.id, e); } return this.byId.get(id); }
  /** shake falls off with distance from what the player looks at */
  private quake(a: number, x: number, z: number): void { const f = this.ctx!.engine.focus, d = Math.hypot(f.x - x, f.z - z); this.addShake(a / (1 + d * 0.045)); }

  update(ctx: ViewCtx): void {
    const c = this.init(ctx), dt = ctx.dt; c.begin(dt); this.shake = Math.max(0, this.shake - dt * 2); this.hits = this.deaths = this.pickups = this.numbers = this.spawns = 0;
    if (dt > 0) { this.enemyStatus(ctx, c, dt); this.heroes(ctx, c, dt); this.mechs(ctx); this.ambient(ctx, c, dt); }
    if (this.goldT > 0) this.goldT -= dt;
    c.end(dt);
  }

  // ------------------------------------------------------------------ continuous
  private enemyStatus(ctx: ViewCtx, c: Core, dt: number): void {
    const L = ctx.state.enemies, a = ctx.alpha, q = c.sprites.k * dt * Math.min(1, 40 / Math.max(1, L.length * 0.5)); tmp.length = 0; let lights = 0;
    const chance = (perSec: number): boolean => Math.random() < perSec * q;
    for (const e of L) {
      const f = e.flags; if (!(f & (EF.BURNING | EF.POISONED | EF.FROZEN | EF.STUNNED | EF.ASLEEP | EF.STITCHED | EF.HEALING | EF.CONFUSED | EF.ELITE | EF.BURROWED | EF.ROLLING | EF.BRITTLE))) continue;
      const x = e.px + (e.x - e.px) * a, z = e.pz + (e.z - e.pz) * a, s = R.PEST[e.type].size * e.scale, y = c.ground.y(x, z) + Math.max(0, e.alt), h = 0.45 * s;
      if (f & EF.STITCHED) tmp.push(e);
      if (f & EF.BURNING) {
        if (chance(16 + s * 5)) c.puff(R.P.flame, 1 / c.sprites.k, x, y + h * 0.9, z, 0.15, 0.7, 0.32 * s, 0.6 + s * 0.22);
        if (chance(5)) c.puff(R.P.ember, 1 / c.sprites.k, x, y + h, z, 0.5, 1.2, 0.3 * s, 0.85); if (chance(2.2)) c.puff(R.P.wisp, 1, x, y + h * 2, z, 0.2, 0.6, 0.2, 1.1, col('#7b736c'), col('#2b2826'));
        if (lights < 5) { lights++; ctx.engine.lights.flash(x, y + h + 0.6, z, col('#ff8a34'), 2.4 + Math.sin(c.now * 17 + e.id) * 0.8, 3.6, 0.7); }
      }
      if (f & EF.POISONED && chance(2.6)) c.puff(R.P.lavender, 1, x, y + h, z, 0.2, 0.5, 0.3 * s, 0.5, null, null, 0, 0.6);
      if (f & EF.CONFUSED && chance(2.4)) c.puff(R.P.wisp, 1, x, y + h * 2, z, 0.3, 0.5, 0.25 * s, 1, col('#b9c6d6'), col('#5b6a85'));
      if (f & (EF.FROZEN | EF.BRITTLE) && chance(3)) { c.puff(R.P.glint, 1, x, y + h, z, 0.1, 0.1, 0.45 * s, 0.6, col('#dff0ff')); c.puff(R.P.mist, 0.6, x, y + 0.1, z, 0.3, 0.1, 0.3 * s, 0.5); }
      if (f & EF.STUNNED) for (let i = 0; i < 3; i++) { const an = c.now * 4.2 + i * 2.094 + e.id, r = 0.34 + 0.2 * s; if (Math.random() < 1.2 * dt) c.puff(R.P.glint, 1, x + Math.cos(an) * r, y + h * 2 + 0.45, z + Math.sin(an) * r, 0, 0, 0, 0.7); c.light.push(SH.SEQUIN, x + Math.cos(an) * r, y + h * 2 + 0.42 + Math.sin(an * 2) * 0.06, z + Math.sin(an) * r, Math.sin(an * 0.7) * 0.6, 0, Math.cos(an * 0.7) * 0.6, 0.529, 0.26, 0.26, 0.26, col(R.BRASS)); }
      if (f & EF.ASLEEP && Math.random() < 0.8 * dt) c.texts.add('z', x + rnd(-0.1, 0.2), y + h * 2 + 0.3, z, col('#dfe4f6'), rnd(0.55, 0.8), 1.6, 0.8, 0);
      if (f & EF.HEALING && chance(3.5)) c.puff(R.P.firefly, 1, x, y + h, z, 0.2, 0.6, 0.4 * s, 0.6, col('#c8f090'), col('#6fae4a'));
      if (f & EF.ELITE && chance(2.2)) c.puff(R.P.glint, 1, x, y + h, z, 0.1, 0.3, 0.5 * s, 0.55, col('#ffdf95'));
      if (f & EF.ROLLING && chance(12)) c.puff(R.P.dust, 1 / c.sprites.k, x, y + 0.1, z, 0.7, 0.5, 0.2, 0.55, c.dust, null, 0, 0.7);
      if (f & EF.BURROWED) { const g = c.y(x, z); if (chance(14)) c.puff(R.P.sawdust, 2, x, g + 0.06, z, 0.9, 1.4, 0.3, 1.3, c.dust, c.dustDark); if (chance(5)) c.toss(R.T.pebble, 1, x, g + 0.06, z, 0.8, 1.9, c.dustDark, c.dust, 0.6); if (chance(5)) c.puff(R.P.dust, 1, x, g + 0.05, z, 0.4, 0.3, 0.25, 0.7, c.dust); }
    }
    if (tmp.length > 1) this.stitches(c, a);
  }
  /** Nål's stitch: visible red thread through the whole party, nearest neighbour first */
  private stitches(c: Core, a: number): void {
    let cur = tmp.pop()!; const red = col(R.THREAD);
    while (tmp.length) {
      let b = 0, bd = 1e9; for (let i = 0; i < tmp.length; i++) { const d = (tmp[i].x - cur.x) ** 2 + (tmp[i].z - cur.z) ** 2; if (d < bd) { bd = d; b = i; } }
      const n = tmp[b]; tmp[b] = tmp[tmp.length - 1]; tmp.length--;
      if (bd < 500) { const x0 = cur.px + (cur.x - cur.px) * a, z0 = cur.pz + (cur.z - cur.pz) * a, x1 = n.px + (n.x - n.px) * a, z1 = n.pz + (n.z - n.pz) * a; c.thread(x0, c.ground.y(x0, z0) + Math.max(0, cur.alt) + 0.5 * R.PEST[cur.type].size * cur.scale, z0, x1, c.ground.y(x1, z1) + Math.max(0, n.alt) + 0.5 * R.PEST[n.type].size * n.scale, z1, red, 0.042, 0.1, 0.12, 0.05); }
      cur = n;
    }
  }
  private heroes(ctx: ViewCtx, c: Core, dt: number): void {
    const a = ctx.alpha;
    for (const h of ctx.state.heroes) {
      if (h.state === 'gone') continue; const x = h.px + (h.x - h.px) * a, z = h.pz + (h.z - h.pz) * a, y = c.y(x, z);
      if (h.dashT > 0 || h.flags & HF.DASHING) { c.trail(9000 + h.id, x, y + 0.75, z, 0.42, col(R.PLAYER[h.color % 4]), 0.34, RB.STREAK, 0, 0.6); c.trail(9010 + h.id, x, y + 1.25, z, 0.13, col('#fff3dd'), 0.28, RB.STREAK, 0, 0.7); if (Math.random() < 40 * dt) c.puff(R.P.dust, 1, x, y + 0.1, z, 0.8, 0.5, 0.15, 0.7, c.dust, null, 0, 0.7); }
      if (h.state === 'down' && Math.random() < 1.6 * dt) c.puff(R.P.wisp, 1, x, y + 0.6, z, 0.05, 0.6, 0.05, 1.2);
      if (h.moving > 0.3 && dt > 0 && ctx.def.waterY !== null && c.ground.isWater(x, z)) c.wade(x, z, (h.x - h.px) * 30, (h.z - h.pz) * 30, 0.55);
      if (h.moving > 0.5 && h.state === 'alive' && !(h.flags & HF.DASHING) && Math.random() < 3.2 * dt * c.sprites.k) { if (ctx.def.waterY !== null && c.ground.y(x, z) < ctx.def.waterY - 0.02) R.splash(c, x, ctx.def.waterY, z, 0.55); else c.puff(R.P.dust, 1, x, y + 0.05, z, 0.35, 0.25, 0.1, 0.42, c.dust, null, 0, 0.6); }
      if (h.flags & HF.HASTE && Math.random() < 5 * dt) c.puff(R.P.foil, 1, x, y + 0.5, z, 0.3, 0.9, 0.35, 0.8);
      if (h.shield > 0 && Math.random() < 1.4 * dt) c.puff(R.P.glint, 1, x, y + 0.9, z, 0.1, 0.2, 0.5, 0.55, col('#ffe9c8'));
    }
    for (const s of ctx.state.soldiers) if (s.kind === 'stag') { // the Wild Hunt: a wake of cold gold light and torn leaves
      const x = s.px + (s.x - s.px) * a, z = s.pz + (s.z - s.pz) * a, y = c.y(x, z), sx = Math.sin(s.dir), sz = Math.cos(s.dir), g = col('#dff5a8'), g2 = col('#8fd06a'), k = 8000 + s.id * 4;
      c.trail(k, x - sx * 0.4, y + 1.1, z - sz * 0.4, 1.25, g2, 0.75, RB.LIGHT, 1.5, 0.8); c.trail(k + 1, x + sz * 0.55, y + 2.1, z - sx * 0.55, 0.16, g, 0.6, RB.LIGHT, 4, 1); c.trail(k + 2, x - sz * 0.55, y + 2.1, z + sx * 0.55, 0.16, g, 0.6, RB.LIGHT, 4, 1); c.trail(k + 3, x, y + 0.25, z, 0.5, g, 0.9, RB.LIGHT, 1.6, 0.8);
      ctx.engine.lights.flash(x, y + 1.8, z, g, 16, 9, 3);
      this.acc += dt * 60 * c.sprites.k; while (this.acc > 1) { this.acc -= 1; const l = rnd(-1, 1); c.sprites.emit(Math.random() < 0.4 ? R.P.leaf : R.P.firefly, x + sz * l * 1.1, y + rnd(0.1, 2), z - sx * l * 1.1, -sx * rnd(0, 3) + sz * l * 2.4, rnd(0.6, 3), -sz * rnd(0, 3) - sx * l * 2.4, 1, Math.random() < 0.5 ? col('#b7c96a') : g, g2); if (Math.random() < 0.3) c.sprites.emit(R.P.skirt, x, y + 0.15, z, sz * l * 3, 0.5, -sx * l * 3, 0.8, c.dust); }
    }
  }

  /** states of the whole diorama: quilt over the Lamp, a Lamp in trouble, wing dust while the Hawkmoth darkens the room */
  private ambient(ctx: ViewCtx, c: Core, dt: number): void {
    const s = ctx.state, l = ctx.def.lamp, hp = s.lampHp / Math.max(1, s.lampMaxHp);
    if (s.lampShield > 0) this.quilt(c, l.x, l.y - 0.2, l.z, 1.35, 7, Math.min(1, s.lampShield / 12) * 0.55 + 0.45, 0.5);
    for (const h of s.heroes) if (h.shield > 0 && h.state === 'alive') { const x = h.px + (h.x - h.px) * ctx.alpha, z = h.pz + (h.z - h.pz) * ctx.alpha; this.quilt(c, x, c.y(x, z) + 0.85, z, 0.72, 3, 1, 0.3); }
    if (hp < 0.4 && hp > 0) { const q = (0.4 - hp) * 2.5; if (Math.random() < (1 + 3 * q) * dt) c.puff(R.P.wisp, 1, l.x, l.y + 0.35, l.z, 0.1, 0.9, 0.12, 1.3 + q, col('#8a8078'), col('#2b2725')); if (Math.random() < 0.9 * q * dt) { c.puff(R.P.spark, 6, l.x, l.y + 0.1, l.z, 2, 2.4, 0.1); c.flash(l.x, l.y + 0.3, l.z, '#ffb060', 5, 6, 0.12, 0.6); } }
    if (s.dim > 0.05) { const b = ctx.def.bounds, R2 = b.type === 'rect' ? b.hx : b.r, n = c.sprites.count(26 * s.dim * dt); for (let i = 0; i < n; i++) { const x = rnd(-1, 1) * R2, z = rnd(-1, 1) * (b.type === 'rect' ? b.hz : b.r); if (c.ground.edge(x, z) > 0) c.sprites.emit(R.P.scale, x, c.y(x, z) + rnd(3, 6), z, 0, -0.4, 0, 1.3, col('#caa860'), col('#4a3644'), 0, 1.7); } }
  }
  /** a loose ring of quilt squares, tugging at their stitches */
  private quilt(c: Core, x: number, y: number, z: number, r: number, n: number, k: number, size: number): void {
    for (let i = 0; i < n; i++) { const a = c.now * 0.9 + i / n * 6.283, s = size * k, w = 0.2 * Math.sin(c.now * 2.3 + i * 1.9), cx = Math.sin(a), cz = Math.cos(a); yawQ(a + w); const qy = Q.y, qw = Q.w; mulQ(0, qy, 0, qw, Math.sin(0.785 + w * 0.3), 0, 0, Math.cos(0.785 + w * 0.3)); c.rich.push(RS.PATCH, x + cx * r, y + 0.12 * Math.sin(c.now * 1.7 + i * 2.4), z + cz * r, Q.x, Q.y, Q.z, Q.w, s, s, s, R.C_BUTTONS[i % 6], R.C_BUTTONS[(i + 2) % 6]); }
  }

  // ------------------------------------------------------------------ mechanisms and telegraphs
  private mechs(ctx: ViewCtx): void { ctx.state.mechs.forEach((m, i) => { if (m.warnT > 0) { if (!this.warned.has(i)) { this.warned.set(i, 1); this.telegraph(ctx, i, m.warnT); } } else if (m.activeT <= 0 || m.cd > 0) this.warned.delete(i); }); }
  private pathOf(ctx: ViewCtx, i: number): Path { this.paths ??= ctx.def.paths.map((p, k) => new Path(p.pts, p.width, k)); return this.paths[Math.min(i, this.paths.length - 1)]; }
  /** paint the danger area on the ground for `dur` seconds; it fills up as time runs out */
  private telegraph(ctx: ViewCtx, i: number, dur: number): void { const d = ctx.def.mechs[i]; if (!d) return; const good = !!d.effect.buffRate && !d.effect.dps && !d.effect.burst; for (const s of d.shapes) this.shape(ctx, s, dur, col(good ? R.BRASS : R.ENAMEL)); }
  /** hazard marking for any mechanism shape */
  shape(ctx: ViewCtx, s: MechShape, dur: number, color: THREE.Color): void {
    const c = this.init(ctx); if (s === 'all') { const b = ctx.def.bounds, r = b.type === 'rect' ? b.hx : b.r, hz = b.type === 'rect' ? b.hz : b.r; c.decals.add(D.WARNALL, 0, 0, r, color, dur, { hz, alpha: 0.9 }); return; }
    if ('r' in s) { c.decals.add(D.WARN, s.x, s.z, s.r, color, dur, { alpha: 0.95 }); return; }
    const p = this.pathOf(ctx, s.path), a = Math.max(0, Math.min(s.from, s.to)), b = Math.min(p.length, Math.max(s.from, s.to)), tot = b - a, n = Math.max(1, Math.round(tot / 2.6)); let A = p.at(a);
    for (let k = 0; k < n; k++) { const s1 = tot * (k + 1) / n, B = p.at(a + s1); c.decals.band(A.x, A.z, A.tx, A.tz, B.x, B.z, B.tx, B.tz, tot * k / n, s1, p.width / 2 + 0.35, tot, color, dur); A = B; }
  }
  /** straight lane from (x,z) toward dir */
  lane(x: number, z: number, dir: number, len: number, hw: number, dur: number, color = R.ENAMEL): void { const c = this.fx; if (!c) return; const sx = Math.sin(dir), sz = Math.cos(dir), n = Math.max(1, Math.round(len / 3)); for (let k = 0; k < n; k++) { const a = len * k / n, b = len * (k + 1) / n; c.decals.band(x + sx * a, z + sz * a, sx, sz, x + sx * b, z + sz * b, sx, sz, a, b, hw, len, col(color), dur); } }

  // ------------------------------------------------------------------ events
  onEvent(e: SimEvent, ctx: ViewCtx): void {
    const c = this.init(ctx), S = ctx.state, few = this.hits > 14 || S.enemies.length > 140, plot = 'plot' in e ? ctx.def.plots[e.plot] : undefined, l = ctx.def.lamp;
    switch (e.e) {
      case 'hit': {
        const en = this.enemy(e.id, ctx); this.hits++; if (this.hits < 60) R.hit(c, e.src, e.x, e.y, e.z, e.crit, en && R.PEST[en.type], few); const m = vfxSettings.damageNumbers;
        if (m !== 'off' && (m === 'all' || e.crit) && e.dmg >= 0.5 && this.numbers < 40) { this.numbers++; const s = en ? R.PEST[en.type].size * en.scale : 1; c.texts.damage(e.id, e.x, e.y + 0.35 + s * 0.35, e.z, e.dmg, e.crit, col(e.crit ? '#ffc64a' : INK[e.src] ?? '#fff6e2')); }
        break;
      }
      case 'die': this.deaths++; R.death(c, e.type, e.x, e.y, e.z, e.scale, this.deaths > 6 || S.enemies.length > 160); if (e.type === 'mouse' || e.type === 'spider' || e.type === 'centipede' || e.type === 'hawkmoth') this.quake(0.8, e.x, e.z); else if (e.type === 'stag') this.quake(0.25, e.x, e.z); break;
      case 'spawn': if (!few && this.spawns++ < 3) c.puff(R.P.dust, 1, e.x, c.y(e.x, e.z) + 0.1, e.z, 0.6, 0.5, 0.15, 0.5, c.dust, null, 0, 0.7); break;
      case 'split': c.puff(R.P.lint, 10, e.x, c.y(e.x, e.z) + 0.5, e.z, 3, 2.4, 0.3, 1.1, col('#cbc3b8'), col('#8a8178')); break;
      case 'shieldbreak': { const y = c.y(e.x, e.z) + 0.6; c.toss(R.T.scrap, 5, e.x, y, e.z, 2.6, 4, col('#b8503a'), undefined, 1.1); c.puff(R.P.fibre, 9, e.x, y, e.z, 2.4, 2.4, 0.2, 1.2, col('#d9694f'), col('#e6cfa4')); c.decals.add(D.RING, e.x, e.z, 1.7, col('#e6cfa4'), 0.4, { alpha: 0.8 }); break; }
      case 'shot': this.shot(e, c); break;
      case 'impact': this.impact(e, c); break;
      case 'chain': this.chain(e.pts, c); break;
      case 'pulse': this.pulse(e, ctx, c); break;
      case 'build': if (plot) R.build(c, plot.x, plot.z, plot.kind === 'std'); break;
      case 'upgrade': if (plot) R.upgrade(c, plot.x, plot.z, e.level); break;
      case 'sell': if (plot) { R.sell(c, plot.x, plot.z, e.gold); this.text(plot.x, c.y(plot.x, plot.z) + 2.4, plot.z, `+${Math.round(e.gold)}`, '#ffd061', 1.1); } break;
      case 'broke': if (plot) { R.broke(c, plot.x, plot.z); this.quake(0.2, plot.x, plot.z); } break;
      case 'jam': { const t = S.towers.find((q) => q.id === e.tower); if (t) R.web(c, t.x, t.z, 1.9, e.dur); break; }
      case 'pour': { const h = S.heroes[e.by]; if (plot && h) this.pour(h.x, h.z, plot.x, plot.z, c); break; }
      case 'coin': if (this.deaths < 8) c.puff(R.P.foil, 2 + Math.min(4, e.value * 0.5), e.x, c.y(e.x, e.z) + 0.5, e.z, 1.2, 2.6, 0.1, 0.8); break;
      case 'pickup': this.picked(e, ctx, c); break;
      case 'income': { const t = S.towers.find((q) => q.id === e.tower); if (t) { R.income(c, t.x, t.z, e.value); c.texts.add(`+${Math.round(e.value)}`, t.x, c.y(t.x, t.z) + 2.7, t.z, col('#ffd061'), 0.95, 1.6, 0.95, 3); } break; }
      case 'lamp': if (c.now - this.lampFlick > 0.18) { this.lampFlick = c.now; R.lampHit(c, l.x, l.y, l.z, e.x, e.z, e.dmg); this.quake(Math.min(0.5, 0.18 + e.dmg * 0.03), l.x, l.z); } break;
      case 'wave': for (let i = 0; i < ctx.def.paths.length; i++) { const q = this.pathOf(ctx, i).at(0.4); R.horn(c, q.x, q.z, q.tx, q.tz, !!e.boss); } if (e.boss) this.addShake(0.2); break;
      case 'waveclear': R.waveClear(c, l.x, l.y, l.z, e.perfect); break;
      case 'boss': { const b = S.enemies.find((q) => q.id === e.id); if (b) { R.bossEntrance(c, b.x, b.z); this.addShake(0.7); } break; }
      case 'act': this.act(e, ctx, c); break;
      case 'tell': if (e.len > 0) this.lane(e.x, e.z, e.dir, e.len, e.r, e.dur); else c.decals.add(D.WARN, e.x, e.z, e.r, col(R.ENAMEL), e.dur, { alpha: 0.95 }); break;
      case 'steal': { const y = c.y(e.x, e.z); c.toss(R.T.coin, Math.min(8, 2 + e.value / 6), e.x, y + 0.8, e.z, 1.6, 5, col(R.BRASS)); c.texts.add(`−${Math.round(e.value)}`, e.x, y + 2.6, e.z, col('#ff8f76'), 0.9, 1.3, 0.95, 3); break; }
      case 'heal':
        if (e.what === 'hero') { const h = S.heroes[e.id]; if (h && e.value >= 4) { const y = c.y(h.x, h.z); R.mend(c, h.x, y, h.z, false); c.texts.add(`+${Math.round(e.value)}`, h.x, y + 2.1, h.z, col('#ff9d86'), 0.75, 1.1, 0.9, 2); } }
        else if (e.what === 'lamp') { c.puff(R.P.firefly, 10, l.x, l.y - 0.4, l.z, 0.8, 1.4, 0.7, 1.2); c.wheel(R.P.foil, 8, l.x, l.z, 0.9, 1, 0.3, 2.4, 1.2); }
        else if (!few) c.puff(R.P.firefly, 3, e.x, c.y(e.x, e.z) + 0.5, e.z, 0.4, 0.8, 0.4, 0.8, col('#c8f090'), col('#6fae4a')); break;
      case 'charmfx': R.charmFx(c, e.id, e.x, e.z, e.r); if (e.id === 'lastmatch') this.quake(0.5, e.x, e.z); break;
      case 'phase':
        if (e.phase === 'victory') for (let i = 0; i < 4; i++) c.later(i * 0.45, () => { R.waveClear(c, l.x, l.y, l.z, true); c.puff(R.P.firefly, 22, l.x, l.y, l.z, 3, 3.4, 1, 1.3); });
        else if (e.phase === 'defeat') for (let i = 0; i < 14; i++) c.sprites.emit(R.P.smoke, l.x, l.y, l.z, rnd(-0.2, 0.2), rnd(0.9, 1.6), rnd(-0.2, 0.2), 1.3, null, null, i * 0.2, 1.6); break;
      case 'dash': R.dash(c, e.x, e.z, e.dir); break;
      case 'q': R.heroQ(c, e.hero, e.x, e.z, e.dir, 20); this.quake(e.hero === 'tinn' ? 0.3 : 0.08, e.x, e.z); break;
      case 'r':
        R.heroR(c, e.hero, e.x, e.z, e.dir, 7); this.quake(e.hero === 'flint' ? 0.6 : 0.25, e.x, e.z); if (e.hero === 'tinn') this.banners.push({ x: e.x, z: e.z, t: 0, dir: e.dir });
        if (e.hero === 'naal') { for (const h of S.heroes) if (h.state === 'alive') c.later(0.35, () => R.mend(c, h.x, c.y(h.x, h.z), h.z, true)); c.later(0.5, () => { for (let i = 0; i < 6; i++) R.mend(c, l.x + Math.cos(i) * 1.2, l.y - 1, l.z + Math.sin(i) * 1.2, false); }); } break;
      case 'herohit': { const h = S.heroes[e.by]; R.heroHit(c, h?.hero, e.x, e.z, e.dmg); if (ctx.localSlots.includes(e.by)) { this.addShake(Math.min(0.35, 0.08 + e.dmg * 0.012)); c.texts.add(`−${Math.max(1, Math.round(e.dmg))}`, e.x, c.y(e.x, e.z) + 2, e.z, col('#ff7a62'), 0.75, 1, 0.95, 3); } break; }
      case 'herodown': R.heroDown(c, e.x, e.z); if (ctx.localSlots.includes(e.by)) this.addShake(0.4); break;
      case 'herorevive': R.heroRevive(c, e.x, e.z); break;
      case 'mechwarn': if (!this.warned.has(e.index)) { this.warned.set(e.index, 1); this.telegraph(ctx, e.index, e.dur); } break;
      case 'mech': this.mech(e.index, ctx, c); break;
      case 'charm': { const h = S.heroes[e.by]; if (h) R.charm(c, h.x, h.z, 1); break; }
      case 'ping': { const h = S.heroes[e.by], pc = col(R.PLAYER[(h?.color ?? 0) % 4]); this.pins.push({ x: e.x, z: e.z, t: 0, c: pc }); c.decals.add(D.PING, e.x, e.z, 2.3, pc, 5, { alpha: 0.95 }); if (this.pins.length > 8) this.pins.shift(); break; }
    }
  }
  private chain(pts: [number, number, number][], c: Core): void {
    const bc = col('#7fb4ff'), p0 = pts[0]; if (!p0) return; c.flash(p0[0], p0[1], p0[2], '#a8ccff', 12, 7, 0.18, 0.6); c.puff(R.P.cold, 5, p0[0], p0[1], p0[2], 3, 2.4, 0.1);
    for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; c.bolt(p[0], p[1], p[2], q[0], q[1], q[2], bc, i === 1 ? 0.12 : 0.09, 0.26, i === 1 ? 3 : 1); c.puff(R.P.cold, 7, q[0], q[1], q[2], 6, 4, 0.08, 1.1); c.puff(R.P.flare, 1, q[0], q[1], q[2], 0, 0, 0, 0.8, col('#cfe2ff'), bc); if (i < 4) c.flash(q[0], q[1] + 0.4, q[2], '#9cc4ff', 11, 6.5, 0.2, 0.6); if (Math.random() < 0.5) c.puff(R.P.wisp, 1, q[0], q[1], q[2], 0.2, 0.6, 0.1, 0.9); }
  }
  private pulse(e: Extract<SimEvent, { e: 'pulse' }>, ctx: ViewCtx, c: Core): void {
    const { x, z, r } = e, y = c.y(x, z);
    if (e.type === 'globe') R.frostPulse(c, x, z, r);
    else if (e.type === 'musicbox') { const t = ctx.state.towers.find((q) => q.id === e.tower); R.musicPulse(c, x, z, r, t?.branch === 'b' && t.level === 4); }
    else if (e.type === 'lavender') { c.wheel(R.P.lavender, 6 + r * 1.5, x, z, 0.6, 0.5, r * 1.5, 0.3, 0.3, 1.1); c.puff(R.P.lavender, 4, x, y + 1.9, z, 0.7, 0.7, 0.3, 0.8); }
    else if (e.type === 'leyden') { c.decals.add(D.STATIC, x, z, r, col('#8fbcff'), 0.7); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + Math.random(), q = r * rnd(0.6, 0.95), bx = x + Math.cos(a) * q, bz = z + Math.sin(a) * q, by = c.y(bx, bz); c.bolt(x, y + 2.4, z, bx, by + 0.1, bz, col('#7fb4ff'), 0.08, 0.24, 1); c.puff(R.P.cold, 3, bx, by + 0.15, bz, 3, 2, 0.05); } c.flash(x, y + 2, z, '#9cc4ff', 14, r + 3, 0.22, 0.5); }
    else if (e.type === 'toybox') c.wheel(R.P.foil, 8, x, z, 0.6, 1.6, 1, 2.6, 0.6);
    else c.decals.add(D.RING, x, z, r, col(R.BRASS), 0.8, { alpha: 0.6 });
  }
  /** one coin arcs from the hero's hand into the plot */
  private pour(x0: number, z0: number, x1: number, z1: number, c: Core): void {
    const y = c.y(x0, z0) + 1.1, t = 0.34, dx = x1 - x0 + rnd(-0.3, 0.3), dz = z1 - z0 + rnd(-0.3, 0.3), y1 = c.y(x1, z1) + 0.35;
    c.debris.spawn(POUR, x0, y, z0, dx / t, (y1 - y) / t + 15 * t / 2, dz / t, col(R.BRASS), col(R.BRASS), 1.2);
    if (Math.random() < 0.35) c.later(t, () => { c.sprites.emit(R.P.glint, x1 + rnd(-0.4, 0.4), y1 + 0.2, z1 + rnd(-0.4, 0.4), 0, 0.5, 0, 0.8); c.puff(R.P.foil, 2, x1, y1, z1, 1, 1.6, 0.2, 0.8); });
  }
  private picked(e: Extract<SimEvent, { e: 'pickup' }>, ctx: ViewCtx, c: Core): void {
    const h = ctx.state.heroes[e.by], x = h ? h.x : e.x, z = h ? h.z : e.z, y = c.y(x, z); if (this.pickups++ < 6) R.pickup(c, e.kind, x, y + 1, z);
    if (e.kind === 'heart') { c.texts.add(`+${Math.round(e.value)}`, x, y + 2.1, z, col('#ff9d86'), 0.75, 1.1, 0.9, 2); return; }
    if ((e.kind !== 'coin' && e.kind !== 'bigcoin') || !ctx.localSlots.includes(e.by)) return;
    const live = this.goldT > 0, t = this.goldText; this.gold = live ? this.gold + e.value : e.value; this.goldT = 0.7; // one running total per pocketful
    if (live && t && t.t < t.life * 0.7) { t.s = `+${Math.round(this.gold)}`; t.t = 0.12; t.pop = 0; t.x = x + 0.2; t.z = z; } else this.goldText = c.texts.add(`+${Math.round(this.gold)}`, x + 0.2, y + 2.1, z, col('#ffd061'), 0.62, 1, 0.9, 2);
  }
  private shot(e: Extract<SimEvent, { e: 'shot' }>, c: Core): void {
    const sx = Math.sin(e.dir), sz = Math.cos(e.dir), hero = e.owner >= 0 && e.owner < 100;
    const gun = (n: number, d: SpriteDef, v: number, s: number, a?: string, b?: string): void => { for (let i = c.sprites.count(n); i > 0; i--) c.sprites.emit(d, e.x + sx * 0.2, e.y, e.z + sz * 0.2, sx * rnd(0.4, 1) * v + rnd(-0.4, 0.4), rnd(0, 0.8), sz * rnd(0.4, 1) * v + rnd(-0.4, 0.4), s, a ? col(a) : null, b ? col(b) : null); };
    switch (e.kind) {
      case 'bolt': gun(2, R.P.wisp, 2.4, 0.8); gun(3, R.P.finespark, 6, 1); break;
      case 'firearrow': gun(4, R.P.finespark, 4, 1); if (hero && Math.random() < 0.5) gun(1, R.P.wisp, 1, 0.8, '#d9cdb4', '#6f665c'); break;
      case 'button': case 'bead': gun(4, R.P.smoke, 1.6, 0.62, '#d8d0c2', '#7d756a'); gun(5, R.P.finespark, 5, 1.1); c.flash(e.x, e.y + 0.3, e.z, '#ffc070', 5, 4, 0.12); break;
      case 'iron': gun(6, R.P.steam, 1.5, 0.9); gun(8, R.P.spark, 5, 1); this.quake(0.1, e.x, e.z); break;
      case 'mothball': gun(4, R.P.powder, 1.6, 1.1, '#ffffff', '#dfe4e0'); break;
      case 'web': gun(4, R.P.fibre, 2.4, 1, '#ffffff'); break;
      case 'spit': gun(3, R.P.drop, 3, 1.4, '#c9b45a'); break;
      case 'longshot': gun(2, R.P.wisp, 1.6, 0.7); break;
      default: break;
    }
  }
  private impact(e: Extract<SimEvent, { e: 'impact' }>, c: Core): void {
    const { x, z } = e, y = Math.max(e.y, c.ground.y(x, z)); if (c.ground.isWater(x, z) && e.y < c.y(x, z) + 0.3) { R.splash(c, x, c.y(x, z), z, 0.8 + e.r * 0.5); if (e.r < 0.8) return; }
    switch (e.kind) {
      case 'button': R.mortar(c, x, y, z, Math.max(1.4, e.r), false); this.quake(0.16 + e.r * 0.03, x, z); break;
      case 'bead': R.mortar(c, x, y, z, Math.max(1, e.r), true); this.quake(0.06, x, z); break;
      case 'iron': R.ironSlam(c, x, y, z, Math.max(2.5, e.r)); this.quake(0.62, x, z); break;
      case 'mothball': c.wheel(R.P.powder, 14, x, z, 0.3, 0.3, 3, 1, 0, 2.1, col('#ffffff'), col('#cfe0d8')); c.wheel(R.P.mist, 9, x, z, 0.4, 0.3, 2.6, 0.5, 0, 1.2, col('#ffffff'), col('#c2cfca')); c.toss(R.T.pebble, 5, x, y + 0.2, z, 3, 4, col('#f4f6f0'), undefined, 0.8); c.decals.add(D.RING, x, z, Math.max(1.6, e.r), col('#f1f5ee'), 0.5, { alpha: 0.7 }); break;
      case 'web': R.web(c, x, z, Math.max(1.4, e.r), 3); break;
      case 'spit': c.puff(R.P.drop, 10, x, y + 0.2, z, 2.4, 2.6, 0.1, 1.5, col('#c9b45a')); c.decals.add(D.STICKY, x, z, Math.max(0.8, e.r), col('#a8893a'), 2.6, { alpha: 0.8 }); break;
      case 'spark': c.puff(R.P.cold, 6, x, y, z, 4, 3, 0.05); break;
      case 'firearrow': c.puff(R.P.spark, 5, x, y, z, 2.6, 3, 0.05); c.puff(R.P.flame, 1, x, y, z, 0.2, 0.4, 0.05, 0.7); c.puff(R.P.wisp, 1, x, y, z, 0.2, 0.5, 0.05); break;
      default: c.puff(R.P.dust, 1.6, x, y + 0.05, z, 0.8, 0.6, 0.05, 0.6, c.dust, null, 0, 0.7); c.toss(R.T.sliver, 1, x, y + 0.05, z, 1.4, 2.2, col('#d8b27c'), col('#a87842'), 0.8); if (e.r > 1) { R.groundWave(c, x, z, e.r, c.dust, 0.5); c.toss(R.T.button, 3, x, y + 0.2, z, 2.6, 4, R.C_BUTTONS); } break;
    }
  }
  private act(e: Extract<SimEvent, { e: 'act' }>, ctx: ViewCtx, c: Core): void {
    const en = this.enemy(e.id, ctx), y = c.y(e.x, e.z), s = en ? R.PEST[en.type].size * en.scale : 1.5;
    switch (e.act) {
      case 'windup': for (let i = 0; i < 4; i++) c.later(i * e.dur / 4, () => { const q = this.ctx && this.enemy(e.id, this.ctx); if (!q) return; const g = c.y(q.x, q.z) + 0.1; c.puff(R.P.dust, 4, q.x, g, q.z, 2.2, 0.8, 0.5, 1, c.dust); c.toss(R.T.pebble, 2, q.x, g, q.z, 2, 3, c.dustDark, c.dust); }); break;
      case 'charge': R.groundWave(c, e.x, e.z, 3 + s * 0.6, c.dust, 1); this.quake(0.3, e.x, e.z); break;
      case 'roar': c.decals.add(D.RIPPLE, e.x, e.z, 6 + s, c.dust, 1.2, { alpha: 1, p: 0.1 }); c.puff(R.P.lint, 10, e.x, y + s, e.z, 4, 3, 0.5, 1.2); this.quake(0.55, e.x, e.z); break;
      case 'sweep': c.wheel(R.P.skirt, 20, e.x, e.z, 1.2, 0.2, 5, 0.6, 5, 1.1, c.dust); this.quake(0.25, e.x, e.z); break;
      case 'gust': c.wheel(R.P.powder, 24, e.x, e.z, 1.5, 1, 6, 0.8, 3, 2.4, col('#e6d3a6'), col('#8a6a3c')); c.wheel(R.P.skirt, 22, e.x, e.z, 1.5, 0.2, 8, 0.4, 3, 1.3, c.dust); this.quake(0.3, e.x, e.z); break;
      case 'dive': c.wheel(R.P.scale, 20, e.x, e.z, 1, 1.8, 2, 1.4, 1, 1.6, col('#f0c766'), col('#4a3644')); break;
      case 'summon': c.puff(R.P.fibre, 14, e.x, y + 0.5, e.z, 3, 2.6, 0.5, 1.4, col('#ffffff')); c.decals.add(D.WEB, e.x, e.z, 1.6 + s * 0.4, col('#ffffff'), 2.4, { alpha: 0.8 }); break;
      case 'spit': c.puff(R.P.drop, 6, e.x, y + 0.6 * s, e.z, 1.6, 1.6, 0.1, 1.4, col('#c9b45a')); break;
      case 'eat': c.puff(R.P.sawdust, 14, e.x, y + 0.5 * s, e.z, 2, 2, 0.4, 1.3); c.toss(R.T.sliver, 4, e.x, y + 0.5 * s, e.z, 2, 3, col('#b98652')); break;
      default: break;
    }
  }
  private mech(i: number, ctx: ViewCtx, c: Core): void {
    const d = ctx.def.mechs[i]; if (!d) return; const good = !!d.effect.buffRate && !d.effect.dps && !d.effect.burst;
    for (const s of d.shapes) {
      if (s === 'all') continue;
      if ('r' in s) { c.decals.add(D.ACTIVE, s.x, s.z, s.r, col(good ? R.BRASS : R.ENAMEL), 0.9, { alpha: 0.9 }); if (d.effect.burst) R.groundWave(c, s.x, s.z, Math.min(7, s.r), c.dust, 1); else c.wheel(R.P.skirt, 10, s.x, s.z, s.r * 0.5, 0.15, 2.5, 0.5, 0, 1, c.dust); }
      else { const p = this.pathOf(ctx, s.path), a = Math.max(0, Math.min(s.from, s.to)), b = Math.min(p.length, Math.max(s.from, s.to)); for (let k = a; k < b; k += 1.6) { const q = p.at(k, rnd(-1, 1)); c.puff(R.P.skirt, 1.2, q.x, c.y(q.x, q.z) + 0.15, q.z, 1.8, 0.8, 0.5, 1, c.dust); } }
    }
    if (good) c.wheel(R.P.foil, 16, d.x, d.z, 0.8, 0.8, 1.2, 3.4, 1.6, 1.1); if (d.effect.burst) this.quake(0.35, d.x, d.z);
  }
  dispose(): void { this.fx?.dispose(); this.fx = null; this.pins.length = this.banners.length = 0; this.warned.clear(); }
}
const POUR = { ...R.T.coin, life: [0.34, 0.34] as const, bounce: 0, drag: 0 };
