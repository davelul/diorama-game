/**
 * Frost Fells: a plain of snow in the sky. land.ts where things stand · light.ts the night · snow.ts snow and the frozen lake · ice.ts the glacier · giant.ts who lies under it · camp.ts what people built · wild.ts stones, sticks, reindeer, the frozen fall · air.ts the giant's breath.
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, setWorldTop, type Built, type V3 } from '@/kit';
import { plant } from '@/kit/flora';
import { rocks } from '@/kit/rocks';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m, type Spot } from '@/kit/terrain';
import type { LevelDef } from '@/levels/types';
import { Tracks, iceTexture } from '@/levels/aurora/tex';
import { vapour } from '@/levels/aurora/air';
import { Curtains, uAur } from '@/levels/aurora/aurora';
import { Path } from '@/sim/path';
import { Rng } from '@/core/rng';
import { damp, smooth } from '@/core/math';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { Gems, Passer, stand } from '../kit/isle';
import { BIRCHES, BOUNDS, CABIN, CAIRNS, CAMPFIRE, COLLIDERS, HALF, ICE_Y, lakeD, LAVVOS, ROCKS, HERD, SIGN, SNOWHOLE, SPRING, SPRING_Y, SUMMIT, TRAILS, VARDE, bare, glacier, ground, heath, height, lichen, thin, sheetIce, BARE, BOATHOUSE, FENCES } from './land';
import { Lake, paintSnow, pools, uFells } from './snow';
import { buildGlacier, caveAt, iceTop } from './ice';
import { YAW, cousin, giant, ofGiant, sleeper } from './giant';
import { boathouse, cabin, camp, roundup, signpost, snowhole } from './camp';
import { SPILL, birchLamps, icefall, middle, reindeer, summit, whale } from './wild';
import { Squall } from './air';
import { NIGHT } from './light';

type P2 = [number, number];
/** everything anybody did in this snow: the staked routes, a few long ski tracks, one hare */
function tracks(): Tracks {
  const T = new Tracks(), R = new Rng('fells-tracks');
  TRAILS.forEach((t, i) => T.ribbon(t, i < 3 ? 0.66 : 0.5, 3, 0, 1.4));
  { const P = new Path(HERD, 1), n = Math.floor(P.length * 7); for (let i = 0; i < n; i++) { const s = R.next() * P.length, o = (R.next() + R.next() - 1) * 2.1, c = P.at(s, o); T.mark('paw', c.x, c.z, 0.15, 0.17, Math.atan2(c.tx, c.tz) + R.range(-0.3, 0.3), 0.085, 0.35); } T.ribbon(HERD, 1.5, 3, 4, 5); }
  for (const [x, z, r, n] of [[VARDE.x, VARDE.z, 2.6, 15], [CAMPFIRE.x, CAMPFIRE.z, 2.5, 20], [CABIN.x - 1.4, CABIN.z + 4.6, 1.9, 12]]) for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * (0.5 + 0.5 * R.next()); T.mark('boot', x + Math.sin(a) * q, z + Math.cos(a) * q, 0.17, 0.32, a + R.range(0.8, 2), 0.09, 0.4); }
  for (const [x, z, yaw, k] of LAVVOS) { T.ribbon([[x + Math.sin(yaw) * 2.4 * k, z + Math.cos(yaw) * 2.4 * k], [CAMPFIRE.x + Math.sign(x - CAMPFIRE.x) * 2.2, CAMPFIRE.z + Math.sign(z - CAMPFIRE.z) * 1.6]], 0.7, 3, 0, 0.6); T.mark('hollow', x, z, 2.5 * k, 2.5 * k, 0, 0.05, 0.4); }
  const ski = (p: P2[]): void => { T.ribbon(p, 0.75, 1, 0, 0.8); };
  ski([[41, -1.6], [33, -8], [24, -13.4], [15, -21], [8, -30], [5.4, -38]]); ski([[-32, -36], [-22, -41], [-10, -46.4], [-1.6, -44]]); ski([[-30, 24], [-27, 12], [-29.4, -1], [-26.4, -9.4], [-31, -24]]); ski([[46, 18], [38, 23.4], [30, 27], [16, 27.2], [7.6, 30]]); ski([[-9.6, 41], [-21, 41.6], [-30, 45], [-41, 47.6]]);
  T.walk(R, [[53, -36], [44, -26], [34, -21], [27, -20.6], [18.4, -27], [9, -26.4], [-3, -27.6], [-14, -25], [-21, -31]], { kind: 'hare', stride: 2.1, gauge: 0.05, size: 2.3, depth: 0.1 }); T.walk(R, [[-51, -26], [-43, -14], [-47, -5]], { stride: 1.2, gauge: 0.2, size: 1.7, depth: 0.09 }); T.walk(R, [[-33, 5], [-25, 11.6], [-14, 10], [-7, 15.4], [-12, 24], [-13, 36]], { stride: 1.25, gauge: 0.2, size: 1.7, depth: 0.09 });
  for (const c of COLLIDERS) { const r = 'r' in c ? c.r : Math.min(2.6, Math.max(...c.h)); if (r > 0.5 && glacier(c.c[0], c.c[1])[0] > 0) T.mark('hollow', c.c[0], c.c[1], r * 0.95, r * 0.95, 0, 0.05, 0.35); } return T;
}
const spot = ([x, z, k, r]: readonly number[], i: number): Spot => ({ x, z, y: height(x, z) - 0.05, rot: r ?? i * 2.4, scale: k, nx: 0, ny: 1, nz: 0, r: (i * 0.618) % 1 });

