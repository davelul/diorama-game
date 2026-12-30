/** PLACEHOLDER (instanced boxes). The owning agent replaces this file's internals; keep the exported factory. */
import * as THREE from 'three';
import type { ViewCtx, ViewSystem } from './types';

export function createHeroes(ctx: ViewCtx): ViewSystem {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 1.6, 0.6), new THREE.MeshStandardMaterial({ color: '#c8553d', roughness: 0.5 }), 400);
  mesh.castShadow = true; mesh.frustumCulled = false; ctx.engine.scene.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    update(c) {
      let n = 0;
      for (const e of c.state.heroes) {
        const x = e.px + (e.x - e.px) * c.alpha, z = e.pz + (e.z - e.pz) * c.alpha;
        p.set(x, c.y(x, z) + 0.8, z); q.setFromAxisAngle(up, e.aim); mesh.setMatrixAt(n++, m.compose(p, q, one));
        if (n >= 400) break;
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { ctx.engine.scene.remove(mesh); mesh.geometry.dispose(); },
  };
}
