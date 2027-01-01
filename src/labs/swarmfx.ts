/**
 * The effects of Night Swarm alone, without rules, interface or crowd. `/?lab=swarmfx&show=areas`
 *   show=shots|areas|drops|places|load        boards of standing things; only=kind,kind   evo   age=0.6 (how old they are)
 *   show=ev&ev=opener1,musket&t=0.05,0.15,0.3  strips of moments: one row per name (see EV), one column per age. Raw events: ev=json&json=[{"e":"boom",…}]
 *   show=hung  what hangs on a Warden, one weapon each; only=lantern,globe   own=lantern,lens,globe (all on one)   evo   walk (they walk, so that it swings)
 *   show=company  a real figure with everybody who may fight beside them: only=tin,drummer,nutcracker,guard,stag,glo,grim,copy   as=saga (whose they are)   own=lantern,globe (weapons it has)   act=bite|breath|stream|ride|down|stand   walk
 *   stage=meadow (real arena; default a plain dark lawn)  day=0.5  zoom=1  at=x,z  cam=…  slot=0  calm (reduced flashes)  foes=n (grey stand-ins)
 * Everything can be changed between views (tools/shot.mjs --views). `window.__fx` = { ms, peak, kit } after a run of show=load.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { Rng } from '@/core/rng';
import type { AtmoKey, LevelArt } from '@/levels/types';
import { heroes } from '@/view/figures';
import { embla } from '@/view/figures/embla';
import { ravn } from '@/view/figures/ravn';
import { swarmHeroes } from '@/view/figures/swarm';
import { tora } from '@/view/figures/tora';
import { ylva } from '@/view/figures/ylva';
import { vfxSettings } from '@/view/fx/common';
import { makeCrowd } from '@/swarm/view/crowd';
import { makeFigures } from '@/swarm/view/figures';
import { FX, kitOf } from '@/swarm/view/fx';
import { makeHelpers } from '@/swarm/view/helpers';
import type { SwarmCtx, SwarmSystem } from '@/swarm/view/types';
import { loadStage, loadStageArt, type StageDef } from '@/swarm/stages';
import type { Area, AreaKind, Crate, Drop, DropKind, Foe, Helper, OwnedWeapon, Shot, ShotKind, Shrine, ShrineKind, StageId, SwarmEvent, SwarmHero, SwarmState, WeaponId } from '@/swarm/types';
import { camFromParams, type LabFactory } from './index';

const SHOTS: ShotKind[] = ['arrow', 'splitarrow', 'wave', 'ink', 'matches', 'needle', 'ball', 'shell', 'bead', 'pin', 'top', 'scissors', 'marble', 'plane', 'crane', 'button', 'note', 'iron', 'soldierball', 'spit', 'web', 'sting', 'spore', ...(['sledge', 'knife', 'icewind'] as string[] as ShotKind[])];
const AREAS: AreaKind[] = ['fire', 'smoke', 'mothball', 'frost', 'blizzard', 'lantern', 'lighthouse', 'lens', 'sunmirror', 'blot', 'seam', 'thread', 'notes', 'pinsring', 'glue', 'light', 'web', 'spores', 'dust', 'lava', 'ice', ...(['winter', 'inkline'] as string[] as AreaKind[])];
/** not ours: shots and areas of the other side */ const FOE = new Set<string>(['spit', 'sting', 'spore', 'spores', 'dust', 'lava', 'ice']);
/** weapons one sees on the figure */ const HUNG = ['lantern', 'lens', 'globe', 'leyden', 'censer', 'musicbox', 'cuckoo'], COMPANY = ['tin', 'drummer', 'nutcracker', 'guard', 'stag', 'glo', 'grim', 'copy'];
const DROPS: DropKind[] = ['glim1', 'glim2', 'glim3', 'coin', 'purse', 'chest', 'goldchest', 'jam', 'magnet', 'firework', 'bell', 'sugar', 'mushroom', 'cloak', 'lens2x', 'ward'];
const CRATES = ['milkcan', 'lantern', 'snowlantern', 'urn', 'coalpot', 'hatbox'], SHRINES: ShrineKind[] = ['lamp', 'cursed', 'scales', 'fountain', 'stall', 'secret'];
const LONG = new Set<string>(['lighthouse', 'lens', 'thread', 'seam', 'sunmirror', 'inkline']);
type Emit = (x: number, z: number, by: number) => SwarmEvent[];
const fire = (weapon: string, evolved: boolean, r: number, arc = 0, step = 1): Emit => (x, z, by) => [{ e: 'fire', by, weapon: weapon as WeaponId, evolved, x, z, dir: 1.57, r, arc, step }];
const boom = (src: string, evolved: boolean, r: number): Emit => (x, z, by) => [{ e: 'boom', by, src: src as WeaponId, evolved, x, z, r }];
const ult = (who: string): Emit => (x, z, by) => [{ e: 'ult', by, hero: who as SwarmHero['hero'], x, z, dir: 1.57 }];
const find = (kind: DropKind): Emit => (x, z, by) => [{ e: 'pickup', kind, x, z, value: 5, by }];
const EV: Record<string, Emit> = {
  opener1: fire('opener', false, 3.6, 2.6, 1), opener2: fire('opener', false, 3.6, 2.6, 2), opener3: fire('opener', false, 4.2, 1.8, 3), opener1e: fire('opener', true, 4.2, 2.6, 1), opener3e: fire('opener', true, 4.8, 1.8, 3),
  musket: fire('musket', false, 7.5, 0.9), salute: fire('musket', true, 7.5, 6.283), globe: fire('globe', false, 3.7), blizzard: fire('globe', true, 5.6), musicbox: fire('musicbox', false, 5), cuckoo: fire('cuckoo', false, 26), midnight: fire('cuckoo', true, 26), quillfire: fire('quill', false, 2),
  sledge: fire('sledge', false, 8), bite: fire('glo', false, 2.6, 0, 1), breath: fire('glo', false, 5, 1.2, 2), spear: fire('icespear', false, 4.8, 0, 1), spear6: fire('icespear', true, 5.6, 0, 6), knives: fire('ravenknives', false, 8), pins: fire('pins', false, 3), bolt: boom('sledge', true, 3.4), icecut: boom('icespear', false, 1.6), cast: boom('cast', false, 3), react: boom('react', false, 2.4),
  tora: ult('tora'), embla: ult('embla'), ylva: ult('ylva'), ravn: ult('ravn'), hammer: boom('ult', false, 4.2),
  behind: (x, z) => [{ e: 'hit', id: -7, x, z, dmg: 40, crit: false, src: 'ravenknives' as never, n: 1 }],
  mortar: boom('mortar', false, 2.4), bead: boom('mortar', true, 1.1), iron: boom('iron', false, 2.1), quill: boom('quill', false, 1.8), lastword: boom('quill', true, 2.4), matches: boom('matches', false, 2.2), midsummer: boom('matches', true, 3.6), mothball: boom('censer', true, 2), pig: boom('buttons', true, 2.8),
  leyden: (x, z, by) => [{ e: 'chain', by, evolved: false, pts: [[x, z], [x + 2.4, z - 1.6], [x + 4.2, z + 0.6], [x + 6.2, z - 0.8]] }], thunder: (x, z, by) => [{ e: 'chain', by, evolved: true, pts: [[x, z], [x + 2.4, z - 0.6], [x + 4.2, z + 0.6]] }],
  hit: (x, z) => [{ e: 'hit', id: -1, x, z, dmg: 17, crit: false, src: 'longbow', n: 1 }], crit: (x, z) => [{ e: 'hit', id: -1, x, z, dmg: 86, crit: true, src: 'longbow', n: 1 }], die: (x, z, by) => [{ e: 'die', id: -1, type: 'beetle', x, z, dir: 0, scale: 1, flags: 0, by, src: 'longbow' }], elite: (x, z, by) => [{ e: 'die', id: -1, type: 'pillbug', x, z, dir: 0, scale: 1.7, flags: 1, by, src: 'longbow' }],
  tell: (x, z) => [{ e: 'tell', id: -1, x, z, r: 3, dir: 0, len: 0, dur: 1.2 }], lane: (x, z) => [{ e: 'tell', id: -1, x: x - 5, z, r: 1.4, dir: 1.57, len: 10, dur: 1.2 }], burst: (x, z) => [{ e: 'burst', what: 'arena', x, z, r: 3 }], foeburst: (x, z) => [{ e: 'burst', what: 'foe', x, z, r: 1.8 }],
  level: () => [{ e: 'level', level: 5 }], evolve: (_x, _z, by) => [{ e: 'evolve', by, weapon: 'quill' }], evolve2: (_x, _z, by) => [{ e: 'evolve', by, weapon: 'longbow' }], hurt: (x, z, by) => [{ e: 'hurt', by, dmg: 12, x, z, from: -1 }], heal: (_x, _z, by) => [{ e: 'heal', by, v: 14 }], shield: (_x, _z, by) => [{ e: 'shieldhit', by }], down: (x, z, by) => [{ e: 'down', by, x, z }], up: (x, z, by) => [{ e: 'up', by, who: 0, x, z }],
  dash: (x, z, by) => [{ e: 'dash', by, x, z, dir: 1.57 }], saga: (x, z, by) => [{ e: 'ult', by, hero: 'saga', x, z, dir: 1.57 }], rune: (x, z, by) => [{ e: 'ult', by, hero: 'rune', x, z, dir: 1.57 }], linnea: (x, z, by) => [{ e: 'ult', by, hero: 'linnea', x, z, dir: 1.57 }],
  flint: (x, z, by) => [{ e: 'ult', by, hero: 'flint', x, z, dir: 1.57 }], naal: (x, z, by) => [{ e: 'ult', by, hero: 'naal', x, z, dir: 1.57 }], tinn: (x, z, by) => [{ e: 'ult', by, hero: 'tinn', x, z, dir: 1.57 }],
  jam: find('jam'), magnet: find('magnet'), firework: find('firework'), bell: find('bell'), sugar: find('sugar'), mushroom: find('mushroom'), cloak: find('cloak'), lens2x: find('lens2x'), ward: find('ward'), purse: find('purse'),
  boss: (x, z) => [{ e: 'boss', id: -1, type: 'spider', x, z }], bossdown: (x, z) => [{ e: 'bossdown', id: -1, type: 'spider', x, z }], ring: (x, z) => [{ e: 'event', id: 'ring', dur: 20, x, z, dir: 0 }], rush: (x, z) => [{ e: 'event', id: 'rush', dur: 3, x, z, dir: 1.2 }], rain: (x, z) => [{ e: 'event', id: 'rain', dur: 9, x, z, dir: 0 }], eclipse: (x, z) => [{ e: 'event', id: 'eclipse', dur: 9, x, z, dir: 0 }], dawn: () => [{ e: 'phase', phase: 'victory' }], defeat: () => [{ e: 'phase', phase: 'defeat' }], warnboss: () => [{ e: 'warn', what: 'boss', type: 'spider', dur: 3 }],
  haybell: (x, z) => [{ e: 'arena', what: 'bell', x, z, r: 10, dur: 1 }], ...Object.fromEntries(CRATES.map((k) => [`crate_${k}`, ((x, z) => [{ e: 'crate', id: 1, kind: k, x, z }]) as Emit])),
};
const hero = (id: number, x: number, z: number): SwarmHero => ({ id, playerId: String(id), name: '', hero: 'saga', color: id % 4, x, z, px: x, pz: z, dir: 0, pdir: 0, aim: 0, moving: 0, state: 'alive', hp: 80, maxHp: 100, shield: 0, hurtT: -9, reviveP: 0, downT: 20, lives: 0, dashT: 0, dashCd: 0, dashCdMax: 1, dashDir: 0, dashV: 0, speed: 6, stillT: 0, ult: 0, ultT: 0, shotT: -9, shotPeriod: 1, combo: 0, weapons: [], passives: [], relics: [], buffs: [], stats: {}, flags: 0, kills: 0, damage: 0, taken: 0, healed: 0, gold: 0, revived: 0, rerolls: 0, banishes: 0, skips: 0, evoFrom: 450, near: -1 } as unknown as SwarmHero);

