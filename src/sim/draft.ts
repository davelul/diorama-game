/** Blessings: when the cards are laid out, which ones, and what happens when somebody takes one (growth.md 3). Ordinary ones in the calm after every other wave, better ones out of the chest the last boss of a wave has left behind. */
import { CHARM_IDS, CHARMS, charmFits, chestOdds, rarityOdds, TIPS } from '@/content/charms';
import { draftAfter, elementless, teamElements } from '@/content/growth';
import { LAMP_STEPS } from '@/content/lamp';
import { RULES } from '@/content/rules';
import { PARTNER_IDS } from '@/content/summary';
import { elementOf } from '@/content/towers';
import { memory } from './memory';
import { heroMods, teamMods } from './mods';
import { deny, plotCosts, reprice } from './plots';
import { refresh, restat } from './towers';
import { elCode, TOWER_IDS, type Draft } from './types';
import { TICK, type HeroX, type World } from './world';
import { reckon } from './xp';

/** Seconds between the lid flying up and the cards. */
const LID = 0.5;
/** How many drafts there have been; how many wait for the calm, ordinary ones and chests; for which wave the ordinary one has been given; the chest: how long its lid is still on its way (-1 = shut) and where it stands; whether everybody who came late has caught up in this calm; how many monsters there would be without a bargain. */
const mem = memory(() => ({ rounds: 0, waiting: 0, chests: 0, given: 0, lid: -1, at: null as { x: number; z: number } | null, caughtUp: false, count: -1 }));
/** Of one Warden: drafts they have had, cards taken or turned down (-1 = nobody has counted yet: as many as they have cards), what they left lying in the last one, whether the rest stays for a second card (star owl5), whether this is a hand on top (a bargain), and what a bargain has added to their blows. */
const mine = memory(() => ({ had: -1, left: [] as string[], stays: false, extra: false, glass: 1 }));
const had = (x: HeroX): number => { const X = mine(x); return X.had < 0 ? (X.had = x.h.charms.length) : X.had; };
const here = (w: World): HeroX[] => w.heroes.filter((x) => x.h.state !== 'gone');

// ---------- what the team has in common ----------
/** Everything that follows from who is here and what they carry: after a card, a star, somebody coming or going. */
export function reteam(w: World): void {
  const M = mem(w), s = w.state; w.team = teamMods(here(w).map((x) => ({ charms: x.h.charms, perks: x.perks })), w.heroes.filter((x) => x.h.state === 'gone').flatMap((x) => x.h.charms));
  if (M.count < 0) M.count = w.mut.count; w.mut.count = M.count * w.team.crowd; for (const x of w.heroes) { const X = mine(x); if (X.glass !== w.team.glassDmg) { x.mul *= w.team.glassDmg / X.glass; X.glass = w.team.glassDmg; } reckon(w, x); }   // whoever has sat down in somebody's place may have a point more, or less
  if (!s.lamp.level) s.lamp.r = w.team.glow; reprice(w); for (const t of w.towers) if (t.t.type === 'pins') refresh(w, t); else restat(w, t);
}

