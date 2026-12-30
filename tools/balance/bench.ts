/** Balance bench. Launch through tools/balance.mjs (see the usage there). */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import { CABINET } from '@/content/progress';
import { HEROES } from '@/content/heroes';
import { CAMPAIGN } from '@/content/rosters';
import { PERKS, PERK_IDS } from '@/content/workbench';
import { TOWERS, towersAfter } from '@/content/towers';
import { CHARM_IDS, CHARMS } from '@/content/charms';
import { Bot, COMPETENT, MEDIOCRE, PASSIVE } from '@/sim/bot';
import { Nav } from '@/sim/nav';
import { Sim } from '@/sim/sim';
import type { Difficulty, GameMode, HeroId, LevelId, TowerId } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { standIn } from './layouts';
import { lint } from './lint';
import { rangeReport } from './range';

interface Job { level: number; diff: Difficulty; bot: 'competent' | 'mediocre' | 'passive'; /** charm or perk under test: held from the first draft on */ give?: string; lamp?: number; seed: number; hero: HeroId; players: number; mode: GameMode; perks: string[]; towers: TowerId[]; fav: Partial<Record<TowerId, number>>; def?: string; mutators: string[]; early: boolean; tune?: number }
interface Res { job: Job; won: boolean; wave: number; lamp: number; stars: number; time: number; earned: number; hero: number; tower: number; freed: number; stolen: number; lampLv: number; low: number; byTower: Record<string, { dmg: number; gold: number; n: number }>; waves: { w: number; dur: number; gold: number; lamp: number; tdmg: number; hdmg: number; size: number }[]; peak: number; ms: number; charms: string[]; lampBy: Record<string, number> }

const defs = new Map<string, LevelDef>(); const navs = new Map<string, Nav>();
async function getDef(j: Job): Promise<LevelDef> { const id = CABINET[j.level - 1] as Exclude<LevelId, 'testbed'>, k = j.def ?? id; let d = defs.get(k); if (!d) { d = j.def ? ((await import(pathToFileURL(j.def).href)) as { def: LevelDef }).def : standIn(id, j.level); defs.set(k, d); } return d; }
async function run(j: Job): Promise<Res> {
  const def = await getDef(j); const nk = j.def ?? def.id; let nav = navs.get(nk); if (!nav) navs.set(nk, (nav = new Nav(def)));
  if (j.tune) CAMPAIGN[CABINET[j.level - 1] as Exclude<LevelId, 'testbed'>].tune = j.tune;
  const all: HeroId[] = ['linnea', 'tinn', 'flint', 'naal']; const players = Array.from({ length: j.players }, (_, i) => ({ playerId: `p${i}`, name: `p${i}`, hero: i === 0 ? j.hero : all[(all.indexOf(j.hero) + i) % 4], color: i, perks: j.perks }));
  const sim = new Sim({ levelId: def.id, mode: j.mode, difficulty: j.diff, seed: j.seed * 1013 + j.level, mutators: j.mutators, players, unlockedTowers: j.towers }, def); const sk = j.bot === 'competent' ? { ...COMPETENT, early: j.early } : j.bot === 'passive' ? PASSIVE : MEDIOCRE;
  const bots = players.map((_, i) => { const b = new Bot(def, i, sk, j.seed * 77 + i, nav); b.bias = j.fav; b.lampBias = j.lamp ?? 1; if (j.give) b.avoid = [j.give]; return b; }); const s = sim.state;
  const by: Res['byTower'] = {}, waves: Res['waves'] = []; let low = 0; let t0 = 0, peak = 0, lastT = 0, lastH = 0; const gone = new Map<number, (typeof s.towers)[0]>(); const c0 = performance.now(); const cap = j.mode === 'endless' ? 150000 : 60000; let n = 0;
  let given = !(j.give && CHARMS[j.give]); while (n++ < cap && s.phase !== 'victory' && s.phase !== 'defeat') {
    if (!given && s.wave >= 2 && s.phase === 'build') { given = true; sim.step([], [{ slot: 0, cmd: { t: 'cheat', what: `charm:${j.give}` } }]); }
    const cmds = bots.flatMap((b, i) => b.think(s).map((cmd) => ({ slot: i, cmd }))); const ev = sim.step(bots.map((b) => b.input), cmds); if (s.enemies.length > peak) peak = s.enemies.length; if (!low && s.stats.lampDmg > 0) low = s.wave; if (n % 30 === 0) for (const t of s.towers) gone.set(t.id, t);
    for (const e of ev) { if (e.e === 'wave') t0 = s.time; if (e.e === 'waveclear') { let td = 0; for (const t of gone.values()) td += t.damage; const hd = s.heroes.reduce((a, h) => a + h.damage, 0); waves.push({ w: e.wave, dur: s.time - t0, gold: s.goldEarned, lamp: s.lampHp / s.lampMaxHp, tdmg: td - lastT, hdmg: hd - lastH, size: s.waveSize }); lastT = td; lastH = hd; } }
  }
  for (const t of gone.values()) { const k = t.type + (t.level === 4 ? '4' + t.branch : ''); const o = (by[k] ??= { dmg: 0, gold: 0, n: 0 }); o.dmg += t.damage; o.gold += t.invested; o.n++; }
  return { job: j, won: s.phase === 'victory', wave: s.wave, lamp: s.lampHp / s.lampMaxHp, stars: s.stars, time: s.time, earned: s.goldEarned, hero: s.heroes.reduce((a, h) => a + h.damage, 0), tower: [...gone.values()].reduce((a, t) => a + t.damage, 0), freed: s.stats.freed, stolen: s.stats.stolen, lampLv: s.lamp.level, low, byTower: by, waves, peak, ms: (performance.now() - c0) / n, charms: s.heroes[0].charms, lampBy: s.stats.lampBy as Record<string, number> };
}
/** What a player who gets about two stars per diorama owns by the time they reach level n. */
const ORDER = ['yew1', 'purse1', 'wick1', 'discount', 'soles', 'yew2', 'bowyer', 'reroll', 'purse2', 'warmup', 'metronome', 'lampdeal', 'longerpins', 'luck', 'tumble', 'fourth', 'wick2', 'loosen', 'earlybird', 'receipts', 'magnet'];
function autoPerks(level: number, diff: Difficulty): string[] { let stars = (level - 1) * 2.2 + (diff === 'infestation' ? 6 + level * 1.5 : 0); const out: string[] = []; for (const id of ORDER) { if (PERKS[id].cost <= stars) { out.push(id); stars -= PERKS[id].cost; } else break; } return out; }

