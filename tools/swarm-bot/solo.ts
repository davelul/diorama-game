/** Strength by itself: the same crowd, the same minute, one thing changed. Nobody dies, nobody levels. */
import type { StageDef } from '@/swarm/stages/types';
import { BOONS } from '@/swarm/content/boons';
import { RELICS } from '@/swarm/content/relics';
import { WEAPONS } from '@/swarm/content/weapons';
import { FIGURES } from '@/swarm/content/figures';
import { PASSIVE_IDS, WEAPON_IDS, type MoveInput, type StageId, type WeaponId } from '@/swarm/types';
import { SwarmSim } from '@/swarm/sim';
import { swarmBot } from '@/swarm/sim/bot';
import { fullKit } from './play';

/** damage a second and kills a minute of a given board at a given minute */
export function trial(stage: StageDef, id: StageId, arms: [string, number][], more: [string, number][], min: number, seconds = 45, seed = 3): { dps: number; kpm: number } {
  const own = arms[0]?.[0] as WeaponId | undefined, hero = (Object.keys(FIGURES) as (keyof typeof FIGURES)[]).find((h) => FIGURES[h].weapon === own) ?? 'linnea', sim = new SwarmSim({ game: 'swarm', stage: id, night: 1, mode: 'endless', seed, vows: [], players: [{ playerId: 'b', name: '', hero, color: 0, kit: fullKit() }] }, stage), s = sim.state, h = s.heroes[0], bot = swarmBot(0, seed, 'good', { hand: true, cast: true }) /* weapons by themselves: nobody's hand is on one of them */; sim.cheat(0, 'god'); h.weapons.length = 0; s.crates.length = 0;
  for (const [w, l] of arms) sim.cheat(0, l > 8 ? 'evolve' : 'give', l, w); for (const [w, l] of more) sim.cheat(0, 'give', l, w); sim.cheat(0, 'time', min * 60); let k0 = 0, d0 = 0; const heads = 40 + min * 14, input: MoveInput[] = [{ mx: 0, mz: 0 }], total = (): number => h.damage;
  for (let k = 0; k < (seconds + 10) * 30; k++) { s.xp = 0; s.draft = null; s.chest = null; s.shop = null; if (s.phase !== 'defeat') s.phase = 'play'; for (const m of sim.world.mobs) if (m.boss || m.elite) sim.world.remove(m); s.time = min * 60 + (k / 30) % 40; if (k % 3 === 0 && s.foes.length < heads) sim.cheat(0, 'spawn', 3); const t = bot.think(s, stage); input[0] = t.move; h.ult = 0; sim.step(input, []); if (k === 300) { k0 = s.kills; d0 = total(); } }
  return { dps: (total() - d0) / seconds, kpm: (s.kills - k0) / seconds * 60 };
}
export function solo(stage: StageDef, id: StageId, what: 'weapons' | 'extras', only: string[]): void {
  const pad = (v: number, n = 7): string => v.toFixed(0).padStart(n); if (what === 'weapons') { console.log('damage a second alone (kills a minute)   level 1 at minute 1 |  4 at 4  |  8 at 9  |  evolved at 13'); const rows = WEAPON_IDS.filter((w) => !only.length || only.includes(w)).map((w) => ({ w, r: [[1, 1], [4, 4], [8, 9], [9, 13]].map(([l, m]) => trial(stage, id, [[w, l]], [], m)) })); for (const { w, r } of rows) console.log(w.padEnd(12) + r.map((q) => `${pad(q.dps)} (${pad(q.kpm, 4)})`).join('   ')); const mid = [0, 1, 2, 3].map((i) => { const l = rows.map((q) => q.r[i].dps).sort((a, b) => a - b); return l[l.length >> 1]; }); console.log('median'.padEnd(12) + mid.map((q) => pad(q) + '       ').join('   ')); console.log('\nagainst the median, all four together'); for (const { w, x } of rows.map(({ w, r }) => ({ w, x: r.reduce((a, q, i) => a * q.dps / mid[i], 1) ** 0.25 })).sort((a, b) => b.x - a.x)) console.log(`${w.padEnd(12)} ${x.toFixed(2)}  ${WEAPONS[w].rarity ? 'rarity ' + WEAPONS[w].rarity : ''}`); return; }
  const board: [string, number][] = [['longbow', 6], ['globe', 5], ['mortar', 5], ['pins', 4], ['needle', 4], ['censer', 4]], base = [1, 2, 3].map((q) => trial(stage, id, board, [], 9, 40, q).dps).reduce((a, b) => a + b) / 3; console.log(`a middling board: ${base.toFixed(0)} a second; with one of these more, percent`);
  for (const [kind, ids] of [['passive (5)', PASSIVE_IDS], ['relic', Object.keys(RELICS)], ['boon', Object.keys(BOONS)]] as [string, string[]][]) console.log(`${kind}: ` + ids.filter((q) => !only.length || only.includes(q)).map((q) => ({ q, v: ([1, 2, 3].map((k) => trial(stage, id, board, [[q, kind[0] === 'p' ? 5 : 1]], 9, 40, k).dps).reduce((a, b) => a + b) / 3 / base - 1) * 100 })).sort((a, b) => b.v - a.v).map((o) => `${o.q} ${o.v > 0 ? '+' : ''}${o.v.toFixed(0)}`).join(', '));
}
