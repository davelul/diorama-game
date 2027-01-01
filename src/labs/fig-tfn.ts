/**
 * Fitting room for Tinn, Flint and Naal: any figures, poses and seconds side by side, many pictures from one load (`set`).
 *   ?lab=fig-tfn&shot=1&a=tinn~idle~1.2~20,flint~b~0.4~20&cam=0,8,4.6,0,0.8,0,24
 *   a = hero ~ pose ~ seconds ~ degrees [~ aim relative, degrees [~ face]] ; gap, rowgap, cols ; col = player colour of the first (n: all the same) ; game = as in a run ; bg = isle | plain ; day 0..1 ; nolook
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { pestStage, STAGE_LIGHT } from './pest-stage';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { heroes, HeroFigure, PLAYER_COLORS, type PerfName } from '@/view/figures';
import { Act, type ActPose } from '@/view/figures/act';
import type { Expression } from '@/view/figures/face';
import { makeSwarmHero } from '@/view/figures/swarm';
import { makeHero } from '@/view/heroes';
import type { HeroId } from '@/sim/types';

const ACTS = ['idle', 'aim', 'run', 'runaim', 'steady', 'dash', 'pour', 'free'];
const D2R = Math.PI / 180;
/** straight to second t; performances Act does not know by name are started by hand */
function pose(act: Act, p: string, t: number, turn: number): void {
  if (ACTS.includes(p)) { act.to(t, p as ActPose, turn); return; }
  act.to(0.5, 'idle', 0); act.fig.play(p as PerfName, act.i.dir + turn); const n = Math.max(1, Math.round(t * 60)); for (let k = 0; k < n; k++) { act.step(1 / 60, 'idle', 0); act.i.aim = act.i.dir + turn; }
}
const lab: LabFactory = (engine, P0) => {
  engine.setAtmosphere(STAGE_LIGHT(DEFAULT_ATMO)); const figs: HeroFigure[] = []; let stage: ReturnType<typeof pestStage> | null = null, day = 0;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64).rotateX(-Math.PI / 2), patchMaterial(new THREE.MeshStandardMaterial({ color: '#9fb08a', roughness: 0.92 }))); floor.receiveShadow = true; engine.scene.add(floor); engine.sceneRadius = 7;
  const show = (P: URLSearchParams): void => {
    for (const f of figs.splice(0)) { engine.scene.remove(f.object); f.dispose(); } day = Number(P.get('day') ?? 0); const isle = P.get('bg') === 'isle'; if (isle && !stage) { stage = pestStage(engine, Number(P.get('isle') ?? 5)); engine.scene.add(stage.group); } if (stage) stage.group.visible = isle; floor.visible = !isle;
    const list = (P.get('a') ?? 'tinn~idle~1.2~20').split(','), cols = Number(P.get('cols') ?? list.length), gap = Number(P.get('gap') ?? 1.3), rg = Number(P.get('rowgap') ?? 2.2), game = P.has('game'), colour = Number(P.get('col') ?? 0);
    list.forEach((s, i) => {
      const [h, p = 'idle', t = '1.2', y = '0', turn = '0', face] = s.split('~'), id = h as HeroId, c = PLAYER_COLORS[(P.has('same') ? colour : colour + i) % 4], f = game ? makeHero(id, c) : P.has('night') ? makeSwarmHero(id, c) : new HeroFigure(heroes[id], c), a = new Act(f, Number(y) * D2R);
      if (face) f.faceLock = face as Expression; if (P.has('nolook')) f.lookUp = 0; const x = ((i % cols) - (Math.min(cols, list.length) - 1) / 2) * gap, z = -Math.floor(i / cols) * rg; f.object.position.set(x, 0, z); engine.scene.add(f.object); pose(a, p, Number(t), Number(turn) * D2R); f.object.position.y = isle ? stage!.height(x, z) : 0; figs.push(f);
    });
    if (P.has('tris')) console.log('[v] tris ' + figs.map((f) => `${f.spec.id} ${Math.round(f.geometry.userData.tris as number)}${f.low ? ' low ' + f.low.index!.count / 3 : ''} ${Object.entries(f.geometry.userData.byBone as Record<string, number>).sort((u, v) => v[1] - u[1]).slice(0, 14).map(([n, t]) => n + ' ' + t).join(', ')}`).join(' | '));
    camFromParams(engine, P, [0, 8, 5, 0, 0.8, 0, 24]);
  };
  show(P0); return { set: show, update() { engine.setDay(day); } };
};
export default lab;
