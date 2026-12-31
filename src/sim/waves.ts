/** Wave composer. Pure: same arguments → same waves. Each wave has a character you can read at a glance. */
import { DIFFICULTIES } from '@/content/difficulty';
import { ENEMIES, isBoss, isFlyer, type EnemyTag } from '@/content/enemies';
import { NO_MODS, type MutatorMods } from '@/content/mutators';
import { company } from '@/content/rules';
import { hashStr, Rng } from '@/core/rng';
import type { Roster, WaveGroup } from '@/levels/types';
import type { Difficulty, EnemyId } from './types';

export type WaveTheme = 'mixed' | 'rush' | 'column' | 'armour' | 'air' | 'hunt' | 'siege' | 'debut' | 'miniboss' | 'boss';
export interface WavePlan { groups: WaveGroup[]; theme: WaveTheme; boss: EnemyId | null; /** health multiplier of ordinary pests */ hp: number; /** what each pays, 1 = as listed: a diorama with more pests than its share pays less for each */ pay: number }
export interface ComposeOpts { paths?: number; airPaths?: number; mods?: MutatorMods; /** this diorama's own health factor (content/rosters.ts) */ tune?: number }

/** Tuning. `budget` is measured in beetles. */
/** Beyond this a diorama's `tune` is met with more pests instead of tougher ones: nobody likes sponges. */
export const TUNE_HP = 1.5;
export const WAVE = { budget: 9, growth: 1.185, hp1: 0.15, hp2: 0.034, threatCount: 0.03, threatHp: 0.07, /** health of all pests: tin soldiers no longer close the road, and the rest of the table had leaned on that */ ease: 0.94, shell: 0.08, lateCount: 1.045, lateHp: 1.13, span: 11, spanPer: 1.75, spanMax: 34 };
const THEME_SIZE: Record<WaveTheme, number> = { mixed: 1, rush: 0.95, column: 1.05, armour: 1.05, air: 0.9, hunt: 0.95, siege: 1, debut: 0.85, miniboss: 0.72, boss: 0.5 };

/** Armour of a pest in wave w, as a multiple of what its card says: shells grow with everything else, or by the last waves nobody would notice them. */
export const shellAt = (w: number, waveCount: number): number => 1 + WAVE.shell * (Math.min(w, waveCount + 10) - 1) * (12 / Math.max(6, waveCount));
export function hpScale(w: number, threat: number, d: Difficulty, players: number, waveCount: number, mods: MutatorMods = NO_MODS): number {
  const k = Math.min(w, waveCount) - 1, late = Math.max(0, w - waveCount); const s = 12 / Math.max(6, waveCount);
  return (1 + WAVE.hp1 * k * s + WAVE.hp2 * k * k * s * s) * Math.pow(WAVE.lateHp, late) * (1 + WAVE.threatHp * (threat - 1)) * WAVE.ease * DIFFICULTIES[d].hp * company(players).hp * mods.hp;
}
const countScale = (w: number, threat: number, d: Difficulty, players: number, waveCount: number, mods: MutatorMods): number => {
  const k = Math.min(w, waveCount) - 1, late = Math.max(0, w - waveCount), s = 11 / Math.max(5, waveCount - 1);
  return Math.pow(WAVE.growth, k * s) * Math.pow(WAVE.lateCount, late) * (1 + WAVE.threatCount * (threat - 1)) * DIFFICULTIES[d].count * company(players).count * mods.count;
};

