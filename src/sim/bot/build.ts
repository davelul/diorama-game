/** What a stand-in player spends its coins on: one plan at a time, a tower, a level, a branch, an awakening, or the Hearth. Also what its towers aim at. towers.md 8. Reads only the state and the island. */
import { ENEMIES } from '@/content/enemies';
import { holds } from '@/content/hand';
import { LAMP_STEPS, lampCost } from '@/content/lamp';
import { elementOf, HIGH_BONUS, priceOf, TOWERS, towerStats } from '@/content/towers';
import type { Bot } from '../bot';
import type { Look } from './fight';
import { memory } from '../memory';
import { mayWake } from '../plots';
import { firstMode } from '../towers/pick';
import { BRANCH_LEVEL, EF, ELEMENTS, HF, TOP_LEVEL, TOWER_IDS, type Branch, type Command, type GameState, type Tower, type TowerId, type TowerLevel } from '../types';

export interface Job { /** -1 = the Lamp */ plot: number; tower: TowerId; branch: Branch; cost: number; up: boolean; /** the level it will have then */ to: number; /** Lamp level when this was decided */ level?: number }
/** Rough worth of a tower at level 1, 2, 3, a, b, a awake, b awake, in "damage that matters" per second. */
export const WORTH: Record<TowerId, readonly number[]> = {
  watch: [15, 27, 43, 86, 86, 190, 190], thimble: [21, 38, 62, 116, 118, 212, 214], pins: [12, 18, 28, 54, 50, 110, 104], globe: [17, 34, 54, 96, 100, 186, 190],
  lens: [25, 43, 68, 130, 127, 226, 220], leyden: [27, 47, 74, 133, 127, 238, 230], lavender: [23, 40, 65, 116, 117, 210, 212], toybox: [25, 43, 67, 118, 112, 208, 198],
  musicbox: [12, 23, 38, 76, 77, 150, 146], moneybox: [16, 23, 32, 40, 46, 90, 96], falcon: [9, 15, 27, 54, 52, 98, 96], brazier: [20, 34, 54, 101, 99, 172, 168],
  roost: [29, 49, 82, 143, 141, 258, 250], wind: [20, 34, 55, 102, 99, 176, 172], titan: [23, 39, 65, 120, 116, 210, 200], runes: [21, 35, 58, 107, 104, 200, 196],
  orrery: [26, 43, 71, 128, 124, 232, 222], moonwell: [12, 20, 33, 58, 57, 100, 102], souls: [22, 38, 63, 112, 113, 208, 205], portal: [13, 25, 42, 78, 76, 132, 130],
  pixie: [20, 35, 59, 107, 105, 190, 186], pylon: [18, 31, 51, 90, 92, 168, 168], hex: [22, 37, 62, 110, 114, 190, 196], mortar: [26, 44, 72, 128, 122, 224, 216],
};
/** These help others do damage: they want somebody beside them who does. */
const HELPS = new Set<TowerId>(['globe', 'toybox', 'musicbox', 'pins', 'wind', 'portal', 'moonwell', 'pylon', 'hex']);
/** What works on thick shells. */
const PIERCING = new Set(['thimble', 'lens', 'leyden', 'lavender', 'watcha', 'thimblea', 'thimbleb', 'lensa', 'lensb', 'leydena', 'lavendera', 'lavenderb', 'toyboxa', 'titan', 'titana', 'titanb', 'runes', 'runesa', 'runesb', 'roost', 'roosta', 'roostb', 'hex', 'hexa', 'hexb', 'orrerya', 'braziera', 'soulsb', 'pixiea']);
/** No more of these than so many, and not before so many others stand. */
const MOST: Partial<Record<TowerId, number>> = { globe: 1, hex: 1, moonwell: 1, runes: 2 }, AFTER: Partial<Record<TowerId, number>> = { roost: 3, souls: 2 };
/** Branches that mind wings. */
const WINGS = new Set(['falconb', 'mortarb', 'windb']);
/** How many steps of road an ordinary plot looks out over: what WORTH is measured with. */
const ROAD = 14;
/** Seconds before it points the same tower at something else again. */
const MIND = 5;

