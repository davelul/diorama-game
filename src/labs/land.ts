/** Landscape lab: `/?lab=land&show=tex|terrain|plinth|grass|wheat|tree:<name>|trees|flowers|rocks&day=0.4&cam=yaw,pitch,dist,x,y,z,fov` */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { landBank } from '@/kit/terrain/bank';
import { LAYERS, type LayerName } from '@/kit/terrain/layers';

const lab: LabFactory = async (engine, p) => {
  const show = p.get('show') ?? 'tex'; const day = Number(p.get('day') ?? 0);
  if (show === 'tex') {
    const names = (p.get('names')?.split(',') ?? Object.keys(LAYERS)) as LayerName[]; const bank = landBank(engine); const n = names.length; const cols = Math.ceil(Math.sqrt(n * 1.78)); const g = new THREE.Group();
    names.forEach((nm, i) => {
      const idx = bank.layer(nm);
      const m = new THREE.ShaderMaterial({ uniforms: { a: bank.uA, b: bank.uB, l: { value: idx }, rep: { value: Number(p.get('rep') ?? 1) }, k: { value: Number(p.get('chan') ?? 0) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray a,b; uniform float l,rep,k; varying vec2 vUv; void main(){ vec4 A=texture(a,vec3(vUv*rep,l)),B=texture(b,vec3(vUv*rep,l)); vec3 n=vec3(B.xy*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); vec3 L=normalize(vec3(-.5,.6,.65)); float d=max(0.,dot(n,L)); vec3 c=A.rgb*A.rgb*(d*1.5+.35)*B.a; float s=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),mix(120.,4.,B.b))*(1.-B.b)*.6; if(k==1.) c=vec3(A.a*A.a); if(k==2.) c=B.xyz*B.xyz; gl_FragColor=vec4(c+s,1.);}` });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), m); q.position.set((i % cols) - cols / 2 + 0.5, -Math.floor(i / cols) + Math.ceil(n / cols) / 2 - 0.5, 0); g.add(q);
    });
    engine.scene.add(g); const rows = Math.ceil(n / cols); const d = Math.max(rows, cols / engine.camera.aspect) / 2 / Math.tan(Math.PI / 12);
    camFromParams(engine, p, [0, 0, d, 0, 0, 0, 30]); engine.dof.enabled = false;
    return { update() { engine.setDay(day); } };
  }
  if (show === 'sprays') {
    const { SPRAYS, sprayBank } = await import('@/kit/flora/sprays'); const names = Object.keys(SPRAYS) as (keyof typeof SPRAYS)[]; const b = sprayBank(engine); const cols = 7; const g = new THREE.Group();
    names.forEach((nm, i) => { const l = b.layer(nm); const m = new THREE.ShaderMaterial({ uniforms: { a: b.u, l: { value: l } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform sampler2DArray a; uniform float l; varying vec2 vUv; void main(){ vec4 A=texture(a,vec3(vUv,l)); vec3 n=vec3(A.gb*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n,n))); float d=max(0.,dot(n,normalize(vec3(-.5,.6,.6)))); vec3 c=pow(vec3(.33,.5,.16),vec3(mix(1.9,.65,A.r)))*(.25+d)*1.3; gl_FragColor=vec4(mix(vec3(.55),c,A.a),1.);}' }); const q = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), m); q.position.set((i % cols) - cols / 2 + 0.5, 1 - Math.floor(i / cols), 0); g.add(q); });
    engine.scene.add(g); camFromParams(engine, p, [0, 0, 7.6, 0, 0, 0, 30]); return { update() { engine.setDay(day); } };
  }
  const { def } = await import('@/levels/testbed/def'); const { DEFAULT_ATMO } = await import('@/render/engine'); const { U } = await import('@/render/shared');
  const d0 = DEFAULT_ATMO; engine.setAtmosphere([d0, { ...d0, t: 0.5, sunAz: 100, sunEl: 12, sunColor: '#ff9a52', sunI: 3, skyMid: '#f1b58a' }, { ...d0, t: 0.6, sunAz: 165, sunEl: 22, sunColor: '#ffc88a', sunI: 3.4 }, { ...d0, t: 0.75, sunAz: -60, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1, back: { top: '#0a0c14', low: '#141a28' } }, { ...d0, t: 1 }]);
  U.uWaterY.value = def.waterY!;
  const { terrainScene } = await import('./land-scenes');
  let cur: ReturnType<typeof terrainScene> | null = null, key = '', now = p;
  const apply = (q: URLSearchParams): void => { now = q; engine.debug = (q.get('dbg') ?? '') as typeof engine.debug; const k = [...q].filter(([a]) => a !== 'cam' && a !== 'day' && a !== 'dbg').join('&'); if (k !== key) { key = k; if (cur) { engine.scene.remove(cur.group); cur.group.traverse((o) => { (o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.InstancedMesh).dispose(); }); } cur = terrainScene(engine, def, q.get('show') ?? 'terrain', q); engine.scene.add(cur.group); engine.setContent(cur.group); /* the table under the model fits itself to this */ landBank(engine).flush(); /* views render in this very tick */ } camFromParams(engine, q, cur!.cam ?? [0, 48, 46, 0, 0, 0, 30]); };
  apply(p);
  return { update(dt, t) { engine.setDay(Number(now.get('day') ?? 0)); cur!.update?.(dt, t); }, /** views start from the page's own parameters; each view overrides some of them */ set(v) { const q = new URLSearchParams(p); v.forEach((x, k) => q.set(k, x)); apply(q); } };
};
export default lab;
