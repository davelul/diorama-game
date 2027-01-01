/** Pest specimens: lazily sculpted, cached for the lifetime of the page. */
import * as THREE from 'three';
import type { EnemyId } from '@/sim/types';
import { detail } from '@/core/detail';
import { Crowd } from './crowd';
import { face } from './faces';
import { Rig } from './rig';
import { DETAIL, isEye, PAT } from './sculpt';
import { PestView, type PestModel, type PoseEnv } from './types';
import { silverfish } from './models/crawlers';
import { beetle } from './models/goblin';
import { ant, earwig, larva, mold, sapper, weevil } from './models/goblins';
import { knight } from './models/knight-door';
import { stag } from './models/knight';
import { centipede } from './models/centipede';
import { hawkmoth, hornet } from './models/flyers';
import { balloon } from './models/balloon';
import { bats } from './models/bats';
import { moth } from './models/ember';
import { mouse } from './models/mouse';
import { spider, spiderling } from './models/spiders';
import { shade } from './models/gloom';
import { pillbug, woodworm } from './models/soft';
import { dustbunny, dustling } from './models/slimes';
import { wyvern } from './models/wyvern';
import { dragon } from './models/dragon';
import { perPest } from '@/content/standins';

const FACT: Record<EnemyId, () => PestModel> = perPest({ silverfish, beetle, ant, earwig, weevil, knight, sapper, stag, dustbunny, dustling, larva, mold, pillbug, woodworm, moth, bats, hornet, balloon, hawkmoth, spiderling, spider, shade, centipede, mouse, wyvern, dragon });
/** Sculpted and animated, but without rules yet: no wave, no text, no icon. To see one: ?lab=pests&type=wyvern. To put it in the game: give it an EnemyId and move it up into FACT. */
export const EXTRA: Record<string, () => PestModel> = {};
/** Sculpted when asked for: `play` for the game camera, `fine` for photo mode, the cabinet and anything seen up close, `crowd` for hundreds at once (Night Swarm). */
export type PestLod = 'play' | 'fine' | 'crowd';
const CROWD: Record<string, number> = { low: 0.36, medium: 0.5, high: 0.62 };
const SPARE: Record<string, number> = { low: 0.72, medium: 0.86 };
const cache = new Map<string, PestModel>();
export function pestModel(t: EnemyId, lod: PestLod = 'play'): PestModel {
  const k = lod === 'fine' ? `${t}:${lod}` : `${t}:${lod}:${detail.name}`; let m = cache.get(k); if (m) return m; const f = SPARE[detail.name] ?? 1;
  if (lod === 'crowd') { DETAIL.crowd = true; DETAIL.q = CROWD[detail.name] ?? 0.72; DETAIL.tuft = Math.min(1, DETAIL.q + 0.1); } else if (lod === 'play') { DETAIL.q = f; DETAIL.tuft = Math.min(1, f + 0.1); } else { DETAIL.q = 1.8; DETAIL.tuft = 1; } try { m = (FACT[t] ?? EXTRA[t])(); } finally { DETAIL.q = DETAIL.tuft = 1; DETAIL.crowd = false; } cache.set(k, m); return m;
}

export interface PestSpecimen extends THREE.Group { userData: { /** full extents x,y,z in units, standing on y = 0 and facing +Z */ size: [number, number, number]; /** pose at time t (seconds); called automatically before each draw unless `auto` is false */ update(t: number): void; auto: boolean; /** middle and side of the square that holds the posed skin (or only its eyes), seen along `dir` with the given tangent of half the field of view */ frame(dir: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, tan: number, eyes: boolean): { x: number; y: number; span: number }; dispose(): void } }
const FLAT: PoseEnv = { ground: () => 0, time: 0 };
/** One living specimen for the bestiary drawer: stands on y = 0, breathes, looks about, flutters. Put it in any scene; call userData.dispose() when done. */
export function buildPestSpecimen(type: EnemyId, o: { elite?: boolean; seed?: number } = {}): PestSpecimen {
  const m = pestModel(type, 'fine'), crowd = new Crowd(new Rig(), 1), v = new PestView(), g = new THREE.Group() as PestSpecimen; g.name = `specimen:${type}`; g.add(crowd.group);
  v.type = type; v.model = m; v.seed = o.seed ?? 0.37; v.age = 9; v.elite = o.elite ? 1 : 0; if (m.flying) v.y = type === 'hawkmoth' ? 1.7 : 0.75;
  let last = -1; const update = (t: number): void => { v.dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; v.clock = v.seed * 40 + t; face(v, v.dt); v.shield = type === 'larva' ? 1 : 0; /* wears its jumper */ crowd.begin(); crowd.add(v, FLAT); crowd.end(); v.fresh = false; };
  update(0); let seen = -1; for (const b of crowd.batches.values()) b.play.onBeforeRender = (r) => { if (!g.userData.auto || r.info.render.frame === seen) return; seen = r.info.render.frame; update(performance.now() / 1000); };
  /** fits a square picture around the posed skin, or around the eyes alone */
  const frame = (dir: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, tan: number, eyes: boolean): { x: number; y: number; span: number } => {
    const P = m.body.attributes.position.array, B = m.body.attributes.aBone.array, r = crowd.rig, Q: number[] = []; for (let i = 0; i < P.length / 3; i++) { const k = B[i * 4 + 3]; if ((k === PAT.crown && !o.elite) || (eyes && !isEye(k))) continue; const p = r.pt(B[i * 4], P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (p.px === 0 && p.py === 0) continue; Q.push(p.px * a.x + p.py * a.y + p.pz * a.z, p.px * b.x + p.py * b.y + p.pz * b.z, p.px * dir.x + p.py * dir.y + p.pz * dir.z); }
    let x = 0, y = 0, span = 6; for (let n = 0; n < 6; n++) { const D = span / 2 / tan; let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9; for (let i = 0; i < Q.length; i += 3) { const f = D / Math.max(0.2, D - Q[i + 2]), u = (Q[i] - x) * f, w = (Q[i + 1] - y) * f; u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); } x += (u0 + u1) / 2; y += (w0 + w1) / 2; span *= Math.max(u1 - u0, w1 - w0) / span; } return { x, y, span };
  };
  g.userData = { size: [m.foot[0] * 2, m.top, type === 'centipede' ? 10.5 : m.foot[1] * 2], update, auto: true, frame, dispose: () => { crowd.dispose(); g.removeFromParent(); } }; return g;
}
export { pestPicture, type PestPictureOpts } from './picture';
