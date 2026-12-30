/**
 * Figure studio. `?lab=heroes&hero=linnea&pose=aim&day=0.2&t=1.2&yaw=20`
 *   show=turn (default) | round | all | anim | far | display | soldiers (&kind=tin) | stag
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { buildHeroFigure, heroes, HeroFigure, idleInput, PLAYER_COLORS, type DisplayPose, type FigInput } from '@/view/figures';
import { CharmRack } from '@/view/figures/charms';
import { makeHero } from '@/view/heroes';
import { Troop, type TroopKind } from '@/view/figures/troops';
import { Stags } from '@/view/figures/stag';
import { syncFx } from '@/view/fx/common';
import type { HeroId } from '@/sim/types';

const ORDER: HeroId[] = ['linnea', 'tinn', 'flint', 'naal'];
export type LabPose = 'idle' | 'aim' | 'run' | 'runaim' | 'steady' | 'dash' | 'q' | 'r' | 'hit' | 'down' | 'cheer' | 'pour' | 'build';
/** deterministic driver: puts a figure at time t of a pose */
class Actor {
  readonly fig: HeroFigure; private i: FigInput = idleInput(); private t = 0; private fired = false; private shot = 0;
  constructor(hero: HeroId, color: number, readonly pose: LabPose, readonly yaw: number, game = false, charms: string[] = []) { this.fig = game ? makeHero(hero, PLAYER_COLORS[color]) : new HeroFigure(heroes[hero], PLAYER_COLORS[color]); if (game) { const r = new CharmRack(hero); r.set(charms); this.fig.onRigid = (f, dt) => r.update(f, dt); } this.i.dir = this.i.aim = yaw; }
  step(dt: number): void {
    const i = this.i, p = this.pose; this.t += dt; const t = this.t; i.moving = 0; i.dist = 0; i.shotAge = 99; i.shotPeriod = this.fig.spec.weapon.kind === 'crossbow' ? 1.3 : 0.8;
    if (p === 'run' || p === 'runaim' || p === 'dash') { i.moving = 1; i.dist = 6 * dt; } if (p === 'dash') i.dash = 1;
    if (p === 'aim' || p === 'runaim' || p === 'steady') { i.hasTarget = true; i.steady = p === 'steady'; this.shot += dt; if (this.shot > i.shotPeriod) this.shot -= i.shotPeriod; i.shotAge = this.shot; if (p === 'runaim') i.aim = this.yaw + 1.2; }
    if (p === 'pour') i.pouring = true; if (p === 'down') i.down = t > 0.1; if (!this.fired && t > 0.15) { this.fired = true; if (p === 'q' || p === 'r' || p === 'hit' || p === 'cheer' || p === 'build') this.fig.play(p, this.yaw + 0.3); }
    if (i.dist) { const o = this.fig.object.position; o.x += Math.sin(this.yaw) * i.dist; o.z += Math.cos(this.yaw) * i.dist; }
    this.fig.update(dt, i);
  }
}
const lab: LabFactory = (engine, P) => {
  const day = Number(P.get('day') ?? 0), D = DEFAULT_ATMO; engine.setAtmosphere([D, { ...D, t: 0.5, sunAz: 100, sunEl: 14, sunColor: '#ff9a52', sunI: 3, skyMid: '#f1b58a' }, { ...D, t: 0.8, sunAz: -50, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1, back: { top: '#0a0c14', low: '#141a28' } }, { ...D, t: 1, night: 1 }]);
  const show = P.get('show') ?? 'turn', hero = (P.get('hero') ?? 'linnea') as HeroId, pose = (P.get('pose') ?? 'idle') as LabPose, color = Number(P.get('color') ?? 0), at = Number(P.get('t') ?? 1.2), yaw = Number(P.get('yaw') ?? 0) * Math.PI / 180;
  const game = P.has('game') || P.has('charms'), charms = (P.get('charms') ?? '').split(',').filter(Boolean), mk = (h: HeroId, c: number, p: LabPose, y: number): Actor => new Actor(h, c, p, y, game, charms); const shelf: ReturnType<typeof buildHeroFigure>[] = [];
  const g = new THREE.Mesh(new THREE.CircleGeometry(show === 'far' ? 30 : 14, 64).rotateX(-Math.PI / 2), patchMaterial(new THREE.MeshStandardMaterial({ color: show === 'far' ? '#7f9a55' : '#b9a48a', roughness: 0.92 }))); g.receiveShadow = true; engine.scene.add(g); engine.sceneRadius = show === 'far' ? 20 : 6;
  const actors: { a: Actor; x: number; z: number; to: number }[] = []; const put = (a: Actor, x: number, z: number, to: number): void => { a.fig.object.position.set(x, 0, z); engine.scene.add(a.fig.object); actors.push({ a, x, z, to }); };
  if (show === 'turn') { put(mk(hero, color, pose, yaw), 0, 0, at); camFromParams(engine, P, [18, 12, 5.2, 0, 0.82, 0, 26]); }
  else if (show === 'round') { [0, 90, 180, 270].forEach((y, i) => put(mk(hero, color, pose, yaw + y * Math.PI / 180), (i - 1.5) * 1.35, 0, at)); camFromParams(engine, P, [0, 10, 9.5, 0, 0.8, 0, 26]); }
  else if (show === 'all') { ORDER.filter((h) => heroes[h]).forEach((h, i) => put(mk(h, i, pose, yaw), (i - 1.5) * 1.35, 0, at)); camFromParams(engine, P, [8, 14, 9.5, 0, 0.8, 0, 26]); }
  else if (show === 'far') { ORDER.filter((h) => heroes[h]).forEach((h, i) => { put(mk(h, i, 'idle', 0), (i - 1.5) * 4, -3, at); put(mk(h, i, 'runaim', i * 1.6), (i - 1.5) * 4, 2, at); }); camFromParams(engine, P, [0, 48, 46, 0, 0, 0, 30]); }
  else if (show === 'anim') { const n = Number(P.get('n') ?? 8), t0 = Number(P.get('t0') ?? 0.15), t1 = Number(P.get('t1') ?? 1.2), per = Math.min(n, Number(P.get('cols') ?? 8)); for (let k = 0; k < n; k++) put(mk(hero, color, pose, yaw), ((k % per) - (per - 1) / 2) * 1.9, -Math.floor(k / per) * 2.6, t0 + (t1 - t0) * (k / Math.max(1, n - 1))); camFromParams(engine, P, [0, 10, per * 1.72, 0, 0.95, 0, 14]); }
  else if (show === 'display') { ORDER.forEach((h, i) => { const d = buildHeroFigure(h, i); d.object.position.set((i - 1.5) * 1.6, 0, 0); d.object.rotation.y = yaw; engine.scene.add(d.object); shelf.push(d); }); camFromParams(engine, P, [0, 10, 9.5, 0, 0.95, 0, 26]); for (let t = 0; t < at * 60; t++) for (const d of shelf) d.update(1 / 60, pose as DisplayPose); }
  else if (show === 'soldiers') { // columns: idle, two march phases, on guard, blow, fallen (at 0.25 s and settled); `kind=` for one row up close
    const only = P.get('kind'), kinds = (['tin', 'drummer', 'guard', 'nutcracker'] as TroopKind[]).filter((k) => !only || k === only); syncFx(engine);
    kinds.forEach((k, r) => { const t = new Troop(k); engine.scene.add(t.mesh); console.log('[v] tris ' + k + ' ' + t.tris); let sd = 5; const rnd = (): number => (sd = (sd * 16807) % 2147483647) / 2147483647, z = (kinds.length - 1) * 0.9 - r * 1.9;
      [[0, 0, 0, 9], [1, 0.25, 0, 9], [1, 0.75, 0, 9], [0, 0, 1, 9], [0, 0, 1, 0.09], [0, 0, 1, 0.3]].forEach(([mv, ph, gd, atk], i) => { const row = t.take(); t.pose({ t: 1.2 + i * 0.4, phase: ph, mv, guard: gd, atk, seed: 0.2 + i * 0.1, born: 9 }); t.put(row); t.place(row, (i - 3.5) * 1.35, 0, z, yaw, 1); });
      [0.22, 1.9].forEach((T, i) => { const row = t.take(); t.pose({ t: 1, phase: 0, mv: 0, guard: 1, atk: 9, seed: 0.4, born: 9 }); const w = t.shatter(0, -1, 1.1, rnd); for (let q = 0; q < T; q += 1 / 60) t.settle(w, 1 / 60, () => 0); t.put(row); t.place(row, (i + 2.5) * 1.35, 0, z, yaw, 1); }); });
    camFromParams(engine, P, only ? [12, 12, 11.5, 0, 0.55, 0, 26] : [10, 22, 17, 0, 0.6, 0, 26]);
  } else if (show === 'stag') { syncFx(engine); const st = new Stags(); engine.scene.add(st.group); console.log('[v] tris stag ' + st.tris); [0.05, 0.3, 0.55, 0.8].forEach((ph, i) => st.put(i, (i - 1.5) * 3.4, 0, 0, yaw || 1.2, 1.05, ph, i === 3 ? 0.55 : 1, 0)); st.sync(); camFromParams(engine, P, [0, 14, 20, 0, 1.6, 0, 30]); }
  let done = false;
  if (P.has('shot')) { for (const k of actors) { const n = Math.round(k.to * 60); if (['run', 'runaim', 'dash'].includes(k.a.pose)) { const o = k.a.fig.object.position, d = (n * 6) / 60; o.x -= Math.sin(k.a.yaw) * d; o.z -= Math.cos(k.a.yaw) * d; } for (let t = 0; t < n; t++) k.a.step(1 / 60); } done = true; }
  console.log('[v] tris ' + actors.slice(0, 4).map((k) => k.a.fig.spec.id + ' ' + k.a.fig.geometry.userData.tris + (k.a.fig.low ? ' low ' + k.a.fig.low.index!.count / 3 : '')).join(', '));
  return { set(q: URLSearchParams) { if (q.has('cam')) camFromParams(engine, q, [18, 12, 5.2, 0, 0.82, 0, 26]); }, update(dt) { engine.setDay(day); if (!done) { for (const k of actors) k.a.step(dt); for (const d of shelf) d.update(dt, pose as DisplayPose); } } };
};
export default lab;
