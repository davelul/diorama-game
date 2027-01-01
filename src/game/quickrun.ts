/**
 * Straight into a run, no menus: `/?level=cove`. For development, screenshots and trailers.
 *   &hero=flint &wave= &diff=calm|proper|infestation &players=1..4 (extra heroes are bots) &bot (hero 0 plays itself)
 *   &cam=yaw,pitch,dist[,x,y,z[,fov]] holds the camera still, as in the level lab; `cam=` lets go. &cheat works in --views as well, e.g. "cheat=start"
 *   &build=0:watch:3,1:lens:4a &zoo (endless parade of every pest) &cheat=what:v,what:v (see sim cheats) &day=0.4
 */
import type { Engine } from '@/render/engine';
import { loadDef } from '@/levels';
import { GameView } from '@/view/gameview';
import { camFromParams } from '@/labs';
import { Bot, COMPETENT } from '@/sim/bot';
import { LocalSession } from './session';
import { HEROES, heroesBuilt } from '@/content/heroes';
import { player } from '@/sim/setup';
import type { AbilitySlot, Difficulty, HeroId, LevelId, TowerId } from '@/sim/types';

export async function quickRun(engine: Engine, p: URLSearchParams): Promise<(dt: number) => void> {
  const def = await loadDef((p.get('level') ?? 'testbed') as LevelId);
  const first = (p.get('hero') ?? 'linnea') as HeroId, n = Math.max(1, Math.min(4, Number(p.get('players') ?? 1)));
  const order = [first, ...heroesBuilt().filter((h) => h !== first)];
  const session = new LocalSession({ levelId: def.id, mode: p.has('endless') ? 'endless' : 'campaign', difficulty: (p.get('diff') ?? 'proper') as Difficulty, seed: Number(p.get('seed') ?? 7), mutators: [], players: order.slice(0, n).map((hero, i) => player({ playerId: `local${i}`, name: i ? `Bot ${i}` : 'You', hero, color: i })) }, def);
  const view = await GameView.create(engine, def, session.state, [0]);
  if (p.has('day')) view.dayOverride = Number(p.get('day'));
  await view.warm(session.state);
  const cheat = (what: string, v?: number): void => session.send(0, { t: 'cheat', what, v });
  for (const b of (p.get('build') ?? '').split(',').filter(Boolean)) {
    const [plot, tower, lvl = '1'] = b.split(':'); cheat('gold', 9999); session.send(0, { t: 'build', plot: +plot, tower: tower as TowerId });
    for (let i = 1; i < parseInt(lvl); i++) { cheat('gold', 9999); session.send(0, { t: 'upgrade', plot: +plot, branch: i === 3 ? ((lvl[1] || 'a') as 'a' | 'b') : undefined }); }
  }
  if (p.has('zoo')) cheat('zoo', 1);
  const cheats = (q: URLSearchParams): void => { for (const c of (q.get('cheat') ?? '').split(',').filter(Boolean)) { const i = c.lastIndexOf(':'); const v = i > 0 ? Number(c.slice(i + 1)) : NaN; if (Number.isFinite(v)) cheat(c.slice(0, i), v); else cheat(c); } }; cheats(p); let still: URLSearchParams | null = p.get('cam') ? p : null;
  const bots = new Map<number, Bot>(); const skill = { ...COMPETENT, early: false };
  for (let i = p.has('bot') ? 0 : 1; i < n; i++) bots.set(i, new Bot(def, i, skill, 7));
  const keys = new Set<string>(); addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code));
  if (window.__v) { window.__v.game = { session, view }; window.__v.set = (q) => { const v = new URLSearchParams(q); cheats(v); if (v.has('cam')) still = v.get('cam') ? v : null; if (v.has('day')) view.dayOverride = Number(v.get('day')); if (v.has('yaw')) view.cam.yawOff = Number(v.get('yaw')); if (v.has('zoom')) view.cam.zoom = Number(v.get('zoom')); if (v.has('cast')) { const [t, cx, cz] = v.get('cast')!.split(','); /* q = the one this Warden starts with; a b c r by name */ session.send(0, { t: 'cast', slot: t === 'q' ? HEROES[session.state.heroes[0].hero].echo : (t as AbilitySlot), x: cx ? Number(cx) : undefined, z: cz ? Number(cz) : undefined }); } if (v.has('hero')) { const h = session.state.heroes[0], [x, z] = v.get('hero')!.split(',').map(Number); h.x = h.px = x; h.z = h.pz = z; } }; }
  return (dt) => {
    for (const [i, b] of bots) { for (const c of b.think(session.state)) session.send(i, c); session.setInput(i, b.input); }
    if (!bots.has(0)) { const mx = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), mz = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0), l = Math.hypot(mx, mz) || 1; session.setInput(0, { mx: mx / l, mz: mz / l, pour: keys.has('KeyE'), focus: 0 }); }
    session.update(dt); view.events(session.drainEvents()); view.update(session.state, session.alpha, dt); if (still) camFromParams(engine, still, [0, 48, 40]);
  };
}