/** A team of three or more on a diorama with a single road (the cove): no second gate can open and everybody stands at the same one, and the board is full already, so the pests are sturdier. */
const ONE_ROAD = 1.18;
export function composeWave(roster: Roster, w: number, waveCount: number, difficulty: Difficulty, players: number, seed: number, o: ComposeOpts = {}): WavePlan {
  const mods = o.mods ?? NO_MODS, team = company(players), nP = Math.max(1, o.paths ?? 1), nA = Math.max(1, o.airPaths ?? 1);
  const r = new Rng(hashStr(`${seed}:${w}`)); const D = DIFFICULTIES[difficulty];
  const cyc = ((w - 1) % waveCount) + 1, lap = Math.floor((w - 1) / waveCount);   // endless laps through the roster
  const isFinal = cyc === waveCount, mini = roster.miniboss && cyc === roster.miniboss.wave;
  const avail = roster.intro.filter((i) => lap > 0 || i.wave <= w); if (!avail.length) avail.push({ enemy: 'beetle', wave: 1, weight: 1 });
  const has = (...t: EnemyTag[]): typeof avail => avail.filter((i) => ENEMIES[i.enemy].tags.some((x) => t.includes(x)));
  const pickW = (l: typeof avail): EnemyId => { let sum = 0; for (const i of l) sum += Math.max(0.05, i.weight); let k = r.next() * sum; for (const i of l) { k -= Math.max(0.05, i.weight); if (k <= 0) return i.enemy; } return l[l.length - 1].enemy; };
  const debut = lap === 0 ? avail.filter((i) => i.wave === w) : [];
  const theme: WaveTheme = isFinal ? 'boss' : mini ? 'miniboss' : debut.length && w > 1 ? 'debut' : themeFor(roster, w, waveCount, seed, avail.map((i) => i.enemy));
  const crowd = Math.max(1, (o.tune ?? 1) / TUNE_HP); let budget = crowd * WAVE.budget * countScale(w, roster.threat, difficulty, players, waveCount, mods) * THEME_SIZE[theme] * r.range(0.94, 1.06);
  if (w > 1 && !isFinal && roster.miniboss && ((w - 2) % waveCount) + 1 === roster.miniboss.wave) budget *= 0.85;   // a breather after the big one
  const span = Math.min(WAVE.spanMax, WAVE.span + WAVE.spanPer * Math.min(w, 14)); const groups: WaveGroup[] = [];
  const routes = w === 1 ? 1 : w < 4 ? Math.min(2, nP) : nP;
  // every wave has a main road that takes about half of it, and the next wave has another: something to look at the preview for, and no corner of a diorama that never sees a pest
  const first = (hashStr(`${seed}:roads`) + w) % nP, TURN = [0, 1, 0, 2, 0, 1, 0, 2];
  const road = (k: number): number => (first + (TURN[k % 8] % routes)) % nP, sky = (k: number): number => (first + k) % nA;
  const eliteOdds = w < 3 ? 0 : Math.min(0.6, (D.elite + mods.elite) * (0.6 + w * 0.07));
  /** `share` of the budget as one group */
  const add = (enemy: EnemyId, share: number, at: number, every: number, k: number, min = 1): void => {
    const d = ENEMIES[enemy]; /** a stag beetle is an event by itself: never two at a time just because small pests come in pairs */ const n = d.cost >= 8 && theme === 'debut' ? 1 : Math.max(d.cost >= 8 ? 1 : min, Math.round((budget * share) / d.cost)); const g: WaveGroup = { enemy, count: Math.min(n, 60), every: Math.max(0.16, Math.min(every, (span * 1.1) / Math.max(1, n))), at, path: d.alt > 0 ? sky(k) : road(k) };
    if (!d.boss && !d.tags.includes('minion') && r.chance(eliteOdds) && !(d.cost >= 8 && theme === 'debut')) g.elite = 1 + (w > 9 && r.chance(0.4) ? 1 : 0); groups.push(g);
    // a team gets half of every larger group through the next gate at the same moment: nobody can hold both alone
    const gates = d.alt > 0 ? nA : nP; if (team.split && w > 1 && gates > 1 && g.count > 3) { const n2 = g.count >> 1; g.count -= n2; g.every = Math.max(0.16, Math.min(every, (span * 1.1) / g.count)); groups.push({ enemy, count: n2, every: g.every, at, path: (g.path + 1) % gates }); }
  };
  const ground = avail.filter((i) => !isFlyer(i.enemy)), base = has('base').filter((i) => !isFlyer(i.enemy)); const fill = base.length ? base : ground.length ? ground : avail;
  const beats = Math.min(5, 2 + Math.floor(w / 3)), beat = span / beats;
  const escort = (share: number, from: number, n: number): void => { for (let i = 0; i < n; i++) { const e = pickW(i % 2 ? avail : fill); add(e, share / n, from + i * beat, ENEMIES[e].cost < 0.8 ? 0.35 : 0.9, i); } };
  switch (theme) {
    case 'mixed': for (let i = 0; i < beats; i++) { const e = pickW(i % 2 ? avail : fill); add(e, 0.62 / beats, i * beat, 1.0, i); if (i % 2 === 0 || w > 5) { const f = pickW(avail); add(f, 0.38 / Math.ceil(beats / (w > 5 ? 1 : 2)), i * beat + 2.2, 0.8, i + 1); } } break;
    case 'rush': { const l = has('fast', 'swarm'); const e = pickW(l); for (let i = 0; i < beats; i++) add(i % 2 && l.length > 1 ? pickW(l) : e, 0.85 / beats, i * beat, 0.24, i, 3); add(pickW(fill), 0.15, beat, 1.2, 1); break; }
    case 'column': add('ant', 0.5, 0, 0.38, 0, 6); add('ant', 0.24, span * 0.45, 0.38, 1, 4); escort(0.26, beat, 2); break;
    case 'armour': { const l = has('armour', 'tank'); add(pickW(l), 0.4, 0, 1.5, 0); add(pickW(fill), 0.25, beat * 0.8, 0.8, 0); add(pickW(l), 0.25, span * 0.55, 1.5, 1); const s = has('support'); add(s.length ? pickW(s) : pickW(fill), 0.1, 2, 2, 0); break; }
    case 'air': { const l = has('air'); for (let i = 0; i < beats; i++) add(pickW(l), 0.65 / beats, i * beat, 0.5, i, 2); escort(0.35, 1.5, 2); break; }
    case 'hunt': { const l = has('hunter'); for (let i = 0; i < beats; i++) add(pickW(l), 0.48 / beats, i * beat + 1, 0.7, i); escort(0.52, 0, Math.max(2, beats - 1)); break; }
    case 'siege': { const l = has('siege', 'support'); add(pickW(l), 0.3, 1.5, 1.8, 0); add(pickW(l), 0.2, span * 0.5, 1.8, 1); escort(0.5, 0, Math.max(2, beats - 1)); break; }
    case 'debut': { const e = debut[r.int(0, debut.length - 1)].enemy; add(e, 0.3, 0, ENEMIES[e].cost < 0.8 ? 0.35 : 1.3, 0, 2); for (const x of debut) if (x.enemy !== e) add(x.enemy, 0.3, beat, 1, 1); add(e, 0.25, span * 0.55, ENEMIES[e].cost < 0.8 ? 0.3 : 1, 1, 2); escort(debut.length > 1 ? 0.2 : 0.45, beat * 0.7, 2); break; }
    case 'miniboss': { const m = roster.miniboss, /** walks so slowly that it would be left alone on the road at the end: it opens the wave, and the rest of its company comes later */ slow = !ENEMIES[m.enemy].boss && ENEMIES[m.enemy].speed < 1.5; escort(0.5, 0, 2); big(m.enemy, m.count ?? 1, slow ? 0.5 : 5, 0.44); for (const x of m.with ?? []) big(x.enemy, x.count, 9, 0.44); if (slow) escort(0.5, span * 0.9, beats + 1); else escort(0.5, beat, Math.max(2, beats - 1)); break; }
    case 'boss': { const m = roster.boss; escort(0.35, 0, 2); big(m.enemy, m.count ?? 1, 7, 0.78); for (const x of m.with ?? []) big(x.enemy, x.count, 16, 0.55); escort(0.65, beat, beats + 1); break; }
  }
  function big(enemy: EnemyId, count: number, at: number, asMini: number): void {
    const n = isBoss(enemy) ? count + (lap > 1 ? 1 : 0) : Math.round(count * (1 + 0.35 * (players - 1)));
    const hp = isBoss(enemy) ? asMini * Math.pow(n, -0.35) * (team.boss / team.hp) * Math.pow(1.25, lap) * crowd / bossDiscount(w, waveCount) : ENEMIES[enemy].cost >= 8 ? 0.62 : 1;
    for (let i = 0; i < n; i++) groups.push({ enemy, count: 1, every: 1, at: at + i * (isBoss(enemy) ? 11 : 2.6), path: isFlyer(enemy) ? sky(i) : road(i), hp, elite: isBoss(enemy) ? 0 : i === 0 ? 1 : 0 });
  }
  if (mods.moths > 0) { const n = Math.max(2, Math.round((budget * mods.moths) / ENEMIES.moth.cost)); groups.push({ enemy: 'moth', count: n, every: 0.6, at: span * 0.3, path: sky(1) }); }
  if (mods.thieves > 0 && w > 1) { const n = Math.max(1, Math.round((budget * mods.thieves) / ENEMIES.earwig.cost)); groups.push({ enemy: 'earwig', count: n, every: 1.6, at: span * 0.35, path: road(1) }); }
  if (team.thieves > 0 && roster.threat > 3 && w >= Math.max(3, roster.intro.find((i) => i.enemy === 'earwig')?.wave ?? 3)) groups.push({ enemy: 'earwig', count: team.thieves, every: 2.4, at: span * 0.4, path: road(1) });
  if (difficulty === 'calm' && w === 1) for (const g of groups) g.every *= 1.4;
  // the slow ones set out first, so that nobody waits for a lone straggler at the end
  for (const g of groups) if (!isBoss(g.enemy)) g.at *= Math.max(0.35, Math.min(1, ENEMIES[g.enemy].speed / 2.3));
  // the third wave always has a fine specimen in it: worth a detour
  if (w === 3 && !groups.some((g) => g.elite)) { const g = groups.filter((q) => ENEMIES[q.enemy].cost >= 0.9 && !isFlyer(q.enemy))[0]; if (g) g.elite = 1; }
  groups.sort((a, b) => a.at - b.at);
  return { groups, theme, boss: theme === 'boss' ? roster.boss.enemy : theme === 'miniboss' ? roster.miniboss.enemy : null, hp: hpScale(w, roster.threat, difficulty, players, waveCount, mods) * (o.tune ?? 1) / crowd * (team.split && nP < 2 ? ONE_ROAD : 1), pay: team.pay / crowd };
}
/** Boss health in the tables is meant for the fight itself, so most of the ordinary per-wave growth is taken back out. */
const bossDiscount = (w: number, waveCount: number): number => { const k = Math.min(w, waveCount) - 1, s = 12 / Math.max(6, waveCount); return 1 + WAVE.hp1 * k * s + WAVE.hp2 * k * k * s * s; };

