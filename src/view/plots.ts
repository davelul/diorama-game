/** PLACEHOLDER (instanced boxes). The owning agent replaces this file's internals; keep the exported factory. */
import * as THREE from 'three';
import type { Branch, TowerId } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';

export interface PlotPreview { plot: number; tower: TowerId; level?: number; branch?: Branch }
/** What the HUD wants shown on the plots: hovered plot (-1 = none) and the ghost + range ring of a tower being considered. */
export const plotUi: { hover: number; preview: PlotPreview | null } = { hover: -1, preview: null };
export function setPlotPreview(p: PlotPreview | null): void { plotUi.preview = p; }

export function createPlots(ctx: ViewCtx): ViewSystem {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.15, 2.2), new THREE.MeshStandardMaterial({ color: '#d9c9a0', roughness: 0.5 }), 400);
  mesh.castShadow = true; mesh.frustumCulled = false; ctx.engine.scene.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    update(c) {
      let n = 0;
      for (const e of c.def.plots) {
        const x = e.x, z = e.z;
        p.set(x, c.y(x, z) + 0.08, z); q.setFromAxisAngle(up, 0); mesh.setMatrixAt(n++, m.compose(p, q, one));
        if (n >= 400) break;
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { ctx.engine.scene.remove(mesh); mesh.geometry.dispose(); },
  };
}
