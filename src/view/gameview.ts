/** Builds and drives everything visible in a run. Owned by the lead; systems are owned by their agents. */
import type { Engine } from '@/render/engine';
import type { LevelArt, LevelDef } from '@/levels/types';
import type { GameState, SimEvent } from '@/sim/types';
import { loadArt } from '@/levels';
import { Rng } from '@/core/rng';
import { U } from '@/render/shared';
import { DEG } from '@/core/math';
import type { ViewCtx, ViewSystem } from './types';
import { Vfx } from './vfx';
import { CameraRig } from './camera';
import { createEnemies } from './enemies';
import { createHeroes } from './heroes';
import { createSoldiers } from './soldiers';
import { createTowers } from './towers';
import { createPlots } from './plots';
import { createProjectiles } from './projectiles';
import { createPickups } from './pickups';
import { createZones } from './zones';
import { createWeather } from './weather';

export class GameView {
  readonly cam = new CameraRig();
  /** override time of day (photo mode, menus); null = follow the sim */
  dayOverride: number | null = null;
  private constructor(readonly ctx: ViewCtx, private systems: ViewSystem[]) {}

  static async create(engine: Engine, def: LevelDef, state: GameState, localSlots: number[]): Promise<GameView> {
    const build = await loadArt(def.id);
    const art: LevelArt = await build({ def, rng: new Rng(def.id), engine, quality: engine.quality });
    engine.scene.add(art.group);
    engine.setAtmosphere(art.atmosphere);
    const b = def.bounds; engine.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2;
    if (art.wind) U.uWind.value.set(Math.sin(art.wind.dir * DEG), Math.cos(art.wind.dir * DEG), art.wind.strength, art.wind.gust);
    U.uWaterY.value = def.waterY ?? -1000;
    const ctx: ViewCtx = { engine, def, art, y: def.height, state, alpha: 1, now: state.time, dt: 0, localSlots, vfx: new Vfx() };
    const systems = [createPlots, createTowers, createHeroes, createEnemies, createSoldiers, createProjectiles, createPickups, createZones, createWeather].map((f) => f(ctx));
    systems.push(ctx.vfx);
    return new GameView(ctx, systems);
  }
  events(ev: SimEvent[]): void { for (const e of ev) for (const s of this.systems) s.onEvent?.(e, this.ctx); }
  update(state: GameState, alpha: number, dt: number): void {
    const c = this.ctx; c.state = state; c.alpha = alpha; c.dt = dt; c.now = state.time - (1 - alpha) / 30;
    const e = c.engine, a = c.art;
    e.setDay(this.dayOverride ?? state.day);
    const w = a.wetness; U.uWetness.value = typeof w === 'function' ? w(e.day) : w ?? 0;
    for (const s of this.systems) s.update(c);
    a.update?.(dt, e.time, e.day, e.night);
    if (a.onMech) state.mechs.forEach((m, i) => { const d = c.def.mechs[i]; if (m.warnT > 0) a.onMech!(i, 'warn', 1 - m.warnT / Math.max(0.01, d.warn)); else if (m.activeT > 0) a.onMech!(i, 'active', 1 - m.activeT / Math.max(0.01, d.dur)); else a.onMech!(i, 'idle', -1); });
    a.onLamp?.(state.lampHp / state.lampMaxHp, c.now - state.lampHitT);
    this.cam.update(c);
    e.update(dt);
  }
  dispose(): void { for (const s of this.systems) s.dispose?.(); this.ctx.engine.scene.remove(this.ctx.art.group); this.ctx.art.dispose?.(); this.ctx.engine.clearLevel(); }
}
