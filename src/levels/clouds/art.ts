/**
 * 11 · Cloud Isles — the seven islands of the harbour above the weather.
 *   land.ts layout · isles.ts rock, soil, turf · under.ts what hangs below, crystals, chains of light, the islands farther out · rift.ts the first gate · bridges.ts
 *   observatory.ts the dome that opened, where the Hearth burns · bird.ts thunderbird and storm · ship.ts the airship · haven.ts houses, banners, stones, harp, nest · drake.ts sleeping drakes, cloud whales
 *   life.ts sheep, geese · green.ts planting · falls.ts water, smoke · hours.ts the day · craft.ts small shapes (gems, signs, ribbed silk), also used by two arenas
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { Batch } from './kit';
import { Hearth } from '@/view/hearth';
import { PLACES, dug, ground, pondSd, shore } from './land';
import { buildBridges } from './bridges';
import { HEART, observatory, type Obs } from './observatory';
import { Falls, smoke } from './falls';
import { Geese, flock } from './life';
import { HOURS } from './hours';
import { Storm, bird, thunderbird } from './bird';
import { TURF, buildIsles } from './isles';
import { SEA, Under } from './under';
import { Whales } from './drake';
import { haven, type Gauge } from './haven';
import { ship } from './ship';
import { gates as placed } from './gates';
import { rift } from './rift';
import { planGates } from '@/kit/gates';
import { planting, roots, useRims } from './green';

/** `?craft=under,ship` builds only those crafts, for quick looks at the bench */
const only = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('craft'); const want = (p: string): boolean => !only || only.split(',').includes(p);

/** where the turf is cut off or dug away afterwards (isles.ts) the mesh must stay fine */
const nearRim = (x: number, z: number): boolean => { const d = shore(x, z); return (d > -0.6 && d < 1.2) || dug(x, z, 1e6) < 1e6; };

