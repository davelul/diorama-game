/** Night Swarm, as the room sees it (src/net/game.ts). Only what the front page needs is in here; the sessions and the rules are fetched when a night begins. */
import { hashStr } from '@/core/rng';
import { NetError } from '@/net/errors';
import type { RoomGame } from '@/net/game';
import { cleanProfile } from '@/net/names';
import { MAX_PLAYERS, PROTOCOL, int, text, type Dict } from '@/net/protocol';
import { night, words } from '@/net/room';
import { HERO_IDS } from '@/sim/types';
import { checkKit } from '../content/kit';
import type { SwarmSave, SwarmSim } from '../sim';
import type { StageDef } from '../stages/types';
import { PASSIVE_IDS, STAGE_IDS, WEAPON_IDS, type SwarmHero, type SwarmPlayer, type SwarmSetup } from '../types';
import { eventSignature } from './events';
import type { SwarmHostSession } from './host';
import { nameSignature } from './names';

/** Bump when the packets change and neither the lists nor the events do. */
const VERSION = 2;
/** seconds of the night between two pictures of the world */ const EVERY = 5;
let heavy: typeof import('./sessions') | null = null;
const need = (): NonNullable<typeof heavy> => { if (!heavy) throw new NetError('network', 'the night could not be fetched'); return heavy; };
const S = (s: unknown): SwarmSetup => s as SwarmSetup, H = (s: unknown): SwarmHostSession => s as SwarmHostSession;

function setup(v: unknown): SwarmSetup | null {
  if (typeof v !== 'object' || v === null) return null; const s = v as Dict, ps = Array.isArray(s.players) ? s.players.slice(0, MAX_PLAYERS) : []; if (s.game !== 'swarm' || !ps.length || !STAGE_IDS.includes(s.stage as SwarmSetup['stage'])) return null; const n = night(s);
  return { game: 'swarm', stage: n.stage, night: n.night, mode: n.mode, vows: n.vows, seed: int(s.seed, -0x7fffffff, 0xffffffff, 1), players: ps.map((p): SwarmPlayer => { const c = cleanProfile(p); return { playerId: text((p as Dict)?.playerId, 24) || 'p', name: c.name, hero: c.hero, color: Math.max(0, c.color), kit: checkKit(c.kit, c.hero) }; }) };
}

// ---------------------------------------------------------------------------------------- a night that moves house
/** plain data of a sensible size, no matter what it says */
function plain(v: unknown, depth = 0): boolean {
  switch (typeof v) { case 'number': return Number.isFinite(v); case 'string': return v.length <= 80; case 'boolean': return true; case 'object': break; default: return false; }
  if (v === null) return true; if (depth > 8) return false; const l = Array.isArray(v) ? v : Object.values(v); return l.length <= 400 && l.every((x) => plain(x, depth + 1));
}
/** every value of `like` is there and of the same sort */
const same = (like: object, v: unknown): boolean => typeof v === 'object' && v !== null && Object.entries(like).every(([k, a]) => { const b = (v as Record<string, unknown>)[k]; return a === null || b === null ? a === b || typeof b === 'object' : typeof a === typeof b && Array.isArray(a) === Array.isArray(b); });
const HERO: Partial<SwarmHero> = { id: 0, playerId: '', name: '', hero: 'linnea', color: 0, x: 0, z: 0, state: 'alive', hp: 0, maxHp: 0, shield: 0, lives: 0, weapons: [], passives: [], relics: [], buffs: [], gold: 0, rerolls: 0, banishes: 0, skips: 0, aAt: 0, aMax: 0, againAt: 0 };
const STATE = { tick: 0, time: 0, phase: '', dawn: 0, level: 0, xp: 0, xpNext: 0, heroes: [], foes: [], shots: [], areas: [], helpers: [], drops: [], crates: [], shrines: [], bosses: [], kills: 0, score: 0, stats: {} };
/** `p`: the packets it was made with. A night that was begun before an update is over. */ type Box = SwarmSave & { p: number };
function save(v: unknown): Box | null {
  const c = v as Box | null; if (c?.p !== VERSION) return null; const s = setup(c.setup); if (!s || !plain({ ...c, setup: 0 }) || !same(STATE, c.state) || !same({ hands: [], banned: [], seq: 0, pending: 0, clocks: [], rng: 0, nextId: 0, bosses: [] }, c)) return null; const st = c.state, n = s.players.length;
  if (st.heroes.length !== n || c.hands.length !== n || !st.heroes.every((h, i) => same(HERO, h) && HERO_IDS.includes(h.hero) && h.id === i && h.weapons.every((w) => WEAPON_IDS.includes(w?.id)) && h.passives.every((p) => PASSIVE_IDS.includes(p?.id)))) return null;
  if (!c.hands.every((h) => same({ boons: {}, mem: {}, owed: 0, given: 0 }, h)) || !c.banned.every(Array.isArray) || c.pending < 0 || c.pending > 60) return null;
  return { p: VERSION, v: 1, setup: s, state: { ...st, foes: [], shots: [], areas: [], helpers: [], stage: s.stage, night: s.night, mode: s.mode, vows: s.vows }, hands: c.hands, banned: c.banned, seq: c.seq, pending: c.pending, clocks: c.clocks, rng: c.rng, nextId: c.nextId, bosses: c.bosses };
}
/** when each night was last written down */ const written = new WeakMap<object, number>();

