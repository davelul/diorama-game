/**
 * What the game does behind the page's loading screen (src/door), so that no click in a menu has to wait for anything: the diorama played last is built and its shaders made,
 * the pictures are unpacked, the figures are carved, and the code of all the other dioramas is read. The bar moves on with each step; the order puts what cannot be hurried first.
 */
import type { LevelId } from '@/sim/types';
import { HERO_IDS } from '@/sim/types';
import { CABINET } from '@/content';
import { hasLevel, loadArt, loadDef } from '@/levels';
import { unpackFiles } from '@/ui/files';
import { breathe } from '@/view/gameview';
import type { Showcase } from './showcase';

export async function makeReady(show: Showcase, level: LevelId): Promise<void> {
  const door = window.__door; if (!door || door.gone) { void show.show(level); return; }
  // as soon as everything has come, beside the other work; a visitor who does not wait gets it a little later
  const rest = Promise.all([door.all.then(() => unpackFiles()), door.all.then(readAll)]);
  await door.work(0.12, 'heroes', 0.24); for (const id of HERO_IDS) { show.carve(id); await breathe(); }
  await door.work(0.26, 'place', 0.88, level); await show.show(level);
  await door.work(0.9, 'unpack', 0.97); await Promise.race([rest, new Promise((r) => setTimeout(r, 2500))]);
}
/** One module at a time, so that nothing stands still. What cannot be read now is asked for again when it is needed. */
async function readAll(): Promise<void> {
  const night = async (): Promise<void> => { const n = await import('@/swarm/stages'); for (const id of (await import('@/swarm/types')).STAGE_IDS) if (n.hasStage(id)) { await n.loadStage(id); await n.loadStageArt(id); await breathe(); } await Promise.all([import('@/swarm/view'), import('@/swarm/session'), import('@/swarm/run')]); };
  const quiet = (what: string, p: Promise<unknown>): Promise<unknown> => p.catch((e: unknown) => { console.warn('[ready]', what, e); });
  await quiet('desk', import('@/swarm/ui'));   // one click away
  for (const id of CABINET) if (hasLevel(id)) { await quiet(id, loadDef(id).then(() => loadArt(id))); await breathe(); }
  await quiet('night', night());
}
