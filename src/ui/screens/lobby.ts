import { DIFFICULTIES, HEROES } from '@/content';
import { h, setText, t } from '../dom';
import { S } from '../strings';
import { heroIcon, icon } from '../icons';
import { hasPreview, levelEmblem, levelInfo, previewUrl } from '../levels-info';
import { LOBBY_CODE_LENGTH, joinLink, normaliseCode, type LobbyError, type LobbyPlayer } from '../lobby-api';
import { button, uiBus } from '../widgets';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';
import { CabinetScreen } from './cabinet';
import { HeroScreen } from './hero';

const errText = (e?: string): string => t(S.errors[(e && e in S.errors ? e : 'unknown') as LobbyError]);
/** A room for four: first the door (name, open or join), then the table with the code on enamel tiles. */
export class LobbyScreen extends Screen {
  private off: (() => void) | null = null; private busy = false; private err = ''; private typed: string; private was = 0; private key = ''; private stamped = new Set<string>();
  constructor(private f: MenuFlow, code = '') { super(f.ui, 'lobby'); this.typed = normaliseCode(code); f.o.backdrop?.(f.levelId, 'cabinet'); }
  private get api() { return this.f.o.lobby!; }
  protected override onMount(): void { this.off ??= this.api.onChange(() => { if (this.alive && !this.root.hidden) this.changed(); }); if (this.typed.length === LOBBY_CODE_LENGTH && this.api.state.status !== 'open' && this.ui.store.data.name) void this.join(); }
  protected override onDispose(): void { this.off?.(); if (this.api.state.status !== 'open') { /* left already */ } }
  private changed(): void { const s = this.api.state; if (s.status === 'error') { this.busy = false; this.err = s.error ?? 'unknown'; } const n = s.players.length; if (s.status === 'open' && n !== this.was) uiBus.sound(n > this.was ? 'tie' : 'close'); this.was = n; 
    let fresh = false;   // the door has just opened
    // pings tick all the time; only real changes rebuild the page
    if (s.status === 'open') { const k = JSON.stringify({ ...s, players: s.players.map((p) => ({ ...p, ping: 0 })) }); if (k === this.key && this.root.classList.contains('room')) { for (const p of s.players) { const e = this.root.querySelector(`[data-p="${CSS.escape(p.id)}"]`); if (e) setText(e, this.about(p)); } return; } fresh = !this.key; this.key = k; } else this.key = '';
    if (!(document.activeElement instanceof HTMLInputElement && this.root.contains(document.activeElement)) || s.status === 'open') this.rebuild(); if (fresh) this.ui.nav.focusFirst(); }
  private async create(): Promise<void> { this.busy = true; this.err = ''; this.rebuild(); try { this.api.setLevel(this.f.levelId, this.f.difficulty, this.f.mode === 'daily' ? 'campaign' : this.f.mode); await this.api.create(this.f.profile()); } catch (e) { this.err = (e as Error).message; } this.busy = false; if (this.alive) this.rebuild(); }
  private async join(): Promise<void> { if (this.typed.length < LOBBY_CODE_LENGTH) { this.root.querySelector<HTMLInputElement>('.codein')?.focus(); return; } this.busy = true; this.err = ''; this.rebuild(); try { await this.api.join(this.typed, this.f.profile()); } catch (e) { this.err = (e as Error).message; uiBus.sound('deny'); } this.busy = false; if (this.alive) this.rebuild(); }
  private exit(): void { this.api.leave(); if (new URLSearchParams(location.search).has('join')) { const u = new URL(location.href); u.searchParams.delete('join'); history.replaceState(null, '', u); } this.close(); }
  protected build(): void { const s = this.api.state; this.root.classList.toggle('room', s.status === 'open'); if (s.status === 'open') this.room(); else this.door(); }

