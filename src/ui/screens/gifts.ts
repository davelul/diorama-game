/**
 * What has come since one was here last, one plate at a time in the corner of the front page (docs/round4/world.md 5.3, growth.md 10.1 and 13.2): first the card for a save from
 * before the islands rose, then pages that have opened, Wardens, shelves of the Armoury. Each once: `seen` has `gift:<page>`, `gift:hero:<id>`, `gift:shelf:<n>`.
 * Whoever has told the player already (the result page) writes the same key, and the plate does not come.
 */
import { HEROES, PAGES_IN_ORDER, TIER_AFTER, TOWERS, knowsTower, opens, risenNote, savedFor, towersBuilt, unlockedHeroes, type Page } from '@/content';
import { TOWER_IDS, type HeroId } from '@/sim/types';
import { h, t, type Child } from '../dom';
import { towerIcon } from '../icons';
import { sign } from '../icons/places';
import { heroPic } from '../pictures';
import { S } from '../strings';
import { TIDIED, type Store } from '../store';
import { button, uiBus } from '../widgets';
import { mark } from '../logo';

export interface Gift { key: string; art: string; title: string; text: string; /** `data-k` of the page it leads to */ page: string; /** the one card for an old save */ risen?: boolean }
/** never more in a row; the rest wait for next time */ export const MOST = 5;
const BASE = 'gift:base', OLD_PAGES: readonly Page[] = ['sky', 'feats', 'daily'], OLD_HEROES: readonly HeroId[] = ['linnea', 'saga', 'rune', 'tinn', 'flint', 'naal'];
const ART: Record<Page, () => string> = { armoury: () => sign('armoury'), hand: () => sign('hand'), sky: () => sign('sky'), feats: () => sign('feats'), daily: () => sign('comet'), weekly: () => sign('comet') };
/** Once per save, before anything is told: what one starts with is no gift, and whoever comes from before knows the pages and the Wardens of then. */
function begin(store: Store): void {
  if (store.seen(BASE)) return; const p = store.profile, old = p.runs > 0; store.update((d) => { const add = [BASE, ...unlockedHeroes(p).filter((x) => !old || OLD_HEROES.includes(x)).map((x) => `gift:hero:${x}`), ...(old ? OLD_PAGES.filter((k) => opens(p)[k]).map((k) => `gift:${k}`) : []), ...(old ? [1, 2, 3, 4].filter((n) => savedFor(p) >= TIER_AFTER[n]).map((n) => `gift:shelf:${n}`) : [])]; for (const k of add) if (!d.seen.includes(k)) d.seen.push(k); });
}
/** everything that has not been told yet, in order */
export function gifts(store: Store): Gift[] {
  begin(store); const p = store.profile, out: Gift[] = [], new_ = (k: string): boolean => !store.seen(k), G = S.gift, M = S.menu, open = opens(p), note = risenNote(store.data.seen); if (note && store.seen(TIDIED)) store.update((d) => { d.seen = d.seen.filter((x) => x !== TIDIED); });   // the card says it, so nobody else has to
  if (note && note.stars + note.dust > 0) out.push({ key: note.id, risen: true, art: mark(), title: t(G.risen), text: t(G.risenText, { s: note.stars, d: note.dust }), page: '' });
  const title: Record<Page, string> = { armoury: t(M.armoury), hand: t(G.handTitle), sky: t(M.bench), feats: t(M.badges), daily: t(M.daily), weekly: t(M.weekly) };
  for (const k of PAGES_IN_ORDER) if (open[k] && new_(`gift:${k}`)) out.push({ key: `gift:${k}`, art: ART[k](), title: title[k], text: t(G[k]), page: k });
  for (const x of unlockedHeroes(p)) if (new_(`gift:hero:${x}`)) out.push({ key: `gift:hero:${x}`, art: heroPic(x), title: t(G.hero, { name: t(HEROES[x].name) }), text: t(HEROES[x].role), page: 'hero' });
  // a shelf of the Armoury that has opened: its first tower stands for it
  if (open.armoury && p.runs > 1) for (const n of [2, 3, 4]) { if (savedFor(p) < TIER_AFTER[n] || !new_(`gift:shelf:${n}`)) continue; const x = TOWER_IDS.find((a) => TOWERS[a].tier === n && !knowsTower(p, a) && towersBuilt().includes(a)); if (x) out.push({ key: `gift:shelf:${n}`, art: towerIcon(x), title: t(TOWERS[x].name), text: t(G.tower, { name: t(TOWERS[x].name) }), page: 'armoury' }); }
  return p.runs <= 1 ? out.slice(0, 1) : out.slice(0, MOST);
}
const told = (store: Store, g: Gift): void => store.update((d) => { if (!g.risen) { if (!d.seen.includes(g.key)) d.seen.push(g.key); return; } d.seen = d.seen.filter((x) => !x.startsWith('note:risen:')); if (!d.seen.includes('gift:armoury')) d.seen.push('gift:armoury'); });
/** A plate. `on`: it has been put away, and where to next ('' = nowhere). */
export function giftCard(store: Store, g: Gift, on: (page: string) => void): HTMLElement {
  const away = (page: string): (() => void) => () => { told(store, g); uiBus.sound(page ? 'open' : 'stamp'); on(page); }, G = S.gift;
  const go = (label: string, k: string, page: string, kind: 'brass' | 'ghost'): HTMLElement => { const b = button(label, { kind, size: 'small', on: away(page) }); b.dataset.k = k; b.dataset.left = 'play'; b.removeAttribute('data-snd'); return b; };
  const ways: Child = g.risen ? [opens(store.profile).sky ? go(t(G.toSky), 'gift-sky', 'sky', 'brass') : null, go(t(G.toArmoury), 'gift-armoury', 'armoury', 'brass'), go(t(G.later), 'gift-ok', '', 'ghost')] : [go(t(G.ok), 'gift-ok', '', 'brass'), go(t(G.look), 'gift-look', g.page, 'ghost')];
  return h('section.gift.paper', { class: g.risen ? 'risen' : g.key.startsWith('gift:hero') ? 'who' : '', role: 'status', 'data-gift': g.key }, h('span.gart', { html: g.art }), h('div.gtext', null, h('b', null, g.title), h('p', null, g.text)), h('div.gways', null, ways));
}
