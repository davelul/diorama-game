/** Cards: when they are laid out, which ones, and what happens when somebody takes one. */
import { CHARM_IDS, CHARMS, charmFits, EVO_ROUND, rarityOdds } from '@/content/charms';
import { LAMP_STEPS } from '@/content/lamp';
import { RULES } from '@/content/rules';
import { memory } from './memory';
import { heroMods, teamMods } from './mods';
import { deny, plotCosts, reprice } from './plots';
import { refresh, restat } from './towers';
import type { Hero } from './types';
import { TICK, type HeroX, type World } from './world';

/** How many drafts there have been, how many wait for the next calm, and whether everybody who came late has caught up in this one. */
const mem = memory(() => ({ rounds: 0, waiting: 0, caughtUp: false }));
const here = (w: World): HeroX[] => w.heroes.filter((x) => x.h.state !== 'gone');

// ---------- what the team has in common ----------
/** Everything that follows from who is here and what they carry: after a card, a star, somebody coming or going. */
export function reteam(w: World): void { w.team = teamMods(here(w).map((x) => ({ charms: x.h.charms, perks: x.perks }))); reprice(w); for (const t of w.towers) if (t.t.type === 'pins') refresh(w, t); else restat(w, t); }

// ---------- when ----------
/** One more draft as soon as it is calm. */
export function owe(w: World): void { mem(w).waiting++; }
/** A calm begins: whoever is behind may catch up again. */
export function newCalm(w: World): void { mem(w).caughtUp = false; }
/** In the calm, every tick while nobody is choosing: lays out what is due. true = cards are on the table now. */
export function due(w: World): boolean { const M = mem(w); if (M.waiting > 0) { M.waiting--; openDraft(w); return true; } if (!M.caughtUp) { M.caughtUp = true; if (catchUp(w)) return true; } return false; }
export function openDraft(w: World): void {
  const s = w.state, M = mem(w); if (s.draft) { M.waiting++; return; } M.rounds++;
  s.draft = { round: M.rounds, options: s.heroes.map((h) => (h.state === 'gone' ? [] : deal(w, w.heroes[h.id]))), picked: s.heroes.map((h) => (h.state === 'gone' ? '' : null)), t: here(w).length > 1 ? RULES.draftTime : -1, price: w.heroes.map(rerollPrice), more: s.heroes.map(() => 0), chest: false }; w.emit({ e: 'draft', round: M.rounds });
}
/** Whoever came late (or was away) gets the picks the others have had, all but one: one more in every calm, until they have caught up. Follows from the state alone, so it survives a change of host. */
export function catchUp(w: World): boolean {
  const s = w.state, M = mem(w), behind = (h: Hero): boolean => h.state !== 'gone' && h.charms.length < M.rounds - 1; if (!s.heroes.some(behind)) return false; const options = s.heroes.map((h) => (behind(h) ? deal(w, w.heroes[h.id]) : [])); if (!options.some((o) => o.length)) return false;
  s.draft = { round: 100 + s.heroes.reduce((n, h) => n + h.charms.length, 0), options, picked: options.map((o) => (o.length ? null : '')), t: RULES.draftTime, price: w.heroes.map(rerollPrice), more: options.map(() => 0), chest: false }; w.emit({ e: 'draft', round: s.draft.round }); return true;
}
/** A seat is taken while cards are on the table. The only thing that lengthens these lists. */
export function join(w: World, _slot: number): void { const d = w.state.draft; if (!d) return; d.options.push([]); d.picked.push(''); d.price.push(-1); d.more.push(0); }
/** … and somebody gets up from it. */
export function leaveDraft(w: World, slot: number): void { const d = w.state.draft; if (d && d.picked[slot] === null) d.picked[slot] = ''; }
/** The chest of a boss lies open (growth.md 3.5). */
export function chest(_w: World): void { /* growth.md 3.5 */ }

