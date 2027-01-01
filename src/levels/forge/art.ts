/** 9 · Ember Mountain — the island. Each craft has its own file; this one puts them together, lights them and keeps them moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { buildTerrain, along, mask as m, scatter, type Spot } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { dressRoad } from './road';
import { Motes, createLava, createWaterfall } from '@/render/water';
import { Hearth } from '@/view/hearth';
import { GLOW, bakeGlow } from './glow';
import { ATMOSPHERE, heatAt } from './hours';
import { gates as openGates } from './gates';
import { BOUNDS, LAVA_Y, PLACES as P, bridgeAt, ground, height, inside, melt, roads, shoreD, wallD } from './land';
import { HEAT, buildColumns, buildCrystals, buildShell, wall, type Druse } from './rock';
import { FALLS, ISLE } from './isle';
import { MOUNTAIN, cone, roots, streams, type Streams } from './volcano';
import { lips } from './lip';
import { breath } from './smoke';
import { blow, molten, script, stir } from './marvels';
import { Runes } from '../temple/runes';
import { buildHammer } from './hammer';
import { buildFurnace } from './furnace';
import { buildWorks } from './works';
import { damp, noise2, smooth } from '@/core/math';
import { DustRing, Sparks } from './fx';
import { Batch } from '@/kit';
import { rocks } from '@/kit/rocks';

/** how hot the river runs, for its lips */
const HOT = { value: 1 };