/** What one stand-in remembers: its island, measured once, and what it has touched lately. */
interface Mind { /** per plot: every step of road that could ever matter to it */ road: { p: number; s: number; d: number }[][]; /** per plot: how far along the road, 0 gate to 1 Hearth, and where */ at: { p: number; s: number; k: number }[]; modeT: Map<number, number>; lookT: number; /** the wave it last asked itself which element its pylons should have */ asked: number }
const mem = memory((): Mind => ({ road: [], at: [], modeT: new Map(), lookT: 0, asked: -1 }));
function mind(b: Bot): Mind {
  const M = mem(b); if (M.road.length) return M; for (const p of b.def.plots) {
    const l: Mind['road'][number] = []; let at = { p: 0, s: 0, k: 0 }, bd = 1e9; b.paths.forEach((q, i) => { for (let s = 6; s < q.length - 2; s += 1) { const c = q.at(s), d = Math.hypot(c.x - p.x, c.z - p.z); if (d < 18) l.push({ p: i, s, d }); if (d < bd) { bd = d; at = { p: i, s, k: s / q.length }; } } }); M.road.push(l); M.at.push(at);
  } return M;
}
const cost = (g: GameState['nextWave'][number]): number => ENEMIES[g.enemy].cost * g.count;
/** Does it do damage to what walks? */
const hurts = (t: Tower): boolean => TOWERS[t.type].ground && t.type !== 'portal' && t.type !== 'pins';
const dist2 = (b: Bot, i: number, t: Tower): number => (t.x - b.def.plots[i].x) ** 2 + (t.z - b.def.plots[i].z) ** 2;

/** What it does about its plan right now: walk there, and let the coins run. null = nothing, and it may fight. */
export function spend(b: Bot, s: GameState, L: Look, chewed: boolean, out: Command[]): { goal: { x: number; z: number } | null; pour: boolean } {
  const h = s.heroes[b.slot], K = b.skill, wave = s.phase === 'wave', { lead, lv, nearest } = L; let goal: { x: number; z: number } | null = null, pour = false; aim(b, s, out);
  const calm = !wave || (nearest > 7 && lv > 26 && !chewed); if (!b.job || b.jobT <= 0) { b.job = plan(b, s); b.jobT = 6; } b.jobT -= K.react;
  const job = b.job; if (job) {
    const onLamp = job.plot < 0, p = onLamp ? b.nav.snap(b.def.lamp.x, b.def.lamp.z) : b.def.plots[job.plot], d = Math.hypot(p.x - h.x, p.z - h.z), q = s.plots[job.plot]; const need = job.cost - ((onLamp ? s.lamp.poured : q?.poured) ?? 0); const rich = s.gold >= need || (!wave && s.gold > 12 && s.buildT < 6 && job.to < TOP_LEVEL);
    if (rich && (calm || (d < 5 && nearest > 3 && !(chewed && lead && Math.hypot(lead.x - h.x, lead.z - h.z) > h.range)))) {
      if (onLamp) { if (h.nearLamp) { goal = null; pour = true; } else goal = p; if (s.lamp.level !== job.level) b.job = null; }
      else if (d > 2.2) goal = p;
      else {
        if (h.nearPlot === job.plot) { if (q.want !== job.tower || (job.branch && q.branch !== job.branch)) out.push({ t: 'select', plot: job.plot, tower: job.tower, branch: job.branch || undefined }); pour = true; } else goal = p;
        const done = s.towers.find((t) => t.plot === job.plot); if (job.up ? !done || done.level >= job.to : done) { b.job = null; pour = false; } if (h.flags & HF.POURING && q.poured >= q.cost - 1) b.jobT = 0;
      }
    }
  }
  if (pour && b.input.pour && !(h.flags & HF.POURING) && s.gold > 0) { pour = false; b.job = null; }   // finished: let go of the button
  return { goal, pour };
}

