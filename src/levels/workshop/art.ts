/**
 * 12 · The Star Forge: the last fortress, where every Hearth in the sky was hammered out.
 *   land.ts where things stand (shared with def.ts) · stuff.ts stone, gold, copper · shine.ts everything that is light · floor.ts the floor with the map of the islands · hours.ts the day
 *   hall.ts the sunken hall · bastion.ts ramps, bastion, bridge of light, mould, quench · crown.ts the Hearth's tower and its rings · crane.ts · backrow.ts beacon, crucible, star glass · props.ts · works.ts the two wonders
 *   gates.ts · isle.ts the island, the ruin behind, the forge in the cliff · sky.ts the broken ring, falling stars
 */
import * as THREE from 'three';
import { Batch } from '@/kit';
import { buildPlinth } from '@/kit/plinth';
import { Motes } from '@/render/water';
import { Hearth } from '@/view/hearth';
import type { ArtBuilder } from '../types';
import { backrow } from './backrow';
import { bastion, bridge, mould, quench } from './bastion';
import { AIM, HEAD, craneHead, craneTower } from './crane';
import { FOOT, crown, rings } from './crown';
import { MAP, layFloor } from './floor';
import { gateways } from './gates';
import { hall } from './hall';
import { HOURS } from './hours';
import { ISLE, dress, ramparts } from './isle';
import { LAMP, PROPS, height } from './land';
import { props } from './props';
import { Shine, lookOfLight } from './shine';
import { sky } from './sky';
import { works } from './works';

export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(); group.name = 'workshop'; const breathe = (): Promise<void> => new Promise((r) => setTimeout(r)), look = lookOfLight();
  const floor = layFloor(look); group.add(floor.mesh); await breathe();
  // the map glows where the sky has been won back. Without word from the game: everywhere but here
  group.userData.saved = (ids: readonly string[]): void => MAP.forEach((m, i) => { floor.saved[i] = ids.includes(m.id) ? 1 : 0; });
  const b = new Batch({ seed: 'star forge', ground: height }), s = new Shine(); hall(b, s); bastion(b, s); bridge(b, s); mould(b, s); const { steam } = quench(b, s); await breathe();
  crown(b, s); b.at([LAMP.x, LAMP.y, LAMP.z], () => rings(b)); craneTower(b, s); const row = backrow(b, s); props(b, s); const gates = gateways(b, s, def, engine); await breathe();
  const T = PROPS.lampBase; let headLight!: Shine; b.node('crane', [T.x, HEAD, T.z], AIM, (b) => { headLight = craneHead(b); }); const two = works(b, s, look, def); const built = b.build(); group.add(built.group); built.install(engine); await breathe();
  const crane = built.nodes.crane; crane.add(headLight.mesh(look, 'crane light')); two.mount(built); group.add(two.group, s.mesh(look, 'light'), gates.group);
  const hearth = Hearth.for(engine, def, FOOT); group.add(hearth.group);
  // outside the rim: nothing of it throws a shadow on the ground
  const out = new Batch({ seed: 'ramparts', ground: null }), far = new Shine(); ramparts(out, far); const wall = out.build(), ruin = new THREE.Group(); ruin.name = 'ramparts'; ruin.add(wall.group, far.mesh(look, 'ramparts light')); ruin.traverse((o) => { o.castShadow = false; o.userData.noFit = o.userData.noContact = true; }); ruin.userData.noFit = ruin.userData.noContact = true; group.add(ruin); await breathe();
  const isle = buildPlinth(engine, def, { strata: 'loam', island: { ...ISLE, dress: dress([]) } }); group.add(isle.group); const above = sky(); group.add(above.group);
  const puff = new Motes(engine, { kind: 'steam', count: 9, from: steam[0], to: steam[1], jitter: 0.12, vel: [0.26, 0.80, -0.12], spread: 0.16, life: 2.4, size: 0.66, opacity: 0.34, color: '#eef1ff' }), sparks = new Motes(engine, { kind: 'embers', count: 26, from: [row.rim[0] - 1, row.rim[1], row.rim[2]], to: [row.rim[0] + 1, row.rim[1], row.rim[2]], jitter: 0.8, vel: [0, 1.3, 0], spread: 0.5, life: 2.6, size: 0.1, opacity: 1, color: '#ffdc8a' }); group.add(puff.object, sparks.object);
  group.updateMatrixWorld(true); floor.feet(def, group, [hearth.group, two.group, crane, isle.group, ruin, above.group, puff.object, sparks.object]);
  // at night the falls shine by their own light all the way down: the kit lets them go out in the haze
  const tones = ((): { c: THREE.Color; by: THREE.Color }[] => { const o = isle.group.getObjectByName('island-spill') as THREE.Mesh | undefined, u = (o?.material as THREE.ShaderMaterial | undefined)?.uniforms; return u ? ['uT0', 'uT1', 'uT2'].filter((k) => u[k]).map((k) => ({ c: u[k].value as THREE.Color, by: (u[k].value as THREE.Color).clone() })) : []; })();
  const off = [engine.backdrop.glow(2.9, -8, 30, 16, '#ffb050', 0.7)]; let jerk = 9;
  return {
    group, gates, atmosphere: HOURS, wind: { dir: 70, strength: 0.34, gust: 0.4 }, weather: [{ kind: 'stars', amount: (d) => (d > 0.5 ? 0.35 : 0.18) }],
    update(dt, t, _day, night) { look.tick(engine); built.update(dt, t, night); wall.update(dt, t, night); two.update(dt); hearth.update(dt); above.update(t); tones.forEach((q, i) => { const n = night; q.c.setRGB(q.by.r * (1 + n * [0.3, 1.3, 1.1][i]), q.by.g * (1 + n * [0.05, 0.7, 0.5][i]), q.by.b * (1 - n * [0.5, 0.35, 0.3][i]), THREE.LinearSRGBColorSpace); }); jerk += dt; crane.rotation.set(0, AIM + 0.012 * Math.sin(t * 0.23) + 0.05 * Math.exp(-jerk * 1.6) * Math.sin(jerk * 9), 0); },
    onMech(i, phase, p) { two.onMech(i, phase, p); if (i === 1 && phase === 'active' && p < 0.1) jerk = 0; },
    onLamp(hp, age) { hearth.health(hp, age); },
    dispose() { for (const f of off) f(); built.dispose(); wall.dispose(); floor.dispose(); isle.dispose(); hearth.dispose(); above.dispose(); two.dispose(); look.material.dispose(); },
    beauty: [
      { pos: [-34, 15, 74], look: [0, 1.5, -6], fov: 42, day: 0.1 },                                          // all of it, in the morning
      { pos: [-6, 5.2, 9], look: [10.5, 7.0, -18], fov: 46, day: 0.36, focus: 26, aperture: 0.08 },           // from the map of the islands up to the star
      { pos: [6.5, 3.0, -9.5], look: [15.5, 7.6, -17], fov: 50, day: 0.74, focus: 12, aperture: 0.12 },       // the last Hearth, its rings, and the hook that still waits
      { pos: [36, 22, 52], look: [2, 3, -12], fov: 40, day: 0.8 },                                            // night: everything is lit from inside
    ],
  };
};
