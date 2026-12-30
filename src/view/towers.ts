/** PLACEHOLDER (instanced boxes). The owning agent replaces this file's internals; keep the exported factory. */
import * as THREE from 'three';
import type { ViewCtx, ViewSystem } from './types';

export function createTowers(ctx: ViewCtx): ViewSystem {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 3.4, 1.8), new THREE.MeshStandardMaterial({ color: '#a08050', roughness: 0.5 }), 400);
  mesh.castShadow = true; mesh.frustumCulled = false; ctx.engine.scene.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    update(c) {
      let n = 0;
      for (const e of c.state.towers) {
        const x = e.x, z = e.z;
        p.set(x, c.y(x, z) + 1.7, z); q.setFromAxisAngle(up, 0); mesh.setMatrixAt(n++, m.compose(p, q, one));
        if (n >= 400) break;
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { ctx.engine.scene.remove(mesh); mesh.geometry.dispose(); },
  };
}
