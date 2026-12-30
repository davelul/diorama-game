/** Fluids proving ground: `/?lab=water&kind=sea|lagoon|fjord|lake|murky|pond|canal|waterfall|stream|lava&time=day|gold|night&cam=yaw,pitch,dist,tx,ty,tz,fov`.
 *  Extra: &swell=amp &surge=amount &splash=1 &level=dy &walk=1 */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import type { Bounds, AtmoKey } from '@/levels/types';
import { DEFAULT_ATMO } from '@/render/engine';
import { GLOBAL_PATCHES, patchMaterial, type Patch } from '@/render/patch';
import { createWater, type Obstacle, type WaterKind, type WaterOptions } from '@/render/water';
import { perimeter, sdf, pull } from '@/render/water/bounds';
import { fbm2, noise2, smooth, lerp } from '@/core/math';
import { Rng } from '@/core/rng';

const TIMES: Record<string, Partial<AtmoKey>> = {
  day: { sunAz: 215, sunEl: 47, sunI: 3.6 },
  side: { sunAz: 100, sunEl: 40, sunI: 3.6 },
  gold: { sunAz: 205, sunEl: 15, sunColor: '#ffab63', sunI: 3.6, skyTop: '#5d7fb0', skyMid: '#f0b98c', skyLow: '#f7cf9e', skyI: 0.85, back: { top: '#2a1c14', low: '#5a3b24' } },
  night: { sunAz: 200, sunEl: 34, sunColor: '#9fbcff', sunI: 0.85, skyTop: '#0a1230', skyMid: '#1f3260', skyLow: '#2c3a5c', skyI: 0.5, night: 1, exposure: 1.25, back: { top: '#080a12', low: '#121726' } },
};
const N3 = /* glsl */`
float hA(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float nA(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(hA(i),hA(i+vec3(1,0,0)),f.x),mix(hA(i+vec3(0,1,0)),hA(i+vec3(1,1,0)),f.x),f.y),mix(mix(hA(i+vec3(0,0,1)),hA(i+vec3(1,0,1)),f.x),mix(hA(i+vec3(0,1,1)),hA(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fA(vec3 p){ return nA(p)*0.5+nA(p*2.03+3.1)*0.25+nA(p*4.1+7.7)*0.125+nA(p*8.3+1.7)*0.0625; }`;
const earth: Patch = { key: 'lab-earth', fragPars: N3, fragColor: /* glsl */`
  float n=fA(vWPos*1.3), g=nA(vWPos*24.0)*0.6+nA(vWPos*51.0)*0.4; float up=vWNrm.y;
  vec3 sand=mix(vec3(0.62,0.47,0.30),vec3(0.80,0.66,0.46),n*1.3)*(0.86+0.26*g); float grass=smoothstep(1.15,1.7,vWPos.y+n*1.4-0.6)*smoothstep(0.75,0.9,up);
  sand=mix(sand,mix(vec3(0.16,0.26,0.07),vec3(0.33,0.42,0.13),n*1.4)*(0.6+0.7*g),grass);
  float ly=vWPos.y+fA(vWPos*0.5)*1.4; vec3 strata=mix(vec3(0.38,0.27,0.18),vec3(0.60,0.46,0.31),smoothstep(0.3,0.7,fract(ly*0.8)))*(0.7+0.5*nA(vec3(vWPos.xz*3.0,ly*14.0)));
  diffuseColor.rgb=mix(strata,sand,smoothstep(0.35,0.6,up));` };
const stone: Patch = { key: 'lab-stone', fragPars: N3, fragColor: /* glsl */`float n=fA(vWPos*2.0),g=nA(vWPos*20.0); diffuseColor.rgb*=(0.6+0.9*n)*(0.85+0.3*g); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.10,0.13,0.06),smoothstep(0.35,-0.35,vWPos.y+n*0.8-0.55)*0.6);`, fragRough: 'roughnessFactor*=0.8+0.3*nA(vWPos*9.0);' };
/** stand-in for the render agent's global patch */
const wetCaustic: Patch = { key: 'lab-caustic', fragPars: 'vec2 cuv_(vec3 p){ return (p.xz-uCausticsRect.xy)/uCausticsRect.zw; }',
  fragColor: /* glsl */`vec2 u_=cuv_(vWPos); vec4 w_=texture2D(tWater,u_); float wet_=w_.a*(1.0-smoothstep(0.02,0.3,vWPos.y-max(w_.r,vWPos.y-0.0)*1.0)); wet_*=smoothstep(0.5,0.15,vWPos.y-w_.r-w_.g); vec3 c_=diffuseColor.rgb; diffuseColor.rgb=mix(c_,c_*c_*0.9+c_*0.22,wet_);`,
  fragRough: 'vec4 w_=texture2D(tWater,cuv_(vWPos)); roughnessFactor=mix(roughnessFactor,0.28,w_.a*0.9*smoothstep(0.5,0.15,vWPos.y-w_.r-w_.g));',
  fragLight: /* glsl */`vec2 u_=cuv_(vWPos); vec4 w_=texture2D(tWater,u_); float s_=smoothstep(0.0,0.2,w_.r-vWPos.y)*step(0.001,w_.g); reflectedLight.directDiffuse*=mix(vec3(1.0),texture2D(tCaustics,u_).rgb,s_);` };

