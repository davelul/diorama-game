/** Weapons and builds in real nights (sim/index.ts with its director), played by core's bot. No cards: what one carries follows a timetable, so that only the things themselves are compared. */
import { SwarmSim } from '../../src/swarm/sim';
import { swarmBot, type Skill } from '../../src/swarm/sim/bot';
import { WEAPONS } from '../../src/swarm/content/weapons';
import { stage } from '../../src/swarm/stages/meadow/def';
import { fullKit } from '../swarm-bot/play';
import type { HeroId } from '../../src/sim/types';
import type { PassiveId, WeaponId } from '../../src/swarm/types';

export interface Kit { hero?: HeroId; /** weapons with level 1 to 8, or 9 for evolved */ weapons: [WeaponId, number][]; passives?: [PassiveId, number][]; relics?: string[]; boons?: string[]; gold?: number }
export interface Night { alive: number; damage: number; kills: number; taken: number; share: Record<string, number>; rest: number; crowd: number; /** harm taken in the first half */ half: number }
/** plays from `from` seconds until `until` with whatever `kit` says for this second */
export function night(kit: (t: number) => Kit, o: { night: number; from: number; until: number; seed: number; skill?: Skill; /** cannot fall: then harm and damage are measured over the same time for all */ safe?: boolean }): Night {
  const k0 = kit(o.from), sim = new SwarmSim({ game: 'swarm', stage: 'meadow', night: o.night, mode: 'night', seed: o.seed, vows: [], players: [{ playerId: 'b', name: '', hero: k0.hero ?? 'naal', color: 0, kit: { ...fullKit(), weapons: [], passives: [], relics: [] } }] }, stage), s = sim.state, h = s.heroes[0], bot = swarmBot(0, o.seed * 31, o.skill ?? 'good'); h.weapons.length = 0; if (o.from > 0) sim.cheat(0, 'time', o.from); s.level = 1 + Math.round(o.from / 16); sim.cheat(0, 'gold', k0.gold ?? 150);
  let next = 0, crowd = 0, n = 0, half = 0; const dress = (): void => { const k = kit(s.time); for (const [id, l] of k.weapons) if (l > 0) { const w = h.weapons.find((q) => q.id === id); if (l >= 9) { if (!w?.evolved) sim.cheat(0, 'evolve', 8, id); } else if (!w || (w.level < l && !w.evolved)) sim.cheat(0, 'give', l, id); } for (const [id, l] of k.passives ?? []) if (l > 0) sim.cheat(0, 'give', l, id); for (const id of k.relics ?? []) if (!h.relics.includes(id)) sim.cheat(0, 'give', 1, id); };
  for (const p of s.shrines) p.state = 'done'; dress(); const me = sim.world.heroes[0]; for (const b of k0.boons ?? []) me.boons[b] = (me.boons[b] ?? 0) + 1; me.refresh(s.level); h.hp = h.maxHp; const input = [{ mx: 0, mz: 0 }]; let ev: Parameters<NonNullable<typeof bot.hear>>[0] = [];
  while (s.time < o.until && s.phase !== 'defeat' && s.phase !== 'victory') { if (s.time >= next) { next = s.time + 5; dress(); } s.xp = 0; s.xpNext = 1e9; if (o.safe) { h.hp = h.maxHp; if (!half && s.time > (o.from + o.until) / 2) half = h.taken; } bot.hear?.(ev); const t = bot.think(s, stage); input[0].mx = t.move.mx; input[0].mz = t.move.mz; ev = sim.step(input, t.commands.filter((c) => c.t === 'dash' || c.t === 'ult' || c.t === 'close' || c.t === 'pick').map((c) => ({ slot: 0, c }))); crowd += s.foes.length; n++; }
  const share: Record<string, number> = {}; let all = 0; for (const w of h.weapons) { share[w.id] = w.damage; all += w.damage; } return { alive: s.time - o.from, damage: h.damage, kills: h.kills, taken: h.taken, share, rest: h.damage - all, crowd: crowd / Math.max(1, n), half };
}
/** one weapon and its passive, whetstone and clockwork, all growing as they usually do */
export const alone = (id: WeaponId, friend?: WeaponId, hero: HeroId = 'naal') => (t: number): Kit => { const m = t / 60, p = Math.min(5, Math.floor(m / 1.3)); return { hero, weapons: [[id, m > 8 ? 9 : Math.min(8, 1 + Math.floor(m * 1.1))], ...(friend && friend !== id ? [[friend, Math.min(8, 1 + Math.floor(m * 0.8))] as [WeaponId, number]] : [])], passives: [[WEAPONS[id].evo.with, p], ['whetstone', p], ['clockwork', p], ['patch', Math.min(5, Math.floor(m / 2))]] }; };

