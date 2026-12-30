/** 9 · The Forge — the diorama. Each craft has its own file; this one puts them on the table, lights them and keeps them moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { buildTerrain, along, mask as m, scatter, type Spot } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { Motes, createLava, createWaterfall } from '@/render/water';
import { GLOW, bakeGlow } from './glow';
import { ATMOSPHERE, heatAt } from './hours';
import { BOUNDS, CLEFT, LAVA_Y, PLACES as P, bridgeAt, ground, melt, roads, shoreD, wallD } from './land';
import { buildColumns, buildCrystals, buildShell } from './rock';
import { buildHammer } from './hammer';
import { buildFurnace } from './furnace';
import { buildWorks } from './works';
import { noise2, smooth } from '@/core/math';
import { DustRing, Sparks } from './fx';
import { Batch } from '@/kit';
import { rocks } from '@/kit/rocks';
import { plant } from '@/kit/flora';

export const buildArt: ArtBuilder = async ({ def, engine, rng, quality }) => {
  const t0 = performance.now(); const group = new THREE.Group(); group.name = 'forge'; const bin: { dispose(): void }[] = [];
  bin.push(bakeGlow([{ x: -19, y: 4, z: -18.6, a: 8 }, { x: -19, y: 1, z: -18.2, a: 8 }, { x: 14.9, y: 3.7, z: -15.9, a: 15 }, { x: 15, y: 5.8, z: -16.2, a: 4 }, { x: 27.4, y: 2, z: 1.6, a: 2 }]));
  const slabs = m.patches(0.055, 0.40, 0.05, 2);
  // the melt has been at the floor: the shore glows in every joint, and here and there a tongue of it reaches in under the flagstones
  const seams = (x: number, z: number): number => { const n = noise2(x * 0.115 + 9.3, z * 0.115 + 2.1), d = shoreD(x, z), hearth = Math.hypot(x - 11.5, z + 16.2) - 1.2, r = 0.75 + 5.0 * smooth(0.5, 0.76, n) * (1 - smooth(4, 7, x) * smooth(-1, 1, z) * smooth(19, 16, z)); return Math.max(1 - smooth(r - 0.4, r + 0.4, d), 1 - smooth(1.6 * n + 0.2, 1.6 * n + 1.0, hearth)); };
  const land = buildTerrain(engine, def, {
    ground, ledge: null, macro: { a: '#fbf4ec', b: '#dcd4cc', amount: 0.6 },
    road: { tex: 'snow', color: '#decdb3', scale: 1.0, bump: 0.9, rough: 0.3, rut: 0.55, wobble: 0.18 }, plot: { tex: 'road', color: '#8c8580', bump: 0.5 },
    layers: [
      { tex: 'dirt', color: '#7d726a', scale: 1.5, bump: 0.55 },
      { tex: 'basalt', color: '#7a6f68', scale: 1.15, bump: 0.4, mask: (x, z, h, n, p) => 0.6 * slabs(x, z, h, n, p) },
      { tex: 'snow', color: '#b5a491', scale: 1.0, bump: 0.7, rough: 0.3, mask: m.patches(0.065, 0.32, 0.08, 6) },
      { tex: 'dirt', color: '#6b605b', scale: 1.7, bump: 0.35, mask: (x, z) => { const d = shoreD(x, z) + (noise2(x * 0.7, z * 0.7) - 0.5) * 1.6; return d < 3.2 ? 0.85 * (1 - smooth(1.2, 3.2, d)) : 0; } },
      { tex: 'basalt', color: '#4a3f3d', glow: '#ff4a0c', scale: 0.85, mask: seams },
      { tex: 'rock', color: '#5d5654', mask: (x, z, _h, sl) => Math.max(0, Math.min(1, 1.2 - wallD(x, z)), shoreD(x, z) > 1.4 ? smooth(0.42, 0.8, sl) : 0) },
    ],
  });
  const plinth = buildPlinth(engine, def, { strata: [{ tex: 'gravel', thick: 0.25, tint: '#6a626c', out: 0.04 }, { tex: 'rock', tint: '#77727e', thick: 2.2, out: 0.0 }, { tex: 'basalt', scale: 1.1, tint: '#6a6070', thick: 1.0, flat: 1, out: 0.08, glow: '#8a2406', bump: 1.0 }], wood: 'ebony', metal: 'copper', depth: 2.2 });
  group.add(land.group, plinth.group); bin.push(land, plinth);
  const lava = createLava(engine, { bounds: BOUNDS, y: LAVA_Y, bed: (x, z) => (melt(x, z) < 0.6 ? Math.min(ground(x, z), LAVA_Y + 0.4 + Math.max(0, melt(x, z)) * 3) : 9), crust: 0.62, speed: 0.16, scale: 0.55, lights: 0, embers: 1 });
  group.add(lava.group); bin.push(lava);
  const fall = createWaterfall(engine, { kind: 'lava', x: -19.6, y: 9.2, z: -20.2, dir: 12, width: 2.2, bottomY: LAVA_Y, speed: 0.8, into: undefined }); group.add(fall.group); bin.push(fall);
  const drip = createWaterfall(engine, { kind: 'lava', x: 28.3, y: 5.4, z: 1.9, dir: 270, width: 0.55, bottomY: LAVA_Y, speed: 0.35 }); group.add(drip.group); bin.push(drip);
  const launder = createLava(engine, { path: [[-27.4, 11.13, -12.4], [-20, 10.75, -12.4], [-14.7, 10.5, -12.4]], width: 0.98, depth: 0.2, crust: 0.35, speed: 0.7, scale: 1.1, lights: 0, embers: 0, shimmer: 0 }); group.add(launder.group); bin.push(launder);
  const pour = createWaterfall(engine, { kind: 'lava', x: -14.6, y: 10.45, z: -12.4, dir: 90, width: 0.9, bottomY: 8.7, speed: 0.7, mist: 0 }); group.add(pour.group); bin.push(pour);
  const shell = buildShell(engine, quality.name === 'low' ? 0.4 : 0.24); group.add(shell.group); bin.push(shell);
  const cols = buildColumns(engine, rng); group.add(cols.mesh); bin.push(cols);
  const cry = buildCrystals(shell, [
    { at: [22.6, 1.4, -18.2], n: [0.35, 0.9, -0.3], size: 3.4, count: 12 }, { at: [6.4, 1.0, -20.6], n: [-0.3, 0.9, -0.2], size: 2.6, count: 11 }, { at: [-25.2, 1.6, -15.2], n: [0.3, 0.9, -0.3], size: 2.4, count: 10 }, { at: [27.6, 0.8, 9.6], n: [-0.4, 0.9, -0.2], size: 1.7, count: 9 },
  ], rng, quality.name === 'low' ? 0.5 : 1); group.add(cry.mesh); bin.push(cry);
  const b = new Batch({ seed: 'forge', ground });
  const mkHammer = buildHammer(b), mkFurnace = buildFurnace(b), mkWorks = buildWorks(b);
  const built = b.build(); group.add(built.group); built.install(engine); bin.push(built);
  const hammer = mkHammer(built, engine), furnace = mkFurnace(built, engine); const works = mkWorks(built, engine); bin.push(hammer, furnace, works);
  const sparks = new Sparks(engine), dust = new DustRing(engine, [P.anvil.x, ground(P.anvil.x, P.anvil.z + 3), P.anvil.z + 1.5], 8.6); group.add(sparks.object, dust.object); bin.push(sparks, dust);
  let pulse = 0; hammer.onHit = (f) => { sparks.burst(P.anvil.x, 3.6, P.anvil.z, f, ground(P.anvil.x, P.anvil.z + 3)); if (f > 0.5) { pulse = 1; dust.go(1); sparks.burst(P.anvil.x, 3.7, P.anvil.z + 0.4, 0.8, ground(P.anvil.x, P.anvil.z + 3)); lava.splash(-1.0, 9.4, 1.5, 1.3); lava.splash(-14.2, -14.8, 1.2, 1); lava.splash(4.4, 17, 0.9, 0.8); } };
  const steam = new Motes(engine, { kind: 'steam', count: 34, from: [P.pivot.x - 1, P.pivot.y - 0.2, P.plane - 1.6], to: [P.pivot.x + 1, P.pivot.y - 0.2, P.plane + 1.6], jitter: 0.3, vel: [0.3, 1.5, 0.5], spread: 0.8, life: 2.6, size: 1.1, opacity: 0.22, color: '#d9d0d4' }); group.add(steam.object); bin.push(steam);
  const chute = new Motes(engine, { kind: 'embers', count: 40, from: [-13, 0.8, P.wheelZ], to: [-10.6, 2.4, P.wheelZ], jitter: 0.5, vel: [0.2, -0.6, 0], spread: 0.4, gravity: 3, life: 0.9, size: 0.07 }); group.add(chute.object); bin.push(chute);
  // the mountain breathes in: cold air comes over the sill and sinks
  const drift = new Motes(engine, { kind: 'embers', count: 80, from: [-15, 0.6, -5], to: [13, 0.4, 11], jitter: 3.2, vel: [0.7, 0.75, -0.35], spread: 0.55, gravity: -0.03, life: 7, size: 0.05 }); group.add(drift.object); bin.push(drift);
  const cold = new Motes(engine, { kind: 'mist', count: 46, from: [CLEFT.x - 2.6, CLEFT.sill + 0.3, -22.6], to: [CLEFT.x + 2.6, CLEFT.sill + 0.3, -22.6], jitter: 0.5, vel: [0.2, -0.9, 1.5], spread: 0.35, gravity: 0.35, life: 5.5, size: 1.9, opacity: 0.16, color: '#dfe8ff' }); group.add(cold.object); bin.push(cold);
  // rubble in the lee of things, a few boulders along the wall
  const rk = { tex: 'basalt', color: '#5a5463', terrain: land } as const, avoid = { road: 0.35, plot: 0.35, collider: 0.3 }, dry = (x: number, z: number): number => (shoreD(x, z) > 0.7 && wallD(x, z) > 0.3 ? 1 : 0);
  group.add(rocks(engine, 'boulder', scatter({ def, rng, count: 26, radius: 2.0, avoid: { ...avoid, road: 1.0, plot: 0.9 }, mask: (x, z) => dry(x, z) * (wallD(x, z) < 3.2 ? 1 : 0.12), scale: [0.5, 1.15] }), rk), rocks(engine, 'rubble', scatter({ def, rng, count: 44, radius: 1.1, avoid, mask: dry, cluster: { freq: 0.12, amount: 0.95 }, scale: [0.6, 1.2] }), rk), rocks(engine, 'stone', scatter({ def, rng, count: 150, radius: 0.35, avoid: { ...avoid, road: 0.05 }, mask: dry, cluster: { freq: 0.16, amount: 0.95 }, scale: [0.5, 1.2] }), rk));
  // kerbs: broken column ends set on their side, all the way except over the bridges
  const other = (q: Spot): boolean => roads.every((r) => r.nearest(q.x, q.z).d > 1.62) && !bridgeAt(q.x, q.z, 0.7) && shoreD(q.x, q.z) > 0.6 && wallD(q.x, q.z) > 0.8;
  group.add(rocks(engine, 'stone', along(def, rng, { every: 0.62, jitter: 0.25, off: [0.16, 0.30], scale: [0.85, 1.35] }).filter(other), { ...rk, color: '#8f8896', seed: 'kerb', wear: 0.8 }));
  // the mountain has a weather side
  const wood: Spot[] = []; for (const l of shell.ledges) if (rng.next() < 0.16 && l.y > 8.5 && !wood.some((w) => Math.hypot(w.x - l.x, w.z - l.z) < 0.75)) wood.push({ x: l.x, y: l.y - 0.08, z: l.z, rot: rng.next() * 6.28, scale: rng.range(0.16, 0.34), nx: 0, ny: 1, nz: 0, r: rng.next() });
  group.add(plant(engine, 'spruce', wood, { snow: 0.7, lod: 2 }));
  const hot = new THREE.Color().setRGB(1, 0.41, 0.13);
  performance.measure('art:forge', { start: t0 });
  return {
    group, atmosphere: ATMOSPHERE, wind: { dir: 20, strength: 0.12, gust: 0.2 },
    onMech(i, phase, p) { if (i === 0) hammer.mech(phase, p); }, onLamp(hp, age) { furnace.lamp(hp, age); },
    update(dt, t, day, night) {
      built.update(dt, t, night); hammer.update(dt, t, heatAt(day)); furnace.update(dt, t, heatAt(day), day); works.update(dt, t, heatAt(day));
      lava.update(dt, t); fall.update(dt, t); drip.update(dt, t); launder.update(dt, t); pour.update(dt, t); steam.amount = hammer.steam; const h = heatAt(day); pulse = Math.max(0, pulse - dt * 0.9); lava.setHeat(0.74 + 0.42 * h + 0.5 * pulse * pulse, 0.74 - 0.17 * h - 0.14 * pulse);
      const fl = 1 + 0.05 * Math.sin(t * 1.7) + 0.03 * Math.sin(t * 5.3); GLOW.uForgeK.value.copy(hot).multiplyScalar((6.5 + 6.0 * h) * fl * (1 + 0.8 * pulse * pulse));
    },
    dispose() { for (const b of bin) b.dispose(); },
    beauty: [
      { pos: [0.5, 37.5, 62], look: [0, 1.6, -2.5], fov: 34, day: 0.3 },
      { pos: [9.5, 8.5, 13], look: [-3.2, 3.0, -8], fov: 36, day: 0.5, aperture: 0.3 },
      { pos: [10.5, 6.6, -2.5], look: [15.2, 4.7, -19], fov: 32, day: 0.8, aperture: 0.32 },
    ],
  };
};
