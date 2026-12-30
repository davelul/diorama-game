/**
 * 1 · Lighthouse Cove — the diorama. Each craft lives in its own file; this one lays the table and keeps things moving.
 *   land.ts      shape of the ground and where things stand (shared with def.ts)      light.ts  the day
 *   dressing.ts  puts the models of lighthouse/harbour/boats/shore/animals.ts in place  air.ts    smoke, mist, beam, gulls
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createWater, type Obstacle } from '@/render/water';
import { buildTerrain, mask as m, scatter, type Mask, type Terrain } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildGrass } from '@/kit/grass';
import { plant } from '@/kit/flora';
import { Batch, type V3 } from '@/kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { HOLM, LAMP, MOLE, PLACES as P, ROCK_Y, WATER_Y, ground, height, plots, roadPath, sandy } from './land';
import { DAYLIGHT } from './light';
import { FLAME } from './lighthouse';
import { BOATS, afloat, edging, headland, shoreline, village } from './dressing';
import { Beam, Gulls, smoke } from './air';
import { gates as makeGates } from './gates';

/** terrain and its paint */
function layGround(engine: Parameters<ArtBuilder>[0]['engine'], def: Parameters<ArtBuilder>[0]['def']): Terrain {
  const sand: Mask = (x, z) => sandy(x, z), rocky: Mask = (x, z) => 1 - sandy(x, z);
  // Few, large, quiet shapes: turf, one rock spine, sand. Everything lively (heather, shells, stones) sits at the borders between them.
  const spine: Mask = m.all(m.patches(0.085, 0.10, 0.03, 8), m.above(1.2)), holm = m.disc(HOLM.x, HOLM.z, 3.1, 0.3);
  // The road is packed shell sand: a dry, matt wetSand (fine grain, a few fragments, no clouds) with two faint ruts; all irregularity is in its edge.
  return buildTerrain(engine, def, { ground, shore: WATER_Y, layers: [
    { tex: 'grass', tint: '#c6dcae' },
    { tex: 'dryGrass', tint: '#cfd6a4', mask: m.patches(0.055, 0.26, 0.1) },
    { tex: 'gravel', tint: '#e0d3bb', mask: m.any(m.times(m.nearRoad(0.05, 0.25), 0.8), ...[P.house, P.barn, P.naust, P.keeper].map((p) => m.disc(p.x, p.z, 2.9, 0.8)), m.alongLine([[-21, 8.6], [-17, 11.2], [-12, 12.4]], 1.3, 0.7)) },
    { tex: 'rock', tint: '#ecedec', scale: 1.35, bump: 0.8, mask: m.any(m.onSlope(0.6, 0.95), m.all(rocky, m.shore(-9, 0.8, 0.35)), m.all(spine, m.not(m.nearRoad(0.7, 0.5))), holm, m.disc(P.lighthouse.x, P.lighthouse.z, 3.6, 0.8)) },
    { tex: 'pebbles', mask: m.all(m.shore(-0.7, 0.55, 0.25), m.patches(0.3, 0.4, 0.1, 5), m.onFlat(0.45, 0.8), m.not(holm)) },
    { tex: 'snow', mask: m.all(m.above(6.6, 1.2), m.patches(0.20, 0.42, 0.04, 11), m.not(m.onSlope(1.5, 2.2))) },          // last winter, still hiding in the gullies
    { tex: 'sand', tint: '#f4f2ea', mask: m.any(m.all(sand, m.shore(-9, 0.95, 0.3), m.onFlat(0.7, 1.1)), m.shore(-9, -1.7, 0.4)) },
    { tex: 'wetSand', mask: m.all(sand, m.shore(-9, 0.1, 0.12), m.onFlat(0.7, 1.1)) },
  ], road: { tex: 'wetSand', color: '#c6b698', rough: 0.6, scale: 0.85, bump: 0.5, rut: 0.75, wobble: 0.6, soft: 0.14 }, plot: { tex: 'road', color: '#a39882', scale: 0.7, bump: 0.6 }, macro: { a: '#fbf4e4', b: '#d6e2da', amount: 0.55 } });
}

