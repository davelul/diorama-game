/**
 * Ylva and Grim before the camera. `?lab=fig-ylva&items=pair/idle:4:20,y/a:.28:60:2 …` — every view without reloading (`tools/shot.mjs --views "…;…"`). Without `items` they live: run, strike, ride and rest in a loop.
 *   items = who/pose:seconds:yaw[:x[:z[:expression]]]
 *     who   y (she) · g (the wolf) · pair (he at her left heel) · ride · pack (four of ice) · or another hero (saga, linnea …)
 *     pose  y, pair, heroes: idle run dash at0 at1 at2 up0 … | ready-a | a perf (a b c r land cheer hello mend build victory defeat …) — `seconds` counts from the blow or from the start of the performance
 *           g: follow pet sit lie howl bite hold hang leap drop | a speed in figure units a second (1 walks, 2.2 trots, 6 gallops)
 *   view = one of VIEWS below: the pictures her work is judged by, always the same
 *   strip = who/pose:n:t0:t1:yaw[:gap] · cam=yaw,pitch,dist,x,y,z,fov · bg=isle | plain · soil=hex · day=0..1 · color=0..3 · look=deg (they look up at somebody who stands there) · lift=0
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { pestStage, STAGE_LIGHT } from './pest-stage';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { Wolves, type Wolf, type WolfAct } from '@/view/companions/grim';
import { HeroFigure, heroes, idleInput, PLAYER_COLORS, type FigInput, type HeroSpec, type PerfName } from '@/view/figures';
import type { Expression } from '@/view/figures/face';
import { BESIDE, HEEL, handOn, seatOn, ylva } from '@/view/figures/ylva';
import { HERO_SCALE } from '@/view/heroes';
import { damp, wrapAngle } from '@/core/math';
import type { HeroId } from '@/sim/types';

const D2R = Math.PI / 180, S = HERO_SCALE, RUN = 6.5, PERIOD = 0.62;
const { sin, cos, max } = Math;
const CAST4 = 'saga/idle:1.5:20:-3.3:0::0,pair/idle:5:20:0:0::1,tinn/idle:1.5:20:3.5:0::2';
const VIEWS: Record<string, string> = {
  turn: 'items=y/idle:1.5:15:-3.0,y/idle:1.5:-62:-1.0,y/idle:1.5:180:1.0,y/idle:1.5:96:3.0&cam=0,8,11.5,0,1.22,0,26', face: 'items=y/idle:1.5:12&cam=0,8,3.5,0,1.76,0,24&look=0', side: 'items=y/idle:1.5:-62&cam=0,10,3.7,0,1.74,0,24',
  idle: 'items=pair/idle:5.2:18&cam=0,9,8.2,0.55,1.05,0,26', night: 'items=y/idle:3:24:-0.75,g/sit:3:-8:0.75:-.3&day=.78&cam=0,8,7.6,0.55,1.0,0,26', behind: 'items=pair/idle:5.2:160&cam=0,16,9,-0.55,1.0,0,26',
  attack: 'items=y/at2:.07:70&cam=0,7,8.4,1.3,1.0,0,26&color=0', dash: 'items=y/dash:.2:72&cam=0,7,7,0.3,0.85,0,26&color=3',
  'leap-strip': 'strip=y/a:5:.06:.38:75:2.5&cam=0,5,18.2,0.5,1.9,0,26', leap: 'items=y/a:.25:60&cam=0,2,6.8,0.4,2.2,0,26&color=3', b: 'items=pair/b:.15:50&cam=0,6,8.2,0.9,1.05,0,26&color=2', howl: 'items=pair/c:.55:30&cam=-4,5,7.5,0.45,1.3,0,26',
  r: 'items=y/r:1.15:20&cam=0,5,6.8,0,1.35,0,26&color=0', 'r-pack': 'items=pack/6.5:.3:40:1.2:1.4,y/r:1.15:24:-1.8:-2.4&day=.72&cam=8,20,13,0,0.9,0,26&color=0',
  ride: 'items=ride/run:.66:64&cam=0,7,7.2,0.2,1.2,0,26', 'ride-front': 'items=ride/run:.60:28&cam=-6,6,7.2,0.1,1.2,0,26&color=3', run: 'strip=y/run:4:0:.42:76:2.75&cam=0,6,15.6,0.1,1.1,0,26',
  gallop: 'strip=g/6.5:4:0:.36:80:3.4&cam=0,8,18.8,-0.1,0.9,0,26', trot: 'strip=g/2.2:4:0:.5:80:3.1&cam=0,8,16.3,0,0.9,0,26', victory: 'items=pair/victory:2.8:10&cam=-15,8,7.6,0.5,1.15,0,26&color=2',
  emotes: 'items=y/mend:.5:25:-2.5,y/hello:.6:10:-.8,y/cheer:.55:15:1.0,y/defeat:2:30:2.7&cam=0,6,11,0,1.3,0,26', closer: `items=${CAST4},ride/run:.66:80:-1:3.6::3&cam=0,42,30,0.2,0.4,1,26&look=0`, play: `items=${CAST4},ride/run:.66:80:-1.4:3.8::3,y/run:.3:70:3.4:3.4::0,linnea/idle:1.5:20:-5:3::1&cam=0,50,56,0.2,0.4,1,25&look=0`,
};
interface Cast { fig?: HeroFigure; pack?: Wolves }
const lab: LabFactory = async (engine, P) => {
  const isle = (P.get('bg') ?? 'isle') === 'isle'; let H = (_x: number, _z: number): number => 0;
  if (isle) { const s = pestStage(engine, Number(P.get('isle') ?? 9), 'aether'); engine.scene.add(s.group); H = (x, z) => max(s.height(x, z), -0.6); engine.setAtmosphere(STAGE_LIGHT(DEFAULT_ATMO)); }
  else { engine.setAtmosphere([DEFAULT_ATMO, { ...DEFAULT_ATMO, t: 1 }]); const g = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), patchMaterial(new THREE.MeshStandardMaterial({ color: '#' + (P.get('soil') ?? '8fae74'), roughness: 0.95 }))); g.receiveShadow = true; engine.scene.add(g); }
  engine.sceneRadius = Number(P.get('isle') ?? 9); let cast: Cast[] = [], day = 0, live = false, face: number | null = null; const at = new THREE.Vector3();
  const hero = (spec: HeroSpec, color: string): HeroFigure => { const f = new HeroFigure(spec, color, { scale: S, low: true }); engine.scene.add(f.object); cast.push({ fig: f }); return f; }, wolves = (n: number, color: string, ice = false): Wolves => { const w = new Wolves(n, { color, ice, scale: S }); engine.scene.add(w.group); cast.push({ pack: w }); return w; };
  /** the sim in small: both of them straight to second t of something, standing at x, z at that moment */
  const pose = (who: string, what: string, t: number, yaw: number, x: number, z: number, color: string, expr?: string): void => {
    const sn = sin(yaw), cs = cos(yaw), she = who !== 'g' && who !== 'pack', he = who === 'g' || who === 'pair' || who === 'ride' || who === 'pack', f = she ? hero(who === 'y' || who === 'pair' || who === 'ride' ? ylva : heroes[who as HeroId], color) : null, pack = he ? wolves(who === 'pack' ? 4 : 1, color, who === 'pack') : null, i = idleInput(); i.dir = i.aim = yaw; i.shotPeriod = PERIOD; if (f && expr) f.faceLock = expr as Expression;
    const ground = (ox: number, oz: number) => (a: number, b: number): number => H(a, b) - H(ox, oz), atk = /^(at|up)(\d)$/.exec(what), run = what === 'run' || what === 'dash' || who === 'ride', num = Number(what), v = Number.isFinite(num) ? num * S : what === 'dash' ? 16 : who === 'ride' ? 11 : run ? RUN : 0, pre = run || v ? 1.2 : 0.8, dt = 1 / 120, n = Math.round((pre + max(0, t)) / dt);
    const W: Record<string, [WolfAct, number, number]> = { hang: ['hold', 1.5, 0], leap: ['leap', 0.9, 0.8], drop: ['leap', 0.7, -0.8] }, sheOf: Record<string, WolfAct> = { c: 'howl', victory: 'lie', idle: 'pet' };
    for (let k = n; k >= 0; k--) {
      const T = (n - k) * dt - pre, X = x - sn * v * dt * k, Z = z - cs * v * dt * k;
      if (pack) pack.all.forEach((w, j) => { const s = pack.rows > 1 ? [[0, 0], [1.1, -0.8], [-1.15, -1.0], [0.1, -2.0]][j] : who === 'pair' ? (what === 'idle' ? [BESIDE.x * S, BESIDE.z * S] : [HEEL.x * S, HEEL.z * S * (what === 'run' || what === 'dash' ? 1.2 : 1)]) : [0, 0], wx = X + s[0] * cs + s[1] * sn, wz = Z + s[1] * cs - s[0] * sn; w.ground = ground(wx, wz); const a: [WolfAct, number, number] = who === 'ride' ? ['ride', 0, 0] : who === 'pair' ? [sheOf[what] ?? 'follow', 0, 0] : W[what] ?? [v ? 'follow' : (what as WolfAct), 0, 0]; if (T >= 0 && (w.act !== a[0] && !(a[0] === 'bite' && T > dt))) w.play(a[0]); w.air = T >= 0 ? a[1] * S : 0; w.rise = a[2]; if (who === 'pack') w.t += j * 0.01; w.update(dt, wx, H(wx, wz), wz, yaw + (who === 'pair' && what === 'idle' ? BESIDE.turn : 0)); });
      if (!f) continue;
      let y = H(X, Z), fx = X, fz = Z; i.moving = run && who !== 'ride' ? 1 : 0; i.dist = who === 'ride' ? 0 : v * dt; i.dash = what === 'dash' ? 1 : 0;
      if (atk) { const c = Number(atk[2]); i.hasTarget = T > -0.4; i.up = atk[1] === 'up'; i.shotAge = T < 0 ? (T > -0.4 ? PERIOD + T : 99) : T; if (T < 0) { f.st.age = 99; f.st.n = c; } if (T >= 0 && T < dt) { f.st.age = 99; f.st.n = (c + 2) % 3; } } else if (T >= 0 && T < dt && !run && what !== 'idle') { if (what.startsWith('ready-')) i.ready = what.slice(6) as 'a'; else f.play(what as PerfName, yaw); }
      if (who === 'ride') { const w = pack!.all[0]; if (k === n) f.play('ride'); fx = w.saddle.x; fz = w.saddle.z; y = H(fx, fz); seatOn(f, (w.saddle.y - y) / S, yaw, w.beat); } f.ground = ground(fx, fz); f.object.position.set(fx, y, fz); if (who === 'pair') handOn(f, pack!.all[0].crown, what === 'idle' ? 1 : 0);
      if (face !== null) f.showFace(face, 0.26); f.update(dt, i); if (pack && who === 'pair' && what === 'idle') pack.all[0].look = 0.1;
    }
    pack?.sync();
  };
  // ---- alive: what a few seconds of a game look like
  const PLAN: [number, string][] = [[2.6, 'run'], [2.5, 'fight'], [0.8, 'a'], [1.1, 'b'], [2.4, 'run'], [1.3, 'c'], [3.2, 'ride'], [1.6, 'r'], [7, 'idle']]; let L: { f: HeroFigure; w: Wolves; i: FigInput; t: number; k: number; x: number; z: number; dir: number; wx: number; wz: number; wd: number; prey: number } | null = null;
  const play = (): void => { const c = PLAYER_COLORS[Number(P.get('color') ?? 1)], f = hero(ylva, c), i = idleInput(); i.shotPeriod = PERIOD; L = { f, w: wolves(1, c), i, t: 0, k: 0, x: 0, z: 3, dir: 1.57, wx: 0.8, wz: 2.5, wd: 1.57, prey: 0 }; };
  const step = (dt: number): void => {
    const l = L!, f = l.f, w = l.w.all[0], i = l.i; l.t += dt; let [len, what] = PLAN[l.k]; if (l.t > len) { l.t = 0; l.k = (l.k + 1) % PLAN.length; [len, what] = PLAN[l.k]; if (what === 'ride') w.play('ride'); else w.play('follow'); f.stop('ride'); i.shotAge = 99; if (what.length === 1) { f.play(what as PerfName, l.dir); if (what === 'c') w.play('howl'); } if (what === 'ride') f.play('ride'); }
    const go = what === 'run' || what === 'ride', v = what === 'ride' ? 10.5 : go ? RUN : what === 'a' && l.t > 0.05 && l.t < 0.345 ? 9 : 0, home = Math.atan2(-l.x, -l.z), r = Math.hypot(l.x, l.z); if (go) { const turn = r > 4.6 ? wrapAngle(home - l.dir) * 2.4 : 0.9 * sin(l.t * 1.7 + l.k); l.dir = wrapAngle(l.dir + turn * dt); } l.x += sin(l.dir) * v * dt; l.z += cos(l.dir) * v * dt;
    i.dir = i.aim = l.dir; i.moving = what === 'run' ? 1 : 0; i.dist = what === 'run' ? v * dt : 0; i.hasTarget = what === 'fight'; if (what === 'fight') { i.shotAge = l.t < 0.25 ? 99 : (l.t - 0.25) % PERIOD; }
    const sn = sin(l.dir), cs = cos(l.dir), far = what === 'fight' ? 2.5 : what === 'b' ? 4.2 : 0, at0 = what === 'idle' ? BESIDE : HEEL, hx = far ? 0.9 : at0.x * S, hz = far || at0.z * S, tx = l.x + (what === 'ride' ? 0 : hx * cs + hz * sn), tz = l.z + (what === 'ride' ? 0 : hz * cs - hx * sn), dx = tx - l.wx, dz = tz - l.wz, d = Math.hypot(dx, dz), sp = what === 'ride' ? 99 : Math.min(d / max(dt, 1e-3), d < 0.05 ? 0 : 1.2 + d * 7, 15); if (d > 1e-4) { l.wx += (dx / d) * Math.min(d, sp * dt); l.wz += (dz / d) * Math.min(d, sp * dt); } const wd = what === 'ride' || d < 0.3 ? l.dir + at0.turn * (what === 'idle' ? 1 : 0) : Math.atan2(dx, dz); l.wd = wrapAngle(l.wd + wrapAngle(wd - l.wd) * (1 - Math.exp(-11 * dt))); if (what === 'fight' && d < 0.3 && w.act === 'follow' && (l.t * 1.25) % 1 < 0.05) w.play('bite'); if (what === 'b') { if (d < 0.5) w.play('hold'); } if (what === 'idle') { if (d < 0.1 && w.act === 'follow') w.play('pet'); }
    w.ground = (a, b) => H(a, b) - H(l.wx, l.wz); w.update(dt, l.wx, H(l.wx, l.wz), l.wz, l.wd); l.w.sync(); let fx = l.x, fz = l.z; if (what === 'ride') { fx = w.saddle.x; fz = w.saddle.z; seatOn(f, (w.saddle.y - H(fx, fz)) / S, l.wd, w.beat); } f.ground = (a, b) => H(a, b) - H(fx, fz); f.object.position.set(fx, H(fx, fz), fz); handOn(f, w.crown, what === 'idle' && w.act === 'pet' ? 1 : 0); f.update(dt, i); at.x = damp(at.x, l.x * 0.5, 2, dt); at.z = damp(at.z, l.z * 0.5, 2, dt);
  };
  const set = (q: URLSearchParams): void => {
    const p = q.has('view') ? new URLSearchParams(VIEWS[q.get('view')!] ?? q.get('view')!) : q;
    for (const c of cast) { if (c.fig) { c.fig.object.removeFromParent(); c.fig.dispose(); } c.pack?.dispose(); } cast = []; L = null; day = Number(p.get('day') ?? 0); const color = PLAYER_COLORS[Number(p.get('color') ?? 1)]; face = p.has('look') ? Number(p.get('look')) * D2R : null; live = !p.has('items') && !p.has('strip');
    for (const s of (p.get('items') ?? '').split(',').filter(Boolean)) { const [a, t, yaw, x, z, e, col] = s.split(':'), [who, what] = a.split('/'); pose(who, what, Number(t || 0), Number(yaw || 0) * D2R, Number(x || 0), Number(z || 0), col ? PLAYER_COLORS[Number(col)] : color, e || undefined); }
    if (p.has('strip')) { const [a, n0, t0, t1, yaw, gap] = p.get('strip')!.split(':'), [who, what] = a.split('/'), n = Number(n0); for (let k = 0; k < n; k++) pose(who, what, Number(t0) + ((Number(t1) - Number(t0)) * k) / max(1, n - 1), Number(yaw || 90) * D2R, (k - (n - 1) / 2) * Number(gap || 1.9), 0, color); }
    if (live) play(); camFromParams(engine, p, live ? [30, 30, 15, 0, 0.8, 0, 34] : [18, 10, 6.4, 0, 1.0, 0, 26]);
  };
  set(P); return { set, update(dt) { engine.setDay(day); for (const c of cast) c.pack?.night(day); if (live) step(Math.min(dt, 0.05)); } };
};
export default lab;
