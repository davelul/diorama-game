/** 4 · Aurora Fjord — assembly. land.ts shape · ice.ts snow, ice, tide crack · bergs.ts · water.ts · aurora.ts · ship.ts · hamlet.ts · life.ts · air.ts · light.ts the day */
import * as THREE from 'three';
import type { ArtBuilder, LevelDef } from '../types';
import { Batch, setWorldTop, type V3 } from '@/kit';
import { plant } from '@/kit/flora';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m, scatter, type Spot } from '@/kit/terrain';
import { rocks } from '@/kit/rocks';
import { damp, lerp, smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { ICE_BOTTOM, LAMP, SAW, bayD, bed, colliders, fromShip, glacierD, hullD, landD, paths, plots, ridgeD, skerryD, surface } from './land';
import { Curtains, uAur } from './aurora';
import { Fjord, uFloe, uTex } from './ice';
import { brokenIce, icicles } from './bergs';
import { buildWater, ripple, stepRings } from './water';
import { iceTexture, Tracks } from './tex';
import { ship } from './ship';
import { buildings, heap, iceSaw, kicksled, onGround as at, roadside, seaLight, skis, sledge } from './hamlet';
import { bear, cod, dogTeam, fishingHole, seal, snowman, watcher } from './life';
import { Flame, Outburst, vapour } from './air';
import { paperHorizon } from './panel';
import { DAYLIGHT } from './light';

type P2 = [number, number];
/** everything anybody did in this snow */
function tracks(): Tracks {
  const T = new Tracks(), R = new Rng('tracks'); for (const p of paths) T.ribbon(p.pts, 2.4, 0, 1, -2.4);
  for (const p of plots) if (p.kind === 'std') T.mark('disc', p.x, p.z, 1.42, 1.42, 0, 0.05, 0.85);
  const trail = (pts: P2[], half = 0.55): void => { T.ribbon(pts, half, 3, 0, 0.8); T.walk(R, pts, { gauge: 0.2 }); };
  for (const [x, z, r] of [[-1.6, -5.9, 1.75], [-0.5, -6.5, 1.5], [-2.6, -6.7, 1.35], [-1.5, -7.6, 1.3]]) T.mark('disc', x, z, r, r * 0.9, 0, 0.03, 0.6); for (let i = 0; i < 90; i++) { const a = R.next() * 6.28, r = Math.sqrt(R.next()) * 2.4; T.mark('boot', -1.5 + Math.cos(a) * r, -6.1 + Math.sin(a) * r * 0.85, 0.085, 0.17, R.next() * 6.28, 0.04, 0.2); }
  const g = fromShip(1, 8.0); trail([[-26, -13.2], [-25.6, -11.4], [-25, -9.6]]); trail([[-26, -13.2], [-28.2, -9], [-28.2, -4.2], [-27.4, 1.0]]); trail([[-12.4, -14], [-11.8, -12.2], [-11.4, -9.4]]); trail([[-12.4, -14], [-18.6, -14.9], [-24.6, -13.0]], 0.4); trail([g as P2, [10.6, -2.4]], 0.9); trail([[-26.6, 0.8], [-26.2, 2.2], [-24.6, 4.2], [-23.0, 5.2]], 0.45); trail([[-22.6, -9.4], [-22, -7.4], [-21.8, -6.0]], 0.45); trail([[-8.0, 7.6], [-7.2, 9.4], [-7.2, 13.4]], 0.5);
  // ski tracks: long, sure of themselves
  T.ribbon([[30, -3.8], [24, -1.6], [20, -6.4], [15, -8.6], [12, -6.8]], 0.4, 1, 0, 0.5).ribbon([[-30, 21.4], [-24, 23.6], [-14, 24.4], [-4, 24.0], [4, 24.3], [8.4, 22.4]], 0.4, 1, 0, 0.5).ribbon([[-29, -21], [-24, -19.4], [-18.6, -20.4], [-12, -19.6], [-8, -15], [-7.4, -11]], 0.4, 1, 0, 0.5).ribbon([[21, 9.4], [15.6, 11.4], [12.4, 18.6], [6.6, 22.6]], 0.4, 1, 0, 0.5);
  // the sledge came in from the road and stopped; the fisherman left in a hurry
  T.ribbon([[-15.4, 22.0], [-19.8, 20.6], [-24, 14.6]], 0.6, 1, 0, 0.6); T.walk(R, [[-20.2, 22.4], [-22.4, 21.2], [-24.6, 21.7], [-26.0, 20.9]], { stride: 1.02, gauge: 0.12, depth: 0.09 }); T.walk(R, [[-30, 23.6], [-26.4, 24.0], [-22.2, 23.2]], { kind: 'paw', stride: 0.62, gauge: 0.24, size: 3.1, depth: 0.08 });
  // hare, fox, two people who could not agree on the way
  T.walk(R, [[29, 11], [24.4, 11.9], [19.8, 13.2], [15.4, 18.4], [10.2, 20.6], [2, 23.0]], { kind: 'hare', stride: 1.15, gauge: 0.03 }); T.walk(R, [[-29, -4.6], [-23.4, -2.4], [-15.4, -4.8], [-9.6, -10.6], [-6.8, -15.4], [-3, -19]], { kind: 'hare', stride: 1.0, gauge: 0.03 }); T.walk(R, [[-4, 24.8], [1.4, 18.8], [2.6, 13.8], [-0.8, 8.4], [2, 3], [7, -1.6]], { kind: 'paw', stride: 0.36, gauge: 0.06, size: 0.9 }); T.walk(R, [[5, -4.6], [2, -1.2], [-1.4, 5.6], [-7.0, 8.2]], { gauge: 0.12 }); T.walk(R, [[4.6, -4.8], [0.8, -3.2], [-6.4, 1.4], [-8.6, 6.0]], { gauge: 0.12 });
  for (let i = 0; i < 46; i++) { const a = R.next() * 6.28, r = Math.sqrt(R.next()) * 1.3; T.mark('boot', -8.2 + Math.cos(a) * r, 7.6 + Math.sin(a) * r * 0.7, 0.085, 0.17, R.next() * 6.28, 0.05, 0.4); } for (let i = 0; i < 40; i++) { const a = R.next() * 6.28, r = 0.4 + Math.sqrt(R.next()) * 1.6; T.mark('boot', 5.6 + Math.cos(a) * r, -3.9 + Math.sin(a) * r * 0.7, 0.085, 0.17, R.next() * 6.28, 0.05, 0.4); }
  for (let i = 0; i < 70; i++) { const x = R.range(-13, -4), z = R.range(20.9, 23.2); T.mark('paw', x, z, 0.075, 0.075, R.next() * 6.28, 0.04, 0.3); }
  // hollows round everything heavy
  for (const c of colliders) { const r = 'r' in c ? c.r : Math.max(...c.h); if (r > 0.6) T.mark('hollow', c.c[0], c.c[1], r * 0.9, r * 0.9, 0, 0.05, 0.4); } return T;
}
function woods(def: LevelDef, rng: Rng): { big: Spot[]; small: Spot[] } {
  const ok = (x: number, z: number): number => (landD(x, z) > 1.1 && skerryD(x, z) < -3 && glacierD(x, z) < -1.0 && hullD(x, z) < -2.6 ? 1 : 0); const spots = [{ list: colliders.filter((c) => 'h' in c).map((c) => ({ x: c.c[0], z: c.c[1] })) as Spot[], r: 3.3 }];
  const big = scatter({ def, rng: rng.fork('spruce'), count: 30, radius: 1.75, tall: 6, avoid: { road: 1.3, plot: 1.2, edge: 1.2, spots }, cluster: { freq: 0.12, amount: 0.7 }, scale: [0.55, 1.0], mask: (x, z) => ok(x, z) * smooth(-6, -12, z) + ok(x, z) * smooth(-24, -28, x) * 0.7 });
  for (const [x, z, s] of [[3.5, 5.3, 0.42], [-28.4, -20.5, 1.1], [-20.4, -21.6, 1.15], [-9.6, -20.4, 1.05], [-6.6, -18.6, 0.8], [-17.6, -20.2, 0.95]] as [number, number, number][]) big.push({ x, z, y: surface(x, z), rot: rng.next() * 6, scale: s, nx: 0, ny: 1, nz: 0, r: rng.next() });
  const small = scatter({ def, rng: rng.fork('sapling'), count: 34, radius: 0.9, avoid: { road: 0.8, plot: 0.7, edge: 0.7, spots: [...spots.map((q) => ({ ...q, r: 2.4 })), { list: big, r: 1.2 }] }, cluster: { freq: 0.2, amount: 0.75 }, scale: [0.35, 0.95], mask: ok }); return { big, small };
}

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const t0 = performance.now(); const lap = (n: string): void => { if (location.search.includes('shot')) console.log(`[v] aurora ${n} ${(performance.now() - t0).toFixed(0)} ms`); };
  const group = new THREE.Group(); group.name = 'aurora'; setWorldTop('snow', 0.8);
  const tIce = iceTexture(engine), tTracks = tracks().bake(engine); uTex.tIce.value = tIce.texture; uTex.tTracks.value = tTracks.texture; lap('textures');
  const fjord = new Fjord(engine); group.add(fjord.group); lap('fjord'); const bergs = brokenIce(engine); group.add(bergs); lap('bergs');
  // the sea bed, and the rock under the snow that only the cut shows
  const below: LevelDef = { ...def, height: (x, z) => bed(x, z) }, hidden: LevelDef = { ...def, height: (x, z) => { const b = bed(x, z); return landD(x, z) > 0 ? Math.min(b, surface(x, z) - 0.25) : b; } };
  const T = buildTerrain(engine, hidden, { step: 0.8, road: null, plot: null, layers: [{ tex: 'pebbles', tint: '#7f96a0' }, { tex: 'rock', tint: '#8fa2ae', mask: m.patches(0.2, 0.5) }], macro: { a: '#dfe8f0', b: '#b9c9d6', amount: 0.4 } }); group.add(T.group); lap('bed');
  const plinth = buildPlinth(engine, below, { strata: 'snow', wood: 'ebony', metal: 'silver', depth: 1.5 }); group.add(plinth.group); lap('plinth');
  group.add(buildWater(engine)); const sky = new Curtains(engine); group.add(sky.group, paperHorizon());
  // timber, iron, wool
  const b = new Batch({ seed: 'aurora', ground: def.height }); const { drips } = ship(b); const { steam } = buildings(b); iceSaw(b); roadside(b); dogTeam(b);
  b.at(at(-14.9, 22.0, -0.03), 0, () => sledge(b)); b.at(at(-10.6, -13.1), 0.9, () => kicksled(b)); b.at(at(-22.4, -14.3), 0.3, () => skis(b)); b.at(at(-21.9, -14.6), -0.2, () => skis(b, '#6d3f22'));
  b.at(at(2.7, 8.5, -0.06), 0.3, () => seaLight(b)); const seaRed = engine.lights.add({ x: 2.7, y: at(2.7, 8.5)[1] + 2.0, z: 8.5, color: '#ff5a3c', intensity: 0, radius: 6, night: 0.8, flicker: 0, priority: 0.6 });
  const g = fromShip(5.6, 6.4); b.at(at(g[0], g[1], -0.04), 0.25, () => snowman(b)); b.at(at(g[0] - 1.35, g[1] - 0.05, -0.05), Math.PI - 0.25, () => watcher(b, '#35557a', '#c8372b')); b.at(at(g[0] - 2.15, g[1] + 0.35, -0.05), Math.PI - 0.05, () => watcher(b, '#7a3b2c', '#d9a441', { arm: true, tilt: 0.6 }));
  b.at(at(-20.6, 21.6, -0.03), 0.35, () => bear(b)); { const h = [-20.6 + Math.sin(0.35) * 2.2, 21.6 + Math.cos(0.35) * 2.2]; b.at(at(h[0], h[1]), 0.35, () => fishingHole(b)); }
  b.node('seal', [23.9, -0.36, 21.9], -0.5, (q) => seal(q), (o, t) => { const k = smooth(-0.55, 0.1, Math.sin(t * 0.19)); o.position.y = lerp(-1.15, -0.34, k) + 0.025 * Math.sin(t * 1.4); o.rotation.y = -0.5 + 0.9 * Math.sin(t * 0.27); });
  for (const [i, x, y, z, s, c] of [[0, -4, -2.9, 25.0, 1.0, '#7c7f5e'], [1, -1.4, -3.3, 24.4, 0.8, '#6f7550'], [2, 5.2, -2.6, 24.7, 1.15, '#8a865e'], [3, 28.9, -2.8, 4.0, 1.1, '#7c7f5e']] as [number, number, number, number, number, string][]) b.node('cod' + i, [x, y, z], 0, (q) => cod(q, s, c), (o, t) => { if (i === 0) { o.position.set(x + 0.10 * Math.sin(t * 0.5), y + 0.12 * Math.sin(t * 0.33), z + 0.2); o.rotation.y = 0.12 * Math.sin(t * 0.7); } else { const w = 0.10 + 0.02 * i, a = t * w + i * 2.1, r = i === 3 ? 0.5 : 3.6; if (i === 3) { o.position.set(x + 0.2 * Math.sin(a), y + 0.2 * Math.sin(a * 1.7), z + 4.5 * Math.sin(a)); o.rotation.y = Math.cos(a) > 0 ? 0.12 * Math.sin(t * 5) : Math.PI + 0.12 * Math.sin(t * 5); } else { o.position.set(x + r * Math.sin(a), y + 0.25 * Math.sin(a * 2.1), z + 0.5 * Math.cos(a)); o.rotation.y = Math.atan2(r * Math.cos(a), -0.5 * Math.sin(a)) + 0.12 * Math.sin(t * 6 + i); } } });
  for (const [x, z, r, h] of [[-23.4, -17.6, 1.4, 0.8], [-10.6, -17.4, 1.2, 0.7], [-28.6, 2.0, 0.9, 0.5], [-16.1, -17.9, 1.0, 0.6]] as const) heap(b, at(x, z, -0.05), r, r * 0.8, h, 0.4, x); lap('parts');
  icicles(b, drips.filter((_, i) => i % 2 === 0)); const built = b.build(); group.add(built.group); built.install(engine); lap(`batch ${(built.tris / 1000).toFixed(0)}k`);
  const w = woods(def, rng); group.add(plant(engine, 'spruce', w.big, { snow: 0.5, seed: 'aurora' }), plant(engine, 'sapling', w.small, { snow: 0.55 })); lap('woods');
  const stones: Spot[] = scatter({ def, rng: rng.fork('rock'), count: 11, radius: 1.6, avoid: { road: 0.9, plot: 0.7, spots: [{ list: w.big, r: 1.0 }] }, scale: [0.6, 1.5], mask: (x, z) => (((z < -9.5 && x < 2) || x < -27) && skerryD(x, z) < -2 && landD(x, z) > -0.4 && landD(x, z) < 2.2 && glacierD(x, z) < -0.5 && hullD(x, z) < -1.5 && !colliders.some((c) => Math.hypot(c.c[0] - x, c.c[1] - z) < 3.4) ? 1 : 0) }); for (const s of stones) Object.assign(s, { sy: 0.55, y: (s.y ?? 0) - 0.05 }); group.add(rocks(engine, 'boulder', stones, { top: 'snow', topAmount: 1, tint: '#8f98a6' })); lap('rocks');
  // air
  const L = def.lamp, smoke = (built.anchors.smoke ?? []) as V3[]; group.add(vapour([...smoke.map((p): [number, number, number, number, number, number] => [...p, 0.20, 5.2, 0.12]), ...steam.map((p): [number, number, number, number, number, number] => [...p, 0.30, 2.4, 0.25]), ...((built.anchors.tentsmoke ?? []) as V3[]).map((p): [number, number, number, number, number, number] => [...p, 0.10, 2.6, 0.2])]));
  const flame = new Flame([L.x, L.y, L.z]), burst = new Outburst(); group.add(flame.mesh, burst.group); const lampLight = engine.lights.add({ x: L.x, y: L.y + 0.1, z: L.z, color: '#ffb257', intensity: 17, radius: 11, night: 0.55, flicker: 0.07, priority: 5 });
  const green = engine.lights.add({ x: -6, y: 11, z: -4, color: '#48ffa0', intensity: 0, radius: 21, night: 1, flicker: 0, priority: 1.3 }), violet = engine.lights.add({ x: 15, y: 13, z: -12, color: '#8a6bff', intensity: 0, radius: 23, night: 1, flicker: 0, priority: 1.1 }); lap('ready');
  let flare = 0, sawing = 0, sawV = 0, last = 'idle'; const saw = built.nodes.saw, saw0 = saw.position.y;
  return {
    group, atmosphere: DAYLIGHT, weather: [{ kind: 'snow', amount: (d) => 0.07 + 0.08 * smooth(0.3, 0.6, d) - 0.04 * smooth(0.75, 0.9, d) }], wind: { dir: 20, strength: 0.25, gust: 0.4 },
    update(dt, t, day, night) {
      fjord.update(dt, t); stepRings(dt); built.update(dt, t, night); flame.update(dt); burst.update(dt); flare = Math.max(0, flare - dt * 0.3);
      const a = smooth(0.32, 0.62, day) * (0.92 + 0.08 * Math.sin(t * 0.11)) * lerp(0.4, 1, night); uAur.value.set(a, 2.3 * (1 + flare), 0.44 * (1 + flare * 0.6), 1.0); green.pos.x = -4 + 12 * Math.sin(t * 0.043); green.intensity = 13 * a * (1 + flare); violet.pos.x = 9 + 10 * Math.sin(t * 0.031 + 2); violet.intensity = 13 * a;
      lampLight.intensity = 17 * (0.35 + 0.65 * flame.level); sawV = damp(sawV, sawing, 6, dt); saw.position.y = saw0 + sawV * 0.34 * Math.sin(t * 13); { const f = (t * 0.25) % 1; seaRed.intensity = 9 * (smooth(0, 0.05, f) * smooth(0.22, 0.14, f) + smooth(0.30, 0.35, f) * smooth(0.52, 0.44, f)); } if (Math.random() < dt * 0.12) ripple(23.9 + Math.sin(t), 21.9 + Math.cos(t * 1.3), 0.5);
    },
    onMech(_i, phase, p) { if (phase === 'active' && last !== 'active') { flare = 1; burst.fire(); ripple(17.5, 12.2, 2); ripple(20, 14.6, 2); } sawing = phase === 'warn' ? 1 : 0; last = phase; fjord.mech(phase, p); },
    onLamp(hp, hit) { flame.set(hp, hit); },
    dispose() { setWorldTop('none'); fjord.dispose(); sky.dispose(); bergs.geometry.dispose(); built.dispose(); tIce.dispose(); tTracks.dispose(); plinth.dispose(); uFloe.value.set(0, 0, 0, 0); uAur.value.set(0, 0, 0, 0); },
    beauty: [{ pos: [-15, 5.4, 23], look: [3.5, 5.6, -8], fov: 44, day: 0.8, aperture: 0.12 }, { pos: [25, 3.0, 30], look: [3, 3.0, -4], fov: 36, day: 0.7, aperture: 0.14 }, { pos: [-5.6, 2.3, 9.5], look: [3.2, 5.2, -10], fov: 46, day: 0.16, aperture: 0.14 }],
  };
};
export const unusedRefs = { ICE_BOTTOM, LAMP, SAW, bayD, ridgeD };