/** the four youngest Wardens, before every list knows them */ for (const [k, v] of Object.entries({ tora, embla, ylva, ravn })) for (const l of [heroes, swarmHeroes] as Record<string, unknown>[]) l[k] ??= v;

const lab: LabFactory = async (engine: Engine, base) => {
  const id = base.get('stage') as StageId | null; let stage: StageDef, art: LevelArt;
  if (id) { stage = await loadStage(id); art = await (await loadStageArt(id))({ def: stage.land, rng: new Rng(id), engine, quality: engine.quality }); engine.scene.add(art.group); engine.setContent(art.group); engine.setAtmosphere(art.atmosphere); engine.sceneRadius = 60; U.uWaterY.value = stage.land.waterY ?? -1000; }
  else {
    const n: AtmoKey = { ...DEFAULT_ATMO, t: 0.5, sunAz: -50, sunEl: 48, sunColor: '#9fb8ff', sunI: 1.5, skyTop: '#0b1430', skyMid: '#26386a', skyLow: '#33446c', skyI: 0.75, night: 1, back: { top: '#0a0c14', low: '#141a28' } }; engine.setAtmosphere([{ ...n, t: 0 }, n, { ...DEFAULT_ATMO, t: 1 }]);
    const g = new THREE.PlaneGeometry(116, 116, 40, 40).rotateX(-Math.PI / 2), cc = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color(); for (let i = 0; i < cc.length / 3; i++) { c.set(base.get('bg') ?? '#5f8a4a').multiplyScalar(0.86 + 0.28 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1)); cc.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); const m = new THREE.Mesh(g, patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }))); m.receiveShadow = true; const group = new THREE.Group(); group.add(m); engine.scene.add(group); engine.sceneRadius = 60; art = { group, atmosphere: [] } as unknown as LevelArt;
    stage = { id: 'meadow', spawn: { x: 0, z: 0 }, shrines: [], crates: { kind: 'milkcan', spots: [] }, land: { bounds: { type: 'rect', hx: 55, hz: 55, r: 8 }, height: () => 0, waterY: null } } as unknown as StageDef;
  }
  const state = { time: 10, heroes: [hero(0, 0, 0)], foes: [], shots: [], areas: [], drops: [], crates: [], shrines: [], helpers: [], chest: null, bosses: [], phase: 'play', stage: stage.id } as unknown as SwarmState;
  const ctx: SwarmCtx = { engine, stage, art, y: stage.land.height, state, alpha: 1, now: 10, dt: 0, slot: 0, seen: { x: 0, z: 0, hx: 24, hz: 17 } }, sys: SwarmSystem[] = FX.map((f) => f(ctx)), kit = kitOf(ctx)!;
  const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.42, 0.8).translate(0, 0.82, 0), patchMaterial(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })), 520); bodies.frustumCulled = false; bodies.castShadow = true; engine.scene.add(bodies); const m4 = new THREE.Matrix4(), tint = new THREE.Color(); bodies.setColorAt(0, tint);
  const probe = { ms: 0, peak: 0, kit, n: { shots: 0, areas: 0, drops: 0 } }; (window as unknown as { __fx: unknown }).__fx = probe;
  let p = base, hold = false, queue: { t: number; f: () => void }[] = [], nid = 1, load = false, spin = 0, still: URLSearchParams | null = null; const rng = new Rng(3);
  const shot = (kind: ShotKind, x: number, z: number, dir: number, o: Partial<Shot> = {}): void => { const v = kind === 'iron' ? 0 : 14 / 30, h = ['shell', 'matches'].includes(kind) ? 2 : kind === 'iron' ? 2.6 : 0.9; state.shots.push({ id: nid++, kind, owner: FOE.has(kind) || (kind === 'web' && !p.has('ours')) ? -1 : 0, x, z, px: x - Math.sin(dir) * v, pz: z - Math.cos(dir) * v, h, ph: h, dir, speed: 14, r: kind === 'wave' ? 1.2 : 0.4, bornT: state.time - Number(p.get('age') ?? 0.6), life: 3, evolved: p.has('evo'), crit: false, ...o }); };
  const area = (kind: AreaKind, x: number, z: number, o: Partial<Area> = {}): void => { state.areas.push({ id: nid++, kind, owner: FOE.has(kind) || kind === 'web' ? -1 : 0, to: -1, x, z, px: x, pz: z, r: LONG.has(kind) ? 0.7 : 2.2, dir: 1.2, pdir: 1.2, len: LONG.has(kind) ? 5 : 0, v: 6, bornT: state.time - Number(p.get('age') ?? 1), dur: ['lantern', 'pinsring', 'blizzard', 'lighthouse', 'sunmirror'].includes(kind) ? 1e9 : 4, evolved: p.has('evo'), ...o }); };
  const drop = (kind: DropKind, x: number, z: number, o: Partial<Drop> = {}): void => { state.drops.push({ id: nid++, kind, x, z, px: x, pz: z, value: 1, bornT: state.time - Number(p.get('age') ?? 3), to: -1, ...o }); };
  /** the real figures and their company, made when somebody asks for them */ let troupe: SwarmSystem[] | null = null, walk = 0;
  const company = (): SwarmSystem[] => { if (troupe) return troupe; const crowd = makeCrowd(ctx), figs = makeFigures(ctx), help = makeHelpers(ctx, crowd, figs); return (troupe = [crowd, figs, help, { update: () => crowd.finish() }]); };
  const pick = <T extends string>(l: T[]): T[] => { const o = p.get('only')?.split(','); return o ? l.filter((k) => o.includes(k)) : l; };
  const grid = (i: number, n: number, w: number, gx: number, gz: number, cz = 0): [number, number] => { const rows = Math.ceil(n / w), c = Math.min(w, n); return [ctx.seen.x + (i % w - (c - 1) / 2) * gx, ctx.seen.z + cz + (Math.floor(i / w) - (rows - 1) / 2) * gz]; };
  function step(dt: number): void {
    state.time += dt; ctx.now = state.time; ctx.dt = dt; for (const q of queue) if (q.t <= state.time) { q.f(); q.t = 1e9; }
    if (walk) for (const q of [...state.heroes, ...state.helpers]) { q.px = q.x; q.pz = q.z; q.pdir = q.dir; const a = state.time * 0.9; q.dir = a; q.moving = 1; q.x += Math.sin(a) * walk * dt; q.z += Math.cos(a) * walk * dt; }
    if (load) world(dt); ctx.slot = Number(p.get('slot') ?? 0); const t0 = performance.now(); for (const s of troupe ?? []) s.update(ctx); for (const s of sys) s.update(ctx); const ms = performance.now() - t0; probe.ms += (ms - probe.ms) * 0.05; probe.peak = Math.max(probe.peak * 0.995, ms);
  }
  const emit = (l: SwarmEvent[]): void => { for (const e of l) for (const s of [...(troupe ?? []), ...sys]) s.onEvent?.(e, ctx); };
  /** the worst moment there is: 300 shots, 25 areas, 600 glimmers, blows all over the place */
  function world(dt: number): void {
    spin += dt; for (const s of state.shots) { s.px = s.x; s.pz = s.z; s.x += Math.sin(s.dir) * s.speed * dt; s.z += Math.cos(s.dir) * s.speed * dt; if (Math.abs(s.x - ctx.seen.x) > 22 || Math.abs(s.z - ctx.seen.z) > 15) { s.x = s.px = ctx.seen.x; s.z = s.pz = ctx.seen.z; } }
    for (const d of state.drops) if (d.to < 0 && rng.chance(0.004)) d.to = 0; else if (d.to >= 0) { d.px = d.x; d.pz = d.z; const dx = ctx.seen.x - d.x, dz = ctx.seen.z - d.z, l = Math.hypot(dx, dz); if (l < 0.6) { const a = rng.range(0, 6.28), r = rng.range(3, 20); d.x = d.px = ctx.seen.x + Math.sin(a) * r; d.z = d.pz = ctx.seen.z + Math.cos(a) * r * 0.7; d.to = -1; d.bornT = state.time; } else { d.x += dx / l * 18 * dt; d.z += dz / l * 18 * dt; } }
    for (const a of state.areas) { a.pdir = a.dir; a.dir += dt * 1.4; if (state.time - a.bornT > a.dur) a.bornT = state.time; }
    const xz = (): [number, number] => [ctx.seen.x + rng.range(-18, 18), ctx.seen.z + rng.range(-12, 12)]; for (let i = 0; i < 6; i++) { const [x, z] = xz(); emit([{ e: 'hit', id: -1, x, z, dmg: rng.int(5, 80), crit: rng.chance(0.12), src: rng.pick(['longbow', 'mortar', 'leyden', 'globe', 'quill'] as WeaponId[]), n: 1 }]); if (i < 2) emit([{ e: 'die', id: -1, type: 'beetle', x, z, dir: 0, scale: 1, flags: 0, by: 0, src: 'longbow' }]); }
    if (rng.chance(dt * 8)) { const [x, z] = xz(); emit(rng.pick([EV.mortar, EV.iron, EV.lastword, EV.leyden, EV.thunder, EV.midsummer, EV.tell, EV.lane, EV.pig, EV.mothball])(x, z, 0)); } if (rng.chance(dt * 3)) emit(rng.pick([EV.opener3e, EV.salute, EV.blizzard, EV.midnight])(ctx.seen.x, ctx.seen.z, 0));
  }
  function set(q: URLSearchParams): void {
    p = new URLSearchParams(base); if (q !== base) q.forEach((v, k) => p.set(k, v)); still = p.get('cam') ? p : null; vfxSettings.reduceFlashes = p.has('calm'); engine.setDay(Number(p.get('day') ?? 0.5));
    const at = (p.get('at') ?? '').split(',').map(Number); ctx.seen.x = p.get('at') ? at[0] : id ? stage.spawn.x : 0; ctx.seen.z = p.get('at') ? at[1] : id ? stage.spawn.z : 0; const z0 = Number(p.get('zoom') ?? 1); ctx.seen.hx = 24 * z0; ctx.seen.hz = 17 * z0;
    hold = false; walk = 0; state.helpers.length = 0; for (const e of ['ring', 'rush', 'rain', 'eclipse', 'cloud'] as const) emit([{ e: 'eventend', id: e, won: false }]); for (let i = 0; i < 90; i++) step(0.05); // whatever is still running runs out
    for (const l of [state.shots, state.areas, state.drops, state.crates, state.shrines, state.foes, state.heroes]) l.length = 0; const real = (p.get('show') ?? '') === 'company'; bodies.visible = !real; if (real) company(); else if (troupe) { for (const s of troupe) s.dispose?.(); troupe = null; } state.chest = null; state.spot = p.has('siege') ? { x: ctx.seen.x + 5, z: ctx.seen.z - 2, r: 4.6, p: 0.6 } : null; queue = []; load = false; const { x: X, z: Z } = ctx.seen, show = p.get('show') ?? 'areas', T = state.time;
    const foes = Number(p.get('foes') ?? 0); for (let i = 0; i < foes; i++) { const a = rng.range(0, 6.28), r = 3 + 17 * Math.sqrt(rng.next()), x = X + Math.sin(a) * r, z = Z + Math.cos(a) * r * 0.7; state.foes.push({ id: 5000 + i, type: 'beetle', x, z, px: x, pz: z, dir: a, pdir: a, alt: 0, hp: 1, maxHp: 1, scale: 1, flags: 0, hitT: -9, bornT: 0, walk: 0, speed: 0, act: '', actT: 0, actD: 0 } as Foe); }
    state.heroes.push(hero(0, X, Z)); let end = Number(p.get('run') ?? 0.5);
    if (show === 'shots') { const l = pick(SHOTS); l.forEach((k, i) => { const [x, z] = grid(i, l.length, 6, 5.4, 4.4); shot(k, x, z, 1.1); shot(k, x + 1.4, z + 1.6, 1.9, { evolved: true, r: k === 'top' ? 1 : k === 'marble' ? 1.7 : k === 'button' ? 0.7 : 0.45, h: 1.1, ph: 1.1 }); }); }
    else if (show === 'areas') { const l = pick(AREAS); l.forEach((k, i) => { const [x, z] = l.length > 1 ? grid(i, l.length, 7, 5.6, 6.4) : [X, Z]; area(k, LONG.has(k) ? x - 2.2 : x, z); }); }
    else if (show === 'drops') { const l = pick(DROPS); l.forEach((k, i) => { const [x, z] = grid(i, l.length, 8, 3, 3.4, l.length > 8 ? 4 : 0); drop(k, x, z); }); for (let i = 0; i < Number(p.get('n') ?? 160); i++) { const a = rng.range(0, 6.28), r = rng.range(2, 19), x = X + Math.sin(a) * r, z = Z - 5 + Math.cos(a) * r * 0.45; drop(i % 11 === 0 ? 'glim2' : i % 37 === 0 ? 'glim3' : 'glim1', x, z); } if (p.has('fetch')) { load = true; for (const d of state.drops) if (d.kind.startsWith('glim')) d.to = 0; end = Number(p.get('fetch')) || 0.35; } }
    else if (show === 'places') { pick(CRATES).forEach((kind, i) => { const [x, z] = grid(i, CRATES.length, 6, 3, 3, 7); state.crates.push({ id: i, kind, x, z, hp: 1, hitT: -9 } as Crate); }); pick(SHRINES).forEach((kind, i, l) => { const [x, z] = grid(i, l.length, 3, 9, 9, -3), st = p.get('st') ?? 'idle'; state.shrines.push({ id: i, kind, x, z, r: 3, state: st, p: st === 'busy' ? 0.6 : 0, t: 0, by: -1 } as Shrine); }); }
    else if (show === 'chest') { const n = Number(p.get('n') ?? 3); state.chest = { seq: 1, by: 0, x: X, z: Z, prizes: Array.from({ length: n }, () => ({})), gold: 50, t: 3, dur: 3 } as unknown as SwarmState['chest']; end = Number(p.get('t') ?? 1.2); }
    else if (show === 'hung' || show === 'company') {
      const own = (ids: string[]): OwnedWeapon[] => ids.map((w) => ({ id: w as WeaponId, level: 5, evolved: p.has('evo'), cd: 0, cdMax: 1, damage: 0, kills: 0, a: 0, b: 0 })), yaw = Number(p.get('dir') ?? 0.5), act = p.get('act') ?? '', face = (q: { dir: number; pdir: number }): void => { q.dir = q.pdir = yaw; }; state.heroes.length = 0; walk = p.has('walk') ? Number(p.get('walk')) || 5 : 0; end = Number(p.get('run') ?? 1.6);
      if (show === 'hung') { const all = p.get('own')?.split(','), l = all ? [all] : pick(HUNG).slice(0, 4).map((k) => [k]); /* there are four places at most */ l.forEach((ids, i) => { const [x, z] = l.length > 1 ? grid(i, l.length, 4, 4, 5) : [X, Z], h = hero(i & 3, x, z); h.id = i; h.weapons = own(ids); face(h); state.heroes.push(h); for (const w of ids) if (w === 'musicbox' || w === 'cuckoo' || act === 'hot') queue.push({ t: T + end - 0.2, f: () => emit(fire(w, p.has('evo'), 5)(h.x, h.z, h.id)) }); }); }
      else { const l = pick(COMPANY), h = hero(0, X, Z); h.hero = (p.get('as') ?? 'saga') as SwarmHero['hero']; h.weapons = own(p.get('own')?.split(',') ?? ['glo', 'icespear', 'ravenknives']); face(h); if (act === 'down') h.state = 'down'; if (act === 'ride') h.ultT = 3; if (act === 'stand') h.moving = 1; state.heroes.push(h); l.forEach((k, i) => { const n = l.length, [x, z] = n > 1 ? grid(i, n, 4, 2.9, 3, 3.4) : [X + (act === 'down' ? 1.3 : 2), Z + 0.4]; const s: Helper = { id: nid++, kind: k as Helper['kind'], owner: 0, x, z, px: x, pz: z, dir: yaw, pdir: yaw, moving: 0, shotT: -9, bornT: T, ttl: 9 }; state.helpers.push(s); if (act === 'bite') queue.push({ t: T + end - Number(p.get('t') ?? 0.1), f: () => { s.shotT = state.time; } }); });
        if (act === 'breath' || act === 'stream') { const g = state.helpers.find((s) => (s.kind as string) === 'glo'); if (g) for (let t = act === 'breath' ? end - 0.4 : 0.3; t < end; t += act === 'breath' ? 9 : 0.22) queue.push({ t: T + t, f: () => emit([{ e: 'fire', by: 0, weapon: 'glo' as WeaponId, evolved: act === 'stream', x: g.x, z: g.z, dir: g.dir, r: 5.5, arc: 1.2, step: act === 'stream' ? 3 : 2 }]) }); } }
    }
    else if (show === 'ev') {
      const names = (p.get('ev') ?? 'opener1').split(','), ts = (p.get('t') ?? '0.05,0.15,0.3').split(',').map(Number), gx = Number(p.get('gx') ?? 42 / Math.max(1, ts.length) * z0 * 0.92), gz = Number(p.get('gz') ?? 26 / Math.max(1, names.length) * z0 * 0.9); end = Math.max(...ts) + 0.02; state.heroes.length = 0;
      names.forEach((nm, j) => ts.forEach((t, i) => { const [x, z] = [X + (i - (ts.length - 1) / 2) * gx, Z + (j - (names.length - 1) / 2) * gz], by = state.heroes.length; state.heroes.push(hero(by, x, z)); queue.push({ t: T + end - t, f: () => { ctx.slot = kit.slot = by; emit(nm === 'json' ? JSON.parse(p.get('json')!) as SwarmEvent[] : EV[nm](x, z, by)); } }); }));
    } else if (show !== 'none') { load = true; for (let i = 0; i < 300; i++) shot(SHOTS[i % SHOTS.length], X + rng.range(-20, 20), Z + rng.range(-14, 14), rng.range(0, 6.28), { evolved: i % 3 === 0 }); for (let i = 0; i < 25; i++) area(AREAS[i % AREAS.length], X + rng.range(-15, 15), Z + rng.range(-10, 10)); for (let i = 0; i < 600; i++) drop(i % 9 ? 'glim1' : 'glim2', X + rng.range(-20, 20), Z + rng.range(-14, 14)); DROPS.slice(3).forEach((k, i) => drop(k, X - 15 + i * 2.4, Z + 8)); end = 2.5; probe.peak = 0; }
    const k = Math.max(1, Math.round(end * 60)); for (let i = 0; i < k; i++) step(end / k); hold = !p.has('live'); engine.setDay(Number(p.get('day') ?? 0.5));
    let n = 0; for (const f of [...state.heroes, ...state.foes]) { bodies.setMatrixAt(n, m4.makeRotationY(f.dir).setPosition(f.x, ctx.y(f.x, f.z), f.z)); bodies.setColorAt(n++, tint.set('hero' in f ? '#ffd9a0' : '#59463c')); } bodies.count = n; bodies.instanceMatrix.needsUpdate = true; bodies.instanceColor!.needsUpdate = true;
    probe.n = { shots: state.shots.length, areas: state.areas.length, drops: state.drops.length }; console.log(`[v] ${show} script ${probe.ms.toFixed(2)} ms, peak ${probe.peak.toFixed(2)} ms, numbers ${kit.numbers.alive}`);
  }
  set(base);
  return { set, update(dt) { if (!hold) step(dt); else { ctx.dt = 0; for (const s of [...(troupe ?? []), ...sys]) s.update(ctx); } art.update?.(dt, engine.time, engine.day, engine.night); if (still) camFromParams(engine, still, [0, 56, 48]); else { const z = Number(p.get('zoom') ?? 1) * 48, y = ctx.y(ctx.seen.x, ctx.seen.z) + 0.8; engine.camera.fov = 30; engine.camera.updateProjectionMatrix(); engine.camera.position.set(ctx.seen.x, y + Math.sin(0.977) * z, ctx.seen.z + Math.cos(0.977) * z); engine.camera.lookAt(ctx.seen.x, y, ctx.seen.z); engine.focus.set(ctx.seen.x, y, ctx.seen.z); } } };
};
export default lab;
