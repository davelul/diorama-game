/**
 * 11 · Cloud Isles — the diorama.
 *   land.ts layout · isles.ts rock, soil, turf · sea.ts the cloud · base.ts star chart, rods, pins · bridges.ts · observatory.ts dome, telescope, Lamp
 *   flight.ts airship, balloons · cock.ts weathercock, storm · dock.ts office, hut, post, bench · life.ts sheep, geese · green.ts planting · falls.ts water, smoke · hours.ts the day
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { Batch } from './kit';
import { LAMP, PLACES, POND_Y, dug, ground, pondSd, shore } from './land';
import { buildBase, type Base } from './base';
import { buildBridges } from './bridges';
import { CloudLamp, observatory, type Obs } from './observatory';
import { Drowned, Falls, smoke } from './falls';
import { Geese, flock } from './life';
import { HOURS } from './hours';
import { Signs } from './signs';
import { Storm, weathercock, type CockState } from './cock';
import { TURF, buildIsles } from './isles';
import { CloudSea } from './sea';
import { dock } from './dock';
import { flight } from './flight';
import { gates as placed } from './gates';
import { planting, roots, useRims } from './green';

/** `?craft=sea,isles` builds only those crafts, for quick looks at the bench */
const only = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('craft'); const want = (p: string): boolean => !only || only.split(',').includes(p);

/** where one can look straight down into the blue: [x, z, radius] */
const WELLS = [[9.9, 1.8, 2.6], [-7.6, 9.0, 1.8], [-10.4, -11.6, 2.6], [11.4, -13.4, 2.6], [10.6, 20.6, 2.6], [-24.6, 19.0, 2.2], [27.0, 2.6, 1.8]] as const;

/** where the turf is cut off or dug away afterwards (isles.ts) the mesh must stay fine */
const nearRim = (x: number, z: number): boolean => { const d = shore(x, z); return (d > -0.6 && d < 1.2) || dug(x, z, 1e6) < 1e6; };

