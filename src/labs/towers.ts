/**
 * Tower workshop: `/?lab=towers&type=watch` (all looks in a row, with the two awakened ones: `&awake=1`) · `&types=watch,globe,roost` · `&show=all` (chart) · `&type=watch&level=4a&t=fire&phase=0.1` · `&levels=3,4a,5b` (any row; 5a, 5b = awakened)
 * They stand on the island where the monsters have their picture taken (pest-stage.ts), each on its real plate of old stone, in the same three lights: `&day=0` morning, `0.45` evening, `0.75` night. `&stage=plain` is the old green floor.
 * `&show=plots` puts the real systems on a hand-made state, `&show=board` a full board of 22 (see plotsLab).
 * What the game tells a body: `&act=0..1` how near its great moment is · `&waking=1..0` the wind-up · `&woke=0.3` seconds since the blow · `&gold=1&color=17807e` regalia and the owner's colour · `&lent=1..4` · `&mode=0..3` · `&hush=0..1` · `&road=deg` · `&home=0`. `&black=1` shows the outline alone. Extra: `&day=0..1` `&aim=deg` `&since=2` (seconds after the last shot; `shot` belongs to the picture tool) `&cam=yaw,pitch,dist,tx,ty,tz,fov` `&dis=1&jam=2` `&boost=1.5` `&age=0.4` `&up=1` (build-up, upgrade) `&gone=0.2` `&ramp=1`. Everything can be changed without reloading (`--views`).
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { Enemy, GameState, SimEvent, Tower, Zone } from '@/sim/types';
import type { ViewCtx } from '@/view/types';
import { towerStats } from '@/content/towers';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { patchMaterial } from '@/render/patch';
import { TOWER_IDS, type TowerId } from '@/sim/types';
import { DAY } from '@/render/presets';
import { Rig, design, stillFrame, type Variant } from '@/view/towers/rig';
import { STAGE_LIGHT, pestStage, type PestStage } from './pest-stage';
import { foundations } from '@/view/plots/foundation';
import { TowerFx } from '@/view/towers/fx';
import { glassFov } from '@/view/towers/glass';
import { BASE_STD } from '@/view/towers';
import { bitsOf } from '@/content/hand';

const L: Record<string, Variant> = { 1: 1, 2: 2, 3: 3, '4a': 4, '4b': 5, 4: 4, '5a': 6, '5b': 7 };
let blk: THREE.Material | null = null; const black = (): THREE.Material => (blk ??= patchMaterial(new THREE.MeshStandardMaterial({ color: '#000000', roughness: 1 })));
interface Item { type: string; v: Variant; x: number; z: number }
function layout(p: URLSearchParams): Item[] {
  const o: Item[] = [], list = (p.get('types') ?? p.get('type') ?? 'watch').split(','), gap = Number(p.get('gap') ?? 4.4), row = p.get('row');
  if (p.get('show') === 'all') { [...TOWER_IDS].forEach((t, i) => { for (let v = 1; v <= 5; v++) o.push({ type: t, v: v as Variant, x: (v - 3) * 3.7 + (i % 2 ? 9.9 : -9.9), z: (Math.floor(i / 2) - 2) * 5.6 }); }); return o; }
  const lv = (p.get('levels') ?? p.get('level') ?? (p.get('awake') ? '1,2,3,4a,5a,4b,5b' : '1,2,3,4a,4b')).split(',').map((q) => L[q]);
  // one look of many towers, or many looks of each: a row per tower, bent a little toward the viewer
  if (lv.length === 1 || row) list.forEach((type, i) => o.push({ type, v: lv[i % lv.length], x: (i - (list.length - 1) / 2) * gap, z: -Math.abs(i - (list.length - 1) / 2) * 0.3 }));
  else list.forEach((type, r) => lv.forEach((v, i) => { const x = i - (lv.length - 1) / 2; o.push({ type, v, x: x * (type === 'pins' ? gap * 1.2 : gap), z: (r - (list.length - 1) / 2) * 5.8 + Math.abs(x) * 0.25 }); }));
  return o;
}
/**
 * The real plot + tower systems on a hand-made state: `&show=plots&plot=0&want=thimble&poured=0.4&preview=lens:4a&near=1&age=0.3&towers=0:watch:2,...&jam=web&boost=1.6&lamp=2&nearlamp=1&lampposed=0.5&drops=1&sell=1`. Plots: 0 and 3 common, 1 a lookout, 2 on the road.
 * For every tower `&craft=3` (steps; 3 = regalia) `&by=1` `&act=0.6` `&mode=2` `&lent=1` `&aimdeg=40` `&team=2` (players). `&show=board&towers=...`: 22 places, one of each kind awake unless `towers` says otherwise.
 * (A view of `--views` is the whole address again: say `towers=` in each of them.) `&scene=name:seconds` plays something from its beginning to that moment and holds still there: `wake` a tower of level 4 on plot `plot` is woken · `wind` the wind-up and blow of every awake one (1 s, then the blow) · `fly` a pass of a dragon · `mother` · `react` all six reactions.
 */
