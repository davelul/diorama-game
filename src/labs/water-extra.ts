/** Waterfall / stream / lava scenes for the water lab (`?lab=water&kind=waterfall|stream|lava`). */
import * as THREE from 'three';
import type { Bounds } from '@/levels/types';
import { fbm2, lerp, smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { createLava, createStream, createWater, createWaterfall, type Obstacle, type PathPoint } from '@/render/water';
import type { Engine } from '@/render/engine';

type Cam = [number, number, number, number?, number?, number?, number?];
interface Kit { slab: (b: Bounds, h: (x: number, z: number) => number, d: number, n?: number) => THREE.Group; rock: (rng: Rng, r: number, x: number, y: number, z: number, c?: string) => THREE.Mesh; box: (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => THREE.Mesh; mat: (c: string, r: number, ...p: any[]) => THREE.Material; stone: any }
export function fluidExtras(engine: Engine, root: THREE.Group, kind: string, p: URLSearchParams, up: ((dt: number, t: number) => void)[], k: Kit): Cam {
  const rng = new Rng('fluids'), bounds: Bounds = { type: 'rect', hx: 13, hz: 11, r: 1.8 }, w = window as any;
  if (kind === 'waterfall') {
    const lip = 5.2, X = 0.5, Zc = -4.2, bed = (x: number, z: number): number => { const e = Zc + fbm2(x * 0.35, 2, 3) * 1.0 * smooth(1.6, 3.2, Math.abs(x - X)); const cliff = smooth(e + 0.25, e - 0.35, z), d = Math.hypot((x - X) * 0.8, z - 1.5) + fbm2(x * 0.2, z * 0.2) * 2; const low = lerp(-1.9, 1.0, smooth(3.5, 9.5, d)) + fbm2(x * 0.5, z * 0.5) * 0.15; const outlet = smooth(2.2, 0.8, Math.abs(x - 3 - z * 0.12)) * smooth(2, 6, z); const chan = smooth(1.9, 1.2, Math.abs(x - X)) * 0.42; return lerp(lerp(low, Math.min(low, -0.75), outlet), lip + 0.35 + fbm2(x * 0.4, z * 0.4) * 0.35 - chan, cliff); };
    root.add(k.slab(bounds, bed, 4.6, 260)); const obstacles: Obstacle[] = [];
    for (const [x, z, r] of [[-2.6, -1.9, 1.0], [3.4, -2.3, 1.2], [4.6, 0.4, 0.7], [-3.9, 0.8, 0.6], [1.2, 1.4, 0.5]]) { root.add(k.rock(rng, r, x, -0.15, z)); obstacles.push({ x, z, r: r * 0.95, top: r * 0.7 }); }
    for (const [x, y, z, r] of [[-2.0, 4.9, -4.5, 0.9], [2.9, 5.0, -4.6, 0.8], [-2.8, 2.6, -4.0, 1.2], [3.6, 2.2, -4.1, 1.3], [0.6, 1.2, -4.5, 0.8]]) root.add(k.rock(rng, r, x, y, z));
    const lake = createWater(engine, { kind: 'lake', bed, waterY: 0, bounds, obstacles, edges: { '+z': 'open' } }); root.add(lake.group);
    const river = createStream(engine, { kind: 'lake', path: [[X - 0.6, lip + 0.24, -11], [X + 0.2, lip + 0.20, -8], [X, lip + 0.14, -4.75]], width: 3.0, bed, speed: 1.2, cut: 'start', fade: { end: 0.25 } }); root.add(river.group);
    const fall = createWaterfall(engine, { x: X, y: lip + 0.12, z: -4.75, dir: 0, width: 2.6, bottomY: 0, speed: +(p.get('speed') ?? 1.3), flow: +(p.get('flow') ?? 1), breakup: +(p.get('breakup') ?? 0.6), into: lake }); root.add(fall.group); lake.addSource({ x: 4, z: 9.6, r: 1.2, rate: -1.0 });
    w.__water = lake; w.__fall = fall; up.push((dt, t) => { river.update(dt, t); fall.update(dt, t); lake.update(dt, t); }); return [18, 24, 34, 0, 1.6, -1, 30];
  }
  if (kind === 'stream') {
    const pts: PathPoint[] = [[-9, -11], [-6.5, -7], [-1.5, -4.6], [2.6, -2.2], [1.4, 1.6], [-2.4, 4.2], [-1.2, 7.8], [1.5, 11]], c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal').getSpacedPoints(160);
    const near = (x: number, z: number): [number, number] => { let b = 1e9, i0 = 0; for (let i = 0; i < c.length; i++) { const d = (c[i].x - x) ** 2 + (c[i].z - z) ** 2; if (d < b) { b = d; i0 = i; } } return [Math.sqrt(b), i0 / 160]; };
    const prof = (s: number): number => 2.6 - 1.1 * s - 0.9 * smooth(0.30, 0.40, s) - 0.8 * smooth(0.62, 0.70, s), bed = (x: number, z: number): number => { const [d, s] = near(x, z); const hill = prof(s) + 0.75 + smooth(1.5, 8, d) * 1.6 + fbm2(x * 0.22, z * 0.22, 3) * 0.7; return lerp(prof(s) - 0.02 + fbm2(x * 1.2, z * 1.2) * 0.12, hill, smooth(0.9, 2.1, d + fbm2(x * 0.7, z * 0.7) * 0.35)); };
    root.add(k.slab(bounds, bed, 3.2, 260)); const rocks: { x: number; z: number; r: number }[] = []; for (const [s, l, r] of [[0.12, 0.3, 0.32], [0.24, -0.5, 0.42], [0.36, 0.45, 0.5], [0.40, -0.7, 0.36], [0.50, 0.1, 0.45], [0.60, -0.4, 0.3], [0.66, 0.6, 0.5], [0.72, -0.25, 0.4], [0.85, 0.4, 0.38]]) { const i = Math.round(s * 160), a = c[i], b = c[Math.min(160, i + 1)], t = Math.hypot(b.x - a.x, b.z - a.z), x = a.x - ((b.z - a.z) / t) * l, z = a.z + ((b.x - a.x) / t) * l; root.add(k.rock(rng, r * 1.05, x, prof(s) + 0.28, z)); rocks.push({ x, z, r }); }
    const st = createStream(engine, { kind: 'lake', path: pts, width: 3.6, bed, depth: 0.42, speed: +(p.get('speed') ?? 1.2), rocks, cut: 'both' }); root.add(st.group); w.__stream = st; up.push((dt, t) => st.update(dt, t));
    const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12), new THREE.MeshStandardMaterial({ color: '#c4402a', roughness: 0.4 })); buoy.castShadow = true; root.add(buoy); const v = new THREE.Vector2(); buoy.position.set(-8.6, 3, -10); up.push((dt) => { st.velocityAt(buoy.position.x, buoy.position.z, v); buoy.position.x += v.x * dt; buoy.position.z += v.y * dt; const h = st.heightAt(buoy.position.x, buoy.position.z); if (h === null || buoy.position.z > 10.8) buoy.position.set(-8.6, 3, -10); else buoy.position.y += (h + 0.05 - buoy.position.y) * Math.min(1, dt * 8); });
    return [20, 34, 34, 0, 1, 0, 30];
  }
  // lava: caldera lake, a river feeding it, a fall off a ledge
  const river: PathPoint[] = [[-12.9, -7.5], [-9.2, -6.6], [-6.4, -4.0], [-3.4, -2.6]], c = new THREE.CatmullRomCurve3(river.map((q) => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal').getSpacedPoints(80);
  const bed = (x: number, z: number): number => { const d = Math.hypot((x - 2.5) * 0.8, z - 3) + fbm2(x * 0.22, z * 0.22, 3) * 2.6; let h = lerp(-1.6, 1.1, smooth(5.2, 8.6, d)) + smooth(8, 14, d) * 2.2 + fbm2(x * 0.6, z * 0.6, 3) * 0.22; h = lerp(h, 3.9, smooth(4.6, 5.0, x) * smooth(-5.6, -6.2, z)); let b = 1e9, i0 = 0; for (let i = 0; i <= 80; i++) { const q = (c[i].x - x) ** 2 + (c[i].z - z) ** 2; if (q < b) { b = q; i0 = i; } } const s = i0 / 80, y = 2.6 - 2.75 * s; return Math.min(h, lerp(y, h + 9, smooth(0.8, 2.6, Math.sqrt(b)))) ; };
  root.add(k.slab(bounds, bed, 4.2, 260)); for (const [x, z, r] of [[4.6, 1.2, 0.9], [-1.2, 5.2, 0.7], [7.4, 5.8, 1.1], [1.2, 8.4, 0.5]]) root.add(k.rock(rng, r, x, -0.1, z, '#3a3330'));
  const lake = createLava(engine, { bounds, y: 0, bed, crust: +(p.get('crust') ?? 0.68), heat: +(p.get('heat') ?? 1) }), rv = createLava(engine, { path: river, width: 2.4, bed, depth: 0.32, lights: 2 }), fall = createWaterfall(engine, { kind: 'lava', x: 8, y: 3.95, z: -5.55, dir: 0, width: 1.5, bottomY: -0.05, speed: 0.55, gravity: 3 }); root.add(lake.group, rv.group, fall.group);
  engine.lights.add({ x: 8, y: 2.2, z: -4.2, color: '#ff6a20', intensity: 26, radius: 9, priority: 3 }); w.__lava = lake; up.push((dt, t) => { lake.update(dt, t); rv.update(dt, t); fall.update(dt, t); if (p.has('splash') && Math.floor(t / 3) !== Math.floor((t - dt) / 3)) lake.splash(3, 4, 1.3, 1.4); }); return [22, 36, 34, 0, 0.4, 0, 30];
}
