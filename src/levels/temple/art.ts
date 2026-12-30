/**
 * 6 · Drowned Temple — the diorama. land.ts is the plan; this file lays the table and keeps things moving.
 *   stone.ts gathers what was built: carve.ts signs and faces · masonry.ts causeways and daises · temple.ts the temple · sluice.ts the gate and its flood · fig.ts, jungle.ts what grows · life.ts animals, camera, flame · light.ts the day
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createStream, createWater, createWaterfall, type Obstacle } from '@/render/water';
import { buildTerrain, mask as m, type Mask } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { Batch } from '@/kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { COURT, DAISES, FALL_L, FALL_R, GATE, HEADS, LAMP, RESERVOIR, SUNKEN, TEMPLE, WATER_Y, basinD, damLocal, ground, inland, masonry, wet } from './land';
import { chisel } from './carve';
import { CAM, CANOE, build } from './stone';
import { Sluice } from './sluice';
import { jungle } from './jungle';
import { DAYLIGHT } from './light';
import { Flame, Macaws, bubbles, butterflies, fish, rainbow } from './life';

const pause = (): Promise<void> => new Promise((r) => setTimeout(r));

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(); group.name = 'temple'; const laps: string[] = []; let T = performance.now(); const lap = (n: string): void => { const t = performance.now(); laps.push(`${n} ${(t - T).toFixed(0)}`); T = t; };
  // --- ground: dark leaf mould and moss on land, pale coral sand under the lagoon, warm wet rock where it is steep
  const under: Mask = (x, z, h) => smooth(0.05, -0.35, h) * (basinD(x, z) > -0.6 ? 0.3 : 1);
  const land = buildTerrain(engine, def, { ground, road: null, plot: null, layers: [
    { tex: 'jungle', tint: '#a6c79a' },
    { tex: 'moss', tint: '#a9c98a', mask: m.patches(0.075, 0.74, 0.2, 2) },
    { tex: 'rock', tint: '#efe5cb', scale: 1.3, mask: m.any(m.onSlope(0.8, 1.2), (x, z) => smooth(-1.2, 0, basinD(x, z))) },
    { tex: 'mud', tint: '#c8c39a', mask: m.shore(-0.5, 0.22, 0.12) },
    { tex: 'coralSand', tint: '#e2e5da', mask: under },
    { tex: 'pebbles', tint: '#d8d8c0', mask: m.all(m.shore(-0.9, 0.05, 0.2), m.patches(0.24, 0.3, 0.08, 5)) },
  ], macro: { a: '#f7f2d6', b: '#cfe0c4', amount: 0.35 } });
  group.add(land.group, buildPlinth(engine, def, { strata: 'jungle', wood: 'mahogany' }).group); lap('ground'); await pause();

  // --- stone
  const obstacles: Obstacle[] = [], b = new Batch({ seed: 'temple', ground: (x, z) => Math.max(ground(x, z), masonry(x, z) - 0.02) });
  chisel.fine = { low: 0.55, medium: 0.8, high: 1, ultra: 1 }[engine.quality.name] ?? 1; const { solids, lips } = build(b); for (const [x, z, r] of solids) obstacles.push({ x, z, r }); for (const k of HEADS) if (inland(k.x, k.z) < 0) obstacles.push({ x: k.x, z: k.z, r: 0.95 * k.s });
  for (const d of DAISES) land.shade(d.x, d.z, d.r + 2, 0.5); land.shadeBox(TEMPLE.x, TEMPLE.z, 9.6, 7, TEMPLE.rot, 1.2, 0.6); land.shadeBox(GATE.x, GATE.z, 6.5, 1, GATE.yaw, 1, 0.6);
  const built = b.build(); group.add(built.group); built.install(engine); lap('stone'); await pause();
  group.add(jungle(engine, def, land, rng)); lap('jungle'); await pause();

  // --- water: the lagoon, two streams that jump, and the basin behind the dam
  // for the solver the dam is simply a wall: no film of lagoon on its far side or in the gate
  const lagoonBed = (x: number, z: number): number => { const [lx, lz] = damLocal(x, z); return lz < 0.95 && lx > -5.7 && lx < 9 || basinD(x, z) > -1.5 && lz < 1 ? 5 : wet(x, z); };
  const water = createWater(engine, { kind: 'lagoon', density: 0.1, absorb: [0.50, 0.098, 0.040], scatter: [0.02, 0.40, 0.54], ripple: 0.045, caustics: 3, foam: 0.4, foamLife: 2.3, bed: lagoonBed, waterY: WATER_Y, bounds: def.bounds, swell: { dir: 196, amp: 0.05 }, obstacles, runup: 1.6 }); group.add(water.group); (water.caustics.u.uFocus as { value: number }).value = 2.5; group.userData.water = water;
  const gate = new Sluice(engine, built.nodes, water, def.bounds); group.add(gate.group);
  const lip = (f: typeof FALL_L, back: [number, number]): [number, number][] => { const a = (f.dir * Math.PI) / 180; return [back, [f.x - Math.sin(a) * 3.2, f.z - Math.cos(a) * 3.2], [f.x + Math.sin(a) * 0.1, f.z + Math.cos(a) * 0.1]]; };
  const brooks = [createStream(engine, { path: lip(FALL_L, [-22.2, -26]), width: 3.2, bed: ground, depth: 0.32, speed: 1.5, kind: 'lagoon', cut: 'start', fade: { end: 0.25 } }), createStream(engine, { path: lip(FALL_R, [22.0, -26]), width: 2.7, bed: ground, depth: 0.32, speed: 1.4, kind: 'lagoon', cut: 'start', fade: { end: 0.25 } })];
  const falls = [createWaterfall(engine, { x: FALL_L.x, y: FALL_L.y, z: FALL_L.z, dir: FALL_L.dir, width: FALL_L.w, bottomY: RESERVOIR.y, speed: 1.35, flow: 0.92, breakup: 0.85, kind: 'lagoon', into: gate.basin, rate: 0, mist: 1.2 }), createWaterfall(engine, { x: FALL_R.x, y: FALL_R.y, z: FALL_R.z, dir: FALL_R.dir, width: FALL_R.w, bottomY: WATER_Y, speed: 1.3, flow: 0.85, breakup: 0.9, kind: 'lagoon', into: water, rate: 0.2, mist: 1.1 })];
  // thin side veils: water never keeps to one path
  if (engine.quality.name !== 'low') for (const [f, side, w, drop] of [[FALL_L, 2.25, 0.75, 0.55], [FALL_L, -2.0, 0.45, 0.9], [FALL_R, -1.85, 0.6, 0.5]] as const) { const a = (f.dir * Math.PI) / 180; falls.push(createWaterfall(engine, { x: f.x + Math.cos(a) * side + Math.sin(a) * 0.5, z: f.z - Math.sin(a) * side + Math.cos(a) * 0.5, y: f.y - drop, dir: f.dir, width: w, bottomY: f === FALL_L ? RESERVOIR.y : WATER_Y, speed: 0.75, flow: 0.72, breakup: 1, kind: 'lagoon', mist: 0, pool: false })); }
  for (const l of lips) falls.push(createWaterfall(engine, { ...l, width: l.w, bottomY: l.to, speed: 0.6, flow: 0.8, breakup: 0.7, kind: 'lagoon', mist: 0, pool: false }));
  for (const s of [...brooks, ...falls]) group.add(s.group);

  // --- the Lamp and the company it keeps
  const fire: [number, number, number] = [LAMP.x, LAMP.y - 0.42, LAMP.z], flame = new Flame(fire, 0.95), amber = new THREE.Color('#ffa63c'), red = new THREE.Color('#ff3a1c'), tint = new THREE.Color(), white = new THREE.Color('#eaf4ff'); group.add(flame.mesh); const glow = engine.lights.add({ x: LAMP.x, y: LAMP.y + 0.3, z: LAMP.z + 0.5, color: '#ffb45a', intensity: 46, radius: 13, night: 0.55, priority: 4 });
  group.add(rainbow([FALL_L.x + 2.2, 2.6, FALL_L.z + 3.8], 6, 0.2)); const birds = new Macaws([{ at: [4.6, 13.2, -20.6], yaw: 0.6 }, { at: [3.9, 13.35, -20.5], yaw: 0.2 }, { at: [-13.4, 6.5, -6.0], yaw: 1.1 }], [[2, 15.5, -4]]); group.add(birds.mesh);
  group.add(butterflies([[-14, 1.6, 5.4], [8.6, 1.5, 4.6], [22.6, 2.4, 0.4], [-9, 2.4, -11]], 3)); group.add(fish([{ at: [COURT.x + 0.6, -0.72, COURT.z], r: 2.9, n: 14, color: ['#ffb43c', '#ffd27a', '#ff8a2a'], size: 0.95 }, { at: [6.0, -0.9, 8.6], r: 2.2, n: 9, color: ['#8fd6ff', '#cfeeff'], size: 0.8 }, { at: [2.5, -1.2, 23.2], r: 1.7, n: 12, color: ['#ff9c5a', '#ffd9a0'], size: 0.9 }]));
  group.add(bubbles([SUNKEN.x + 0.35, ground(SUNKEN.x, SUNKEN.z) + 0.75, SUNKEN.z + 0.25], WATER_Y));
  const dayFoam = (water.uniforms.uFoamTint.value as THREE.Color).clone(), biolume = new THREE.Color(0.35, 2.6, 2.3), turquoise = (water.uniforms.uScatter.value as THREE.Vector3).clone(), jade = new THREE.Vector3(0.035, 0.47, 0.36); let hp = 1, hit = 99, blaze = 1, loud = false;
  const boat = built.nodes.canoe, up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), yaw = new THREE.Quaternion().setFromAxisAngle(up, CANOE.yaw);

  // the block's cut sides stand in nobody's light: leave them out of the shadow map
  group.traverse((o) => { if (/^(strata|embeds|feet|nameplate)/.test(o.name)) o.castShadow = false; });
  lap('water'); if (import.meta.env.DEV) console.info(`[v] temple built, ms: ${laps.join(' · ')}`);

  return {
    group, atmosphere: DAYLIGHT, wind: { dir: 30, strength: 0.22, gust: 0.35 }, wetness: 0.12,
    weather: [{ kind: 'pollen', amount: (d) => (d < 0.55 ? 0.4 : 0) }, { kind: 'fireflies', amount: (d) => smooth(0.5, 0.64, d) * smooth(0.99, 0.93, d) * 0.9, color: '#9dffd0' }],
    update(dt, t, day, night) { water.update(dt, t); gate.update(dt, t); for (const s of brooks) s.update(dt, t); for (const f of falls) f.update(dt, t); built.update(dt, t, night); birds.update(dt, t);
      const y = water.heightAt(CANOE.x, CANOE.z); if (y !== null) { water.normalAt(CANOE.x, CANOE.z, n, 1.3); boat.position.y = damp(boat.position.y, y, 5, dt); boat.quaternion.slerp(q.setFromUnitVectors(up, n).multiply(yaw), 1 - Math.exp(-3.5 * dt)); }
      // a low copper sun under a blue sky would turn the lagoon ink blue: lean the water itself towards jade for that hour
      (water.uniforms.uScatter.value as THREE.Vector3).copy(turquoise).lerp(jade, smooth(0.24, 0.4, day) * smooth(0.68, 0.56, day));
      // after dark whatever stirs the lagoon lights it
      (water.uniforms.uFoamTint.value as THREE.Color).copy(dayFoam).lerp(biolume, smooth(0.55, 1, night));
      const flutter = hit < 0.9 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 29) * Math.sin(t * 17)) : 1 - (1 - hp) * 0.4 * (0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3)); blaze = damp(blaze, flutter * lerp(0.42, 1, hp), 16, dt); tint.copy(amber).lerp(red, clamp01((0.8 - hp) * 1.1 + (hit < 0.6 ? 0.35 : 0))); flame.set(blaze * lerp(0.75, 1.15, night), tint, 1 - hp + (hit < 0.6 ? 0.5 : 0)); glow.color.copy(tint); glow.intensity = 46 * blaze * (0.94 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
      // the camera is still set to take a picture of itself being forgotten, every forty seconds
      const snap = t % 41; if (snap > 40.86) engine.lights.flash(CAM.x + 0.2, 2.1, CAM.z - 0.6, white, 260, 26);
      if (gate.roar > 0.3 !== loud) { loud = !loud; if (loud) birds.scare(); }
    },
    onLamp(h, age) { hp = h; hit = age; },
    onMech(_i, phase, p) { gate.onMech(phase, p); },
    dispose() { gate.dispose(); water.dispose(); land.dispose(); built.dispose(); },
    beauty: [
      { pos: [-14, 12.4, 42], look: [-2.3, 6.24, 3.6], fov: 34, day: 0.1, aperture: 0.32 },
      { pos: [-9.2, 1.9, 20.0], look: [-4.6, 1.71, 13.4], fov: 37, day: 0.2, aperture: 0.55 },
      { pos: [-3.5, 4.6, 6.5], look: [-14, 2.8, -7], fov: 34, day: 0.42, aperture: 0.7 },
    ],
  };
};
