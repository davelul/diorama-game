/** 8 · Rain City — the island. plan.ts is the map; every craft has its own file; this one lays the table and keeps things moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { BLACK_TEX, U } from '@/render/shared';
import { createWater } from '@/render/water';
import { landOf } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { Batch } from '@/kit';
import { clamp01, damp } from '@/core/math';
import { detail } from '@/core/detail';
import { CANAL, HX, HZ, WATER_Y, HOUSES, ground, pavement } from './plan';
import { feet, pave } from './paving';
import { LightVolume, Mirror, Proxy, cutAt, halos, kitWith, type Glow } from './glow';
import { canalSheet, streetSkin } from './wet';
import { Panes } from './rooms';
import { DRIPS, town } from './town';
import { behind } from './behind';
import { Signs } from './signs';
import { Dial, hands, hearth as starOverTheClock, tower } from './tower';
import { corner } from './corner';
import { AFLOAT, afloat, canal } from './canal';
import { street } from './street';
import { Tram } from './tram';
import { litter, trees } from './green';
import { life } from './life';
import { walkers } from './walkers';
import { under } from './under';
import { drips, vapour, type Puff } from './fx';
import { neon } from './neon';
import { DAYLIGHT, rain, wetness } from './light';
import { gates as openGates } from './gates';
import { ISLE, SEA } from './isle';
import { INSIDE, clouds } from './cloud';
import { SLAB, marvels } from './marvels';
import { Runes } from '../temple/runes';

/** outline of the canal's surface: two arms and the rounded inner corner */
function canalOutline(): THREE.BufferGeometry {
  const C = CANAL, c = C.corner, o: [number, number][] = [[-HX, C.z0], [C.x1, C.z0], [C.x1, HZ], [C.x0, HZ]]; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; o.push([C.x0 - c + Math.cos(a) * c, C.z1 + c - Math.sin(a) * c]); } o.push([-HX, C.z1]);
  const g = new THREE.ShapeGeometry(new THREE.Shape(o.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, WATER_Y + 0.05, 0); return g;
}
const tick = (): Promise<void> => new Promise((r) => setTimeout(r));
/** the town is the densest of all places. On the low setting, and only while one of its pieces is being made, things are cut a little coarser than elsewhere, and what is smaller than a slate of a roof throws no shadow: a fifth fewer triangles, and half as many in the shadow */
const sketch = (on: boolean, make: () => void): void => { if (!on) { make(); return; } const was = { ...detail }; Object.assign(detail, { chord: 0.025, thin: 0.025, bevel: 0.08, speck: 0.1, cast: 0.6, thread: 0.08 }); try { make(); } finally { Object.assign(detail, was); } };
export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(); group.name = 'raincity'; const T0 = performance.now(), log: string[] = []; const lap = (n: string): void => { log.push(`${n} ${Math.round(performance.now() - T0)}`); };
  const glow: Glow[] = [], proxy = new Proxy(), signs = new Signs(); DRIPS.length = 0; U.uWaterY.value = WATER_Y;
  // --- the slab
  landOf(def, ground); const was = engine.backdrop.level, isle = buildPlinth(engine, def, { strata: [{ tex: 'cobble', thick: 0.2, dry: true, out: 0.06, tint: '#8f97b6' }, { tex: 'gravel', thick: 0.35, dry: true, out: -0.06, tint: '#8e8fb0' }, { tex: 'rock', flat: 1, out: 0.02, tint: '#8f98c0' }], island: ISLE }); group.add(isle.group); engine.backdrop.level = SEA; lap('plinth'); await tick();
  const paving = pave(def.plots); lap('paving'); await tick();
  const b = new Batch({ seed: 'raincity', ground, jitter: 0.05 }), floor = new Batch({ seed: 'floor', ground: null, jitter: 0, ao: 0, castShadow: false }), panes = new Panes(glow, proxy);
  floor.add(paving.kerbs, 'limestone', { color: '#c3c4bd', aligned: true }); floor.add(paving.rails, 'steel', { color: '#8d9aa4', aligned: true });
  const low = engine.quality.name === 'low'; sketch(low, () => town(b, panes)); lap('town'); await tick(); sketch(low, () => { tower(b, panes, signs, glow); hands(b); corner(b, panes, signs, glow); }); lap('corner'); await tick();
  sketch(low, () => { canal(b, panes, signs, glow); afloat(b); street(b, panes, signs, glow); litter(b, glow); life(b); marvels(b, signs, glow); walkers(b); under(b, panes); behind(b, panes, glow); }); const signsNeon = neon(b, proxy, glow); lap('street'); await tick();
  for (const h of HOUSES) { const f = Math.abs(Math.sin(h.rot)) > 0.5, y = pavement(h.x, h.z); proxy.box(h.x, y + h.h / 2, h.z, (f ? h.d : h.w) / 2 - (f ? 0.2 : 0), h.h / 2, (f ? h.w : h.d) / 2 - (f ? 0 : 0.2), '#4a4240'); } for (const g of glow) if (g.halo && !g.n) { const k = g.halo < 0.6 ? 0.4 : 1; proxy.box(g.x, g.y, g.z, 0.13 * k, 0.2 * k, 0.13 * k, g.color, 9); }
  // --- light
  const volume = new LightVolume(glow); lap('light'); await tick(); const mirror = new Mirror(engine); mirror.scene.add(proxy.mesh(mirror.material));
  const vp = volume.patch(), wall = kitWith(vp, cutAt(99)), rolling = kitWith(vp, cutAt(INSIDE)), skin = streetSkin(paving.paint, paving.field, mirror, vp), sheet = new THREE.Mesh(paving.sheet, skin); sheet.receiveShadow = true; sheet.name = 'street'; group.add(sheet);
  const gates = openGates(engine, def); group.add(gates.group);
  const built = b.build(), fl = floor.build(); lap('batch ' + Math.round((built.tris + fl.tris) / 1000) + 'k'); await tick();
  const dress = (o: THREE.Object3D, m: THREE.Material): void => o.traverse((q) => { const s = q as THREE.Mesh; if (s.isMesh && s.name === 'batch:solid') s.material = m; }); dress(built.group, wall); dress(fl.group, wall); const board = signs.build(vp, cutAt(99)); group.add(trees(engine), built.group, fl.group, panes.build(), board, halos(glow), signsNeon.build()); built.install(engine);
  const spark = new THREE.Color('#bfe0ff'); const tram = await new Tram(engine, rolling, [vp, cutAt(INSIDE)], (p) => engine.lights.flash(p.x, p.y, p.z, spark, 40, 7, 4)).init(); group.add(tram.group); lap('tram');
  // its reflection: a red box with a row of lit panes
  const tp = new Proxy(); for (const s of [-1, 1]) { tp.quad([s * 0.98, 0.4, -3.6], [s * 0.98, 0.4, 3.6], [s * 0.98, 1.3, 3.6], [s * 0.98, 1.3, -3.6], '#a8201a', 0.35); for (let k = 0; k < 7; k++) { const z = -2.4 + k * 0.8; tp.quad([s * 1.0, 1.42, z - 0.34], [s * 1.0, 1.42, z + 0.34], [s * 1.0, 2.18, z + 0.34], [s * 1.0, 2.18, z - 0.34], '#ffc67a', 2.2); } } tp.box(0, 1.6, 0, 0.94, 1.1, 3.55, '#3a2018'); tp.box(0, 0.86, 3.85, 0.15, 0.15, 0.03, '#fff0cc', 24); const tm = tp.mesh(mirror.material); mirror.scene.add(tm);
  const dial = new Dial((board.material as THREE.MeshStandardMaterial).map!, signs.art('dial', 3.24, 3.24, () => undefined), { hour: built.nodes.hour, minute: built.nodes.minute }, vp, cutAt(99)); group.add(dial.group);
  const star = starOverTheClock(engine, def); group.add(star.group, clouds(low)); const runes = new Runes({ hue: '#6fd8ff', cut: '#2f3c78' }); runes.ring(SLAB.x, pavement(SLAB.x, SLAB.z) + 0.1, SLAB.z, SLAB.r * 0.96, 0); group.add(runes.build()); let due = 0;
  const water = createWater(engine, { kind: 'canal', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-30, -4.5, -5.5, 26], flow: { '-x': 0.12, '+z': -0.12 }, tones: ['#7db4b0', '#478a96', '#2e677d', '#214e69'], clear: 0.8, crest: '#9ad0c8', ripple: 0.062, side: false, spray: 0 });
  // no net of sunlight on the bed of a canal under rain: the water then leaves out both passes that draw it (two programs). Handed back before the water goes, so that it clears up after itself
  const net = U.tCaustics.value; U.tCaustics.value = BLACK_TEX; group.add(water.group, canalSheet(canalOutline(), mirror)); lap('water');
  // --- air
  const wet = { value: 1 }, wind = { value: new THREE.Vector2(-0.32, 0.12) }; const puffs: Puff[] = [...(built.anchors.smoke ?? []).filter((_, i) => i % 3 !== 2).map((at): Puff => ({ at, kind: 1 })), ...(built.anchors.grate ?? []).map((at): Puff => ({ at, kind: 0, size: 1.15 })), ...(built.anchors.steam ?? []).map((at): Puff => ({ at, kind: 0, size: 0.5 }))]; group.add(drips(DRIPS, wet), vapour(puffs, wind));
  feet(def, group, paving.field, [sheet, fl.group, tram.group, water.group]); lap('feet');
  console.log('[v] raincity ' + log.join(' · '));

  const M0 = def.mechs[0]; let running = false; const boats = AFLOAT.map((s) => ({ s, f: water.floater(built.nodes[s.name], s) }));
  return {
    group, gates, atmosphere: DAYLIGHT, wetness, weather: [{ kind: 'rain', amount: rain, color: '#e4f4fa' }], wind: { dir: 250, strength: 0.28, gust: 0.35 },
    update(dt, t, day, night) {
      water.update(dt, t); built.update(dt, t, night); wet.value = clamp01(0.25 + rain(day)); tram.update(dt, t, night); tm.visible = Math.abs(tram.group.position.x) < HX + 2; star.update(dt); due = Math.min(1, due + dt / M0.cd); runes.fill.x += ((running ? 1 : due) - runes.fill.x) * Math.min(1, dt * 6); runes.surge.x = Math.max(0, runes.surge.x - dt * 0.7); tm.matrixAutoUpdate = false; tm.matrix.copy(tram.group.matrixWorld);
      dial.update(dt, t, day, night);
      for (const { s, f } of boats) { // the ducks swim their rounds, the umbrella drifts with its tenant, the boats tug at their ropes
        if (s.name.startsWith('duck')) { const k = +s.name[4], a = t * 0.13 + k * -0.22; f.x = -9.5 + Math.sin(a) * 1.7; f.z = 3.2 + Math.cos(a * 0.7) * 5.0 - 1.4; const vx = Math.cos(a) * 1.7 * 0.13, vz = -Math.sin(a * 0.7) * 5.0 * 0.7 * 0.13; f.yaw = Math.atan2(vx, vz); water.disturb(f.x, f.z, vx, vz, 0.22, 0.5); } else if (s.name === 'brolly') { const a = t * 0.05; f.x = -9.6 + Math.sin(a * 1.7) * 1.1; f.z = 9.4 + Math.sin(a) * 1.3; f.yaw = t * 0.17; } else f.yaw = s.yaw + Math.sin(t * 0.4 + s.x) * 0.05;
        f.update(dt); }
     
    },
    onMech(i, phase, p) {
      if (i !== 0) return; const M = M0; if (phase !== 'idle' && !running) { running = true; runes.surge.x = 1; } else if (phase === 'idle' && running) { running = false; due = 0; runes.fill.x = 0; } tram.set(phase === 'warn' ? p * M.warn : phase === 'active' ? M.warn + p * M.dur : null);
    },
    onLamp(h, age) { dial.lamp(h, age); star.health(h, age); },
    dispose() { engine.backdrop.level = was; isle.dispose(); star.dispose(); runes.dispose(); if (U.tWater.value === water.fields.surface.texture) U.tCaustics.value = net; water.dispose(); mirror.dispose(); volume.dispose(); built.dispose(); fl.dispose(); paving.sheet.dispose(); paving.paint.dispose(); paving.field.dispose(); skin.dispose(); tram.dispose(); },
    beauty: [
      { pos: [-9, 7.4, 51], look: [2.5, -0.4, 0], fov: 36, day: 0.44, aperture: 0.05, focus: 48 },
      { pos: [19, 4.2, 13], look: [6, 3, -1], fov: 40, day: 0.72, aperture: 0.12, focus: 18 },
      { pos: [-41, 5.2, 30], look: [-4, 1.6, -6], fov: 38, day: 0.4, aperture: 0.05, focus: 46 },
      { pos: [3.5, 7.6, -2], look: [9.6, 10.6, -20], fov: 40, day: 0.72, aperture: 0.08, focus: 19 },
    ],
  };
};
