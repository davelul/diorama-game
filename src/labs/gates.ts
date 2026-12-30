/**
 * Every gate of the kit. `/?lab=gates&day=0..1&open=0..1&eyes=0..3&near=0..1&glow=0..1.6&cam=yaw,pitch,dist,x,y,z,fov` · `&at=tunnel` flies to one · `&only=tunnel,ice` builds just those · `&level=forge` everything in the colours of one diorama.
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { Batch, box, type Built } from '@/kit';
import { AIR_STYLES, GROUND_STYLES, USUAL, raiseGates, type GatePlan, type GateSet, type GateStyle } from '@/kit/gates';
import { DEFAULT_ATMO } from '@/render/engine';
import type { LevelId } from '@/sim/types';

const HOME: Partial<Record<GateStyle, LevelId>> = { tunnel: 'cove', mine: 'forge', culvert: 'mill', log: 'stave', burrow: 'stave', hatch: 'raincity', drain: 'raincity', mousehole: 'workshop', book: 'workshop', ice: 'aurora', shell: 'aquarium', pipe: 'workshop', furnace: 'forge', idol: 'temple', jar: 'oasis', crate: 'clouds', hedge: 'garden', hollow: 'stave', loft: 'cove', lantern: 'garden', nest: 'temple', vent: 'aquarium', cloud: 'clouds', wreck: 'cove' };
const TURF: Partial<Record<LevelId, string>> = { cove: '#a9c46a', mill: '#b7c25a', stave: '#7f9a56', aurora: '#eef5ff', garden: '#8fb26a', temple: '#7fae5a', oasis: '#efc98c', raincity: '#7a8290', forge: '#6a5a62', aquarium: '#f0d8a8', clouds: '#f4f2ff', workshop: '#c08a58' };
const lab: LabFactory = async (engine, p) => {
  const D = DEFAULT_ATMO; let day = Number(p.get('day') ?? 0.12);
  engine.setAtmosphere([{ ...D, sunAz: 38, sunEl: 42, sunI: 3.6 }, { ...D, t: 0.5, sunAz: 100, sunEl: 13, sunColor: '#ff9a52', sunI: 3.2, skyMid: '#f1b58a' }, { ...D, t: 0.75, sunAz: -60, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1, exposure: 1.1, back: { top: '#0a0c14', low: '#141a28' } }, { ...D, t: 1 }]);
  engine.sceneRadius = 34; const only = p.get('only')?.split(','); const all = [...GROUND_STYLES, ...AIR_STYLES].filter((s) => !only || only.includes(s)) as GateStyle[]; const cols = Math.min(6, all.length), DX = 10, DZ = 11;
  const spot = (i: number): [number, number] => [((i % cols) - (cols - 1) / 2) * DX, (Math.floor(i / cols) - (Math.ceil(all.length / cols) - 1) / 2) * DZ]; const sets: GateSet[] = []; const yard = new Batch({ seed: 'yard' }); const force = p.get('level') as LevelId | null;
  all.forEach((style, i) => {
    const [x, z] = spot(i), id = force ?? HOME[style] ?? (Object.keys(USUAL) as LevelId[]).find((k) => USUAL[k].includes(style)) ?? 'testbed', air = (AIR_STYLES as readonly string[]).includes(style); const depth = 3.2;
    const plan: GatePlan = { i: 0, air, path: 0, style, s: 3, w: Number(p.get('w') ?? (air ? 1.5 : 2.9)), h: Number(p.get('h') ?? (air ? 1.5 : 2.3)), x, y: air ? 2.3 : 0, z, heading: 0, ground: 0, depth };
    const s = raiseGates(engine, id, [plan], null, () => 0); sets.push(s); engine.scene.add(s.group);
    yard.add(box(DX - 0.3, 0.5, DZ - 0.3, { bevel: 0.12 }), id === 'aurora' || id === 'clouds' ? 'snow' : 'plaster', { at: [x, -0.25, z + 1.5], color: TURF[id] ?? '#a9c46a' }); if (!air) yard.add(box(3, 0.06, 7.4, { bevel: 0.02 }), 'plaster', { at: [x, 0.01, z + 3.2], color: '#d8b98a' });
    if (s.gates[0].sign) yard.add(box(0.08, air ? 0.5 : 1.3, 0.08), 'matte', { at: [s.gates[0].sign.x, s.gates[0].sign.y + (air ? -0.25 : 0.65), s.gates[0].sign.z], color: '#ff40c0' });
  });
  const y: Built = yard.build(); engine.scene.add(y.group); let open = 0, eyes = 0, near = 0, glow = 0; const cam: [number, number, number, number, number, number, number] = [0, 46, 90, 0, 0, 2, 30]; const amber = new THREE.Color('#ffc23a');
  console.warn(`[v] gates: ${all.map((s, i) => `${s} ${(sets[i].tris / 1000).toFixed(1)}k`).join(', ')}`);
  const set = (q: URLSearchParams): void => { const n = (k: string, d: number): number => (q.has(k) ? Number(q.get(k)) : d); day = n('day', day); open = n('open', open); eyes = n('eyes', eyes); near = n('near', near); glow = n('glow', glow); const at = q.get('at'); if (at) { const i = all.indexOf(at as GateStyle), [x, z] = spot(Math.max(0, i)); const v = (q.get('cam') ?? '18,24,15').split(',').map(Number); q = new URLSearchParams({ cam: [v[0], v[1], v[2], x + (v[3] || 0), 1.6 + (v[4] || 0), z + (v[5] || 0), v[6] || 30].join(',') }); } camFromParams(engine, q, cam); }; set(p);
  return { set, update(dt, t) { engine.setDay(day); for (const s of sets) { s.update(dt, t, engine.night); const g = s.gates[0]; g.open(open, t); g.glow(glow); g.eyes(eyes, near, g.air ? 0.42 : 0.55, g.plan.style.length % 4, amber); } } };
};
export default lab;
