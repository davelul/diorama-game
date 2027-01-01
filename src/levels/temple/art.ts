/**
 * 6 · Drowned Temple: the island. land.ts is the plan; this file puts it together and keeps things moving.
 *   stone.ts gathers what was built: carve.ts signs and faces · masonry.ts causeways and daises · temple.ts the temple and the hands that hold the Hearth · wonders.ts what the sky has done to it · runes.ts the star script · sluice.ts the gate and its flood
 *   isle.ts what hangs under, beside and over it · fig.ts, jungle.ts what grows · life.ts, flyers.ts what moves · light.ts the day
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Motes, createStream, createWater, createWaterfall, type Obstacle } from '@/render/water';
import { buildTerrain, mask as m, type Mask } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { Batch } from '@/kit';
import { topId } from '@/kit/materials';
import { U } from '@/render/shared';
import { damp, smooth } from '@/core/math';
import { patchMaterial, type Patch } from '@/render/patch';
import { COURT, bored, DAISES, FALL_L, FALL_R, GATE, HEADS, RESERVOIR, SUNKEN, TEMPLE, TIERS, WATER_Y, basinD, damLocal, ground, inland, masonry, wet } from './land';
import { chisel } from './carve';
import { Hearth } from '@/view/hearth';
import { BOAT, build, elder } from './stone';
import { ISLE, grow } from './isle';
import { BREATH, openMouth, write } from './wonders';
import { Ready, Runes } from './runes';
import { flyers } from './flyers';
import { Sluice } from './sluice';
import { gates as raise } from './gates';
import { jungle } from './jungle';
import { DAYLIGHT } from './light';
import { bubbles, butterflies, fish, rainbow } from './life';

/**
 * Everything that is moss or lawn here goes through the same two pots: warm olive and a cooler, deeper green, side by side with a drawn edge; in the shade both lean to blue-green.
 * It reads the finished paint, so brush strokes stay; stone, sand and leaf litter are not green enough to be touched.
 */
const GREEN: Patch = { key: 'temple-green6', uniforms: { tNoiseT: U.tNoise }, fragPars: 'uniform sampler2D tNoiseT; float tMoss;',
  fragColor: /* glsl */`float mg = max(diffuseColor.g, 1e-3); tMoss = smoothstep(0.40, 0.60, (diffuseColor.g - diffuseColor.b)/mg)*smoothstep(1.04, 0.94, diffuseColor.r/mg);
    if (tMoss > 0.01) { float lu = 0.64*(1.0 - exp(-dot(diffuseColor.rgb, vec3(0.25, 0.65, 0.10))/0.42)), w = textureLod(tNoiseT, vWPos.xz*0.046, 0.0).r*0.8 + textureLod(tNoiseT, vWPos.xz*0.15 + 0.3, 0.0).g*0.2, e = fwidth(w)*0.7 + 0.004;
      diffuseColor.rgb = mix(diffuseColor.rgb, lu*mix(vec3(0.62, 1.22, 0.48), vec3(0.82, 1.28, 0.44), smoothstep(0.5 - e, 0.5 + e, w)), tMoss*0.92);
      // cushions: little round tops with the light on one side of them, drawn, so that no patch of moss is a flat piece of paper
      float c0 = textureLod(tNoiseT, vWPos.xz*0.42, 0.0).g, c1 = textureLod(tNoiseT, vWPos.xz*0.42 + vec2(0.030, 0.022), 0.0).g, d = c0 - c1, q = fwidth(d) + 0.006; diffuseColor.rgb *= mix(1.0, 1.0 - 0.17*smoothstep(0.055 - q, 0.055 + q, d) + 0.13*smoothstep(0.055 - q, 0.055 + q, -d), tMoss); }`,
  fragLight: 'reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.72, 1.0, 1.18), tMoss);' };
