/** Look at a diorama without gameplay: `/?lab=level&level=cove&day=0.4&cam=0,45,60`. With `&emerge` every kind of pest walks out of every gate, one after the other, and nobody shoots (docs/LEVELS.md, "Gates"). */
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { loadArt, loadDef } from '@/levels';
import { gatesOf } from '@/kit/gates';
import { Rng } from '@/core/rng';
import { U } from '@/render/shared';
import type { LevelId } from '@/sim/types';

const lab: LabFactory = async (engine, p) => {
  if (p.has('emerge')) { const q = new URLSearchParams(p); q.set('zoo', '1'); const step = await (await import('@/game/quickrun')).quickRun(engine, q), set = window.__v?.set; return { set: (v) => set?.(v.toString()), update: step }; }
  const id = (p.get('level') ?? 'testbed') as LevelId; const def = await loadDef(id); const art = await (await loadArt(id))({ def, rng: new Rng(id), engine, quality: engine.quality });
  const gates = gatesOf(engine, def, art); engine.scene.add(art.group); engine.setAtmosphere(art.atmosphere);
  const b = def.bounds; engine.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2;
  U.uWaterY.value = def.waterY ?? -1000;
  if (art.wind) U.uWind.value.set(Math.sin(art.wind.dir * Math.PI / 180), Math.cos(art.wind.dir * Math.PI / 180), art.wind.strength, art.wind.gust);
  const c = def.camera; let day = 0, mech: string[] | null = null;
  const set = (p: URLSearchParams): void => {
    const shot = p.get('beauty'), s = shot !== null ? art.beauty?.[+shot] : undefined; engine.dof.aperture = 0.25; engine.dof.focusDistance = -1;
    if (s) { engine.camera.position.set(...s.pos); engine.camera.fov = s.fov; engine.camera.updateProjectionMatrix(); /* push = metres towards the subject, side = metres to the right, rise = metres up, while the eye stays on it: a dolly for film */ const push = +(p.get('push') ?? 0), side = +(p.get('side') ?? 0), rise = +(p.get('rise') ?? 0); if (push || side || rise) { const dx = s.look[0] - s.pos[0], dy = s.look[1] - s.pos[1], dz = s.look[2] - s.pos[2], l = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz) || 1; engine.camera.position.set(s.pos[0] + dx / l * push - dz / h * side, s.pos[1] + dy / l * push + rise, s.pos[2] + dz / l * push + dx / h * side); } engine.camera.lookAt(...s.look); engine.focus.set(...s.look); if (s.aperture) engine.dof.aperture = s.aperture; if (s.focus) engine.dof.focusDistance = Math.max(0.5, s.focus - push); }
    else camFromParams(engine, p, [c.yaw, c.pitch, c.dist * 1.5, 0, 0, 0, c.fov]);
    day = p.has('day') ? Number(p.get('day')) : s?.day ?? day; mech = p.get('mech')?.split(',') ?? null;
  };
  set(p);
  return { set, update(dt, t) { engine.setDay(day); const w = art.wetness; U.uWetness.value = typeof w === 'function' ? w(day) : w ?? 0; art.update?.(dt, t, day, engine.night); gates.update(dt, t, engine.night); art.onLamp?.(1, 99); if (mech) art.onMech?.(+mech[0], mech[1] as any, +mech[2]); } };
};
export default lab;
