/** BASELINE: jumps straight into a run. The lead replaces this with menu/cabinet/lobby flow once UI and net land. */
import type { Engine } from '@/render/engine';
import { loadDef } from '@/levels';
import { GameView } from '@/view/gameview';
import { LocalSession } from './session';
import type { HeroId, LevelId, TowerId } from '@/sim/types';

export async function startApp(engine: Engine, p: URLSearchParams): Promise<(dt: number) => void> {
  const def = await loadDef((p.get('level') ?? 'testbed') as LevelId);
  const session = new LocalSession({ levelId: def.id, mode: 'campaign', difficulty: 'proper', seed: 7, mutators: [], players: [{ playerId: 'local0', name: 'You', hero: (p.get('hero') ?? 'linnea') as HeroId, color: 0, perks: [] }] }, def, [0]);
  const view = await GameView.create(engine, def, session.state, [0]);
  if (p.has('day')) view.dayOverride = Number(p.get('day'));
  // dev: ?build=0:watch:3,1:lens:4a
  for (const b of (p.get('build') ?? '').split(',').filter(Boolean)) { const [plot, tower, lvl = '1'] = b.split(':'); session.send(0, { t: 'cheat', what: 'gold', v: 9999 }); session.send(0, { t: 'build', plot: +plot, tower: tower as TowerId }); for (let i = 1; i < parseInt(lvl); i++) session.send(0, { t: 'upgrade', plot: +plot, branch: i === 3 ? (lvl[1] as 'a' | 'b') : undefined }); }
  const keys = new Set<string>(); addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code));
  (window as any).__v && ((window as any).__v.game = { session, view });
  return (dt) => {
    const mx = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), mz = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0), l = Math.hypot(mx, mz) || 1;
    session.setInput(0, { mx: mx / l, mz: mz / l, pour: keys.has('KeyE'), focus: 0 });
    session.update(dt); view.events(session.drainEvents()); view.update(session.state, session.alpha, dt);
  };
}
