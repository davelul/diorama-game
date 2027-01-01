/**
 * Casting sheet for the Wardens and everybody who fights beside them. `?lab=fig-common&who=linnea,saga&poses=idle:1.2,run:0.7,b:0.4&shot=1`
 *   one row per figure, one column per pose (pose:second[:yaw in degrees]); `yaw=` turns everybody, `gap=` `row=` spread them, `cam=` as everywhere
 *   night=1 the figures of the Horde · bare=1 without the ring of blessings · game=1 in the size and detail of a run, `charms=` with blessings · grow=head,leg,arm tries other proportions · expr=joy keeps a face · color=0..3
 *   show=troops: the soldiers (&kind=) · stag: the Wild Hunt · display: on their stones · bg=plain: a bare disc
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { buildHeroFigure, heroes, HeroFigure, PLAYER_COLORS } from '@/view/figures';
import { syncFx } from '@/view/fx/common';
import { Act, type ActPose } from '@/view/figures/act';
import { CharmRack } from '@/view/figures/charms';
import type { Expression } from '@/view/figures/face';
import { GROW } from '@/view/figures/figure';
import { makeSwarmHero } from '@/view/figures/swarm';
import { makeHero } from '@/view/heroes';
import type { HeroId } from '@/sim/types';
import { Stags, type StagLook } from '@/view/figures/stag';
import { Troop, type TroopKind, type TroopLook } from '@/view/figures/troops';

const lab: LabFactory = async (engine, P) => {
  const day = Number(P.get('day') ?? 0), D = DEFAULT_ATMO; engine.setAtmosphere([D, { ...D, t: 1, night: 1 }]);
  const S = engine.scene, num = (k: string, d: number): number => Number(P.get(k) ?? d), yaw = num('yaw', 0) * Math.PI / 180, far = P.has('play'); if (P.has('grow')) { const [h, l, a] = P.get('grow')!.split(',').map(Number); Object.assign(GROW, { head: h, leg: l, arm: a }); }
  // the meadow of the monster artists: everybody is looked at in the same light. `bg=plain` is a bare disc
  const R = num('isle', far ? 16 : 9); let H = (_x: number, _z: number): number => 0;
  if (P.get('bg') === 'plain') { const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.985, 0.35, 48), patchMaterial(new THREE.MeshStandardMaterial({ color: '#8fbf5e', roughness: 1 }))); top.position.y = -0.175; top.receiveShadow = true; S.add(top); }
  else { const { pestStage, STAGE_LIGHT } = await import('./pest-stage'), st = pestStage(engine, R, 'aether'); S.add(st.group); H = st.height; engine.setAtmosphere(STAGE_LIGHT(DEFAULT_ATMO)); } engine.sceneRadius = num('radius', R * 0.8);
  const show = P.get('show') ?? 'sheet', actors: { f: HeroFigure; act: Act; pose: ActPose; to: number }[] = [], live: ((dt: number) => void)[] = [];
  if (show === 'sheet') {
    const who = (P.get('who') ?? 'linnea,saga,rune,tinn,flint,naal').split(',') as HeroId[], poses = (P.get('poses') ?? 'idle:1.2').split(',').map((s) => s.split(':')), gap = num('gap', 1.5), row = num('row', 2.4), n = poses.length, flat = who.length > 1 && n === 1, cols = flat ? who.length : n;
    who.forEach((h, r) => poses.forEach(([p, t, y], c) => {
      const col = PLAYER_COLORS[P.has('color') ? num('color', 0) : r % 4], f = P.has('night') ? makeSwarmHero(h, col) : P.has('game') || P.has('charms') ? makeHero(h, col) : new HeroFigure(heroes[h], col), act = new Act(f, yaw + Number(y ?? 0) * Math.PI / 180); if (P.has('charms')) { const k = new CharmRack(h); k.set(P.get('charms')!.split(',').filter(Boolean)); f.onRigid = (x, dt) => k.update(x, dt); }
      if (P.has('expr')) f.faceLock = P.get('expr') as Expression; const x = ((flat ? r : c) - (cols - 1) / 2) * gap, z = flat ? 0 : (r - (who.length - 1) / 2) * row; f.object.position.set(x, H(x, z), z); f.ground = (gx, gz) => H(gx, gz) - f.object.position.y; S.add(f.object); actors.push({ f, act, pose: p as ActPose, to: Number(t ?? 1.2) });
    }));
    camFromParams(engine, P, far ? [0, 48, 44, 0, 0, 0, 30] : [0, 8, cols * gap * 1.25 + 1.5, 0, 0.80, 0, 22]);
  } else if (show === 'display') { (P.get('who') ?? 'linnea,saga,rune,tinn,flint,naal').split(',').forEach((h, i, a) => { const d = buildHeroFigure(h as HeroId, i % 4); { const x = (i - (a.length - 1) / 2) * 1.6; d.object.position.set(x, H(x, 0) - 0.01, 0); } d.object.rotation.y = yaw; S.add(d.object); const pose = (P.get('pose') ?? 'idle') as ActPose; for (let t = 0; t < num('t', 1.2) * 60; t++) d.update(1 / 60, pose); live.push((dt) => d.update(dt, pose)); }); camFromParams(engine, P, [0, 10, 14.5, 0, 0.95, 0, 26]); }
  else if (show === 'stag') { syncFx(engine); const L = (P.get('kind') ?? 'moon,rime,hunt,knight').split(',') as StagLook[]; L.forEach((k, r) => { const st = new Stags(k); st.uniforms?.uPlayer.value.set(PLAYER_COLORS[num('color', 0)]); S.add(st.group); console.log(`[v] tris ${k} ${st.tris}`); const ph = (P.get('phase') ?? '0.1,0.55').split(',').map(Number); const put = (t: number): void => { ph.forEach((p, i) => { const x = (i - (ph.length - 1) / 2) * num('gap', 3.6) + (L.length > 2 ? (r % 2 ? 1 : -1) * num('gap', 3.6) * ph.length / 2 : 0), z = L.length > 2 ? (r < 2 ? -1 : 1) * 1.7 : (r - (L.length - 1) / 2) * 3.2; st.put(i, x, H(x, z), z, (yaw || 1.2) + i * num('turn', 0), 1.05, (p + t * 2.7) % 1, num('life', 1), 0); }); st.sync(); }; put(0); let t = 0; live.push((dt) => put(t += dt)); }); camFromParams(engine, P, [0, 9, 20, 0, 1.4, 0, 30]); }
  else if (show === 'troops') { // one row per kind: standing, two steps, on guard, the blow, its end, arriving, struck down, lying. &line=1: one of each side by side
    const rows = (P.get('kind') ?? 'tin,drummer,guard,nutcracker,tin:night,drummer:night,nutcracker:night,ghost').split(',').map((k) => k.split(':') as [TroopKind, TroopLook?]), list = (P.get('as') ?? 'stand,walk,walk2,guard,hit,end,fall,down').split(','), gap = num('gap', 1.9), deep = num('row', 2.6); let sd = 5; const rnd = (): number => (sd = (sd * 16807) % 2147483647) / 2147483647;
    rows.forEach(([kind, look], r) => { const t = new Troop(kind, look); t.uniforms.uPlayer.value.set(PLAYER_COLORS[num('color', 0)]); S.add(t.mesh); console.log(`[v] tris ${kind} ${look ?? 'day'} ${t.tris}`); (P.has('line') ? [list[r % list.length]] : list).forEach((a, c) => {
      const row = t.take(), base = { t: 1.2 + c * 0.4, phase: a === 'walk' ? 0.25 : a === 'walk2' ? 0.02 : a === 'walk3' ? 0.5 : 0, mv: a.startsWith('walk') ? 1 : 0, guard: a === 'guard' || a === 'hit' || a === 'end' ? 1 : 0, atk: a === 'hit' ? 0.07 : a === 'end' ? 0.42 : 9, seed: 0.2 + c * 0.1, born: a === 'land' ? 0.3 : a === 'landed' ? 0.5 : 9 };
      t.pose(base); if (a === 'fall' || a === 'down') { const w = t.shatter(0.2, -1, 1.1, rnd); for (let q = 0; q < (a === 'fall' ? 0.25 : 1.6); q += 1 / 60) t.settle(w, 1 / 60, () => 0); } const line = P.has('line'), x = line ? (r - (rows.length - 1) / 2) * gap : (c - (list.length - 1) / 2) * gap, z = line ? (r % 2) * num('back', 0) : (r - (rows.length - 1) / 2) * deep; t.put(row); t.place(row, x, H(x, z), z, yaw + (a.startsWith('walk') || a === 'hit' || a === 'guard' ? 0.5 : 0), 1.2);
    }); live.push(() => undefined); }); camFromParams(engine, P, [0, 12, 20, 0, 0.9, 0, 30]);
  }
  const still = P.has('shot'); if (still) for (const a of actors) { const y = a.f.object.position.y; a.act.to(a.to, a.pose, Number(P.get('turn') ?? (a.pose === 'aim' ? 0.6 : a.pose === 'runaim' ? 1.2 : 0.25))); a.f.object.position.y = y; }
  console.log('[v] tris ' + [...new Set(actors.map((k) => k.f.spec.id + ' ' + Math.round(k.f.geometry.userData.tris as number) + (k.f.low ? ' low ' + k.f.low.index!.count / 3 : '') + ' bones ' + k.f.rig.n))].join(', '));
  return { set(q) { if (q.has('cam')) camFromParams(engine, q, [0, 8, 8, 0, 0.8, 0, 22]); }, update(dt) { engine.setDay(day); if (!still) { for (const a of actors) a.act.step(dt, a.pose); for (const f of live) f(dt); } } };
};
export default lab;
