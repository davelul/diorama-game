/** Builds and drives everything visible in a run. Owned by the lead; systems are owned by their agents. */
import { Color } from 'three';
import type * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelArt, LevelDef } from '@/levels/types';
import type { GameState, SimEvent } from '@/sim/types';
import { loadArt } from '@/levels';
import { Rng } from '@/core/rng';
import { U } from '@/render/shared';
import { DEG } from '@/core/math';
import type { ViewCtx, ViewSystem } from './types';
import { Vfx, vfxSettings } from './vfx';
import { CameraRig } from './camera';
import { createEnemies } from './enemies';
import { createHeroes } from './heroes';
import { createSoldiers } from './soldiers';
import { createTowers, design, prewarmTowers } from './towers';
import { createPlots } from './plots';
import { createProjectiles } from './projectiles';
import { createPickups } from './pickups';
import { createZones } from './zones';
import { createWeather } from './weather';
import { createGates } from './gates';
import { createAim } from './aim';
import { createEndScene, type EndScene } from './endings';
import { createGrowth } from './growth';
import { createPets } from './pets';
import { createSkyways } from './skyways';
import { gatesOf } from '@/kit/gates';

/** Let the browser paint the loading screen between heavy steps. */
export const breathe = (): Promise<void> => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

export class GameView {
  readonly cam = new CameraRig();
  /** override time of day (photo mode, menus); null = follow the sim */
  dayOverride: number | null = null;
  /** victory and defeat as they are played on the island, before the report */ readonly ending: EndScene;
  private constructor(readonly ctx: ViewCtx, private systems: ViewSystem[], /** the diorama's own lights */ private own: ReturnType<Engine['lights']['mark']>) { this.ending = createEndScene(ctx, this); }