export const buildArt: ArtBuilder = async ({ def, engine, rng, quality }) => {
  const t0 = performance.now(); const group = new THREE.Group(); group.name = 'forge'; const bin: { dispose(): void }[] = [];
  bin.push(bakeGlow([{ x: -19, y: 4, z: -18.6, a: 8 }, { x: -19, y: 1, z: -18.2, a: 8 }, { x: 14.9, y: 3.7, z: -15.9, a: 15 }, { x: 15, y: 5.8, z: -16.2, a: 4 }, { x: 27.4, y: 2, z: 1.6, a: 2 }]));
  // the shore glows in its joints; from there on the floor is calm blue stone with a few big plates of basalt in it
  const seams = (x: number, z: number): number => { const n = noise2(x * 0.15 + 9.3, z * 0.15 + 2.1), d = shoreD(x, z), r = 0.5 + 1.7 * smooth(0.5, 0.8, n); return 1 - smooth(r - 0.2, r + 0.2, d); };
  const land = buildTerrain(engine, def, {
    ground, ledge: null, macro: { a: '#f8f2ff', b: '#e2daf0', amount: 0.4 },
    road: { tex: 'road', color: '#d0ab86', rut: 0, wobble: 0.16 }, plot: { tex: 'road', color: '#9a92bc' },
    layers: [
      { tex: 'dirt', color: '#5f5985' },
      { tex: 'basalt', color: '#544e7b', scale: 1.7, mask: m.patches(0.05, 0.29, 0.03, 2) },
      { tex: 'sand', color: '#6e6895', mask: m.patches(0.06, 0.26, 0.04, 6) },
      { tex: 'basalt', color: '#453d67', scale: 1.4, mask: (x, z) => { const d = shoreD(x, z) + (noise2(x * 0.45, z * 0.45) - 0.5) * 1.4; return 1 - smooth(1.7, 1.95, d); } },
      { tex: 'basalt', color: '#413755', glow: '#ff6a1c', mask: seams },
      { tex: 'rock', color: '#514b75', mask: (x, z, _h, sl) => Math.max(0, Math.min(1, 1.2 - wallD(x, z)), shoreD(x, z) > 1.4 ? smooth(0.42, 0.8, sl) : 0) },
    ],
  });
  const plinth = buildPlinth(engine, def, { strata: [{ tex: 'gravel', thick: 0.25, tint: '#8a82a8', out: 0.04 }, { tex: 'rock', tint: '#6f6490', thick: 2.2, out: 0.0 }, { tex: 'basalt', scale: 1.1, tint: '#57496e', thick: 1.0, flat: 1, out: 0.08, glow: '#e8541c', bump: 1.0 }], island: ISLE }); molten(plinth.group);
  dressRoad(land.mesh); group.add(land.group, plinth.group); bin.push(land, plinth);
  const lava = createLava(engine, { bounds: BOUNDS, y: LAVA_Y, bed: (x, z) => (melt(x, z) < 0.6 ? Math.min(ground(x, z), LAVA_Y + 0.4 + Math.max(0, melt(x, z)) * 3) : 9), crust: 0.44, speed: 0.14, scale: 0.38, lights: 0, embers: 1 });
  group.add(lava.group); bin.push(lava);
  const fall = createWaterfall(engine, { kind: 'lava', x: -19.6, y: 10.6, z: -20.2, dir: 12, width: 3.0, bottomY: LAVA_Y, speed: 0.8, into: undefined }); group.add(fall.group); bin.push(fall);
  const drip = createWaterfall(engine, { kind: 'lava', x: 28.3, y: 5.4, z: 1.9, dir: 270, width: 0.55, bottomY: LAVA_Y, speed: 0.35 }); group.add(drip.group); bin.push(drip);
  const launder = createLava(engine, { path: [[-27.4, 11.13, -12.4], [-20, 10.75, -12.4], [-14.7, 10.5, -12.4]], width: 0.98, depth: 0.2, crust: 0.35, speed: 0.7, scale: 1.1, lights: 0, embers: 0, shimmer: 0 }); group.add(launder.group); bin.push(launder);
  const pour = createWaterfall(engine, { kind: 'lava', x: -14.6, y: 10.45, z: -12.4, dir: 90, width: 0.9, bottomY: 8.7, speed: 0.7, mist: 0 }); group.add(pour.group); bin.push(pour);
  let melts: Streams | null = null; const shell = buildShell(engine, quality.name === 'low' ? 0.4 : 0.24, (flank) => [cone(), (melts = streams(flank)).tris]); group.add(shell.group); bin.push(shell);
  const root = roots().build(MOUNTAIN, melts!.glows); root.name = 'roots of the mountain'; group.add(root); bin.push(root.geometry, root.material as THREE.Material);
  const lip = lips(engine, FALLS.map((f) => f.lip), HOT), smoke = breath(FALLS.map((f) => f.foot), quality.name === 'low'); group.add(lip.mesh, smoke.mesh); bin.push(lip, smoke);
  const cols = buildColumns(engine, rng); group.add(cols.mesh); bin.push(cols);
  const cry = buildCrystals(shell, [
    { at: [22.6, 1.4, -18.2], n: [0.35, 0.9, -0.3], size: 3.4, count: 12 }, { at: [6.4, 1.0, -20.6], n: [-0.3, 0.9, -0.2], size: 2.6, count: 11 }, { at: [-25.2, 1.6, -15.2], n: [0.3, 0.9, -0.3], size: 2.4, count: 10 }, { at: [27.6, 0.8, 9.6], n: [-0.4, 0.9, -0.2], size: 1.7, count: 9 },
    // three families that broke out of cracks high in the wall, none near the head of the dragon
    ...([[66.2, 10.6, 2.5, 9], [51.6, 8.2, 1.9, 7], [96.0, 4.9, 1.7, 7]] as const).map(([s, y, size, count]): Druse => { const w = wall(s, y); return { at: [w.p[0] - w.n[0] * 0.25, y, w.p[2] - w.n[1] * 0.25], n: [w.n[0], 0.75, w.n[1]], size, count }; }),
  ], rng, quality.name === 'low' ? 0.5 : 1); group.add(cry.mesh); bin.push(cry);
  const gates = openGates(engine, def); group.add(gates.group); bin.push(gates);
  const b = new Batch({ seed: 'forge', ground });
  const mkHammer = buildHammer(b), mkFurnace = buildFurnace(b), mkWorks = buildWorks(b);
  const built = b.build(); group.add(built.group); built.install(engine); bin.push(built);
  const hammer = mkHammer(built, engine), furnace = mkFurnace(built, engine); const works = mkWorks(built, engine); bin.push(hammer, furnace, works);
  const sparks = new Sparks(engine), dust = new DustRing(engine, [P.anvil.x, ground(P.anvil.x, P.anvil.z + 3), P.anvil.z + 1.5], 8.6); group.add(sparks.object, dust.object); bin.push(sparks, dust);
  let pulse = 0; hammer.onHit = (f) => { sparks.burst(P.anvil.x, 3.6, P.anvil.z, f, ground(P.anvil.x, P.anvil.z + 3)); if (f > 0.5) { pulse = 1; dust.go(1); sparks.burst(P.anvil.x, 3.7, P.anvil.z + 0.4, 0.8, ground(P.anvil.x, P.anvil.z + 3)); lava.splash(-1.0, 9.4, 1.5, 1.3); lava.splash(-14.2, -14.8, 1.2, 1); lava.splash(4.4, 17, 0.9, 0.8); } };
  const steam = new Motes(engine, { kind: 'steam', count: 18, from: [P.pivot.x - 1, P.pivot.y - 0.2, P.plane - 1.6], to: [P.pivot.x + 1, P.pivot.y - 0.2, P.plane + 1.6], jitter: 0.3, vel: [0.3, 1.5, 0.5], spread: 0.8, life: 2.6, size: 1.0, opacity: 0.5, color: '#eef0fa' }); group.add(steam.object); bin.push(steam);
  const chute = new Motes(engine, { kind: 'embers', count: 40, from: [-13, 0.8, P.wheelZ], to: [-10.6, 2.4, P.wheelZ], jitter: 0.5, vel: [0.2, -0.6, 0], spread: 0.4, gravity: 3, life: 0.9, size: 0.09 }); group.add(chute.object); bin.push(chute);
  // the mountain breathes out: sparks drift over the floor and up
  const drift = new Motes(engine, { kind: 'embers', count: 60, from: [-15, 0.6, -5], to: [13, 0.4, 11], jitter: 3.2, vel: [0.7, 0.75, -0.35], spread: 0.55, gravity: -0.03, life: 7, size: 0.075 }); group.add(drift.object); bin.push(drift);
  // rubble in the lee of things, a few boulders along the wall
  const rk = { tex: 'basalt', color: '#68628e', terrain: land } as const, avoid = { road: 0.35, plot: 0.35, collider: 0.3 }, dry = (x: number, z: number): number => (shoreD(x, z) > 0.7 && wallD(x, z) > 0.3 ? 1 : 0);
  group.add(rocks(engine, 'boulder', scatter({ def, rng, count: 14, radius: 2.0, avoid: { ...avoid, road: 1.0, plot: 0.9 }, mask: (x, z) => dry(x, z) * (wallD(x, z) < 3.2 ? 1 : 0.12), scale: [0.8, 1.4] }), rk), rocks(engine, 'rubble', scatter({ def, rng, count: 12, radius: 1.4, avoid, mask: dry, cluster: { freq: 0.12, amount: 0.95 }, scale: [0.6, 1.2] }), rk), rocks(engine, 'stone', scatter({ def, rng, count: 34, radius: 0.6, avoid: { ...avoid, road: 0.05 }, mask: dry, cluster: { freq: 0.16, amount: 0.95 }, scale: [0.9, 1.7] }), rk));
  // kerbs: broken column ends set on their side, all the way except over the bridges
  const other = (q: Spot): boolean => noise2(q.x * 0.32 + 3, q.z * 0.32 + 8) > 0.6 && roads.every((r) => r.nearest(q.x, q.z).d > 1.62) && !bridgeAt(q.x, q.z, 0.7) && shoreD(q.x, q.z) > 0.6 && wallD(q.x, q.z) > 0.8 && !inside(q.x, q.z, 0, 0.8) && !inside(q.x, q.z, 1, 0.8);
  group.add(rocks(engine, 'stone', along(def, rng, { every: 0.8, jitter: 0.25, off: [0.2, 0.4], scale: [1.4, 2.3], chance: 0.9 }).filter(other), { ...rk, color: '#7d76aa', seed: 'kerb' }));
  // the star between the dragon's jaws, and everything that is written: the wheel round the lever, the signs on the stones, and the ring of the blow (only there while it is meant)
  const star = Hearth.for(engine, def, ground(P.furnace.x, P.furnace.z + 1.5)), M0 = def.mechs[0], reach = M0.shapes[0] as { x: number; z: number; r: number }, runes = new Runes({ hue: '#ffa04a', cut: '#3c3460' }), ring = blow(reach.x, reach.z, reach.r, height); script(runes); group.add(star.group, runes.build(), ring.mesh); bin.push(star, runes, ring); let due = 0, running = false, after = 0; runes.fill.y = 1;
  const hot = new THREE.Color().setRGB(1, 0.41, 0.13);
  performance.measure('art:forge', { start: t0 });
  return {
    group, gates, atmosphere: ATMOSPHERE, wind: { dir: 20, strength: 0.12, gust: 0.2 },
    onMech(i, phase, p) { // the eyes open, the signs run round the anvil, the fist comes down, and the ring burns out
      if (i !== 0) return; hammer.mech(phase, p); furnace.wake = phase === 'idle' ? 0 : 1; if (phase === 'warn') { ring.fill.value = ring.flame.value = ring.surge.value = 0; after = 1; } else if (phase === 'active' && after === 1) { ring.fill.value = ring.surge.value = ring.flame.value = 1; after = 0.999; stir.k = 1; }
      if (phase !== 'idle' && !running) { running = true; runes.surge.x = 1; } else if (phase === 'idle' && running) { running = false; due = 0; runes.fill.x = 0; }
    },
    onLamp(hp, age) { furnace.lamp(hp, age); star.health(hp, age); },
    update(dt, t, day, night) {
      built.update(dt, t, night); hammer.update(dt, t, heatAt(day)); furnace.update(dt, t, heatAt(day)); star.update(dt); works.update(dt, t, heatAt(day));
      lava.update(dt, t); fall.update(dt, t); drip.update(dt, t); launder.update(dt, t); pour.update(dt, t); steam.amount = hammer.steam; const h = heatAt(day); pulse = Math.max(0, pulse - dt * 0.9); lava.setHeat((HOT.value = 0.74 + 0.42 * h + 0.5 * pulse * pulse), 0.64 - 0.15 * h - 0.14 * pulse);
      due = Math.min(1, due + dt / M0.cd); runes.fill.x += ((running ? 1 : due) - runes.fill.x) * Math.min(1, dt * 6); runes.surge.x = Math.max(0, runes.surge.x - dt * 0.7); stir.k = damp(stir.k, 0, 0.8, dt); HEAT.value = 0.5 + 0.35 * h + 0.25 * night + 0.5 * pulse * pulse; ring.surge.value = Math.max(0, ring.surge.value - dt * 1.1);
      // when the blow has fallen the signs go out again, from the first to the last
      if (after > 0 && after < 1) { after = Math.max(0, after - dt * 0.55); ring.fill.value = after > 0.55 ? 1 : after / 0.55; ring.flame.value = Math.max(0, ring.flame.value - dt * 0.9); } else if (after === 1 && !running) after = ring.fill.value = 0;
      const fl = 1 + 0.05 * Math.sin(t * 1.7) + 0.03 * Math.sin(t * 5.3); GLOW.uForgeK.value.copy(hot).multiplyScalar((6.0 + 4.0 * h) * fl * (1 + 0.8 * pulse * pulse));
    },
    dispose() { for (const b of bin) b.dispose(); },
    beauty: [
      { pos: [6, 8.6, 52], look: [-0.5, -1.0, 0], fov: 38, day: 0.46, aperture: 0.05, focus: 50 },
      { pos: [7.5, 5.2, -5], look: [15.2, 6.2, -18], fov: 44, day: 0.76, aperture: 0.08, focus: 15 },
      { pos: [43, 4.4, 30], look: [2, 3.6, -6], fov: 38, day: 0.3, aperture: 0.05, focus: 48 },
      { pos: [4, 6.5, 9], look: [-3, 6.0, -14], fov: 44, day: 0.55, aperture: 0.06, focus: 20 },
    ],
  };
};