// ---------- what its towers aim at ----------
/** Modes of its own towers, and the element of its pylons. The middling one never thinks of it. */
function aim(b: Bot, s: GameState, out: Command[]): void {
  if (b.skill.build < 1) return; const M = mind(b); if (s.time < M.lookT) return; M.lookT = s.time + 1; const own = (t: Tower): boolean => t.by === b.slot, fliers = s.nextWave.reduce((n, g) => n + (ENEMIES[g.enemy].alt > 0 ? cost(g) : 0), 0) * 2 > s.nextWave.reduce((n, g) => n + cost(g), 0);
  for (const t of s.towers) {
    const can = TOWERS[t.type].modes; if (!can || t.type === 'pylon' || t.type === 'falcon' || !own(t) || (M.modeT.get(t.id) ?? -99) > s.time - MIND) continue; let boss = false, up = 0, all = 0;
    for (const e of s.enemies) { if (e.flags & (EF.INSIDE | EF.BURROWED) || (e.x - t.x) ** 2 + (e.z - t.z) ** 2 > t.range ** 2) continue; const E = ENEMIES[e.type]; if (E.boss) boss = true; all += E.cost; if (e.alt > 1.25) up += E.cost; }
    const sky = (up > 0 && up * 2 > all) || (t.type === 'watch' && s.phase === 'build' && fliers), m = boss && can.includes(1) ? 1 : sky && can.includes(2) && s.towers.some((o) => o !== t && hurts(o) && (o.x - t.x) ** 2 + (o.z - t.z) ** 2 < (o.range + t.range) ** 2 / 2) ? 2 : firstMode(t.type, t.branch);
    if (m !== t.mode) { M.modeT.set(t.id, s.time); out.push({ t: 'mode', plot: t.plot, mode: m }); }
  }
  // once a wave, in the calm: the element most of those who are coming are weak to, and that makes something happen with what stands there
  if (s.phase !== 'build' || M.asked === s.wave) return; M.asked = s.wave; for (const t of s.towers) if (t.type === 'pylon' && own(t)) { const e = lend(s, t); if (e !== t.mode) out.push({ t: 'mode', plot: t.plot, mode: e }); }
}
/** Which element this pylon should lend, as Tower.mode. */
export function lend(s: GameState, p: Tower): number {
  const near = new Set<string>(); for (const t of s.towers) if (t !== p && (t.x - p.x) ** 2 + (t.z - p.z) ** 2 < p.range ** 2) { const e = elementOf(t); if (e) near.add(e); }
  let b = p.mode, bv = -1e9; for (let i = 0; i < 4; i++) { const e = ELEMENTS[i + 1]; if (near.size && ![...near].some((o) => o !== e)) continue; let v = i === p.mode ? 0.01 : 0; for (const g of s.nextWave) { const E = ENEMIES[g.enemy]; if (E.weak === e) v += cost(g); else if (E.tough === e) v -= cost(g); } if (v > bv) { bv = v; b = i; } } return b;
}

