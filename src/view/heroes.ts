/** The heroes in a run: figures, ground markers, silhouettes behind trees, afterimages, name labels, charms, Flint's light. */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { clamp, clamp01, damp, lerp, lerpAngle, wrapAngle } from '@/core/math';
import { EF, HF, type Hero, type HeroId, type SimEvent } from '@/sim/types';
import { SWING_HIT } from '@/content/heroes';
import type { LogicalLight } from '@/render/lights';
import { setBend } from '@/kit/grass';
import { HeroFigure, heroes, idleInput, PLAYER_COLORS, type FigInput, type PerfName } from './figures';
import { CharmRack, buildCharms, charmBones } from './figures/charms';
import { Afterimages, PARTY, xrayMesh } from './figures/ghost';
import { Markers, NameTag, Pointer } from './figures/marker';
import { OnTop } from './figures/ontop';
import { BREAK } from './fx/dolls';
import type { ViewCtx, ViewSystem } from './types';
import { qWait } from '@/content/heroes/keys';

/** Heroes are drawn larger than the rules think they are: they must be the first thing the eye finds. */
export const HERO_SCALE = 1.35;
const P = new THREE.Vector3();
/** drawn this much nearer to the eye in a crowd */ const PULL = 1.5;
/** modelling per quality, 1 = as fine as on the shelf */ export const COARSE: Record<string, number> = { low: 1.7, medium: 1.2 };
/** quick runs fill empty seats with these; they need no name label */
const isBot = (h: Hero): boolean => /^Bot \d+$/.test(h.name);
export const makeHero = (hero: HeroId, color: THREE.ColorRepresentation): HeroFigure => new HeroFigure(heroes[hero], color, { bones: charmBones(hero, heroes[hero].dims), build: buildCharms, key: '+charms' + detail.name, low: true, coarse: COARSE[detail.name] ?? 1, scale: HERO_SCALE });

class Actor {
  readonly fig: HeroFigure; readonly rack: CharmRack; readonly xray: THREE.InstancedMesh; readonly ghosts: Afterimages; readonly tag: NameTag; /** your own figure in a crowd: an outline nothing covers, one draw call, only while it is needed */ private top: OnTop | null = null; private lost = 0; private called = ''; readonly ptr: Pointer; private light: LogicalLight | null = null; private lamp: LogicalLight | null = null;
  private i: FigInput = idleInput(); private y = 0; private vy = 0; private air = false; private live = false; private lx = 0; private lz = 0; private cheerAt = -1; private startled = -9; private tagK = 0; private ptrK = 0; /** 0..1: standing at a tower */ private front = 0; private nx = 0; private nz = 0; /** Saga: her stroke goes for something in the air, or all the way round; seconds since she broke */ up = false; full = false; private shT = 0;
  constructor(readonly hero: HeroId, readonly slot: number, h: Hero, ctx: ViewCtx) {
    const css = PLAYER_COLORS[h.color % 4], S = ctx.engine.scene; this.fig = makeHero(hero, css); S.add(this.fig.object); this.rack = new CharmRack(hero); this.fig.onRigid = (f, dt) => this.rack.update(f, dt);
    this.xray = xrayMesh(this.fig.low!, this.fig.bones.tex, this.fig.uniforms.uPlayer); this.fig.pivot.add(this.xray); this.ghosts = new Afterimages(this.fig.low!, this.fig.bones, this.fig.uniforms.uPlayer); S.add(this.ghosts.mesh); this.called = h.name; this.tag = new NameTag(h.name || heroes[hero].name, css, slot); this.ptr = new Pointer(this.fig.uniforms.uPlayer, slot); S.add(this.tag.mesh, this.ptr.mesh);
    if (hero === 'flint') this.light = ctx.engine.lights.add({ x: 0, y: 0, z: 0, color: '#ff8436', intensity: 0, radius: 6, flicker: 0.22, priority: 2 }); else if (hero === 'rune') this.light = ctx.engine.lights.add({ x: 0, y: 0, z: 0, color: '#8a5cff', intensity: 0, radius: 4, flicker: 0.05, priority: 1 });
    if (ctx.localSlots.includes(h.id)) this.outline(); this.fig.uniforms.uFx.value.w = 0.13; this.fig.ground = (x, z) => ctx.y(x, z) - this.y;
  }
  play(name: PerfName, dir = 0): void { this.fig.play(name, dir); }
  private outline(): OnTop { const t = this.top = new OnTop(this.fig); t.mesh.visible = false; this.fig.pivot.add(t.mesh); return t; }
  /** pests at arm's length, a cloud one stands in, porcelain all round: that is when a figure goes missing */
  private crowded(h: Hero, c: ViewCtx): boolean {
    if (h.flags & HF.SHARDS) return true; const r = this.hero === 'saga' ? 3.4 : 2.6, x = this.lx, z = this.lz; for (const e of c.state.enemies) { const dx = e.x - x, dz = e.z - z; if (dx * dx + dz * dz < r * r && !(e.flags & (EF.INSIDE | EF.BURROWED))) return true; }
    for (const q of c.state.zones) { const dx = q.x - x, dz = q.z - z; if (dx * dx + dz * dz < q.r * q.r) return true; } return false;
  }
  /** Saga's stroke lands on something near her: the blade sticks for three frames, five for the heavy one */
  bite(x: number, z: number): void { const n = this.i.step, t = this.i.shotAge; if (this.hero !== 'saga' || !n || t < SWING_HIT[n] - 0.03 || t > SWING_HIT[n] + 0.1 || Math.hypot(x - this.lx, z - this.lz) > 5.5) return; this.fig.bite(n === 3 ? 0.080 : 0.048); if (n === 3) this.fig.kick(-0.8); }
  cheer(delay: number): void { this.cheerAt = delay; }
  /** somebody got to the Lamp: everyone looks over there, but nobody jumps at every single blow */
  startle(dir: number, now: number): void { if (now - this.startled > 2.4 || now < this.startled) { this.startled = now; this.fig.play('startle', dir); } }

