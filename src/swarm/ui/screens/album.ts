/** The Chronicle: everything there is, written down as it is found. What is missing leaves a shadow and says how to come by it. */
import { ENEMIES, enemiesBuilt } from '@/content';
import { el, h, t } from '@/ui/dom';
import { icon } from '@/ui/icons';
import { pestPic } from '@/ui/pictures';
import { Screen, headRow } from '@/ui/screens/screen';
import type { UI } from '@/ui';
import { PASSIVES } from '../../content/passives';
import { PESTS } from '../../content/pests';
import { RELICS } from '../../content/relics';
import { WEAPONS, evolutionOf } from '../../content/weapons';
import { mmss } from '@/ui/dom';
import { PASSIVE_IDS, STAGE_IDS, WEAPON_IDS, type EnemyId, type PassiveId, type StageId, type WeaponId } from '../../types';
import { big, heroName, passiveName, rarityMark, soft, weaponName } from '../book';
import { passiveIcon, placeArt, relicIcon, shrineIcon, weaponIcon } from '../icons';
import { errandFor, how, openPassives, openRelics, openStages, openWeapons, readStages, stageDef } from '../rules';
import { N } from '../strings';
import { count } from './errands';

type Tab = 'weapons' | 'passives' | 'relics' | 'pests' | 'places'; const TABS: Tab[] = ['weapons', 'passives', 'relics', 'pests', 'places'];
/** how much of it has been found, for the sign in the Camp */
export function found(ui: UI): { n: number; m: number } {
  const p = ui.store.data.swarm, pests = enemiesBuilt().filter((id) => PESTS[id]);
  return { n: openWeapons(p).length + openPassives(p).length + Object.keys(RELICS).filter((id) => (p.seenRelics as string[]).includes(id)).length + pests.filter((id) => (p.kills[id] ?? 0) > 0).length + openStages(p).length, m: WEAPON_IDS.length + PASSIVE_IDS.length + Object.keys(RELICS).length + pests.length + STAGE_IDS.length };
}
interface Item { id: string; name: string; icon: string; have: boolean; sheet(): (HTMLElement | null)[]; mark?: string }
export class AlbumScreen extends Screen {
  private tab: Tab = 'weapons'; private sel: Partial<Record<Tab, string>> = {}; private cache = new Map<Tab, Item[]>();
  constructor(ui: UI) { super(ui, 'page nd-page nd-album'); void readStages().then(() => { if (this.alive && !this.root.hidden) { this.cache.clear(); this.rebuild(); } }); }
  private items(tab: Tab): Item[] {
    const c = this.cache.get(tab); if (c) return c; const A = N.album, p = this.ui.store.data.swarm, para = (s: string, cls = ''): HTMLElement => h('p', { class: cls }, s), lock = (kind: 'weapon' | 'passive' | 'relic' | 'stage', id: string): HTMLElement => { const e = errandFor(kind, id); return h('p.nd-how', null, el(icon('lock', 'sm')), h('span', null, e?.secret ? t(N.errands.secret) : [t(how(kind, id)), e && e.goal > 1 ? h('b.num', null, ` ${count(p, e)}`) : null])); }; let r: Item[] = [];
    const evo = (w: WeaponId, seen: boolean): HTMLElement => h('div.nd-evo', { class: seen ? '' : 'dark' }, h('span', { html: weaponIcon(w, true) }), h('div', null, h('small.latin', null, t(A.becomes)), h('b', null, seen ? t(weaponName(w, true)) : '…'), h('p', null, seen ? t(WEAPONS[w].evo.desc) : t(A.notEvolved)), h('small.nd-with', null, el(passiveIcon(WEAPONS[w].evo.with, 'sm')), t(A.with, { name: t(passiveName(WEAPONS[w].evo.with)) }))));
    if (tab === 'weapons') { const open = openWeapons(p); r = WEAPON_IDS.map((id) => { const d = WEAPONS[id], have = !!d.hero || open.includes(id), seen = p.evolved.includes(id); return { id, name: t(d.name), icon: weaponIcon(id, seen), have, mark: seen ? icon('starSolid', 'sm') : '', sheet: () => [d.hero ? h('small.latin', null, t(A.belongs, { name: t(heroName(d.hero)) })) : null, para(t(d.desc)), have ? evo(id, seen) : lock('weapon', id)] }; }); }
    if (tab === 'passives') { const open = openPassives(p); r = PASSIVE_IDS.map((id: PassiveId) => { const d = PASSIVES[id], have = open.includes(id); return { id, name: t(d.name), icon: passiveIcon(id), have, sheet: () => [para(t(d.desc)), have ? h('ul.nd-pals', null, h('li.t', null, t(A.changes)), evolutionOf(id).map((w) => { const seen = p.evolved.includes(w); return h('li', { class: seen ? '' : 'dark' }, h('span', { html: weaponIcon(w, false, 'sm') }), el(icon('next', 'sm')), h('span', { html: weaponIcon(w, true, 'sm') }), h('b', null, seen ? t(weaponName(w, true)) : t(weaponName(w)))); })) : lock('passive', id)] }; }); }
    if (tab === 'relics') { const open = openRelics(p); r = Object.values(RELICS).map((d) => { const seen = (p.seenRelics as string[]).includes(d.id), can = seen || open.includes(d.id); return { id: d.id, name: seen ? t(d.name) : '…', icon: relicIcon(d.id), have: seen, mark: seen ? rarityMark(d.rarity) : '', sheet: () => (seen ? [h('small.latin.nd-rare', { class: 'r' + d.rarity }, el(rarityMark(d.rarity)), t(N.cards.rarity[d.rarity])), para(t(d.desc)), h('p.nd-note', null, h('em', null, t(d.note)))] : [can ? para(t(A.unknown)) : lock('relic', d.id)]) }; }); }
    if (tab === 'pests') r = enemiesBuilt().filter((id) => PESTS[id]).map((id: EnemyId) => { const n = p.kills[id] ?? 0, d = ENEMIES[id]; return { id, name: n ? t(d.name) : '…', icon: pestPic(id), have: n > 0, sheet: () => (n ? [h('small.latin', null, t(A.felled, { n: big(n) })), h('p', null, h('b', null, t(A.habit) + ': '), t(PESTS[id].habit))] : [para(t(A.neverMet))]) }; });
    if (tab === 'places') { const open = openStages(p); r = STAGE_IDS.map((id: StageId) => { const d = stageDef(id), have = open.includes(id) && !!d, b = p.best[id], sec = p.secrets.includes(id); return { id, name: d ? t(d.name) : '…', icon: `<span class="nd-stamp">${placeArt(id)}</span>`, have, mark: sec ? icon('starSolid', 'sm') : '', sheet: () => (d ? [h('small.latin', null, t(d.place)), para(t(d.blurb)), have ? h('p', null, h('b', null, t(N.desk.trick) + ': ' + t(d.trick.name) + '. '), t(d.trick.desc)) : lock('stage', id), have ? h('p.nd-how', { class: sec ? 'good' : '' }, el(shrineIcon('secret', 'sm')), h('span', null, t(sec ? A.secretFound : A.secretNot))) : null, b ? h('p.nd-bestl', null, t(N.desk.best, { t: mmss(b.time), n: b.level })) : null] : [para(t(N.desk.building))]) }; }); }
    this.cache.set(tab, r); return r;
  }
  protected build(): void {
    const A = N.album, items = this.items(this.tab), all = TABS.map((x) => this.items(x)), cur = items.find((x) => x.id === this.sel[this.tab]) ?? items.find((x) => x.have) ?? items[0], show = (id: string): void => { if (this.sel[this.tab] === id) return; this.sel[this.tab] = id; for (const b of this.root.querySelectorAll<HTMLElement>('.nd-stk')) b.classList.toggle('cur', b.dataset.k === id); const x = items.find((q) => q.id === id)!; this.root.querySelector('.nd-side')!.replaceChildren(this.sheet(x)); };
    this.root.append(headRow(t(A.title), () => this.close(), h('div.seg.nd-tabs', { role: 'tablist' }, TABS.map((k, i) => h('button', { role: 'tab', 'aria-checked': String(k === this.tab), 'aria-selected': String(k === this.tab), 'data-k': 't-' + k, 'data-snd': 'switch', on: { click: () => { this.tab = k; this.rebuild(); } } }, h('span', null, t(A[k])), h('small', null, `${all[i].filter((x) => x.have).length}/${all[i].length}`)))), t(A.sub, { n: all.flat().filter((x) => x.have).length, m: all.flat().length })),
      h('div.nd-two', null, h('div.scroll.nd-stks', { class: 't-' + this.tab }, items.map((x) => h('button.nd-stk', { class: `${x.have ? '' : 'dark'} ${x === cur ? 'cur' : ''}`, 'data-k': x.id, 'data-auto': x === cur, 'data-snd': 'dial', 'aria-label': x.have ? x.name : t(A.unknown), on: { click: () => show(x.id), focus: () => show(x.id), pointerenter: (e: PointerEvent) => { if (e.pointerType === 'mouse') show(x.id); } } }, h('span', { html: x.icon }), h('b', null, soft(x.name)), x.mark ? h('i.nd-mk', { html: x.mark }) : null))), h('div.nd-side', null, this.sheet(cur))));
    this.sel[this.tab] = cur.id;
  }
  private sheet(x: Item): HTMLElement { return h('article.pnl.paper.nd-sheet', { class: `${x.have ? '' : 'dark'} s-${this.tab}` }, h('span.nd-bigi', { html: x.icon }), h('div', null, h('h2', null, x.name), x.sheet())); }
}
