/**
 * The Hearth on a hill: `/?lab=hearth` (one, close) · `&show=states` (full, hurt, failing, out) · `&show=steps` (improvements 0..3) · `&show=forms` (altar, crown, crescent, none)
 * `&level=temple`: in its place on an island, as view/hearth SPOTS has it, or the level's own if its art has built one (`&at=x,y,z` `&foot=` `&size=` `&cradle=` overrule).
 * `&hp=0.5` `&lv=2` `&spare=0` `&flare=0.2` (seconds since) `&joy=1` `&hit=0.1` `&cradle=crown` `&size=1` `&rise=3.6` `&turn=deg` `&day=0..1` `&cam=yaw,pitch,dist,tx,ty,tz,fov` `&ground=0`. Everything but the forms can be changed without reloading (`--views`).
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { patchMaterial } from '@/render/patch';
import { DAY } from '@/render/presets';
import { Hearth, SPOTS, type CradleKind } from '@/view/hearth';
import { loadArt, loadDef } from '@/levels';
import { Rng } from '@/core/rng';
import { U } from '@/render/shared';
import type { LevelId } from '@/sim/types';

const lab: LabFactory = async (engine, p0) => {
  let p = p0; const num = (k: string, d: number): number => Number(p.get(k) ?? d), show = p.get('show') ?? ''; engine.setAtmosphere(DAY()); engine.sceneRadius = num('radius', 14);
  if (p.has('level')) {
    const id = p.get('level') as LevelId, def = await loadDef(id), art = await (await loadArt(id))({ def, rng: new Rng(id), engine, quality: engine.quality }), b = def.bounds, q = SPOTS[id] ?? { cradle: 'altar', size: 1 }, l = def.lamp, spot = Hearth.spot(def); engine.scene.add(art.group); engine.setAtmosphere(art.atmosphere); engine.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2; U.uWaterY.value = def.waterY ?? -1000;
    const at = p.get('at')?.split(',').map(Number) ?? [...spot], foot = p.has('foot') ? num('foot', 0) : def.height(at[0], at[2]); if (p.has('rise')) at[1] = foot + num('rise', 3.6) * num('size', q.size); console.info(`[v] lamp ${l.x.toFixed(2)},${l.y.toFixed(2)},${l.z.toFixed(2)} ground ${def.height(l.x, l.z).toFixed(2)} at ${at.map((v) => v.toFixed(2))} foot ${foot.toFixed(2)}`);
    const own = Hearth.near(l, 8), h = own ?? (p.get('star') === '0' ? null : new Hearth(engine, { at: at as [number, number, number], cradle: (p.get('cradle') ?? q.cradle) as CradleKind, size: num('size', q.size), foot, turn: p.has('turn') ? (num('turn', 0) * Math.PI) / 180 : q.turn })); if (h && !own) engine.scene.add(h.group); if (own) console.info('[v] the level has its own Hearth'); const look = (): void => { camFromParams(engine, p, [def.camera.yaw, 30, 22, at[0], at[1] - 0.5, at[2], 30]); engine.dof.aperture = num('blur', 0.15); }; look();
    return { set(v) { p = v; look(); }, update(dt, t) { engine.setDay(num('day', 0.3)); art.update?.(dt, t, engine.day, engine.night); art.onLamp?.(num('old', own ? num('hp', 1) : 1), 99); if (h) { h.health(num('hp', 1)); h.improve(num('lv', 0)); if (!own) h.update(dt); } } };
  }
  const mat = new THREE.MeshStandardMaterial({ color: p.get('soil') ? '#' + p.get('soil') : '#6f9a50', roughness: 0.95 }); mat.userData.ink = 0; const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), patchMaterial(mat)); ground.receiveShadow = true; engine.scene.add(ground);
  const rise = num('rise', 3.6), size = num('size', 1), row = (n: number, gap: number): number[] => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap);
  const mk = (x: number, kind: CradleKind, foot = 0): Hearth => { const h = new Hearth(engine, { at: [x, foot + (kind === 'altar' ? rise : kind === 'crown' ? 1.75 : 2.9) * size, 0], foot, cradle: kind, size, turn: (num('turn', 0) * Math.PI) / 180 }); engine.scene.add(h.group); return h; };
  const hs = show === 'forms' ? row(4, 6).map((x, i) => mk(x, (['altar', 'crown', 'crescent', 'none'] as const)[i])) : show ? row(4, 6.4).map((x) => mk(x, (p.get('cradle') ?? 'altar') as CradleKind)) : [mk(0, (p.get('cradle') ?? 'altar') as CradleKind)];
  const cam = (): void => camFromParams(engine, p, show ? [0, 20, 40, 0, 2.6, 0, 30] : [0, 16, 15, 0, 2.6, 0, 30]); cam(); for (const h of hs) h.health(1);
  let fl = -1, joy = -1;
  return { set(q) { p = q; cam(); }, update(dt) {
    engine.setDay(num('day', 0.2)); hs.forEach((h, i) => { h.health(show === 'states' ? [1, 0.55, 0.2, 0][i] : num('hp', 1), p.has('hit') ? num('hit', 9) : 99); h.improve(show === 'steps' ? i : num('lv', 0), p.get('spare') !== '0'); if (p.has('flare') && fl < 0) h.flare(); if (p.has('joy') && joy < 0) h.triumph(); h.update(dt); }); if (p.has('flare')) fl = 1; if (p.has('joy')) joy = 1;
  } };
};
export default lab;
