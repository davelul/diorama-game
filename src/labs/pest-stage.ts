/** Where the monsters have their picture taken: a small floating island in good light, made of the shared island parts. `?lab=pests&bg=isle` (radius `&isle=7`, hue of the light `&hue=aether|dusk|ember|frost`). */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { Air, CRYSTAL_HUES, Crystals, islet, Paint, paintMaterial, ROCK_LOOKS, Rocks, Spill, type CrystalHue } from '@/kit/island';
import type { Engine } from '@/render/engine';
import type { AtmoKey } from '@/levels/types';

export interface PestStage { group: THREE.Group; height(x: number, z: number): number; dispose(): void }
export function pestStage(engine: Engine, r = 7, hue: CrystalHue = 'aether'): PestStage {
  const R = new Rng('monster stage'), rocks = new Rocks(R.fork('rock')), paint = new Paint(R.fork('green')), crystals = new Crystals(R.fork('crystal')), spill = new Spill(R.fork('spill')), air = new Air(), turf: [string, string] = ['#2c7f6c', '#6fae5c'], glow = CRYSTAL_HUES[hue].glow, kit = { rocks, paint, crystals, spill, air }, group = new THREE.Group();
  islet(R.fork('main'), kit, { x: 0, y: -0.75, z: 0, r: r * 0.97, bob: 0, crystal: false }, { turf: false, glow: null, lite: false }); paint.bob = 0;
  const ground = paint.cap({ at: [0, -0.25, 0], r: r * 1.04, colors: turf, seg: 44, hang: 0.7, rise: 0.25 }), height = (x: number, z: number): number => (Math.hypot(x, z) < r * 1.05 ? ground(x, z) : -20);
  const put: [number, number, number][] = []; for (let i = 0; i < 70; i++) { const a = i * 2.39996, d = r * (0.34 + 0.63 * Math.sqrt(R.next())), x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > r * 0.35 && Math.abs(x) < r * 0.4) continue; put.push([x, ground(x, z), z]); } paint.tufts(put, 0.34, turf, ['#ffffff', '#ffe08a', '#ff9ccb']);
  for (const [a, k] of [[-2.35, 1], [-0.72, 0.72], [-2.9, 0.5]] as const) { const x = Math.cos(a) * r * 0.80, z = Math.sin(a) * r * 0.80; crystals.cluster({ at: [x, ground(x, z) - 0.1, z], dir: [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], r: r * 0.050 * k, len: r * 0.34 * k, n: 6, glow: 1.3 }); air.halo(x, ground(x, z) + r * 0.14 * k, z, r * 0.5 * k, glow, 0.8); }
  for (const o of [{ x: -15, y: -1.5, z: -20, r: 4.2, tree: 2, crystal: true }, { x: 17, y: 1.5, z: -26, r: 5, tree: 1, tower: 6, roof: '#3a66b8', fall: true }, { x: -2, y: -5, z: -34, r: 5, tree: 2, lantern: true }, { x: 27, y: -4, z: -14, r: 3.4, tree: 1, crystal: true }, { x: -29, y: 2, z: -32, r: 6, tree: 2, tower: 7, roof: '#b0485e' }]) islet(R.fork(`${o.x}`), kit, o, { turf, glow, lite: false, bloom: '#ff9ccb' });
  for (let i = 0; i < 26; i++) { const a = R.next() * 6.283, d = r * R.range(0.5, 1.4); air.mote(Math.cos(a) * d, R.range(-3, 0), Math.sin(a) * d, R.range(3, 7), i % 3 ? glow : '#ffe2a0', R.range(0.04, 0.08)); }
  void paintMaterial; const meshes = [rocks.build(ROCK_LOOKS.loam, crystals.glows, 3), paint.build(), crystals.build(hue), ...(spill.falls.length ? [spill.build(engine)] : []), air.build()]; for (const m of meshes) { m.frustumCulled = false; group.add(m); } group.userData.noFit = true;
  const fit = new THREE.Mesh(new THREE.BoxGeometry(r * 2.1, 6, r * 2.1).translate(0, 2, 0)); fit.layers.set(31); fit.userData.fit = true; engine.setContent(fit); // what the shadows must cover
  return { group, height, dispose: () => { for (const m of meshes) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } engine.setContent(null); group.removeFromParent(); } };
}
/** light for pictures: a clear morning from the side, gold of evening, blue night lit from behind */
export const STAGE_LIGHT = (d: AtmoKey): AtmoKey[] => [
  { ...d, t: 0, sunAz: 38, sunEl: 40, sunColor: '#fff0cf', sunI: 3.5, skyTop: '#3f86e6', skyMid: '#8fd0ff', skyLow: '#e6f4ff', skyI: 1.15, fog: { ...d.fog, color: '#cfe8ff', density: 0.003 }, clouds: 0, back: { top: '#bfe0ff', low: '#7fb0ea' } },
  { ...d, t: 0.45, sunAz: 40, sunEl: 27, sunColor: '#ffb870', sunI: 3.8, skyTop: '#5a5ec0', skyMid: '#ffae8c', skyLow: '#ffe0a6', skyI: 1.05, fog: { ...d.fog, color: '#ffc9a0', density: 0.004 }, clouds: 0, back: { top: '#ffb89a', low: '#8a6ac0' } },
  { ...d, t: 0.75, sunAz: -60, sunEl: 40, sunColor: '#8fb0ff', sunI: 1.3, skyTop: '#0d1640', skyMid: '#26407c', skyLow: '#4a66a4', skyI: 0.7, night: 1, fog: { ...d.fog, color: '#3a5490', density: 0.004 }, clouds: 0, back: { top: '#22386e', low: '#121c40' } },
];
