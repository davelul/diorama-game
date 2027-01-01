/**
 * Pick value of charms and perks: a halfway board, a hero who walks, stands, rolls and casts like a decent player, five kinds of traffic by day and by night.
 * For pest health from a third to three times what this board just about manages it counts the share of the traffic that is stopped (a pest that gets through half dead counts half). An upgrade that makes the board f times stronger moves that curve by ln f,
 * so the difference in area under it IS ln f: a smooth number, where win rates would need thousands of runs. Money is not measured here (see docs/UPGRADES.md for how coins are converted).
 */
import { CHARMS } from '@/content/charms';
import { ENEMIES } from '@/content/enemies';
import { PERKS } from '@/content/workbench';
import { HEROES } from '@/content/heroes';
import { player } from '@/sim/setup';
import { Sim } from '@/sim/sim';
import type { Branch, HeroId, MoveInput, TowerId } from '@/sim/types';
import { standIn } from './layouts';
import { TRAFFIC } from './range';

export interface PickJob { pick: string[]; hero: HeroId; board: Board; /** stands by the Lamp instead of halfway */ lamp?: boolean; night: boolean; traffic: string; seed: number }
export type Board = 'plain' | 'extra' | 'partners' | 'perfume' | 'thermal' | 'fuse' | 'parade' | 'tollbar' | 'spotter';
type B = [TowerId, number, Branch][];
/** what stands there: about 600 coins, as in wave six */
const BOARDS: Record<Board, B> = {
  extra: [['watch', 2, ''], ['thimble', 2, ''], ['lavender', 2, ''], ['watch', 3, '']], plain: [['watch', 3, ''], ['thimble', 2, ''], ['lavender', 2, ''], ['watch', 1, '']], partners: [['watch', 2, ''], ['thimble', 2, ''], ['toybox', 2, ''], ['pins', 2, ''], ['pins', 2, '']],
  perfume: [['leyden', 2, ''], ['lavender', 2, ''], ['watch', 2, ''], ['thimble', 1, '']], thermal: [['lens', 2, ''], ['globe', 2, ''], ['watch', 2, ''], ['thimble', 1, '']], fuse: [['thimble', 2, ''], ['thimble', 2, ''], ['watch', 2, ''], ['lavender', 1, '']],
  parade: [['toybox', 2, ''], ['musicbox', 1, ''], ['watch', 2, ''], ['thimble', 1, '']], tollbar: [['pins', 2, ''], ['pins', 2, ''], ['watch', 2, ''], ['thimble', 2, '']], spotter: [['watch', 3, ''], ['watch', 2, ''], ['thimble', 1, ''], ['lavender', 1, '']],
};
/** plots two and two side by side: partners stand next to one another, as anybody would build them */
const PLOTS: Partial<Record<Board, number[]>> = { extra: [5, 12, 1, 4, 2], perfume: [2, 5, 1, 4], thermal: [2, 5, 1, 4], fuse: [2, 5, 1, 4], parade: [2, 5, 1, 4], spotter: [2, 5, 1, 4] };
export const boardFor = (id: string): Board => (id[0] === '+' ? 'extra' : id in BOARDS ? (id as Board) : id === 'sewingkit' || id === 'longerpins' ? 'partners' : 'plain');
/** health at which about half of each kind gets through on the plain board */
const MID: Record<string, number> = { mixed: 11, swarm: 20, armour: 5.5, air: 9, boss: 1.3 };
const G = 1.55, N = 7, K = Array.from({ length: N }, (_, i) => Math.pow(G, i - (N - 1) / 2)), STEP = Math.log(G);
/** `+lens`, `+lens3`, `+lens4b`: one more tower, where three others and the road are close by */
export const extraOf = (p: string): B[number] => { const m = /^\+([a-z]+)(\d?)([ab]?)$/.exec(p)!; return [m[1] as TowerId, Number(m[2] || 1), m[3] as Branch]; };
/** area under "share stopped" over ln(health) */
export function area(j: PickJob): number {
  const base = standIn('cove', 1), road = base.paths[0]; void road; let sum = 0;
  for (const k of K) {
    const def = { ...base, waves: [TRAFFIC[j.traffic].map((q) => ({ ...q, hp: k * MID[j.traffic] }))], waveCount: 1, mechs: [] }; const perks = j.pick.filter((p) => PERKS[p]), charms = j.pick.filter((p) => CHARMS[p]), extra: B = j.pick.filter((p) => p[0] === '+').map(extraOf), roam = charms.includes('restless');
    const sim = new Sim({ levelId: 'testbed', mode: 'campaign', difficulty: 'proper', seed: j.seed, mutators: [], players: [player({ playerId: 'x', name: 'x', hero: j.hero, color: 0, perks })] }, def), s = sim.state, h = s.heroes[0];
    const c: Parameters<Sim['step']>[1] = [{ slot: 0, cmd: { t: 'cheat', what: 'gold', v: 99999 } }]; let p = 0, pp = def.plots.findIndex((q) => q.kind === 'path'); for (const [t, lv, b] of [...BOARDS[j.board], ...extra]) { const plot = t === 'pins' ? pp++ : PLOTS[j.board]?.[p] ?? p; if (t !== 'pins') p++; c.push({ slot: 0, cmd: { t: 'build', plot, tower: t } }); for (let l = 1; l < lv; l++) c.push({ slot: 0, cmd: { t: 'upgrade', plot, branch: l === 3 ? b : undefined } }); } sim.step([], c);
    // the Lamp has two of its steps, so that charms about its light can be measured with the others
    sim.step([], [{ slot: 0, cmd: { t: 'cheat', what: 'lamp', v: 2 } }, ...charms.map((id) => ({ slot: 0, cmd: { t: 'cheat' as const, what: `charm:${id}` } }))]); s.gold = 90; sim.step([], [{ slot: 0, cmd: { t: 'cheat', what: 'day', v: j.night ? 0.7 : 0.3 } }, { slot: 0, cmd: { t: 'cheat', what: 'start' } }]);
    // halfway along the road, on its better side
    const P = sim.w.paths[0], end = !!j.lamp, mid = P.at(P.length * (end ? 0.86 : 0.36), 4), alt = P.at(P.length * (end ? 0.93 : 0.5), 4), home = [sim.w.nav.snap(mid.x, mid.z), sim.w.nav.snap(alt.x, alt.z)]; h.x = h.px = home[0].x; h.z = h.pz = home[0].z; h.rCharge = Math.max(h.rCharge, 0.8); let wait = 0; s.lampHp = s.lampMaxHp = 1e9; s.wave = 6;
    let total = 0, out = 0, n = 0; const seen = new Set<number>(), input: MoveInput = { mx: 0, mz: 0, pour: false, focus: 0 }; for (const g of TRAFFIC[j.traffic]) total += ENEMIES[g.enemy].cost * g.count;
    while (n++ < 2700 && s.phase === 'wave') {
      // six seconds: four at rest, two under way, with a roll now and then
      const beat = n % 180, to = home[Math.floor(n / (roam ? 75 : 180)) % 2], cmds: Parameters<Sim['step']>[1] = []; input.mx = input.mz = 0; if (beat < 60 || roam) { const d = sim.w.nav.dir(h.x, h.z, to.x, to.z); if (d.d > 0.5) { input.mx = d.x; input.mz = d.z; } if (beat === 20) cmds.push({ slot: 0, cmd: { t: 'dash' } }); }
      const near = s.enemies.filter((e) => !(e.flags & 65536) && (e.x - h.x) ** 2 + (e.z - h.z) ** 2 < 81).length; const first = HEROES[j.hero].echo, cd = first === 'a' ? h.aCd : first === 'b' ? h.bCd : h.cCd; if (cd <= 0 && near > 2) cmds.push({ slot: 0, cmd: { t: 'cast', slot: first } }); if (h.rCharge >= 1 && near > 0) wait++; if (h.rCharge >= 1 && (near > 3 || wait > 90)) cmds.push({ slot: 0, cmd: { t: 'cast', slot: 'r' } });
      sim.step([input], cmds); for (const m of sim.w.mobs) if (m.mode === 'lamp' && !seen.has(m.e.id)) { seen.add(m.e.id); out += m.d.cost * (m.e.hp / m.e.maxHp); m.dead = true; }
    }
    for (const m of sim.w.mobs) if (!m.dead) out += m.d.cost * (m.e.hp / m.e.maxHp); sum += Math.max(0, 1 - out / total) * STEP;
  } return sum;
}
