import { DIFFICULTIES, HEROES } from '@/content';
import { el, h, replay, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon, playerSign, towerIcon } from '../icons';
import { heroPic } from '../pictures';
import { levelColours, levelEmblem, levelInfo, nightName, photo, readNights, tintNight } from '../levels-info';
import { NIGHTS } from '../colours';
import { twist } from '@/swarm/content/nights';
import { LOBBY_CODE_LENGTH, codeIn, type GameId, type LobbyError, type LobbyPlayer, type LobbyState } from '../lobby-api';
import { button, seg, uiBus } from '../widgets';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';
import { CabinetScreen } from './cabinet';
import { HeroScreen } from './hero';
import { codeTiles, inviteCard } from './invite';

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const codeOf = (e?: string): LobbyError => (e && e in S.errors ? e : 'unknown') as LobbyError;
/** Playing together: who you are (once), then make a room or join one, then the room itself. A link leads straight to the room. */
export class LobbyScreen extends Screen {
  private off: (() => void) | null = null; private busy = false; private err = ''; private typed: string; private invited: boolean; private was = 0; private key = ''; private stamped = new Set<string>(); private go = 0; private since = 0;
  constructor(private f: MenuFlow, code = '') { super(f.ui, 'page lobby'); this.typed = codeIn(code); this.invited = this.typed.length === LOBBY_CODE_LENGTH; const s = f.o.lobby?.state; if (s?.status === 'error' && !code) this.err = s.error ?? 'unknown'; /* sent here because the room was lost: say why */ f.look(f.levelId, 'cabinet'); void readNights().then(() => { if (this.alive && !this.root.hidden && this.root.classList.contains('room')) this.rebuild(); }); }
  private get api() { return this.f.o.lobby; }
  protected override onMount(): void { this.off ??= this.api?.onChange(() => { if (this.alive && !this.root.hidden) this.changed(); }) ?? null; if (this.api && this.invited && this.api.state.status !== 'open' && this.ui.store.data.name) void this.join(); }
  protected override onDispose(): void { this.off?.(); }
  private changed(): void {
    const s = this.api!.state; if (s.status === 'error') { this.busy = false; this.err = s.error ?? 'unknown'; } const n = s.players.length; if (s.status === 'open' && n !== this.was) uiBus.sound(n > this.was ? 'tie' : 'close'); this.was = n;
    let fresh = false;   // the door has just opened
    // pings and loading tick all the time; only real changes rebuild the page
    if (s.status === 'open') { this.err = ''; const k = JSON.stringify({ ...s, players: s.players.map((p) => ({ ...p, ping: 0, progress: p.progress === undefined ? undefined : 0 })) }); if (k === this.key && this.root.classList.contains('room')) { for (const p of s.players) { const e = this.root.querySelector<HTMLElement>(`[data-p="${CSS.escape(p.id)}"]`); if (e) { setText(e, this.about(p)); setVar(e.closest('li')!, '--load', (p.progress ?? 0).toFixed(2)); } } return; } fresh = !this.key; this.key = k; } else this.key = '';
    if (!(document.activeElement instanceof HTMLInputElement && this.root.contains(document.activeElement)) || s.status !== 'idle') this.rebuild(); if (fresh) this.ui.nav.focusFirst();
  }
  /** Is there a name? Otherwise point at the empty line. */
  private named(): boolean { if (this.ui.store.data.name) return true; const f = this.root.querySelector<HTMLInputElement>('[data-k=name]'); f?.focus(); const m = this.root.querySelector('.me'); if (m) { m.classList.add('missing'); replay(m, 'nope'); } uiBus.sound('deny'); return false; }
  private async attempt(f: () => Promise<unknown>): Promise<void> { const me = ++this.go; this.busy = true; this.err = ''; this.since = 0; this.rebuild(); try { await f(); } catch (e) { if (me !== this.go) return; this.err = codeOf((e as Error).message); uiBus.sound('deny'); } if (me !== this.go) return; this.busy = false; if (this.alive) this.rebuild(); }
  private create(): void { if (!this.named()) return; const a = this.api!; this.typed = ''; this.invited = false; void this.attempt(() => { const w = this.ui.store.data.swarm.last; a.setGame(this.f.game); a.setNight({ stage: w.stage, night: w.night, mode: 'night', vows: [...w.vows] }); a.setLevel(this.f.levelId, this.f.difficulty, this.f.mode === 'daily' ? 'campaign' : this.f.mode); return a.create(this.f.profile()); }); }
  private join(): void { if (this.typed.length < LOBBY_CODE_LENGTH) { this.root.querySelector<HTMLInputElement>('.codein')?.focus(); return; } if (!this.named()) return; void this.attempt(() => this.api!.join(this.typed, this.f.profile())); }
  /** give up waiting, or leave the message: back to the door */
  private toDoor(clear = false): void { this.go++; this.busy = false; this.err = ''; this.invited = false; if (clear) this.typed = ''; this.api?.leave(); this.forgetLink(); this.rebuild(); this.ui.nav.focusFirst(); }
  private forgetLink(): void { if (new URLSearchParams(location.search).has('join')) { const u = new URL(location.href); u.searchParams.delete('join'); history.replaceState(null, '', u); } }
  private exit(): void { this.go++; this.api?.leave(); this.forgetLink(); this.close(); }
  protected build(): void {
    const s = this.api?.state; this.root.classList.toggle('room', s?.status === 'open'); if (!s) this.offline(); else if (s.status === 'open') this.room(); else if (this.busy || s.status === 'connecting') this.waiting(); else if (this.err) this.trouble(); else if (this.invited) this.invitation(); else this.door();
  }
  private slowT!: HTMLElement;
  override tick(dt: number): void { if (!this.busy) return; const w = this.since; this.since += dt; if (w < 9 && this.since >= 9 && this.slowT?.isConnected) setText(this.slowT, t(S.lobby.slow)); }