  /** `ready`: the diorama stands on the plinth already (it was behind the menu, or in the run before) */
  static async create(engine: Engine, def: LevelDef, state: GameState, localSlots: number[], progress: (p: number) => void = () => {}, ready: LevelArt | null = null): Promise<GameView> {
    let art = ready;
    if (!art) { const build = await loadArt(def.id); progress(0.1); await breathe(); art = await build({ def, rng: new Rng(def.id), engine, quality: engine.quality }); progress(0.55); await breathe(); setUp(engine, def, art); }
    const own = engine.lights.mark();
    const ctx: ViewCtx = { engine, def, art, y: def.height, state, alpha: 1, now: state.time, dt: 0, localSlots, vfx: new Vfx() };
    const make = [createGates, createPlots, createTowers, createHeroes, createEnemies, createSoldiers, createProjectiles, createPickups, createZones, createWeather, createSkyways, createPets, createGrowth, createAim]; const systems: ViewSystem[] = [];
    for (const f of make) { systems.push(f(ctx)); progress(0.55 + 0.3 * (systems.length / make.length)); await breathe(); }
    systems.push(ctx.vfx);
    for (const t of state.unlocked) { design(t, 1); await breathe(); } prewarmTowers(state.unlocked);   // the first of each kind is ready when play begins, the finer ones follow in quiet moments
    return new GameView(ctx, systems, own);
  }
  /** Everything play can show is prepared now, behind the loading screen: no shader is made after this. */
  async warm(state: GameState): Promise<void> {
    this.update(state, 1, 0); const w = this.ctx.art.wetness; let wet = false; for (let d = 0; d <= 1; d += 0.05) wet ||= (typeof w === 'function' ? w(d) : w ?? 0) > 0.02;
    await this.ctx.engine.warmup({ extra: this.systems.flatMap((s) => s.warm?.() ?? []), wet });
  }
  private readonly seen = new Set<number>(); /** 0..1: how far morning has come after a victory */ private dawn = 0;
  /** Where the picture should look by itself: a boss in its gate, a gate that opens for the first time far from here, and the Lamp when it is over. */
  private direct(e: SimEvent): void {
    const { def, state } = this.ctx;
    if (e.e === 'phase') { if (e.phase === 'victory' || e.phase === 'defeat') this.cam.finale(def.lamp.x, def.lamp.z); return; }
    if (vfxSettings.reduceFlashes) return; if (e.e === 'entrance') this.cam.glance(e.x, e.z, e.dur + 1.9);
    else if (e.e === 'gate' && !this.seen.has(e.gate) && !this.cam.glancing) { const p = def.paths[e.gate]?.pts[0], h = state.heroes[this.ctx.localSlots[0]]; if (!p || !h) return; this.seen.add(e.gate); if (Math.hypot(p[0] - h.x, p[1] - h.z) > 11) this.cam.glance(p[0], p[1], 2.8); }
  }
  events(ev: SimEvent[]): void { for (const e of ev) { if (e.e === 'entrance' || e.e === 'gate' || e.e === 'phase') this.direct(e); for (const s of this.systems) s.onEvent?.(e, this.ctx); } }
  update(state: GameState, alpha: number, dt: number): void {
    const c = this.ctx; c.state = state; c.alpha = alpha; c.dt = dt; c.now = state.time - (1 - alpha) / 30;
    const e = c.engine, a = c.art;
    if (state.phase === 'victory') this.dawn = Math.min(1, this.dawn + dt / 3.4); const up = this.dawn * this.dawn * (3 - 2 * this.dawn);
    e.setDay(this.dayOverride ?? state.day + (1 - state.day) * up);
    const w = a.wetness; U.uWetness.value = typeof w === 'function' ? w(e.day) : w ?? 0;
    for (const s of this.systems) s.update(c);
    a.update?.(dt, e.time + dt, e.day, e.night);   // engine.update adds dt below: same moment as the shaders
    if (a.onMech) state.mechs.forEach((m, i) => { const d = c.def.mechs[i]; if (m.warnT > 0) a.onMech!(i, 'warn', 1 - m.warnT / Math.max(0.01, d.warn)); else if (m.activeT > 0) a.onMech!(i, 'active', 1 - m.activeT / Math.max(0.01, d.dur)); else a.onMech!(i, 'idle', -1); });
    a.onLamp?.(state.lampHp / state.lampMaxHp, c.now - state.lampHitT);
    this.cam.update(c);
    e.update(dt);
  }
  dispose(): void { disposeArt(this.ctx.engine, this.release()); }
  /** The run is over, the diorama stays: everything the run has put there goes, and what it has set in motion comes to rest. Whoever takes the art looks after it from now on. */
  release(): LevelArt {
    const { engine, art, def } = this.ctx; this.ending.reset(); for (const s of this.systems) s.dispose?.(); this.systems = []; engine.lights.keepOnly(this.own);
    def.mechs.forEach((_, i) => art.onMech?.(i, 'idle', -1)); art.onLamp?.(1, 99); for (const g of art.gates?.gates ?? []) { g.open(0); g.glow(0); g.eyes(0, 0, 1, 0, BLACK); } return art;
  }
}
const BLACK = new Color(0, 0, 0);
/** Put a finished diorama on the plinth: its air, its wind, its water. */
export function setUp(engine: Engine, def: LevelDef, art: LevelArt): void {
  gatesOf(engine, def, art); engine.scene.add(art.group); engine.setContent(art.group); engine.setAtmosphere(art.atmosphere);
  const b = def.bounds; engine.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2; U.uWaterY.value = def.waterY ?? -1000;
  if (art.wind) U.uWind.value.set(Math.sin(art.wind.dir * DEG), Math.cos(art.wind.dir * DEG), art.wind.strength, art.wind.gust);
}

/** Take a diorama off the plinth and give its GPU memory back (materials are shared kits and stay cached). */
export function disposeArt(engine: Engine, art: LevelArt): void {
  engine.scene.remove(art.group); art.gates?.dispose(); art.dispose?.();
  art.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); (m as unknown as THREE.InstancedMesh).isInstancedMesh && (m as unknown as THREE.InstancedMesh).dispose(); });
  engine.clearLevel();
}
