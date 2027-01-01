/** The crowd of the night without a picture: real rules drive what draws the pests, and nothing may throw, turn into NaN or be forgotten, not even when a bad line loses half of the news. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { QUALITY } from '@/render/quality';
import { SwarmSim } from '@/swarm/sim';
import { swarmBot } from '@/swarm/sim/bot';
import { stage } from '@/swarm/stages/meadow/def';
import { PASSIVE_IDS, WEAPON_IDS, type Foe, type SwarmEvent, type SwarmSetup } from '@/swarm/types';
import { SwarmCamera } from '@/swarm/view/camera';
import { makeCrowd } from '@/swarm/view/crowd';
import { makeBosses } from '@/swarm/view/crowd/bosses';
import { SMALL } from '@/swarm/view/crowd/library';
import { makeFigures } from '@/swarm/view/figures';
import { FX } from '@/swarm/view/fx';
import { placeShapes, smallShapes, thingShapes } from '@/swarm/view/fx/shapes';
import { makeHelpers } from '@/swarm/view/helpers';
import type { SwarmCtx } from '@/swarm/view/types';

const TICK = 1 / 30, BIG = ['spider', 'centipede', 'mouse', 'hawkmoth'] as const;
function night(foes: number, seconds: number, torn: boolean): { shown: number; corpses: number; bodies: number; living: number; kinds: Set<string>; bad: string[]; at: (x: number, z: number, aspect: number) => THREE.Vector3; flee: (x: number, z: number, a: number, aspect: number) => number } {
  const setup: SwarmSetup = { game: 'swarm', stage: 'meadow', night: 1, mode: 'night', seed: 5, vows: [], players: [{ playerId: 'a', name: 'A', hero: 'linnea', color: 0, kit: { meta: {}, mastery: 1, trait: 0, weapons: [...WEAPON_IDS], passives: [...PASSIVE_IDS], relics: [] } }] };
  const sim = new SwarmSim(setup, stage), bot = swarmBot(0, 5), cam = new SwarmCamera(), camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 400), scene = new THREE.Scene(), input = [{ mx: 0, mz: 0 }], bad: string[] = [], kinds = new Set<string>(); let shown = 0, corpses = 0, r = 11; const rnd = (): number => (r = (r * 16807) % 2147483647) / 2147483647;
  const engine = { scene, camera, focus: new THREE.Vector3(), quality: QUALITY.high, renderer: { domElement: { width: 1280, height: 720 } }, night: 1, day: 0.5, time: 0 } as unknown as SwarmCtx['engine'];
  const c: SwarmCtx = { engine, stage, art: {} as SwarmCtx['art'], y: stage.land.height, state: sim.state, alpha: 1, now: 0, dt: TICK, slot: 0, seen: { x: 0, z: 0, hx: 24, hz: 18 } }, crowd = makeCrowd(c), bosses = makeBosses(c, crowd), systems = [crowd, bosses];
  const check = (): void => scene.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.InstancedBufferGeometry | undefined, a = g?.attributes?.iM0 as THREE.InterleavedBufferAttribute | undefined; if (!a || !o.visible) return; const d = a.data.array, n = g!.instanceCount * a.data.stride; for (let i = 0; i < n; i++) if (!Number.isFinite(d[i])) { bad.push(`${o.name} ${i % a.data.stride}`); return; } });
  sim.cheat(0, 'god'); for (let i = 0; i < seconds * 30; i++) {
    if (i % 15 === 0) { const n = Math.max(4, foes - sim.state.foes.length); sim.cheat(0, 'spawn', Math.min(80, n), SMALL[(i / 15) % SMALL.length]); } if (i % 90 === 45) sim.cheat(0, 'boss', 0, BIG[((i / 90) | 0) % 4]);
    const m = bot.think(sim.state, stage); input[0] = m.move; const ev: SwarmEvent[] = [...sim.step(input, m.commands.map((q) => ({ slot: 0, c: q })))]; c.state = sim.state; c.now = sim.state.time;
    if (torn) { const l: Foe[] = sim.state.foes.filter(() => rnd() > 0.04).map((f) => (rnd() < 0.003 ? { ...f, type: SMALL[(rnd() * SMALL.length) | 0] } : f)); c.state = { ...sim.state, foes: l }; const any = [...SMALL, ...BIG][(rnd() * 19) | 0]; ev.push({ e: 'die', id: 90000 + i, type: any, x: rnd() * 30 - 15, z: rnd() * 30 - 15, dir: rnd() * 6, by: ((rnd() * 6) | 0) - 1, src: 'bow', scale: 1, flags: (rnd() * 65535) | 0 } as unknown as SwarmEvent); }
    for (const e of ev) { cam.onEvent(e, c); for (const s of systems) s.onEvent?.(e, c); } cam.update(c); for (const s of systems) s.update(c); crowd.finish(); for (const f of c.state.foes) kinds.add(f.type); shown = Math.max(shown, crowd.debug.shown); corpses = Math.max(corpses, crowd.debug.corpses); if (i % 10 === 0) check();
  }
  const bodies = crowd.debug.bodies, living = sim.state.foes.length, h = sim.state.heroes[0], at = (x: number, z: number, aspect: number): THREE.Vector3 => { camera.aspect = aspect; camera.updateProjectionMatrix(); const eye = new SwarmCamera(); c.state = sim.state; h.x = h.px = x; h.z = h.pz = z; for (let i = 0; i < 60; i++) eye.update(c); return new THREE.Vector3(x, stage.land.height(x, z) + 0.8, z).project(camera); };
  /** a boss climbs up 26 u away and the figure dashes from it, along or over the rim: the furthest it ever comes from the middle of the picture (1 = the edge) */
  const flee = (x: number, z: number, a: number, aspect: number): number => { at(x, z, aspect); const eye = new SwarmCamera(), v = new THREE.Vector3(), b = stage.land.bounds, R = (b.type === 'rect' ? b.hx : b.r) - 1; let far = 0; h.moving = 1; h.dir = h.pdir = a + Math.PI; c.dt = 1 / 60;
    for (let i = 0; i < 200; i++) { if (i === 30) eye.onEvent({ e: 'boss', x: h.x + Math.sin(a) * 26, z: h.z + Math.cos(a) * 26 } as unknown as SwarmEvent, c); const s = i < 30 ? 0 : i % 60 < 12 ? 0.4 : 0.12; h.x = h.px = Math.min(R, Math.max(-R, h.x - Math.sin(a) * s)); h.z = h.pz = Math.min(R, Math.max(-R, h.z - Math.cos(a) * s)); eye.update(c); v.set(h.x, stage.land.height(h.x, h.z) + 0.8, h.z).project(camera); far = Math.max(far, Math.abs(v.x), Math.abs(v.y)); } return far; };
  return { shown, corpses, bodies, living, kinds, bad, at, flee };
}
describe('what draws the crowd', () => {
  it('shows a real night with every kind of pest, and forgets nobody', () => {
    const q = night(300, 26, false); expect(q.bad).toEqual([]); for (const k of [...SMALL, ...BIG]) expect(q.kinds.has(k), k).toBe(true); expect(q.shown).toBeGreaterThan(150); expect(q.corpses).toBeLessThanOrEqual(90); expect(q.bodies).toBeLessThanOrEqual(q.living + 40);
    // wherever one stands, on whatever kind of screen: the figure stays well inside the picture
    const b = stage.land.bounds, R = (b.type === 'rect' ? b.hx : b.r) - 1; for (const a of [16 / 9, 21 / 9, 9 / 16]) for (const [x, z] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) { const p = q.at(x, z, a); expect(Math.abs(p.x), `${a} ${x} ${z}`).toBeLessThan(0.75); expect(Math.abs(p.y), `${a} ${x} ${z}`).toBeLessThan(0.75); }
    for (const a of [16 / 9, 9 / 16]) for (const [x, z] of [[0, 0], [R, 0], [0, R], [0, -R]]) for (let d = 0; d < 8; d++) expect(q.flee(x, z, (d * Math.PI) / 4, a), `${a} ${x} ${z} ${d}`).toBeLessThan(0.9);
  }, 120000);
  it('survives a torn line: pests that vanish, change kind or die unseen', () => { const q = night(160, 10, true); expect(q.bad).toEqual([]); expect(q.bodies).toBeLessThanOrEqual(q.living + 60); }, 120000);
});

