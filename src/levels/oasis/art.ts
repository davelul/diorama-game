/**
 * 7 · The Oasis — the diorama. Light and shadow do most of the work; everything else is something for them to land on.
 *   land.ts ground, roads, places · light.ts the day and the storm's light · sand.ts dunes, ripples, spindrift · strata.ts/cliff.ts the rock and the carved front
 *   town.ts mud houses, wind towers, dovecote · bazaar.ts/rugs.ts/shade.ts the market and its coloured shade · detail.ts fences, tracks, the masons' yard · garden.ts water and green · life.ts animals · storm.ts
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createWater, Motes } from '@/render/water';
import { U } from '@/render/shared';
import { mask as m, scatter, type Mask } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import type { Patch } from '@/render/patch';
import { Batch, bunting, type Built, type V3 } from '@/kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { BOUNDS, CAMELS, COIN, DOVECOTE, FACADE, HOUSES, LAMP, POOL, STALLS, WATER_Y, WIND_DEG, ground, height, rock } from './land';
import { HOURS, ember, storm as stormLight } from './light';
import { Heat, Spindrift, laySand } from './sand';
import { repatch, shadePatch, type Cloth } from './shade';
import { strataPatch } from './strata';
import { FLOOR, blocks, facade, masons, rockFace } from './cliff';
import { dovecote, houses } from './town';
import { bazaar, brazier, dyer } from './bazaar';
import { Rugs } from './rugs';
import { bedMask, gardenWork, plants, rill, shaduf } from './garden';
import { Doves, Fish, camels, camp, coin, smallFolk } from './life';
import { Sandstorm } from './storm';
import { Tracks, airing, fences, yard } from './detail';
import { gates as raise, towers } from './gates';

const WIND = { strength: 0.62, gust: 0.55 };
export const buildArt: ArtBuilder = ({ def, engine, rng }) => {
  const g = new THREE.Group(), low = engine.quality.name === 'low'; const mark = performance.now(), log: string[] = []; let last = mark; const lap = (n: string): void => { const t = performance.now(); log.push(`${n} ${Math.round(t - last)}`); last = t; };
  // ---- what people built
  // (four batches rather than one: the contact shadows are baked in a grid over each batch, and small grids are quick and fine)
  const cloths: Cloth[] = [], rugs = new Rugs(), own: THREE.Material[] = [], done: Built[] = [], fires: V3[] = [], steams: V3[] = []; let flame: THREE.Object3D | undefined, splash = (_x: number, _z: number): void => {};
  const batch = (seed: string, fill: (b: Batch) => void, patch: () => Patch): void => { const b = new Batch({ seed, ground: height }); fill(b); const r = b.build(); g.add(r.group); r.install(engine); own.push(...repatch(r.group, 'batch:solid', patch())); done.push(r); flame ??= r.nodes.flame; fires.push(...(r.anchors.ember ?? []), ...(r.anchors.fire ?? [])); steams.push(...(r.anchors.steam ?? [])); lap(seed); };
  const fs = Math.sin(FACADE.rot), fc = Math.cos(FACADE.rot), atFront = (x: number, y: number, z: number): V3 => [FACADE.x + x * fc + z * fs, FLOOR + y, FACADE.z - x * fs + z * fc]; let dove!: ReturnType<typeof dovecote>;
  batch('town', (b) => { houses(b); dove = dovecote(b); bazaar(b, cloths, rugs); dyer(b, cloths); airing(b, rugs); for (const [x, z] of [[13.6, 1.3], [3.7, 6.9]]) brazier(b, [x, ground(x, z), z], 0.8); bunting(b, [4.3, 2.35, 1.3], [8.1, 2.3, 1.05], { sag: 0.42, colors: ['#2c3f82', '#e2a23a', '#c4553f', '#f6ecd6', '#2f7f80'], every: 0.3 }); }, () => shadePatch(cloths)); g.add(dove.holes);
  batch('land', (b) => { camels(b, rugs); camp(b, rugs); coin(b); smallFolk(b); gardenWork(b); shaduf(b, (x, z) => splash(x, z)); fences(b); towers(b); }, () => shadePatch(cloths));
  batch('masons', (b) => { masons(b); yard(b); for (const x of [-4.72, 4.72]) brazier(b, atFront(x, 0.12, 0.72), 0.85); b.light(atFront(0, 1.4, -1.0), { color: '#ff9a48', intensity: 9, radius: 6, night: 1, flicker: 0.12 }); b.light(atFront(0, 6.4, 0.9), { color: '#ffb060', intensity: 7, radius: 5, night: 1, flicker: 0.05 }); }, () => shadePatch(cloths));
  const gates = raise(engine, def); g.add(gates.group); lap('gates');
  // ---- the rock
  const chips = scatter({ def, rng: rng.fork('chips'), count: 26, radius: 0.55, avoid: { road: 0.5, plot: 0.5, collider: 0.15 }, mask: (x, z) => smooth(-2.6, -0.9, rock(x, z)) * (rock(x, z) < -0.7 ? 1 : 0), cluster: { freq: 0.3, amount: 0.6 } }).map((p) => ({ x: p.x, z: p.z, s: 0.16 + 0.34 * p.r * p.r }));
  batch('rock', (b) => { rockFace(b); facade(b); blocks(b, chips, rng.fork('chip')); }, () => strataPatch);
  // ---- the ground
  const bazaarFloor: Mask = (x, z) => smooth(9.5, 5.0, Math.hypot((x - 8) * 0.72, z - 3.4)), camp2: Mask = (x, z) => smooth(5.0, 2.5, Math.hypot(x - 21.4, z - 20.1)) * 0.8;
  const sand = laySand(engine, def, cloths, m.any(bazaarFloor, camp2), bedMask), T = sand.terrain; g.add(T.group); lap('sand');
  for (const h of Object.values(HOUSES)) T.shadeBox(h.x, h.z, h.hx, h.hz, h.rot); T.shade(DOVECOTE.x, DOVECOTE.z, DOVECOTE.r + 0.3, 0.7); T.shadeBox(FACADE.x, FACADE.z, FACADE.hw, 1.0, FACADE.rot); for (const q of Object.values(STALLS)) T.shadeBox(q.x, q.z, q.hx * 0.8, q.hz * 0.7, q.rot); for (const c of CAMELS) T.shade(c.x, c.z, 0.9, 0.55); T.shade(COIN.x, COIN.z, 1.1, 0.5);
  g.add(plants(engine, def, rng.fork('green'), T)); lap('plants');
  const plinth = buildPlinth(engine, def, { strata: [{ tex: 'sand', thick: 0.55, color: '#e3b27c', out: 0.02 }, { tex: 'sandstone', thick: 0.9, color: '#dc9a78', flat: 0.8, out: 0.05 }, { tex: 'sandstone', thick: 0.45, color: '#f2dcba', flat: 0.9, out: -0.04 }, { tex: 'sandstone', thick: 0.8, color: '#ab5d4a', flat: 1, out: 0.06 }, { tex: 'sandstone', flat: 1, color: '#dcab7c', out: 0.08 }], wood: 'walnut', metal: 'brass' }); g.add(plinth.group); lap('plinth');
  // ---- water
  const water = createWater(engine, { kind: 'lagoon', bed: ground, waterY: WATER_Y, bounds: BOUNDS, rect: [POOL.x - 10, POOL.z - 10.5, POOL.x + 10, 26], swell: null, edges: { '-x': 'wall', '+x': 'wall', '-z': 'wall', '+z': 'wall' }, tones: ['#b4f4de', '#52dac8', '#1caebc', '#1383a2'], clear: 2.4, ripple: 0.022, caustics: 1.35, foam: 0.15 }); g.add(water.group); splash = (x, z) => water.splash(x, z, 0.3, 1.4); const brook = rill(engine); g.add(brook.group); lap('water');
  // ---- air
  const drift = new Spindrift(), storm = new Sandstorm(engine), tracks = new Tracks(), heat = new Heat(([[17.0, -22.6, 1.0], [24.6, -20.0, 1.2], [23.8, -7.0, 0.8], [-9.0, -2.4, 0.7], [15.4, 24.0, 0.8], [-26.6, 10.6, 0.8], [2.4, -21.4, 0.8]] as const).map(([x, z, h]) => [x, ground(x, z) + h, z])); g.add(drift.mesh, storm.group, tracks.mesh, heat.mesh); const rg = rugs.build(shadePatch(cloths)); g.add(rg.mesh); const roofs: V3[] = [[-0.6, 3.42, 0.0], [1.0, 3.42, -3.2], [2.6, 2.42, -0.2], [9.2, 2.98, -2.5], [11.6, 2.98, -2.6], [-3.6, 5.92, -3.4], [12.4, 3.75, -15.4]];
  const doves = new Doves([...dove.ledges, ...dove.ledges, ...roofs], [LAMP.x, LAMP.y - 0.6, LAMP.z + 1.5], low ? 12 : 22), fish = new Fish(low ? 7 : 14); g.add(doves.mesh, fish.mesh);
  for (const p of steams) g.add(new Motes(engine, { kind: 'steam', count: 9, from: p, jitter: 0.02, vel: [0, 0.55, 0], spread: 0.06, life: 1.9, size: 0.16, opacity: 0.30, color: '#ffffff' }).object); for (const p of fires) g.add(new Motes(engine, { kind: 'embers', count: 9, from: p, jitter: 0.12, vel: [0, 1.0, 0], spread: 0.25, life: 1.5, size: 0.017, color: '#ffb060' }).object);
  const lamp = engine.lights.add({ x: LAMP.x, y: LAMP.y, z: LAMP.z, color: '#ffb35c', intensity: 26, radius: 15, night: 0.62, flicker: 0.06, priority: 6 }), warm = new THREE.Color('#ffb35c'), red = new THREE.Color('#ff5a26'); lap('air'); console.info(`[v] oasis built in ${Math.round(performance.now() - mark)} ms: ${log.join(' · ')}`);

  let hp = 1, hit = 99, burn = 1, rung = false;
  return {
    group: g, gates, atmosphere: HOURS, wind: { dir: WIND_DEG, ...WIND },
    update(dt, t, day) {
      storm.update(dt, def.mechs[0]?.dur ?? 8); const k = storm.k; stormLight(engine, k); U.uWind.value.z = lerp(WIND.strength, 1.9, k); U.uWind.value.w = lerp(WIND.gust, 1, k); const night = engine.night;
      sand.glow.value = ember(day, night) * (1 - k); drift.power.value = 0.42 + 0.58 * k; heat.set(smooth(0.05, 0.14, day) * (1 - smooth(0.33, 0.42, day)) * (1 - k)); water.rippleScale = 1 + 2.2 * k; water.update(dt, t); brook.update(dt, t); for (const r of done) r.update(dt, t, night); tracks.power.value = storm.trace; doves.update(dt, t); fish.update(t);
      const flutter = hit < 0.9 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 31) * Math.sin(t * 17)) : 1 - (1 - hp) * 0.4 * (0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3)); burn = damp(burn, flutter * lerp(0.35, 1, hp), 16, dt); lamp.intensity = 26 * burn; lamp.color.copy(warm).lerp(red, clamp01(0.85 - hp) * 0.8);
      if (flame) { const f = lerp(0.45, 1.05, burn); flame.scale.set(f * (1 + 0.05 * Math.sin(t * 11)), f * (1 + 0.09 * Math.sin(t * 8.3) + 0.05 * Math.sin(t * 13.7)), f * (1 + 0.05 * Math.cos(t * 10))); } dove.lit.value.set(lerp(-0.05, 1.05, hp), (0.05 + 0.95 * smooth(0.12, 0.6, night)) * lerp(0.6, 1, burn));
    },
    onMech(_i, phase, progress) { storm.set(phase, progress); if (phase === 'active' && progress < 0.1) doves.alarm = Math.max(doves.alarm, 0.5); },
    onLamp(h, age) { hp = h; hit = age; if (age < 0.3) { if (!rung) doves.alarm = 1; rung = true; } else rung = false; },
    dispose() { storm.dispose(); sand.dispose(); water.dispose(); brook.dispose(); for (const r of done) r.dispose(); tracks.dispose(); dove.dispose(); drift.dispose(); heat.dispose(); rg.dispose(); doves.dispose(); fish.dispose(); for (const q of own) q.dispose(); },
    beauty: [
      { pos: [15, 15, 41], look: [-2.6, 1.7, -3.6], fov: 32, day: 0.42, aperture: 0.1, focus: 40 },
      { pos: [-6.4, 8.6, 31.4], look: [-13.8, 0.4, 12.4], fov: 36, day: 0.2, aperture: 0.09, focus: 20 },
      { pos: [16.2, 3.1, 10.6], look: [7.0, 3.1, -8], fov: 36, day: 0.55, aperture: 0.09, focus: 19 },
    ],
  };
};
