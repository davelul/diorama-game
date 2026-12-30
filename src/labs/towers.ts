/**
 * Contraption workshop: `/?lab=towers&type=thimble` (five states in a row) · `&show=all` (chart) · `&type=lens&level=4a&t=fire` · `&show=plots`
 * · `&show=icons`
 * Extra: `&day=0..1` `&aim=deg` `&cam=yaw,pitch,dist,tx,ty,tz,fov` `&dis=1` `&boost=1.5` `&age=0.4` (build-up) `&ramp=1`
 · everything can be changed without reloading (`--views`)
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { patchMaterial } from '@/render/patch';
import { TOWER_IDS, type TowerId } from '@/sim/types';
import type { AtmoKey, LevelDef } from '@/levels/types';
import type { GameState } from '@/sim/types';
import type { ViewCtx } from '@/view/types';
import type { Engine } from '@/render/engine';
import { towerStats } from '@/content/towers';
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
/** the real plot + tower systems on a hand-made state: `&show=plots&plot=0&want=thimble&poured=0.4&preview=lens:4a&near=1&age=0.3&towers=0:watch:2,...` */
async function plotsLab(engine: Engine, p0: URLSearchParams): Promise<{ update(dt: number, t: number): void; set(p: URLSearchParams): void }> {
  const { createPlots, setPlotPreview } = await import('@/view/plots'), { createTowers } = await import('@/view/towers'), { Vfx } = await import('@/view/vfx'); let p = p0; const y = (x: number, z: number): number => 0.35 * Math.sin(x * 0.16) * Math.cos(z * 0.2) * Math.min(1, Math.max(0, (Math.hypot(x, z) - 9) / 6));
  const plots = [{ x: -5.4, z: 0, kind: 'std' }, { x: -1.6, z: 0, kind: 'std', bonus: 'high' }, { x: 3.2, z: 0, rot: 0, kind: 'path' }, { x: 7.8, z: 0, kind: 'std' }] as LevelDef['plots'], def = { id: 'testbed', bounds: { type: 'rect', hx: 30, hz: 26, r: 3 }, height: y, waterY: null, plots, paths: [{ pts: [[3.2, -20], [3.2, 20]], width: 3 }], airPaths: [], mechs: [], colliders: [], lamp: { x: 0, z: -20, y: 0 }, camera: { yaw: 0, pitch: 48, dist: 46 } } as unknown as LevelDef;
  const state = { tick: 0, time: 10, speed: 1, plots: plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 100 })), towers: [], enemies: [], soldiers: [], projectiles: [], pickups: [], zones: [], mechs: [], heroes: [{ nearPlot: -1, pourP: 0, x: 0, z: 9, px: 0, pz: 9 }], unlocked: ['watch', 'pins'], gold: 100, prices: { build: 1, upgrade: 1, sell: 0.7 }, mutators: [], lampHp: 1, lampMaxHp: 1, phase: 'build' } as unknown as GameState;
  const ctx = { engine, def, art: {}, y, state, alpha: 1, now: 10, dt: 0, localSlots: [0], vfx: new Vfx() } as unknown as ViewCtx, sys = [createPlots(ctx), createTowers(ctx)]; let sig = '';
  const set = (q: URLSearchParams): void => {
    p = q; const near = Number(q.get('plot') ?? -1); state.heroes[0].nearPlot = q.get('near') === '0' ? -1 : near; { const h = state.heroes[0], pl = plots[near]; h.x = h.px = pl ? pl.x : 0; h.z = h.pz = pl ? pl.z + 1.8 : 30; } plots.forEach((_, i) => { const o = state.plots[i]; o.want = (i === near ? q.get('want') ?? '' : '') as TowerId; o.poured = i === near ? 100 * Number(q.get('poured') ?? 0) : 0; });
    const pv = q.get('preview')?.split(':'); setPlotPreview(pv ? { plot: near, tower: pv[0] as TowerId, level: parseInt(pv[1] ?? '1'), branch: (pv[1]?.[1] ?? '') as '' } : null);
    if ((q.get('towers') ?? '') !== sig) { sig = q.get('towers') ?? ''; state.towers = sig.split(',').filter(Boolean).map((b, i) => { const [n, ty, l = '1'] = b.split(':'), lv = parseInt(l), pl = plots[+n], st = towerStats(ty as TowerId, lv, (l[1] ?? '') as ''); return { id: 100 * (state.tick + 1) + i, plot: +n, type: ty as TowerId, level: lv as 1, branch: (l[1] ?? '') as '', x: pl.x, z: pl.z, hp: 1, maxHp: 1, aim: 0.5, pitch: 0, targetId: 0, shotT: -9, period: st.period || 1, ramp: 0, disabledT: 0, jam: '' as const, boost: 1, range: st.range, builtT: 0, invested: 100, kills: 0, damage: 0, beams: [] }; }); }
    camFromParams(engine, q, [20, 30, 24, 0.6, 0.8, 0, 28]);
  };
  set(p); return { set, update(dt) { engine.setDay(Number(p.get('day') ?? 0)); state.tick++; state.time += dt; ctx.now = state.time; ctx.dt = dt; if (p.has('age')) for (const t of state.towers) t.builtT = state.time - Number(p.get('age')); for (const s of sys) s.update(ctx); ctx.vfx.update(ctx); } };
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
  if (p.get('show') === 'plots') return plotsLab(engine, p);
  if (p.get('show') === 'icons') {
    const { renderTowerIcon } = await import('@/view/towers'), box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;display:grid;grid-template-columns:repeat(10,1fr);background:linear-gradient(#efe4cc,#3a2c22);z-index:9;align-items:center;justify-items:center'; document.body.append(box);
    let n = 0; return { set(q) { p = q; }, update() { if (n < 50) { const t0 = performance.now(), v = Math.floor(n / 10), cv = renderTowerIcon(engine.renderer, TOWER_IDS[n % 10], Math.min(4, v + 1), v === 4 ? 'b' : v === 3 ? 'a' : '', 128); box.append(cv); n++; if (n % 10 === 1) console.log(`[v] icon ${(performance.now() - t0).toFixed(0)} ms`); } } };
  }
  rebuild(); const tg = [0, 1, 2].map(() => new THREE.Vector3());
  return { set(q) { p = q; rebuild(); }, update(dt, t) {
    engine.setDay(num('day', 0)); glassFov(engine.camera); fx.begin(); const firing = p.get('t') === 'fire', aim = num('aim', 30) * Math.PI / 180, per = num('period', 1.5), ph = num('phase', -1);
    for (const { r, q } of rigs) {
      const shot = firing ? (ph >= 0 ? ph : t % per) : 9; tg.forEach((g, i) => g.set(q.x + Math.sin(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5, 0.5, q.z + Math.cos(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5));
      const f = stillFrame({ t: t + q.v * 3.1, dt, spin: t * 1.0 + 5, night: engine.night, live: true, aim, pitch: num('pitch', 0), shot, period: per, ramp: num('ramp', firing ? 1 : 0), dis: num('dis', 0), boost: num('boost', 1), hp: num('hp', 1), wealth: num('wealth', 0.5), event: firing ? shot : 99, chew: num('chew', 99), seed: q.v, targets: tg, nt: firing ? (q.v === 4 ? 3 : 1) : 0 });
      r.resetPose(); r.data.flash *= Math.exp(-7 * dt); r.data.dis = f.dis; r.data.boost = f.boost - 1; r.data.heat = f.ramp; r.data.swirl = f.spin; r.data.hurt = 0; r.age = num('age', 99); r.fall = num('fall', -1); r.d.anim(r, f, fx); r.update();
    }
    fx.end();
  } };
};
export default lab;
