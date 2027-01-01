/** Screen ⇄ world helpers. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { CardOnScreen } from '@/view/gates-signs';

const v = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3();
export function project(engine: Engine, x: number, y: number, z: number): { x: number; y: number; behind: boolean } {
  v.set(x, y, z).project(engine.camera); const c = engine.container;
  return { x: (v.x * 0.5 + 0.5) * c.clientWidth, y: (0.5 - v.y * 0.5) * c.clientHeight, behind: v.z > 1 };
}
const boards = new WeakMap<Engine, THREE.Object3D>();
/** Where gate `i` hangs its notice now (src/view/gates-signs.ts), CSS pixels, or null: it has none. */
export function noticeAt(engine: Engine, i: number): { x0: number; y0: number; x1: number; y1: number; behind: boolean } | null {
  let m = boards.get(engine); if (!m?.parent) { m = engine.scene.getObjectByName('gates:signs'); if (!m) return null; boards.set(engine, m); }
  const b = (m.userData.card as (i: number, cam: THREE.Camera) => CardOnScreen | null)(i, engine.camera); if (!b) return null; const { clientWidth: W, clientHeight: H } = engine.container;
  return { x0: (b.x0 * 0.5 + 0.5) * W, x1: (b.x1 * 0.5 + 0.5) * W, y0: (0.5 - b.y1 * 0.5) * H, y1: (0.5 - b.y0 * 0.5) * H, behind: b.behind };
}
/** Where the line of sight through this point of the screen is at a height of the world; null = it runs beside it for ever, or away from it. */
export function rayAt(engine: Engine, px: number, py: number, y: number): { x: number; z: number } | null {
  const c = engine.container; o.copy(engine.camera.position); d.set((px / c.clientWidth) * 2 - 1, 1 - (py / c.clientHeight) * 2, 0.5).unproject(engine.camera).sub(o); const t = Math.abs(d.y) < 1e-6 ? -1 : (y - o.y) / d.y; return t > 0 ? { x: o.x + d.x * t, z: o.z + d.z * t } : null;
}
/** March the view ray against the height function. */
export function pickGround(engine: Engine, def: LevelDef, px: number, py: number): { x: number; z: number } | null {
  const c = engine.container; o.copy(engine.camera.position); d.set((px / c.clientWidth) * 2 - 1, 1 - (py / c.clientHeight) * 2, 0.5).unproject(engine.camera).sub(o).normalize();
  if (d.y > -0.02) return null;
  let t = Math.max(0, (14 - o.y) / d.y), prev = t; const end = (-6 - o.y) / d.y;
  for (; t < end; t += 0.35) {
    if (o.y + d.y * t < def.height(o.x + d.x * t, o.z + d.z * t)) {
      let a = prev, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (o.y + d.y * m < def.height(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
      const x = o.x + d.x * b, z = o.z + d.z * b, B = def.bounds; const inside = B.type === 'circle' ? Math.hypot(x, z) < B.r + 1 : Math.abs(x) < B.hx + 1 && Math.abs(z) < B.hz + 1; return inside ? { x, z } : null;
    }
    prev = t;
  }
  return null;
}