/** lean a planting downwind (toward −X −Z, as the sea wind blows), roots stay put */
function windbent(g: THREE.Group, angle: number): THREE.Group {
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), L = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-0.57, 0, 0.82), angle);
  g.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh) return; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); M.decompose(P, Q, S); im.setMatrixAt(i, M.compose(P, Q.premultiply(L), S)); } im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }); return g;
}

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(), lite = engine.quality.name === 'low'; group.name = 'cove'; 
  const land = layGround(engine, def); group.add(land.group, buildPlinth(engine, def, { wood: 'walnut', strata: [{ tex: 'dryGrass', thick: 0.16, dry: true, out: 0.1, tint: '#d8d0b0' }, { tex: 'soil', thick: 0.7, dry: true, out: -0.1 }, { tex: 'sand', thick: 0.5, flat: 0.3, out: -0.02 }, { tex: 'rock', flat: 1, out: 0.08 }] }).group);

  // --- models
  const obstacles: Obstacle[] = [], b = new Batch({ seed: 'cove', ground }); headland(b); village(b); const tops = shoreline(b, obstacles); edging(b); afloat(b); for (const k of [-2, -0.7, 0.7, 2]) obstacles.push({ x: 24 + k * 0.72 + 0.6, z: 12.9 + k * 0.7 - 0.6, r: 1.15, top: 1.5 });   // the wreck
  for (const p of [...Object.values(P).flat()]) if ('hx' in p) land.shadeBox(p.x, p.z, p.hx, p.hz, p.rot, 0.8, 0.55); else land.shade(p.x, p.z, p.r + 1.3, 0.7);
  const built = b.build(); group.add(built.group); built.install(engine); const gates = makeGates(engine, def); group.add(gates.group);
  await new Promise((r) => setTimeout(r));

  // --- things that grow (after the buildings, so they keep out of the way)
  // The play camera looks down from +Z: a tree hides what lies up to its own height behind it, so birches only stand where that is neither road nor plot.
  const open = (x: number, z: number): number => { for (const p of plots) if (Math.abs(p.x - x) < 2.2 && z > p.z - 1.6 && z < p.z + 6) return 0; for (let s = 0; s < roadPath.length; s += 1) { const q = roadPath.at(s); if (Math.abs(q.x - x) < 1.8 && z > q.z - 1.8 && z < q.z + 5.4) return 0; } return 1; };
  const birches = scatter({ def, rng: rng.fork('birch'), count: 11, radius: 1.5, tall: 3, avoid: { road: 1.2, plot: 1.3, edge: 1, collider: 0.9 }, water: [1.2, 6], mask: (x, z) => (x < 9 && !(x > -11 && x < 5 && z > -15 && z < 6) ? open(x, z) : 0) /* and never between the postcard and the washing */, scale: [0.46, 0.7], slope: 0.8 });
  group.add(windbent(plant(engine, 'birch', birches, { terrain: land, leaf: '#5d9c46', leaf2: '#b4d65a' }), 0.2));
  const lee = scatter({ def, rng: rng.fork('lee'), count: 16, radius: 0.8, tall: 1, avoid: { road: 0.9, plot: 0.9, edge: 0.7, collider: 0.5, spots: [{ list: birches, r: 0.9 }] }, water: [1.1, 5.5], cluster: { freq: 0.12, amount: 0.8, seed: 4 }, mask: (x, z) => (x < 10 ? open(x, z) : 0), scale: [0.6, 1.0], slope: 0.7 }); group.add(plant(engine, 'bush', lee, { terrain: land, leaf: '#4f8f4e', leaf2: '#a0cc58' }));
  const wild: Mask = m.not(m.any(m.nearRoad(0.25, 0.25), m.nearPlot(0.2, 0.25))), heath: Mask = m.all(m.patches(0.075, 0.42, 0.05, 6), m.above(1.3, 0.3), wild), noDeck = (x: number, z: number): number => (height(x, z) - ground(x, z) > 0.2 ? 0 : 1);
  // drifts, each with its own colour and its own corner of the hill: daisies by the house, lupins at the edge of the gully, buttercups above the harbour
  const drift = (name: string, seed: number, count: number, where: (x: number, z: number) => number, o: Parameters<typeof plant>[3] = {}, scale: [number, number] = [0.85, 1.25]): void => { group.add(plant(engine, name, scatter({ def, rng: rng.fork(name), count, radius: 0.42, avoid: { road: 0.35, plot: 0.4, edge: 0.6, collider: 0.3, spots: [{ list: lee, r: 0.7 }] }, water: [1.0, 5.5], cluster: { freq: 0.16, amount: 0.92, seed }, mask: (x, z) => where(x, z) * noDeck(x, z) * (1 - sandy(x, z)), scale, slope: 0.6 }), { variants: 2, castShadow: false, ...o })); };
  const near = (x0: number, z0: number, r: number) => (x: number, z: number): number => smooth(r, r * 0.6, Math.hypot(x - x0, z - z0));
  drift('daisy', 21, lite ? 70 : 120, (x, z) => Math.max(near(-1, -15, 9)(x, z), near(-6, 2, 7)(x, z))); drift('buttercup', 22, lite ? 60 : 100, (x, z) => Math.max(near(-14, -8, 8)(x, z), near(-22, -2, 7)(x, z))); drift('lupin', 23, lite ? 34 : 60, (x, z) => Math.max(near(5, -17, 7)(x, z), near(-19, -13, 6)(x, z), near(0, 14, 5)(x, z)), { flower: '#7d6fe0', flower2: '#f08ac0' }); drift('poppy', 24, lite ? 40 : 70, (x, z) => Math.max(near(-7, 11, 6)(x, z), near(2, -4, 6)(x, z)), {}, [0.5, 0.78]);
  // what has taken root on the hood of the tunnel and along the foot of the dormer: spots are found by looking down on the finished models
  { gates.group.updateMatrixWorld(true); const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0); ray.layers.enableAll(); const top = (x: number, z: number): number | null => { ray.set(new THREE.Vector3(x, 14, z), down); const h = ray.intersectObject(gates.group, true).find((q) => (q.object as THREE.Mesh).isMesh && q.object.visible); return h && (h.face?.normal.y ?? 1) > 0.5 ? h.point.y : null; }; type Spot = (typeof birches)[number];
    const put = (list: [number, number, number][]): Spot[] => list.flatMap(([x, z, k], i) => { const y = top(x, z); return y === null || y < 4.4 ? [] : [{ x, y: y - 0.05, z, rot: i * 2.1, scale: k, nx: 0, ny: 1, nz: 0, r: (i * 0.37) % 1 } as Spot]; }), hood = (n: number, k: number, seed: string): [number, number, number][] => { const R = rng.fork(seed); return Array.from({ length: n }, () => [R.range(-29.4, -25.6), R.range(-22.6, -19.9), k * R.range(0.75, 1.2)]); };
    group.add(windbent(plant(engine, 'birch', put([[-28.7, -21.6, 0.4], [-26.6, -22.0, 0.32]]), { leaf: '#5d9c46', leaf2: '#b4d65a', variants: 1 }), 0.24), plant(engine, 'fern', put(hood(9, 0.8, 'hood-fern')), { variants: 1, castShadow: false }), plant(engine, 'daisy', put(hood(12, 1, 'hood-daisy')), { variants: 1, castShadow: false }), plant(engine, 'lupin', put(hood(7, 0.9, 'hood-lupin')), { flower: '#7d6fe0', flower2: '#f08ac0', variants: 1, castShadow: false })); }
  group.add(buildGrass(engine, def, { kind: 'heather', mask: heath, on: ['grass', 'dryGrass'], tip: '#7fa25a', dry: '#a4a860', head: '#c878b0', height: 0.85 }).group);
  group.add(buildGrass(engine, def, { kind: 'meadow', mask: m.all(m.not(m.times(heath, 0.8)), noDeck, m.not(m.disc(HOLM.x, HOLM.z, 3.4, 0.2)), m.not(m.alongLine(MOLE, 1.9, 0.3))), tip: '#8fbe5c', dry: '#c8c878', dryness: 0.25, height: 0.62, density: 0.85, flowers: { colors: ['#ffffff', '#ffd23e'], amount: 0.35 } }).group);
  group.add(buildGrass(engine, def, { kind: 'dune', on: ['sand', 'grass', 'dryGrass'], mask: m.all((x, z) => sandy(x, z), m.shore(0.42, 1.5, 0.15), m.patches(0.35, 0.6, 0.15, 2), m.not(m.nearRoad(0.3, 0.2))) }).group);

  // --- the sea
  const water = createWater(engine, { kind: 'sea', bed: ground, waterY: WATER_Y, bounds: def.bounds, swell: { dir: 238, amp: 0.27 }, tones: ['#b6f6dc', '#4bd8d0', '#1fa0d2', '#1c6fb6'], steps: [0.6, 1.6, 2.8], clear: 1.5, crest: '#a4fbe4', foam: 1.15, obstacles, runup: 3 }); group.add(water.group);

  // --- air
  const chimneys = built.anchors.smoke ?? []; group.add(smoke(chimneys)); const flame: V3 = [LAMP.x, ROCK_Y + FLAME, LAMP.z], beam = new Beam(flame); group.add(beam.group);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffcf8a', emissiveIntensity: 5 })); bulb.position.set(...flame); bulb.scale.y = 1.35; group.add(bulb);
  const lampGlow = engine.lights.add({ x: flame[0], y: flame[1], z: flame[2], color: '#ffc983', intensity: 60, radius: 15, night: 0.7, priority: 4 });
  // the beam also touches what it passes over: one real spotlight, no shadow, tilted down so it rakes the hill
  const sweep = new THREE.SpotLight('#ffdca8', 0, 70, 0.3, 1, 0.6); sweep.position.set(...flame); sweep.layers.enableAll(); if (!lite) group.add(sweep, sweep.target);
  const perch = (p: V3, yaw: number): { at: V3; yaw: number } => ({ at: p, yaw }); const gulls = new Gulls([perch(tops[0], 0.6), perch(tops[3], -0.4), perch(tops[5], 0.2), perch(built.anchors.perch[0], -0.7), perch([-16.85, 1.38, 21.2], 0.5), perch([P.house.x + 1.6, ground(P.house.x, P.house.z) + 4.75, P.house.z + 0.2], 0.3), perch(tops[1], 1)], lite ? 6 : 11, [[18, 9, 6], [-14, 8, 17], [20, 15, -10], [6, 10, 12]]); group.add(gulls.mesh);

  // --- motion
  const boats = BOATS.map((s) => water.floater(built.nodes[s.name], s)), seal = water.floater(built.nodes.seal, { x: built.nodes.seal.position.x, z: built.nodes.seal.position.z, span: 0.7, tilt: 0.35 }); let hp = 1, hit = 99, tide: 'calm' | 'ebb' | 'bore' = 'calm', blaze = 1, sealUp = false, jump = false;
  const red = new THREE.Color('#ff5a2a'), warm = new THREE.Color('#ffdba0'), tint = new THREE.Color();
  return {
    group, gates, atmosphere: DAYLIGHT, wind: { dir: 235, strength: 0.42, gust: 0.45 },
    weather: [{ kind: 'pollen', amount: (d) => (d < 0.5 ? 0.35 : 0.1) }],
    update(dt, t, day, night) {
      water.update(dt, t); built.update(dt, t, night); gulls.update(dt, t);
      for (const f of boats) f.update(dt);
      // the seal comes up to look at the player, then thinks better of it; the cod jumps because it can
      { const c = (t / 26) % 1, k = smooth(0.1, 0.16, c) * smooth(0.5, 0.45, c); seal.lift = -0.62 * (1 - k) - 0.02; seal.yaw = -0.5 + 0.7 * Math.sin(t * 0.45); seal.update(dt); seal.o.visible = k > 0.01; if (sealUp !== k > 0.5) { sealUp = !sealUp; water.splash(seal.x, seal.z, 0.4, 0.3); } }
      { const o = built.nodes.cod, c = (t % 19) / 0.95, up1 = c < 1; o.visible = up1; if (up1) { const vy = 3.4 * (1 - 2 * c); o.position.set(-18.6 + 1.7 * c, 3.4 * c * (1 - c) - 0.1, 23.2 + 1.1 * c); o.rotation.set(-Math.atan2(vy, 2.02), Math.atan2(1.7, 1.1), 0.5 * c, 'YXZ'); } if (jump !== up1) { jump = up1; water.splash(up1 ? -18.6 : -16.9, up1 ? 23.2 : 24.3, 0.35); } }
      // the light: steady when healthy, reddening and fluttering as it is eaten
      const flutter = hit < 0.9 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 31) * Math.sin(t * 17)) : 1 - (1 - hp) * 0.35 * (0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3)); blaze = damp(blaze, flutter * lerp(0.35, 1, hp), 18, dt); tint.copy(warm).lerp(red, clamp01(0.9 - hp) * 0.8);
      (bulb.material as THREE.MeshStandardMaterial).emissive.copy(tint); (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = (3 + 5 * night) * blaze; lampGlow.intensity = 60 * blaze; lampGlow.color.copy(tint);
      const yaw = P.lighthouse.rot + t * 0.36, k = Math.max(night, 0.22 * smooth(0.1, 0, day), 0.012) * blaze; built.nodes.optic.rotation.y = t * 0.36; beam.color.copy(tint); beam.update(yaw, k);
      // whichever of the two beams points into the picture gets the light
      const s = Math.cos(yaw + 0.75) > 0 ? 1 : -1; sweep.target.position.set(flame[0] + Math.sin(yaw) * s * 26, 1, flame[2] + Math.cos(yaw) * s * 26); sweep.intensity = 60 * night * blaze * clamp01(Math.abs(Math.cos(yaw + 0.75)) * 3); sweep.color.copy(tint);
    },
    // The tide. The bore needs four to five seconds from the open edge to the road, so it is let go early in the warning and lands as the effect begins.
    onMech(_i, phase, progress) {
      const next = phase === 'warn' ? (progress < 0.28 ? 'ebb' : 'bore') : 'calm'; if (next === tide || (phase === 'active' && tide === 'bore')) return; tide = next; const M = def.mechs[0];
      if (next === 'ebb') { water.setLevel(WATER_Y - 0.65, M.warn * 0.26); water.swellScale = 0.3; }                    // the sea holds its breath
      else if (next === 'bore') { water.setLevel(WATER_Y, 1.2); water.surge(1.1, M.warn * 0.72 + M.dur - 0.3); water.swellScale = 1.4; }   // and lets go
      else { water.setLevel(WATER_Y, 1.5); water.swellScale = 1; }
    },
    onLamp(h, age) { hp = h; hit = age; },
    dispose() { water.dispose(); land.dispose(); built.dispose(); beam.dispose(); gulls.dispose(); },
    beauty: [
      { pos: [-16, 6.2, 40.5], look: [4.4, 7.0, -9.5], fov: 35, day: 0.12, aperture: 0.1, focus: 50 },              // the postcard: summer, everything on the table, towers of cloud behind the light
      { pos: [25.6, 1.8, 9.1], look: [22.2, 3.5, -3], fov: 54, day: 0.05, aperture: 0.1, focus: 9 },                 // committee meeting under the light
      { pos: [-13, 5.2, 27.5], look: [-20, 0.9, 17.5], fov: 26, day: 0.62, aperture: 0.7 },                           // nothing biting
    ],
  };
};
