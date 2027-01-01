/**
 * The edge of an island is broken rock and hanging turf, and the roads come in exactly there. Whatever the rim has pushed into the throat of a gate is taken away again:
 * triangles of the two meshes of the kit that lie in the tunnel, or on the threshold in front of it. Done once, while the island is built.
 */
import * as THREE from 'three';
import type { PathDef } from '../types';

export interface Road { at(s: number): { x: number; z: number; tx: number; tz: number } }

export function keepOpen(isle: THREE.Object3D, paths: PathDef[], roads: Road[], ground: (x: number, z: number) => number): number {
  const mouths = roads.flatMap((r, i) => { const g = paths[i].gate; if (!g || g.y !== undefined) return []; const m = r.at(g.s); return [{ ...m, y: ground(m.x + m.tx * 0.5, m.z + m.tz * 0.5), w: g.w / 2 + 0.12, h: g.h + 0.15, deep: (g.depth ?? 3.5) + 0.2 }]; });
  const inside = (x: number, y: number, z: number): boolean => mouths.some((m) => { const dx = x - m.x, dz = z - m.z, d = dx * m.tx + dz * m.tz, e = Math.abs(dx * m.tz - dz * m.tx); return d > -m.deep && d < 0.9 && e < m.w && y > m.y - 0.25 && y < m.y + m.h; });
  let gone = 0;
  isle.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || (o.name !== 'island-rock' && o.name !== 'island-green')) return; const g = o.geometry as THREE.BufferGeometry, ix = g.index, p = g.getAttribute('position'); if (!ix) return; const keep: number[] = [];
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); let hit = false; if (mouths.some((m) => Math.hypot(p.getX(a) - m.x, p.getZ(a) - m.z) < 9)) for (let u = 0; u <= 4 && !hit; u++) for (let v = 0; v <= 4 - u && !hit; v++) { const s = u / 4, t = v / 4, r = 1 - s - t; hit = inside(p.getX(a) * r + p.getX(b) * s + p.getX(c) * t, p.getY(a) * r + p.getY(b) * s + p.getY(c) * t, p.getZ(a) * r + p.getZ(b) * s + p.getZ(c) * t); }
      if (hit) gone++; else keep.push(a, b, c);
    }
    if (keep.length < ix.count) g.setIndex(keep);
  });
  return gone;
}
