/**
 * Tora before the camera. `?lab=fig-tora&items=idle:1.6:25,run:0.6:20 …` — every view without reloading (`tools/shot.mjs --views "…;…"`).
 *   items = pose:seconds:yaw[:x[:z[:expression[:turn[:colour 0..3]]]]]   pose = idle run aim runaim spark runspark dash | a perf (a a2 catch b c r cheer victory defeat build hello …)
 *   strip = pose:n:t0:t1:yaw[:turn] · faces=1 · with=saga,linnea (others beside her) · game=1 (size and detail of a run) · cols · gap · row
 *   fly=1 her hammer flies where the rules would have it (aim, a, a2), the rod and the great hammer are there (c, r) · period=0.84
 *   bg=isle | plain · day=0..1 · cam=yaw,pitch,dist,x,y,z,fov · color=0..3 · by=1 (triangles per bone) · live=1 (moves)
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { HeroFigure, heroes, idleInput, PLAYER_COLORS, type PerfName } from '@/view/figures';
import { RUN } from '@/view/figures/act';
import { EXPRESSIONS, type Expression } from '@/view/figures/face';
import { LANDS, makeSledge, RELEASE, tora } from '@/view/figures/tora';
import { HERO_SCALE, makeHero } from '@/view/heroes';
import type { HeroId } from '@/sim/types';

const D2R = Math.PI / 180, OUT = 20, HOME = 24, PRE = 0.6;
const RUNS = new Set(['run', 'runaim', 'runspark', 'dash']), AIMS = new Set(['aim', 'runaim', 'spark', 'runspark']);
/** one frame of a pose; k = frame number */
function step(f: HeroFigure, i: ReturnType<typeof idleInput>, pose: string, T: number, yaw: number, turn: number, period: number, fresh: boolean): void {
  const run = RUNS.has(pose), aim = AIMS.has(pose), P = pose.endsWith('spark') ? 0.45 : period; i.dir = yaw; i.aim = yaw + turn; i.shotPeriod = P; i.moving = run ? 1 : 0; i.dist = run ? (RUN * (pose === 'dash' ? 2.9 : 1)) / 60 : 0; i.dash = pose === 'dash' ? 1 : 0; i.hasTarget = aim; i.shotAge = aim ? T % P : 99; if (pose.endsWith('spark')) f.st.away = 1; if (fresh) f.play(pose as PerfName, yaw + turn); f.update(1 / 60, i);
}
const lab: LabFactory = async (engine, P) => {
  const isle = P.get('bg') === 'isle'; let height = (_x: number, _z: number): number => 0;
  if (isle) { const { pestStage, STAGE_LIGHT } = await import('./pest-stage'), s = pestStage(engine, Number(P.get('isle') ?? 9), 'aether'); engine.scene.add(s.group); height = s.height; engine.setAtmosphere(STAGE_LIGHT(DEFAULT_ATMO)); }
  else { const D = DEFAULT_ATMO; engine.setAtmosphere([D, { ...D, t: 0.5, sunAz: 100, sunEl: 14, sunColor: '#ff9a52', sunI: 3, skyMid: '#f1b58a' }, { ...D, t: 0.8, sunAz: -50, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1 }]); const g = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), patchMaterial(new THREE.MeshStandardMaterial({ color: '#' + (P.get('soil') ?? '8fae74'), roughness: 0.95 }))); g.receiveShadow = true; engine.scene.add(g); }
  engine.sceneRadius = Number(P.get('radius') ?? 7);
  interface Item { pose: string; t: number; yaw: number; x?: number; z?: number; e?: Expression; turn?: number; c?: number; who?: HeroId } interface Actor { f: HeroFigure; i: ReturnType<typeof idleInput>; k: Item; T: number }
  let acts: Actor[] = [], extra: { object: THREE.Object3D; dispose(): void }[] = [], day = 0, live = false, period = 0.84;
  const sledge = (x: number, y: number, z: number, s: number, rx: number, ry: number, rz = 0, glow = 1.8, light = 0, col: THREE.ColorRepresentation = '#e2574c'): void => { const h = makeSledge(col); h.glow(glow); h.light(light); h.object.scale.setScalar(s); h.object.rotation.set(rx, ry, rz, 'YXZ'); h.object.position.set(x, y, z); engine.scene.add(h.object); extra.push(h); };
  const set = (p: URLSearchParams): void => {
    for (const a of acts) { a.f.object.removeFromParent(); a.f.dispose(); } for (const e of extra) { e.object.removeFromParent(); e.dispose(); } acts = []; extra = []; day = Number(p.get('day') ?? 0); live = p.has('live'); period = Number(p.get('period') ?? 0.84); const gap = Number(p.get('gap') ?? 1.3), rowGap = Number(p.get('row') ?? gap * 1.6), game = p.has('game'), col = PLAYER_COLORS[Number(p.get('color') ?? 0)]; let items: Item[] = [];
    if (p.has('strip')) { const [pose, n, t0, t1, yaw, turn] = p.get('strip')!.split(':'), N = Number(n); items = Array.from({ length: N }, (_, i) => ({ pose, t: Number(t0) + ((Number(t1) - Number(t0)) * i) / Math.max(1, N - 1), yaw: Number(yaw ?? 25), turn: Number(turn ?? 0) })); }
    else if (p.has('faces')) items = (Object.keys(EXPRESSIONS) as Expression[]).map((e) => ({ pose: 'idle', t: 1.2, yaw: 12, e }));
    else items = (p.get('items') ?? 'idle:1.6:25').split(',').map((s) => { const a = s.split(':'), n = (i: number): number | undefined => (a[i] ? Number(a[i]) : undefined); return { pose: a[0] || 'idle', t: n(1) ?? 1.6, yaw: n(2) ?? 20, x: n(3), z: n(4), e: (a[5] || undefined) as Expression | undefined, turn: n(6), c: n(7) }; });
    for (const w of p.get('with')?.split(',') ?? []) items.push({ pose: 'idle', t: 1.6, yaw: 15, who: w as HeroId });
    const cols = Number(p.get('cols') ?? items.length), S = game ? HERO_SCALE : 1; camFromParams(engine, p, [0, 9, Math.max(5.4, cols * gap * 2.0), 0, 0.80, 0, 24]); const c = engine.camera.position;
    items.forEach((k, i) => {
      const row = Math.floor(i / cols), x = k.x ?? ((i % cols) - (cols - 1) / 2) * gap, z = k.z ?? -row * rowGap, mine = !k.who || k.who === ('tora' as HeroId), f = !mine ? (game ? makeHero(k.who!, PLAYER_COLORS[(i + 1) % 4]) : new HeroFigure(heroes[k.who!], PLAYER_COLORS[(i + 1) % 4])) : new HeroFigure(tora, k.c === undefined ? col : PLAYER_COLORS[k.c], { low: true, coarse: game ? 1.2 : 1, scale: S, key: game ? '+game' : '' });
      if (k.e) f.faceLock = k.e; engine.scene.add(f.object); if (isle) f.ground = (gx, gz) => height(gx, gz) - f.object.position.y; if (game) f.uniforms.uFx.value.w = 0.13;
      const inp = idleInput(), yaw = k.yaw * D2R, turn = (k.turn ?? 0) * D2R, run = RUNS.has(k.pose), still = k.pose === 'idle', isPerf = !run && !AIMS.has(k.pose) && !still, n = Math.round((k.t + (isPerf ? PRE : 0)) * 60), v = run ? (RUN * (k.pose === 'dash' ? 2.9 : 1)) / 60 : 0, face = Math.atan2(c.x - x, c.z - z);
      if (k.pose === 'c') f.st.rodStay = 1; if (k.pose === 'a2' || k.pose === 'catch') f.st.out = 1.2;
      for (let m = n; m > 0; m--) { const T = (n - m) / 60; f.object.position.set(x - Math.sin(yaw) * v * (m - 1), height(x, z), z - Math.cos(yaw) * v * (m - 1)); if (game) f.showFace(face, 0.30); step(f, inp, k.pose, isPerf ? T - PRE : T, yaw, turn, period, isPerf && n - m === Math.round(PRE * 60)); }
      acts.push({ f, i: inp, k, T: k.t });
      if (p.has('fly') && mine) { // the rest of the story
        const a = yaw + turn, sx = Math.sin(a), cz = Math.cos(a), y0 = height(x, z), hand = 0.98 * S; let d = -1, age = 0; if (AIMS.has(k.pose) && !k.pose.endsWith('spark')) { age = k.t % period; const reach = ((period - 0.15) * OUT * HOME) / (OUT + HOME), up = reach / OUT; d = age < up ? 0.9 + age * OUT : age < period - 0.15 ? 0.7 + (period - 0.15 - age) * HOME : -1; } else if (k.pose === 'a' && k.t > RELEASE.a) { age = k.t - RELEASE.a; d = 0.9 + age * OUT; }
        if (d > 0 && d < 6) sledge(x + sx * d, y0 + hand, z + cz * d, S, age * 26, a, 0, 2.2);
        if (k.pose === 'r' && k.t > LANDS.r - 0.2) { const q = Math.min(1, (k.t - LANDS.r + 0.2) / 0.2), s = 4.6 * S, h = (1 - q * q) * 9; sledge(x + sx * 3.0, y0 + 0.44 * s * 0.5 + h, z + cz * 3.0, s, -Math.PI / 2 - 0.45, 0.45, Math.PI / 2, 2.4, 0.22); }
      }
    });
    if (engine.dof) engine.dof.aperture = Number(p.get('blur') ?? (isle ? 0.12 : 0));
    const f0 = acts[0].f; console.log('[v] tris ' + [...new Set(acts.map(({ f }) => `${f.spec.id} ${Math.round(f.geometry.userData.tris)}${f.low ? ' low ' + f.low.index!.count / 3 : ''} bones ${f.rig.n}`))].join(', ')); if (p.has('by')) console.log('[v] by bone ' + Object.entries(f0.geometry.userData.byBone as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([n, t]) => n + ' ' + t).join(', ') + (f0.low ? ' | low ' + Object.entries((f0.low.userData.byBone ?? {}) as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([n, t]) => n + ' ' + t).join(', ') : ''));
  };
  set(P); return { set, update(dt) { engine.setDay(day); if (live) for (const a of acts) { const n = a.T; a.T += dt; const perf = !RUNS.has(a.k.pose) && !AIMS.has(a.k.pose) && a.k.pose !== 'idle'; step(a.f, a.i, a.k.pose, a.T, a.k.yaw * D2R, (a.k.turn ?? 0) * D2R, period, perf && Math.floor(a.T / 2.2) !== Math.floor(n / 2.2)); } } };
};
export default lab;
