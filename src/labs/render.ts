/** Render lab: `/?lab=render&p=golden&wet=1&cam=yaw,pitch,dist,x,y,z,fov&dbg=ao&ap=0.5` or `&day=0.45` for the stock day. `&set=balls` = material chart. */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { patchMaterial } from '@/render/patch';
import { LAYER, U, setLayer } from '@/render/shared';
import { DAY, PRESET, atmo, type PresetName } from '@/render/presets';
import { fbm2 } from '@/core/math';
import { Rng } from '@/core/rng';

const lab: LabFactory = (engine, p) => {
  const g = new THREE.Group(), rng = new Rng('render-lab');
  const M = (c: string, r = 0.8, m = 0, o: THREE.MeshPhysicalMaterialParameters = {}): THREE.MeshPhysicalMaterial => patchMaterial(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, ...o }));
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0, s = 1): THREE.Mesh => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const wood = M('#4a2d1c', 0.45, 0, { clearcoat: 0.4, clearcoatRoughness: 0.35 }), grass = M('#6f8a48', 0.92), stone = M('#9c9384', 0.85), plaster = M('#e9dcc3', 0.9), red = M('#a83a26', 0.7), roof = M('#5a3b33', 0.75), leaf = M('#3f6b38', 0.85), bark = M('#5b4232', 0.9), brass = M('#d9a441', 0.28, 1);
  const H = (x: number, z: number): number => { const e = Math.min(1, Math.max(0, (22 - Math.abs(x)) / 8)); return fbm2(x * 0.08, z * 0.08, 3) * 0.9 * e + Math.max(0, -z - 8) * 0.22; };
  const ground = new THREE.PlaneGeometry(60, 52, 160, 140).rotateX(-Math.PI / 2); { const a = ground.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, H(a.getX(i), a.getZ(i))); ground.computeVertexNormals(); }
  add(ground, grass, 0, 0, 0); add(new THREE.BoxGeometry(60, 3.6, 52), M('#6d5440', 0.95), 0, -2.6, 0); add(new THREE.BoxGeometry(63, 3.2, 55), wood, 0, -5.4, 0); add(new THREE.BoxGeometry(7, 1.3, 0.12), brass, 0, -5.2, 27.56);
  // cobbles
  { const n = 1500, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.36, 1), stone, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); let k = 0;
    for (let i = 0; i < n; i++) { const u = (i % 100) / 100, lane = Math.floor(i / 100), x = -29.6 + u * 59.2 + rng.range(-0.1, 0.1), z = 7 + (lane - 7) * 0.62 + Math.sin(u * 7) * 3; e.set(0, rng.range(0, 6), 0); m.compose(new THREE.Vector3(x + (lane % 2) * 0.3, H(x, z) - 0.02, z), q.setFromEuler(e), new THREE.Vector3(1, 0.36, 1)); im.setMatrixAt(k, m); im.setColorAt(k, c.setHSL(0.09, 0.06, rng.range(0.42, 0.62))); k++; }
    im.castShadow = im.receiveShadow = true; g.add(im); }
  const lit = M('#1b1410', 0.3, 0, { emissive: new THREE.Color('#ffb257'), emissiveIntensity: 0 });
  const house = (x: number, z: number, ry: number, w: number, h: number, d: number, wall: THREE.Material): void => {
    const y = H(x, z) - 0.1, o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); const A = (geo: THREE.BufferGeometry, mat: THREE.Material, a: number, b: number, c: number): THREE.Mesh => { const k = add(geo, mat, a, b, c); g.remove(k); o.add(k); return k; };
    A(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), stone, 0, 0.25, 0); A(new THREE.BoxGeometry(w, h, d), wall, 0, h / 2 + 0.4, 0);
    const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.45, 0); s.lineTo(0, w * 0.55); s.lineTo(w / 2 + 0.45, 0); const rg = new THREE.ExtrudeGeometry(s, { depth: d + 0.9, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }).translate(0, 0, -d / 2 - 0.45); A(rg, roof, 0, h + 0.38, 0); A(new THREE.BoxGeometry(0.7, 1.6, 0.7), stone, w * 0.22, h + w * 0.42, -d * 0.2);
    for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { A(new THREE.BoxGeometry(0.7, 0.9, 0.08), lit, sx * w * 0.25, 1.5 + i * 1.9 < h ? 1.5 + i * 1.9 : 1.5, d / 2 + 0.01); A(new THREE.BoxGeometry(0.08, 0.9, 0.7), lit, w / 2 + 0.01, 1.5 + i * 1.9 < h ? 1.5 + i * 1.9 : 1.5, sx * d * 0.25); }
    A(new THREE.BoxGeometry(0.9, 1.7, 0.1), bark, 0, 1.3, d / 2 + 0.01);
    const v = new THREE.Vector3(0, 1.7, d / 2 + 0.9).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); engine.lights.add({ x: x + v.x, y: y + v.y, z: z + v.z, color: '#ff9a45', intensity: 14, radius: 9, night: 1, flicker: 0.08 });
  };
  house(-9, -4, 0.3, 5, 4.2, 6, red); house(1, -8, -0.15, 4.4, 5.2, 5, plaster); house(11, -3, -0.5, 5.2, 3.6, 6, plaster);
  // arcade: thin pillars for shafts, penumbra and AO
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.22, 0.28, 4, 14), stone, -21 + i * 1.7, H(-21 + i * 1.7, 0) + 2, 0); add(new THREE.BoxGeometry(10, 0.5, 1.4), stone, -16.8, 4.4, 0); add(new THREE.BoxGeometry(10, 0.2, 5), roof, -16.8, 4.9, -1.6);
  const tree = (x: number, z: number, s: number): void => { const y = H(x, z); add(new THREE.CylinderGeometry(0.16, 0.26, 1.6, 8), bark, x, y + 0.7 * s, z, 0, s); for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(1.7 - i * 0.36, 2, 9), leaf, x, y + (1.9 + i * 1.15) * s, z, i * 1.3, s); };
  for (let i = 0; i < 34; i++) { const x = rng.range(-28, 28), z = rng.range(-24, -12); tree(x, z, rng.range(0.8, 1.5)); } for (const [x, z] of [[22, 2], [25, 6], [20, -4], [-25, 14], [-22, 17], [24, 17]]) tree(x, z, 1);
  // figures ≈ hero size, with contact
  for (const [x, z, c] of [[-3, 3.5, '#b5402c'], [0.5, 13, '#3d6b52'], [6, 4, '#c89b3c']] as const) { const y = H(x, z); add(new THREE.CapsuleGeometry(0.32, 0.7, 6, 14), M(c, 0.5, 0, { clearcoat: 0.6, clearcoatRoughness: 0.3 }), x, y + 0.72, z); add(new THREE.SphereGeometry(0.27, 20, 14), M('#d9b48c', 0.55), x, y + 1.5, z); }
  // spheres
  for (let i = 0; i < 6; i++) { add(new THREE.SphereGeometry(0.9, 40, 28), M(i === 5 ? '#9fb6c9' : '#c8452f', [0.05, 0.2, 0.4, 0.7, 1, 0.02][i], i === 5 ? 1 : 0), 6 + i * 2.2, 0.9 + H(6 + i * 2.2, 17), 17); add(new THREE.SphereGeometry(0.9, 40, 28), M('#e0a94a', [0.05, 0.2, 0.4, 0.7, 1, 0.3][i], 1), 6 + i * 2.2, 0.9 + H(6 + i * 2.2, 20.5), 20.5); }
  const lamp = add(new THREE.SphereGeometry(0.3, 16, 12), M('#000', 0.5, 0, { emissive: new THREE.Color('#ffb35a'), emissiveIntensity: 26 }), -3, 3.4 + H(-3, 9), 9); add(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 8), M('#23201e', 0.4, 0.8), -3, 1.6 + H(-3, 9), 9); engine.lights.add({ x: lamp.position.x, y: lamp.position.y - 0.1, z: lamp.position.z, color: '#ff9d4a', intensity: 38, radius: 15, night: 0.7, priority: 3 });
  const fx = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.4, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fx.position.set(3, 2, 10); setLayer(fx, LAYER.FX); g.add(fx);
  if (p.get('set') === 'shaft') { // ruined nave: light through tall windows and a broken roof
    for (let i = 0; i < 7; i++) { add(new THREE.BoxGeometry(1.1, 9, 1.4), stone, -19 + i * 3.4, 4.6, 6); add(new THREE.BoxGeometry(2.4, 1.6, 1), stone, -17.3 + i * 3.4, 1, 6); } add(new THREE.BoxGeometry(24, 1.4, 1.6), stone, -8.8, 9.6, 6);
    for (let i = 0; i < 9; i++) if (i % 3 !== 1) add(new THREE.BoxGeometry(2.4, 0.3, 12), roof, -19 + i * 2.7, 10.4, 0.5); add(new THREE.BoxGeometry(24, 10, 1), stone, -8.8, 5, -5.6);
  }
  if (p.get('set') === 'strip') { // colour targets for docs/kit-render.md: one row in the sun, one row under a roof. Read them off with any colour picker
    g.clear(); add(new THREE.BoxGeometry(60, 1, 52), M('#8c8c8c', 1), 0, -0.5, 0); setLayer(add(new THREE.BoxGeometry(60, 0.4, 14), M('#8c8c8c', 1), 0, 3, 9), LAYER.SHADOW); engine.lights.clear();
    ['#808080', '#f2ece0', '#7fa63c', '#dcc089', '#3aa6b0', '#8a8f9c', '#c0432f'].forEach((c, i) => { for (const z of [-7, 7]) { const m = M(c, 1); m.userData.ink = 0; m.userData.noClouds = true; const o = add(new THREE.BoxGeometry(3.4, 0.2, 5), m, (i - 3) * 3.8, 0.1, z); o.castShadow = false; } });
  }
  if (p.get('set') === 'none') g.visible = false;
  engine.scene.add(g); let day = 0;
  const set = (q: URLSearchParams): void => {
    const name = (q.get('p') ?? (q.has('day') ? null : 'morning')) as PresetName | null; if (q.has('p') || !engine.atmosphere.length || q.has('day')) engine.setAtmosphere(name && PRESET[name] ? [atmo(PRESET[name], 0), atmo(PRESET[name], 1)] : DAY());
    if (q.has('wet')) U.uWetness.value = Number(q.get('wet')); day = Number(q.get('day') ?? 0); engine.dof.aperture = Number(q.get('ap') ?? 0.25); engine.debug = (q.get('dbg') ?? '') as typeof engine.debug;
    camFromParams(engine, q, [0, 48, 46, 0, 1, 0, 30]);
  };
  set(p);
  return { set, update() { engine.setDay(day); lit.emissiveIntensity = 0.15 + 9 * engine.night; } };
};
export default lab;