/** Where moss lies on a block it hangs over the rim in tufts: blades of different length, in bunches, down to a hand's breadth. */
const TUFTS: Patch = { key: 'temple-tufts', fragColor: /* glsl */`vec3 tn = normalize(vWNrm); if (abs(vKSurf.z - ${topId('moss').toFixed(1)}) < 0.5 && vKSurf.w > 20.0 && abs(tn.y) < 0.62 && vKEdge.x < 0.6) {
    float al = abs(tn.x) > abs(tn.z) ? vWPos.z : vWPos.x, b1 = textureLod(tNoiseT, vec2(al*0.085, vWPos.y*0.02 + 0.31), 0.0).r, c1 = al*5.2 + b1*2.0, id = floor(c1), f = abs(fract(c1) - 0.5)*2.0, h = fract(sin(id*12.9898)*43758.5453);
    float am = vKSurf.w/255.0, bunch = smoothstep(0.62 - am*0.42, 0.74 - am*0.42, b1), len = bunch*(0.07 + 0.20*h*h + 0.10*b1)*(1.0 - 0.8*f*f) - 0.004, e = fwidth(vKEdge.x)*0.8 + 0.003, k = smoothstep(len + e, len - e, vKEdge.x)*step(0.01, bunch);
    diffuseColor.rgb = mix(diffuseColor.rgb*mix(vec3(1.0), vec3(0.66, 0.70, 0.80), smoothstep(len + 0.07 + e, len + 0.07 - e, vKEdge.x)*step(0.01, bunch)), mix(vec3(0.20, 0.33, 0.12), vec3(0.33, 0.38, 0.12), step(0.5, h)), k); }` };
/** own copies of materials with more patches on top */
function repaint(root: THREE.Object3D, hit: (m: THREE.Mesh) => boolean, ...patch: Patch[]): THREE.Material[] {
  const made = new Map<THREE.Material, THREE.MeshStandardMaterial>(); root.traverse((o) => { const mesh = o as THREE.Mesh; if (!mesh.isMesh || !hit(mesh)) return; const src = mesh.material as THREE.MeshStandardMaterial; let m = made.get(src);
    if (!m) { m = new THREE.MeshStandardMaterial({ side: src.side, roughness: src.roughness, metalness: src.metalness }); Object.assign(m.userData, src.userData); const q = m as unknown as Record<string, unknown>, s = src as unknown as Record<string, unknown>; if (s.defaultAttributeValues) q.defaultAttributeValues = s.defaultAttributeValues; m.onBeforeRender = src.onBeforeRender; m.name = src.name + '+green'; patchMaterial(m, ...((src.userData.patches as Patch[]) ?? []), ...patch); made.set(src, m); } mesh.material = m; }); return [...made.values()];
}