export const swarm: RoomGame = {
  id: 'swarm', sig: hashStr([PROTOCOL, VERSION, eventSignature(), nameSignature()].join('|')),
  load: async () => { heavy ??= await import('./sessions'); },
  seat: (id, p, color): SwarmPlayer => ({ playerId: id, name: p.name, hero: p.hero, color, kit: checkKit(p.kit, p.hero) }),
  setup: (c, seats, _, x: { seed?: number }): SwarmSetup => ({ game: 'swarm', ...c.night, vows: words(c.night.vows, 12), seed: x.seed ?? Math.floor(Math.random() * 0x7fffffff), players: seats as SwarmPlayer[] }),
  choice: (s) => { const { stage, night: n, mode, vows } = S(s); return { night: { stage, night: n, mode, vows } }; },
  readSetup: setup, place: (s) => S(s).stage, placeOf: (d: StageDef) => d.id,
  /** numbers are rounded: what is laid out with sines ends a hair apart in different browsers */
  hash: (d: StageDef) => {
    const g: number[] = [], b = d.land.bounds, [hx, hz] = b.type === 'rect' ? [b.hx, b.hz] : [b.r, b.r]; for (let i = 0; i < 64; i++) { const x = hx * ((i % 8) - 3.5) / 4, z = hz * ((i >> 3) - 3.5) / 4; g.push(d.land.height(x, z), d.land.blocked?.(x, z) ? 1 : 0, d.creek?.at(x, z) ?? 0); }
    return hashStr(JSON.stringify([d.id, b, d.land.colliders, d.spawn, d.shrines, d.crates, { ...d.trick, name: 0, desc: 0 }, g], (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));
  },
  host: (s, d: StageDef, slot, o) => new (need().SwarmHostSession)(S(s), d, slot, o) as unknown as ReturnType<RoomGame['host']>, guest: (s, d: StageDef, slot, o) => new (need().SwarmClientSession)(S(s), d, slot, o),
  progress: (s) => { const st = s && H(s).state; return { wave: 0, waves: 0, time: Math.round(st?.time ?? 0), dawn: st?.dawn ?? 0, level: st?.level ?? 1, key: st ? 1 + Math.floor(st.time / 10) : 0 }; },
  capture: (s) => { const h = H(s), st = h.state; if (st.phase === 'victory' || st.phase === 'defeat') return null; const was = written.get(h) ?? 0; if (st.time < 3 || Math.abs(st.time - was) < EVERY) return undefined; written.set(h, st.time); return { ...h.sim.save(), p: VERSION } satisfies Box; },
  readCheck: save, revive: (c, d: StageDef): SwarmSim => need().SwarmSim.load(c as SwarmSave, d),
};