// ---------- when ----------
/** A wave is over: if it is one of those with a draft after it, there is one as soon as it is calm. What a boss left behind has been counted when it fell. */
export function owe(w: World): void { const s = w.state, M = mem(w), done = s.wave - 1; if (M.given === done || !draftAfter(done, s.waves, w.mut.draftEvery || RULES.draftEvery)) return; M.given = done; M.waiting++; }
/** The last big one of a wave is down: its chest falls where it stood, and waits for the calm. Nothing can take it. */
export function chest(w: World, x: number, z: number): void { const M = mem(w), p = w.nav.snap(x, z); M.chests++; M.at = { x: p.x, z: p.z }; w.state.stats.chests++; w.emit({ e: 'chest', x: p.x, z: p.z }); }
/** A calm begins: whoever is behind may catch up again. */
export function newCalm(w: World): void { mem(w).caughtUp = false; }
/** In the calm, every tick while nobody is choosing: lays out what is due, the ordinary one first. true = the clock waits. */
export function due(w: World): boolean {
  const M = mem(w); if (M.waiting > 0) { M.waiting--; openDraft(w); return true; }
  if (M.chests > 0) { if (M.lid < 0) { M.lid = LID; w.emit({ e: 'chestopen', x: M.at?.x ?? w.lampX, z: M.at?.z ?? w.lampZ }); } M.lid -= TICK; if (M.lid > 1e-6) return true; M.lid = -1; M.chests--; openDraft(w, true); return true; }
  if (!M.caughtUp) { M.caughtUp = true; if (catchUp(w)) return true; } return false;
}
function lay(w: World, round: number, who: (x: HeroX) => boolean, fromChest: boolean): boolean {
  const s = w.state, options = w.heroes.map((x) => { const X = mine(x); X.stays = X.extra = false; return who(x) ? deal(w, x, [], { chest: fromChest }) : []; }); if (!options.some((o) => o.length)) return false;
  s.draft = { round, options, picked: options.map((o) => (o.length ? null : '')), t: here(w).length > 1 ? RULES.draftTime : -1, price: w.heroes.map(rerollPrice), more: options.map(() => 0), chest: fromChest }; w.emit({ e: 'draft', round }); return true;
}
export function openDraft(w: World, fromChest = false): void { const M = mem(w); if (w.state.draft) { if (fromChest) M.chests++; else M.waiting++; return; } M.rounds++; lay(w, M.rounds, (x) => x.h.state !== 'gone', fromChest); }
/** Whoever came late (or was away) gets the drafts the others have had, all but one: one more in every calm, until they have caught up. */
export function catchUp(w: World): boolean {
  const M = mem(w), behind = (x: HeroX): boolean => x.h.state !== 'gone' && had(x) < M.rounds - 1; if (!w.heroes.some(behind)) return false; return lay(w, 100 + w.heroes.reduce((n, x) => n + had(x), 0), behind, false);
}
/** A seat is taken while cards are on the table. The only thing that lengthens these lists. */
export function join(w: World, slot: number): void { const d = w.state.draft; if (!d) return; while (d.options.length <= slot) { d.options.push([]); d.picked.push(''); d.price.push(-1); d.more.push(0); } }
/** … and somebody gets up from it. */
export function leaveDraft(w: World, slot: number): void { const d = w.state.draft; if (!d || d.picked[slot] !== null) return; d.picked[slot] = ''; d.more[slot] = 0; mine(w.heroes[slot]).stays = false; }

// ---------- which ----------
/** Which draft this is for one Warden: the first ones are plainer. */
const roundFor = (w: World, x: HeroX): number => Math.max(1, Math.min(mem(w).rounds, had(x) + 1));
const rerollPrice = (x: HeroX): number => { const k = x.h.rerolls - x.m.freeRerolls; return k < 0 ? 0 : RULES.rerollCost + RULES.rerollStep * k; };
/** An empty metal: one lower, then one higher. */
const NEXT = [[0, 1, 2], [1, 0, 2], [2, 1, 0]] as const;
const ONCE: readonly string[] = ['plain', 'coin'], LIVELY: readonly string[] = ['style', 'element'];
const pairs = (a: string, b: string): boolean => PARTNER_IDS.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
/** Would this weapon mark make something react that nobody here can make react yet? */
const newReaction = (has: number, mark: string): boolean => (mark === 'all' ? has !== 15 : has !== 0 && (has & (1 << (elCode(mark as 'fire') - 1))) === 0);
export interface DealOpts { /** out of a chest: no bronze */ chest?: boolean; /** a hand on top: no bargains */ extra?: boolean }
/** One more card beside those in `out`, or ''. */
function another(w: World, x: HeroX, out: readonly string[], avoid: readonly string[], o: DealOpts, only?: (id: string) => boolean): string {
  const s = w.state, r = w.rng, slot = x.h.id, own = x.h.charms, left = mine(x).left, has = teamElements(s), round = roundFor(w, x), odds = o.chest ? chestOdds(round, x.m.luck) : rarityOdds(round, x.m.luck);
  const q = r.next(), want = q < odds[2] ? 2 : q < odds[2] + odds[1] ? 1 : 0, all = CHARM_IDS.filter((id) => {
    const c = CHARMS[id]; if (out.includes(id) || (o.chest && c.rarity === 0) || (o.extra && c.kind === 'pact') || (only && !only(id))) return false;
    if (out.some((p) => c.not?.includes(p) || (c.mark && CHARMS[p].mark) || (ONCE.includes(c.kind) && CHARMS[p].kind === c.kind))) return false; return charmFits(id, s, slot);
  });
  let pool: string[] = []; for (const fresh of [true, false]) for (const k of NEXT[want]) if (!pool.length) pool = all.filter((id) => CHARMS[id].rarity === k && (!fresh || !avoid.includes(id))); if (!pool.length) return '';
  let sum = 0; const wt = pool.map((id) => { const c = CHARMS[id]; let v = c.bias?.[x.h.hero] ?? 1; if (own.some((p) => CHARMS[p]?.tags.some((t) => t !== 'bow' && c.tags.includes(t)))) v *= 1.35; if (own.some((p) => pairs(p, id))) v *= 1.6; if (c.mark && newReaction(has, c.mark)) v *= 1.5; if (left.includes(id)) v *= 0.5; sum += v; return v; });
  let at = r.next() * sum, k = 0; while (k < pool.length - 1 && (at -= wt[k]) > 0) k++; return pool[k];
}
/** The first draft of somebody who has no element ends with one that gives it one: something that reacts with the dearest tower that stands, or else with what most of those in the hand carry. */
function firstTip(w: World, x: HeroX, avoid: readonly string[]): string {
  const s = w.state; let el = 0, most = 0; for (const t of s.towers) { const e = t.lent || elCode(elementOf(t)); if (e && t.invested > most) { el = e; most = t.invested; } }
  if (!el) { const n = [0, 0, 0, 0, 0]; TOWER_IDS.forEach((t, i) => { if (x.h.hand & (1 << i)) n[elCode(elementOf(t))]++; }); for (let e = 1; e <= 4; e++) if (n[e] > (el ? n[el] : 0)) el = e; }
  const l = TIPS.filter((id) => { const k = CHARMS[id].mark!; return k !== 'all' && elCode(k) !== el && charmFits(id, s, x.h.id); }), fresh = l.filter((id) => !avoid.includes(id)); return l.length ? w.rng.pick(fresh.length ? fresh : l) : '';
}
/** A hand for one Warden. avoid: what lay there a moment ago. */
export function deal(w: World, x: HeroX, avoid: readonly string[] = [], o: DealOpts = {}): string[] {
  const h = x.h, out: string[] = [], n = x.m.options, first = had(x) === 0 && !o.extra, k = CHARMS[h.kept]; let last = '';
  if (h.kept && !(o.chest && k?.rarity === 0) && !(o.extra && k?.kind === 'pact')) { if (charmFits(h.kept, w.state, h.id)) last = h.kept; h.kept = ''; }   // what has no place in this hand is kept for the next one
  if (!last && first && elementless(h.hero)) last = firstTip(w, x, avoid);
  const lying = last ? [last] : []; while (out.length < n - lying.length) { const id = another(w, x, [...lying, ...out], avoid, o); if (!id) break; out.push(id); }
  if (first && !last && out.length && !out.some((id) => LIVELY.includes(CHARMS[id].kind))) { const rest = out.slice(0, -1), id = another(w, x, rest, avoid, o, (c) => LIVELY.includes(CHARMS[c].kind)); if (id) out[out.length - 1] = id; }
  return [...out, ...lying];
}

