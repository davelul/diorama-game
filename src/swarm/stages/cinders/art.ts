/**
 * The Cinders, where the dragon slept. land.ts where things stand · light.ts the night · ash.ts the ground · nest.ts the nest and what she left · old.ts bridges, chain, stones, basalt · geyser.ts her breath.
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, setWorldTop, type Built, type V3 } from '@/kit';
import { plant } from '@/kit/flora';
import { rocks } from '@/kit/rocks';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m, type Spot } from '@/kit/terrain';
import type { LevelDef } from '@/levels/types';
import { Motes, createLava } from '@/render/water';
import { Tracks, iceTexture } from '@/levels/aurora/tex';
import { Rng } from '@/core/rng';
import { damp, smooth } from '@/core/math';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { Gems, Passer } from '../kit/isle';
import { ANVIL, BOUNDS, CREEKS, CRUCIBLE, FORGE, GRAVES, HALF, HAMMER, HOUSE, INGOTS, MELT, PLACES, POND, QUENCH, ROCKS, TRAILS, TROUGH, WAGON, at3, ground, height, meltD, plate, sulphur } from './land';
import { meltTexture, paintAsh, pools as poolsOf, uAsh } from './ash';
import { altar, claw, clutches, eggshell, firedrake, neighbours, pools, shed } from './nest';
import { basalt, bridges, chain, graves, vents } from './old';
import { Geysers } from './geyser';
import { NIGHT } from './light';

type P2 = [number, number];
/** where people went, where something heavy was dragged */
function tracks(): Tracks {
  const T = new Tracks(), R = new Rng('cinder-tracks'); TRAILS.forEach((t, i) => T.ribbon(t, i < 3 ? 0.7 : 0.55, 3, 0, 1.4)); const drag = (p: P2[], w: number): void => { T.ribbon(p, w, 1, 0, 1); };
  drag([[-34, -36], [-24, -26.6], [-10, -20], [6, -17], [13, -8], [10, 6], [16, 16.6]], 0.8); drag([[42, 8], [33, 8.6], [26.6, 14], [18, 16.4], [9, 14.6]], 0.7); drag([[-12, 41], [-20, 40], [-24, 31]], 0.6);
  T.walk(R, [[-46, 22], [-41, 26], [-36, 29.6]], { stride: 1.2, gauge: 0.2, size: 1.7, depth: 0.09 }); T.walk(R, [[-2, 5], [-9, 9], [-16, 6.6], [-22, 11.6], [-21, 21]], { stride: 1.25, gauge: 0.2, size: 1.7, depth: 0.09 }); T.walk(R, [[14, 34], [22, 37.6], [25.6, 45]], { kind: 'paw', stride: 0.8, gauge: 0.12, size: 1.6, depth: 0.07 }); return T;
}
const spot = ([x, z, k, r]: readonly number[], i: number): Spot => ({ x, z, y: height(x, z) - 0.08, rot: r ?? i * 2.4, scale: k, nx: 0, ny: 1, nz: 0, r: (i * 0.618) % 1 });