/** a canvas that swallows everything: what is painted on it is not looked at here */
function blindCanvas(): void { (globalThis as unknown as { Path2D: unknown }).Path2D ??= class { moveTo(): void {} lineTo(): void {} bezierCurveTo(): void {} quadraticCurveTo(): void {} arc(): void {} ellipse(): void {} closePath(): void {} addPath(): void {} rect(): void {} }; const ctx: unknown = new Proxy(() => {}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 20, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : k === 'getImageData' || k === 'createImageData' ? (_x: number, _y: number, w = 4, h = 4) => ({ data: new Uint8ClampedArray(Math.max(4, w * h * 4)), width: w, height: h }) : /create.*(Gradient|Pattern)/.test(String(k)) ? () => ({ addColorStop() {} }) : () => undefined), set: () => true }); (globalThis as unknown as { document: unknown }).document ??= { createElement: () => ({ width: 4, height: 4, getContext: () => ctx }), fonts: { load: async () => [], ready: Promise.resolve() } }; }
describe('the things of the night', () => {
  it('keep to their triangles: a whole batch is drawn with the count of its largest shape', () => {
    for (const [list, most] of [[smallShapes(), 100], [thingShapes(), 420], [placeShapes(), 900]] as const) { expect(list.length).toBeGreaterThan(8); list.forEach((b, i) => { expect(b.tris, `${most}: ${i}`).toBeLessThanOrEqual(most); expect(b.tris, `${most}: ${i}`).toBeGreaterThan(7); expect(b.v.every(Number.isFinite), `${most}: ${i} is broken`).toBe(true); }); }
  });
  it('show every id of the design, those the rules do not know yet, and those nobody has ever heard of', () => {
    blindCanvas(); const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1.6, 0.5, 400); camera.position.set(0, 40, 27); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const engine = { scene, camera, focus: new THREE.Vector3(), quality: QUALITY.high, renderer: { domElement: { width: 1280, height: 720 } }, night: 1, day: 0.5, time: 0, atmo: { bounce: '#8a7a5a', exposure: 1 }, air: { bounce: '#8a7a5a', exposure: 1 }, preRender: new Set(), lights: { add: () => ({ pos: new THREE.Vector3(), color: new THREE.Color() }), flash() {}, remove() {} } } as unknown as SwarmCtx['engine'];
    const WARDEN = { playerId: 'p', name: 'A', color: 0, dir: 0.4, pdir: 0.3, aim: 0, moving: 1, state: 'alive', hp: 80, maxHp: 100, shield: 0, hurtT: -9, reviveP: 0, downT: 20, lives: 0, dashT: 0, dashCd: 0, dashCdMax: 1, dashDir: 0, dashV: 0, speed: 6, stillT: 0, ult: 0, ultT: 0, shotT: 0, shotPeriod: 0.6, combo: 1, passives: [], relics: [], buffs: [], stats: {}, flags: 0, kills: 0 }, ids = [...new Set<string>([...WEAPON_IDS, 'sledge', 'glo', 'icespear', 'ravenknives', 'cheesegrater'])];
    const heroes = [0, 1].map((id) => ({ ...WARDEN, id, hero: 'saga', x: id * 6, z: 0, px: id * 6, pz: 0, weapons: ids.map((w) => ({ id: w, level: 5, evolved: id > 0, cd: 0, cdMax: 1, damage: 0, kills: 0, a: 0, b: 0 })) }));
    const at = (i: number): { x: number; z: number; px: number; pz: number } => { const x = ((i * 37) % 17) - 8, z = ((i * 23) % 11) - 5; return { x, z, px: x - 0.1, pz: z }; }, state = { time: 1, phase: 'play', day: 0.5, stage: 'meadow', bosses: [], chest: null, heroes, foes: [], drops: [], crates: [], shrines: [],
      shots: ['arrow', 'splitarrow', 'wave', 'ink', 'matches', 'needle', 'ball', 'shell', 'bead', 'pin', 'top', 'scissors', 'marble', 'plane', 'crane', 'button', 'note', 'iron', 'soldierball', 'spit', 'web', 'sting', 'spore', 'sledge', 'knife', 'icewind', 'teapot'].flatMap((kind, i) => [false, true].map((evolved) => ({ id: i * 2 + Number(evolved), kind, owner: Number(evolved), ...at(i), h: 1, ph: 1, dir: i, speed: 14, r: 0.5, bornT: 0.4, life: 9, evolved, crit: false }))),
      areas: ['fire', 'smoke', 'mothball', 'frost', 'blizzard', 'lantern', 'lighthouse', 'lens', 'sunmirror', 'blot', 'seam', 'thread', 'notes', 'pinsring', 'glue', 'light', 'web', 'spores', 'dust', 'lava', 'ice', 'winter', 'inkline', 'teapot'].map((kind, i) => ({ id: 200 + i, kind, owner: i % 2, to: -1, ...at(i + 3), r: 2, dir: 1, pdir: 1, len: 5, v: 6, bornT: 0.2, dur: 9, evolved: i % 2 > 0 })),
      helpers: ['tin', 'nutcracker', 'drummer', 'guard', 'stag', 'glo', 'grim', 'copy', 'glo', 'teapot'].map((kind, i) => ({ id: 300 + i, kind, owner: i % 2, ...at(i + 5), dir: 1, pdir: 1, moving: 1, shotT: 0, bornT: 0, ttl: 9 })) } as unknown as SwarmCtx['state'];
    const c: SwarmCtx = { engine, stage, art: {} as SwarmCtx['art'], y: stage.land.height, state, alpha: 0.5, now: 1, dt: 1 / 60, slot: 0, seen: { x: 0, z: 0, hx: 24, hz: 18 } }, crowd = makeCrowd(c), figures = makeFigures(c), systems = [crowd, figures, makeHelpers(c, crowd, figures), ...FX.map((f) => f(c))]; for (const s of systems) s.warm?.();
    const ult = ['linnea', 'naal', 'tora', 'embla', 'ylva', 'ravn', 'nobody'], events = (k: number): unknown[] => [...ids.map((weapon, i) => ({ e: 'fire', by: i % 2, weapon, evolved: k > 0, ...at(i), dir: 1, r: 4, arc: 1.2, step: 1 + k })), ...[...ids, 'cast', 'react', 'ult'].flatMap((src, i) => [{ e: 'boom', by: i % 2, src, evolved: k > 0, ...at(i), r: 2 + k }, { e: 'hit', id: -1, ...at(i), dmg: 12, crit: k > 0, src, n: 1 }]), ...ult.map((hero, i) => ({ e: 'ult', by: i % 2, hero, ...at(i), dir: 1 })), ...ids.map((weapon, i) => ({ e: 'evolve', by: i % 2, weapon }))];
    const seen = new Set<string>(); for (let i = 0; i < 90; i++) { state.time += 1 / 60; c.now = state.time; if (i === 20 || i === 50) for (const e of events(i > 20 ? 1 : 0)) for (const s of systems) s.onEvent?.(e as SwarmEvent, c); if (i === 70) { state.helpers.length = 0; state.shots.length = 0; } for (const s of systems) s.update(c); crowd.finish(); scene.traverse((o) => { if (o.visible && o.name) seen.add(o.name); }); }
    for (const n of ['grim', 'ravn shades', 'swarm-bell']) expect(seen.has(n), n).toBe(true); scene.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.InstancedBufferGeometry | undefined; for (const a of Object.values(g?.attributes ?? {})) { const l = (a as THREE.InterleavedBufferAttribute).data?.array ?? (a as THREE.BufferAttribute).array; if (!(l instanceof Float32Array)) continue; for (let i = 0; i < l.length; i++) if (!Number.isFinite(l[i])) throw new Error(`${o.name} holds something that is no number`); } });
    for (const s of systems) s.dispose?.();
  }, 120000);
});
