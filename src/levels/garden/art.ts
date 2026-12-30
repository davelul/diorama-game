/** 5 · Moon Garden — the diorama. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createWater } from '@/render/water';
import { plant } from '@/kit/flora';
import { Batch, box, gableRoof, plankBridge } from '@/kit';
import { BRIDGE, COURT_ROCKS, GATE, HOUSE, KOGETSU, WATER_Y, YATSU, ground, yatsuZ } from './land';
import { CHERRIES, layGround } from './ground';
import { DAYLIGHT } from './light';

export const buildArt: ArtBuilder = async (ctx) => {
  const { def, engine } = ctx, group = new THREE.Group(); group.name = 'garden'; const land = layGround(ctx, group);
  const b = new Batch({ seed: 'garden', ground });
  b.at([HOUSE.x, HOUSE.y, HOUSE.z], 0, () => { b.add(box(8.6, 3, 5.8), 'plaster', { at: [0, 1.9, 0] }); gableRoof(b, { at: [0, 3.4, 0], w: 9.6, d: 7.6, rise: 1.6, cover: 'tile', color: '#4b5360' } as never); b.add(box(5.4, 2.4, 4), 'plaster', { at: [0, 5.6, 0] }); });
  b.at([BRIDGE.x, BRIDGE.y, BRIDGE.z], 0, () => plankBridge(b, { len: BRIDGE.len, w: BRIDGE.w, rise: BRIDGE.rise, color: '#b8301f' }));
  for (let i = 0; i < YATSU.n; i++) { const l = (YATSU.x1 - YATSU.x0) / YATSU.n; b.add(box(l + 0.3, 0.1, YATSU.w), 'wood.old', { at: [YATSU.x0 + l * (i + 0.5), YATSU.y - 0.05, yatsuZ(i)] }); }
  b.at([GATE.x, ground(GATE.x, GATE.z), GATE.z], GATE.rot, () => { b.add(box(5.2, 2.4, 0.5), 'plaster', { at: [-5, 1.2, 0] }); b.add(box(4.2, 2.4, 0.5), 'plaster', { at: [4.5, 1.2, 0] }); });
  for (const [x, z, r, h] of COURT_ROCKS) b.add(box(r * 1.6, h, r * 1.3), 'rock', { at: [x, 0.6 + h / 2, z] }); b.add(box(1.6, 1, 1.6), 'gravel', { at: [KOGETSU.x, 1.1, KOGETSU.z] });
  const built = b.build(); group.add(built.group); built.install(engine);
  const S = (x: number, z: number, s = 1, r = 0) => ({ x, y: ground(x, z), z, rot: r, scale: s, nx: 0, ny: 1, nz: 0, r: (x * 7.31 + z * 3.17) % 1 });
  group.add(plant(engine, 'cherry', CHERRIES.map((c) => S(c.x, c.z, c.s, c.rot)), { terrain: land }));
  group.add(plant(engine, 'maple', [S(-14.6, -18.4, 1), S(-4.0, -17.4, 1.05)], { terrain: land }), plant(engine, 'pine', [S(-1, -22, 0.8), S(-11, -23, 0.9), S(4, -22.5, 0.75)], { terrain: land }));
  const water = createWater(engine, { kind: 'pond', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-18.5, -14, -1.5, 29.5], swell: null }); group.add(water.group);
  return { group, atmosphere: DAYLIGHT, wind: { dir: 105, strength: 0.28, gust: 0.4 }, weather: [{ kind: 'petals', amount: (d) => (d < 0.6 ? 0.5 : 0.18) }, { kind: 'fireflies', amount: (d) => (d > 0.6 && d < 0.96 ? 0.5 : 0) }],
    update(dt, t, _d, night) { water.update(dt, t); built.update(dt, t, night); },
    dispose() { water.dispose(); land.dispose(); built.dispose(); } };
};
