/**
 * Contraptions. `createTowers` drives one rig per standing tower (standing.ts), makes designs before they are needed (ahead.ts), sends the dragons out (flight.ts) and draws what the Lamp wears (lamp.ts); `buildTowerModel` hands the same models to menus.
 * What a full board costs (contracts.md, D2): each tower is one draw, and a second one for its glass where there is real glass. On high and above each throws its own shadow, with its lighter model. On medium and low all shadows together are one draw (shade.ts), and glass is part of the body on low.
 * All beams, smoke, sparks, notes: 2 instanced draws in total.
 */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { U } from '@/render/shared';
import { TOWERS, towersBuilt } from '@/content/towers';
import { holds } from '@/content/hand';
import type { Branch, Enemy, Soldier, TowerId, Zone } from '@/sim/types';
import type { ViewCtx, ViewSystem } from '../types';
import { Ahead, firstJobs } from './ahead';
import { Mother } from './flight';
import { FOLD_T, Rig, WRECK_T, design, finish, slim, stillFrame, variantOf } from './rig';
import { TowerFx } from './fx';
import { glassFov, glassS } from './glass';
import { Make } from './make';
import { snow } from './paint';
import { LampView, lampDesign } from './lamp';
import { Shade } from './shade';
import { TowerView, type Board } from './standing';
import { plotUi } from './ui';

export { design, Rig, stillFrame, variantOf } from './rig';
export { firstJobs, prewarmTowers } from './ahead';
export { BASE_PATH, BASE_STD, DEAF, plotYaw, roadFrom } from './standing';
export { plotUi, setPlotPreview, type PlotPreview } from './ui';

/** A posed, finished model for menus and showcases. Add it to any scene of the engine; it holds still. */
export function buildTowerModel(type: TowerId, level = 1, branch: Branch = ''): THREE.Object3D { const r = new Rig(design(type, variantOf(level, branch))); r.d.anim(r, stillFrame(), null); r.update(); r.root.userData.rig = r; return r.root; }

const SNOW = snow(), PANE = glassS('#9fe8ff');
/** pixels a unit has on the screen: under the first number the lighter model does, under the second the lightest. Coming back takes a little more, so that nobody flickers between two */
const FINE = 22, TINY = 12, BACK = 1.12;

/** somebody who lives on a tower. The side its shadow is drawn from is settled now: left to the engine it changes after the first picture, and the shader with it */
const guest = (m: THREE.Mesh, casts: boolean): void => { const a = m.material as THREE.Material | undefined; if (a && a.shadowSide === null && a.side === THREE.FrontSide) a.shadowSide = THREE.FrontSide; if (!casts) m.castShadow = false; };