async function plotsLab(engine: Engine, p0: URLSearchParams): Promise<{ update(dt: number, t: number): void; set(p: URLSearchParams): void }> {
  const { createPlots, setPlotPreview } = await import('@/view/plots'), { createTowers } = await import('@/view/towers'), { createPickups } = await import('@/view/pickups'), { Vfx } = await import('@/view/vfx'); let p = p0; const board = p0.get('show') === 'board', y = (x: number, z: number): number => (board ? 0 : 0.35 * Math.sin(x * 0.16) * Math.cos(z * 0.2) * Math.min(1, Math.max(0, (Math.hypot(x, z) - 9) / 6)));
  const plots = (board ? Array.from({ length: 22 }, (_, i) => ({ x: ((i % 6) - 2.5) * 5.4 + (Math.floor(i / 6) % 2) * 1.6, z: (Math.floor(i / 6) - 1.5) * 6.2, kind: 'std' })) : [{ x: -5.4, z: 0, kind: 'std' }, { x: -1.6, z: 0, kind: 'std', bonus: 'high' }, { x: 3.2, z: 0, rot: 0, kind: 'path' }, { x: 7.8, z: 0, kind: 'std' }]) as LevelDef['plots'], def = { id: 'testbed', bounds: { type: 'rect', hx: 30, hz: 26, r: 3 }, height: y, waterY: null, plots, paths: [{ pts: board ? [[-30, 3.1], [30, 3.1]] : [[3.2, -20], [3.2, 20]], width: 3 }], airPaths: [], mechs: [], colliders: [], lamp: { x: 0.6, z: board ? -40 : -6, y: 2.6 }, camera: { yaw: 0, pitch: 48, dist: 46 } } as unknown as LevelDef;
  const kinds = board ? TOWER_IDS.filter((t) => t !== 'pins' && t !== 'moneybox') : ['watch', 'pins'] as TowerId[], hero = (i: number): object => ({ hand: bitsOf(kinds), craft: '3'.repeat(24), color: i, nearPlot: -1, pourP: 0, x: 0, z: 9, px: 0, pz: 9 });
  const state = { tick: 0, time: 10, speed: 1, plots: plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 100, by: -1 })), towers: [], enemies: [], soldiers: [], projectiles: [], pickups: [], zones: [], mechs: [], heroes: [hero(0)], unlocked: kinds, gold: 100, prices: { build: 1, upgrade: 1, sell: 0.7 }, mutators: [], lampHp: 1, lampMaxHp: 1, lamp: { level: 0, poured: 0, cost: 0, r: 0, spare: true }, phase: 'build', stats: {} } as unknown as GameState;
  const ctx = { engine, def, art: {}, y, state, alpha: 1, now: 10, dt: 0, localSlots: [0], vfx: new Vfx() } as unknown as ViewCtx, sys = [createPlots(ctx), createTowers(ctx), createPickups(ctx)]; let sig = '', held = false;
  const step = (dt: number): void => { state.tick++; state.time += dt; ctx.now = state.time; ctx.dt = dt; for (const s of sys) s.update(ctx); ctx.vfx.update(ctx); }, tell = (e: SimEvent): void => { for (const s of sys) s.onEvent?.(e, ctx); ctx.vfx.onEvent?.(e, ctx); };
  const mk = (n0: number, ty: TowerId, lv: number, br: '' | 'a' | 'b', id: number): Tower => { const pl = plots[n0], craft = Number(p.get('craft') ?? 0), st = towerStats(ty, lv, br, craft); return { id, plot: n0, type: ty, level: lv as 1, branch: br, x: pl.x, z: pl.z, hp: 1, maxHp: 1, aim: 0.5, pitch: 0, targetId: 0, shotT: -9, period: st.period || 1, ramp: 0, disabledT: 0, jam: '', boost: 1, range: st.range, builtT: 0, invested: 100, kills: 0, damage: 0, beams: [], by: Number(p.get('by') ?? 0), craft, mode: 0, act: 0, lent: 0 }; };
  /** from its beginning to a moment, in the steps of the game */
  const play = (what: string, to: number): void => {
    held = false; const t0 = state.time + 0.5, near = Math.max(0, Number(p.get('plot') ?? 0)), T = state.towers, pl = plots[near]; step(0.3); step(0.2); const all = T.filter((t) => t.level > 4), D = T.find((t) => t.type === 'roost'); let n1 = 0; if (what === 'wake') for (const t of T) if (t.plot === near) t.level = 5; if (what === 'react') state.enemies = [1, 2, 3].map((k) => ({ id: k, x: pl.x - 5 + k * 3.2, z: 7 - k * 1.4, px: 0, pz: 0, alt: 0, scale: 1, dead: false })) as unknown as Enemy[];
    for (let s = 0; s < to + 1e-4; s += 1 / 30) {
      const at = (q: number): boolean => n1 < 99 && s >= q && s - 1 / 30 < q; if (what === 'wind' && at(0)) for (const t of all) tell({ e: 'wake', id: t.id, t: 1, x: t.x, z: t.z, x2: t.x, z2: t.z, r: 4 }); if (what === 'wind') for (const t of all) { t.act = s < 1 ? 1 : 0; if (at(1)) t.shotT = state.time; }
      if (what === 'react' && at(0)) for (let k = 0; k < 6; k++) tell({ e: 'react', k, id: 9, x: -9 + k * 3.6, y: y(0, 4) + 0.6, z: 4.5, by: 0, n: 1 } as SimEvent);
      if (D && what === 'fly') { if (at(0)) { D.shotT = state.time; D.aim = 0.9; } const u = s - 0.5; state.zones = u >= 0 && u < 1.25 ? [{ id: 5, kind: 'drake', owner: 100 + D.id, x: D.x + 7.5 - u * 9, z: D.z + 5.5, r: 1.2, t: u, dur: 1.25, dir: -Math.PI / 2, len: 0, path: 0, v: -9, p: 0 } as Zone] : []; }
      if (D && what === 'mother') { if (at(0)) tell({ e: 'wake', id: D.id, t: 1, x: 12, z: D.z + 5.5, x2: -20, z2: D.z + 5.5, r: 2.4 }); const u = s - 1; if (at(1)) D.shotT = state.time; state.zones = u >= 0 && u < 1.3 ? [{ id: 6, kind: 'drake', owner: 100 + D.id, x: 12 - u * 24, z: D.z + 5.5, r: 2.4, t: u, dur: 1.3, dir: -Math.PI / 2, len: 0, path: 0, v: -24, p: 1 } as Zone] : []; }
      n1 = 0; engine.time += 1 / 30; step(1 / 30);
    } void t0; held = true;
  };
  const set = (q: URLSearchParams): void => {
    p = q; held = false; { const n = Math.max(1, Number(q.get('team') ?? 1)); while (state.heroes.length < n) state.heroes.push(hero(state.heroes.length) as GameState['heroes'][0]); state.heroes.length = n; } const near = Number(q.get('plot') ?? -1); state.enemies = []; state.zones = []; state.heroes[0].nearPlot = q.get('near') === '0' ? -1 : near; { const h = state.heroes[0], pl = plots[near]; h.x = h.px = pl ? pl.x : 0; h.z = h.pz = pl ? pl.z + 1.8 : 30; if (q.get('near') === '0') h.z = h.pz = 30; } plots.forEach((_, i) => { const o = state.plots[i]; o.want = (i === near ? q.get('want') ?? '' : '') as TowerId; o.poured = i === near ? 100 * Number(q.get('poured') ?? 0) : 0; o.by = i === near ? Number(q.get('by') ?? 0) : -1; });
    const pv = q.get('preview')?.split(':'); setPlotPreview(pv ? { plot: near, tower: pv[0] as TowerId, level: parseInt(pv[1] ?? '1'), branch: (pv[1]?.[1] ?? '') as '' } : null);
    const list = q.get('towers') ?? (board ? kinds.slice(0, 22).map((t, i) => `${i}:${t}:5${i % 2 ? 'b' : 'a'}`).join(',') : ''), key = list + (q.get('craft') ?? '') + (q.get('by') ?? '') + (q.get('scene') ?? ''); if (key !== sig) { sig = key; state.towers = list.split(',').filter(Boolean).map((b, i) => { const [n0, ty, l = '1'] = b.split(':'); return mk(+n0, ty as TowerId, parseInt(l), (l[1] ?? '') as '', 100 * (state.tick + 1) + i); }); }
    { const lv = Number(q.get('lamp') ?? 0); state.lamp = { level: lv, poured: 100 * Number(q.get('lamppour') ?? 0), cost: lv < 3 ? 100 : 0, r: [0, 8, 10, 12][lv], spare: q.get('spare') !== '0' }; state.heroes[0].nearLamp = q.get('nearlamp') === '1'; }
    for (const t of state.towers) { t.jam = (q.get('jam') ?? '') as 'web'; t.disabledT = t.jam ? 9 : 0; t.boost = Number(q.get('boost') ?? 1); t.act = Number(q.get('act') ?? 0); t.mode = Number(q.get('mode') ?? 0); t.lent = Number(q.get('lent') ?? 0); t.aim = (Number(q.get('aimdeg') ?? 30) * Math.PI) / 180; }
    if (q.has('drops') !== state.pickups.length > 0) state.pickups = q.has('drops') ? (['coin', 'coin', 'bigcoin', 'oil', 'spark', 'coin'] as const).map((kind, i) => ({ id: i + 1, kind, x: -4 + i * 1.6, z: 4.4, px: -4 + i * 1.6, pz: 4.4, value: 5, bornT: state.time - 5, to: -1 })) : [];
    camFromParams(engine, q, board ? [0, 46, 52, 0, 0, 0, 34] : [20, 30, 24, 0.6, 0.8, 0, 28]); const sc = q.get('scene')?.split(':'); if (sc) { engine.setDay(Number(q.get('day') ?? 0)); play(sc[0], Number(sc[1] ?? 0.5)); } else for (let i = 0; i < 45 && q.has('settle'); i++) step(1 / 30);
  };
  set(p); return { set, update(dt) { engine.setDay(Number(p.get('day') ?? 0)); if (held) { step(1e-6); return; } if (p.has('age')) for (const t of state.towers) t.builtT = state.time + dt - Number(p.get('age')); if (p.has('drops')) state.pickups.forEach((k, i) => { k.bornT = state.time - Number(p.get('dropage') ?? 5); k.to = p.has('fly') && i % 2 ? 0 : -1; }); step(dt); } };
}
const lab: LabFactory = async (engine, p0) => {
  let p = p0; const num = (k: string, d: number): number => Number(p.get(k) ?? d), plain = p0.get('stage') === 'plain' || ['all', 'plots', 'board'].includes(p0.get('show') ?? '');
  engine.setAtmosphere(plain ? DAY() : STAGE_LIGHT(DAY()[0])); engine.sceneRadius = num('radius', 10);
  if (plain) { const mat = new THREE.MeshStandardMaterial({ color: '#8fbf5a', roughness: 0.95 }); mat.userData.ink = 0; const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), patchMaterial(mat)); ground.receiveShadow = true; engine.scene.add(ground); }
  const fx = new TowerFx(); engine.scene.add(fx.group); let rigs: { r: Rig; q: Item }[] = [], sig = '', plates: Rig | null = null, isle: PestStage | null = null, lights: ReturnType<Engine['lights']['add']>[] = [];
  const H = (x: number, z: number): number => (isle ? isle.height(x, z) : 0);
  const rebuild = (): void => {
    const list = layout(p), s = JSON.stringify(list); if (s !== sig) { sig = s; for (const { r } of rigs) r.dispose(); for (const l of lights) engine.lights.remove(l); lights = []; plates?.dispose(); isle?.dispose(); isle = null;
      if (!plain) { isle = pestStage(engine, num('island', Math.max(6, Math.max(...list.map((q) => Math.hypot(q.x, q.z))) + 3))); engine.scene.add(isle.group); }
      plates = foundations({ id: p.get('ground') ?? 'cove', plots: list.map((q) => ({ x: q.x, z: q.z, kind: q.type === 'pins' ? 'path' : q.type === 'high' ? 'high' : 'std' })) } as unknown as LevelDef, H, () => 0); engine.scene.add(plates.root);
      rigs = list.map((q) => { const d = design(q.type as TowerId, q.v); console.log(`[v] ${d.key} tris ${d.tris | 0} h ${d.height.toFixed(2)} joints ${d.joints.length} ${d.ms.toFixed(0)}ms`); const r = new Rig(d); r.root.userData.mat = r.solid.material; r.root.position.set(q.x, H(q.x, q.z) + BASE_STD, q.z); r.root.updateMatrixWorld(true); engine.scene.add(r.root); const D = d.light; if (D) { const l = engine.lights.add({ x: q.x, y: 2, z: q.z, color: D.color, intensity: D.intensity, radius: D.radius, night: D.night, priority: 0.8 }); lights.push(l); r.root.userData.lamp = l; } return { r, q }; }); }
    camFromParams(engine, p, rigs.length === 1 ? [24, 24, 15, 0, 2.3, 0, 28] : p.get('show') === 'all' ? [0, 44, 66, 0, 0, 0, 30] : [0, 26, 36, 0, 1.9, 0, 30]);
  };
  if (p.get('show') === 'plots' || p.get('show') === 'board') { engine.scene.remove(fx.group); return plotsLab(engine, p); }
  rebuild(); const tg = [0, 1, 2].map(() => new THREE.Vector3());
  return { set(q) { p = q; rebuild(); }, update(dt, t) {
    engine.setDay(num('day', 0.2)); glassFov(engine.camera); fx.begin(); const firing = p.get('t') === 'fire', aim = num('aim', 30) * Math.PI / 180, per = num('period', 1.5), ph = num('phase', -1);
    if (plates) { rigs.forEach((_, i) => { plates!.j('m' + i).y = -0.4; plates!.j('m' + i).s = 0.001; plates!.tag('base' + i, 1); plates!.tag('m' + i, 1); const g = num('gold', 0) > 0; if (plates!.has('w' + i)) { plates!.j('w' + i).s = g ? 1 : 0.0001; plates!.own('p' + i, g ? parseInt(p.get('color') ?? '17807e', 16) : -1); } }); plates.update(); }
    for (const { r, q } of rigs) {
      const shot = firing ? (ph >= 0 ? ph : t % per) : num('since', 9), tower = null; tg.forEach((g, i) => g.set(q.x + Math.sin(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5, H(q.x, q.z) + 0.5, q.z + Math.cos(aim + (i ? (i * 2 - 3) * 0.7 : 0)) * 5));
      const f = stillFrame({ t: t + q.v * 3.1, dt, spin: t * 1.0 + 5, heat: num('ramp', firing ? 1 : 0) * t, whirl: firing ? Math.floor(t / per) + 1 - Math.exp(-5 * (t % per)) : 0, night: engine.night, live: true, aim, pitch: num('pitch', 0), shot, period: per, ant: num('ant', 0), ramp: num('ramp', firing ? 1 : 0), dis: num('dis', 0), boost: num('boost', 1), hp: num('hp', 1), wealth: num('wealth', 0.5), event: firing ? shot : 99, chew: num('chew', 99), seed: q.v, act: num('act', 0), waking: num('waking', 0), woke: num('woke', 99), acted: num('woke', 99), lent: num('lent', 0), gold: num('gold', 0) > 0, color: parseInt(p.get('color') ?? '17807e', 16), mode: num('mode', 0), road: (num('road', 0) * Math.PI) / 180, home: num('home', 1), targets: tg, nt: firing ? (q.v === 4 ? 3 : 1) : 0, tower }), D = r.data;
      r.resetPose(); D.dis = f.dis; D.kind = num('jam', 1); D.boost = f.boost - 1; D.heat = f.ramp; D.swirl = f.spin; D.hover = num('hover', 0); D.owner = f.color; D.gold = f.gold ? 1 : 0; D.lent = f.lent; D.hush = num('hush', 0); r.solid.material = p.has('black') ? black() : r.root.userData.mat; if (r.glass) r.glass.visible = !p.has('black'); D.charge = q.type === 'leyden' ? (firing ? Math.exp(-shot * 5) : 0.15) : 0; r.age = num('age', 99); r.upgrade = p.has('up'); r.gone = num('gone', -1); r.wreck = p.has('wreck'); r.d.anim(r, f, fx); r.update(); const l = r.root.userData.lamp; if (l) r.at(r.d.light!.anchor, l.pos);
    }
    fx.end();
  } };
};
export default lab;