// ---------- at the table ----------
export function draftTick(w: World): void {
  const d = w.state.draft!; if (d.t > 0) d.t = Math.max(0, d.t - TICK);
  if (d.t === 0) for (let i = 0; i < d.picked.length; i++) for (let k = 0; k < 8 && d.picked[i] === null; k++) take(w, d, i, d.options[i][0] ?? '', false);   // who does not choose in time gets the first card, of every hand still to come
  if (d.picked.every((p) => p !== null)) w.state.draft = null;
}
export function pick(w: World, slot: number, id: string): void { const d = w.state.draft; if (!d || !w.heroes[slot] || d.picked[slot] !== null || (id && !d.options[slot].includes(id))) return; take(w, d, slot, id, true); }
/** `clock`: somebody is there, so the time begins anew for the next hand. */
function take(w: World, d: Draft, slot: number, id: string, clock: boolean): void {
  const x = w.heroes[slot], h = x.h, X = mine(x), rest = d.options[slot].filter((o) => o !== id); if (id) { give(w, x, id); if (h.kept === id) h.kept = ''; if (id === 'comeandgetit') d.more[slot] += CHARMS.comeandgetit.v.n; }
  if (id) fresh(w, d, slot);
  let next: string[] = []; if (d.more[slot] > 0 && X.stays) { X.stays = false; d.more[slot]--; next = id ? rest.filter((o) => charmFits(o, w.state, slot)) : []; }
  if (!next.length && d.more[slot] > 0) { X.left = rest; X.extra = true; d.more[slot]--; next = deal(w, x, [], { extra: true }); }
  if (next.length) { d.options[slot] = next; d.price[slot] = rerollPrice(x); if (d.t >= 0 && clock) d.t = RULES.draftTime; return; }
  d.more[slot] = 0; d.picked[slot] = id; had(x); X.had++; X.left = rest; X.stays = X.extra = false;
}
/** What one has taken may have made a card on somebody else's table useless: another one lies there then. */
function fresh(w: World, d: Draft, by: number): void {
  for (let i = 0; i < d.options.length; i++) { if (i === by || d.picked[i] !== null || d.options[i].every((id) => charmFits(id, w.state, i))) continue; const X = mine(w.heroes[i]); const keep = d.options[i].filter((id) => charmFits(id, w.state, i)); while (keep.length < d.options[i].length) { const id = another(w, w.heroes[i], keep, d.options[i], { chest: d.chest && !X.extra, extra: X.extra }); if (!id) break; keep.push(id); } d.options[i] = keep; }
}
/** A card in somebody's hand, from the table or from nowhere. */
export function give(w: World, x: HeroX, id: string): void {
  const h = x.h, s = w.state, glass = w.team.glass; h.charms.push(id); x.m = heroMods(h.hero, h.charms, x.perks); if (id === 'readymade') h.ready = CHARMS.readymade.v.n; reteam(w);
  if (w.team.glass !== glass) { s.lampMaxHp = Math.max(1, Math.round((s.lampMaxHp * w.team.glass) / glass)); s.lampHp = Math.min(s.lampHp, s.lampMaxHp); } const st = LAMP_STEPS[s.lamp.level - 1]; if (st) s.lamp.r = st.r * w.team.lampLight; plotCosts(w); w.emit({ e: 'charm', by: h.id, id });
}
export function reroll(w: World, slot: number): void {
  const s = w.state, d = s.draft, x = w.heroes[slot]; if (!d || !x || d.picked[slot] !== null) return; const p = d.price[slot]; if (p < 0 || s.gold < p) { deny(w, x, 'gold'); return; }
  const X = mine(x), old = d.options[slot], kept = x.h.kept; x.h.kept = ''; s.gold -= p; s.stats.spent += p; x.h.rerolls++; d.options[slot] = deal(w, x, old, { chest: d.chest && !X.extra, extra: X.extra }); x.h.kept = kept; d.price[slot] = rerollPrice(x); if (d.t >= 0) d.t = Math.max(d.t, 15);
}
/** Star owl3: this one lies there again next time. One at a time; the same one again takes it back. */
export function keep(w: World, slot: number, id: string): void { const d = w.state.draft, x = w.heroes[slot]; if (!d || !x || !x.m.keep || d.picked[slot] === id || !d.options[slot].includes(id)) return; x.h.kept = x.h.kept === id ? '' : id; }
/** Star owl5, once in a run: the rest stays on the table for a second card. */
export function twice(w: World, slot: number): void { const d = w.state.draft, x = w.heroes[slot]; if (!d || !x || !x.m.twice || x.h.twice || d.picked[slot] !== null || d.options[slot].length < 2) return; x.h.twice = true; mine(x).stays = true; d.more[slot]++; }
/** Star owl6: coins for the team instead. */
export function pass(w: World, slot: number): void { const d = w.state.draft, x = w.heroes[slot]; if (!d || !x || !(x.m.pass > 0) || d.picked[slot] !== null) return; w.bank(x.m.pass, x.h.x, x.h.z, 'bigcoin', slot); take(w, d, slot, '', true); }