export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const T0 = performance.now(), took: string[] = [], lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); }, low = engine.quality.name === 'low', group = new THREE.Group(); group.name = 'cinders'; setWorldTop('ash', 0.5, '#8d95bd');
  const tTracks = tracks().bake(engine, BOUNDS), tMelt = meltTexture(), tCrack = iceTexture(engine); uAsh.tCrack.value = tCrack.texture; uAsh.tTracks.value = tTracks.texture; uAsh.tMelt.value = tMelt; lap('textures');
  const land = buildTerrain(engine, def, { ground, step: low ? 0.5 : undefined, ledge: null, road: null, plot: null, macro: { a: '#f4f2ff', b: '#dcdcf2', amount: 0.25 }, layers: [{ tex: 'gravel', color: '#6c6b92' }, { tex: 'dirt', color: '#8a7b80', mask: (x, z) => (sulphur(x, z) > 0 ? 1 : 0) }, { tex: 'dirt', color: '#d6b25e', mask: (x, z) => (sulphur(x, z) > 0.45 ? 1 : 0) }, { tex: 'basalt', color: '#4c4a72', mask: (x, z) => (plate(x, z) > 0 ? 1 : 0) }, { tex: 'basalt', color: '#3c4470', mask: m.onSlope(1.0, 1.25) }, { tex: 'basalt', color: '#30355e', mask: (x, z) => smooth(-0.55, -0.35, meltD(x, z)) }] });
  paintAsh(land); group.add(land.group); lap('ground');
  const bottom: LevelDef = { ...def, height: ground }, ends = CREEKS.map((c) => c.pts[c.pts.length - 1]), plinth = buildPlinth(engine, bottom, { strata: 'basalt', island: { base: -5.5,
    look: 'basalt', crystal: 'ember', turf: false, trees: 'snag', tones: ['#fff0a8', '#ff8a2c', '#c8301c'], falls: ends.map(([x, z], i) => ({ x, z, width: CREEKS[i].half * 2.3, flow: 0.5, speed: 0.4 })),
    outcrops: [{ x: -8, z: HALF, w: 15, out: 5.6, drop: 0.4, spire: 5, lean: 1 }, { x: 12, z: HALF, w: 10, out: 4, drop: 0.5, crystal: 2.8 }, { x: -50, z: HALF, w: 9, out: 3.4, drop: 0.5, crystal: 2.2 }, { x: 48, z: HALF, w: 11, out: 4.6, drop: 0.3, arch: 5, lean: -1 }, { x: HALF, z: 30, w: 14, out: 5.6, drop: 0.4, spire: 6.4, lean: 1 }, { x: HALF, z: -28, w: 12, out: 4.8, drop: 0.4, crystal: 3.4 }, { x: HALF, z: -46, w: 9, out: 3.6, drop: 0.5, spire: 5 }, { x: 24, z: -HALF, w: 15, out: 6, drop: 0.4, spire: 8, lean: -1 }, { x: -2, z: -HALF, w: 12, out: 4.4, drop: 0.3, crystal: 4 }, { x: -30, z: -HALF, w: 14, out: 5.6, drop: 0.5, spire: 7, lean: 1 }, { x: -HALF, z: -38, w: 12, out: 4.8, drop: 0.4, crystal: 3 }, { x: -HALF, z: 6, w: 14, out: 5.6, drop: 0.4, spire: 5.6, lean: -1 }, { x: -HALF, z: 38, w: 10, out: 4, drop: 0.5, arch: 4.6 }],
    peaks: [{ x: -34, z: -58, h: 9, r: 6 }, { x: 16, z: -58.5, h: 11, r: 7 }, { x: 46, z: -58, h: 7.5, r: 5 }], islets: [{ x: 74, y: -7, z: 44, r: 7, kind: 'bare', crystal: 3.2 }, { x: -74, y: -5, z: -12, r: 8, kind: 'arch', chain: true }, { x: -62, y: -13, z: 76, r: 5.4, kind: 'twin', crystal: 2.4 }] as never } }); plinth.group.traverse((o) => { if (o.parent?.name === 'embeds') o.castShadow = false; }); group.add(plinth.group); lap('island');
  // the melt: two creeks and a pond; where they end they fall, slowly, into the clouds
  const S = { crust: 0.62, speed: 0.34, scale: 0.42, lights: 0, embers: 0, shimmer: low ? 0 : 0.6, bed: ground, depth: MELT }, thin = (p: P2[]): P2[] => p.filter((_, i) => i % 3 === 0 || i === p.length - 1);
  const brim = ground(POND.x, POND.z) + MELT, pond = ([[POND.x, POND.z - POND.rz - 2], [POND.x, POND.z], [POND.x + 0.1, POND.z + POND.rz], ...thin(CREEKS[2].pts).slice(2)] as P2[]).map(([x, z]): [number, number, number] => [x, Math.min(brim, z > POND.z + POND.rz ? ground(x, z) + MELT : brim), z]);
  const melt = [createLava(engine, { ...S, path: thin(CREEKS[0].pts), width: CREEKS[0].half * 2.9, bubbles: 10 }), createLava(engine, { ...S, path: thin(CREEKS[1].pts), width: CREEKS[1].half * 2.9, bubbles: 7 }), createLava(engine, { ...S, crust: 0.60, speed: 0.16, path: pond, width: (s) => 15 - 11.8 * smooth(0.40, 0.56, s), bubbles: 12 })];
  for (const q of melt) { q.group.traverse((o) => { o.userData.noContact = true; }); group.add(q.group); }
  lap('melt');
  // light on the ground: a shape and a colour for every place
  const lit = poolsOf(); lit.pool(HAMMER.x, HAMMER.z, 5.0, '#8ad4ff', 0.42); lit.fan(ANVIL.x, ANVIL.z + 1.6, 0.1, 5.4, 6.6, 1.4, '#ffd070', 0.55); lit.fan(FORGE.x + 0.4, FORGE.z + 2.6, 0.18, 3.0, 6.5, 1.8, '#ff9a48', 0.55); lit.pool(CRUCIBLE.x - 4, CRUCIBLE.z + 2.4, 5.4, '#ff9240', 0.5, 11, 0.4); lit.pool(PLACES.bellows[0] - 3.4, PLACES.bellows[1] - 2, 5.2, '#ff9a6a', 0.5); lit.pool(QUENCH.x, QUENCH.z, 5.0, '#38dcd6', 0.55); lit.pool(TROUGH.x, TROUGH.z, 4.4, '#38dcd6', 0.5);
  for (const [x, z, r] of INGOTS) lit.pool(x, z, 3.3, '#ffb648', 0.62, 9, 0.22, r); for (const i of [0, 1, 3, 6]) lit.pool(GRAVES[i][0] + 1, GRAVES[i][1] + 0.9, 2.0, '#a878ff', 0.65); lit.pool(PLACES.graves[0], PLACES.graves[1], 4.6, '#a878ff', 0.4, 5, 0.3);
  for (const o of [-0.5, 1.4]) lit.pane(HOUSE.x + o, HOUSE.z + 1.9, HOUSE.rot, 1.2, 3.4, '#ffe48a', 0.7); lit.fan(WAGON.x, WAGON.z - 1, Math.PI + WAGON.rot, 3.2, 5.6, 1.2, '#ffb050', 0.5); lit.pool(PLACES.columns[0] + 1, PLACES.columns[1] - 1, 5.6, '#ff86c8', 0.45, 6, 0.24); lit.pool(PLACES.chain[0], PLACES.chain[1] + 4, 5.4, '#dfe6ff', 0.32, 4, 0.7, 0); lit.pool(PLACES.pond[0], PLACES.pond[1], 3.6, '#f2f0ff', 0.36, 8, 0.6); uAsh.tPool.value = lit.done().tex; lap('light');
  const built: Built[] = [], make = (seed: string, fn: (b: Batch) => void, o: { free?: boolean } = {}): Built => { const b = new Batch({ seed, ground: o.free ? null : height }); fn(b); const q = b.build(); q.group.name = seed; built.push(q); group.add(q.group); q.install(engine); lap(`${seed} ${(q.tris / 1000).toFixed(0)}k`); return q; };
  make('claw', claw); const hot = make('altar', altar); make('eggshell', eggshell); make('shed', shed); const wet = make('pools', pools); make('clutches', clutches); make('neighbours', neighbours); make('bridges', bridges); make('chain', chain); make('graves', graves); make('vents', vents);
  make('glade', (b) => { const [x, z] = PLACES.columns; b.light(at3(x + 2, z - 2, 2.4), { color: '#ff7cc0', intensity: 14, radius: 9, night: 1, flicker: 0.02, priority: 1.3 }); });
  const stones = basalt(); group.add(stones.mesh); lap('basalt');
  const gems = new Gems('cinders', 'ember'), top = (x: number, z: number, y = 0): V3 => at3(x, z, y); gems.grow(top(-50.6, -31.4), 3.4, { dir: [0.16, 1, 0.1], n: 6 }); gems.grow(top(52.2, -14.6), 2.8, { dir: [-0.2, 1, 0.1], n: 5 }); gems.grow(top(-24.6, 53.2), 2.6, { dir: [0.1, 1, -0.2], n: 5 }); gems.grow(top(52.6, 42.4), 3.2, { dir: [-0.16, 1, -0.1], n: 6 }); gems.grow(top(13.8, -48.6), 2.4, { dir: [0, 1, 0.2], n: 5 }); group.add(gems.build());
  const pass = low ? null : new Passer(make('firedrake', firedrake, { free: true }).group, { rx: HALF + 22, rz: HALF + 21, y: -8, lift: 2.4, every: 110, from: 0.06, bank: 0.3 });
  // rock, and the first things that grow after a fire
  { const R = new Rng('fireweed'), F: Spot[] = [], D: Spot[] = [], S2: Spot[] = []; for (const [cx, cz, r, n] of [[43.6, 11, 4.4, 26], [38.6, 17.6, 3, 14], [-17.6, 41.4, 2.8, 12], [-42.6, 20, 2.6, 10], [16.6, 44.6, 2.4, 9], [49.6, 41.6, 3.4, 14]] as const) for (let i = 0; i < n; i++) { const a = R.range(0, 6.28), q = r * Math.sqrt(R.next()), x = cx + Math.sin(a) * q, z = cz + Math.cos(a) * q; if (Math.abs(x) > 54.6 || Math.abs(z) > 54.6 || meltD(x, z) > -1.6 || Object.values(PLACES).some(([u, v]) => Math.hypot(u - x, v - z) < 2.4)) continue; F.push(spot([x, z, R.range(1.2, 1.7), R.range(0, 6)], i)); }
    for (let i = 0; i < 260; i++) { const x = R.range(-54, 54), z = R.range(-54, 54); if (Math.hypot(x, z) < 15 || sulphur(x, z) < 0.1 || meltD(x, z) > -1.4) continue; (i % 3 ? D : S2).push(spot([x, z, i % 3 ? R.range(0.8, 1.5) : R.range(0.35, 0.7), R.range(0, 6)], i)); }
    group.add(plant(engine, 'lupin', F, { terrain: land, flower: '#ff5fae', flower2: '#ff9ad0', leaf: '#6a5c7c', leaf2: '#9a7a94', seed: 'fireweed' }), plant(engine, 'dryTuft', D, { terrain: land, leaf: '#8a5a5c', leaf2: '#c98a6a', seed: 'cinders' }), rocks(engine, 'boulder', ROCKS.map(spot), { tint: '#767fae', terrain: land }), rocks(engine, 'stone', S2, { tint: '#6a73a2', terrain: land })); lap('plants'); }
  // air: embers along the melt, over the hearth; steam from the tubs
  const air: Motes[] = [], mote = (o: ConstructorParameters<typeof Motes>[1]): void => { const q = new Motes(engine, o); q.object.userData.noFit = true; air.push(q); group.add(q.object); }, few = low ? 0.5 : 1; for (const c of CREEKS) for (let i = 4; i + 14 < c.pts.length; i += 14) { const [a, z0] = c.pts[i], [b, z1] = c.pts[i + 12]; mote({ kind: 'embers', count: Math.round(16 * few), from: [a, height(a, z0) + 0.2, z0], to: [b, height(b, z1) + 0.2, z1], jitter: 0.9, size: 0.05, life: 4.6, vel: [0.35, 0.9, 0] }); }
  for (const p of (hot.anchors.embers ?? []) as V3[]) mote({ kind: 'embers', count: Math.round(26 * few), from: p, jitter: 1.0, size: 0.055, vel: [0.4, 1.4, 0], life: 4 }); for (const p of (hot.anchors.smoke ?? []) as V3[]) mote({ kind: 'steam', count: 12, from: p, jitter: 0.4, size: 1.1, color: '#7f7a9c', opacity: 0.22, vel: [0.5, 1.2, 0], life: 5 }); for (const p of (wet.anchors.steam ?? []) as V3[]) mote({ kind: 'steam', count: 10, from: p, jitter: 0.9, size: 0.8, opacity: 0.16 });
  const vent = new Geysers(low); group.add(vent.group); const seen = new InView(), dusk = new Dusk(engine, { light: 0.6, shade: 0.54, wash: 0.35, from: [0.05, 0.25], to: [0.82, 0.95] }); lap('air');
  // the ground and the melt keep their own night (ash.ts); the rest of the scenery follows here
  { const own = new Set<unknown>([land.mesh.material]); for (const q of melt) q.group.traverse((o) => own.add((o as THREE.Mesh).material)); group.traverse((o) => { const q = (o as THREE.Mesh).material as THREE.Material | undefined; if (q && !own.has(q) && !(q as THREE.ShaderMaterial).isShaderMaterial) dusk.add(o); }); }
  land.settle(group); cutGround(land); seen.add(group); lap('all'); console.info('[v] cinders', took.join(' · ')); let heat = 0;
  return {
    group, atmosphere: NIGHT, weather: [{ kind: 'ash', amount: (d) => 0.16 + 0.10 * smooth(0.2, 0.5, d) }], wind: { dir: 90, strength: 0.22, gust: 0.4 },
    onEvent(e) { if (e.e === 'tell') vent.tell(e.x, e.z, e.dur); else if (e.e === 'arena' && e.what === 'geyser') vent.burst(e.x, e.z); },
    update(dt, t, day, night) { for (const q of melt) q.update(dt); pass?.update(t); for (const b of built) b.update(dt, t, night); heat = damp(heat, vent.update(engine, dt, t), 4, dt); const k = 1 + 0.05 * Math.sin(t * 0.9) + 0.25 * heat; uAsh.uHeat.value = k; for (const q of melt) q.setHeat(0.94 * k); dusk.update(day); seen.update(engine); },
    dispose() { setWorldTop('none'); dusk.dispose(); for (const q of melt) q.dispose(); gems.dispose(); for (const a of air) a.dispose(); for (const b of built) b.dispose(); vent.dispose(); stones.dispose(); lit.dispose(); land.dispose(); plinth.dispose(); tTracks.dispose(); tMelt.dispose(); tCrack.dispose(); },
    beauty: [{ pos: [16, 9, 20], look: [-6, 1.5, -30], fov: 42, day: 0.42, aperture: 0.04 }, { pos: [-12, 7, -24], look: [-2, 3, -47], fov: 42, day: 0.3, aperture: 0.05 }, { pos: [-20, 6, 22], look: [-46, 1, 34], fov: 42, day: 0.5, aperture: 0.05 }],
  };
};