// ---------- which ----------
/** Which draft this is for one figure: the first ones are plainer. */
const roundFor = (w: World, h: Hero): number => Math.min(mem(w).rounds, h.charms.length + 1);
const rerollPrice = (x: HeroX): number => { const k = x.h.rerolls - x.m.freeRerolls; return k < 0 ? 0 : RULES.rerollCost + RULES.rerollStep * k; };
export function deal(w: World, x: HeroX, avoid: readonly string[] = []): string[] {
  const s = w.state, r = w.rng, round = roundFor(w, x.h), odds = rarityOdds(round, x.m.luck), out: string[] = [], slot = x.h.id; const ok = (id: string): boolean => !out.includes(id) && !CHARMS[id].not?.some((n) => out.includes(n) && !CHARMS[id].evo) && charmFits(id, s, slot);
  const draw = (pool: string[]): string => { let sum = 0; const wt = pool.map((id) => { const c = CHARMS[id]; const synergy = x.h.charms.some((o) => CHARMS[o]?.tags.some((t) => t !== 'bow' && c.tags.includes(t))) ? 1.35 : 1; const v = (c.bias?.[x.h.hero] ?? 1) * synergy * (c.kind === 'partner' ? 1.6 : 1); sum += v; return v; }); let q = r.next() * sum, k = 0; while (k < pool.length - 1 && (q -= wt[k]) > 0) k++; return pool[k]; };
  // one card is a new form of an ability, when its turn has come
  for (const k of ['q', 'r'] as const) if (!out.length && round >= EVO_ROUND[k]) { const l = CHARM_IDS.filter((id) => CHARMS[id].evo === k && ok(id)); if (l.length) { const f = l.filter((id) => !avoid.includes(id)); out.push(draw(f.length ? f : l)); } }
  while (out.length < x.m.options) {
    const rar = r.next(); let want = rar < odds[2] ? 2 : rar < odds[2] + odds[1] ? 1 : 0, pool: string[] = []; const all = CHARM_IDS.filter((id) => !CHARMS[id].evo && ok(id)); for (let k = 0; k < 4 && !pool.length; k++) { pool = all.filter((id) => CHARMS[id].rarity === want && !avoid.includes(id)); if (!pool.length) want = (want + 2) % 3; } if (!pool.length) pool = all; if (!pool.length) break; out.push(draw(pool));
  }
  for (let i = out.length - 1; i > 0; i--) { const j = r.int(0, i); [out[i], out[j]] = [out[j], out[i]]; } return out;
}

// ---------- at the table ----------
export function draftTick(w: World): void { const d = w.state.draft!; if (d.t > 0) d.t = Math.max(0, d.t - TICK); if (d.t === 0) for (let i = 0; i < d.picked.length; i++) if (d.picked[i] === null) pick(w, i, d.options[i][0] ?? ''); if (d.picked.every((p) => p !== null)) w.state.draft = null; }
export function pick(w: World, slot: number, id: string): void { const d = w.state.draft, x = w.heroes[slot]; if (!d || !x || d.picked[slot] !== null) return; if (id && !d.options[slot].includes(id)) return; d.picked[slot] = id; if (id) give(w, x, id); }
/** A card in somebody's hand, from the table or from nowhere. */
export function give(w: World, x: HeroX, id: string): void {
  const h = x.h; h.charms.push(id); x.m = heroMods(h.hero, h.charms, x.perks); if (id === 'advance') w.bank(CHARMS.advance.v.gold, h.x, h.z, 'bigcoin', h.id); reteam(w); const st = LAMP_STEPS[w.state.lamp.level - 1]; if (st) w.state.lamp.r = st.r * w.team.lampLight; plotCosts(w); w.emit({ e: 'charm', by: h.id, id });
}
export function reroll(w: World, slot: number): void { const s = w.state, d = s.draft, x = w.heroes[slot]; if (!d || !x || d.picked[slot] !== null) return; const p = d.price[slot]; if (p < 0 || s.gold < p) { deny(w, x, 'gold'); return; } s.gold -= p; s.stats.spent += p; x.h.rerolls++; const old = d.options[slot]; d.options[slot] = deal(w, x, old); d.price[slot] = rerollPrice(x); if (d.t >= 0) d.t = Math.max(d.t, 15); }
/** Stars owl3, owl5 and owl6: keep one card for next time, take two, take coins instead. Nobody has them yet. */
export function keep(_w: World, _slot: number, _id: string): void { /* growth.md 5 */ }
export function twice(_w: World, _slot: number): void { /* growth.md 5 */ }
export function pass(_w: World, _slot: number): void { /* growth.md 5 */ }

// ---------- a change of host ----------
export const remember = (w: World): { rounds: number; drafts: number } => { const M = mem(w); return { rounds: M.rounds, drafts: M.waiting }; };
export function recall(w: World, m: { rounds: number; drafts: number }): void { const M = mem(w); M.rounds = m.rounds; M.waiting = m.drafts; }
