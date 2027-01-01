/** Screen ⇄ world helpers. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { CardOnScreen } from '@/view/gates-signs';

const v = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3();
/** How large the picture is, CSS pixels. Asked for once: reading it every frame between two writes makes the browser lay the page out again each time. */
const sizes = new WeakMap<Engine, { w: number; h: number }>();
function size(engine: Engine): { w: number; h: number } {
  let s = sizes.get(engine); if (s && s.w > 0) return s; const c = engine.container, q = (s = { w: c.clientWidth, h: c.clientHeight }); if (!sizes.has(engine)) { sizes.set(engine, q); addEventListener('resize', () => { const t = sizes.get(engine); if (t) { t.w = c.clientWidth; t.h = c.clientHeight; } }); } else Object.assign(sizes.get(engine)!, q); return q;
}
export function project(engine: Engine, x: number, y: number, z: number): { x: number; y: number; behind: boolean } {
  v.set(x, y, z).project(engine.camera); const c = size(engine);
  return { x: (v.x * 0.5 + 0.5) * c.w, y: (0.5 - v.y * 0.5) * c.h, behind: v.z > 1 };
}
const boards = new WeakMap<Engine, THREE.Object3D>();
/** Where gate `i` hangs its notice now (src/view/gates-signs.ts), CSS pixels, or null: it has none. */
export function noticeAt(engine: Engine, i: number): { x0: number; y0: number; x1: number; y1: number; behind: boolean } | null {
  let m = boards.get(engine); if (!m?.parent) { m = engine.scene.getObjectByName('gates:signs'); if (!m) return null; boards.set(engine, m); }
  const b = (m.userData.card as (i: number, cam: THREE.Camera) => CardOnScreen | null)(i, engine.camera); if (!b) return null; const { w: W, h: H } = size(engine);
  return { x0: (b.x0 * 0.5 + 0.5) * W, x1: (b.x1 * 0.5 + 0.5) * W, y0: (0.5 - b.y1 * 0.5) * H, y1: (0.5 - b.y0 * 0.5) * H, behind: b.behind };
}
/** Where the line of sight through this point of the screen is at a height of the world; null = it runs beside it for ever, or away from it. */
export function rayAt(engine: Engine, px: number, py: number, y: number): { x: number; z: number } | null {
  const c = size(engine); o.copy(engine.camera.position); d.set((px / c.w) * 2 - 1, 1 - (py / c.h) * 2, 0.5).unproject(engine.camera).sub(o); const t = Math.abs(d.y) < 1e-6 ? -1 : (y - o.y) / d.y; return t > 0 ? { x: o.x + d.x * t, z: o.z + d.z * t } : null;
}
/** The line of sight through a point of the picture, marched against the height function. Leaves it in `o` and `d`; the distance along it, -1 = it meets no ground. */
function march(engine: Engine, def: LevelDef, px: number, py: number): number {
  const c = size(engine); o.copy(engine.camera.position); d.set((px / c.w) * 2 - 1, 1 - (py / c.h) * 2, 0.5).unproject(engine.camera).sub(o).normalize(); if (d.y > -0.02) return -1;
  let t = Math.max(0, (14 - o.y) / d.y), prev = t; const end = (-6 - o.y) / d.y;
  for (; t < end; t += 0.35) {
    if (o.y + d.y * t < def.height(o.x + d.x * t, o.z + d.z * t)) { let a = prev, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (o.y + d.y * m < def.height(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return b; }
    prev = t;
  } return -1;
}
/** What was clicked: a point on the island, null = beside it. */
export function pickGround(engine: Engine, def: LevelDef, px: number, py: number): { x: number; z: number } | null {
  const t = march(engine, def, px, py); if (t < 0) return null; const x = o.x + d.x * t, z = o.z + d.z * t, B = def.bounds; return (B.type === 'circle' ? Math.hypot(x, z) < B.r + 1 : Math.abs(x) < B.hx + 1 && Math.abs(z) < B.hz + 1) ? { x, z } : null;
}
/** the farthest a hand can point, units: more does not fit on the line (sim/types.ts, dist) */
const FAR = 31.75, SKY = 30;
const seen = { px: NaN, py: NaN, t: NaN, x: NaN, z: NaN, at: { x: 0, z: 0 } };
/**
 * Where the pointer points, for a Warden who stands there. Never nothing: beside the island it is the plane he stands on, above the horizon the way the pointer lies from him on the screen.
 * To be asked every frame, also when the mouse lies still: he walks, and the camera glides under it. Asked twice in the same frame it answers the same.
 */
export function aimPoint(engine: Engine, def: LevelDef, px: number, py: number, hero: { x: number; z: number }): { x: number; z: number } {
  const S = seen; if (S.px === px && S.py === py && S.t === engine.time && S.x === hero.x && S.z === hero.z) return S.at; S.px = px; S.py = py; S.t = engine.time; S.x = hero.x; S.z = hero.z;
  let t = march(engine, def, px, py), x: number, z: number; const y = def.height(hero.x, hero.z); if (t < 0 && d.y < -0.02) t = (y - o.y) / d.y;
  if (t > 0) { x = o.x + d.x * t; z = o.z + d.z * t; }
  else {
    const q = project(engine, hero.x, y + 0.8, hero.z), e = engine.camera.matrixWorld.elements, dx = px - q.x, dy = py - q.y, l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, rx = -fz, rz = fx, n = Math.hypot(dx, dy) || 1;
    x = hero.x + ((rx * dx - fx * dy) / n) * SKY; z = hero.z + ((rz * dx - fz * dy) / n) * SKY;
  }
  const ax = x - hero.x, az = z - hero.z, far = Math.hypot(ax, az), k = far > FAR ? FAR / far : 1; S.at = { x: hero.x + ax * k, z: hero.z + az * k }; return S.at;
}