export const buildArt: ArtBuilder = ({ def, rng, engine }) => {
  const group = new THREE.Group(); group.name = 'clouds'; const off: (() => void)[] = []; const T0 = performance.now(); let T1 = T0;
  /** one craft at a time; a craft that fails leaves a gap in the shelf, not in the evening */
  const craft = <R>(name: string, f: () => R): R | null => { if (!want(name)) return null; try { return f(); } catch (e) { console.error(`[v] clouds: ${name} failed`, e); return null; } finally { const t = performance.now(); if (import.meta.env.DEV) console.info(`[v] clouds ${name} ${(t - T1).toFixed(0)} ms`); T1 = t; } };
  const T = buildTerrain(engine, def, { ground, ledge: null, keep: nearRim, layers: [
    { tex: 'grass', color: TURF }, { tex: 'dryGrass', color: '#c3dc7c', mask: m.patches(0.05, 0.3, 0.12) }, { tex: 'moss', color: '#6fbb68', mask: m.patches(0.055, 0.24, 0.12, 4) },
    { tex: 'sand', color: '#f0d9b0', mask: (x, z) => (pondSd(x, z) < 0.16 ? 1 : 0) }, { tex: 'needles', mask: () => 0 }, { tex: 'rock', color: '#e9bd9d', mask: m.onSlope(1.0, 1.4) },
  ], road: { tex: 'road', color: '#fbeccd', rut: 0.35, wobble: 0.3, soft: 0.2 }, plot: { tex: 'road', color: '#ecd0a8' }, macro: { a: '#fffbe6', b: '#dcf2ea', amount: 0.45 } }); off.push(() => T.dispose());
  const isles = buildIsles(engine, T, rng); group.add(isles.group); off.push(() => isles.dispose()); useRims(isles);
  const under = craft('under', () => new Under(engine, isles)); if (under) { group.add(under.group); off.push(() => under.dispose()); }
  // ---- everything made of stone, wood, gold, rope and wool shares one batch
  const st = bird(), gauge: Gauge = { k: 1 }, b = new Batch({ seed: 'clouds', ground: null, ao: 0.55 }); let obs: Obs | null = null;
  const bridges = craft('bridges', () => { const q = buildBridges(); q.still(b); return q; }); if (bridges) { group.add(bridges.group); off.push(() => bridges.dispose()); }
  craft('observatory', () => { obs = observatory(b); }); craft('ship', () => ship(b)); craft('bird', () => thunderbird(b, st)); craft('haven', () => haven(b, gauge)); craft('rift', () => rift(b, planGates(def)[0])); craft('flock', () => flock(b)); craft('roots', () => roots(b, rng));
  const built = craft('build', () => { const q = b.build(); group.add(q.group); q.install(engine); return q; }) ?? b.build(); off.push(() => built.dispose());
  for (const [p, r, k] of [[PLACES.obs, 4.4, 0.6], [PLACES.porch, 1.8, 0.45], [PLACES.cock, 1.5, 0.5], [PLACES.basket, 1.7, 0.4], [PLACES.winch, 0.9, 0.35], [PLACES.mast, 0.9, 0.4]] as const) T.shade(p.x, p.z, r, k);
  T.shadeBox(PLACES.office.x, PLACES.office.z, PLACES.office.hx, PLACES.office.hz, PLACES.office.rot); T.shadeBox(PLACES.shed.x, PLACES.shed.z, PLACES.shed.hx, PLACES.shed.hz, PLACES.shed.rot);
  const green = craft('green', () => planting(engine, def, rng, T)); if (green) { group.add(green.group); off.push(() => green.dispose()); }
  const falls = craft('falls', () => new Falls(engine, isles.loops)); if (falls) { group.add(falls.group); off.push(() => falls.dispose()); }
  if (built.anchors.smoke?.length) { const s = smoke(built.anchors.smoke as [number, number, number][]); group.add(s); off.push(() => { s.geometry.dispose(); (s.material as THREE.Material).dispose(); }); }
  const geese = new Geese(); group.add(geese.mesh); off.push(() => geese.dispose());
  const whales = engine.quality.name === 'low' ? null : new Whales(); if (whales) { group.add(whales.mesh); off.push(() => whales.dispose()); }
  const hearth = new Hearth(engine, { at: HEART, cradle: 'crown', foot: HEART[1] - 1.75, size: 1 }); group.add(hearth.group); off.push(() => hearth.dispose());
  const storm = new Storm(engine, st, SEA); group.add(storm.mesh); off.push(() => storm.dispose()); let wait = 0; const cd = def.mechs[0].cd;
  if (import.meta.env.DEV) console.info(`[v] clouds built in ${(performance.now() - T0).toFixed(0)} ms, batch ${(built.tris / 1000).toFixed(0)}k, rock ${(isles.tris / 1000).toFixed(0)}k`);
  const gates = placed(engine, def); group.add(gates.group); off.push(() => gates.dispose());
  let frames = 0; const list = import.meta.env.DEV && typeof location !== 'undefined' && /programs|part=/.test(location.search);
  return {
    group, gates, atmosphere: HOURS, wind: { dir: 70, strength: 0.42, gust: 0.45 },
    update(dt, t, _day, night) { if (list && ++frames === 4) console.info('[v] programs ' + (engine.renderer.info.programs ?? []).map((p) => p.name).join(' ')); obs?.update(dt, t, night); storm.update(dt, t, night); wait = Math.max(0, wait - dt); gauge.k = storm.phase === 'idle' ? 1 - wait / cd : 0; built.update(dt, t, night); falls?.update(dt, t); geese.update(t, night); whales?.update(t); hearth.update(dt); },
    onMech(i, phase, p) { if (i !== 0) return; if (phase === 'idle' && storm.phase === 'active') wait = cd; storm.phase = phase; storm.p = p; },
    onLamp(hp, age) { hearth.health(hp, age); },
    dispose() { for (const f of off) f(); },
    beauty: [
      { pos: [16, 9, 62], look: [0.5, -1.2, -2], fov: 40, day: 0.3, focus: 62, aperture: 0.05 },   // the seven, from a ship on its way in
      { pos: [-52, 10, 30], look: [-6, 2.2, -5], fov: 40, day: 0.55, focus: 46, aperture: 0.08 },   // past the dock to the star
      { pos: [7.5, 13.5, 5.5], look: [-3, 9.2, -20], fov: 44, day: 0.82, focus: 22, aperture: 0.2 },
    ],
  };
};
