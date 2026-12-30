/** Pest specimens: lazily sculpted, cached for the lifetime of the page. */
import * as THREE from 'three';
import type { EnemyId } from '@/sim/types';
import { detail } from '@/core/detail';
import { Crowd } from './crowd';
import { face } from './faces';
import { Rig } from './rig';
import { DETAIL, PAT } from './sculpt';
import { PestView, type PestModel, type PoseEnv } from './types';
import { ant, beetle, earwig, silverfish, weevil } from './models/crawlers';
import { stag } from './models/knight';
import { centipede } from './models/centipede';
import { hawkmoth, hornet, moth } from './models/flyers';
import { mouse } from './models/mouse';
import { spider, spiderling } from './models/spiders';
import { dustbunny, dustling, larva, mold, pillbug, woodworm } from './models/soft';

const FACT: Record<EnemyId, () => PestModel> = { silverfish, beetle, ant, earwig, weevil, stag, dustbunny, dustling, larva, mold, pillbug, woodworm, moth, hornet, hawkmoth, spiderling, spider, centipede, mouse };
/** Sculpted twice at most: `play` for the game camera, `fine` for photo mode, the cabinet and anything seen up close. */
export type PestLod = 'play' | 'fine';
const SPARE: Record<string, number> = { low: 0.72, medium: 0.86 };
const cache = new Map<string, PestModel>();
export function pestModel(t: EnemyId, lod: PestLod = 'play'): PestModel {
  const k = lod === 'play' ? `${t}:${lod}:${detail.name}` : `${t}:${lod}`; let m = cache.get(k); if (m) return m; const f = SPARE[detail.name] ?? 1;
  if (lod === 'play') { DETAIL.q = f; DETAIL.tuft = Math.min(1, f + 0.1); } else { DETAIL.q = 1.8; DETAIL.tuft = 1; } try { m = FACT[t](); } finally { DETAIL.q = DETAIL.tuft = 1; } cache.set(k, m); return m;
}

export interface PestSpecimen extends THREE.Group { userData: { /** full extents x,y,z in units, standing on y = 0 and facing +Z */ size: [number, number, number]; /** pose at time t (seconds); called automatically before each draw unless `auto` is false */ update(t: number): void; auto: boolean; /** extent of the posed skin along two unit vectors: [min, max, min, max] */ bounds(a: THREE.Vector3, b: THREE.Vector3): [number, number, number, number]; dispose(): void } }
const FLAT: PoseEnv = { ground: () => 0, time: 0 };
/** One living specimen for the bestiary drawer: stands on y = 0, breathes, looks about, flutters. Put it in any scene; call userData.dispose() when done. */
export function buildPestSpecimen(type: EnemyId, o: { elite?: boolean; seed?: number } = {}): PestSpecimen {
  const m = pestModel(type, 'fine'), crowd = new Crowd(new Rig(), 1), v = new PestView(), g = new THREE.Group() as PestSpecimen; g.name = `specimen:${type}`; g.add(crowd.group);
  v.type = type; v.model = m; v.seed = o.seed ?? 0.37; v.age = 9; v.elite = o.elite ? 1 : 0; v.shield = type === 'larva' ? 1 : 0; if (m.flying) v.y = type === 'hawkmoth' ? 1.7 : 0.75;
  let last = -1; const update = (t: number): void => { v.dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; v.clock = v.seed * 40 + t; face(v, v.dt); crowd.begin(); crowd.add(v, FLAT); crowd.end(); v.fresh = false; };
  update(0); let seen = -1; for (const b of crowd.batches.values()) b.play.onBeforeRender = (r) => { if (!g.userData.auto || r.info.render.frame === seen) return; seen = r.info.render.frame; update(performance.now() / 1000); };
  const bounds = (a: THREE.Vector3, b: THREE.Vector3): [number, number, number, number] => {
    const P = m.body.attributes.position.array, B = m.body.attributes.aBone.array, r = crowd.rig, o_: [number, number, number, number] = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < P.length / 3; i++) { if (B[i * 4 + 3] === PAT.crown && !o.elite) continue; const p = r.pt(B[i * 4], P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), u = p.px * a.x + p.py * a.y + p.pz * a.z, w = p.px * b.x + p.py * b.y + p.pz * b.z; if (p.py < -9 || (p.px === 0 && p.py === 0)) continue; o_[0] = Math.min(o_[0], u); o_[1] = Math.max(o_[1], u); o_[2] = Math.min(o_[2], w); o_[3] = Math.max(o_[3], w); } return o_;
  };
  g.userData = { size: [m.foot[0] * 2, m.top, type === 'centipede' ? 10.5 : m.foot[1] * 2], update, auto: true, bounds, dispose: () => { crowd.dispose(); g.removeFromParent(); } }; return g;
}
export { pestPicture, type PestPictureOpts } from './picture';
