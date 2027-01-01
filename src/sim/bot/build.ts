/** What a stand-in player spends its coins on: one plan at a time, a tower, a level, a branch, or the Hearth. */
import { ENEMIES } from '@/content/enemies';
import { holds } from '@/content/hand';
import { LAMP_STEPS, lampCost } from '@/content/lamp';
import { priceOf, TOWERS } from '@/content/towers';
import type { Bot } from '../bot';
import type { Look } from './fight';
import { BRANCH_LEVEL, HF, TOWER_IDS, type Branch, type Command, type GameState, type TowerId, type TowerLevel } from '../types';

export interface Job { /** -1 = the Lamp */ plot: number; tower: TowerId; branch: Branch; cost: number; up: boolean; /** Lamp level when this was decided */ level?: number }
/** Rough worth of a tower at level 1..4a/4b, in "damage that matters" per second. */
const WORTH: Record<TowerId, number[]> = {
  watch: [15, 27, 43, 86, 86], thimble: [21, 38, 62, 116, 118], globe: [19, 35, 54, 98, 100], lens: [25, 43, 68, 130, 127], leyden: [27, 47, 74, 133, 127], lavender: [23, 40, 65, 112, 117],
  toybox: [25, 43, 67, 118, 112], musicbox: [12, 23, 38, 76, 77], moneybox: [16, 23, 32, 40, 46], pins: [12, 18, 28, 54, 50],
  ...Object.fromEntries((['falcon', 'roost', 'brazier', 'wind', 'titan', 'runes', 'orrery', 'moonwell', 'souls', 'portal', 'pixie', 'pylon', 'hex', 'mortar'] as const).map((t) => [t, [15, 27, 43, 86, 86]])) as Record<Exclude<TowerId, 'watch' | 'thimble' | 'globe' | 'lens' | 'leyden' | 'lavender' | 'toybox' | 'musicbox' | 'moneybox' | 'pins'>, number[]>,   // stand-ins: the Ballista's
};
/** These help others do damage: they want somebody beside them who does. */
const HELPS = new Set<TowerId>(['globe', 'toybox', 'musicbox', 'pins']);
/** What works on thick shells. */
const PIERCING = new Set(['thimble', 'lens', 'leyden', 'lavender', 'watcha', 'thimblea', 'thimbleb', 'lensa', 'lensb', 'leydena', 'lavendera', 'lavenderb', 'toyboxa']);
/** What it does about its plan right now: walk there, and let the coins run. null = nothing, and it may fight. */
export function spend(b: Bot, s: GameState, L: Look, chewed: boolean, out: Command[]): { goal: { x: number; z: number } | null; pour: boolean } {
  const h = s.heroes[b.slot], K = b.skill, wave = s.phase === 'wave', { lead, lv, nearest } = L; let goal: { x: number; z: number } | null = null, pour = false;
  const calm = !wave || (nearest > 7 && lv > 26 && !chewed); if (!b.job || b.jobT <= 0) { b.job = plan(b, s); b.jobT = 6; } b.jobT -= K.react;
  const job = b.job; if (job) {
    const onLamp = job.plot < 0, p = onLamp ? b.nav.snap(b.def.lamp.x, b.def.lamp.z) : b.def.plots[job.plot], d = Math.hypot(p.x - h.x, p.z - h.z), q = s.plots[job.plot]; const need = job.cost - ((onLamp ? s.lamp.poured : q?.poured) ?? 0); const rich = s.gold >= need || (!wave && s.gold > 12 && s.buildT < 6);
    if (rich && (calm || (d < 5 && nearest > 3 && !(chewed && lead && Math.hypot(lead.x - h.x, lead.z - h.z) > h.range)))) { if (onLamp) { if (h.nearLamp) { goal = null; pour = true; } else goal = p; if (s.lamp.level !== job.level) b.job = null; } else if (d > 2.2) goal = p; else { goal = null; if (h.nearPlot === job.plot) { if (q.want !== job.tower || (job.branch && q.branch !== job.branch)) out.push({ t: 'select', plot: job.plot, tower: job.tower, branch: job.branch || undefined }); pour = true; } else goal = p; const done = s.towers.find((t) => t.plot === job.plot); if (done && (!job.up || done.level >= BRANCH_LEVEL)) b.job = null; if (h.flags & HF.POURING && q.poured >= q.cost - 1) b.jobT = 0; } }
  }
  if (pour && b.input.pour && !(h.flags & HF.POURING) && s.gold > 0) { pour = false; b.job = null; }   // finished: let go of the button
  return { goal, pour };
}
function plan(b: Bot, s: GameState): Job | null {
  const K = b.skill.build, r = b.r; const hand = TOWER_IDS.filter((t) => holds(s.heroes[b.slot].hand, t)); let best: Job | null = null, bv = 0; const has = (t: TowerId): number => s.towers.reduce((n, q) => n + (q.type === t ? 1 : 0), 0); let air = 0, all = 0; for (const g of s.nextWave) { const c = ENEMIES[g.enemy].cost * g.count; all += c; if (ENEMIES[g.enemy].alt > 0) air += c; } let hard = 0; for (const g of s.nextWave) if (ENEMIES[g.enemy].armour >= 5) hard += ENEMIES[g.enemy].cost * g.count; const airShare = all ? air / all : 0, hardShare = all ? hard / all : 0; let aa = 0, sum = 1, deal = 25, help = 0; for (const t of s.towers) { sum += t.invested; if (HELPS.has(t.type)) help += t.invested; else if (t.type !== 'moneybox') deal += t.invested; if (TOWERS[t.type].air) aa += t.invested; } const needAir = Math.max(0, airShare * 1.1 + 0.25 - aa / sum); const left = Math.max(1, (s.waves > 900 ? s.wave + 10 : s.waves) - s.wave + 1); const income = 60 + s.wave * 16;
  const consider = (plot: number, tower: TowerId, level: number, branch: Branch, cost: number, up: boolean): void => {
    const w = WORTH[tower], i = level === BRANCH_LEVEL ? (branch === 'b' ? 4 : 3) : level - 1; let gain = w[i] - (level > 1 ? w[level - 2] : 0); const cov = b.cover[plot] / 14; if (tower === 'moneybox') gain *= left < 4 ? 0 : (0.25 * left) / (1 + has('moneybox') * 1.2); else if (tower === 'pins') gain *= Math.min(1, deal / (help + cost)); else if (tower === 'musicbox') { let near = 0; for (const t of s.towers) if (t.plot !== plot && (t.x - b.def.plots[plot].x) ** 2 + (t.z - b.def.plots[plot].z) ** 2 < 60) near += t.level; gain *= near * 0.22; } else gain *= cov * (HELPS.has(tower) ? Math.min(1, (1.1 * deal) / (help + cost)) : 1);
    if (!up) gain *= 1 / (1 + 0.45 * has(tower)); if (TOWERS[tower].air) gain *= 1 + needAir * 1.6 * K; if (PIERCING.has(tower + (level === BRANCH_LEVEL ? branch : ''))) gain *= 1 + hardShare * 1.2 * K; gain *= b.bias[tower] ?? 1; if (tower === b.single && !up) gain *= has(tower) ? 0 : s.towers.length ? 12 : 1; if (gain <= 0) return;
    const wait = Math.max(0, cost - s.gold) / income; let v = (gain / cost) * Math.pow(gain, 0.15) / (1 + wait * 0.8); v *= 1 + (1 - K) * r.range(-0.85, 0.85) + K * r.range(-0.06, 0.06); if (v > bv) { bv = v; best = { plot, tower, branch, cost, up }; }
  };
  for (const t of s.towers) { if (t.level >= BRANCH_LEVEL) continue; if (t.level < BRANCH_LEVEL - 1) consider(t.plot, t.type, t.level + 1, '', priceOf(s, b.slot, t.type, (t.level + 1) as TowerLevel, ''), true); else for (const br of ['a', 'b'] as const) consider(t.plot, t.type, BRANCH_LEVEL, br, priceOf(s, b.slot, t.type, BRANCH_LEVEL, br), true); }
  b.def.plots.forEach((p, i) => { if (s.towers.some((t) => t.plot === i) || (b.only && !b.only.has(i))) return; const part = s.plots[i].poured; for (const t of hand) if ((TOWERS[t].plot === 'path') === (p.kind === 'path')) consider(i, t, 1, '', Math.max(5, priceOf(s, b.slot, t, 1, '') - part), false); });
  // the Lamp: worth more the more it has been through, and the more towers there are to do the rest
  const st = LAMP_STEPS[s.lamp.level]; if (st && (K > 0.8 || s.lampHp < s.lampMaxHp * 0.8)) { const cost = Math.max(5, lampCost(s) - s.lamp.poured), hurt = 1 - s.lampHp / s.lampMaxHp, late = Math.min(1, s.wave / Math.min(12, s.waves)); const gain = [40, 74, 130][s.lamp.level] * (0.35 + 1.5 * hurt + 0.75 * late) * (sum > cost * 2.2 ? 1 : 0.2); const v = (gain / cost) * Math.pow(gain, 0.15) / (1 + (Math.max(0, cost - s.gold) / income) * 0.8) * (b.lampBias) * (1 + (1 - K) * r.range(-0.85, 0.4)); if (v > bv) best = { plot: -1, tower: 'watch', branch: '', cost, up: true, level: s.lamp.level }; }
  return best;
}