// ---------- where ----------
/** Steps of road within r of a plot, and how many of them on an ordinary road: where there are two, each carries half of them. */
const near = (b: Bot, i: number, r: number): number => mind(b).road[i].reduce((n, q) => n + (q.d < r ? 1 : 0), 0);
/** The share of wings in what is coming: what the next wave is said to be, and what the island has for the one after it. */
function wings(b: Bot, s: GameState): number {
  const R = b.def.roster; if (![...R.intro, R.miniboss, R.boss, ...(R.miniboss.with ?? []), ...(R.boss.with ?? [])].some((q) => ENEMIES[q.enemy].alt > 0) && !s.nextWave.some((g) => ENEMIES[g.enemy].alt > 0)) return 0;
  let a = 0, n = 0; for (const g of s.nextWave) { n += cost(g); if (ENEMIES[g.enemy].alt > 0) a += cost(g); } let ra = 0, rn = 0; for (const q of R.intro) if (q.wave <= s.wave + 2) { rn += q.weight; if (ENEMIES[q.enemy].alt > 0) ra += q.weight; } return (n ? a / n : 0) * 0.5 + (rn ? ra / rn : 0) * 0.5;
}
/** An arch here: the coins that stand over the last twenty covered steps of road before it. -1 = there are not that many. */
function before(b: Bot, s: GameState, i: number): number {
  const M = mind(b), at = M.at[i], q = b.paths[at.p], T = s.towers.filter((t) => hurts(t) && t.plot !== i), by = new Set<Tower>(); let n = 0;
  for (let d = at.s; d > 6 && n < 20; d -= 1) { const c = q.at(d); if (!T.some((t) => (t.x - c.x) ** 2 + (t.z - c.z) ** 2 < t.range ** 2)) continue; n++; for (const t of T) if ((t.x - c.x) ** 2 + (t.z - c.z) ** 2 < 81) by.add(t); } if (n < 20) return -1;
  // never with a wall close in front of it: whoever stands and chews does not walk through
  for (const t of s.towers) if (t.type === 'pins') { const o = M.at[t.plot]; if (o.p === at.p && o.s < at.s && at.s - o.s < 6) return -1; } let v = 0; for (const t of by) v += t.invested; return v;
}
/** How good this plot is for that tower, 1 = ordinary. r: how far it will reach. */
function place(b: Bot, s: GameState, i: number, t: TowerId, r: number, up: boolean): number {
  const M = mind(b), p = b.def.plots[i], roads = b.paths.length, cov = b.cover[i] / ROAD, at = M.at[i]; if (p.bonus) r *= 1 + HIGH_BONUS;
  switch (t) {
    case 'pins': case 'moneybox': return 1;
    case 'brazier': case 'titan': { const n = near(b, i, r); if (n < 5) return 0; let k = n / roads / (t === 'titan' ? 9 : 8); if (p.kind === 'path' && !up && b.def.plots.every((q, j) => q.kind !== 'path' || j === i || s.towers.some((o) => o.plot === j) || b.cover[j] <= b.cover[i])) k *= 0.6; return k; }
    case 'orrery': { const n = M.road[i].reduce((a, q) => a + (q.d > r * 0.8 && q.d < r * 1.15 ? 1 : 0), 0); return n < 3 ? 0 : n / roads / 5; }
    case 'falcon': return Math.min(2.5, wings(b, s) / 0.2);
    case 'wind': { const w = s.towers.filter((o) => hurts(o)), blind = w.filter((o) => !TOWERS[o.type].air).length; return cov * (w.length && blind * 2 >= w.length && wings(b, s) > 0 ? 1.5 : 1); }
    case 'portal': { const c = before(b, s, i); if (c < 0) return 0; if (!up && b.def.plots.some((q, j) => j !== i && q.kind === 'path' && M.at[j].k > at.k && !s.towers.some((o) => o.plot === j) && before(b, s, j) >= 0)) return 0; return Math.min(1.6, c / 300); }
    case 'runes': return cov * (s.wave * 2 <= (s.waves > 900 ? 16 : s.waves) ? 1.2 : 1);
    case 'souls': return cov * (0.5 + at.k);
    case 'roost': { let best = 0, n = 0, lp = -1, ls = 0; for (const q of M.road[i]) { if (q.d >= r) continue; n = q.p === lp && q.s - ls < 1.5 ? n + 1 : 1; lp = q.p; ls = q.s; if (n > best) best = n; } return best / roads / 16; }
    case 'musicbox': { let n = 0; for (const o of s.towers) if (o.plot !== i && dist2(b, i, o) < r * r) n += o.level; return n * 0.22; }
    case 'pylon': { let n = 0, bare = 0; for (const o of s.towers) if (o.plot !== i && o.type !== 'pylon' && hurts(o) && dist2(b, i, o) < r * r) { const e = elementOf(o); if (!e) bare++; n += o.level * (e ? 1 : 2); } return bare < 2 ? 0 : n * 0.22; }
    case 'moonwell': { let k = 1; for (const o of s.towers) if (dist2(b, i, o) < r * r) k += o.type === 'pins' ? 0.35 : o.type === 'toybox' ? 0.25 : 0; return cov * k; }
    case 'globe': case 'hex': { let n = 0; for (const o of s.towers) if (o.plot !== i && hurts(o)) { let m = 0; for (const q of M.road[i]) if (q.d < r) { const c = b.paths[q.p].at(q.s); if ((c.x - o.x) ** 2 + (c.z - o.z) ** 2 < o.range ** 2 && ++m > 2) break; } if (m > 2) n++; } return cov * Math.min(1, n / 3); }
    default: return cov;
  }
}

