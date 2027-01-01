/**
 * Straight into a night, no menus: `/?swarm=meadow`. For development and pictures (tools/shot.mjs works with it).
 *   &hero=saga &night=1 &players=1..4 (the others are bots) &bot (you as well) &t=600 (jump ahead, rules without pictures) &give=longbow:8,globe:4e,whetstone:3 (e = evolved) &seed= &cheat=what:v,what:v &day=0.5 &hud=0
 *   &fake[=crowd|shots|areas|drops|helpers|<one kind>] &foes=400: made-up scene without rules
 *   views: "day=0.5&zoom=0.8&yaw=20;t=5;cheat=what:v;pos=x,z;fx={json of a SwarmEvent};cam=yaw,pitch,dist[,x,y,z[,fov]]"
 */
import type { Engine } from '@/render/engine';
import { camFromParams } from '@/labs';
import { heroesBuilt } from '@/content/heroes';
import type { HeroId } from '@/sim/types';
import { loadStage } from './stages';
import { FakeSwarmSession } from './fake';
import { LocalSwarmSession } from './session';
import { SwarmView } from './view';
import { createSwarmHud } from './ui/hud';
import { swarmBot, type SwarmBot } from './sim/bot';
import { PASSIVE_IDS, WEAPON_IDS, type StageId, type SwarmEvent, type SwarmSetup } from './types';

export async function quickSwarm(engine: Engine, p: URLSearchParams): Promise<(dt: number) => void> {
  const id = (p.get('swarm') || 'meadow') as StageId, stage = await loadStage(id), first = (p.get('hero') ?? 'linnea') as HeroId, n = Math.max(1, Math.min(4, Number(p.get('players') ?? 1))), order = [first, ...heroesBuilt().filter((h) => h !== first)];
  const setup: SwarmSetup = { game: 'swarm', stage: id, night: Number(p.get('night') ?? 1), mode: p.has('endless') ? 'endless' : 'night', seed: Number(p.get('seed') ?? 7), vows: [], players: order.slice(0, n).map((hero, i) => ({ playerId: `local${i}`, name: i ? `Bot ${i}` : 'You', hero, color: i, kit: { meta: {}, mastery: 1, trait: 0, weapons: [...WEAPON_IDS], passives: [...PASSIVE_IDS], relics: [] } })) };
  const real = p.has('fake') ? null : new LocalSwarmSession(setup, stage), session = real ?? new FakeSwarmSession(setup, stage, Number(p.get('foes') ?? 200), p.get('fake') ?? '');
  const cheat = (q: URLSearchParams): void => { for (const c of (q.get('cheat') ?? '').split(',').filter(Boolean)) { const [what, v] = c.split(':'); session.send({ t: 'cheat', what, v: v === undefined ? undefined : Number(v) }); } for (const g of (q.get('give') ?? '').split(',').filter(Boolean)) { const [what, l = '1'] = g.split(':'); session.send({ t: 'cheat', what: l.endsWith('e') ? 'evolve' : 'give', id: what, v: parseInt(l) }); } };
  cheat(p); const bots: SwarmBot[] = []; if (real) for (let i = p.has('bot') ? 0 : 1; i < n; i++) bots.push(swarmBot(i, setup.seed + i));
  const think = (): void => { if (real) for (const b of bots) { const r = b.think(real.state, stage); real.drive(b.slot, r.move); for (const c of r.commands) real.sendAs(b.slot, c); } };
  const skip = (to: number): void => { if (!real) return; let guard = 200000; while (real.state.time < to && guard-- > 0 && real.state.phase !== 'defeat' && real.state.phase !== 'victory') { think(); real.step(); } real.drain(); };
  if (p.has('t')) skip(Number(p.get('t')));
  const view = await SwarmView.create(engine, stage, session.state, 0); if (p.has('day')) view.dayOverride = Number(p.get('day')); await view.warm(session.state); let still: URLSearchParams | null = p.get('cam') ? p : null;
  const hud = p.get('hud') === '0' ? null : createSwarmHud({ ui: null, root: document.getElementById('ui')!, state: session.state, stage, slot: 0, input: null, net: false, send: (c) => session.send(c), menu() {}, project(x, y, z) { const v = engine.camera.position.clone().set(x, y, z).project(engine.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, on: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1 }; } });
  const keys = new Set<string>(), once: SwarmEvent[] = []; addEventListener('keydown', (e) => { keys.add(e.code); if (e.repeat) return; if (e.code === 'Space') session.send({ t: 'dash' }); if (e.code === 'KeyR') session.send({ t: 'ult' }); if (e.code === 'KeyQ') session.send({ t: 'cast', slot: 'a' }); if (e.code === 'KeyE') session.send({ t: 'use' }); }); addEventListener('keyup', (e) => keys.delete(e.code));
  if (window.__v) { window.__v.game = { session, view, hud }; window.__v.set = (q) => { const v = new URLSearchParams(q); cheat(v); if (v.has('cam')) still = v.get('cam') ? v : null; if (v.has('day')) view.dayOverride = v.get('day') ? Number(v.get('day')) : null; if (v.has('zoom')) view.zoom = Number(v.get('zoom')); if (v.has('yaw')) view.yawOff = Number(v.get('yaw')); if (v.has('t')) skip(Number(v.get('t'))); if (v.has('fx')) once.push(JSON.parse(v.get('fx')!) as SwarmEvent); if (v.has('pos')) { const h = session.state.heroes[0], [x, z] = v.get('pos')!.split(',').map(Number); h.x = h.px = x; h.z = h.pz = z; } }; }
  return (dt) => {
    think(); if (!p.has('bot')) { const mx = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), mz = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0), l = Math.hypot(mx, mz) || 1; session.setInput({ mx: mx / l, mz: mz / l }); }
    session.update(dt); const ev = session.drain().concat(once.splice(0)); view.events(ev); if (hud) for (const e of ev) hud.event(e); view.update(session.state, session.alpha, dt); hud?.update(session.state, dt); if (still) { camFromParams(engine, still, [0, 56, 48]); view.ctx.art.update?.(0, engine.time, engine.day, engine.night); /* what is in view depends on the camera */ }
  };
}