  update(h: Hero, c: ViewCtx, m: Markers): void {
    const f = this.fig, gone = h.state === 'gone', st = m.s[this.slot]; f.object.visible = !gone; if (gone) { PARTY.value[this.slot].w = 0; this.ghosts.mesh.visible = false; this.tag.mesh.visible = this.ptr.mesh.visible = false; st.show = 0; if (this.light) this.light.intensity = 0; if (this.lamp) this.lamp.intensity = 0; setBend(this.slot, 0, -999, 0, 0); this.live = false; return; }
    const local = c.localSlots.includes(h.id), dt = c.dt, a = c.alpha, x = lerp(h.px, h.x, a), z = lerp(h.pz, h.z, a), g = c.y(x, z), i = this.i, dash = h.dashT > 0 || (h.flags & HF.DASHING) !== 0;
    const jump = !this.live || Math.hypot(x - this.lx, z - this.lz) > 2.5;
    // ---- height: legs soak up small rises, drops are real falls with a landing
    if (jump) { this.y = g; this.vy = 0; this.air = false; }
    else if (this.air) { this.vy -= 26 * dt; this.y += this.vy * dt; if (this.y <= g) { f.kick(clamp(this.vy * 0.42, -4.5, -0.6)); if (this.vy < -2.4) c.vfx.burst({ x, y: g + 0.05, z, kind: 'dust', count: 7, speed: 1.6, size: 0.75, life: 0.7 }); this.y = g; this.vy = 0; this.air = false; } }
    else if (g < this.y - 0.22) { this.air = true; this.vy = 0.4; } else this.y = damp(this.y, g, 20, dt);
    // slope under the feet, in the figure's own axes
    const e = 0.42, gx = (c.y(x + e, z) - c.y(x - e, z)) / (2 * e), gz = (c.y(x, z + e) - c.y(x, z - e)) / (2 * e); this.nx = damp(this.nx, clamp(gx, -1, 1), 9, dt); this.nz = damp(this.nz, clamp(gz, -1, 1), 9, dt); const sn = Math.sin(f.hipYaw), cs = Math.cos(f.hipYaw); f.slopeF = this.nx * sn + this.nz * cs; f.slopeS = this.nx * cs - this.nz * sn;
    f.object.position.set(x, this.y, z);
    // ---- drive the figure
    i.dir = lerpAngle(h.pdir, h.dir, a); i.aim = h.aim; i.dist = jump ? 0 : Math.hypot(x - this.lx, z - this.lz); i.moving = clamp01(Math.max(h.moving, dash ? 1 : 0)); i.hasTarget = h.targetId > 0; i.shotAge = Math.max(0, c.now - h.shotT); i.shotPeriod = h.shotPeriod || 0.6;
    i.steady = (h.flags & HF.STEADY) !== 0; i.dash = dash ? 1 : 0; i.pouring = (h.flags & HF.POURING) !== 0; i.freeing = (h.flags & HF.FREEING) !== 0; i.night = c.engine.night; i.step = h.step || (i.shotAge < i.shotPeriod + 0.4 ? i.step : 0); i.up = this.up; i.full = this.full; this.shT = h.flags & HF.SHARDS ? this.shT + dt : 0; f.broken = this.shT > BREAK; i.ult = h.rCharge; i.qReady = qWait(h) <= 0 ? 1 : 0;
    this.lx = x; this.lz = z; this.live = true; if (this.cheerAt >= 0) { this.cheerAt -= dt; if (this.cheerAt < 0) f.play('cheer'); }
    this.rack.set(h.charms); const cp = c.engine.camera.position; f.showFace(Math.atan2(cp.x - x, cp.z - z), 0.30); f.update(dt, i); f.pivot.updateWorldMatrix(true, false); this.ghosts.update(dt, dash, f.pivot.matrixWorld);
    // whoever stands at a tower is drawn in front of it, or nobody would see where they are
    let by = false; if (this.front > 0.5 || h.moving < 0.2) for (const w of c.state.towers) if (w.type !== 'pins' && (w.x - x) ** 2 + (w.z - z) ** 2 < 5.5) { by = true; break; }
    this.front = damp(this.front, by ? 1 : 0, 12, dt); this.lost = local && !gone ? damp(this.lost, this.crowded(h, c) ? 1 : 0, 9, dt) : 0; const pull = this.lost > 0.02 ? this.lost * PULL : 0; f.uniforms.uSmear.value.w = Math.max(pull, this.front > 0.02 ? this.front * 4.4 : 0); this.xray.visible = this.front < 0.02; (this.xray.material as THREE.ShaderMaterial).uniforms.uSlack.value = pull;
    if (this.lost > 0.02) { const t = this.top ?? this.outline(); t.mesh.visible = true; t.set(this.lost, true); } else if (this.top) this.top.mesh.visible = false;
    setBend(this.slot, x, this.y, z, this.air ? 0 : 0.75 + 0.3 * f.dashW);
    // ---- light
    if (this.light && this.hero === 'rune') { P.copy(f.tipB).applyMatrix4(f.pivot.matrixWorld); this.light.pos.copy(P); this.light.intensity = clamp01(f.glow - 0.6) * (0.5 + 2.6 * c.engine.night); this.light.radius = 3.4 + f.glow; }
    else if (this.light) { P.copy(f.headTop).applyMatrix4(f.pivot.matrixWorld); this.light.pos.copy(P).setY(P.y + 0.15); this.light.intensity = f.ember * (2.2 + 4.2 * c.engine.night); this.light.radius = 4 + 3 * f.ember; }
    const lm = this.rack.lamp; if (lm > 0.05) { this.lamp ??= c.engine.lights.add({ x, y: 0, z, color: '#ffb060', intensity: 0, radius: 4.5, flicker: 0.1, priority: 1 }); this.lamp.pos.set(x, this.y + 0.75, z); this.lamp.intensity = lm * (0.8 + 2.4 * c.engine.night); } else if (this.lamp) this.lamp.intensity = 0;
    // ---- marker
    PARTY.value[this.slot].set(x, this.y, z, HERO_SCALE); st.x = x; st.z = z; st.show = damp(st.show, this.air ? 0.4 : 1, 10, dt); st.aim = jump ? h.aim : st.aim + wrapAngle(h.aim - st.aim) * (1 - Math.exp(-18 * dt)); st.steady = f.steadyW; st.dash = h.dashCdMax > 0 ? clamp01(1 - h.dashCd / h.dashCdMax) : 1; st.ult = h.rCharge; st.local = local ? 1 : 0; m.col[this.slot].copy(f.uniforms.uPlayer.value);
    // ---- name label: only when several people play, and never for the one who owns this screen
    let humans = 0; for (const q of c.state.heroes) if (q.state !== 'gone' && !isBot(q)) humans++;
    if (h.name !== this.called) { this.called = h.name; this.tag.paint(h.name || heroes[this.hero].name, PLAYER_COLORS[h.color % 4], this.slot); } // somebody else took the seat
    const want = humans > 1 && !isBot(h) && (!local || c.localSlots.length > 1) ? 1 : 0; this.tagK = damp(this.tagK, want, 6, dt); const top = this.y + (f.d.neckY + f.d.topY + 0.30 + f.pose.lift * 0.5) * HERO_SCALE; this.tag.set(x, top, z, this.tagK);
    // ---- an arrow over your own head, only when there is somebody to be mistaken for
    this.ptrK = damp(this.ptrK, local && this.tagK < 0.1 && (humans > 1 || c.state.heroes.length > 1) ? 1 : 0, 6, dt); this.ptr.set(x, top, z, this.ptrK, local && this.tagK < 0.1 && this.front < 0.02 ? 1 : 0);
  }
  dispose(c: ViewCtx): void { PARTY.value[this.slot].w = 0; this.fig.object.removeFromParent(); this.top?.dispose(); this.xray.dispose(); (this.xray.material as THREE.Material).dispose(); this.ghosts.mesh.removeFromParent(); this.ghosts.dispose(); this.tag.mesh.removeFromParent(); this.tag.dispose(); this.ptr.mesh.removeFromParent(); this.ptr.dispose(); this.fig.dispose(); if (this.light) c.engine.lights.remove(this.light); if (this.lamp) c.engine.lights.remove(this.lamp); setBend(this.slot, 0, -999, 0, 0); }
}

