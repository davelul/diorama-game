/** 4 · Aurora Fjord — assembly. land.ts shape · ice.ts snow, ice, tide crack · bergs.ts · water.ts · aurora.ts · ship.ts · hamlet.ts · life.ts · air.ts · light.ts the day */
import * as THREE from 'three';
import type { ArtBuilder, LevelDef } from '../types';
import { Batch, setWorldTop, type V3 } from '@/kit';
import { plant } from '@/kit/flora';
import { buildPlinth } from '@/kit/plinth';
import { Edge } from '@/kit/island';
import { landOf } from '@/kit/terrain/field';
import { Hearth } from '@/view/hearth';
import { buildTerrain, mask as m, scatter, type Spot } from '@/kit/terrain';
import { rocks } from '@/kit/rocks';
import { damp, lerp, smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { MOUTH, SAW, WATER_Y, bayD, bed, cleftD, colliders, drawn, fromShip, glacierD, hullD, landD, plots, roads, skerryD, surface } from './land';
import { caves, gates as makeGates } from './gates';
import { Curtains, uAur } from './aurora';
import { Fjord, uFloe, uTex } from './ice';
import { brokenIce, icicles } from './bergs';
import { buildWater, ripple, stepRings } from './water';
import { iceTexture, settle, Tracks } from './tex';
import { ship } from './ship';
import { buildings, heap, onGround as at, roadside, skis, sledge, starMark } from './hamlet';
import { bear, dogTeam, fishingHole, seal, snowman, watcher } from './life';
import { Outburst, vapour } from './air';
import { BAYS, ISLE, grow } from './isle';
import { Narwhals } from './narwhal';
import { RuneRing } from './rune';
import { pieces } from './pieces';
import { COILS, UnderIce, coilY, coils, frostShrine, gong, iceDragon, moonObelisk, skyStones, snowKnight, swing } from './wonders';
import { DAYLIGHT } from './light';

type P2 = [number, number];
/** everything anybody did in this snow: a few long lines that say who lives here, nothing small */
function tracks(): Tracks {
  const T = new Tracks(), R = new Rng('tracks'); for (const q of roads) { const n = Math.ceil((q.length - MOUTH + 0.6) / 2); T.ribbon(Array.from({ length: n + 1 }, (_, i): P2 => { const c = q.at(Math.min(q.length, MOUTH - 0.6 + i * 2)); return [c.x, c.z]; }), 2.4, 0, 1, -2.4); }
  for (const p of plots) if (p.kind === 'std') T.mark('disc', p.x, p.z, 1.42, 1.42, 0, 0.05, 0.34);
  const trail = (pts: P2[], half = 0.6): void => { T.ribbon(pts, half, 3, 0, 0.8); };
  for (const [x, z, r] of [[-1.6, -5.9, 1.9], [-2.6, -6.7, 1.45], [-1.2, -7.4, 1.4]]) T.mark('disc', x, z, r, r * 0.9, 0, 0.03, 0.9);
  const g = fromShip(1, 8.0); trail([[-26.0, -13.2], [-24.6, -11.8], [-20.4, -11.6], [-18.6, -12.0]]); trail([[-26, -13.2], [-28.2, -9], [-28.2, -4.2], [-27.4, 1.0]]); trail([[-12.0, -13.8], [-14.2, -13.0], [-17.4, -12.4]]); trail([g as P2, [10.8, -2.2]], 0.9); trail([[-26.6, 0.8], [-26.2, 2.2], [-25.0, 4.4], [-23.4, 5.8]], 0.5); trail([[-8.0, 7.6], [-7.2, 9.4], [-6.6, 12.6]], 0.55);
  // ski tracks: long, sure of themselves
  T.ribbon([[30, 1.2], [28.0, -1.2], [27.2, -5.4], [26.8, -9.6]], 0.45, 1, 0, 0.5).ribbon([[-30, 21.4], [-24, 23.6], [-14, 24.4], [-4, 24.0], [4, 24.3], [8.4, 22.4]], 0.45, 1, 0, 0.5).ribbon([[-7.4, -10], [-7.6, -14.6], [-10.4, -19.4], [-14.0, -21.6]], 0.45, 1, 0, 0.5).ribbon([[21, 9.4], [15.6, 11.4], [12.4, 18.6], [6.6, 22.6]], 0.45, 1, 0, 0.5);
  // the sledge came in from the road and stopped; the fisherman left in a hurry
  T.ribbon([[-15.4, 22.0], [-19.8, 20.6], [-24, 14.6]], 0.65, 1, 0, 0.6); T.walk(R, [[-20.2, 22.4], [-22.4, 21.2], [-24.6, 21.7], [-26.0, 20.9]], { stride: 1.02, gauge: 0.14, size: 1.5, depth: 0.09 }); T.walk(R, [[-30, 23.6], [-26.4, 24.0], [-22.2, 23.2]], { kind: 'paw', stride: 0.7, gauge: 0.26, size: 3.4, depth: 0.08 });
  // one hare, right across the ice
  T.walk(R, [[29, 9.4], [24.4, 11.9], [19.8, 12.6], [16.8, 17.6], [10.2, 20.6], [2, 23.0]], { kind: 'hare', stride: 1.3, gauge: 0.03, size: 1.35 }); T.walk(R, [[-29, -4.6], [-24.4, -3.0], [-21.0, 0.2]], { kind: 'hare', stride: 1.15, gauge: 0.03, size: 1.3 });
  // hollows round everything heavy
  for (const c of colliders) { const r = 'r' in c ? c.r : Math.max(...c.h); if (r > 0.6) T.mark('hollow', c.c[0], c.c[1], r * 0.9, r * 0.9, 0, 0.05, 0.4); } return T;
}
function woods(def: LevelDef, rng: Rng, rim: (x: number, z: number) => number): { big: Spot[]; small: Spot[] } {
  const ok = (x: number, z: number): number => (rim(x, z) > 1.3 && landD(x, z) > 1.1 && skerryD(x, z) < -3 && glacierD(x, z) < -1.0 && cleftD(x, z) < -0.6 && hullD(x, z) < -2.6 && !(Math.abs(x + 19.2) < 5.2 && z < -15.5) && !(Math.abs(x + 25.6) < 3.4 && z > -16 && z < -6) ? 1 : 0); const spots = [{ list: colliders.filter((c) => 'h' in c).map((c) => ({ x: c.c[0], z: c.c[1] })) as Spot[], r: 3.3 }];
  const big = scatter({ def, rng: rng.fork('spruce'), count: 30, radius: 1.75, tall: 6, avoid: { road: 1.3, plot: 1.2, edge: 1.2, spots }, cluster: { freq: 0.12, amount: 0.7 }, scale: [0.55, 1.0], mask: (x, z) => ok(x, z) * smooth(-6, -12, z) + ok(x, z) * smooth(-24, -28, x) * 0.7 });
  for (const [x, z, s] of [[3.5, 5.3, 0.42], [-28.0, -18.6, 1.1], [-22.9, -20.9, 1.1], [-9.0, -20.6, 1.05], [-7.2, -18.2, 0.8], [-13.6, -21.4, 1.0]] as [number, number, number][]) if (rim(x, z) > 0.8) big.push({ x, z, y: surface(x, z), rot: rng.next() * 6, scale: s, nx: 0, ny: 1, nz: 0, r: rng.next() });
  const small = scatter({ def, rng: rng.fork('sapling'), count: 34, radius: 0.9, avoid: { road: 0.8, plot: 0.7, edge: 0.7, spots: [...spots.map((q) => ({ ...q, r: 2.4 })), { list: big, r: 1.2 }] }, cluster: { freq: 0.2, amount: 0.75 }, scale: [0.35, 0.95], mask: ok }); return { big, small };
}

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const t0 = performance.now(); const lap = (n: string): void => { if (location.search.includes('shot')) console.log(`[v] aurora ${n} ${(performance.now() - t0).toFixed(0)} ms`); };
  const group = new THREE.Group(); group.name = 'aurora'; setWorldTop('snow', 0.8);
  const tIce = iceTexture(engine), tTracks = tracks().bake(engine); uTex.tIce.value = tIce.texture; uTex.tTracks.value = tTracks.texture; lap('textures');
  // the edge of the island, bays and all: everything that is cut is cut along this
  const edge = new Edge(def, landOf(def), BAYS), rim = (x: number, z: number): number => -edge.sd(x, z);
  const fjord = new Fjord(engine, rim); group.add(fjord.group); lap('fjord'); const bergs = brokenIce(rim); group.add(bergs); lap('bergs');
  // the bed of the fjord: what one sees through the open water
  const hidden: LevelDef = { ...def, height: (x, z) => { const b = bed(x, z); return landD(x, z) > 0 ? Math.min(b, drawn(x, z) - 0.25) : b; } };
  const T = buildTerrain(engine, hidden, { contact: false, step: 0.8, road: null, plot: null, layers: [{ tex: 'pebbles', color: '#7f9fd0' }, { tex: 'rock', color: '#94aede', mask: m.patches(0.2, 0.5) }], macro: { a: '#dfe8f0', b: '#b9c9d6', amount: 0.4 } }); group.add(T.group);
  // nobody sees the bed but through the open water: under the ice it ends well inside the edge, or from outside it shows between the stones as a shelf
  T.group.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined, q = g?.index, P = g?.attributes.position; if (!g || !q || !P) return; const out: number[] = [], seen = (i: number): boolean => { const x = P.getX(i), z = P.getZ(i); return rim(x, z) > 2.6 || bayD(x, z) > -0.8; }; for (let i = 0; i < q.count; i += 3) { const a = q.getX(i), b = q.getX(i + 1), c = q.getX(i + 2); if (seen(a) || seen(b) || seen(c)) out.push(a, b, c); } g.setIndex(out); });
  lap('bed');
  const isle = buildPlinth(engine, def, { strata: 'snow', depth: 1.5, island: { ...ISLE, trim: [T.group], dress: grow(group) } }); group.add(isle.group); lap('isle');
  group.add(buildWater(rim)); const sky = new Curtains(engine), whales = new Narwhals(), under = new UnderIce(); group.add(sky.group, whales.mesh, under.mesh);
  // timber, iron, wool
  const b = new Batch({ seed: 'aurora', ground: def.height }); const { drips } = ship(b); const { steam } = buildings(b); roadside(b); dogTeam(b);
  gong(b); coils(b); iceDragon(b); skyStones(b); snowKnight(b); moonObelisk(b); frostShrine(b);
  b.at(at(-14.9, 22.0, -0.03), 0, () => sledge(b)); b.at(at(-22.4, -14.6), 0.3, () => skis(b)); b.at(at(-22.0, -14.9), -0.2, () => skis(b, '#6d3f22'));
  b.at(at(2.7, 8.5, -0.06), 0.3, () => starMark(b));
  const g = fromShip(6.2, 6.6); b.at(at(g[0], g[1], -0.04), 0.25, () => snowman(b)); b.at(at(g[0] - 1.35, g[1] - 0.05, -0.05), Math.PI - 0.25, () => watcher(b, '#35557a', '#c8372b')); b.at(at(g[0] - 2.15, g[1] + 0.35, -0.05), Math.PI - 0.05, () => watcher(b, '#7a3b2c', '#d9a441', { arm: true, tilt: 0.6 }));
  b.at(at(-20.6, 21.6, -0.03), 0.35, () => bear(b)); { const h = [-20.6 + Math.sin(0.35) * 2.2, 21.6 + Math.cos(0.35) * 2.2]; b.at(at(h[0], h[1]), 0.35, () => fishingHole(b)); }
  b.node('seal', [23.9, -0.36, 21.9], -0.5, (q) => seal(q), (o, t) => { const k = smooth(-0.55, 0.1, Math.sin(t * 0.19)); o.position.y = lerp(-1.15, -0.34, k) + 0.025 * Math.sin(t * 1.4); o.rotation.y = -0.5 + 0.9 * Math.sin(t * 0.27); });
  for (const [x, z, r, h] of [[-23.0, -17.9, 1.3, 0.8], [-9.8, -17.2, 1.2, 0.7], [-28.6, 2.0, 0.9, 0.5], [-15.6, -17.8, 1.0, 0.7]] as const) heap(b, at(x, z, -0.05), r, r * 0.8, h, 0.4, x); lap('parts');
  caves(b, def); icicles(b, drips.filter((_, i) => i % 2 === 0)); const built = b.build(); pieces(built.group); group.add(built.group); built.install(engine); lap(`batch ${(built.tris / 1000).toFixed(0)}k`);
  const w = woods(def, rng, rim), trees = [plant(engine, 'spruce', w.big, { snow: 0.5, seed: 'aurora' }), plant(engine, 'sapling', w.small, { snow: 0.55 })]; group.add(...trees); lap('woods');
  // the stand-ins that throw the trees' shade get the trees' tints: without them they are another kind of instance and cost shaders of their own
  for (const t of trees) t.traverse((o) => { const s = o as THREE.InstancedMesh; if (!s.isInstancedMesh || s.instanceColor || !s.name.endsWith('-shadow')) return; const twin = s.parent?.children.find((c) => c.name === s.name.slice(0, -7)) as THREE.InstancedMesh | undefined; if (twin?.instanceColor && twin.count === s.count) s.instanceColor = twin.instanceColor; });
  const stones: Spot[] = scatter({ def, rng: rng.fork('rock'), count: 11, radius: 1.6, avoid: { road: 0.9, plot: 0.7, spots: [{ list: w.big, r: 1.0 }] }, scale: [0.6, 1.5], mask: (x, z) => (rim(x, z) > 1.4 && ((z < -9.5 && x < 2) || x < -27) && skerryD(x, z) < -2 && landD(x, z) > -0.4 && landD(x, z) < 2.2 && glacierD(x, z) < -0.5 && hullD(x, z) < -1.5 && !colliders.some((c) => Math.hypot(c.c[0] - x, c.c[1] - z) < 3.4) ? 1 : 0) }); for (const s of stones) Object.assign(s, { sy: 0.55, y: (s.y ?? 0) - 0.05 });
  group.add(rocks(engine, 'boulder', stones, { top: 'snow', topAmount: 1, tint: '#8f94bc' })); lap('rocks');
  const gates = makeGates(engine, def); group.add(gates.group); lap('gates');
  // air
  const L = def.lamp, smoke = (built.anchors.smoke ?? []) as V3[]; group.add(vapour([...smoke.map((p): [number, number, number, number, number, number] => [...p, 0.20, 5.2, 0.12]), ...steam.map((p): [number, number, number, number, number, number] => [...p, 0.30, 2.4, 0.25]), ...((built.anchors.tentsmoke ?? []) as V3[]).map((p): [number, number, number, number, number, number] => [...p, 0.10, 2.6, 0.2])]));
  const burst = new Outburst(), hearth = Hearth.for(engine, def), rune = new RuneRing([SAW.x, at(SAW.x, SAW.z)[1] + 0.145, SAW.z], { cd: def.mechs[0].cd }); group.add(burst.group, hearth.group, rune.mesh);
  const green = engine.lights.add({ x: -6, y: 11, z: -4, color: '#48ffa0', intensity: 0, radius: 21, night: 1, flicker: 0, priority: 1.3 }), violet = engine.lights.add({ x: 15, y: 13, z: -12, color: '#8a6bff', intensity: 0, radius: 23, night: 1, flicker: 0, priority: 1.1 }); settle(engine, def, group, tTracks); lap('ready');
  let warm = 3, flare = 0, struck = -1, rolled = -1, last = 'idle'; const N = built.nodes, bell = N.gong, beater = N.beater, beat0 = beater.rotation.clone(), back = COILS.map((_, i) => N['coil' + i]);
  return {
    group, gates, atmosphere: DAYLIGHT, weather: [{ kind: 'snow', amount: (d) => 0.07 + 0.08 * smooth(0.3, 0.6, d) - 0.04 * smooth(0.75, 0.9, d) }], wind: { dir: 20, strength: 0.25, gust: 0.4 },
    update(dt, t, day, night) {
      fjord.update(dt, t); stepRings(dt); built.update(dt, t, night); hearth.update(dt); rune.update(dt); burst.update(dt); flare = Math.max(0, flare - dt * 0.3);
      const a = smooth(0.32, 0.62, day) * (0.92 + 0.08 * Math.sin(t * 0.11)) * lerp(0.4, 1, night) * smooth(1, 0.94, day); uAur.value.set(a, 1.9 * (1 + flare), 0.5 * (1 + flare * 0.6), 1.0); sky.group.visible = a > 0.002; green.pos.x = -4 + 12 * Math.sin(t * 0.043); green.intensity = 13 * a * (1 + flare); violet.pos.x = 9 + 10 * Math.sin(t * 0.031 + 2); violet.intensity = 13 * a;
      // the beater swings back and hits, the bell answers, and then the one below turns over
      if (struck >= 0) { struck += dt; const k = struck < 0.22 ? smooth(0, 0.22, struck) * -0.7 : struck < 0.32 ? lerp(-0.7, 0.55, (struck - 0.22) / 0.10) : 0.55 * smooth(1.1, 0.32, struck); beater.rotation.set(beat0.x, beat0.y + k, beat0.z); bell.rotation.x = swing(struck - 0.30); if (struck > 7) struck = -1; }
      if (rolled >= 0) { rolled += dt; if (rolled > 2.4) rolled = -1; } back.forEach((o, i) => { const on = rolled >= 0; o.visible = on || warm > 0; o.position.y = on ? coilY(rolled, i) : -4.4; o.rotation.z = on ? -0.42 * (rolled - 0.9) : 0; }); warm--; under.update(t, rolled >= 0 ? smooth(0, 0.3, rolled) : 0);
      if (Math.random() < dt * 0.12) ripple(23.9 + Math.sin(t), 21.9 + Math.cos(t * 1.3), 0.5);
    },
    onMech(_i, phase, p) { if (phase === 'warn' && last !== 'warn') struck = 0; if (phase === 'active' && last !== 'active') { flare = 1; rolled = 0; burst.fire(); for (const [x, z] of COILS) ripple(x, z, 2); ripple(17.5, 12.2, 2); ripple(20, 14.6, 2); } last = phase; rune.phase(phase, p); fjord.mech(phase, p); },
    onLamp(hp, hit) { hearth.health(hp, hit); },
    dispose() { setWorldTop('none'); fjord.dispose(); sky.dispose(); bergs.geometry.dispose(); built.dispose(); tIce.dispose(); tTracks.dispose(); isle.dispose(); hearth.dispose(); whales.dispose(); under.dispose(); rune.dispose(); uFloe.value.set(0, 0, 0, 0); uAur.value.set(0, 0, 0, 0); },
    beauty: [{ pos: [-33, 9.5, 74], look: [1.5, -2.8, 0], fov: 41, day: 0.8 }, { pos: [-15, 5.0, 24], look: [2.5, 5.4, -8], fov: 46, day: 0.76, aperture: 0.03 }, { pos: [25, 3.0, 30], look: [3, 3.0, -4], fov: 36, day: 0.7, aperture: 0.045 }, { pos: [-5.6, 2.3, 9.5], look: [1.2, 5.4, -10], fov: 48, day: 0.16, aperture: 0.06 }],
  };
};
