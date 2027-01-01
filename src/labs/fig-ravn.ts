/**
 * Ravn before the camera. `?lab=fig-ravn&items=idle:1.6:25,run:0.6:20 …` — every view without reloading (`tools/shot.mjs --views "…;…"`).
 *   items = pose:seconds:yaw[:x[:z[:expression[:turn[:colour 0-3]]]]]   pose = idle run runaim aim dash | ready-a … ready-r (held while the player aims) | a perf (a b c r a2 hello cheer victory defeat …) · wear=own.frost.dove.magpie (one for each)
 *   strip = pose:n:t0:t1:yaw · faces=1 · with=saga,rune (others beside him, as in a run) · game=1 (size and detail as in a run)
 *   bg=isle | plain · day=0..1 · cam=yaw,pitch,dist,x,y,z,fov · gap · cols · color=0..3 · raven=1 · by=1 (triangles per bone) · rates=1 (how far 60 and 165 Hz are apart)
 *   scene = four (the great one) | step (from there to here) | looks (fold, afterimage, copy, going)
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { HeroFigure, heroes, idleInput, PLAYER_COLORS, type PerfName } from '@/view/figures';
import { Act, RUN } from '@/view/figures/act';
import { EXPRESSIONS, type Expression } from '@/view/figures/face';
import { ravn, ravenOn, Shades, wear, type RavnLook } from '@/view/figures/ravn';
import { HERO_SCALE, makeHero } from '@/view/heroes';
import type { HeroId } from '@/sim/types';

const D2R = Math.PI / 180, PERIOD = 0.54;
/** straight to second t of a pose */
function drive(f: HeroFigure, pose: string, t: number, yaw: number, turn = 0, face?: number, hz = 60): void {
  const i = idleInput(), run = pose === 'run' || pose === 'runaim' || pose === 'dash', aim = pose === 'aim' || pose === 'runaim', hold = pose.startsWith('ready-'), perf = !run && !aim && !hold && pose !== 'idle', pre = perf ? 0.5 : 0, n = Math.max(1, Math.round((t + pre) * hz)), o = f.object.position, x = o.x, z = o.z, v = run ? (RUN * (pose === 'dash' ? 2.9 : 1)) / hz : 0;
  i.dir = yaw; i.aim = yaw + turn; i.shotPeriod = PERIOD;
  for (let k = n; k > 0; k--) { const T = (n - k) / hz; o.x = x - Math.sin(yaw) * v * (k - 1); o.z = z - Math.cos(yaw) * v * (k - 1); i.moving = run ? 1 : 0; i.dist = v; i.dash = pose === 'dash' ? 1 : 0; i.hasTarget = aim; i.ready = hold ? (pose.slice(6) as 'a') : ''; i.shotAge = aim ? T % PERIOD : 99; if (perf && n - k === Math.round(pre * hz)) f.play(pose as PerfName, yaw + turn); if (face !== undefined) f.showFace(face, 0.30); f.update(1 / hz, i); }
}
const lab: LabFactory = async (engine, P) => {
  const isle = P.get('bg') === 'isle'; let height = (_x: number, _z: number): number => 0;
  if (isle) { const { pestStage, STAGE_LIGHT } = await import('./pest-stage'), s = pestStage(engine, Number(P.get('isle') ?? 9), 'aether'); engine.scene.add(s.group); height = s.height; engine.setAtmosphere(STAGE_LIGHT(DEFAULT_ATMO)); }
  else { const D = DEFAULT_ATMO; engine.setAtmosphere([D, { ...D, t: 0.5, sunAz: 100, sunEl: 14, sunColor: '#ff9a52', sunI: 3, skyMid: '#f1b58a' }, { ...D, t: 0.8, sunAz: -50, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1 }]); const g = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), patchMaterial(new THREE.MeshStandardMaterial({ color: '#' + (P.get('soil') ?? '8fae74'), roughness: 0.95 }))); g.receiveShadow = true; engine.scene.add(g); }
  engine.sceneRadius = Number(P.get('radius') ?? 7); let figs: HeroFigure[] = [], shades: Shades[] = [], day = 0;
  const at = (x: number, z: number, yaw: number, k: number): THREE.Matrix4 => new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(k, k, k));
  /** pictures with more of him in them than there are */
  const scene = (p: URLSearchParams, col: string): void => {
    const game = p.has('game'), K = game ? HERO_SCALE : 1, yaw = Number(p.get('yaw') ?? 20) * D2R, mk = (x: number, z: number): HeroFigure => { const f = new HeroFigure(ravn, col, { low: true, coarse: game ? 1.2 : 1, scale: K, key: game ? '+game' : '+low' }); f.object.position.set(x, height(x, z), z); if (isle) f.ground = (gx, gz) => height(gx, gz) - f.object.position.y; engine.scene.add(f.object); figs.push(f); return f; }, sh = (f: HeroFigure): Shades => { const s = new Shades(f); engine.scene.add(s.mesh); shades.push(s); return s; }, run = (s: Shades, t: number): void => { for (let i = 0; i < Math.round(t * 120); i++) s.update(1 / 120); };
    const kind = p.get('scene'); if (kind === 'four') { const f = mk(0, 0); drive(f, p.get('pose') ?? 'r', Number(p.get('t') ?? 0.84), yaw); const s = sh(f), R = (Number(p.get('r') ?? 2.2) / HERO_SCALE) * K; for (const a of [-1, 1, 0]) { const A = yaw + (a ? a * 1.45 : Math.PI); s.mirror(f, at(Math.sin(A) * R, Math.cos(A) * R, yaw - a * 0.35, K)); } run(s, 0.5); }
    else if (kind === 'step') { const L = Number(p.get('len') ?? 3.2), dx = Math.sin(yaw), dz = Math.cos(yaw), f = mk((-dx * L) / 2, (-dz * L) / 2); drive(f, 'aim', 0.60, yaw); const s = sh(f); f.object.updateWorldMatrix(true, true); s.leave('copy'); run(s, 0.3); for (const q of [0.45, 0.62, 0.8]) { drive(f, 'dash', 0.2, yaw); f.object.position.set(dx * L * (q - 0.5), height(dx * L * (q - 0.5), dz * L * (q - 0.5)), dz * L * (q - 0.5)); f.object.updateWorldMatrix(true, true); s.leave('after'); run(s, 0.07); } f.object.position.set((dx * L) / 2, height((dx * L) / 2, (dz * L) / 2), (dz * L) / 2); drive(f, 'a', Number(p.get('t') ?? 0.18), yaw); }
    else { const P: [string, number][] = [['idle', 1.6], ['aim', 0.60], ['dash', 0.2], ['aim', 1.14], ['aim', 0.60]]; P.forEach(([pose, t], i) => { const x = (i - 2) * 1.5, f = mk(x, 0); drive(f, pose, t, yaw); f.object.updateWorldMatrix(true, true); const s = sh(f); if (i === 0) { s.leave('copy'); run(s, 0.4); } if (i === 1) { s.leave('fold'); run(s, 0.06); } if (i === 2) { s.leave('after'); run(s, 0.13); } if (i === 3) { s.leave('copy'); run(s, 0.4); } if (i === 4) { s.end(s.leave('copy')); run(s, 0.17); } f.object.visible = false; }); }
    console.log('[v] tris ' + figs[0].geometry.userData.tris + ' low ' + figs[0].low!.index!.count / 3);
  };
  /** the same seconds at 60 and at 165 Hz: the bone that is furthest off, in hundredths of a unit */
  const rates = (): void => {
    const out: string[] = []; for (const [pose, t] of [['idle', 4.2], ['idle', 13], ['run', 1.5], ['aim', 1.5], ['dash', 0.3], ['a', 0.3], ['b', 0.4], ['c', 0.5], ['r', 0.9], ['cheer', 0.9], ['hello', 0.8], ['victory', 2], ['defeat', 1.5], ['ready-a', 1]] as const) {
      const [a, b] = [60, 165].map((hz) => { const f = new HeroFigure(ravn, '#c23a26'); drive(f, pose, t, 0.3, 0, undefined, hz); const q = f.rig.names.map((n, i) => ({ n, e: f.rig.world[i].elements.slice(12, 15), on: f.rig.world[i].elements[0] !== 0 || f.rig.world[i].elements[5] !== 0 })); f.dispose(); return q; });
      const d = a.map((x, i) => ({ n: x.n, d: x.on && b[i].on ? Math.hypot(x.e[0] - b[i].e[0], x.e[1] - b[i].e[1], x.e[2] - b[i].e[2]) * 100 : x.on === b[i].on ? 0 : 99 })).sort((x, y) => y.d - x.d); out.push(`${pose} ${d[0].n} ${d[0].d.toFixed(1)}`);
    }
    console.log('[v] rates ' + out.join(' · '));
  };
  if (P.has('rates')) rates();
  const set = (p: URLSearchParams): void => {
    for (const q of shades) q.dispose(); shades = []; for (const f of figs) { f.object.removeFromParent(); f.dispose(); } figs = []; day = Number(p.get('day') ?? 0); const gap = Number(p.get('gap') ?? 1.3), game = p.has('game'), col = PLAYER_COLORS[Number(p.get('color') ?? 0) % 4];
    interface Item { pose: string; t: number; yaw: number; x?: number; z?: number; e?: Expression; turn?: number; look?: number; who?: HeroId } let items: Item[] = [];
    if (p.has('strip')) { const [pose, n, t0, t1, yaw] = p.get('strip')!.split(':'), N = Number(n); items = Array.from({ length: N }, (_, i) => ({ pose, t: Number(t0) + ((Number(t1) - Number(t0)) * i) / Math.max(1, N - 1), yaw: Number(yaw ?? 25) })); }
    else if (p.has('faces')) items = (Object.keys(EXPRESSIONS) as Expression[]).map((e) => ({ pose: 'idle', t: 1.2, yaw: 12, e }));
    else items = (p.get('items') ?? 'idle:1.6:25').split(',').map((s) => { const a = s.split(':'), n = (i: number): number | undefined => (a[i] ? Number(a[i]) : undefined); return { pose: a[0] || 'idle', t: n(1) ?? 1.6, yaw: n(2) ?? 20, x: n(3), z: n(4), e: (a[5] || undefined) as Expression | undefined, turn: n(6), look: n(7) }; });
    for (const w of p.get('with')?.split(',') ?? []) items.push({ pose: 'idle', t: 1.6, yaw: 15, who: w as HeroId });
    if (p.has('scene')) { scene(p, col); camFromParams(engine, p, [0, 16, 9, 0, 0.8, 0, 24]); if (engine.dof) engine.dof.aperture = Number(p.get('blur') ?? 0); return; }
    camFromParams(engine, p, [0, 9, Math.max(5.4, Number(p.get('cols') ?? items.length) * gap * 2.0), 0, 0.80, 0, 24]); const c = engine.camera.position, cols = Number(p.get('cols') ?? items.length);
    items.forEach((k, i) => {
      const row = Math.floor(i / cols), x = k.x ?? ((i % cols) - (cols - 1) / 2) * gap, z = k.z ?? -row * gap * 1.6, f = k.who ? (game ? makeHero(k.who, PLAYER_COLORS[(i + 1) % 4]) : new HeroFigure(heroes[k.who], PLAYER_COLORS[(i + 1) % 4])) : new HeroFigure(ravn, k.look !== undefined ? PLAYER_COLORS[k.look % 4] : col, { low: game, coarse: game ? 1.2 : 1, scale: game ? HERO_SCALE : 1, key: game ? '+game' : '' });
      if (k.e) f.faceLock = k.e; if (p.has('raven') && !k.who) ravenOn(f, true); if (p.has('wear') && !k.who) wear(f, (p.get('wear')!.split('.')[i] ?? p.get('wear')!.split('.')[0]) as RavnLook); f.object.position.set(x, height(x, z), z); engine.scene.add(f.object); if (isle) f.ground = (gx, gz) => height(gx, gz) - f.object.position.y; if (game) f.uniforms.uFx.value.w = 0.13;
      const face = game ? Math.atan2(c.x - x, c.z - z) : undefined; if (k.who) new Act(f, k.yaw * D2R).to(k.t, 'idle'); else drive(f, k.pose, k.t, k.yaw * D2R, (k.turn ?? 0) * D2R, face); f.object.position.y = height(x, z); figs.push(f);
    });
    if (engine.dof) engine.dof.aperture = Number(p.get('blur') ?? (isle ? 0.12 : 0));
    console.log('[v] tris ' + [...new Set(figs.map((f) => `${f.spec.id} ${Math.round(f.geometry.userData.tris)}${f.low ? ' low ' + f.low.index!.count / 3 : ''} bones ${f.rig.n}`))].join(', '));
    if (p.has('by')) console.log('[v] by bone ' + Object.entries(figs[0].geometry.userData.byBone as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 22).map(([n, t]) => n + ' ' + t).join(', '));
  };
  set(P); return { set, update() { engine.setDay(day); } };
};
export default lab;