export const buildArt: ArtBuilder = ({ def, rng, engine }) => {
  const group = new THREE.Group(); group.name = 'clouds'; const off: (() => void)[] = []; const T0 = performance.now(); let T1 = T0;
  /** one craft at a time; a craft that fails leaves a gap in the shelf, not in the evening */
  const craft = <R>(name: string, f: () => R): R | null => { if (!want(name)) return null; try { return f(); } catch (e) { console.error(`[v] clouds: ${name} failed`, e); return null; } finally { const t = performance.now(); if (import.meta.env.DEV) console.info(`[v] clouds ${name} ${(t - T1).toFixed(0)} ms`); T1 = t; } };
  const T = buildTerrain(engine, def, { ground, ledge: null, keep: nearRim, layers: [
    { tex: 'grass', color: TURF }, { tex: 'dryGrass', color: '#c3dc7c', mask: m.patches(0.05, 0.3, 0.12) }, { tex: 'moss', color: '#6fbb68', mask: m.patches(0.055, 0.24, 0.12, 4) },
    { tex: 'sand', color: '#f0d9b0', mask: (x, z) => (pondSd(x, z) < 0.16 ? 1 : 0) }, { tex: 'needles', mask: () => 0 }, { tex: 'rock', color: '#e9bd9d', mask: m.onSlope(1.0, 1.4) },
  ], road: { tex: 'road', color: '#f7e4c2', rut: 0.35, wobble: 0.3, soft: 0.2 }, plot: { tex: 'road', color: '#ecd0a8' }, macro: { a: '#fffbe6', b: '#dcf2ea', amount: 0.45 } }); off.push(() => T.dispose());
  const isles = buildIsles(engine, T, rng); group.add(isles.group); off.push(() => isles.dispose()); useRims(isles);
  const sea = new CloudSea(engine, WELLS); if (want('sea')) group.add(sea.mesh); off.push(() => sea.dispose());
  const base: Base | null = craft('base', () => buildBase(engine, def, rng)); if (base) { group.add(base.group); off.push(() => base.dispose()); }
  // ---- everything made of wood, brass, rope and wool shares one batch
  const st: CockState = { a: 2.8, v: 0, wheel: 0 }, b = new Batch({ seed: 'clouds', ground: null, ao: 0.55 }), signs = new Signs(); off.push(() => signs.dispose()); let obs: Obs | null = null;
  const bridges = craft('bridges', () => { const q = buildBridges(); q.still(b); return q; }); if (bridges) { group.add(bridges.group); off.push(() => bridges.dispose()); }
  craft('observatory', () => { obs = observatory(b); }); craft('flight', () => flight(b)); craft('cock', () => weathercock(b, st)); craft('dock', () => dock(b, signs)); craft('flock', () => flock(b)); craft('roots', () => roots(b, rng));
  const built = craft('build', () => { const q = b.build(); group.add(q.group, signs.build()); q.install(engine); return q; }) ?? b.build(); off.push(() => built.dispose());
  for (const [p, r, k] of [[PLACES.obs, 4.4, 0.6], [PLACES.porch, 1.8, 0.45], [PLACES.cock, 1.5, 0.5], [PLACES.basket, 1.7, 0.4], [PLACES.winch, 0.9, 0.35], [PLACES.mast, 0.9, 0.4]] as const) T.shade(p.x, p.z, r, k);
  T.shadeBox(PLACES.office.x, PLACES.office.z, PLACES.office.hx, PLACES.office.hz, PLACES.office.rot); T.shadeBox(PLACES.shed.x, PLACES.shed.z, PLACES.shed.hx, PLACES.shed.hz, PLACES.shed.rot);
  const green = craft('green', () => planting(engine, def, rng, T)); if (green) { group.add(green.group); off.push(() => green.dispose()); }
  const falls = craft('falls', () => new Falls(engine, isles.loops)); if (falls) { group.add(falls.group); off.push(() => falls.dispose()); }
  if (built.anchors.smoke?.length) { const s = smoke(built.anchors.smoke as [number, number, number][]); group.add(s); off.push(() => { s.geometry.dispose(); (s.material as THREE.Material).dispose(); }); }
  const geese = new Geese(); group.add(geese.mesh); off.push(() => geese.dispose()); const lamp = new CloudLamp(engine); group.add(lamp.group); off.push(() => lamp.dispose()); const drowned = new Drowned(sea), storm = new Storm(engine, sea, 9, st); group.add(storm.mesh); off.push(() => storm.dispose());
  if (import.meta.env.DEV) console.info(`[v] clouds built in ${(performance.now() - T0).toFixed(0)} ms, batch ${(built.tris / 1000).toFixed(0)}k, rock ${(isles.tris / 1000).toFixed(0)}k`); void LAMP; void POND_Y;
  const gates = placed(engine, def); group.add(gates.group); off.push(() => gates.dispose());
  let frames = 0; const list = import.meta.env.DEV && typeof location !== 'undefined' && /programs|part=/.test(location.search);
  return {
    group, gates, atmosphere: HOURS, wind: { dir: 70, strength: 0.42, gust: 0.45 },
    update(dt, t, _day, night) { if (list && ++frames === 4) console.info('[v] programs ' + (engine.renderer.info.programs ?? []).map((p) => p.name).join(' ')); obs?.update(dt, t, night); storm.update(dt, t, night); drowned.update(dt, t, night, lamp.power); sea.update(dt); base?.update(t, night); built.update(dt, t, night); falls?.update(dt, t); geese.update(t, night); lamp.update(dt, t, night); },
    onMech(i, phase, p) { if (i !== 0) return; storm.phase = phase; storm.p = p; },
    onLamp(hp, age) { lamp.set(hp, age); },
    dispose() { for (const f of off) f(); },
    beauty: [
      { pos: [17, 3.0, 45], look: [2, 6.8, -6], fov: 40, day: 0.3, focus: 40, aperture: 0.08 },
      { pos: [31, 3.5, 24], look: [14, 2.6, 4], fov: 42, day: 0.55, focus: 24, aperture: 0.12 },
      { pos: [-2.5, 11.2, -4.6], look: [-1.5, 10.6, -19], fov: 46, day: 0.8, focus: 13, aperture: 0.3 },
    ],
  };
};
