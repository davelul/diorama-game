/**
 * Straight into a run, no menus: `/?level=cove`. For development, screenshots and trailers.
 *   &hero=flint &wave= &diff=calm|proper|infestation &players=1..4 (extra heroes are bots) &bot (hero 0 plays itself)
 *   &cam=yaw,pitch,dist[,x,y,z[,fov]] holds the camera still, as in the level lab; `cam=` lets go. &cheat works in --views as well, e.g. "cheat=start"
 *   Mouse and keys as in the game, through the same Aimer: walk, hold an ability to see where it lands, let go to cast. &ranks=4 or &ranks=2,3,1,4 learns the abilities a b c r, &forms=1,0,2,0 their forms, &auto lets the weapon fire by itself
 *   &hold=b,x,z holds an ability with the hand at that place of the world, for pictures of the preview; `hold=` lets go without casting. &hand=x,z moves that hand. &wait=b,0.4: that one is ready to four tenths only. &again=x,z,a: as if a second press of a were open
 *   &build=0:watch:3,1:lens:4a &zoo (endless parade of every pest) &cheat=what:v,what:v (see sim cheats) &day=0.4
 */
import type { Engine } from '@/render/engine';
import { loadDef } from '@/levels';
import { GameView } from '@/view/gameview';
import { camFromParams } from '@/labs';
import { Bot, COMPETENT } from '@/sim/bot';
import { InputManager } from '@/core/input';
import { showAim } from '@/view/boards';
import { guardWorld } from './aim-guard';
import { Aimer, type AimSettings } from './aimer';
import { aimPoint, rayAt } from './ground';
import { LocalSession } from './session';
import { HEROES, heroesBuilt } from '@/content/heroes';
import { player } from '@/sim/setup';
import { SLOTS, type AbilitySlot, type Difficulty, type Form, type HeroId, type LevelId, type TowerId } from '@/sim/types';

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
  // the hand: the same as in the game, without its HUD
  const input = new InputManager(engine.container), hand = input.pointer, set: AimSettings = { autoAttack: { kbm: p.has('auto'), pad: p.has('auto'), touch: true }, castMode: 'show', assist: 'light', camLean: false, touchSwap: false };
  const me = (): (typeof session.state.heroes)[number] => session.state.heroes[0]; let held: { slot: AbilitySlot; x: number; z: number } | null = null;
  const aimer = new Aimer(input, guardWorld({ session: () => session, def, point: () => (held ?? (hand.seen ? aimPoint(engine, def, hand.x, hand.y, me()) : null)), ray: (y) => (held ? { x: held.x, z: held.z } : rayAt(engine, hand.x, hand.y, y)), blocked: () => false }), () => set, {});
  const learn = (q: URLSearchParams): void => { const h = me(), list = (k: string): number[] => (q.get(k) ?? '').split(',').filter(Boolean).map(Number); const r = list('ranks'), f = list('forms'); SLOTS.forEach((s, i) => { const n = r[i] ?? r[0]; if (n !== undefined) h[`${s}R`] = n; const v = f[i]; if (v !== undefined) h[`${s}F`] = v as Form; }); };
  const hold = (q: URLSearchParams): void => {
    if (q.has('again')) { const h = me(), v = q.get('again')!; if (v) { const [x, z, slot] = v.split(','); h.againX = Number(x); h.againZ = Number(z); h.again = (1 + Math.max(0, SLOTS.indexOf((slot ?? 'a') as AbilitySlot))) as typeof h.again; h.againT = 9; } else h.again = 0; }
    if (q.has('wait')) { const [k, v] = q.get('wait')!.split(','), h = me(); if (k === 'r') h.rCharge = Number(v); else { const s = k as 'a' | 'b' | 'c'; h[`${s}CdMax`] = 10; h[`${s}Cd`] = 10 * (1 - Number(v)); h[`${s}N`] = Number(v) < 1 ? 0 : h[`${s}N`]; } }
    if (q.has('hand') && held) { const [x, z] = q.get('hand')!.split(',').map(Number); held.x = x; held.z = z; }
    if (!q.has('hold')) return; if (held) { aimer.cancel('hold'); held = null; } const v = q.get('hold'); if (!v) return; const [slot, x, z] = v.split(','); held = { slot: slot as AbilitySlot, x: Number(x), z: Number(z) }; aimer.action(held.slot, true);
  }; learn(p); hold(p);
  if (window.__v) { window.__v.game = { session, view }; window.__v.set = (q) => { const v = new URLSearchParams(q); cheats(v); learn(v); if (v.has('cam')) still = v.get('cam') ? v : null; if (v.has('day')) view.dayOverride = Number(v.get('day')); if (v.has('yaw')) view.cam.yawOff = Number(v.get('yaw')); if (v.has('zoom')) view.cam.zoom = Number(v.get('zoom')); if (v.has('cast')) { const [t, cx, cz] = v.get('cast')!.split(','); /* q = the one this Warden starts with; a b c r by name */ session.send(0, { t: 'cast', slot: t === 'q' ? HEROES[session.state.heroes[0].hero].echo : (t as AbilitySlot), x: cx ? Number(cx) : undefined, z: cz ? Number(cz) : undefined }); } if (v.has('hero')) { const h = session.state.heroes[0], [x, z] = v.get('hero')!.split(',').map(Number); h.x = h.px = x; h.z = h.pz = z; } hold(v); }; }
  return (dt) => {
    for (const [i, b] of bots) { for (const c of b.think(session.state)) session.send(i, c); session.setInput(i, b.input); }
    input.update(dt); const c = input.takeCamera(); view.cam.yawOff += c.yaw; view.cam.zoom = Math.max(0.55, Math.min(1.45, view.cam.zoom * c.zoom));
    if (!bots.has(0)) { const m = input.move(0, view.cam.yaw, me()); session.setInput(0, { ...m, pour: input.held(0, 'interact'), ...aimer.frame(dt) }); showAim(aimer.ui); }
    session.update(dt); view.events(session.drainEvents()); view.update(session.state, session.alpha, dt); if (still) camFromParams(engine, still, [0, 48, 40]);
  };
}
