/** PLACEHOLDER (instanced boxes). The owning agent replaces this file's internals; keep the exported factory. */
import * as THREE from 'three';
import type { ViewCtx, ViewSystem } from './types';

export function createPickups(ctx: ViewCtx): ViewSystem {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: '#e0b040', roughness: 0.5 }), 400);
  mesh.castShadow = true; mesh.frustumCulled = false; ctx.engine.scene.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    update(c) {
      let n = 0;
      for (const e of c.state.pickups) {
        const x = e.px + (e.x - e.px) * c.alpha, z = e.pz + (e.z - e.pz) * c.alpha;
        p.set(x, c.y(x, z) + 0.3, z); q.setFromAxisAngle(up, c.now * 3); mesh.setMatrixAt(n++, m.compose(p, q, one));
        if (n >= 400) break;
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { ctx.engine.scene.remove(mesh); mesh.geometry.dispose(); },
  };
}