export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const T0 = performance.now(), took: string[] = [], lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); }, low = engine.quality.name === 'low';
  const group = new THREE.Group(); group.name = 'fells'; setWorldTop('snow', 0.8);
  const tIce = iceTexture(engine), tTracks = tracks().bake(engine, BOUNDS); uFells.tIce.value = tIce.texture; uFells.tTracks.value = tTracks.texture; lap('textures');
  const land = buildTerrain(engine, def, { ground, step: low ? 0.5 : undefined, ledge: null, road: null, plot: null, layers: [{ tex: 'snow', color: '#dfe9fa' }, { tex: 'rock', color: '#7d83a8', mask: m.onSlope(1.15, 1.35) }, { tex: 'snow', color: '#a09cbc', mask: (x, z) => (thin(x, z) > 0 ? 1 : 0) }, { tex: 'dryGrass', color: '#77607a', mask: (x, z) => (heath(x, z) ? 1 : 0) }, { tex: 'dryGrass', color: '#a69c88', mask: (x, z) => (lichen(x, z) > 0 ? 1 : 0) }, { tex: 'ice', color: '#6fb6d6', mask: (x, z) => (sheetIce(x, z) > 0 ? 1 : 0) }, { tex: 'pebbles', color: '#54708f', mask: (x, z) => (height(x, z) - ground(x, z) > 0.35 ? 1 : 0) }], macro: { a: '#ffffff', b: '#ffffff', amount: 0 } });
  paintSnow(land); group.add(land.group); lap('ground');
  const lake = new Lake(engine); group.add(lake.group); const glacierMesh = buildGlacier(low); group.add(glacierMesh); lap('ice');
  const bottom: LevelDef = { ...def, height: ground }, plinth = buildPlinth(engine, bottom, { strata: 'snow', island: { base: -5.5,
    look: 'snow', crystal: 'frost', trees: ['#7c9ccc', '#eaf4ff'], turf: ['#c8d8f2', '#ffffff'], bloom: '#9ad8ff', falls: false, grown: (x, z) => (lakeD(x, z) > -1 ? 0 : 1),
    outcrops: [{ x: SPILL[0] - 5, z: 60, w: 13, out: 5.4, drop: -0.6, crystal: 3.4, lean: 1 }, { x: SPILL[1] + 6, z: 60, w: 10, out: 4.4, drop: 0.2, lean: -1 }, { x: -14, z: 60, w: 9, out: 3.2, drop: 0.5 }, { x: -38, z: 60, w: 15, out: 6.2, drop: 0.3, spire: 6, lean: -1 }, { x: 60, z: 30, w: 12, out: 5, drop: 0.5, lean: 1, spire: 5 }, { x: 60, z: 6, w: 8, out: 2.8, drop: 0.8 }, { x: 60, z: -14, w: 12, out: 4.6, drop: 0.4, crystal: 3, lean: -1 }, { x: 36, z: -60, w: 14, out: 5.4, drop: 3, spire: 8, turf: false }, { x: 8, z: -60, w: 12, out: 4.8, drop: 0.6, spire: 7, lean: 1 }, { x: -20, z: -60, w: 15, out: 6.4, drop: 0.3, crystal: 4, lean: -1 }, { x: -46, z: -60, w: 9, out: 3.4, drop: 0.5, spire: 4.6 }, { x: -60, z: -38, w: 12, out: 5, drop: 0.5, lean: 1, crystal: 2.6 }, { x: -60, z: -10, w: 14, out: 6, drop: 0.4, spire: 5.4, lean: -1 }, { x: -60, z: 18, w: 9, out: 3.2, drop: 0.7 }],
    peaks: [{ x: -12, z: 2, h: 40, r: 30 }, { x: 24, z: 12, h: 25, r: 20 }, { x: 34, z: -26, h: 19, r: 15 }, { x: -40, z: -26, h: 17, r: 13 }],
    islets: [{ x: HALF + 12, y: -5, z: -34, r: 5.4, crystal: true, chain: true }, { x: -HALF - 11, y: -4, z: 32, r: 4.6, crystal: true, kind: 'bare', chain: true }, { x: 4, y: -13, z: HALF + 13, r: 4.6, kind: 'arch' }, { x: -HALF - 22, y: -14, z: -30, r: 6.4, kind: 'twin', tower: 5, roof: '#5a78d8' }, { x: 40, y: -6, z: -HALF - 15, r: 6.4, tower: 6, roof: '#5a78d8' }, { x: HALF + 22, y: -17, z: 26, r: 5.4, crystal: true }],
    dress: (k) => { for (let i = 0; i < 26; i++) { const x = SPILL[0] + ((i + 0.5) / 26) * (SPILL[1] - SPILL[0]), l = k.rng.range(0.9, 3.2); k.crystals.one([x, ICE_Y - 0.9, HALF + k.rng.range(0.9, 2.2)], [k.rng.range(-0.05, 0.05), -1, k.rng.range(0, 0.1)], l * 0.085 + 0.05, l, 0, 0.7); } stand(k, [-54.2, height(-54, 53.4) - 0.3, 54.0], 3.2); },
  } }); group.add(plinth.group); lap('plinth');
  // the light each place throws on the snow: its own colour, its own shape
  const lit = pools(); lit.pool(VARDE.x, VARDE.z, 5.2, '#6fc4ff', 0.46); lit.pool(CAMPFIRE.x, CAMPFIRE.z, 6.4, '#ff7a2c', 0.62, 9, 0.34); for (const [x, z, yaw, k] of LAVVOS) lit.fan(x + Math.sin(yaw) * 2.2 * k, z + Math.cos(yaw) * 2.2 * k, yaw, 0.8, 4.2, 1.1, '#ff9a3c', 0.6);
  for (const [o, w] of [[0.5, 1.2], [2.1, 1.2]]) lit.pane(CABIN.x + o, CABIN.z + 2.5, 0, w, 3.6, '#ffc860', 0.75); lit.pane(CABIN.x - 3.4, CABIN.z, -Math.PI / 2, 1.2, 3, '#ffc860', 0.6);
  { const [x, , z] = caveAt(0.4, 0); lit.fan(x, z, YAW, 4.6, 12.5, 3.4, '#28d8dc', 0.7); } lit.pool(52, -36, 6, '#6fc4ff', 0.4); lit.pool(-51, 49, 5, '#6fc4ff', 0.5); lit.pool(SUMMIT.x, SUMMIT.z, 7.2, '#dfe8ff', 0.36, 4, 0.72, 0); lit.pool(BOATHOUSE.x + 3.2, BOATHOUSE.z + 0.9, 4.4, '#5fe07a', 0.5);
  for (const [ax, az, bx, bz] of FENCES) for (const [x, z] of [[ax, az], [bx, bz]]) lit.pool(x, z, 1.7, '#c06aff', 0.6); lit.pool(SIGN.x, SIGN.z, 4.0, '#ff6fa0', 0.5, 8, 0.4); lit.fan(SNOWHOLE.x, SNOWHOLE.z + 2, 0, 2.2, 4.6, 0.9, '#ffb04a', 0.6); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lit.pool(SNOWHOLE.x + s * (1.9 + i * 0.7), SNOWHOLE.z + 2.6 + i * 1.3, 0.8, '#ffb04a', 0.6);
  lit.pool(SPRING.x, SPRING.z, 4.2, '#30c8b8', 0.5); for (const [x, z, k] of BIRCHES.slice(0, 4)) lit.pool(x + 0.55 * k, z + 0.75, 2.3, '#ffd84a', 0.55, 6, 0.3); uFells.tPool.value = lit.done().tex; lap('light');
  // what stands on it, in pieces the camera can leave out
  const built: Built[] = [], make = (seed: string, fn: (b: Batch) => void, o: { free?: boolean } = {}): Built => { const b = new Batch({ seed, ground: o.free ? null : height }); fn(b); const q = b.build(); q.group.name = seed; built.push(q); group.add(q.group); q.install(engine); lap(`${seed} ${(q.tris / 1000).toFixed(0)}k`); return q; };
  make('middle', middle); const tents = make('camp', camp), hut = make('cabin', (b) => { cabin(b); signpost(b); }); make('shore', boathouse); make('fence', roundup); make('deer', reindeer); make('snowhole', snowhole); make('summit', (b) => { summit(b); }); const asleep = make('troll', (b) => { cousin(b); birchLamps(b); }); make('giant', sleeper); make('icefall', icefall, { free: true });
  // the old light: on the great cairn and on every small one that shows the way, and where the ice has let it through
  const gems = new Gems('fells', 'frost'), top = (x: number, z: number, h: number): V3 => [x, height(x, z) + h, z]; gems.grow(top(VARDE.x, VARDE.z, 2.42), 1.9, { r: 0.34, n: 6, spread: 0.5, light: 1 }); gems.grow(top(SUMMIT.x, SUMMIT.z, 3.25), 1.5, { r: 0.26, n: 5, light: 0.9 }); CAIRNS.forEach(([x, z, k]) => gems.grow(top(x, z, 1.24 * k), 0.62 * k, { r: 0.13, n: 3, light: 0.5 }));
  for (const [x, z, h] of [[52, -40, 5], [46.4, -47.6, 3.4], [29.5, -50.5, 3.0]]) { const y = iceTop(glacierMesh, x, z); gems.grow([x, y, z], h, { dir: [-0.25, 1, 0.35], n: 7 }); } gems.grow(top(-52, 50, 0), 5, { dir: [0.16, 1, 0.1], r: 0.7, n: 7, spread: 0.36 }); gems.grow(top(-50.2, 51.4, 0), 2.6, { dir: [0.30, 1, 0.22], n: 5, r: 0.44, spread: 0.36, light: 0.4 });
  { const [x, y, z] = ofGiant(0, 1.8, -2.2); gems.halo(x, y, z, 5.4, 0.8, '#54e8ee'); for (const s of [-1, 1]) { const e = ofGiant(s * 2.45, 6.9, 0.2); gems.halo(e[0], e[1], e[2], 1.7, 0.8, '#a8fbff'); } } group.add(gems.build()); lap('gems');
  const pass = low ? null : new Passer(make('whale', whale, { free: true }).group, { rx: HALF + 27, rz: HALF + 25, y: -9, lift: 2.4, every: 210, from: 0.06 });
  group.add(plant(engine, 'fellBirch', BIRCHES.map((p, i) => spot([p[0], p[1], p[2]], i)), { terrain: land, snow: 0.35, seed: 'fells' }), rocks(engine, 'boulder', ROCKS.map(spot), { top: 'snow', topAmount: 1, tint: '#8f94bc', terrain: land }));
  { const R = new Rng('tufts'), T: Spot[] = [], S: Spot[] = []; for (const [cx, cz, a, b, t] of BARE) for (let i = 0; i < 13; i++) { const u = R.range(-0.85, 0.85) * a, v = R.range(-0.85, 0.85) * b, x = cx + u * Math.cos(t) - v * Math.sin(t), z = cz + u * Math.sin(t) + v * Math.cos(t); if (bare(x, z) < 0.12 || Math.abs(x) > 54 || Math.abs(z) > 54) continue; (i % 4 ? T : S).push({ ...spot([x, z, i % 4 ? R.range(0.8, 1.5) : R.range(0.3, 0.6), R.range(0, 6)], i) }); }
    group.add(plant(engine, 'dryTuft', T, { terrain: land, leaf: '#8a5a62', leaf2: '#c08a68', snow: 0.2, seed: 'heath' }), rocks(engine, 'stone', S, { top: 'snow', topAmount: 0.7, tint: '#8f94bc', terrain: land })); } lap('plants');
  const smoke = [...(tents.anchors.smoke ?? [])] as V3[], chim = (hut.anchors.smoke ?? []) as V3[]; group.add(vapour([...smoke.map((p): [number, number, number, number, number, number] => [...p, 0.24, 4.2, 0.25]), ...chim.map((p): [number, number, number, number, number, number] => [...p, 0.26, 4.6, 0.2]), [SPRING.x - 0.5, SPRING_Y, SPRING.z - 0.3, 0.42, 2.4, 0.1], [SPRING.x + 0.7, SPRING_Y, SPRING.z + 0.4, 0.36, 2.0, 0.1], ...((asleep.anchors.snore ?? []) as V3[]).map((p): [number, number, number, number, number, number] => [...p, 0.20, 1.6, 0.3])]));
  // the sky far behind everything: only for those who lift their eyes
  const sky = new Curtains(engine), vault = new THREE.Group(); sky.group.scale.setScalar(2.3); sky.group.position.set(0, -6, -58); vault.add(sky.group); vault.userData.noFit = true; group.add(vault);
  const squall = new Squall(low), breath = new Squall(low, true); group.add(squall.mesh, breath.mesh); let awake = 0; const seen = new InView(), dusk = new Dusk(engine, { light: 0.58, shade: 0.52, wash: 0.5, from: [0.05, 0.25], to: [0.82, 0.95] });
  // snow, lake and glacier darken by themselves (snow.ts); the rest of the scenery follows here
  group.traverse((o) => { const q = (o as THREE.Mesh).material as THREE.Material | undefined; if (q && q !== land.mesh.material && q !== glacierMesh.material && !(q as THREE.ShaderMaterial).isShaderMaterial && !lake.group.getObjectById(o.id)) dusk.add(o); }); land.settle(group); cutGround(land); seen.add(group); lap('all'); console.info('[v] fells', took.join(' · '));
  const wind = { dir: 90, strength: 0.32, gust: 0.5 }; let blow = 0;
  return {
    group, atmosphere: NIGHT, weather: [{ kind: 'snow', amount: (d) => 0.05 + 0.05 * smooth(0.2, 0.5, d) }], wind,
    onEvent(e) {
      if (e.e === 'arena' && e.what === 'gust') { squall.blow(e); awake = Math.max(awake, 1.5); }
      // he breathes out, and a moment later it is everywhere
      if (e.e === 'tell' && e.id <= -9) { const [x, , z] = ofGiant(0, 0, 0); breath.blow({ x, z, r: 3.4, dur: (e.dur ?? 2.2) + 0.8, dir: YAW, len: 30 }); awake = (e.dur ?? 2.2) + 1.5; }
    },
    update(dt, t, day, night) {
      lake.update(t); for (const b of built) b.update(dt, t, night); blow = damp(blow, squall.update(dt), 3, dt); breath.update(dt); awake -= dt; giant.wake = damp(giant.wake, awake > 0 ? 1 : 0, awake > 0 ? 4 : 0.8, dt); pass?.update(t);
      const a = smooth(0.16, 0.4, day) * smooth(0.97, 0.82, day) * (0.9 + 0.1 * Math.sin(t * 0.11)); uFells.uAur.value.set(a, 1 + 0.25 * Math.sin(t * 0.07), 0, 0); uAur.value.set(a, 1.7, 0.3, 0); sky.group.visible = a > 0.002; dusk.update(day); seen.update(engine);
    },
    dispose() { setWorldTop('none'); dusk.dispose(); lake.dispose(); sky.dispose(); uAur.value.set(0, 0, 0, 0); lit.dispose(); squall.dispose(); breath.dispose(); gems.dispose(); giant.wake = 0; glacierMesh.geometry.dispose(); for (const b of built) b.dispose(); land.dispose(); plinth.dispose(); tIce.dispose(); tTracks.dispose(); uFells.uAur.value.set(0, 1, 0, 0); },
    beauty: [{ pos: [16, 9, 34], look: [-12, 1.5, -20], fov: 42, day: 0.42, aperture: 0.04 }, { pos: [30, 4, 16], look: [43, 2, -6], fov: 40, day: 0.3, aperture: 0.05 }, { pos: [-24, 5, -16], look: [-40, 1.8, -37], fov: 42, day: 0.5, aperture: 0.06 }, { pos: [14, 7, -12], look: [33, 4.5, -38], fov: 46, day: 0.45, aperture: 0.03 }],
  };
};
