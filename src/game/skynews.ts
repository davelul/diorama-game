/**
 * What is coming through the air, and who could do something about it (docs/round4/monsters.md, 12). One small brain for ribbon, card, arrow, banner and horn, so that none of them says anything the others do not.
 * Everything is worked out from what every screen already has: nothing is sent, and the rules know nothing of it. The same picture of the world and the same memory give the same news, on every machine.
 *
 *   hangSky(s, roads, routes)          once a frame, by whoever comes first: works 10 times a second and hangs the news on `skyUi` (view/boards.ts)
 *   skyHorn(s, routes, memory, secs)   true in the one frame of a wave in which the horn is blown
 */
import { answers } from '@/content/advise';
import { ENEMIES } from '@/content/enemies';
import { holds } from '@/content/hand';
import { HEROES } from '@/content/heroes';
import { priceOf, reachesAir, TOWERS } from '@/content/towers';
import { EF, type EnemyId, type GameState, type TowerId } from '@/sim/types';
import { skyUi } from '@/view/boards';

export interface SkyRoute {
  /** the way through the air */ k: number; /** its gate: roads + k */ gate: number; kinds: { enemy: EnemyId; n: number }[]; n: number; boss: boolean;
  /** seconds of play until the next one is in the light, in real time; -1 = none */ eta: number; /** of this way, alive in the light */ out: number; /** id of the one nearest the Hearth, 0 = none */ lead: number;
  state: 'none' | 'coming' | 'soon' | 'here'; /** the large warning or the plain one */ full: boolean;
}
type Kinds = SkyRoute['kinds'];
/** from so many seconds before the first one on, the way is `soon` */ export const SOON = 10;
/** the horn: so many seconds before the first one by the clock of the gate, which is half a second early for the slow ones, so that it is never more than about five; and only after so many without wings or horn */ export const HORN = { at: 4.6, quiet: 14 };
/** from so many seconds on the arrow at the edge counts down */ export const COUNT = 8;
/** the warning is large in the first so many waves of a run that bring wings */ const LARGE = 2;

/** What this screen remembers of the run. Somebody who joins in the middle begins with none of it, and so with the large warning. */
export interface SkyMemory {
  run: string; time: number;
  /** what comes through the air in a wave, by way, as it was seen in the calm before it */ lists: Map<number, Kinds[]>;
  /** the wave `full` and `now` belong to */ wave: number; full: boolean | null; /** who has flown in it */ now: Set<EnemyId>;
  /** flying kinds that have been over the island, and how many waves had any */ met: Set<EnemyId>; waves: number;
  /** the last wave that had its horn, and real seconds since a horn or a wing */ horn: number; quiet: number;
}
export const skyMemory = (): SkyMemory => ({ run: '', time: 0, lists: new Map(), wave: 0, full: null, now: new Set(), met: new Set(), waves: 0, horn: 0, quiet: Infinity });

const dearest = (a: { enemy: EnemyId }, b: { enemy: EnemyId }): number => ENEMIES[b.enemy].cost - ENEMIES[a.enemy].cost;
/** Who flies in a wave to come, sorted by the way they take, the dearest first. */
export function flyersOf(next: GameState['nextWave'], routes: number): Kinds[] {
  const out: Kinds[] = Array.from({ length: routes }, () => []); if (!routes) return out;
  for (const g of next) if (ENEMIES[g.enemy].alt > 0) { const l = out[g.path % routes], o = l.find((x) => x.enemy === g.enemy); if (o) o.n += g.count; else l.push({ enemy: g.enemy, n: g.count }); } for (const l of out) l.sort(dearest); return out;
}
const add = (l: Kinds, enemy: EnemyId, n: number): void => { const o = l.find((x) => x.enemy === enemy); if (o) o.n += n; else l.push({ enemy, n }); };