  private door(): void {
    const L = S.lobby, st = this.ui.store; const wait = this.busy || this.api.state.status === 'connecting';
    const name = h<HTMLInputElement>('input.field', { type: 'text', maxlength: 14, value: st.data.name, placeholder: t(L.namePh), 'aria-label': t(L.name), autocomplete: 'nickname', 'data-k': 'name', on: { input: () => st.update((d) => { d.name = name.value.trim(); }), keydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape') { name.blur(); if (e.key === 'Enter' && this.typed.length === LOBBY_CODE_LENGTH) void this.join(); } } } });
    const tiles = h('span.tiles', { 'aria-hidden': 'true' }); const paint = (): void => { tiles.replaceChildren(...Array.from({ length: LOBBY_CODE_LENGTH }, (_, i) => h('span.tile', { class: this.typed[i] ? '' : i === this.typed.length ? 'cur' : 'nil' }, this.typed[i] ?? ''))); go.disabled = wait || this.typed.length < LOBBY_CODE_LENGTH; };
    const go = button(t(L.join), { kind: this.typed ? 'brass' : 'green', on: () => void this.join() }); go.dataset.k = 'join';
    const code = h<HTMLInputElement>('input.codein', { type: 'text', inputmode: 'text', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', maxlength: 12, value: this.typed, 'aria-label': t(L.code), 'data-k': 'code', on: { input: () => { const v = normaliseCode(code.value); if (v.length > this.typed.length) uiBus.sound('type'); this.typed = v; code.value = v; paint(); }, keydown: (e: KeyboardEvent) => { if (e.key === 'Enter') { code.blur(); void this.join(); } else if (e.key === 'Escape') code.blur(); } } });
    paint(); const d = st.data;
    const err = this.err ? h('p.oops', { role: 'alert' }, h('span', { html: icon('warn', 'sm') }), errText(this.err)) : null;
    const last = this.typed ? null : this.f.o.lastRoom?.() ?? null, again = last && !wait ? button(t(L.backTo, { code: last }), { kind: 'brass', icon: 'link', on: () => { this.typed = last; void this.join(); } }) : null; if (again) again.dataset.k = 'again';
    this.root.append(headRow(t(L.title), () => this.exit(), null, t(L.sub)), h('div.scroll.doorway', null,
      h('div.plate.me', null, h('button.port.mc', { 'data-k': 'fig', 'aria-label': t(S.cabinet.changeHero), style: { '--pc': `var(--p${d.color})` }, html: heroIcon(d.hero), on: { click: () => this.f.pickHero() } }), h('label', null, h('span', null, t(L.name)), name)),
      err, again, wait ? h('p.waiting', { role: 'status' }, h('i.spin'), t(this.api.state.isHost ? L.opening : L.connecting)) : null,
      h('div.ways', { class: wait ? 'busy' : '' }, h('section.paper.ruled', null, h('h2', null, t(L.create)), h('p', null, t(L.createSub)), ((): HTMLElement => { const b = button(t(L.create), { kind: this.typed ? 'green' : 'brass', disabled: wait, auto: !this.typed, on: () => void this.create() }); b.dataset.k = 'create'; return b; })()), h('span.or', null, t(L.or)), h('section.paper.ruled', null, h('h2', null, t(L.join)), h('p', null, t(L.joinSub)), h('label.codebox', null, tiles, code), go)),
      h('p.fine', null, t(L.private))));
  }
  private about(p: LobbyPlayer): string { return `${t(HEROES[p.hero].name)}${p.isHost ? ` · ${t(S.lobby.host)}` : p.ping ? ` · ${t(S.hud.ping, { n: Math.round(p.ping) })}` : ''}`; }
  private room(): void {
    const L = S.lobby, s = this.api.state, i = levelInfo(s.levelId), me = s.players.find((p) => p.id === s.selfId); const others = s.players.filter((p) => !p.isHost), all = others.every((p) => p.ready);
    const copy = (label: string, text: string, k: string): HTMLButtonElement => { const b = button(label, { size: 'small', icon: k === 'link' ? 'link' : 'copy', on: () => { void navigator.clipboard?.writeText(text).then(() => { b.lastElementChild!.textContent = t(S.common.copied); }).catch(() => undefined); } }); b.dataset.k = 'cp' + k; return b; };
    const seat = (n: number): HTMLElement => {
      const p = s.players[n]; if (!p) return h('li.seat.free', null, h('span.port.mc', { html: icon('person', 'sm') }), h('div', null, h('b', null, t(L.empty)), h('small', null, t(L.emptySub))));
      const self = p.id === s.selfId; return h('li.seat.plate', { style: { '--pc': `var(--p${p.color})` }, class: `${p.ready || p.isHost ? 'ready' : ''} ${(p.ready || p.isHost) && !this.stamped.has(p.id) ? 'fresh' : ''}` }, h('span.port.mc', { html: heroIcon(p.hero) }), h('div.who', null, h('b', null, p.name, self ? h('em', null, ` (${t(S.common.you).toLowerCase()})`) : null), h('small', { 'data-p': p.id }, this.about(p))),
        self ? button(t(S.cabinet.changeHero), { kind: 'ghost', size: 'small', on: () => this.ui.open(new HeroScreen(this.f, 0)) }) : s.isHost ? button(null, { icon: 'close', title: `${t(L.kick)}: ${p.name}`, kind: 'ghost', size: 'small', on: () => this.api.kick(p.id) }) : null, h('span.stamp', { 'aria-label': p.ready || p.isHost ? t(L.ready) : t(L.notReady), html: icon('check') }));
    };
    const pic = h('div.bigpic', { style: { '--s0': i.sky[0], '--s1': i.sky[1], '--s2': i.sky[2] } }, h('span.em', { html: levelEmblem(s.levelId) }), h('i.glass')); void hasPreview(s.levelId).then((ok) => { if (ok) { pic.style.setProperty('--pic', `url("${previewUrl(s.levelId)}")`); pic.classList.add('photo'); } });
    const change = s.isHost ? button(t(L.change), { size: 'small', on: () => { this.f.levelId = s.levelId; this.f.difficulty = s.difficulty; this.ui.open(new CabinetScreen(this.f, true)); } }) : h('small', null, t(L.hostPicks)); change.dataset.k = 'level';
    const act = s.isHost ? button(t(others.length && !all ? L.waitAll : L.start), { kind: 'brass', size: 'big', disabled: (others.length > 0 && !all) || !!s.starting, auto: true, snd: 'stamp', on: () => this.api.start() }) : button(t(me?.ready ? L.wait : L.imReady), { kind: me?.ready ? 'green' : 'brass', size: 'big', auto: true, snd: 'stamp', on: () => this.api.setReady(!me?.ready) }); act.dataset.k = 'act'; const link = copy(t(L.copyLink), joinLink(s.code), 'link'); if (act.disabled) link.dataset.auto = '';
    const trouble = s.reconnecting ? t(L.reconnecting) : s.isHost && s.reachable === false ? t(L.unreachable) : '';
    this.root.append(headRow(t(L.title), () => this.exit(), null), h('div.scroll.table', null,
      h('section.codecard.plate', null, h('small', null, t(L.code)), h('div.tiles.set', { 'aria-label': [...s.code].join(' ') }, [...s.code].map((c, k) => h('span.tile', { style: { '--i': k } }, c))), h('div.crow', null, link, copy(t(L.copyCode), s.code, 'code'))),
      h('div.seatcol', null, trouble ? h('p.oops', { role: 'status' }, h('i.spin'), trouble) : null, h('ul.seats', null, [0, 1, 2, 3].map(seat))),
      h('section.agenda', null, pic, h('article.paper.ruled', null, h('small.fig', null, t(i.place)), h('h2', null, t(i.name)), h('p', null, `${t(DIFFICULTIES[s.difficulty].name)} · ${t(s.mode === 'endless' ? S.cabinet.endless : S.cabinet.campaign, { n: i.waves })}`), change), h('div.go', null, !s.isHost && me?.ready ? h('p.waith', null, t(L.waitHost)) : null, act))));
    this.stamped = new Set(s.players.filter((p) => p.ready || p.isHost).map((p) => p.id));
  }
  /** what happened to the room while another page lay over this one counts too */
  override onReturn(): void { this.f.party = 'online'; const s = this.api.state; if (s.status === 'error') { this.key = ''; this.busy = false; this.err = s.error ?? 'unknown'; } this.rebuild(); }
  override onBack(): boolean { return false; }
}