export const BUILDS: Record<string, Kit> = {
  // ink on everything, and everything that bursts
  'ink and bursts': { hero: 'rune', weapons: [['quill', 9], ['mortar', 9], ['buttons', 8]], passives: [['magnifier', 5], ['spool', 4], ['ledger', 3]], relics: ['inkwell', 'metronome', 'feather'], boons: ['longshadow', 'warmhands'] },
  'fire and bellows': { hero: 'flint', weapons: [['matches', 9], ['lantern', 8], ['lens', 8]], passives: [['bellows', 5], ['candle', 5], ['honey', 3]], relics: ['paraffin', 'candlestump', 'lastmatch'], boons: ['steadyflame', 'steadyflame'] },
  'cold and heavy': { hero: 'tinn', weapons: [['globe', 9], ['iron', 9], ['musket', 8]], passives: [['clockwork', 5], ['whetstone', 5], ['magnifier', 3]], relics: ['icetongs', 'ruler', 'licence'], boons: ['brightwick', 'longshadow'] },
  'pins and thimble': { hero: 'tinn', weapons: [['pins', 9], ['lantern', 9], ['opener', 8]], passives: [['thimble', 5], ['honey', 5], ['patch', 5]], relics: ['thorns', 'ruler', 'blanket'], boons: ['thickwool', 'thickwool'] },
  'buttons and ledger': { hero: 'naal', gold: 900, weapons: [['buttons', 9], ['planes', 8], ['marbles', 8]], passives: [['ledger', 5], ['horseshoe', 4], ['spool', 4]], relics: ['pockethole', 'dice', 'favourite'], boons: ['oddcoin', 'keeneye'] },
  'dash and dash again': { hero: 'saga', weapons: [['opener', 9], ['censer', 9], ['scissors', 8]], passives: [['slippers', 5], ['patch', 4], ['mirror', 4]], relics: ['skate', 'inkwell', 'bell', 'ribbon'], boons: ['secondwind', 'lightstep'] },
  'stand and hold': { hero: 'tinn', weapons: [['toybox', 9], ['musket', 9], ['musicbox', 8]], passives: [['spool', 5], ['whetstone', 5], ['thimble', 4]], relics: ['paperweight', 'candlestump', 'umbrella'], boons: ['thickwool', 'brightwick'] },
  'glass cannon': { hero: 'linnea', weapons: [['longbow', 9], ['leyden', 8], ['planes', 8]], passives: [['spool', 5], ['clover', 5], ['whetstone', 5]], relics: ['chinacup', 'operaglass', 'tally'], boons: ['keeneye', 'brightwick'] },
  'a small army': { hero: 'naal', weapons: [['toybox', 9], ['planes', 9], ['top', 8]], passives: [['spool', 5], ['primer', 5], ['bellows', 3]], relics: ['stray', 'metronome', 'watch'], boons: ['warmhands', 'sparespark'] },
  'one good thing': { hero: 'rune', weapons: [['quill', 9]], passives: [['magnifier', 5], ['whetstone', 5], ['clockwork', 5]], relics: ['favourite', 'emptydrawer', 'watch'], boons: ['brightwick', 'warmhands'] },
};
