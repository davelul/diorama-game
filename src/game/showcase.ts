/** The diorama on display behind the menus: no rules, just light, weather and a slow camera. Also stages the hero figure for hero select. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelArt, LevelDef } from '@/levels/types';
import { hasLevel, loadArt, loadDef } from '@/levels';
import { Rng } from '@/core/rng';
import { DEG, damp } from '@/core/math';
import { U } from '@/render/shared';
import { DEFAULT_ATMO } from '@/render/engine';
import { disposeArt } from '@/view/gameview';
import { gatesOf } from '@/kit/gates';
import type { HeroId, LevelId } from '@/sim/types';
import { buildHeroFigure } from '@/view/figures';
import { PLAYER_COLORS } from '@/core/palette';
import type { LogicalLight } from '@/render/lights';

export type ShowcaseView = 'menu' | 'cabinet' | 'hero';
const right = new THREE.Vector3(), fwd = new THREE.Vector3();
const place = (l: LogicalLight, x: number, y: number, z: number, i: number): void => { l.pos.set(x, y, z); l.intensity = i; };
type Rect = { left: number; top: number; width: number; height: number };

export class Showcase {
  level: LevelId | null = null; view: ShowcaseView = 'menu'; still = false;
  private art: LevelArt | null = null; private def: LevelDef | null = null; private t = 0; private day = 0.3; private want: LevelId | null = null; private work: Promise<void> | null = null;
  private fig: { id: HeroId; f: ReturnType<typeof buildHeroFigure>; group: THREE.Group; t: number; color: number; key: LogicalLight; rim: LogicalLight } | null = null; private rect: Rect | null = null; private figWant: { id: HeroId; color: number } | null = null;
  constructor(readonly engine: Engine) {}
  /** Put a diorama on display. Loads in the background; keeps the old one until the new one is ready to build. */
  show(id: LevelId): Promise<void> { if (!hasLevel(id)) return Promise.resolve(); this.want = id; return (this.work ??= this.build().finally(() => { this.work = null; })); }
  private async build(): Promise<void> {
    let next: LevelId | null = null;
    try {
      while (this.want && this.want !== this.level) {
        next = this.want; const def = await loadDef(next); const build = await loadArt(next); if (this.want !== next) continue; this.clearLevel();
        const art = await build({ def, rng: new Rng(def.id), engine: this.engine, quality: this.engine.quality });
        if (this.want !== next) { disposeArt(this.engine, art); continue; }
        const e = this.engine; gatesOf(e, def, art); e.scene.add(art.group); e.setContent(art.group); e.setAtmosphere(art.atmosphere);
        const b = def.bounds; e.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2; U.uWaterY.value = def.waterY ?? -1000;
        if (art.wind) U.uWind.value.set(Math.sin(art.wind.dir * DEG), Math.cos(art.wind.dir * DEG), art.wind.strength, art.wind.gust);
        this.art = art; this.def = def; this.level = next; this.day = art.beauty?.[0]?.day ?? 0.3; await e.warmup();
      }
    } catch (e) { console.warn('[showcase]', next, e); this.engine.clearLevel(); if (this.want === next) this.want = null; }   // the menus work without a view
  }
  /** Hero select: the figure stands in this CSS rectangle. null hides it. */
  portrait(id: HeroId | null, rect: Rect | null, color = 0): void { this.figWant = id && rect ? { id, color } : null; this.rect = rect; }
  private clearLevel(): void { if (this.art) { this.dropFigure(); disposeArt(this.engine, this.art); } this.art = null; this.def = null; this.level = null; }
  private dropFigure(): void { if (this.fig) { this.engine.scene.remove(this.fig.group); this.fig.f.dispose(); this.engine.lights.remove(this.fig.key); this.engine.lights.remove(this.fig.rim); this.fig = null; } }
  /** Take everything down. Resolves once the plinth is really free: a diorama still being put together is thrown away first. */
  async clear(): Promise<void> { this.want = null; this.dropFigure(); this.figWant = null; this.engine.camera.clearViewOffset(); this.clearLevel(); while (this.work) await this.work; }
  get visible(): boolean { return !!this.art || !!this.fig; }

  update(dt: number): void {
    const e = this.engine, cam = e.camera; this.t += dt;
    if (!this.art && e.atmosphere.length === 0) e.setAtmosphere([DEFAULT_ATMO]);
    e.setDay(this.day); const art = this.art, def = this.def;
    if (art && def) {
      const w = art.wetness; U.uWetness.value = typeof w === 'function' ? w(e.day) : w ?? 0; art.update?.(dt, e.time + dt, e.day, e.night); art.gates?.update(dt, e.time + dt, e.night); art.onLamp?.(1, 99);
      const s = art.beauty?.[0]; const a = Math.sin(this.t * 0.055) * (this.still ? 0 : 9) * DEG; const far = this.view === 'cabinet' ? 1.12 : 1;
      if (s) {
        const lx = s.look[0], lz = s.look[2], dx = (s.pos[0] - lx) * far, dz = (s.pos[2] - lz) * far;
        cam.position.set(lx + dx * Math.cos(a) + dz * Math.sin(a), s.look[1] + (s.pos[1] - s.look[1]) * far + Math.sin(this.t * 0.11) * 0.6, lz + dz * Math.cos(a) - dx * Math.sin(a)); cam.lookAt(...s.look);
        if (cam.fov !== s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); } e.focus.set(...s.look);
      } else { const d = def.camera.dist * 1.5 * far, p = 34 * DEG, y = def.camera.yaw * DEG + a; cam.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); cam.lookAt(0, 1, 0); e.focus.set(0, 1, 0); }
      e.dof.aperture = damp(e.dof.aperture, this.view === 'menu' ? s?.aperture ?? 0.5 : 0.9, 2, dt);
    }
    this.stageFigure(dt);
    e.update(dt);
  }
  /** The figure stands on the diorama's lamp-lit air in front of the camera, sized to the rectangle; the world behind falls out of focus. */
  private stageFigure(dt: number): void {
    const want = this.figWant; if (!want || !this.rect) { this.dropFigure(); return; }
    if (!this.fig || this.fig.id !== want.id) { this.dropFigure(); const f = buildHeroFigure(want.id, want.color); const group = new THREE.Group(); group.userData.noFit = true; group.add(f.object); this.engine.scene.add(group);
      const L = this.engine.lights, key = L.add({ x: 0, y: 0, z: 0, color: '#ffe2b4', intensity: 1, radius: 12, priority: 99 }), rim = L.add({ x: 0, y: 0, z: 0, color: '#8fc2ff', intensity: 1, radius: 12, priority: 98 }); this.fig = { id: want.id, f, group, t: 0, color: want.color, key, rim }; }
    if (this.fig.color !== want.color) { this.fig.color = want.color; this.fig.f.setColor(PLAYER_COLORS[want.color]); }
    const g = this.fig, e = this.engine, cam = e.camera, c = e.container, r = this.rect; g.t += dt;
    const dist = 9, H = 2 * Math.tan((cam.fov * DEG) / 2) * dist; const size = ((r.height / c.clientHeight) * H * 0.78) / 1.9;
    cam.updateMatrixWorld(); const nx = ((r.left + r.width / 2) / c.clientWidth) * 2 - 1, ny = 1 - ((r.top + r.height * 0.9) / c.clientHeight) * 2;
    g.group.position.set((nx * H * cam.aspect) / 2, (ny * H) / 2, -dist).applyMatrix4(cam.matrixWorld); g.group.scale.setScalar(size);
    g.group.rotation.set(0, Math.atan2(cam.position.x - g.group.position.x, cam.position.z - g.group.position.z) + Math.sin(g.t * 0.5) * 0.5, 0);
    // studio light: warm key from the front left, cool rim from behind right
    const R = right.setFromMatrixColumn(cam.matrixWorld, 0), P = g.group.position, back = fwd.setFromMatrixColumn(cam.matrixWorld, 2);
    place(g.key, P.x - R.x * 2.2 * size + back.x * 2.6 * size, P.y + 2.9 * size, P.z - R.z * 2.2 * size + back.z * 2.6 * size, 13 * size * size); place(g.rim, P.x + R.x * 1.7 * size - back.x * 1.9 * size, P.y + 2.3 * size, P.z + R.z * 1.7 * size - back.z * 1.9 * size, 16 * size * size);
    g.f.update(dt, g.t % 9 > 6.4 ? 'aim' : 'idle'); e.focus.copy(g.group.position);
  }
}