// ---------- what next ----------
function plan(b: Bot, s: GameState): Job | null {
  const K = b.skill.build, r = b.r, hand = TOWER_IDS.filter((t) => holds(s.heroes[b.slot].hand, t)); let best: Job | null = null, bv = 0; const has = (t: TowerId): number => s.towers.reduce((n, q) => n + (q.type === t ? 1 : 0), 0);
  let air = 0, all = 0, hard = 0; for (const g of s.nextWave) { const E = ENEMIES[g.enemy], c = cost(g); all += c; if (E.alt > 0) air += c; if (E.armour >= 5) hard += c; } const airShare = all ? air / all : 0, hardShare = all ? hard / all : 0;
  let aa = 0, sum = 1, deal = 25, help = 0; for (const t of s.towers) { sum += t.invested; if (HELPS.has(t.type)) help += t.invested; else if (t.type !== 'moneybox') deal += t.invested; if (TOWERS[t.type].air) aa += t.invested; }
  const needAir = Math.max(0, airShare * 1.1 + 0.25 - aa / sum), last = s.waves > 900 ? s.wave + 10 : s.waves, left = Math.max(1, last - s.wave + 1), income = 60 + s.wave * 16, winged = wings(b, s) > 1 / 3;
  const consider = (plot: number, tower: TowerId, level: TowerLevel, branch: Branch, price: number, up: boolean): void => {
    const w = WORTH[tower], i = level > BRANCH_LEVEL ? (branch === 'b' ? 6 : 5) : level === BRANCH_LEVEL ? (branch === 'b' ? 4 : 3) : level - 1, was = level > BRANCH_LEVEL ? i - 2 : level - 2, name = tower + (level >= BRANCH_LEVEL ? branch : ''); let gain = (tower === 'pins' && level === BRANCH_LEVEL ? (w[3] + w[4]) / 2 : w[i]) - (level > 1 ? w[was] : 0);
    if (tower === 'moneybox') gain *= left < 4 ? 0 : (0.25 * left) / (1 + has('moneybox') * 1.2); else { gain *= place(b, s, plot, tower, towerStats(tower, level, branch).range, up); if (tower === 'pins') gain *= Math.min(1, deal / (help + price)); else if (HELPS.has(tower) && tower !== 'musicbox') gain *= Math.min(1, (1.1 * deal) / (help + price)); }
    if (!up) { gain *= 1 / (1 + 0.45 * has(tower)); if (has(tower) >= (MOST[tower] ?? 99) || (s.towers.length < (AFTER[tower] ?? 0) && tower !== b.single)) return; } else if (level === BRANCH_LEVEL && winged && WINGS.has(name)) gain *= 1.3;
    if (TOWERS[tower].air) gain *= 1 + needAir * 1.6 * K; if (PIERCING.has(name)) gain *= 1 + hardShare * 1.2 * K; gain *= b.bias[tower] ?? 1; if (tower === b.single && !up) gain *= has(tower) ? 0 : s.towers.length ? 12 : 1; if (gain <= 0) return;
    const wait = Math.max(0, price - s.gold) / income; let v = (gain / price) * Math.pow(gain, 0.15) / (1 + wait * 0.8); v *= 1 + (1 - K) * r.range(-0.85, 0.85) + K * r.range(-0.06, 0.06); if (v > bv) { bv = v; best = { plot, tower, branch, cost: price, up, to: level }; }
  };
  let wake: Tower | null = null, wv = 0, wc = 0; const late = s.waves > 900 ? s.wave >= 8 : s.wave >= s.waves * 0.6;
  for (const t of s.towers) {
    if (t.level >= TOP_LEVEL) continue;
    if (t.level === BRANCH_LEVEL) { if (!late || mayWake(s, b.slot, t) !== 'ok') continue; const c = priceOf(s, b.slot, t.type, TOP_LEVEL, t.branch), w = WORTH[t.type], v = (t.branch === 'b' ? w[6] - w[4] : w[5] - w[3]) / c; if (v > wv && s.gold >= (K < 0.9 ? c : (c * 2) / 3)) { wv = v; wake = t; wc = c; } }   // one, and the one that gives most for the coins
    else if (t.level < BRANCH_LEVEL - 1) consider(t.plot, t.type, (t.level + 1) as TowerLevel, '', priceOf(s, b.slot, t.type, (t.level + 1) as TowerLevel, ''), true); else for (const br of ['a', 'b'] as const) consider(t.plot, t.type, BRANCH_LEVEL, br, priceOf(s, b.slot, t.type, BRANCH_LEVEL, br), true);
  }
  b.def.plots.forEach((p, i) => { if (s.towers.some((t) => t.plot === i) || (b.only && !b.only.has(i))) return; const part = s.plots[i].poured; for (const t of hand) { const P = TOWERS[t].plot; if (P === 'both' || P === p.kind) consider(i, t, 1, '', Math.max(5, priceOf(s, b.slot, t, 1, '') - part), false); } });
  if (wake) consider(wake.plot, wake.type, TOP_LEVEL, wake.branch, wc, true);
  // the Lamp: worth more the more it has been through, and the more towers there are to do the rest
  const st = LAMP_STEPS[s.lamp.level]; if (st && (K > 0.8 || s.lampHp < s.lampMaxHp * 0.8)) { const c = Math.max(5, lampCost(s) - s.lamp.poured), hurt = 1 - s.lampHp / s.lampMaxHp, over = Math.min(1, s.wave / Math.min(12, s.waves)); const gain = [40, 74, 130][s.lamp.level] * (0.35 + 1.5 * hurt + 0.75 * over) * (sum > c * 2.2 ? 1 : 0.2); const v = (gain / c) * Math.pow(gain, 0.15) / (1 + (Math.max(0, c - s.gold) / income) * 0.8) * (b.lampBias) * (1 + (1 - K) * r.range(-0.85, 0.4)); if (v > bv) best = { plot: -1, tower: 'watch', branch: '', cost: c, up: true, to: 0, level: s.lamp.level }; }
  return best;
}
