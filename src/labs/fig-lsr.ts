/**
 * Linnea, Saga and Rune before the camera. `?lab=fig-lsr&items=linnea:idle:1.6:25;saga… ` (separated by `,`), every view without reloading (`--views`).
 *   items = hero:pose:seconds:yaw[:x[:z[:expression[:turn]]]]  ·  strip=hero:pose:n:t0:t1:yaw  ·  faces=hero  ·  game: as in a run (size, level of detail)
 *   look: the face turns up toward the camera, as it does in the game · color=0..3 or a list of them, one for each
 *   bg=isle | plain (default) · day=0..1 · cam=yaw,pitch,dist,x,y,z,fov · gap=1.3
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { DEFAULT_ATMO } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { HeroFigure, PLAYER_COLORS, heroes } from '@/view/figures';
import { Act, type ActPose } from '@/view/figures/act';
import { EXPRESSIONS, type Expression } from '@/view/figures/face';
import { makeHero } from '@/view/heroes';
import type { HeroId } from '@/sim/types';

const COL: Partial<Record<HeroId, number>> = { linnea: 0, saga: 1, rune: 2 }, D2R = Math.PI / 180;
const lab: LabFactory = async (engine, P) => {
  const isle = P.get('bg') === 'isle', r = Number(P.get('isle') ?? 9); let height = (_x: number, _z: number): number => 0;
  if (isle) { const { pestStage, STAGE_LIGHT } = await import('./pest-stage'); const s = pestStage(engine, r, 'aether'); engine.scene.add(s.group); height = s.height; engine.setAtmosphere(STAGE_LIGHT(DEFAULT_ATMO)); }
  else { const D = DEFAULT_ATMO; engine.setAtmosphere([D, { ...D, t: 0.5, sunAz: 100, sunEl: 14, sunColor: '#ff9a52', sunI: 3, skyMid: '#f1b58a' }, { ...D, t: 0.8, sunAz: -50, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1 }]); const g = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), patchMaterial(new THREE.MeshStandardMaterial({ color: '#8fae74', roughness: 0.95 }))); g.receiveShadow = true; engine.scene.add(g); }
  engine.sceneRadius = Number(P.get('radius') ?? 7); let figs: HeroFigure[] = [], day = 0;
  const set = (p: URLSearchParams): void => {
    for (const f of figs) { f.object.removeFromParent(); f.dispose(); } figs = []; day = Number(p.get('day') ?? 0); const gap = Number(p.get('gap') ?? 1.3), game = p.has('game');
    type Item = { h: HeroId; pose: ActPose; t: number; yaw: number; x?: number; z?: number; e?: Expression; turn?: number }; let items: Item[] = [];
    if (p.has('strip')) { const [h, pose, n, t0, t1, yaw] = p.get('strip')!.split(':'); const N = Number(n); items = Array.from({ length: N }, (_, i) => ({ h: h as HeroId, pose: pose as ActPose, t: Number(t0) + ((Number(t1) - Number(t0)) * i) / Math.max(1, N - 1), yaw: Number(yaw ?? 25) })); }
    else if (p.has('faces')) { const h = p.get('faces') as HeroId; items = (Object.keys(EXPRESSIONS) as Expression[]).map((e) => ({ h, pose: 'idle', t: 1.2, yaw: 18, e })); }
    else items = (p.get('items') ?? 'linnea:idle:1.6:25,saga:idle:1.6:20,rune:idle:1.6:15').split(',').map((s) => { const a = s.split(':'), n = (i: number): number | undefined => (a[i] ? Number(a[i]) : undefined); return { h: a[0] as HeroId, pose: (a[1] || 'idle') as ActPose, t: n(2) ?? 1.6, yaw: n(3) ?? 20, x: n(4), z: n(5), e: a[6] as Expression | undefined, turn: n(7) }; });
    const cols = Number(p.get('cols') ?? items.length), colors = p.has('color') ? p.get('color')!.split(',').map(Number) : null; camFromParams(engine, p, [0, 9, Math.max(5.4, cols * gap * 2.0), 0, 0.80, 0, 24]); const eye = engine.camera.position, look = p.has('look');
    items.forEach((k, i) => {
      const c = colors ? colors[i % colors.length] : COL[k.h] ?? 3, f = game ? makeHero(k.h, PLAYER_COLORS[c]) : new HeroFigure(heroes[k.h], PLAYER_COLORS[c]), row = Math.floor(i / cols), x = k.x ?? ((i % cols) - (cols - 1) / 2) * gap, z = k.z ?? -row * gap * 1.6; if (k.e) f.faceLock = k.e;
      f.object.position.set(x, height(x, z), z); engine.scene.add(f.object); if (isle) f.ground = (gx, gz) => height(gx, gz) - f.object.position.y; const yw = k.yaw * D2R; const act = new Act(f, yw), toward = Math.atan2(eye.x - x, eye.z - z), step = act.step.bind(act); if (look) act.step = (...a): void => { f.showFace(toward, 0.30); step(...a); }; act.to(k.t, k.pose, k.turn === undefined ? undefined : k.turn * D2R); f.object.position.y = height(x, z); figs.push(f);
    });
    if (engine.dof) engine.dof.aperture = Number(p.get('blur') ?? (isle ? 0.12 : 0));
    console.log('[v] tris ' + [...new Set(figs.map((f) => `${f.spec.id} ${Math.round(f.geometry.userData.tris)}${f.low ? ' low ' + f.low.index!.count / 3 : ''}`))].join(', '));
    if (p.has('by')) console.log('[v] by bone ' + Object.entries(figs[0].geometry.userData.byBone as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([n, t]) => n + ' ' + t).join(', '));
  };
  set(P); return { set, update() { engine.setDay(day); } };
};
export default lab;
