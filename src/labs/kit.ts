/** Kit proving ground. `/?lab=kit&show=materials|slab|geo|props|house|...&day=0..1&cam=yaw,pitch,dist,x,y,z,fov`  (`&only=wood,brass` filters, `&texres=512` sharp textures) */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { Batch, SURFACES, box, lathe, setWorldTop, type Built, type TopKind } from '@/kit';
import { DEFAULT_ATMO } from '@/render/engine';

const lab: LabFactory = async (engine, p) => {
  const show = p.get('show') ?? 'materials'; let day = Number(p.get('day') ?? 0.12); const D = DEFAULT_ATMO;
  engine.setAtmosphere([{ ...D, sunAz: 52, sunEl: 40, sunI: 3.6 }, { ...D, t: 0.5, sunAz: 100, sunEl: 13, sunColor: '#ff9a52', sunI: 3.2, skyMid: '#f1b58a' }, { ...D, t: 0.75, sunAz: -60, sunEl: 40, sunColor: '#8fb0ff', sunI: 0.9, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.5, night: 1, exposure: 1.1, back: { top: '#0a0c14', low: '#141a28' } }, { ...D, t: 1 }]);
  engine.sceneRadius = Number(p.get('rad') ?? 16); const t0 = performance.now(); if (p.has('top')) { const [k, a] = p.get('top')!.split(','); setWorldTop(k as TopKind, Number(a ?? 0.7)); }
  const b = new Batch({ seed: p.get('seed') ?? 'lab' }); let cam: [number, number, number, number?, number?, number?, number?] = [20, 40, 30];
  if (show === 'materials' || show === 'slab') {
    const only = p.get('only')?.split(','); const names = Object.keys(SURFACES).filter((n) => !only || only.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1))))); const cols = Number(p.get('cols') ?? Math.ceil(Math.sqrt(names.length * 1.9)));
    names.forEach((n, i) => { const x = ((i % cols) - (cols - 1) / 2) * 2.6, z = (Math.floor(i / cols) - (Math.ceil(names.length / cols) - 1) / 2) * 3; const tall = n.startsWith('wall') || n.startsWith('plaster') || n.startsWith('rock');
      b.add(box(1.5, tall ? 1.9 : 1.6, 0.4, { bevel: 0.05, grain: 'x' }), n, { at: [x - 0.35, 0.85, z - 0.35], jitter: 0 }); b.add(lathe([[0, 0], [0.42, 0.04], [0.62, 0.35], [0.55, 0.75], [0.3, 0.95], [0.34, 1.08], [0.27, 1.06], [0.0, 0.9]], 24, { crease: 70 }), n, { at: [x + 0.6, 0, z + 0.65], jitter: 0 }); });
    const rows = Math.ceil(names.length / cols); b.add(box(cols * 2.6 + 1, 0.3, rows * 3 + 1, { bevel: 0.1 }), 'plaster', { at: [0, -0.15, 0], color: '#8d877c' }); cam = [0, 38, Math.max(cols * 2.6 * 1.25, rows * 6.2)];
  } else {
    const shows = await import('./kit-shows'); const s = (shows.SHOWS as Record<string, (b: Batch) => typeof cam>)[show]; if (!s) throw new Error('show: materials, ' + Object.keys(shows.SHOWS).join(', ')); cam = s(b);
  }
  const t1 = performance.now(); const built: Built = b.build(); const t2 = performance.now(); engine.scene.add(built.group); built.install(engine);
  console.warn(`[v] kit ${show}: ${Math.round(built.tris)} tris, ${built.group.children.length} meshes, parts ${(t1 - t0).toFixed(0)} ms, merge+AO ${(t2 - t1).toFixed(0)} ms, ${built.lights.length} lights`);
  camFromParams(engine, p, cam); void THREE;
  return { update(dt, t) { engine.setDay(day); built.update(dt, t, engine.night); }, set(q) { if (q.has('day')) day = Number(q.get('day')); camFromParams(engine, q, cam); } };
};
export default lab;
