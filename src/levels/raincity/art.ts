/** 8 · Rain City — the diorama. plan.ts is the map; every craft has its own file; this one lays the table and keeps things moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { U } from '@/render/shared';
import { createWater } from '@/render/water';
import { landOf } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { Batch } from '@/kit';
import { clamp01, damp } from '@/core/math';
import { CANAL, HX, HZ, WATER_Y, HOUSES, ground, pavement } from './plan';
import { pave } from './paving';
import { LightVolume, Mirror, Proxy, cutAt, halos, kitWith, puddles, type Glow } from './glow';
import { Panes } from './rooms';
import { DRIPS, town } from './town';
import { Signs } from './signs';
import { Dial, hands, tower } from './tower';
import { corner } from './corner';
import { AFLOAT, afloat, canal } from './canal';
import { street } from './street';
import { Tram } from './tram';
import { litter, trees } from './green';
import { life } from './life';
import { under } from './under';
import { drips, vapour, type Puff } from './fx';
import { DAYLIGHT, rain, wetness } from './light';

/** outline of the canal's surface: two arms and the rounded inner corner */
function canalSheet(): THREE.BufferGeometry {
  const C = CANAL, c = C.corner, o: [number, number][] = [[-HX, C.z0], [C.x1, C.z0], [C.x1, HZ], [C.x0, HZ]]; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; o.push([C.x0 - c + Math.cos(a) * c, C.z1 + c - Math.sin(a) * c]); } o.push([-HX, C.z1]);
  const g = new THREE.ShapeGeometry(new THREE.Shape(o.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, WATER_Y + 0.05, 0); return g;
}
const tick = (): Promise<void> => new Promise((r) => setTimeout(r));
export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(); group.name = 'raincity'; const T0 = performance.now(), log: string[] = []; const lap = (n: string): void => { log.push(`${n} ${Math.round(performance.now() - T0)}`); };
  const glow: Glow[] = [], proxy = new Proxy(), signs = new Signs(); DRIPS.length = 0; U.uWaterY.value = WATER_Y; await signs.ready();
  // --- the slab
  landOf(def, ground); group.add(buildPlinth(engine, def, { wood: 'ebony', metal: 'brass', strata: [{ tex: 'cobble', thick: 0.2, dry: true, out: 0.06, tint: '#8f97a6' }, { tex: 'gravel', thick: 0.35, dry: true, out: -0.06, tint: '#9a938c' }, { tex: 'soil', thick: 0.95, out: -0.1, tint: '#a08f84' }, { tex: 'clay', thick: 0.8, flat: 0.6, tint: '#a9a6b0' }, { tex: 'rock', flat: 1, out: 0.08, tint: '#8f98a8' }] }).group); lap('plinth'); await tick();
  const paving = pave(); lap('paving'); await tick();
  const b = new Batch({ seed: 'raincity', ground, jitter: 0.05 }), floor = new Batch({ seed: 'floor', ground: null, jitter: 0, ao: 0, castShadow: false }), road = new Batch({ seed: 'road', ground: null, jitter: 0, ao: 0, castShadow: false }), pool = new Batch({ seed: 'pool', ground: null, jitter: 0, ao: 0, castShadow: false }), panes = new Panes(glow, proxy);
  road.add(paving.streets, 'granite', { color: '#8f8c8a', aligned: true }); floor.add(paving.stones, 'granite', { color: '#8f8c8a', aligned: true }); floor.add(paving.kerbs, 'granite', { color: '#8f8c8a', aligned: true }); floor.add(paving.bed, 'asphalt', { color: '#5a5a5c', aligned: true }); pool.add(paving.pools, 'asphalt', { color: '#5a5a5c', aligned: true }); floor.add(paving.rails, 'steel', { color: '#8d9298', aligned: true });
  town(b, panes); lap('town'); await tick(); tower(b, panes, signs, glow); hands(b); corner(b, panes, signs, glow); lap('corner'); await tick(); canal(b, panes, signs, glow); afloat(b); street(b, panes, signs, glow); litter(b, glow); life(b, signs); under(b, panes); lap('street'); await tick();
  for (const h of HOUSES) { const f = Math.abs(Math.sin(h.rot)) > 0.5, y = pavement(h.x, h.z); proxy.box(h.x, y + h.h / 2, h.z, (f ? h.d : h.w) / 2 - (f ? 0.2 : 0), h.h / 2, (f ? h.w : h.d) / 2 - (f ? 0 : 0.2), '#4a4240'); } for (const g of glow) if (g.halo && !g.n) { const k = g.halo < 0.6 ? 0.4 : 1; proxy.box(g.x, g.y, g.z, 0.13 * k, 0.2 * k, 0.13 * k, g.color, 9); }
  // --- light
  const volume = new LightVolume(glow); lap('light'); await tick(); const mirror = new Mirror(engine); mirror.scene.add(proxy.mesh(mirror.material));
  const vp = volume.patch(), wall = kitWith(vp, cutAt(99)), rolling = kitWith(vp, cutAt(HX - 0.04)), mp = mirror.patch(), paved = kitWith(vp, mp, puddles(0.9)), quiet = kitWith(vp, mp, puddles(0)), still = kitWith(vp, mp, puddles(2));
  const built = b.build(), fl = floor.build(), rd = road.build(), pl = pool.build(); lap('batch ' + Math.round((built.tris + fl.tris + rd.tris) / 1000) + 'k'); await tick();
  const dress = (o: THREE.Object3D, m: THREE.Material): void => o.traverse((q) => { const s = q as THREE.Mesh; if (s.isMesh && s.name === 'batch:solid') s.material = m; }); dress(built.group, wall); dress(fl.group, paved); dress(rd.group, quiet); dress(pl.group, still); const board = signs.build(vp, cutAt(99)); group.add(trees(engine), built.group, fl.group, rd.group, pl.group, panes.build(), board, halos(glow)); built.install(engine);
  const spark = new THREE.Color('#bfe0ff'); const tram = await new Tram(engine, rolling, [vp, cutAt(HX - 0.04)], (p) => engine.lights.flash(p.x, p.y, p.z, spark, 40, 7, 4)).init(); group.add(tram.group); lap('tram');
  // its reflection: a red box with a row of lit panes
  const tp = new Proxy(); for (const s of [-1, 1]) { tp.quad([s * 0.98, 0.4, -3.6], [s * 0.98, 0.4, 3.6], [s * 0.98, 1.3, 3.6], [s * 0.98, 1.3, -3.6], '#a8201a', 0.35); for (let k = 0; k < 7; k++) { const z = -2.4 + k * 0.8; tp.quad([s * 1.0, 1.42, z - 0.34], [s * 1.0, 1.42, z + 0.34], [s * 1.0, 2.18, z + 0.34], [s * 1.0, 2.18, z - 0.34], '#ffc67a', 2.2); } } tp.box(0, 1.6, 0, 0.94, 1.1, 3.55, '#3a2018'); tp.box(0, 0.86, 3.85, 0.15, 0.15, 0.03, '#fff0cc', 24); const tm = tp.mesh(mirror.material); mirror.scene.add(tm);
  const dial = new Dial((board.material as THREE.MeshStandardMaterial).map!, signs.art('dial', 3.24, 3.24, () => undefined), { hour: built.nodes.hour, minute: built.nodes.minute }); group.add(dial.group); const dialLight = engine.lights.add({ x: def.lamp.x, y: def.lamp.y - 1, z: def.lamp.z + 2.2, color: '#ffd9a0', intensity: 20, radius: 13, night: 0.75, priority: 4 });
  const water = createWater(engine, { kind: 'canal', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-30, -4.5, -5.5, 26], flow: { '-x': 0.12, '+z': -0.12 }, absorb: [0.95, 0.62, 0.5], scatter: [0.022, 0.05, 0.07], density: 1.05, sss: [0.05, 0.14, 0.16], ripple: 0.062, rough: 0.05 }); group.add(water.group, mirror.sheet(canalSheet())); lap('water');
  // --- air
  const wet = { value: 1 }, wind = { value: new THREE.Vector2(-0.32, 0.12) }; const puffs: Puff[] = [...(built.anchors.smoke ?? []).filter((_, i) => i % 3 !== 2).map((at): Puff => ({ at, kind: 1 })), ...(built.anchors.grate ?? []).map((at): Puff => ({ at, kind: 0, size: 1.15 })), ...(built.anchors.steam ?? []).map((at): Puff => ({ at, kind: 0, size: 0.5 }))]; group.add(drips(DRIPS, wet), vapour(puffs, wind));
  console.log('[v] raincity ' + log.join(' · '));

  const boats = AFLOAT.map((s) => ({ ...s, o: built.nodes[s.name], q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.yaw), px: s.x, pz: s.z })), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), yq = new THREE.Quaternion();
  return {
    group, atmosphere: DAYLIGHT, wetness, weather: [{ kind: 'rain', amount: rain, color: '#a9bacd' }], wind: { dir: 250, strength: 0.28, gust: 0.35 },
    update(dt, t, day, night) {
      water.update(dt, t); built.update(dt, t, night); wet.value = clamp01(0.25 + rain(day)); tram.update(dt, t, night); tm.visible = tram.visible; tm.matrixAutoUpdate = false; tm.matrix.copy(tram.group.matrixWorld);
      const d = dial.update(dt, t, day, night); dialLight.intensity = 20 * d.k; dialLight.color.copy(d.color);
      for (const s of boats) { // the ducks swim their rounds, the umbrella drifts with its tenant, the boats tug at their ropes
        let yaw = s.yaw; if (s.name.startsWith('duck')) { const k = +s.name[4], a = t * 0.13 + k * -0.22; s.px = -9.5 + Math.sin(a) * 1.7; s.pz = 3.2 + Math.cos(a * 0.7) * 5.0 - 1.4; const vx = Math.cos(a) * 1.7 * 0.13, vz = -Math.sin(a * 0.7) * 5.0 * 0.7 * 0.13; yaw = Math.atan2(vx, vz); water.disturb(s.px, s.pz, vx, vz, 0.22, 0.5); } else if (s.name === 'brolly') { const a = t * 0.05; s.px = -9.6 + Math.sin(a * 1.7) * 1.1; s.pz = 9.4 + Math.sin(a) * 1.3; yaw = t * 0.17; } else yaw += Math.sin(t * 0.4 + s.x) * 0.05;
        const y = water.heightAt(s.px, s.pz) ?? WATER_Y; water.normalAt(s.px, s.pz, n, s.span); s.o.position.set(s.px, damp(s.o.position.y, y, 7, dt), s.pz); yq.setFromAxisAngle(up, yaw); s.o.quaternion.slerp(q.setFromUnitVectors(up, n).multiply(yq), 1 - Math.exp(-6 * dt)); }
     
    },
    onMech(i, phase, p) {
      if (i !== 0) return; const M = def.mechs[0]; tram.set(phase === 'warn' ? p * M.warn : phase === 'active' ? M.warn + p * M.dur : null);
    },
    onLamp(h, age) { dial.lamp(h, age); },
    dispose() { water.dispose(); mirror.dispose(); volume.dispose(); built.dispose(); fl.dispose(); rd.dispose(); tram.dispose(); },
    beauty: [
      { pos: [-16.5, 10, 35], look: [1.2, 4.9, -5], fov: 33, day: 0.66, aperture: 0.14, focus: 38 },
      { pos: [3.3, 1.5, 4.1], look: [12, 1.15, 4.7], fov: 42, day: 0.62, aperture: 0.3, focus: 4.6 },
      { pos: [-8.2, -0.72, 12.4], look: [-9.3, -0.62, 7.5], fov: 40, day: 0.68, aperture: 0.4, focus: 2.9 },
      { pos: [2.2, 1.7, 9.6], look: [8.8, 1.5, 3.6], fov: 40, day: 0.62, aperture: 0.3, focus: 7 },
      { pos: [-7.3, 0.9, 12.6], look: [-9.2, -0.95, 8.4], fov: 38, day: 0.68, aperture: 0.35, focus: 3.6 },
      { pos: [1.5, 2.4, 14.5], look: [9.6, 2.2, 2], fov: 36, day: 0.62, aperture: 0.25, focus: 11 }],
  };
};