// ---------- a change of host ----------
/** At one table, and the bits each of them has: two for the hand that lies there, eight for how far they are behind. */
const SEATS = 4, SEAT = 1024, BEHIND = 255, ROUNDS = 8191;
/**
 * A checkpoint lets two whole numbers of ours through (net/revive.ts), so all of it goes into those. drafts: ordinary ones that wait, 0 to 2, and three for every chest, 0 to 2.
 * rounds: how many drafts there have been, and below that for every seat how many of them it has not had yet, whether the rest of this hand stays for a second card (1) and whether it is one on top (2). 53 bits in all, which is what a number holds.
 * Cards turned down leave no trace on a Warden: without this whoever takes coins for them would be dealt them again by every new host.
 */
export function remember(w: World): { rounds: number; drafts: number } {
  const M = mem(w); let n = Math.min(ROUNDS, M.rounds); for (let i = 0; i < SEATS; i++) { const x = w.heroes[i]; n *= SEAT; if (x) n += 4 * Math.max(0, Math.min(BEHIND, M.rounds - had(x))) + (mine(x).extra ? 2 : 0) + (mine(x).stays ? 1 : 0); }
  return { rounds: n, drafts: Math.min(2, M.waiting) + 3 * Math.min(2, M.chests) };
}
export function recall(w: World, m: { rounds: number; drafts: number }): void {
  const M = mem(w), seats: number[] = []; let n = Math.max(0, Math.floor(m.rounds)); for (let i = 0; i < SEATS; i++) { seats.unshift(n % SEAT); n = Math.floor(n / SEAT); }
  M.rounds = n; M.waiting = m.drafts % 3; M.chests = Math.floor(m.drafts / 3); M.given = w.state.wave - 1; w.heroes.forEach((x, i) => { const q = seats[i] ?? 0, X = mine(x); X.had = Math.max(0, n - (q >> 2)); X.extra = (q & 2) > 0; X.stays = (q & 1) > 0; });
}