/** The news of every way through the air. Writes nothing but `m`. */
export function skyNews(s: GameState, roads: number, routes: number, m: SkyMemory = skyMemory()): SkyRoute[] {
  const run = `${s.levelId}:${s.mode}:${s.seed}`; if (run !== m.run || s.time < m.time - 0.5) Object.assign(m, skyMemory(), { run }); m.time = s.time;
  if (s.wave !== m.wave) { for (const e of m.now) m.met.add(e); if (m.now.size) m.waves++; m.now = new Set(); m.wave = s.wave; m.full = null; for (const w of m.lists.keys()) if (w < s.wave) m.lists.delete(w); }
  const build = s.phase === 'build', fight = s.phase === 'wave'; if (build || (fight && s.canCall)) m.lists.set(build ? s.wave : s.wave + 1, flyersOf(s.nextWave, routes));
  const out: SkyRoute[] = Array.from({ length: routes }, (_, k) => ({ k, gate: roads + k, kinds: [], n: 0, boss: false, eta: -1, out: 0, lead: 0, state: 'none' as const, full: false })); if (!build && !fight) return out;
  const far = new Array<number>(routes).fill(-1), seen: Kinds[] = Array.from({ length: routes }, () => []);
  for (const e of s.enemies) if (ENEMIES[e.type].alt > 0 && routes && !(e.flags & EF.INSIDE)) { const r = out[e.path % routes]; r.out++; m.now.add(e.type); add(seen[r.k], e.type, 1); if (ENEMIES[e.type].boss) r.boss = true; if (e.s > far[r.k]) { far[r.k] = e.s; r.lead = e.id; } }
  const known = m.lists.get(s.wave);
  for (const r of out) {
    const g = s.gates[r.gate], list = known?.[r.k]; r.kinds = list ? list.map((x) => ({ ...x })) : seen[r.k]; if (!list && g?.next && fight) add(r.kinds, g.next, g.left); r.kinds.sort(dearest);
    r.n = build ? r.kinds.reduce((n, x) => n + x.n, 0) : (g?.left ?? 0) + r.out; if (!r.n) { r.kinds = []; continue; } r.boss ||= r.kinds.some((x) => ENEMIES[x.enemy].boss) || (fight && !!g?.boss);
    if (g && g.eta >= 0 && g.left > 0) r.eta = g.eta / Math.max(1, s.speed); r.state = r.out ? 'here' : r.eta >= 0 && r.eta <= SOON ? 'soon' : 'coming';
  }
  if (out.some((r) => r.n)) { m.full ??= m.waves < LARGE || out.some((r) => r.boss || r.kinds.some((x) => !m.met.has(x.enemy))); for (const r of out) r.full = !!r.n && m.full; }
  return out;
}

/** Is this the moment for the horn? `secs`: real time since the last question. One a wave, whatever flies and from wherever; and none while there are wings in the air already, or were a moment ago. */
export function skyHorn(s: GameState, routes: readonly SkyRoute[], m: SkyMemory, secs: number): boolean {
  if (routes.some((r) => r.out)) { m.quiet = 0; return false; } m.quiet += secs; if (m.horn === s.wave || m.quiet < HORN.quiet) return false;
  let eta = Infinity; for (const r of routes) if (r.n && r.eta >= 0) eta = Math.min(eta, r.eta); if (eta > HORN.at) return false; m.horn = s.wave; m.quiet = 0; return true;
}

// ---------- one for this screen ----------
const mem = skyMemory(); let last = '';
/** Puts the news on the wall. Whoever needs it calls this first, and whoever comes second in a frame finds it done. */
export function hangSky(s: GameState, roads: number, routes: number): SkyRoute[] {
  const now = `${s.levelId}:${s.seed}:${s.phase}:${s.wave}:${s.canCall}:${s.speed}:${Math.floor(s.time * 10)}`; if (now !== last) { last = now; skyUi.routes = skyNews(s, roads, routes, mem); } return skyUi.routes;
}
export const hornNow = (s: GameState, secs: number): boolean => skyHorn(s, skyUi.routes, mem, secs);
/** The run is over, or a new one begins: nothing is coming, and nothing is remembered. */
export const forgetSky = (): void => { Object.assign(mem, skyMemory()); last = ''; skyUi.routes = []; };

