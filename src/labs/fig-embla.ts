/**
 * Embla and Glo before the camera. `?lab=fig-embla&items=idle:1.6:25,b:0.45:20 …` — every view without reloading (`tools/shot.mjs --views "…;…"`).
 *   items = act:seconds:yaw[:x[:z[:expression]]]   act = idle scarf run attack dash a b c r ride land victory burp yawn cheer q | with a '!' at the end: without Glo
 *   glo   = pose:x:z:yaw:element:seconds:y         only dragons: sit yawn burp scarf fly bite dive carry gasp breath swallow ride
 *   strip = act:n:t0:t1:yaw · faces=1 · with=saga,rune (others beside her, as in a run) · game=1 (size and detail as in a run) · el=0..4 · range · breathe=1 (ride) · hide=coral|moss|night
 *   mobs = type:x:z:yaw[:held] …  monsters for company; `held` hangs in the claws of the first Glo
 *   shot=01 … 23 = one of the pictures in ALBUM below, ready made
 *   bg=isle | plain · day=0..1 · cam=yaw,pitch,dist,x,y,z,fov · gap · cols · color=0..3 (several: one per figure, color=0,1,2,3) · by=1 (triangles per bone) · live=1 (moves)
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { DEFAULT_ATMO } from '@/render/engine';
import { HeroFigure, idleInput, PLAYER_COLORS } from '@/view/figures';
import { Act } from '@/view/figures/act';
import { Duet, embla, emblaIn, type DuetAct } from '@/view/figures/embla';
import { EXPRESSIONS, type Expression } from '@/view/figures/face';
import { Glo, GloFlock, type GloInput } from '@/view/companions/glo';
import { HERO_SCALE, makeHero } from '@/view/heroes';
import { pestModel } from '@/view/pests';
import { Crowd } from '@/view/pests/crowd';
import { face } from '@/view/pests/faces';
import { Rig } from '@/view/pests/rig';
import { PestView } from '@/view/pests/types';
import type { EnemyId, HeroId } from '@/sim/types';
import { pestStage, STAGE_LIGHT } from './pest-stage';

const D2R = Math.PI / 180, RUN = 6;
/** the pictures we keep of these two. tools/shot.mjs "lab=fig-embla&q=high" out.png --views "shot=01;shot=02;…" */
const HORDE = 'mobs=beetle:3.0:1.5:220,beetle:4.4:1.9:220,beetle:5.0:3.2:200';
const ALBUM: Record<string, string> = {
  '01': 'items=idle:1.0:4&el=1&cam=4,6,5.4,0.02,1.02,0,26',
  '02': 'items=idle:1.0:184&el=1&cam=4,10,5.4,-0.02,1.00,0,26',
  '03': 'items=idle:1.0:-6&el=1&cam=2,4,2.55,0.26,1.47,0,26',
  '04': 'items=idle:3.1:-14&el=1&cam=0,8,3.9,0.14,1.22,0,26',
  '05': 'items=attack:0.25:52&el=1&mobs=beetle:3.3:1.8:230&range=3.1&cam=0,26,9.5,1.55,0.9,0.6,26',
  '06': 'items=a:0.62:48&mobs=beetle:0:0:40:1&range=3.2&cam=0,24,9.0,1.15,1.05,0.5,26',
  '07': `items=b:0.60:60&el=1&${HORDE}&cam=0,44,13,2.5,0.5,1.3,26`,
  '08': `items=b:0.62:60&el=2&${HORDE}&cam=0,44,13,2.5,0.5,1.3,26`,
  '09': 'items=c:0.62:-16&el=2&cam=0,10,5.6,0.15,1.12,0,26',
  '10': 'items=ride:1.60:-56&el=1&cam=0,20,10.0,0.35,2.1,0,26',
  '11': 'items=ride:1.60:62&breathe=1&el=1&mobs=beetle:4.4:2.0:230,beetle:5.0:3.4:210&cam=0,38,13.5,1.9,0.9,0.8,26',
  '12': 'strip=run:5:0.60:1.10:70&gap=1.9&cam=0,12,13.4,0,0.95,0,24',
  '13': 'items=dash:0.30:70&cam=0,14,7.0,0.1,0.95,0,26',
  '14': 'items=land:0.10:20:-1.9,victory:1.4:0:0,burp:0.35:-20:1.9&cam=0,10,7.6,0,1.02,0,26',
  '15': 'items=idle:1.6:20:-1.1:0.6,run:0.7:60:1.5:1.2&with=saga:-2.9:0.2,linnea:3.4:0&game=1&color=1,2&cam=0,50,20,0,0.5,0.4,28',
  '16': 'items=idle:1.0:12:-0.95:0,idle:3.1:-10:1.15:0&hide=moss&el=4&cam=2,7,6.2,0.1,1.0,0,26',
  '17': 'items=idle:1.0:12:-0.95:0,victory:1.3:-8:1.15:0&hide=night&el=3&cam=2,7,6.2,0.1,1.0,0,26',
  '18': `items=b:0.62:60&el=3&${HORDE}&cam=0,44,13,2.5,0.5,1.3,26`,
  '19': `items=b:0.62:60&el=4&${HORDE}&cam=0,44,13,2.5,0.5,1.3,26`,
  '20': 'strip=attack:4:0.50:0.90:52&range=1.5&gap=3.5&cam=0,18,19.4,0.62,0.9,0,24',
  '21': 'items=idle!:1.0:4&el=1&cam=4,6,5.4,0.02,1.02,0,26',
  '22': 'items=idle:1.2:10:-3.3,idle:1.9:190:-1.1,run:0.7:50:1.1,victory:1.3:-15:3.1&color=0,1,2,3&game=1&cam=0,50,11.5,0,0.7,0,28',
  '23': 'items=idle!:1.0:70:-0.85,idle!:1.0:-70:0.95&cam=0,5,4.6,-0.1,1.28,0,26',
};
const lab: LabFactory = async (engine, P) => {
  const plain = P.get('bg') === 'plain', st = pestStage(engine, Number(P.get('isle') ?? 9), 'aether'), H = plain ? () => 0 : st.height; engine.setAtmosphere(STAGE_LIGHT(DEFAULT_ATMO)); engine.sceneRadius = Number(P.get('radius') ?? 7);
  if (!plain) engine.scene.add(st.group); else { const g = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8fae74', roughness: 0.95 })); g.receiveShadow = true; engine.scene.add(g); }
  interface Pair { f: HeroFigure; d: Duet; g: Glo; act: DuetAct; fi: ReturnType<typeof idleInput>; solo: boolean } let pairs: Pair[] = [], figs: HeroFigure[] = [], glos: Glo[] = [], flock: GloFlock | null = null, day = 0, live = false; const crowd = new Crowd(new Rig(), 12); engine.scene.add(crowd.group); let mobs: { v: PestView; held: boolean }[] = [];
  const draw = (): void => { flock!.begin(engine.camera as THREE.PerspectiveCamera, engine.renderer.domElement.height); for (const q of pairs) if (!q.solo) { flock!.put(q.g); q.d.seat(); } for (const g of glos) flock!.put(g); flock!.end(); crowd.begin(); for (const m of mobs) { if (m.held && pairs[0]) { const c = pairs[0].g.view.claws; m.v.x = c.x; m.v.z = c.z; m.v.y = c.y - m.v.model.top * 0.86; } crowd.add(m.v, { ground: H, time: m.v.clock }); } crowd.end(); };
  const set = (p: URLSearchParams): void => {
    if (p.has('shot')) p = new URLSearchParams(ALBUM[p.get('shot')!]);
    for (const f of figs) { f.object.removeFromParent(); f.dispose(); } flock?.dispose(); figs = []; pairs = []; glos = []; flock = new GloFlock({ hide: (p.get('hide') ?? 'coral') as 'coral' }); engine.scene.add(flock.group); day = Number(p.get('day') ?? 0); live = p.has('live');
    const gap = Number(p.get('gap') ?? 2.2), game = p.has('game'), size = game || !p.has('unit') ? HERO_SCALE : 1, cols_ = (p.get('color') ?? '0').split(',').map((c) => PLAYER_COLORS[Number(c)]), el = Number(p.get('el') ?? 1);
    interface Item { act: string; t: number; yaw: number; x?: number; z?: number; e?: Expression; who?: HeroId } let items: Item[] = [];
    if (p.has('strip')) { const [act, n, t0, t1, yaw] = p.get('strip')!.split(':'), N = Number(n); items = Array.from({ length: N }, (_, i) => ({ act, t: Number(t0) + ((Number(t1) - Number(t0)) * i) / Math.max(1, N - 1), yaw: Number(yaw ?? 25) })); }
    else if (p.has('faces')) items = (Object.keys(EXPRESSIONS) as Expression[]).map((e) => ({ act: 'idle!', t: 1.2, yaw: 12, e }));
    else if (!p.has('glo')) items = (p.get('items') ?? 'idle:1.6:25').split(',').map((s) => { const a = s.split(':'), n = (i: number): number | undefined => (a[i] ? Number(a[i]) : undefined); return { act: a[0] || 'idle', t: n(1) ?? 1.6, yaw: n(2) ?? 20, x: n(3), z: n(4), e: (a[5] || undefined) as Expression | undefined }; });
    for (const w of p.get('with')?.split(',') ?? []) { const [who, x, z] = w.split(':'); items.push({ act: 'idle', t: 1.6, yaw: 15, who: who as HeroId, x: x ? Number(x) : undefined, z: z ? Number(z) : undefined }); }
    const cols = Number(p.get('cols') ?? Math.max(1, items.length)); camFromParams(engine, p, [0, 9, Math.max(6, cols * gap * 2.0), 0, 1.0, 0, 24]); engine.camera.updateMatrixWorld(true); const c = engine.camera.position;
    items.forEach((k, i) => {
      const row = Math.floor(i / cols), x = k.x ?? ((i % cols) - (cols - 1) / 2) * gap, z = k.z ?? -row * gap * 1.6, y = H(x, z);
      if (k.who) { const f = makeHero(k.who, PLAYER_COLORS[(i + 1) % 4]); f.object.position.set(x, y, z); engine.scene.add(f.object); new Act(f, k.yaw * D2R).to(k.t, 'idle'); f.object.position.y = y; f.uniforms.uFx.value.w = 0.13; figs.push(f); return; } const col = cols_[i % cols_.length];
      const suit = p.get('hide') ?? 'coral', f = new HeroFigure(suit === 'moss' || suit === 'night' ? emblaIn(suit) : embla, col, { low: game, coarse: game ? 1.2 : 1, scale: size, key: suit + (game ? '+game' : '') }), g = new Glo(0.37 + i * 0.13), yaw = k.yaw * D2R, d = new Duet(f, g, yaw, H), fi = idleInput(), solo = k.act.endsWith('!'), act = k.act.replace('!', '') as DuetAct, run = act === 'run' || act === 'dash', v = run ? RUN * (act === 'dash' ? 2.6 : 1) : 0;
      if (k.e) f.faceLock = k.e; if (game) f.uniforms.uFx.value.w = 0.13; f.object.position.set(x, y, z); engine.scene.add(f.object); f.ground = (gx, gz) => H(gx, gz) - f.object.position.y; d.el = act === 'run' || act === 'idle' || act === 'scarf' ? Number(p.get('el') ?? 0) : el; d.range = Number(p.get('range') ?? 3.4); d.breathing = p.has('breathe'); figs.push(f); pairs.push({ f, d, g, act, fi, solo });
      const pre = run || act === 'idle' ? 0 : 0.6, n = Math.max(1, Math.round((k.t + pre) * 60)); for (let j = n; j > 0; j--) { const xx = x - Math.sin(yaw) * (v / 60) * (j - 1), zz = z - Math.cos(yaw) * (v / 60) * (j - 1); d.move(xx, y, zz); f.object.position.set(xx, y, zz); if (game) f.showFace(Math.atan2(c.x - x, c.z - z), 0.30); d.step(1 / 60, n - j < Math.round(pre * 60) ? 'idle' : act, fi); flock!.begin(engine.camera as THREE.PerspectiveCamera); flock!.put(g); d.seat(); }
    });
    for (const it of p.has('glo') ? p.get('glo')!.split(',') : []) {
      const [name, x0, z0, yaw, e0, t0, y0] = it.split(':'), x = Number(x0 || 0), z = Number(z0 || 0), yw = Number(yaw || 0) * D2R, t = Number(t0 || 1), y = H(x, z) + Number(y0 || 0.02), g = new Glo(0.37 + glos.length * 0.13), spot = { x, y, z, yaw: yw - 0.42 }, i: GloInput = { petX: x, petZ: z, petDir: yw, petS: 0, petEl: 0, perch: spot, nest: { ...spot, yaw: yw - 0.16 }, size: 1.35, still: 0, moving: 0, ground: H, breathT: -1 }, S: Record<string, number> = { sit: 0, yawn: 0, burp: 0, scarf: 0, fly: 1, bite: 1, dive: 2, carry: 2, gasp: 3, breath: 3, swallow: 4, ride: 5 }, s1 = S[name] ?? 0;
      const run = (sec: number, f?: (q: number) => void): void => { const n = Math.round(sec * 60); for (let k = 0; k < n; k++) { f?.((k + 1) / 60); g.step(1 / 60, i); flock!.begin(); flock!.put(g); } };
      if (name === 'scarf') i.still = 99; i.petS = s1 === 2 || s1 === 5 || s1 === 3 ? 1 : 0; i.petEl = name === 'swallow' ? 0 : Number(e0 || 0); run(name === 'sit' || name === 'scarf' ? 1 : 0.6); i.petS = s1; if (name === 'yawn') g.yawn(); if (name === 'burp') g.pardon(); if (name === 'bite') { run(0.6); g.bite(); } run(t, (q) => { if (name === 'breath') i.breathT = q; if (name === 'swallow' && q > 0.34) i.petEl = Number(e0 || 0); }); glos.push(g);
    }
    mobs = (p.get('mobs')?.split(',') ?? []).map((q, i) => { const [type, x, z, yaw, held] = q.split(':'), v = new PestView(); v.type = (type === 'goblin' ? 'beetle' : type) as EnemyId; v.model = pestModel(v.type, 'fine'); v.seed = 0.17 + i * 0.21; v.age = 9; v.x = Number(x || 0); v.z = Number(z || 0); v.y = H(v.x, v.z); v.yaw = Number(yaw || 0) * D2R; v.clock = v.seed * 40 + 1; v.dt = 1 / 60; for (let k = 0; k < 30; k++) { v.clock += v.dt; face(v, v.dt); } return { v, held: !!held }; });
    if (engine.dof) engine.dof.aperture = Number(p.get('blur') ?? 0.10); draw();
    const e = pairs[0]?.f; console.log('[v] glo ' + flock.tris.join(' / ') + (e ? ` · embla ${Math.round(e.geometry.userData.tris)}${e.low ? ' low ' + e.low.index!.count / 3 : ''} bones ${e.rig.n}` : '')); if (e && p.has('by')) console.log('[v] by bone ' + Object.entries(e.geometry.userData.byBone as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([n, t]) => n + ' ' + t).join(', '));
  };
  set(P); return { set, update(dt: number) { engine.setDay(day); if (live) for (const q of pairs) q.d.step(dt, q.act, q.fi); draw(); } };
};
export default lab;
