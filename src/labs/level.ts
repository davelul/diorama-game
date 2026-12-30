/** Look at a diorama without gameplay: `/?lab=level&level=cove&day=0.4&cam=0,45,60`. */
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { loadArt, loadDef } from '@/levels';
import { Rng } from '@/core/rng';
import { U } from '@/render/shared';
import type { LevelId } from '@/sim/types';

const lab: LabFactory = async (engine, p) => {
  const id = (p.get('level') ?? 'testbed') as LevelId; const def = await loadDef(id); const art = await (await loadArt(id))({ def, rng: new Rng(id), engine, quality: engine.quality });
  engine.scene.add(art.group); engine.setAtmosphere(art.atmosphere);
  const b = def.bounds; engine.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2;
  U.uWaterY.value = def.waterY ?? -1000;
  if (art.wind) U.uWind.value.set(Math.sin(art.wind.dir * Math.PI / 180), Math.cos(art.wind.dir * Math.PI / 180), art.wind.strength, art.wind.gust);
  const day = Number(p.get('day') ?? 0);
  const shot = p.get('beauty'); const c = def.camera;
  if (shot !== null && art.beauty?.[+shot]) { const s = art.beauty[+shot]; engine.camera.position.set(...s.pos); engine.camera.fov = s.fov; engine.camera.updateProjectionMatrix(); engine.camera.lookAt(...s.look); engine.focus.set(...s.look); if (s.aperture) engine.dof.aperture = s.aperture; }
  else camFromParams(engine, p, [c.yaw, c.pitch, c.dist * 1.5, 0, 0, 0, c.fov]);
  const mech = p.get('mech'); const theDay = shot !== null && !p.has('day') && art.beauty?.[+shot] ? art.beauty[+shot].day : day;
  return { update(dt, t) { engine.setDay(theDay); const w = art.wetness; U.uWetness.value = typeof w === 'function' ? w(theDay) : w ?? 0; art.update?.(dt, t, theDay, engine.night); art.onLamp?.(1, 99); if (mech !== null) { const [i, ph, pr] = mech.split(','); art.onMech?.(+i, ph as any, +pr); } } };
};
export default lab;
