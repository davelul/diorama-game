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
  }, 40000);
  it('survives a torn line: pests that vanish, change kind or die unseen', () => { const q = night(160, 10, true); expect(q.bad).toEqual([]); expect(q.bodies).toBeLessThanOrEqual(q.living + 60); }, 40000);
});
