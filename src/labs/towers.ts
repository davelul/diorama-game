/**
 * Contraption workshop: `/?lab=towers&type=thimble` (five states in a row) · `&show=all` (chart) · `&type=lens&level=4a&t=fire` · `&show=plots`
 * Extra: `&day=0..1` `&aim=deg` `&cam=yaw,pitch,dist,tx,ty,tz,fov` `&dis=1` `&boost=1.5` `&age=0.4` (build-up) `&ramp=1`
 · everything can be changed without reloading (`--views`)
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { patchMaterial } from '@/render/patch';
import { TOWER_IDS, type TowerId } from '@/sim/types';
import type { AtmoKey } from '@/levels/types';
import { DEFAULT_ATMO } from '@/render/engine';
import { Rig, design, stillFrame, type Variant } from '@/view/towers/rig';
import { TowerFx } from '@/view/towers/fx';
import { glassFov } from '@/view/towers/glass';

const L: Record<string, Variant> = { 1: 1, 2: 2, 3: 3, '4a': 4, '4b': 5, 5: 5, 4: 4 };
interface Item { type: TowerId; v: Variant; x: number; z: number }
function layout(p: URLSearchParams): Item[] {
  const type = (p.get('type') ?? 'watch') as TowerId, o: Item[] = [];
  if (p.get('show') === 'all') TOWER_IDS.forEach((t, i) => { for (let v = 1; v <= 5; v++) o.push({ type: t, v: v as Variant, x: (v - 3) * 3.4 + (i % 2 ? 9 : -9), z: (Math.floor(i / 2) - 2) * 5 }); });
  else if (p.get('level')) o.push({ type, v: L[p.get('level')!], x: 0, z: 0 });
  else for (let v = 1; v <= 5; v++) o.push({ type, v: v as Variant, x: (v - 3) * (type === 'pins' ? 4.2 : 3.3), z: 0 });
  return o;
}
const lab: LabFactory = async (engine, p0) => {
  let p = p0; const D = DEFAULT_ATMO, num = (k: string, d: number): number => Number(p.get(k) ?? d);
  const keys: AtmoKey[] = [{ ...D, sunAz: -38, sunEl: 46 }, { ...D, t: 0.5, sunAz: -70, sunEl: 14, sunColor: '#ff9a52', sunI: 3.2, skyMid: '#f1b58a' }, { ...D, t: 0.75, sunAz: 50, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1, back: { top: '#0a0c14', low: '#141a28' } }, { ...D, t: 1 }];
  engine.setAtmosphere(keys); engine.sceneRadius = num('radius', 10);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), patchMaterial(new THREE.MeshStandardMaterial({ color: '#8c8a62', roughness: 0.95 }))); ground.receiveShadow = true; engine.scene.add(ground);
  const fx = new TowerFx(); engine.scene.add(fx.group); const slab = new THREE.CylinderGeometry(1.3, 1.36, 0.28, 40), slabM = new THREE.MeshStandardMaterial({ color: '#77736a', roughness: 0.8 });
  let rigs: { r: Rig; q: Item; m: THREE.Mesh }[] = [], sig = '';
  const rebuild = (): void => {
    const list = layout(p), s = JSON.stringify(list); if (s !== sig) { sig = s; for (const { r, m } of rigs) { r.dispose(); m.removeFromParent(); }
      rigs = list.map((q) => { const d = design(q.type, q.v); console.log(`[v] ${d.key} tris ${d.tris | 0} h ${d.height.toFixed(2)} joints ${d.joints.length} ${d.ms.toFixed(0)}ms`); const r = new Rig(d); r.root.position.set(q.x, 0.14, q.z); r.root.updateMatrixWorld(true); engine.scene.add(r.root); const m = new THREE.Mesh(slab, slabM); m.position.set(q.x, 0, q.z); m.castShadow = m.receiveShadow = true; engine.scene.add(m); return { r, q, m }; }); }
    camFromParams(engine, p, rigs.length === 1 ? [28, 22, 14, 0, 2, 0, 28] : p.get('show') === 'all' ? [0, 40, 62, 0, 0, 0, 30] : [0, 26, 26, 0, 1.9, 0, 26]);
  };
  rebuild(); const tg = [0, 1, 2].map(() => new THREE.Vector3());
  return { set(q) { p = q; rebuild(); }, update(dt, t) {
    engine.setDay(num('day', 0)); glassFov(engine.camera); fx.begin(); const firing = p.get('t') === 'fire', aim = num('aim', 30) * Math.PI / 180, per = num('period', 1.5), ph = num('phase', -1);
    for (const { r, q } of rigs) {
      const shot = firing ? (ph >= 0 ? ph : t % per) : 9; tg.forEach((g, i) => g.set(q.x + Math.sin(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5, 0.5, q.z + Math.cos(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5));
      const f = stillFrame({ t: t + q.v * 3.1, dt, spin: t * 1.0 + 5, night: engine.night, live: true, aim, pitch: num('pitch', 0), shot, period: per, ramp: num('ramp', firing ? 1 : 0), dis: num('dis', 0), boost: num('boost', 1), hp: num('hp', 1), wealth: num('wealth', 0.5), event: firing ? shot : 99, chew: num('chew', 99), seed: q.v, targets: tg, nt: firing ? (q.v === 4 ? 3 : 1) : 0 });
      r.resetPose(); r.data.dis = f.dis; r.data.boost = f.boost - 1; r.data.heat = f.ramp; r.data.swirl = f.spin; r.data.hurt = 0; r.age = num('age', 99); r.fall = num('fall', -1); r.d.anim(r, f, fx); r.update();
    }
    fx.end();
  } };
};
export default lab;
