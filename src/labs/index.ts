/** Isolated proving grounds: `/?lab=<file>&...`. Each lab only imports what it needs, so a broken module elsewhere cannot break it. */
import type { Engine } from '@/render/engine';
export interface Lab { update(dt: number, t: number): void; dispose?(): void; /** change view parameters without reloading (tools/shot.mjs views) */ set?(p: URLSearchParams): void }
export type LabFactory = (engine: Engine, params: URLSearchParams) => Lab | Promise<Lab>;
const mods = import.meta.glob<{ default: LabFactory }>(['./*.ts', '!./index.ts']);
export async function openLab(name: string, engine: Engine, params: URLSearchParams): Promise<Lab> {
  const f = mods[`./${name}.ts`]; if (!f) throw new Error(`No lab "${name}". Have: ${Object.keys(mods).join(', ')}`);
  return (await f()).default(engine, params);
}
/** `cam=yaw,pitch,dist[,tx,ty,tz[,fov]]` */
export function camFromParams(engine: Engine, p: URLSearchParams, d: [number, number, number, number?, number?, number?, number?]): void {
  const v = (p.get('cam') ?? '').split(',').map(Number); const g = (i: number, def: number): number => (Number.isFinite(v[i]) && p.get('cam') ? v[i] : d[i] ?? def);
  const yaw = g(0, 0) * Math.PI / 180, pitch = g(1, 40) * Math.PI / 180, dist = g(2, 20), x = g(3, 0), y = g(4, 0), z = g(5, 0);
  engine.camera.fov = g(6, 30); engine.camera.updateProjectionMatrix();
  engine.camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, z + Math.cos(yaw) * Math.cos(pitch) * dist);
  engine.camera.lookAt(x, y, z); engine.focus.set(x, y, z);
}
