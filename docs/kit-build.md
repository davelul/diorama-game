# Building kit (`@/kit`) — early API (stable signatures, catalogue grows)

```ts
import { Batch, box, log, lathe, extrude, stone, rope, mat, setWorldTop } from '@/kit';

const b = new Batch({ seed: 'cabin', ground: def.height });              // ground → contact AO; default flat y=0
b.at([4, 0, -3], 0.4, () => {                                            // nested frame: position, yaw
  b.add(box(3, 0.12, 0.4), 'wood.paint', { at: [0, 1, 0], color: '#a8362a' });
  b.add(log(3, 0.2), 'bark', { at: [0, 0.2, 1], rot: [0, 0.3, 0] });
  b.light([0, 1.5, 0.5], { color: '#ffb060', intensity: 10, radius: 6 });
});
b.node('sails', [0, 5, 0], 0, (b) => { … }, (o, t) => { o.rotation.z = t; });  // own pivot, animated by built.update
b.instanced(places, (b) => { … });                                       // same model many times
const built = b.build(); group.add(built.group); built.install(engine);
// per frame: built.update(dt, t, night)
```
- One Batch per diorama is ideal: **all opaque surfaces merge into one draw call** (one shader, texture arrays), + one each for cloth, windows, glass.
- Plain meshes: `new THREE.Mesh(geo, mat('brass', { scale: 0.4 }))`; from kit geometry: `box(…).toBuffer()`.
- `b.add(geo, surface, { at, rot, scale, color, jitter, wear, top, tex })`. Surfaces: see `src/kit/materials/surfaces.ts`.
- `setWorldTop('snow', 0.8)` dusts every kit surface in the scene (towers too).
- Lab: `/?lab=kit&show=materials|geo&day=0.12&cam=yaw,pitch,dist,x,y,z,fov`.
