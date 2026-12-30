/**
 * Everything that grows, in rows: `/?lab=trees&set=trees|needles|leaves|hot|small|water|desert|wall|sprays&day=0.1` or `&only=oak,birch`.
 * Prints the triangles of each plant. `n` = plants of each sort (default: one per variant, at most 4) · `lod=0|1|2` · `sil=1` = black shapes on white · `snow=0.6` · `gap` = distance · `cam=yaw,pitch,dist,x,y,z,fov`
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { DAY } from '@/render/presets';
import { floraMaterial, plant, PLANTS, sprayBank, SPRAYS, type Lod, type SprayName } from '@/kit/flora';
import type { Spot } from '@/kit/terrain/scatter';

const SETS: Record<string, string[]> = {
  trees: ['oak', 'roundTree', 'birch', 'spruce', 'pine', 'cherry', 'maple', 'willow', 'palm', 'jungleTree', 'bamboo', 'cypress'],
  needles: ['spruce', 'spruceSlim', 'sapling', 'pine', 'cypress'], leaves: ['oak', 'roundTree', 'apple', 'birch', 'birchClump', 'maple', 'cherry', 'willow'], hot: ['palm', 'datePalm', 'jungleTree', 'bamboo', 'deadTree'],
};
const h01 = (i: number): number => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const lab: LabFactory = async (engine, p) => {
  engine.setAtmosphere(DAY()); let now = p, key = ''; const root = new THREE.Group(); engine.scene.add(root); let cam: [number, number, number, number?, number?, number?, number?] = [0, 30, 30];
  const ground = new THREE.MeshStandardMaterial({ color: '#8fbf55', roughness: 1 }); ground.userData.ink = 0;
  const build = (q: URLSearchParams): void => {
    for (const o of [...root.children]) { root.remove(o); o.traverse((c) => { if ((c as THREE.InstancedMesh).isInstancedMesh) (c as THREE.InstancedMesh).dispose(); }); } const set = q.get('set') ?? 'trees';
    if (set === 'sprays') {
      const b = sprayBank(engine), names = Object.keys(SPRAYS) as SprayName[], cols = 8; names.forEach((n, i) => { const m = new THREE.ShaderMaterial({ uniforms: { a: b.u, l: { value: b.layer(n) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'precision highp sampler2DArray; uniform sampler2DArray a; uniform float l; varying vec2 vUv; void main(){ vec4 A = texture(a, vec3(vUv, l)); vec3 c = mix(vec3(0.05, 0.16, 0.10), vec3(0.55, 0.78, 0.18), A.r); c = mix(c, vec3(0.7, 0.1, 0.15), A.g); gl_FragColor = vec4(mix(vec3(0.8), c, step(0.5, A.a)), 1.0); }' }); const o = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 0.97), m); o.position.set((i % cols) - (cols - 1) / 2, 2 - Math.floor(i / cols), 0); root.add(o); }); cam = [0, 0, 9.4, 0, 0, 0, 30]; return;
    }
    const names = q.get('only')?.split(',') ?? SETS[set] ?? Object.keys(PLANTS).filter((n) => PLANTS[n].h < 2.4 && !SETS.trees.includes(n)); const tall = Math.max(...names.map((n) => PLANTS[n].h)), gap = Number(q.get('gap') ?? Math.max(0.9, tall * 0.72)), N = Number(q.get('n') ?? 0), lod = q.has('lod') ? (Number(q.get('lod')) as Lod) : 'auto', per = Number(q.get('per') ?? (names.length > 6 ? Math.ceil(names.length / (names.length > 24 ? 4 : 2)) : names.length)); let tris = 0, calls = 0; const list: string[] = []; const rows = Math.ceil(names.length / per), rowGap = Number(q.get('row') ?? gap * 1.7);
    names.forEach((n, i) => {
      const sp = PLANTS[n], k = N || Math.min(sp.variants, 4), x0 = ((i % per) - (Math.min(per, names.length) - 1) / 2) * gap * (N === 1 ? 1 : 1.7), z0 = (Math.floor(i / per) - (rows - 1) / 2) * rowGap, y = sp.h < 0.02 && sp.sink === 0 ? 2.4 : 0; const spots: Spot[] = []; for (let j = 0; j < k; j++) { const c = k === 1 ? 0 : (j % 2 ? 0.42 : -0.42), d = k < 3 ? 0 : Math.floor(j / 2) - (Math.ceil(k / 2) - 1) / 2; spots.push({ x: x0 + c * gap * 0.98 + (h01(i * 7 + j) - 0.5) * gap * 0.12, y, z: z0 + d * gap * 0.72 + (h01(i * 5 + j + 40) - 0.5) * gap * 0.1, nx: 0, ny: 1, nz: 0, r: (j + 0.5) / k, rot: h01(i * 3 + j) * 6.28, scale: 0.92 + 0.16 * h01(i + j * 9) } as Spot); }
      const g = plant(engine, n, spots, { lod, snow: Number(q.get('snow') ?? 0) || undefined, moss: Number(q.get('moss') ?? 0) || undefined, underwater: q.has('sea') || undefined }); root.add(g); tris += g.userData.tris as number; calls += g.children.length; list.push(`${n} ${Math.round((g.userData.tris as number) / k)}`);
    });
    const w = Math.min(per, names.length) * gap * 1.7 + gap, d = rows * rowGap + gap; if (!q.has('sil')) { const f = new THREE.Mesh(new THREE.CylinderGeometry(Math.hypot(w, d) * 0.56, Math.hypot(w, d) * 0.55, 0.6, 72), ground); f.position.y = -0.3; f.receiveShadow = true; root.add(f); } console.warn(`[v] lod ${lod}: ${Math.round(tris)} tris, ${calls} meshes; each: ${list.join(', ')}`); if (q.has('sil')) { // black shapes: the shadow material drawn on screen, everything it does not cover is one flat light
      const m = floraMaterial(engine).depth, old = m.onBeforeCompile; if (!m.userData.sil) { m.userData.sil = true; m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); const i = sh.fragmentShader.lastIndexOf('}'); sh.fragmentShader = sh.fragmentShader.slice(0, i) + ' gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }'; }; const key = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => key() + 'sil'; m.needsUpdate = true; }
      root.traverse((c) => { const im = c as THREE.InstancedMesh; if (im.isInstancedMesh) { im.material = m; im.castShadow = false; } }); const wall = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 12), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide, fog: false })); root.add(wall); }
    cam = [0, 24, Math.max(w * 1.0, d * 1.5, tall * 2.6), 0, tall * 0.42, 0, 30];
  };
  const apply = (q: URLSearchParams): void => { now = q; const k = [...q].filter(([a]) => a !== 'cam' && a !== 'day').join('&'); if (k !== key) { key = k; build(q); engine.setContent(root); void floraMaterial; } camFromParams(engine, q, cam); }; apply(p);
  return { update() { engine.setDay(Number(now.get('day') ?? 0.1)); }, set(v) { const q = new URLSearchParams(p); v.forEach((x, k) => q.set(k, x)); apply(q); } };
};
export default lab;