const pause = (): Promise<void> => new Promise((r) => setTimeout(r));

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(); group.name = 'temple'; const laps: string[] = []; let T = performance.now(); const lap = (n: string): void => { const t = performance.now(); laps.push(`${n} ${(t - T).toFixed(0)}`); T = t; };
  // --- ground: dark leaf mould and moss on land, pale coral sand under the lagoon, warm wet rock where it is steep
  const under: Mask = (x, z, h) => smooth(0.05, -0.35, h) * (basinD(x, z) > -0.6 ? 0.3 : 1);
  const land = buildTerrain(engine, def, { ground: bored, road: null, plot: null, layers: [
    { tex: 'grass', tint: '#b4d0a4' },
    { tex: 'moss', tint: '#9cc98a', mask: m.patches(0.05, 0.6, 0.08, 2) },
    { tex: 'rock', tint: '#efe5cb', scale: 1.3, mask: m.any(m.onSlope(0.8, 1.2), (x, z) => smooth(-1.2, 0, basinD(x, z))) },
    { tex: 'coralSand', tint: '#ece8cf', mask: m.any(under, m.shore(-0.5, 0.26, 0.1)) },
  ], macro: { a: '#fbf6d8', b: '#c4e2d0', amount: 0.32 } });
  { const mt = land.mesh.material as THREE.MeshStandardMaterial; patchMaterial(mt, ...(mt.userData.patches as Patch[]), GREEN); }
  group.add(land.group); lap('ground'); await pause();

  // --- stone
  const obstacles: Obstacle[] = [], b = new Batch({ seed: 'temple', ground: (x, z) => Math.max(ground(x, z), masonry(x, z) - 0.02) });
  chisel.fine = { low: 0.4, medium: 0.55, high: 0.75, ultra: 1 }[engine.quality.name] ?? 1; const { solids, lips } = build(b); for (const [x, z, r] of solids) obstacles.push({ x, z, r }); for (const k of HEADS) if (inland(k.x, k.z) < 0) obstacles.push({ x: k.x, z: k.z, r: 0.95 * k.s });
  for (const d of DAISES) land.shade(d.x, d.z, d.r + 2, 0.5); land.shadeBox(TEMPLE.x, TEMPLE.z, 9.6, 7, TEMPLE.rot, 1.2, 0.6); land.shadeBox(GATE.x, GATE.z, 6.5, 1, GATE.yaw, 1, 0.6);
  const built = b.build(); group.add(built.group); if (built.nodes.halo) built.nodes.halo.userData.noFit = true; built.install(engine); const own = repaint(built.group, (k) => k.name === 'batch:solid', TUFTS, GREEN);
  // the eldest face hangs in the flank, out of the light and the shadow map of the ground
  const deep = new Batch({ seed: 'elder', ground: null, castShadow: false }); elder(deep); const old = deep.build(); old.group.name = 'elder'; old.group.userData.noFit = true; old.group.userData.noContact = true; group.add(old.group); own.push(...repaint(old.group, (k) => k.name === 'batch:solid', TUFTS, GREEN));
  const gates = raise(engine, def); own.push(...repaint(gates.group, (k) => k.name === 'batch:solid', TUFTS, GREEN)); /* the same two as the masonry: one program */ group.add(gates.group); lap('stone'); await pause();
  const green = jungle(engine, def, land, rng); own.push(...repaint(green, (k) => (k.material as THREE.Material).name === 'land-rock', GREEN)); group.add(green); lap('jungle'); await pause();

  // --- water: the lagoon, two streams that jump, and the basin behind the dam
  // for the solver the dam is simply a wall: no film of lagoon on its far side or in the gate
  const lagoonBed = (x: number, z: number): number => { const [lx, lz] = damLocal(x, z); return lz < 0.95 && lx > -5.7 && lx < 9 || basinD(x, z) > -1.5 && lz < 1 ? 5 : wet(x, z); };
  const water = createWater(engine, { kind: 'lagoon', tones: ['#b6f2de', '#5fdccb', '#27b2c4', '#1f86ac'], clear: 1.7, steps: [0.3, 0.8, 1.6], ripple: 0.045, caustics: 3, foam: 0.4, foamLife: 2.3, bed: lagoonBed, waterY: WATER_Y, bounds: def.bounds, swell: { dir: 196, amp: 0.05 }, obstacles, runup: 1.6, side: false }); group.add(water.group); (water.caustics.u.uFocus as { value: number }).value = 2.5; group.userData.water = water;
  const gate = new Sluice(engine, built.nodes, water, def.bounds); group.add(gate.group);
  const lip = (f: typeof FALL_L, back: [number, number]): [number, number][] => { const a = (f.dir * Math.PI) / 180; return [back, [f.x - Math.sin(a) * 3.2, f.z - Math.cos(a) * 3.2], [f.x + Math.sin(a) * 0.1, f.z + Math.cos(a) * 0.1]]; };
  const brooks = [createStream(engine, { path: lip(FALL_L, [-22.0, -24.4]), width: 3.2, bed: ground, depth: 0.32, speed: 1.5, kind: 'lagoon', fade: { start: 0.9, end: 0.25 } }), createStream(engine, { path: lip(FALL_R, [21.9, -24.6]), width: 2.7, bed: ground, depth: 0.32, speed: 1.4, kind: 'lagoon', fade: { start: 0.9, end: 0.25 } })];
  const falls = [createWaterfall(engine, { x: FALL_L.x, y: FALL_L.y, z: FALL_L.z, dir: FALL_L.dir, width: FALL_L.w, bottomY: RESERVOIR.y, speed: 1.35, flow: 0.92, breakup: 0.85, kind: 'lagoon', into: gate.basin, rate: 0, mist: 1.2 }), createWaterfall(engine, { x: FALL_R.x, y: FALL_R.y, z: FALL_R.z, dir: FALL_R.dir, width: FALL_R.w, bottomY: WATER_Y, speed: 1.3, flow: 0.85, breakup: 0.9, kind: 'lagoon', into: water, rate: 0.2, mist: 1.1 })];
  // thin side veils: water never keeps to one path
  if (engine.quality.name !== 'low') for (const [f, side, w, drop] of [[FALL_L, 2.2, 0.8, 0.6], [FALL_R, -1.85, 0.65, 0.5]] as const) { const a = (f.dir * Math.PI) / 180; falls.push(createWaterfall(engine, { x: f.x + Math.cos(a) * side + Math.sin(a) * 0.5, z: f.z - Math.sin(a) * side + Math.cos(a) * 0.5, y: f.y - drop, dir: f.dir, width: w, bottomY: f === FALL_L ? RESERVOIR.y : WATER_Y, speed: 0.75, flow: 0.72, breakup: 1, kind: 'lagoon', mist: 0, pool: false })); }
  for (const l of engine.quality.name === 'low' ? lips.filter((_, i) => i % 2 === 0) : lips) falls.push(createWaterfall(engine, { ...l, width: l.w, bottomY: l.to, speed: 0.6, flow: 0.8, breakup: 0.7, kind: 'lagoon', mist: 0, pool: false }));
  for (const s of [...brooks, ...falls]) group.add(s.group);
  lap('water'); await pause();

  // --- the island that carries it: the edge with its bites, the root, the springs, crystal (isle.ts)
  const isle = buildPlinth(engine, def, { strata: 'jungle', island: { ...ISLE, water, trim: [land.group, water.group], dress: grow } }); group.add(isle.group); lap('island'); await pause();

  // --- the Hearth between its two hands, the signs that answer it, and the company it keeps
  const hearth = Hearth.for(engine, def, TIERS[0].y1); group.add(hearth.group); const runes = new Runes({ hue: '#4df5dc', cut: '#18302f', lift: [0, 0.36, 0, 0] }); write(runes); { const m = runes.build(); m.renderOrder = 5; /* over the flood and its spray */ group.add(m); } const ready = new Ready(def.mechs[0].cd), breath = new Motes(engine, { kind: 'mist', count: 84, from: BREATH.at, jitter: 0.3, vel: [BREATH.to[0] * 6.8, BREATH.to[1] * 6.8 - 0.4, BREATH.to[2] * 6.8], spread: 1.5, size: 1.0, opacity: 0.3, life: 1.5 }); breath.amount = 0; group.add(breath.object);
  const drakes = engine.quality.name === 'low' ? null : flyers('drakes', { n: 4, c: [0, -11, -10], rx: 49, rz: 47, secs: 130, size: 1.25, sway: 4.5 }); if (drakes) group.add(drakes);
  group.add(rainbow([FALL_L.x + 2.2, 2.6, FALL_L.z + 3.8], 6, 0.2)); group.add(butterflies([[-14, 1.6, 5.4], [8.6, 1.5, 4.6], [22.6, 2.4, 0.4], [-9, 2.4, -11]], 3)); group.add(fish([{ at: [COURT.x + 0.6, -0.72, COURT.z], r: 2.9, n: 14, color: ['#ffb43c', '#ffd27a', '#ff8a2a'], size: 0.95 }, { at: [6.0, -0.9, 8.6], r: 2.2, n: 9, color: ['#8fd6ff', '#cfeeff'], size: 0.8 }, { at: [2.5, -1.2, 23.2], r: 1.7, n: 12, color: ['#ff9c5a', '#ffd9a0'], size: 0.9 }]));
  group.add(bubbles([SUNKEN.x + 0.35, ground(SUNKEN.x, SUNKEN.z) + 0.75, SUNKEN.z + 0.25], WATER_Y));
  const dayFoam = (water.uniforms.uFoamTint.value as THREE.Color).clone(), biolume = new THREE.Color(0.35, 2.6, 2.3), /* while the breath runs the whole road is foam: then the light keeps to drawn strokes, so that road and monsters can be made out */ roadfoam = new THREE.Color(0.46, 1.12, 1.12), foam = new THREE.Color(), paint = water.uniforms.uTone.value as THREE.Vector3[], turquoise = paint.map((v) => v.clone()), jade = ['#b2f2c8', '#5cd8b4', '#2baa9e', '#207f88'].map((c) => new THREE.Vector3(...new THREE.Color(c).toArray())); let hp = 1, gasp = 0, want = 0;
  const boat = water.floater(built.nodes.boat, { ...BOAT, span: 1.3 });

  lap('rest'); if (import.meta.env.DEV) console.info(`[v] temple built, ms: ${laps.join(' · ')}`);

  return {
    group, gates, atmosphere: DAYLIGHT, wind: { dir: 30, strength: 0.22, gust: 0.35 }, wetness: 0.12,
    weather: [{ kind: 'pollen', amount: (d) => (d < 0.55 ? 0.4 : 0) }, { kind: 'fireflies', amount: (d) => smooth(0.5, 0.64, d) * smooth(0.99, 0.93, d) * 0.9, color: '#9dffd0' }],
    update(dt, t, day, night) { water.update(dt, t); gate.update(dt, t); for (const s of brooks) s.update(dt, t); for (const f of falls) f.update(dt, t); built.update(dt, t, night); hearth.update(dt);
      boat.update(dt);
      // a low copper sun under a blue sky would turn the lagoon ink blue: lean the water itself towards jade for that hour
      { const k = smooth(0.24, 0.4, day) * smooth(0.68, 0.56, day); for (let i = 0; i < 4; i++) paint[i].lerpVectors(turquoise[i], jade[i], k); }
      // after dark whatever stirs the lagoon lights it
      (water.uniforms.uFoamTint.value as THREE.Color).copy(dayFoam).lerp(foam.copy(biolume).lerp(roadfoam, smooth(0, 0.35, runes.fill.y)), smooth(0.55, 1, night));
      // the great face lets go of its breath, the signs along the way fill with what runs past them, and then it has to draw it in again
      gasp = damp(gasp, want, want > gasp ? 5 : 1.6, dt); openMouth(built.nodes.mouth, gasp); breath.amount = smooth(0.25, 0.9, gasp); const f = runes.fill, run = gate.front; f.x = ready.update(dt); f.y = damp(f.y, run, run > f.y ? 9 : 1.1, dt); f.z = damp(f.z, hp, 3, dt); f.w = smooth(0.45, 0.95, night) * 0.9; runes.surge.x = gasp; runes.surge.y = gasp * 0.6;
    },
    onLamp(h, age) { hp = h; hearth.health(h, age); },
    onMech(_i, phase, p) { gate.onMech(phase, p); ready.on(phase, p); want = phase === 'warn' ? smooth(0, 0.35, p) : phase === 'active' ? 1 - smooth(0.55, 0.8, p) : 0; },
    dispose() { gate.dispose(); water.dispose(); land.dispose(); built.dispose(); old.dispose(); isle.dispose(); hearth.dispose(); runes.dispose(); drakes?.dispose(); for (const q of own) q.dispose(); },
    beauty: [
      { pos: [-19, 12.5, 57], look: [-1.5, 0.6, 2], fov: 34, day: 0.1, aperture: 0.2 },
      { pos: [7.5, 7.6, 2.5], look: [2.6, 5.9, -16], fov: 36, day: 0.56, aperture: 0.35 },
      { pos: [46, 3.5, 34], look: [2, 0.5, -3], fov: 30, day: 0.4, aperture: 0.15 },
      { pos: [-3.5, 4.6, 6.5], look: [-14, 2.8, -7], fov: 34, day: 0.42, aperture: 0.7 },
    ],
  };
};
