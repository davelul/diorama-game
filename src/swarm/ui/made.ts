/** Made-up nights for the interface's own page (dev.ts): everything a screen can meet, without rules or engine. */
import type { StageDef } from '../stages/types';
import { newSwarmState } from '../sim';
import { masteryOf } from '../content/figures';
import { emptySwarm, type NightReport, type SwarmProfile } from '../content/profile';
import { FF, type Choice, type Foe, type HeroId, type SwarmHero, type SwarmSetup, type SwarmState } from '../types';

const WHO: [string, HeroId, number][] = [['', 'linnea', 0], ['Ida', 'rune', 1], ['Magnus', 'saga', 2], ['Bestefar', 'flint', 3]];
export function madeSetup(p: URLSearchParams): SwarmSetup { const n = Number(p.get('players') ?? 1); return { game: 'swarm', seed: 7, stage: 'meadow', night: Number(p.get('night') ?? 3), mode: (p.get('mode') ?? 'night') as 'night', vows: p.get('vows')?.split(',') ?? [], players: WHO.slice(0, n).map(([name, hero, color], i) => ({ playerId: `p${i}`, name: n > 1 && !i ? 'Kari' : name, hero: (i ? hero : p.get('hero') ?? hero) as HeroId, color, kit: { meta: {}, mastery: 0, trait: 0, weapons: [], passives: [], relics: [] } })) }; }
const foe = (id: number, type: Foe['type'], x: number, z: number, hp: number, flags = 0): Foe => ({ id, type, x, z, px: x, pz: z, dir: 0, pdir: 0, alt: 0, hp: 1000 * hp, maxHp: 1000, scale: 1, flags, hitT: -9, bornT: 0, walk: 0, speed: 2, act: '', actT: 0, actD: 0 });
function kit(h: SwarmHero, i: number, early: boolean): void {
  const w = (id: string, level: number, evolved = false, damage = 0, cdMax = 1): SwarmHero['weapons'][0] => ({ id: id as 'matches', level, evolved, cd: cdMax * 0.4, cdMax, damage, kills: Math.round(damage / 40), a: 0, b: 0 }), q = (id: string, level: number): SwarmHero['passives'][0] => ({ id: id as 'spool', level });
  if (early) { h.weapons = [w('longbow', 2, false, 420)]; h.passives = []; return; }
  h.weapons = [[w('longbow', 8, true, 48200, 0.8), w('matches', 6, false, 21900, 1.6), w('musicbox', 8, false, 17400, 0.05), w('scissors', 4, false, 9100, 2.4), w('planes', 2, false, 2600, 1.1)], [w('quill', 8, true, 61000), w('marbles', 5, false, 20000), w('globe', 3, false, 8000)], [w('opener', 7, false, 30400), w('lantern', 8, true, 38800), w('pins', 5, false, 9000), w('planes', 2, false, 1200)], [w('musket', 5, false, 12000), w('mortar', 4, false, 15000)]][i];
  h.passives = [[q('spool', 5), q('whetstone', 3), q('primer', 4), q('honey', 2)], [q('candle', 5), q('clover', 2)], [q('mirror', 3), q('thimble', 4), q('bellows', 1)], [q('coat', 2)]][i]; h.relics = [['bell', 'hourglass', 'favourite', 'operaglass', 'thorns'], ['metronome'], [], ['savings']][i] ?? [];
  h.stats = { ...h.stats, might: 1.3, haste: 1.16, area: 1.1, amount: 2, regen: 0.4, crit: 0.15, growth: 1.32, armour: i, luck: 1.2, curse: 1.1, pierce: 1 }; h.kills = [1312, 988, 640, 310][i]; h.damage = h.weapons.reduce((a, x) => a + x.damage, 0); h.gold = [486, 322, 210, 95][i]; h.lives = i ? 0 : 1; h.rerolls = 2; h.banishes = 1; h.skips = 3;
}
export function madeState(p: URLSearchParams, stage: StageDef): SwarmState {
  const s = newSwarmState(madeSetup(p), stage), early = p.has('early'); s.time = Number(p.get('at') ?? (early ? 4 : 492)); s.tick = Math.round(s.time * 30); s.day = s.time / 900; s.level = early ? 3 : 27; s.xp = early ? 8 : 312; s.xpNext = early ? 17 : 470; s.kills = early ? 38 : 3250;
  const at = [[0, 0], [7, -3], [-6, 4], [-46, -30]]; s.heroes.forEach((h, i) => { h.x = h.px = at[i][0]; h.z = h.pz = at[i][1]; kit(h, i, early); h.maxHp = 130 + i * 20; h.hp = h.maxHp * [0.72, 0.45, 0.9, 0.2][i]; h.ult = [0.64, 1, 0.3, 0.1][i]; h.dashCd = i ? 0 : 0.8; });
  const me = s.heroes[0]; if (!early) { me.shield = 24; me.buffs = [{ id: 'frenzy', t: 5.4, dur: 8, v: 1 }, { id: 'double', t: 12, dur: 20, v: 2 }]; }
  if (p.has('low')) { me.hp = 21; me.shield = 0; } if (p.has('full')) { me.ult = 1; me.dashCd = 0; }
  if (p.has('boss')) { s.foes.push(foe(901, 'spider', 14, -11, 0.62), ...(p.get('boss') === '2' ? [foe(902, 'centipede', -52, 20, 0.35, FF.SHIELDED)] : [])); s.bosses = p.get('boss') === '2' ? [901, 902] : [901]; }
  if (p.has('event')) { s.event = p.get('event') as SwarmState['event']; s.eventT = 21; if (s.event === 'siege') s.spot = { x: 30, z: 9, r: 5, p: 0.4 }; if (s.event === 'thief') s.foes.push(foe(903, 'earwig', 34, -14, 1, FF.THIEF)); }
  if (!early) s.drops.push({ id: 700, kind: 'chest', x: -30, z: 12, v: 1, t: 0 } as never); if (p.has('near')) { const k = s.shrines.find((x) => x.kind === p.get('near')) ?? s.shrines[0]; k.x = 3; k.z = -1; k.p = 0.4; if (k.kind === 'lamp') k.state = 'busy'; me.near = k.id; }
  if (p.has('down')) { const v = s.heroes[p.get('down') === '1' ? 1 : 0]; v.state = 'down'; v.hp = 0; v.downT = p.has('out') ? 0 : 17; v.reviveP = p.has('help') ? 0.45 : 0; } return s;
}
const c = (kind: Choice['kind'], id: string, level: number, rarity: 0 | 1 | 2 | 3, more: Partial<Choice> = {}): Choice => ({ kind, id, level, rarity, fresh: level <= 1, ...more });
export const HANDS: Record<string, Choice[]> = {
  level: [c('weapon', 'matches', 7, 0), c('passive', 'mirror', 1, 1), c('weapon', 'leyden', 1, 2)], four: [c('weapon', 'musicbox', 8, 0), c('passive', 'bellows', 1, 0), c('weapon', 'cuckoo', 1, 2), c('passive', 'primer', 5, 1)], start: [c('relic', 'favourite', 1, 0), c('relic', 'hourglass', 1, 2), c('relic', 'operaglass', 1, 1)],
  lamp: [c('boon', 'brightwick', 1, 0), c('boon', 'goodsupper', 1, 1), c('boon', 'longshadow', 1, 3)], cursed: [c('relic', 'thorns', 1, 2), c('relic', 'bell', 1, 1), c('relic', 'metronome', 1, 3)], rest: [c('gold', 'gold', 1, 0, { v: 25 }), c('heal', 'heal', 1, 0, { v: 30 }), c('evolve', 'musicbox', 8, 3)],
  scales: [c('weapon', 'matches', 8, 1, { take: { kind: 'passive', id: 'honey', v: 1 } }), c('relic', 'metronome', 1, 2, { take: { kind: 'health', v: 0.2 } }), c('passive', 'whetstone', 5, 1, { take: { kind: 'weapon', id: 'scissors', v: 2 } })],
  chest1: [c('weapon', 'matches', 7, 1)], chest3: [c('weapon', 'matches', 7, 0), c('passive', 'spool', 5, 0), c('relic', 'operaglass', 1, 1)], chest5: [c('weapon', 'matches', 7, 0), c('passive', 'spool', 5, 0), c('evolve', 'musicbox', 8, 3), c('relic', 'operaglass', 1, 1), c('weapon', 'planes', 3, 0)],
  stall: [c('relic', 'hourglass', 1, 2, { price: 220 }), c('heal', 'heal', 1, 0, { v: 60, price: 40 }), c('weapon', 'scissors', 5, 0, { price: 90 }), c('relic', 'metronome', 1, 3, { price: 600 })],
};
export function madeProfile(level: string): SwarmProfile {
  const p = emptySwarm(); if (level === '0') return p; const full = level === '2';
  p.gold = full ? 12840 : 1380; p.earned = full ? 48200 : 5210; p.meta = full ? { might: 5, lining: 3, soles: 2, filings: 2, bookmark: 3, again: 2, strike: 1, button: 1, haggle: 1, window: 1 } : { might: 2, lining: 1, soles: 1, again: 1 }; p.heroes = { linnea: { xp: full ? 9200 : 900, trait: 0, dawns: full ? 9 : 2, best: 900 }, tinn: { xp: 340, trait: 0, dawns: 0, best: 512 }, rune: { xp: 2000, trait: 1, dawns: 1, best: 900 } };
  p.nights = full ? { meadow: 10, pines: 7, fells: 4, dunes: 2, cinders: 1 } : { meadow: 3, pines: 1 }; p.best = { meadow: { time: 900, score: 48210, level: 44 }, pines: { time: 733, score: 21980, level: 31 } }; p.endless = { meadow: { time: 1391, score: 91200 } }; p.stages = full ? ['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'] : ['meadow', 'pines']; p.figures = full ? ['linnea', 'tinn', 'flint', 'naal', 'saga', 'rune'] : ['linnea', 'tinn', 'flint', 'rune'];
  p.weapons = (full ? ['toybox', 'globe', 'cuckoo', 'mortar', 'planes'] : ['toybox']) as SwarmProfile['weapons']; p.seenRelics = ['bell', 'hourglass', 'favourite', 'operaglass', 'thorns']; p.evolved = ['longbow', 'quill']; p.kills = { beetle: 5210, ant: 4100, moth: 1220, dustbunny: 980, spider: 4, silverfish: 2010, larva: 310 }; p.secrets = full ? ['meadow'] : []; p.runs = 14; p.dawns = 4; p.time = 9000; p.last = { stage: 'meadow', night: 4, hero: 'linnea', vows: [] }; return p;
}
export function madeReport(p: URLSearchParams, s: SwarmState): NightReport { const won = !p.has('lost'); return { stage: s.stage, night: s.night, mode: s.mode, won, time: won ? s.dawn : 733, score: 48210, hero: s.heroes[0].hero, gold: 486, mastery: { before: 900, after: 1640, xp: 740 }, errands: p.has('dull') ? [] : ['first', 'kills1'], unlocked: p.has('dull') ? [] : [{ kind: 'night', id: String(s.night + 1) }, { kind: 'weapon', id: 'cuckoo' }, { kind: 'relic', id: 'metronome' }], best: won }; }
export { masteryOf };
