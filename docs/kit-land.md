# Landscape kit (early version — signatures are stable, content is growing)
Working example: `src/levels/testbed/art.ts`. Lab: `/?lab=land&show=terrain|plinth|grass|wheat|tree:spruce|tex|sprays`.
```ts
import { buildTerrain, mask as m, scatter, along, ring } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildGrass, setBend } from '@/kit/grass';
import { plant } from '@/kit/flora';

const T = buildTerrain(engine, def, { layers: [{ tex: 'grass' }, { tex: 'rock', mask: m.onSlope(0.75, 1.15) }, { tex: 'sand', mask: m.shore(-9, 0.4) }] });   // painted in order, max 8
const spots = scatter({ def, rng, count: 40, radius: 2.1, avoid: { road: 1.5, plot: 1.4 }, tall: 7, cluster: { freq: 0.09, amount: 0.8 } });
group.add(T.group, plant(engine, 'spruce', spots, { terrain: T }), buildGrass(engine, def, { kind: 'meadow' }).group, buildPlinth(engine, def, { strata: 'loam', wood: 'walnut' }).group);
```
Order matters: terrain → things that shade/paint the ground → grass (it reads the finished layers).