export function createHeroes(ctx: ViewCtx): ViewSystem {
  ctx.vfx.init(ctx); // owns the ground height map the markers are draped over
  const actors = new Map<number, Actor>(), markers = new Markers(); ctx.engine.scene.add(markers.mesh); let seen = 0;
  const get = (h: Hero, c: ViewCtx): Actor => { let a = actors.get(h.id); if (a && a.hero !== h.hero) { a.dispose(c); actors.delete(h.id); a = undefined; } if (!a) { a = new Actor(h.hero, h.id % 4, h, c); actors.set(h.id, a); } return a; };
  for (const h of ctx.state.heroes) get(h, ctx);
  return {
    update(c) { for (const h of c.state.heroes) get(h, c).update(h, c, markers); if (c.state.heroes.length !== seen) { seen = c.state.heroes.length; for (const [id, a] of actors) if (!c.state.heroes.some((h) => h.id === id)) { a.dispose(c); actors.delete(id); markers.s[id % 4].show = 0; } } markers.sync(); },
    onEvent(e: SimEvent, c) {
      switch (e.e) {
        case 'cast': if (!e.again) actors.get(e.by)?.play(e.slot === 'r' ? 'r' : 'q', e.dir); break;
        case 'swing': { const a = actors.get(e.by); if (a) { a.up = e.up; a.full = e.arc > 3; } break; }
        case 'hit': if (e.src === 'blade') actors.forEach((a) => a.bite(e.x, e.z)); break;
        case 'burst': if (e.kind === 'shards') actors.get(e.by)?.play('mend'); break;
        case 'build': case 'upgrade': actors.get(e.by)?.play('build'); break;
        case 'charm': actors.get(e.by)?.cheer(0.15); break;
        case 'waveclear': actors.forEach((a) => a.cheer(0.15 + a.slot * 0.13)); break;
        case 'lampup': case 'free': actors.get(e.by)?.cheer(0.1); break;
        case 'lamp': if (e.dmg > 0) actors.forEach((a) => { const o = a.fig.object.position, L = c.def.lamp; a.startle(Math.atan2(L.x - o.x, L.z - o.z), c.now); }); break;
        case 'phase': if (e.phase === 'victory' || e.phase === 'defeat') { const n = e.phase; actors.forEach((a) => a.play(n)); } else actors.forEach((a) => { a.fig.stop('victory'); a.fig.stop('defeat'); }); break;
      }
    },
    dispose() { for (const a of actors.values()) a.dispose(ctx); actors.clear(); markers.mesh.removeFromParent(); markers.dispose(); },
  };
}