/** Themes are planned for the whole run so that none repeats back to back. */
function themeFor(roster: Roster, w: number, waveCount: number, seed: number, avail: EnemyId[]): WaveTheme {
  let last: WaveTheme = 'boss', cur: WaveTheme = 'mixed';
  for (let i = 1; i <= w; i++) {
    const r = new Rng(hashStr(`${seed}:theme:${i}`)); const a = i === w ? avail : roster.intro.filter((q) => i > waveCount || q.wave <= i).map((q) => q.enemy);
    const n = (t: EnemyTag): number => a.reduce((s, e) => s + (ENEMIES[e].tags.includes(t) ? 1 : 0), 0);
    const c: [WaveTheme, number][] = [['mixed', i < 3 ? 4 : 1.4], ['rush', n('swarm') + n('fast') ? 1.3 : 0], ['column', a.includes('ant') ? 1.2 : 0], ['armour', n('armour') + n('tank') ? 1.2 : 0], ['air', n('air') ? 1.2 : 0], ['hunt', n('hunter') ? 1.1 : 0], ['siege', n('siege') + n('support') ? 1.1 : 0]];
    if (i === 1) { cur = 'mixed'; last = cur; continue; }
    let sum = 0; for (const x of c) { if (x[0] === last) x[1] = 0; sum += x[1]; } let k = r.next() * sum; cur = 'mixed'; for (const x of c) { k -= x[1]; if (k <= 0 && x[1] > 0) { cur = x[0]; break; } } last = cur;
  }
  return cur;
}
/** All waves of a run. */
export function composeWaves(roster: Roster, waveCount: number, difficulty: Difficulty, players: number, seed: number, o: ComposeOpts = {}): WaveGroup[][] {
  return Array.from({ length: waveCount }, (_, i) => composeWave(roster, i + 1, waveCount, difficulty, players, seed, o).groups);
}
/** Aggregated preview for the UI, biggest names first. */
export function previewOf(groups: readonly WaveGroup[]): { enemy: EnemyId; count: number; path: number }[] {
  const m = new Map<string, { enemy: EnemyId; count: number; path: number }>(); for (const g of groups) { const k = g.enemy + g.path; const c = m.get(k); if (c) c.count += g.count; else m.set(k, { enemy: g.enemy, count: g.count, path: g.path }); }
  return [...m.values()].sort((a, b) => ENEMIES[b.enemy].cost - ENEMIES[a.enemy].cost || a.path - b.path);
}

/** Time of day as a function of progress. Wave 1 is morning, the middle is noon → gold, late waves are night, the boss is deep night. 1 = dawn (victory). */
export function dayAt(wave: number, waves: number, p: number, start = 0): number {
  if (wave <= waves) { const u = Math.min(1, (wave - 1 + p) / waves); return start + (0.89 - start) * Math.pow(u, 1.04); }
  const x = (wave - waves - 1 + p) / 7; return 0.75 + 0.14 * Math.cos(x * Math.PI);   // endless: the night breathes, morning never quite comes
}