export function createTowers(ctx: ViewCtx): ViewSystem {
  const group = new THREE.Group(); group.name = 'towers'; ctx.engine.scene.add(group); const fx = new TowerFx(), lamp = new LampView(group); ctx.engine.scene.add(fx.group);
  const views = new Map<number, TowerView>(), leaving: Rig[] = [], enemies = new Map<number, Enemy>(), soldiers = new Set<number>(), drakes: Zone[] = [], out = new Set<number>(), stand: Rig[] = [], mothers: Mother[] = []; let looks = false, first = true; const shade = new Shade(fx.group);
  for (const f of firstJobs(ctx.state, ctx.localSlots?.[0] ?? 0)) f(); if (!ctx.state.unlocked?.length && !ctx.state.heroes?.length) for (const t of towersBuilt()) design(t, 1); for (let i = 1; i < 4; i++) lampDesign(i);
  const ahead = new Ahead(), spare: Rig[] = [];   // one with glass wears every shader a tower can need
  const hoverOf = (c: ViewCtx, plot: number): number => { let h = plotUi.hover === plot || plotUi.preview?.plot === plot || plotUi.preview2?.plot === plot ? 1 : 0; for (const s of c.localSlots) if (c.state.heroes[s]?.nearPlot === plot) h = Math.max(h, 0.55); return h; };
  const board: Board = { enemies, drakes, out, get all() { return ctx.state.towers; }, top: (id, v) => { const w = views.get(id); if (!w || w.rig.gone >= 0) return false; const r = w.rig; r.d.anchors.star ? r.at('star', v) : v.copy(r.root.position).setY(r.root.position.y + r.d.height * 0.82); return true; } };
  /** whoever has dragons may at some time see their mother */
  const roosts = (c: ViewCtx): boolean => !!TOWERS.roost && ((c.state.heroes ?? []).some((h) => h.hand !== undefined && holds(h.hand, 'roost')) || (c.state.unlocked ?? []).includes('roost'));
  return {
    update(c) {
      glassFov(c.engine.camera); fx.begin(); const S = c.state, me = c.localSlots?.[0] ?? 0; if (!first) ahead.tick(S, me, c.dt);
      if (looks) { enemies.clear(); for (const e of S.enemies) enemies.set(e.id, e); } looks = false; drakes.length = 0; if (S.zones) for (const z of S.zones) if (z.kind === 'drake') drakes.push(z);
      out.clear(); for (const s of S.soldiers) { if (s.owner >= 100 && (s as Soldier).kind === 'nutcracker') out.add(s.owner); if (s.owner >= 100 && !soldiers.has(s.id)) { soldiers.add(s.id); const v = views.get(s.owner - 100); if (v && !first) v.eventT = c.now; } } if (soldiers.size > 400) { soldiers.clear(); for (const s of S.soldiers) soldiers.add(s.id); }
      const H = U.uResolution.value.y || 720, eye = c.engine.camera.position, px = H / (2 * Math.tan((c.engine.camera.fov * Math.PI) / 360)), least = detail.name === 'low' ? 1 : 0, one = detail.name === 'low' || detail.name === 'medium'; stand.length = 0;
      for (const t of S.towers) {
        let v = views.get(t.id); if (!v) views.set(t.id, (v = new TowerView(c, group, t))); else v.sync(t, c.dt); if (t.type === 'lens' || t.type === 'roost') looks = true; v.update(c, fx, board, hoverOf(c, t.plot));
        const r = v.rig, u = px / Math.max(1, eye.distanceTo(r.root.position)); r.size = Math.max(least, u < TINY * (r.size > 1 ? BACK : 1) ? 2 : u < FINE * (r.size > 0 ? BACK : 1) ? 1 : 0) as 0 | 1 | 2; stand.push(r);
        for (const g of r.root.children) for (const m of g.children) guest(m as THREE.Mesh, least === 0 || t.type === 'roost');   // dragons, flames, moons: what goes about a tower. On low only the dragons throw a shadow
      }
      // gone: sold ones fold themselves up, chewed ones fly apart
      for (const [id, v] of views) if (v.seen !== S.tick) { views.delete(id); v.dispose(); const r = v.rig; r.gone = 0; r.wreck = v.t.hp <= 0; r.age = 99; r.crouch = 0; r.data.hush = 0; leaving.push(r); }
      for (let i = leaving.length - 1; i >= 0; i--) { const r = leaving[i]; r.gone += c.dt; if (r.gone > (r.wreck ? WRECK_T : FOLD_T)) { r.dispose(); leaving.splice(i, 1); continue; } r.resetPose(); r.update(); stand.push(r); }
      if (one) shade.update(stand); else if (shade.mesh.visible) { shade.update([]); for (const r of stand) r.casts(true); }
      for (const m of mothers) m.update(c, drakes, fx); lamp.update(c, fx); fx.end(); first = false;
    },
    onEvent(e, c) {
      if (e.e === 'income' || e.e === 'free') views.get(e.tower)?.told(e, c.now);
      else if (e.e === 'wake') { const v = views.get(e.id); if (!v) return; v.told(e, c.now); if (v.t.type === 'roost') { let m = mothers.find((q) => q.free); if (!m) mothers.push((m = new Mother(fx.group))); m.call(c, e.id, e); } }
      else if (e.e === 'tower' && e.k === 'port') { let to: TowerView | null = null, d = 9; for (const v of views.values()) if (v.t.type === 'portal') { const q = (v.t.targetId === e.id ? 0 : 4) + Math.hypot(v.t.x - e.x, v.t.z - e.z) * 0.1; if (q < d) { d = q; to = v; } } to?.told(e, c.now); }   // its id is the monster's: the gate that has just taken it
      else if (e.e === 'lampup') lamp.lampup(); else if (e.e === 'flare') lamp.flared();
    },
    // the Hearth's gold, a pebble with a skinned piece of glass (Glass Ice may be built in the middle of a fight, and its shader must not be born there), and the mother of the dragons
    // The shadow they all share is tried on with the same pebble; the mother hangs in the scene from now on, for whoever is taken out of it loses his shaders
    warm() { const b = new Make('warm'); b.ball(SNOW, 0.1); b.part('g', [0, 0.2, 0], () => b.glass(() => b.ball(PANE, 0.1))); const all = [lampDesign(3), finish(b, 'warm', 'globe', 5, () => {})].map((d) => { const r = new Rig(d, false); r.update(); r.root.updateMatrixWorld(true); spare.push(r); return r; }); if (!shade.mesh.visible) { slim(all[1].d); shade.update([all[1]]); } if (roosts(ctx) && !mothers.length) mothers.push(new Mother(fx.group)); return all.map((r) => r.root); },
    dispose() { ahead.dispose(); for (const r of spare) r.dispose(); for (const v of views.values()) { v.dispose(); v.rig.dispose(); } for (const r of leaving) r.dispose(); for (const m of mothers) m.dispose(); views.clear(); shade.dispose(); lamp.dispose(); fx.dispose(); group.removeFromParent(); fx.group.removeFromParent(); },
  };
}