  // ---- before the room ---------------------------------------------------------------------------------------------
  private me(big = false): HTMLElement {
    const L = S.lobby, st = this.ui.store, d = st.data;
    const name = h<HTMLInputElement>('input.field', { type: 'text', maxlength: 14, value: d.name, placeholder: t(L.namePh), autocomplete: 'nickname', 'data-k': 'name', 'data-auto': !d.name || undefined, on: { input: () => { st.update((x) => { x.name = name.value.trim(); }); if (d.name) this.root.querySelector('.me')?.classList.remove('missing'); }, keydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape') { name.blur(); if (e.key === 'Enter' && this.typed.length === LOBBY_CODE_LENGTH) this.join(); } } } });
    return h('div.me', { class: big ? 'big' : '' }, h('button.mc', { 'data-k': 'fig', 'aria-label': t(S.cabinet.changeHero), title: t(S.cabinet.changeHero), style: { '--pc': `var(--p${d.color})` }, html: heroPic(d.hero), on: { click: () => this.f.pickHero() } }), h('label', null, h('span', null, t(L.name)), name, h('small', null, h('span.keep', null, t(L.nameKept)), h('span.miss', null, t(L.nameFirst)))));
  }
  private games(value: GameId, on: (g: GameId) => void): HTMLElement { const e = seg<GameId>({ label: t(S.lobby.game), value, wide: true, options: [{ v: 'guard', text: t(S.menu.guard), icon: icon('lamp') }, { v: 'swarm', text: t(S.menu.swarm), icon: icon('moon') }], on }); e.classList.add('games'); for (const b of e.children) (b as HTMLElement).dataset.k = 'g-' + (b as HTMLElement).dataset.v; return e; }
  private door(): void {
    const L = S.lobby; const tiles = h('span.tiles', { 'aria-hidden': 'true' }); const go = button(t(L.join), { kind: 'brass', on: () => this.join() }); go.dataset.k = 'join';
    const paint = (): void => { tiles.replaceChildren(...Array.from({ length: LOBBY_CODE_LENGTH }, (_, i) => h('span.ctile', { class: this.typed[i] ? '' : i === this.typed.length ? 'cur' : 'nil' }, this.typed[i] ?? ''))); go.disabled = this.typed.length < LOBBY_CODE_LENGTH; };
    const note = h('small.pnote2', { role: 'status' }), take = (x: string): void => { const v = codeIn(x); if (v.length > this.typed.length) uiBus.sound('type'); this.typed = v; code.value = v; paint(); };
    const code = h<HTMLInputElement>('input.codein', { type: 'text', inputmode: 'text', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', value: this.typed, 'aria-label': t(L.code), 'data-k': 'code', on: { input: () => take(code.value), keydown: (e: KeyboardEvent) => { if (e.key === 'Enter') { code.blur(); this.join(); } else if (e.key === 'Escape') code.blur(); } } }); paint();
    const paste = button(t(L.paste), { kind: 'green', size: 'small', icon: 'copy', on: () => { navigator.clipboard?.readText?.().then((x) => { const v = codeIn(x); if (v.length === LOBBY_CODE_LENGTH) { take(v); setText(note, ''); this.join(); } else setText(note, t(L.pasteBad)); }, () => code.focus()) ?? code.focus(); } }); paste.dataset.k = 'paste';
    const last = this.f.o.lastRoom?.() ?? null, again = last ? button(t(L.backTo, { code: last }), { kind: 'green', size: 'small', icon: 'reroll', on: () => { this.typed = last; this.join(); } }) : null; if (again) again.dataset.k = 'again';
    const make = button(t(L.create), { kind: 'brass', size: 'big', auto: !!this.ui.store.data.name && !this.typed, on: () => this.create() }); make.dataset.k = 'create';
    this.root.append(headRow(t(L.title), () => this.exit(), null, t(L.sub)), h('div.scroll.doorway', null, this.me(),
      h('div.ways', null, h('section.pnl.paper.way', null, h('span.wayart', { html: icon('home') }), h('h2', null, t(L.create)), h('p', null, t(L.createSub)), this.games(this.f.game, (g) => { this.f.game = g; }), make), h('span.or.disp', null, t(L.or)),
        h('section.pnl.paper.way', null, h('h2', null, t(L.join)), h('p', null, t(L.joinSub)), h('label.codebox', null, tiles, code), h('div.wayrow', null, go, paste, again), note)),
      h('p.fine', null, t(L.private))));
  }
  /** through a link: only the name is missing */
  private invitation(): void {
    const L = S.lobby, go = button(t(L.goIn), { kind: 'brass', size: 'big', auto: !!this.ui.store.data.name, on: () => this.join() }); go.dataset.k = 'join';
    this.root.append(headRow(t(L.title), () => this.exit()), h('div.scroll.middle', null, h('section.pnl.paper.note', null, codeTiles(this.typed), h('h2', null, t(L.invited)), h('p', null, t(L.invitedSub, { code: this.typed })), this.me(true), go)));
  }
  private waiting(): void {
    const L = S.lobby, host = this.api!.state.isHost || !this.typed; this.slowT = h('p', null, t(this.since >= 9 ? L.slow : L.patience)); const stop = button(t(S.common.cancel), { kind: 'green', auto: true, back: true, on: () => this.toDoor() }); stop.dataset.k = 'stop';
    this.root.append(headRow(t(L.title), () => this.exit()), h('div.middle', null, h('section.pnl.paper.note', { role: 'status' }, host ? h('span.nart', { html: icon('home') }) : codeTiles(this.typed), h('h2', null, host ? t(L.opening) : t(L.connecting, { code: this.typed })), this.slowT, h('i.dotsrun', null, h('i'), h('i'), h('i')), stop)));
  }
  private trouble(): void {
    const L = S.lobby, e = codeOf(this.err), advice = this.api!.state.advice, code = this.typed.length === LOBBY_CODE_LENGTH; const reload = e === 'version' && !!this.f.o.onReload, again = e === 'timeout' || e === 'network' || e === 'unknown' || e === 'full' || e === 'started' || (e === 'version' && !reload);
    const b = (k: string, label: string, brass: boolean, on: () => void): HTMLElement => { const x = button(label, { kind: brass ? 'brass' : 'green', auto: brass, on }); x.dataset.k = k; return x; };
    this.root.append(headRow(t(L.title), () => this.exit()), h('div.scroll.middle', null, h('section.pnl.paper.note.bad', { role: 'alert' }, h('span.nart', { html: icon(e === 'network' || e === 'timeout' || e === 'unsupported' ? 'link' : e === 'full' ? 'people' : 'warn') }), h('h2', null, t(S.errors[e])), h('p', null, t(S.help[e])), advice ? h('p.advice', null, t(advice)) : null,
      h('div.wayrow', null, reload ? b('reload', t(L.reload), true, () => this.f.o.onReload!()) : null, again ? b('retry', t(L.retry), !reload, () => (code ? this.join() : this.create())) : null, b('other', t(L.other), !again && !reload && e === 'not-found', () => this.toDoor(true)), code ? b('own', t(L.own), !again && !reload && e !== 'not-found', () => this.create()) : null, e === 'network' || e === 'unsupported' ? b('alone', t(L.alone), false, () => { this.exit(); this.ui.open(new CabinetScreen(this.f)); }) : null))));
  }
  private offline(): void { const L = S.lobby; this.root.append(headRow(t(L.title), () => this.exit()), h('div.scroll.middle', null, h('section.pnl.paper.note', null, h('span.nart', { html: icon('link') }), h('h2', null, t(L.offline)), h('p', null, t(L.offlineSub)), button(t(L.alone), { kind: 'brass', auto: true, on: () => { this.exit(); this.ui.open(new CabinetScreen(this.f)); } })))); }

  // ---- the room ----------------------------------------------------------------------------------------------------
  private about(p: LobbyPlayer): string { const L = S.lobby; if (p.away) return t(L.away); if (p.progress !== undefined && p.progress < 1 && this.api!.state.starting) return `${t(L.loads)} ${Math.round(p.progress * 100)} %`; return [t(HEROES[p.hero].name), p.isHost ? t(L.host) : '', p.stars ? t(L.starsN, { n: p.stars }) : '', !p.isHost && p.ping >= 120 ? t(S.hud.ping, { n: Math.round(p.ping) }) : ''].filter(Boolean).join(' · '); }
  /** what is on the table: its picture, and the button for another one */
  private diorama(s: LobbyState): [HTMLElement, HTMLElement] {
    const L = S.lobby, i = levelInfo(s.levelId), [a, b] = levelColours(s.levelId), pic = h('div.bigpic', { style: { '--lv': a, '--lv-2': b } }, h('span.em', { html: levelEmblem(s.levelId) }), h('i.dots'), h('div.bt', null, h('small.latin', null, `${t(DIFFICULTIES[s.difficulty].name)} · ${t(s.mode === 'endless' ? S.cabinet.endless : S.cabinet.campaign, { n: i.waves })}`), h('h2', null, t(i.name)))); photo(pic, s.levelId);
    return [pic, this.other(s, t(L.change), t(L.hostPicks), () => { this.f.levelId = s.levelId; this.f.difficulty = s.difficulty; this.ui.open(new CabinetScreen(this.f, true)); })];
  }
  private night(s: LobbyState): [HTMLElement, HTMLElement] {
    const L = S.lobby, n = s.night, [a, b] = NIGHTS[n.stage], pic = h('div.bigpic.nightpic', { style: { '--lv': a, '--lv-2': b } }, h('i.poster'), h('i.dots'), h('div.bt', null, h('small.latin', null, [n.mode === 'endless' ? t(L.stay) : `${t(L.night, { n: n.night })}, ${t(twist(n.night).name).toLowerCase()}`, n.vows.length ? (n.vows.length === 1 ? t(L.vow1) : t(L.vows, { n: n.vows.length })) : ''].filter(Boolean).join(' · ')), h('h2', null, t(nightName(n.stage) ?? S.menu.swarm)))); photo(pic, n.stage);
    void import('@/swarm/ui/icons').then((m) => { pic.querySelector('.poster')!.innerHTML = m.placeArt(n.stage); }, () => {});   // read behind the loading screen already
    return [pic, this.other(s, t(L.changeNight), t(L.hostNight), () => this.f.desk({ room: true }))];
  }
  private other(s: LobbyState, label: string, guest: string, on: () => void): HTMLElement { const e = s.isHost ? button(label, { size: 'small', on }) : h('small.latin', null, guest); e.dataset.k = 'level'; return e; }
  private room(): void {
    const L = S.lobby, s = this.api!.state, me = s.players.find((p) => p.id === s.selfId), host = s.players.find((p) => p.isHost); const others = s.players.filter((p) => !p.isHost && !p.away), late = others.filter((p) => !p.ready);
    const seat = (n: number): HTMLElement => {
      const p = s.players[n]; if (!p) return h('li.seat.free', null, h('span.mc', { html: icon('person') }), h('div.who', null, h('b', null, t(L.empty)))); const self = p.id === s.selfId, ok = p.ready || p.isHost;
      return h('li.seat', { style: { '--pc': `var(--p${p.color})`, '--load': p.progress ?? 0 }, class: `${ok ? 'ready' : ''} ${ok && !this.stamped.has(p.id) ? 'fresh' : ''} ${p.away ? 'away' : ''} ${s.starting ? 'loading' : ''}` }, h('span.mc', { html: heroPic(p.hero) }), h('div.who', null, h('b', null, el(playerSign(p.slot ?? n)), p.name, self ? h('em', null, ` (${t(S.common.you).toLowerCase()})`) : null), h('small', { 'data-p': p.id }, this.about(p))),
        self ? ((): HTMLElement => { const b = button(null, { icon: 'person', title: t(S.cabinet.changeHero), size: 'small', on: () => this.ui.open(new HeroScreen(this.f)) }); b.dataset.k = 'fig'; return b; })() : s.isHost ? button(null, { icon: 'close', title: `${t(L.kick)}: ${p.name}`, size: 'small', on: () => this.api!.kick(p.id) }) : null, h('span.stamp', { 'aria-label': ok ? t(L.ready) : t(L.notReady), html: icon('check') }));
    };
    const swarm = s.game === 'swarm', [pic, change] = swarm ? this.night(s) : this.diorama(s);
    const act = s.isHost ? button(others.length ? (late.length ? t(L.waitAll, { names: late.map((p) => p.name).join(', ') }) : t(L.start)) : t(L.startAlone), { kind: 'brass', size: 'big', disabled: late.length > 0 || !!s.starting, auto: others.length > 0 && !late.length, snd: 'stamp', on: () => this.api!.start() }) : button(t(me?.ready ? L.wait : L.imReady), { kind: me?.ready ? 'green' : 'brass', size: 'big', auto: true, snd: 'stamp', on: () => this.api!.setReady(!me?.ready) }); act.dataset.k = 'act';
    const trouble = s.reconnecting ? t(L.reconnecting) : s.isHost && s.reachable === false ? t(L.unreachable) : '', build = s.towers ?? [];
    this.root.append(headRow(t(L.title), () => this.exit(), null), h('div.scroll.table', null, inviteCard(s.code, act.disabled || !others.length),
      h('div.seatcol', null, trouble ? h('p.oops', { role: 'status' }, h('i.spin'), trouble) : s.advice ? h('p.oops.calm', { role: 'status' }, h('span', { html: icon('warn', 'sm') }), t(s.advice)) : null, s.run ? h('p.oops.calm', null, h('span', { html: icon('flag', 'sm') }), s.run.time !== undefined && s.run.dawn ? t(L.runningNight, { t: clock(s.run.time), d: clock(s.run.dawn), n: s.run.level ?? 1 }) : t(L.running, { n: s.run.wave, m: s.run.waves })) : null, h('h2', null, t(L.who)), h('ul.seats', null, [0, 1, 2, 3].map(seat)), !swarm && build.length > 1 && others.length ? h('div.canb', null, h('span', null, build.map((x) => el(towerIcon(x, '', 'sm')))), h('small', null, t(L.canBuild))) : null, h('small.keepst', null, t(swarm ? L.keepNight : L.keep))),
      h('section.agenda', { class: s.game }, s.isHost ? this.games(s.game, (g) => { this.f.game = g; this.ui.store.update((d) => { d.lastGame = g; }); this.api!.setGame(g); }) : h('h3.which', null, h('span', { html: icon(swarm ? 'moon' : 'lamp') }), t(swarm ? S.menu.swarm : S.menu.guard)), pic, change, h('div.go', null, !s.isHost && me?.ready ? h('p.waith', null, t(L.waitHost, { name: host?.name ?? t(L.host) })) : null, act))));
    if (swarm) tintNight(s.night.stage); else this.f.look(s.levelId, 'cabinet');
    this.stamped = new Set(s.players.filter((p) => p.ready || p.isHost).map((p) => p.id));
  }
  /** what happened to the room while another page lay over this one counts too */
  override onReturn(): void { this.f.party = 'online'; const s = this.api?.state; if (s?.status === 'error') { this.key = ''; this.busy = false; this.err = s.error ?? 'unknown'; } this.rebuild(); }
}
