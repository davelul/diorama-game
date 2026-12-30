/** Game entry: `?swarm=<id>` goes straight into a night, `?level=<id>` goes straight into a run (development, screenshots), anything else opens the menus. */
import type { Engine } from '@/render/engine';
export async function startApp(engine: Engine, p: URLSearchParams): Promise<(dt: number) => void> {
  if (p.has('swarm')) { const { quickSwarm } = await import('@/swarm/quickrun'); return quickSwarm(engine, p); }
  if (p.has('level')) { const { quickRun } = await import('./quickrun'); return quickRun(engine, p); }
  const { Game } = await import('./game'); const g = await Game.create(engine); if (window.__v) window.__v.game = g; return (dt) => g.tick(dt);
}
