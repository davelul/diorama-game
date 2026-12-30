/** Screen ⇄ world helpers. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';

const v = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3();
export function project(engine: Engine, x: number, y: number, z: number): { x: number; y: number; behind: boolean } {
  v.set(x, y, z).project(engine.camera); const c = engine.container;
  return { x: (v.x * 0.5 + 0.5) * c.clientWidth, y: (0.5 - v.y * 0.5) * c.clientHeight, behind: v.z > 1 };
}
/** The nail that gate `i` hangs its notice from (src/view/gates-signs.ts), or null. */
export function noticeAt(engine: Engine, i: number): { x: number; y: number; z: number } | null {
  const at = (engine.scene.getObjectByName('gates:signs') as THREE.Mesh | undefined)?.geometry.getAttribute('iAt'); if (!at || i >= at.count || at.getY(i) < -90) return null;
  return { x: at.getX(i), y: at.getY(i), z: at.getZ(i) };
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