if (!isMainThread) parentPort!.on('message', async (j: Job) => { try { parentPort!.postMessage(await run(j)); } catch (e) { console.error(e); parentPort!.postMessage(null); } });
else void main();
async function main(): Promise<void> {
  const A = process.argv.slice(2); const arg = (k: string, d = ''): string => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1] === undefined || A[i + 1].startsWith('--') ? '1' : A[i + 1]; }; const flag = (k: string): boolean => A.includes('--' + k);
  if (flag('range')) { for (const l of arg('lvl', '4,2').split(',')) rangeReport(Number(arg('gold', l === '4' ? '1800' : '700')), Number(l)); process.exit(0); }
  const lv = (p: string): number => (/^\d+$/.test(p) ? Number(p) : CABINET.indexOf(p as LevelId) + 1); const levels = arg('levels', '1-12').split(',').flatMap((p) => { const m = /^(\d+)-(\d+)$/.exec(p); return m ? Array.from({ length: +m[2] - +m[1] + 1 }, (_, i) => +m[1] + i) : [lv(p)]; }).filter((n) => n > 0);
  const diffs = arg('diff', 'proper').split(',') as Difficulty[], botsA = arg('bots', 'competent,mediocre').split(',') as Job['bot'][], seeds = Number(arg('seeds', '8')), players = Number(arg('players', '1')), heroArg = arg('heroes'), mode = arg('mode', 'campaign') as GameMode;
  const fav: Job['fav'] = {}; for (const p of arg('fav').split(',').filter(Boolean)) { const [t, v] = p.split(':'); fav[t as TowerId] = Number(v); }
  const real: Record<string, string> = flag('standin') ? {} : JSON.parse(process.env.VITRINE_DEFS ?? '{}'); const jobs: Job[] = [];
  for (const level of levels) for (const diff of diffs) for (const bot of botsA) for (let i = 1; i <= seeds; i++) {
    const stars = (level - 1) * 2.2; const pool = heroArg ? (heroArg.split(',') as HeroId[]) : (Object.keys(HEROES) as HeroId[]).filter((h) => HEROES[h].stars <= stars); let towers = flag('alltowers') ? (Object.keys(TOWERS) as TowerId[]) : towersAfter(level - 1); if (flag('only')) towers = arg('only').split(',').filter((t) => t !== 'none') as TowerId[]; if (flag('ban')) towers = towers.filter((t) => !arg('ban').split(',').includes(t));
    const pk = arg('perks', 'auto'); jobs.push({ level, diff, bot, seed: i, hero: pool[i % pool.length], players, mode, perks: pk === 'all' ? PERK_IDS : pk === 'none' ? [] : autoPerks(level, diff), towers, fav, def: real[CABINET[level - 1]], mutators: arg('mut').split(',').filter(Boolean), early: !flag('noearly') });
  }
  if (arg('lamp')) for (const j of jobs) j.lamp = Number(arg('lamp'));
  // pick value: the same runs with and without one charm or perk, at a pest health where runs are close
  if (flag('value')) {
    const what = arg('value') === '1' || arg('value') === 'charms' ? CHARM_IDS : arg('value') === 'perks' ? PERK_IDS : arg('value').split(','); const base = [...jobs]; jobs.length = 0; const tune = Number(arg('tune', '1.5')); for (const j of base) { j.tune = (CAMPAIGN[CABINET[j.level - 1] as Exclude<LevelId, 'testbed'>].tune) * tune; jobs.push(j); for (const g of what) { const c = CHARMS[g]; if (c?.heroes && !c.heroes.includes(j.hero)) continue; if (PERKS[g] && j.perks.includes(g)) continue; jobs.push(PERKS[g] ? { ...j, perks: [...j.perks.filter((q) => q !== PERKS[g].not), g] } : { ...j, give: g }); } }
  }
  if (flag('lint')) { for (const level of levels) { const j = jobs.find((q) => q.level === level); if (j?.def) console.log(lint(await getDef(j)).join('\n')); } process.exit(0); }
  const fit = flag('fit'); const grid = arg('grid', '0.6,0.75,0.93,1.15,1.42,1.76').split(',').map(Number); if (fit) { const base = [...jobs]; jobs.length = 0; for (const j of base) for (const t of grid) jobs.push({ ...j, tune: t }); }
  const res: Res[] = []; const N = Math.max(1, Math.min(Number(arg('threads', String(Math.max(1, os.cpus().length - 1)))), jobs.length)); let next = 0;
  await Promise.all(Array.from({ length: N }, () => new Promise<void>((ok) => { const w = new Worker(process.argv[1]); const go = (): void => { if (next >= jobs.length) { void w.terminate(); ok(); return; } w.postMessage(jobs[next++]); }; w.on('message', (r: Res | null) => { if (r) res.push(r); go(); }); w.on('error', (e) => { console.error(e); ok(); }); go(); })));
  const avg = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); const pc = (v: number): string => `${Math.round(v * 100)}%`.padStart(5); const f = (v: number, n = 6, d = 0): string => v.toFixed(d).padStart(n);
  if (fit) {   // logistic fit of win rate against pest health, per diorama and bot
    const targetAt = (level: number): number => Number(arg('target', '0')) || ({ 1: 0.98, 2: 0.97, 3: 0.96, 4: 0.94, 5: 0.92 }[level] ?? 0.9); /** early pests must not feel like sponges, however easy the layout */ const CAP: Record<number, number> = { 1: 1.1, 2: 1.35, 3: 1.4, 4: 1.4 }; const logit = (r: Res[]): [number, number] => { let b: [number, number] = [0, 4], bl = -1e9; for (let c = -1.2; c <= 1.2; c += 0.02) for (const a of [3, 4, 5, 6, 8, 10, 13]) { let l = -((a - 6) ** 2) * 0.01; for (const q of r) { const p = 1 / (1 + Math.exp(a * (Math.log(q.job.tune!) - c))); l += Math.log(Math.max(1e-6, q.won ? p : 1 - p)); } if (l > bl) { bl = l; b = [c, a]; } } return b; }; const P = (f: [number, number], t: number): number => 1 / (1 + Math.exp(f[1] * (Math.log(t) - f[0])));
    const out: Record<string, number> = {}; console.log(`lvl  id          target  tune   competent, mediocre there   raw: tune→win competent | mediocre`); for (const level of levels) { const id = CABINET[level - 1], target = targetAt(level); const of = (b: string): Res[] => res.filter((r) => r.job.level === level && r.job.bot === b); const at = (f: [number, number], win: number): number => Math.exp(f[0] - Math.log(win / (1 - win)) / f[1]); /** halfway between what suits the competent and what gives the mediocre an even-ish chance */ const c = logit(of('competent')), tc = at(c, target), t = Math.min(CAP[level] ?? 9, of('mediocre').length ? Math.sqrt(tc * at(logit(of('mediocre')), 0.45)) : tc); out[id] = Math.round(t * 100) / 100; const m = of('mediocre').length ? P(logit(of('mediocre')), t) : NaN; const raw = (b: string): string => grid.map((g) => { const q = of(b).filter((r) => r.job.tune === g); return q.length ? `${g}:${Math.round((100 * q.filter((r) => r.won).length) / q.length)}` : ''; }).join(' '); console.log(`${String(level).padStart(3)}${of('competent')[0]?.job.def ? '*' : ' '} ${id.padEnd(10)} ${(target * 100).toFixed(0).padStart(5)}% ${t.toFixed(2).padStart(6)}   ${(P(c, t) * 100).toFixed(0).padStart(8)}% ${(m * 100).toFixed(0).padStart(9)}%           ${raw('competent')} | ${raw('mediocre')}`); }
    if (flag('write')) fs.writeFileSync(process.env.VITRINE_FIT!, JSON.stringify(out)); process.exit(0);
  }
  if (flag('value')) {
    /** how far a run got: waves cleared plus what is left of the Lamp, 0..1 */ const score = (r: Res): number => (r.won ? 1 + 0.25 * r.lamp : (r.wave - 1) / CAMPAIGN[CABINET[r.job.level - 1] as Exclude<LevelId, 'testbed'>].waveCount); const key = (j: Job): string => `${j.level} ${j.bot} ${j.diff} ${j.seed} ${j.hero}`; const ref = new Map<string, Res>(); const pid = (j: Job): string => j.give ?? ''; const basePerks = new Map<string, number>(); for (const r of res) { const k = key(r.job); if (!pid(r.job)) { const n = basePerks.get(k); if (n === undefined || r.job.perks.length < n) { basePerks.set(k, r.job.perks.length); ref.set(k, r); } } }
    const m = new Map<string, number[][]>(); for (const r of res) { const b = ref.get(key(r.job))!; if (r === b) continue; const id = pid(r.job) || r.job.perks[r.job.perks.length - 1]; const o = m.get(id) ?? []; o.push([score(r) - score(b), +r.won - +b.won]); m.set(id, o); } const R0 = [...ref.values()]; console.log(`reference: win ${pc(avg(R0.map((r) => +r.won)))} over ${R0.length} runs

upgrade            n   progress  (+-)   win`);
    for (const [id, l] of [...m].sort((a, b) => avg(b[1].map((x) => x[0])) - avg(a[1].map((x) => x[0])))) { const v = l.map((x) => x[0]), a = avg(v), sd = Math.sqrt(avg(v.map((x) => (x - a) ** 2)) / v.length); console.log(`${id.padEnd(17)} ${f(l.length, 3)}   ${f(a * 100, 6, 1)}  ${f(sd * 100, 5, 1)}  ${f(avg(l.map((x) => x[1])) * 100, 5)}`); } process.exit(0);
  }
  console.log('lvl  id         diff        bot         win  stars  lamp  wave  minutes  gold   hero%  lampLv freed stolen first peak  ms/tick'); const tot: Record<string, number[]> = {};
  for (const level of levels) for (const diff of diffs) for (const bot of botsA) { const r = res.filter((q) => q.job.level === level && q.job.diff === diff && q.job.bot === bot); if (!r.length) continue; (tot[diff + ' ' + bot] ??= []).push(avg(r.map((q) => +q.won)));
    console.log(`${String(level).padStart(3)}${r[0].job.def ? '*' : ' '} ${CABINET[level - 1].padEnd(10)} ${diff.padEnd(11)} ${bot.padEnd(10)}${pc(avg(r.map((q) => +q.won)))} ${f(avg(r.map((q) => q.stars)), 5, 1)} ${pc(avg(r.map((q) => q.lamp)))} ${f(avg(r.map((q) => q.wave)), 5, 1)} ${f(avg(r.map((q) => q.time / 60)), 7, 1)} ${f(avg(r.map((q) => q.earned)), 6)} ${pc(avg(r.map((q) => q.hero / (q.hero + q.tower + 1))))}  ${f(avg(r.map((q) => q.lampLv)), 5, 1)} ${f(avg(r.map((q) => q.freed)), 5, 1)} ${f(avg(r.map((q) => q.stolen)), 5)} ${f(avg(r.map((q) => q.low || q.job.def ? q.low : 0)), 5, 1)} ${f(Math.max(...r.map((q) => q.peak)), 4)} ${f(avg(r.map((q) => q.ms)), 7, 3)}`); }
  for (const k in tot) console.log(`all  ${k}: ${pc(avg(tot[k]))}`);
  const byHero = new Map<string, Res[]>(); for (const r of res) { const k = r.job.hero + ' ' + r.job.bot; byHero.set(k, [...(byHero.get(k) ?? []), r]); }
  if (byHero.size > 1 && flag('hero')) { console.log('\nhero                  win   wave  hero%'); for (const [k, r] of [...byHero].sort()) console.log(`${k.padEnd(20)} ${pc(avg(r.map((q) => +q.won)))} ${f(avg(r.map((q) => q.wave)), 5, 1)} ${pc(avg(r.map((q) => q.hero / (q.hero + q.tower + 1))))}  n=${r.length}`); }
  if (flag('waves')) { console.log('\nwave  dur   size  gold(cum)  lamp  towerDmg  heroDmg  reached'); for (let w = 1; w <= 60; w++) { const a = res.flatMap((r) => r.waves.filter((q) => q.w === w)); if (!a.length) break; console.log(`${f(w, 4)} ${f(avg(a.map((q) => q.dur)), 5)} ${f(avg(a.map((q) => q.size)), 5)} ${f(avg(a.map((q) => q.gold)), 8)}   ${pc(avg(a.map((q) => q.lamp)))} ${f(avg(a.map((q) => q.tdmg)), 8)} ${f(avg(a.map((q) => q.hdmg)), 8)}   ${pc(a.length / res.length)}`); } }
  if (flag('towers')) { const m = new Map<string, { dmg: number; gold: number; n: number }>(); for (const r of res) for (const k in r.byTower) { const o = m.get(k) ?? { dmg: 0, gold: 0, n: 0 }; o.dmg += r.byTower[k].dmg; o.gold += r.byTower[k].gold; o.n += r.byTower[k].n; m.set(k, o); } console.log('\ntower        built/run   dmg share   dmg per gold'); const T = [...m.values()].reduce((a, b) => a + b.dmg, 0); for (const [k, o] of [...m].sort((a, b) => b[1].dmg - a[1].dmg)) console.log(`${k.padEnd(12)} ${f(o.n / res.length, 8, 2)}   ${pc(o.dmg / T)}  ${f(o.dmg / o.gold, 9, 1)}`); }
  if (flag('leaks')) { const m = new Map<string, number>(); for (const r of res) for (const k in r.lampBy) m.set(k, (m.get(k) ?? 0) + r.lampBy[k] / res.length); console.log('\nlamp damage per run: ' + [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')); }
  if (flag('charms')) { const m = new Map<string, [number, number]>(); for (const r of res) for (const c of new Set(r.charms)) { const o = m.get(c) ?? [0, 0]; o[0]++; o[1] += +r.won; m.set(c, o); } console.log('\ncharm              n    win when held'); for (const [k, o] of [...m].sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0])) console.log(`${k.padEnd(18)} ${f(o[0], 4)} ${pc(o[1] / o[0])}`); }
  if (flag('json')) fs.writeFileSync(arg('json'), JSON.stringify(res)); process.exit(0);
}