const mat = (color: string, rough: number, ...p: Patch[]): THREE.Material => patchMaterial(new THREE.MeshStandardMaterial({ color, roughness: rough }), ...p, ...(GLOBAL_PATCHES.length ? [] : [wetCaustic]));

function slab(bounds: Bounds, h: (x: number, z: number) => number, depth: number, n = 200): THREE.Group {
  const g = new THREE.Group(), R = bounds.type === 'rect' ? [bounds.hx, bounds.hz] : [bounds.r, bounds.r];
  const top = new THREE.PlaneGeometry(R[0] * 2, R[1] * 2, n, Math.round((n * R[1]) / R[0])).rotateX(-Math.PI / 2), p = top.attributes.position, step = (R[0] * 2) / n;
  for (let i = 0; i < p.count; i++) { const [x, z] = pull(bounds, p.getX(i), p.getZ(i)); p.setXYZ(i, x, h(x, z), z); }
  if (bounds.type === 'circle') { const id = top.index!, keep: number[] = []; for (let i = 0; i < id.count; i += 3) { const a = [0, 1, 2].map((k) => id.getX(i + k)); const c = [0, 1].map((ax) => a.reduce((s, v) => s + (ax ? p.getZ(v) : p.getX(v)), 0) / 3); if (sdf(bounds, c[0], c[1]) < -step * 0.01) keep.push(...a); } top.setIndex(keep); }
  top.computeVertexNormals(); const m = mat('#ffffff', 0.93, earth); const t = new THREE.Mesh(top, m); t.castShadow = t.receiveShadow = true; g.add(t);
  const P = perimeter(bounds, 0.2), pos: number[] = [], nor: number[] = [], idx: number[] = []; P.forEach((q) => { pos.push(q.x, -depth, q.z, q.x, h(q.x, q.z), q.z); nor.push(q.nx, 0, q.nz, q.nx, 0, q.nz); }); for (let i = 0; i < P.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); sg.setIndex(idx); const sm = new THREE.Mesh(sg, m); sm.castShadow = sm.receiveShadow = true; g.add(sm);
  const base = bounds.type === 'rect' ? new THREE.BoxGeometry(R[0] * 2 + 2.4, 1.6, R[1] * 2 + 2.4) : new THREE.CylinderGeometry(R[0] + 1.2, R[0] + 1.4, 1.6, 96); const bm = new THREE.Mesh(base, new THREE.MeshStandardMaterial({ color: '#3a2416', roughness: 0.42 })); bm.position.y = -depth - 0.8; bm.receiveShadow = true; g.add(bm); return g;
}
function rock(rng: Rng, r: number, x: number, y: number, z: number, color = '#8b8378'): THREE.Mesh {
  const g0 = new THREE.IcosahedronGeometry(r, 14); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-4), p = g.attributes.position, s = rng.range(0, 99), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let k = 1 + 0.35 * fbm2(v.x * 1.6 + s, v.z * 1.6 + v.y * 1.9, 3) + 0.10 * fbm2(v.x * 5 + s, v.z * 5 - v.y * 4, 3); const c = 0.86; if (v.y > c * 0.8) k *= 0.93; v.multiplyScalar(r * k); p.setXYZ(i, v.x, v.y * 0.85, v.z); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(color, 0.85, stone)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material): THREE.Mesh => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };

const lab: LabFactory = async (engine, p) => {
  const kind = p.get('kind') ?? 'sea', atmo = (p: URLSearchParams): void => { const key = { ...DEFAULT_ATMO, ...(TIMES[p.get('time') ?? 'day'] ?? TIMES.day) } as AtmoKey; if (p.has('az')) key.sunAz = +p.get('az')!; if (p.has('el')) key.sunEl = +p.get('el')!; engine.setAtmosphere([key]); }; atmo(p);
  const root = new THREE.Group(); engine.scene.add(root); const rng = new Rng('water-lab');
  const updaters: ((dt: number, t: number) => void)[] = []; let camD: [number, number, number, number?, number?, number?, number?] = [28, 38, 52, 0, 0, 0, 30];
  const { fluidExtras } = await import('./water-extra').catch(() => ({ fluidExtras: null as any }));
  if (['waterfall', 'stream', 'lava'].includes(kind)) { camD = fluidExtras(engine, root, kind, p, updaters, { slab, rock, box, mat, stone }); }
  else {
    let bounds: Bounds, bed: (x: number, z: number) => number, obstacles: Obstacle[] = [], extra: Partial<WaterOptions> = {};
    if (kind === 'pond') {
      bounds = { type: 'circle', r: 11 }; bed = (x, z) => { const d = Math.hypot(x * 0.92 + 1, z * 1.1 - 1.2) + fbm2(x * 0.2, z * 0.2) * 1.8; return lerp(-1.7, 0.75, smooth(2.5, 8.4, d)) + fbm2(x * 0.6, z * 0.6) * 0.12; };
      for (const [x, z, r] of [[-3.2, -2.4, 1.1], [-4.4, -1.1, 0.7], [3.6, 0.4, 0.8], [1.4, 4.6, 0.6]]) { root.add(rock(rng, r, x, -0.15, z)); obstacles.push({ x, z, r: r * 0.92, top: 0.5 }); }
      const lily = new THREE.MeshStandardMaterial({ color: '#4d7a35', roughness: 0.6, side: THREE.DoubleSide }); for (let i = 0; i < 12; i++) { const a = rng.range(0, 6.28), q = rng.range(0.6, 3.6), m = new THREE.Mesh(new THREE.CircleGeometry(rng.range(0.28, 0.6), 24, 0.3, 5.7).rotateX(-Math.PI / 2), lily); m.position.set(Math.cos(a) * q - 1, 0.03, Math.sin(a) * q + 2.2); m.castShadow = m.receiveShadow = true; root.add(m); updaters.push(() => { const w = W!.heightAt(m.position.x, m.position.z); if (w !== null) m.position.y = w + 0.03; }); }
      camD = [20, 36, 34, 0, 0, 0, 30];
    } else if (kind === 'canal') {
      bounds = { type: 'rect', hx: 16, hz: 11, r: 1.6 }; bed = (x, z) => (Math.abs(z - 1.5 + Math.sin(x * 0.16) * 1.6) < 3.6 ? -1.8 + fbm2(x * 0.5, z * 0.5) * 0.2 : 0.75); extra = { flow: { '-x': 0.5, '+x': -0.5 } };
      const st = mat('#9a8672', 0.8, stone); for (const x of [-9, -5.5, 4.5, 8]) { root.add(box(0.35, 3.4, 0.35, x, -0.2, 1.4 - Math.sin(x * 0.16) * 1.6 - 2.9, st)); obstacles.push({ x, z: 1.4 - Math.sin(x * 0.16) * 1.6 - 2.9, r: 0.24 }); } root.add(box(2.6, 0.5, 10, 0, 1.5, 1.5, st)); camD = [24, 34, 42, 0, 0, 0, 30];
    } else {
      bounds = { type: 'rect', hx: 17, hz: 14, r: 2.2 };
      bed = (x, z) => { const d = -x * 0.62 - z * 0.78 + fbm2(x * 0.11 + 3, z * 0.11, 3) * 3.4; let h = d < 0 ? -3.3 * (1 - Math.exp(d * 0.105)) : d * 0.135 + smooth(3, 10, d) * 1.7; h += fbm2(x * 0.45, z * 0.45, 3) * 0.13 * smooth(-0.2, -1.2, h); if (x > 2.6 && z < -6.6) h = 1.45; return h; };
      const st = mat('#a59a8a', 0.8, stone), wood = mat('#6b4d33', 0.75, stone);
      for (let i = 0; i < 12; i++) root.add(box(1.16, 0.42, 0.75, 3.2 + i * 1.2, 1.5, -6.55, st)); for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) root.add(box(1.14, 0.7, 0.4, 3.2 + i * 1.2 + (j % 2) * 0.35, 1.0 - j * 0.74, -6.6 + rng.range(-0.04, 0.04), st));
      for (const [x, z, r, y] of [[8.6, 2.4, 1.5, -1.1], [10.4, 3.3, 1.0, -1.2], [7.2, 3.6, 0.8, -1.1], [-4.4, 7.4, 1.2, -0.6], [-5.8, 8.4, 0.75, -0.3], [12.6, 9.0, 1.3, -1.6], [-1.6, -2.2, 0.6, -0.05]]) { root.add(rock(rng, r, x, y, z)); const top = y + r * 0.8, rr = r * r - y * y; if (top > 0.05 && rr > 0) obstacles.push({ x, z, r: Math.sqrt(rr) * 0.98, top: top }); else obstacles.push({ x, z, r: r * 0.8, top: y + r * 0.55 }); }
      for (let i = 0; i < 5; i++) for (const s of [-0.8, 0.8]) { const x = 6.4 + s, z = -5.6 + i * 1.9; root.add(box(0.3, 4.6, 0.3, x, -0.7, z, wood)); obstacles.push({ x, z, r: 0.2 }); } for (let i = 0; i < 22; i++) root.add(box(2.2, 0.12, 0.34, 6.4, 1.62, -6.2 + i * 0.41, wood));
      const wh = new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.6 }), rd = new THREE.MeshStandardMaterial({ color: '#a8321f', roughness: 0.5 }); const cyl = (r0: number, r1: number, h: number, y: number, m: THREE.Material): void => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 40), m); c.position.set(12.4, y, -10.2); c.castShadow = c.receiveShadow = true; root.add(c); }; cyl(1.7, 1.45, 3, 2.9, wh); cyl(1.45, 1.25, 2.2, 5.5, rd); cyl(1.25, 1.05, 2.4, 7.8, wh); cyl(0.7, 0.7, 1.3, 9.6, new THREE.MeshStandardMaterial({ color: '#201812', emissive: '#ffb45a', emissiveIntensity: engine.night > 0.5 ? 14 : 1 })); cyl(1.0, 0.1, 0.9, 10.7, rd);
      engine.lights.add({ x: 12.4, y: 9.6, z: -8.6, color: '#ffb866', intensity: 260, radius: 34, night: 1, priority: 5 }); engine.lights.add({ x: 6.4, y: 2.6, z: 2.4, color: '#ff9a40', intensity: 26, radius: 14, night: 1 });
      if (engine.night > 0.5) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffa850', emissiveIntensity: 30 })); b.position.set(6.4, 2.5, 2.4); root.add(b); }
      extra = { swell: { dir: 222 } }; if (p.has('swell')) extra.swell = { dir: 222, amp: +p.get('swell')! };
      // a boat to prove heightAt()
      const boat = new THREE.Group(); const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.55, 0.45, 1.25), new THREE.MeshStandardMaterial({ color: '#b5462e', roughness: 0.5, side: THREE.DoubleSide })); hull.position.y = 0.26; hull.castShadow = true; boat.add(hull, box(0.8, 0.07, 0.3, 0, 0.2, 0, wh as any)); boat.position.set(1.6, 0, 6.6); boat.rotation.y = 0.7; root.add(boat); const nn = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion(), yaw = new THREE.Quaternion().setFromAxisAngle(up, 0.7);
      updaters.push((dt) => { const y = W!.heightAt(1.6, 6.6); if (y === null) return; W!.normalAt(1.6, 6.6, nn, 1.0); boat.position.y += (y - boat.position.y) * Math.min(1, dt * 7); boat.quaternion.slerp(qq.setFromUnitVectors(up, nn).multiply(yaw), Math.min(1, dt * 5)); });
    }
    root.add(slab(bounds, bed, 5.2));
    const W: import('@/render/water').Water | null = createWater(engine, { kind: kind as WaterKind, bed, waterY: 0, bounds, obstacles, ...extra }); root.add(W.group);
    (window as any).__water = W; updaters.push((dt, t) => { W.update(dt, t); });
    if (p.has('surge')) W.surge(+p.get('surge')!, 6); if (p.has('level')) W.setLevel(+p.get('level')!, 3);
    if (p.has('splash')) updaters.push((dt, t) => { if (Math.floor(t / 1.7) !== Math.floor((t - dt) / 1.7)) W.splash(kind === 'pond' ? 0.5 : 1, kind === 'pond' ? 0 : 5, 0.8, 2); });
    if (p.has('walk')) { const m = box(0.5, 1.6, 0.5, 0, 0, 0, mat('#c03020', 0.6)); root.add(m); updaters.push((dt, t) => { const a = t * 0.55, cx = kind === 'pond' ? 0 : -2, cz = kind === 'pond' ? 0 : 1, r = 2.6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; m.position.set(x, bed(x, z) + 0.8, z); W.disturb(x, z, -Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0.5, 1); }); }
  }
  if (p.get('dof') === '0') engine.dof.enabled = false; if (p.has('ap')) engine.dof.aperture = +p.get('ap')!;
  engine.sceneRadius = 24; camFromParams(engine, p, camD);
  return { update(dt, t) { for (const u of updaters) u(dt, t); }, set(q: URLSearchParams) { if (q.has('time') || q.has('az')) atmo(q); if (q.has('cam')) camFromParams(engine, q, camD); } };
};
export default lab;
