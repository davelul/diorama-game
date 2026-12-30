/**
 * Contraption workshop: `/?lab=towers&type=thimble` (five states in a row) · `&types=watch,lens` · `&show=all` (chart) · `&type=lens&level=4a&t=fire&phase=0.1`
 * `&show=plots` puts the real systems on a hand-made state (see plotsLab). Extra: `&day=0..1` `&aim=deg` `&cam=yaw,pitch,dist,tx,ty,tz,fov` `&dis=1&jam=2` `&boost=1.5` `&age=0.4` `&up=1` (build-up, upgrade) `&gone=0.2` `&ramp=1`. Everything can be changed without reloading (`--views`).
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { GameState } from '@/sim/types';
import type { ViewCtx } from '@/view/types';
import { towerStats } from '@/content/towers';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { patchMaterial } from '@/render/patch';
import { TOWER_IDS, type TowerId } from '@/sim/types';
import { DAY } from '@/render/presets';
import { Rig, design, stillFrame, type Variant } from '@/view/towers/rig';
import { TowerFx } from '@/view/towers/fx';
import { glassFov } from '@/view/towers/glass';

const L: Record<string, Variant> = { 1: 1, 2: 2, 3: 3, '4a': 4, '4b': 5, 5: 5, 4: 4 };
interface Item { type: TowerId; v: Variant; x: number; z: number }
function layout(p: URLSearchParams): Item[] {
  const o: Item[] = [], list = (p.get('types') ?? p.get('type') ?? 'watch').split(',') as TowerId[];
  if (p.get('show') === 'all') TOWER_IDS.forEach((t, i) => { for (let v = 1; v <= 5; v++) o.push({ type: t, v: v as Variant, x: (v - 3) * 3.7 + (i % 2 ? 9.9 : -9.9), z: (Math.floor(i / 2) - 2) * 5.6 }); });
  else if (p.get('level')) list.forEach((type, i) => o.push({ type, v: L[p.get('level')!], x: (i % 5 - (Math.min(5, list.length) - 1) / 2) * 4.2, z: (Math.floor(i / 5) - (Math.ceil(list.length / 5) - 1) / 2) * 5.5 }));
  else list.forEach((type, r) => { for (let v = 1; v <= 5; v++) o.push({ type, v: v as Variant, x: (v - 3) * (type === 'pins' ? 4.4 : 3.5), z: (r - (list.length - 1) / 2) * 5.5 }); });
  return o;
}
/** the real plot + tower systems on a hand-made state: `&show=plots&plot=0&want=thimble&poured=0.4&preview=lens:4a&near=1&age=0.3&towers=0:watch:2,...&jam=web&boost=1.6&lamp=2&nearlamp=1&lampposed=0.5&drops=1&sell=1` */
async function plotsLab(engine: Engine, p0: URLSearchParams): Promise<{ update(dt: number, t: number): void; set(p: URLSearchParams): void }> {
  const { createPlots, setPlotPreview } = await import('@/view/plots'), { createTowers } = await import('@/view/towers'), { createPickups } = await import('@/view/pickups'), { Vfx } = await import('@/view/vfx'); let p = p0; const y = (x: number, z: number): number => 0.35 * Math.sin(x * 0.16) * Math.cos(z * 0.2) * Math.min(1, Math.max(0, (Math.hypot(x, z) - 9) / 6));
  const plots = [{ x: -5.4, z: 0, kind: 'std' }, { x: -1.6, z: 0, kind: 'std', bonus: 'high' }, { x: 3.2, z: 0, rot: 0, kind: 'path' }, { x: 7.8, z: 0, kind: 'std' }] as LevelDef['plots'], def = { id: 'testbed', bounds: { type: 'rect', hx: 30, hz: 26, r: 3 }, height: y, waterY: null, plots, paths: [{ pts: [[3.2, -20], [3.2, 20]], width: 3 }], airPaths: [], mechs: [], colliders: [], lamp: { x: 0.6, z: -6, y: 2.6 }, camera: { yaw: 0, pitch: 48, dist: 46 } } as unknown as LevelDef;
  const state = { tick: 0, time: 10, speed: 1, plots: plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 100 })), towers: [], enemies: [], soldiers: [], projectiles: [], pickups: [], zones: [], mechs: [], heroes: [{ nearPlot: -1, pourP: 0, x: 0, z: 9, px: 0, pz: 9 }], unlocked: ['watch', 'pins'], gold: 100, prices: { build: 1, upgrade: 1, sell: 0.7 }, mutators: [], lampHp: 1, lampMaxHp: 1, lamp: { level: 0, poured: 0, cost: 0, r: 0, spare: true }, phase: 'build' } as unknown as GameState;
  const ctx = { engine, def, art: {}, y, state, alpha: 1, now: 10, dt: 0, localSlots: [0], vfx: new Vfx() } as unknown as ViewCtx, sys = [createPlots(ctx), createTowers(ctx), createPickups(ctx)]; let sig = '';
  const set = (q: URLSearchParams): void => {
    p = q; const near = Number(q.get('plot') ?? -1); state.heroes[0].nearPlot = q.get('near') === '0' ? -1 : near; { const h = state.heroes[0], pl = plots[near]; h.x = h.px = pl ? pl.x : 0; h.z = h.pz = pl ? pl.z + 1.8 : 30; } plots.forEach((_, i) => { const o = state.plots[i]; o.want = (i === near ? q.get('want') ?? '' : '') as TowerId; o.poured = i === near ? 100 * Number(q.get('poured') ?? 0) : 0; });
    const pv = q.get('preview')?.split(':'); setPlotPreview(pv ? { plot: near, tower: pv[0] as TowerId, level: parseInt(pv[1] ?? '1'), branch: (pv[1]?.[1] ?? '') as '' } : null);
    if ((q.get('towers') ?? '') !== sig) { sig = q.get('towers') ?? ''; state.towers = sig.split(',').filter(Boolean).map((b, i) => { const [n, ty, l = '1'] = b.split(':'), lv = parseInt(l), pl = plots[+n], st = towerStats(ty as TowerId, lv, (l[1] ?? '') as ''); return { id: 100 * (state.tick + 1) + i, plot: +n, type: ty as TowerId, level: lv as 1, branch: (l[1] ?? '') as '', x: pl.x, z: pl.z, hp: 1, maxHp: 1, aim: 0.5, pitch: 0, targetId: 0, shotT: -9, period: st.period || 1, ramp: 0, disabledT: 0, jam: '' as const, boost: 1, range: st.range, builtT: 0, invested: 100, kills: 0, damage: 0, beams: [] }; }); }
    { const lv = Number(q.get('lamp') ?? 0); state.lamp = { level: lv, poured: 100 * Number(q.get('lamppour') ?? 0), cost: lv < 3 ? 100 : 0, r: [0, 8, 10, 12][lv], spare: q.get('spare') !== '0' }; state.heroes[0].nearLamp = q.get('nearlamp') === '1'; }
    for (const t of state.towers) { t.jam = (q.get('jam') ?? '') as 'web'; t.disabledT = t.jam ? 9 : 0; t.boost = Number(q.get('boost') ?? 1); }
    if (q.has('drops') !== state.pickups.length > 0) state.pickups = q.has('drops') ? (['coin', 'coin', 'bigcoin', 'oil', 'spark', 'coin'] as const).map((kind, i) => ({ id: i + 1, kind, x: -4 + i * 1.6, z: 4.4, px: -4 + i * 1.6, pz: 4.4, value: 5, bornT: state.time - 5, to: -1 })) : [];
    camFromParams(engine, q, [20, 30, 24, 0.6, 0.8, 0, 28]);
  };
  set(p); return { set, update(dt) { engine.setDay(Number(p.get('day') ?? 0)); state.tick++; state.time += dt; ctx.now = state.time; ctx.dt = dt; if (p.has('age')) for (const t of state.towers) t.builtT = state.time - Number(p.get('age')); if (p.has('drops')) state.pickups.forEach((k, i) => { k.bornT = state.time - Number(p.get('dropage') ?? 5); k.to = p.has('fly') && i % 2 ? 0 : -1; }); for (const s of sys) s.update(ctx); ctx.vfx.update(ctx); } };
}
const lab: LabFactory = async (engine, p0) => {
  let p = p0; const num = (k: string, d: number): number => Number(p.get(k) ?? d);
  engine.setAtmosphere(DAY()); engine.sceneRadius = num('radius', 10);
  const mat = new THREE.MeshStandardMaterial({ color: '#8fbf5a', roughness: 0.95 }); mat.userData.ink = 0; const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), patchMaterial(mat)); ground.receiveShadow = true; engine.scene.add(ground);
  const fx = new TowerFx(); engine.scene.add(fx.group); const slab = new THREE.CylinderGeometry(1.5, 1.54, 0.28, 32), slabM = new THREE.MeshStandardMaterial({ color: '#cdbf9f', roughness: 0.8 });
  let rigs: { r: Rig; q: Item; m: THREE.Mesh }[] = [], sig = '';
  const rebuild = (): void => {
    const list = layout(p), s = JSON.stringify(list); if (s !== sig) { sig = s; for (const { r, m } of rigs) { r.dispose(); m.removeFromParent(); }
      rigs = list.map((q) => { const d = design(q.type, q.v); console.log(`[v] ${d.key} tris ${d.tris | 0} h ${d.height.toFixed(2)} joints ${d.joints.length} ${d.ms.toFixed(0)}ms`); const r = new Rig(d); r.root.position.set(q.x, 0.14, q.z); r.root.updateMatrixWorld(true); engine.scene.add(r.root); const m = new THREE.Mesh(slab, slabM); m.position.set(q.x, 0, q.z); m.castShadow = m.receiveShadow = true; engine.scene.add(m); return { r, q, m }; }); }
    camFromParams(engine, p, rigs.length === 1 ? [28, 30, 14, 0, 2, 0, 28] : p.get('show') === 'all' ? [0, 44, 66, 0, 0, 0, 30] : [0, 32, 34, 0, 1.6, 0, 26]);
  };
  if (p.get('show') === 'plots') { engine.scene.remove(fx.group); return plotsLab(engine, p); }
  rebuild(); const tg = [0, 1, 2].map(() => new THREE.Vector3());
  return { set(q) { p = q; rebuild(); }, update(dt, t) {
    engine.setDay(num('day', 0.2)); glassFov(engine.camera); fx.begin(); const firing = p.get('t') === 'fire', aim = num('aim', 30) * Math.PI / 180, per = num('period', 1.5), ph = num('phase', -1);
    for (const { r, q } of rigs) {
      const shot = firing ? (ph >= 0 ? ph : t % per) : 9; tg.forEach((g, i) => g.set(q.x + Math.sin(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5, 0.5, q.z + Math.cos(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5));
      const f = stillFrame({ t: t + q.v * 3.1, dt, spin: t * 1.0 + 5, heat: num('ramp', firing ? 1 : 0) * t, whirl: firing ? Math.floor(t / per) + 1 - Math.exp(-5 * (t % per)) : 0, night: engine.night, live: true, aim, pitch: num('pitch', 0), shot, period: per, ant: num('ant', 0), ramp: num('ramp', firing ? 1 : 0), dis: num('dis', 0), boost: num('boost', 1), hp: num('hp', 1), wealth: num('wealth', 0.5), event: firing ? shot : 99, chew: num('chew', 99), seed: q.v, targets: tg, nt: firing ? (q.v === 4 ? 3 : 1) : 0 }), D = r.data;
      r.resetPose(); D.dis = f.dis; D.kind = num('jam', 1); D.boost = f.boost - 1; D.heat = f.ramp; D.swirl = f.spin; D.hover = num('hover', 0); D.charge = firing ? Math.exp(-shot * 5) : 0.15; r.age = num('age', 99); r.upgrade = p.has('up'); r.gone = num('gone', -1); r.wreck = p.has('wreck'); r.d.anim(r, f, fx); r.update();
    }
    fx.end();
  } };
};
export default lab;
