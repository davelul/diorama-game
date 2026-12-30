/** Pest specimens: lazily sculpted, cached for the lifetime of the page. */
import * as THREE from 'three';
import type { EnemyId } from '@/sim/types';
import { detail } from '@/core/detail';
import { Crowd } from './crowd';
import { Rig } from './rig';
import { DETAIL } from './sculpt';
import { PestView, type PestModel, type PoseEnv } from './types';
import { ant, beetle, silverfish } from './models/crawlers';
import { earwig, stag, weevil } from './models/armour';
import { centipede } from './models/centipede';
import { hawkmoth, hornet, moth } from './models/flyers';
import { mouse } from './models/mouse';
import { spider, spiderling } from './models/spiders';
import { dustbunny, dustling, larva, mold, pillbug, woodworm } from './models/soft';

const FACT: Record<EnemyId, () => PestModel> = { silverfish, beetle, ant, earwig, weevil, stag, dustbunny, dustling, larva, mold, pillbug, woodworm, moth, hornet, hawkmoth, spiderling, spider, centipede, mouse };
/** Sculpted twice at most: `play` for the game camera, `fine` for photo mode, the cabinet and anything seen up close. */
export type PestLod = 'play' | 'fine';
const PLAY: Partial<Record<EnemyId, [number, number]>> = { spider: [0.74, 0.5], mouse: [0.78, 0.55], hawkmoth: [0.66, 0.45], centipede: [0.86, 1], dustbunny: [0.62, 0.40], mold: [0.54, 0.45], larva: [0.60, 0.5], moth: [0.66, 0.5], woodworm: [0.66, 1], stag: [0.64, 1], dustling: [0.72, 0.55], pillbug: [0.88, 1] };
/** a pest is some 20 pixels long on a small screen. Not the big ones: they fill a fifth of it, and thinned fur falls apart into spots */
const BIG = new Set<EnemyId>(['spider', 'centipede', 'mouse', 'hawkmoth']);
const SPARE: Record<string, number> = { low: 0.62, medium: 0.8 };
const cache = new Map<string, PestModel>();
export function pestModel(t: EnemyId, lod: PestLod = 'play'): PestModel {
  const k = lod === 'play' ? `${t}:${lod}:${detail.name}` : `${t}:${lod}`; let m = cache.get(k); if (m) return m; if (lod === 'play') { const f = BIG.has(t) ? 1 : SPARE[detail.name] ?? 1; [DETAIL.q, DETAIL.fur] = PLAY[t] ?? [0.80, 0.6]; DETAIL.q *= f; DETAIL.fur *= f; } try { m = FACT[t](); } finally { DETAIL.q = DETAIL.fur = 1; } cache.set(k, m); return m;
}

export interface PestSpecimen extends THREE.Group { userData: { /** full extents x,y,z in units, standing on y = 0 and facing +Z */ size: [number, number, number]; /** pose at time t (seconds); called automatically before each draw unless `auto` is false */ update(t: number): void; auto: boolean; dispose(): void } }
const FLAT: PoseEnv = { ground: () => 0, time: 0 };
/** One living specimen for the bestiary drawer: stands on y = 0, breathes, looks about, flutters. Put it in any scene; call userData.dispose() when done. */
export function buildPestSpecimen(type: EnemyId, o: { elite?: boolean; seed?: number } = {}): PestSpecimen {
  const m = pestModel(type, 'fine'), crowd = new Crowd(new Rig(), 1), v = new PestView(), g = new THREE.Group() as PestSpecimen; g.name = `specimen:${type}`; g.add(crowd.group);
  v.type = type; v.model = m; v.seed = o.seed ?? 0.37; v.age = 9; v.elite = o.elite ? 1 : 0; v.shield = type === 'larva' ? 1 : 0; if (m.flying) v.y = type === 'hawkmoth' ? 1.7 : 0.75;
  let last = -1; const update = (t: number): void => { v.dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; v.clock = v.seed * 40 + t; crowd.begin(); crowd.add(v, FLAT); crowd.end(); v.fresh = false; };
  update(0); let seen = -1; for (const b of crowd.batches.values()) for (const q of b.meshes) q.onBeforeRender = (r) => { if (!g.userData.auto || r.info.render.frame === seen) return; seen = r.info.render.frame; update(performance.now() / 1000); };
  g.userData = { size: [m.foot[0] * 2, m.top, type === 'centipede' ? 10.5 : m.foot[1] * 2], update, auto: true, dispose: () => { crowd.dispose(); g.removeFromParent(); } }; return g;
}