// ---------- who can do something about it ----------
/** Who reaches them: towers that stand and can, and whether a Warden's ordinary attack does. */
export function airCover(s: GameState): { towers: number; heroes: boolean; ok: boolean } {
  const towers = s.towers.filter((t) => reachesAir(t)).length, heroes = s.heroes.some((h) => h.state !== 'gone' && HEROES[h.hero].air); return { towers, heroes, ok: towers > 0 || heroes };
}
/** One ember imp: less than that in the air is not worth a word. */ const WORTH = 1.2;
/** Every tower that reaches the air, also one that is being built: kind, and the coins in it. */
function wings(s: GameState): { type: TowerId; coins: number }[] {
  const out = s.towers.filter((t) => reachesAir(t)).map((t) => ({ type: t.type, coins: t.invested })); for (const p of s.plots) if (p.want && !p.up && p.poured > 0 && TOWERS[p.want].air) out.push({ type: p.want, coins: p.cost }); return out;
}
/** Their kinds, the one with the most coins in it first. */
export function airTowers(s: GameState): TowerId[] { const m = new Map<TowerId, number>(); for (const w of wings(s)) m.set(w.type, (m.get(w.type) ?? 0) + w.coins); return [...m].sort((a, b) => b[1] - a[1]).map(([t]) => t); }
/** Does what stands reach those who come next? 'none' = no tower does, 'little' = too few coins in those that do. '' = nobody comes by air, or so few that it does not matter. */
export function airAnswer(s: GameState): 'none' | 'little' | 'enough' | '' {
  let cost = 0; for (const g of s.nextWave) if (ENEMIES[g.enemy].alt > 0) cost += g.count * ENEMIES[g.enemy].cost; if (!(cost >= WORTH)) return '';
  const w = wings(s); return !w.length ? 'none' : w.reduce((n, x) => n + x.coins, 0) < (25 * cost) / 4 ? 'little' : 'enough';
}
/** within so many coins of its price a tower is worth naming */ const SOON_PAID = 60;
/** Who could help: the two best answers to wings that this player has in the hand and can pay for now or soon, else the two cheapest of them; and if there are none in this hand, a friend who has one. */
export function airHelp(s: GameState, slot: number): { own: TowerId[]; mate: { slot: number; tower: TowerId } | null } {
  const can = (i: number): TowerId[] => answers('air').filter((t) => TOWERS[t].air && holds(s.heroes[i]?.hand ?? 0, t)), price = (t: TowerId): number => priceOf(s, slot, t, 1, '');
  const mine = can(slot), paid = mine.filter((t) => price(t) <= s.gold + SOON_PAID), own = (paid.length ? paid : [...mine].sort((a, b) => price(a) - price(b))).slice(0, 2); if (own.length) return { own, mate: null };
  for (const h of s.heroes) if (h.id !== slot && h.state !== 'gone') { const t = can(h.id)[0]; if (t) return { own, mate: { slot: h.id, tower: t } }; } return { own, mate: null };
}

// ---------- from where, as one sees it on this screen ----------
export type Side = 'left' | 'right' | 'far' | 'near';
const MID: Record<Side, number> = { far: 0, right: 90, near: 180, left: -90 };
/** -180..180 */ export const turned = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;
/** The word for a direction, 0 = away from the camera, 90 = to the right. It keeps its word for 12 degrees beyond the quarter: a way in a corner does not change its name with every step. */
export function sideOf(deg: number, was?: Side): Side {
  if (was && Math.abs(turned(deg - MID[was])) <= 45 + 12) return was; let best: Side = 'far'; for (const k in MID) if (Math.abs(turned(deg - MID[k as Side])) < Math.abs(turned(deg - MID[best]))) best = k as Side; return best;
}
/** For every way through the air: the exact direction, the word, and where its gate opens. Written twice a second by the one in the HUD who knows where the camera looks (ui/hud/skybanner.ts), read by card and banner. */
export const skySides: { deg: number; side: Side; x: number; z: number }[] = [];
/** Wishes of the HUD to the picture. `at`: look over there for a moment; whoever holds the camera takes it from here. `on`: somebody has the pointer, a finger or the focus on the air in the wave card, so the ways are to be seen well. `paths`: the setting, when the ways are drawn at all. `hush`: no words and no ways now, somebody is taking a photograph. */
export const skyLook: { at: { x: number; z: number; secs: number } | null; on: boolean; paths: 'always' | 'build' | 'off'; hush: boolean } = { at: null, on: false, paths: 'always', hush: false };
