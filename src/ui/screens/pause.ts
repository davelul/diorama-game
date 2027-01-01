import { SLOTS, TOWER_IDS, type GameState } from '@/sim/types';
import { abilityOf, abilityText, applyRun, charmStacks, charmSummary, descOf, HEROES, kindName, LAMP_STEPS, lampCost, summarise, towerName, worthBanking } from '@/content';
import { holds } from '@/content/hand';
import { el, h, mmss, t } from '../dom';
import { S } from '../strings';
import { icon, playerSign, towerIcon } from '../icons';
import { slotPic } from '../icons/abilities';
import { heroPic } from '../pictures';
import { thingIcon } from '../icons-things';
import { blessHue, blessIcon, partners } from '../charm-links';
import type { LobbyApi, LobbyError } from '../lobby-api';
import { button, uiBus, type BtnOpts } from '../widgets';
import { Screen } from './screen';
import { HowScreen } from './how';
import { SettingsScreen } from './settings';
import { inviteCard } from './invite';
import { today } from '../store';
import type { UI } from '../ui';

export interface PauseOptions {
  state: GameState; localSlots: number[]; online?: boolean; isHost?: boolean; onResume(): void; onRestart?(): void; onQuit(): void; onPhoto?(): void;
  /** Present in a solo run that can be opened to friends. Resolves with the room code; rejects with an Error whose message is a LobbyError. The world stands still meanwhile. */
  onInvite?(): Promise<string>;
  /** only for a host in company: ends the run and takes everybody back to the room */ onLobby?(): void;
  /** the room this run is played in, when there is one (also right after onInvite resolves) */ lobby?: LobbyApi | null;
}
/** Everything about the run on one page: what to do on the left, what you have on the right. */
export class PauseScreen extends Screen {
  private sure: 'restart' | 'quit' | 'room' | null = null; private side: 'run' | 'invite' = 'run'; private busy = false; private err = ''; private code = ''; private off: (() => void) | null = null; private who = ''; private went = false; private clock = 0;
  constructor(ui: UI, private o: PauseOptions) { super(ui, 'page pause'); this.watch(); this.clock = window.setInterval(() => { if (this.alive && !this.root.hidden && !this.busy && this.goesOn !== this.went) this.rebuild(); }, 400); }
  /** friends are playing, so nothing stops for us */ private get goesOn(): boolean { return this.online && (this.company || (!!this.o.online && this.o.isHost === false)); }
  private get online(): boolean { return !!this.o.online || !!this.code; }
  /** somebody else is really here */ private get company(): boolean { return this.o.lobby ? this.o.lobby.state.players.filter((p) => !p.away).length > 1 : !!this.o.online; }
  private watch(): void { this.off ??= this.o.lobby?.onChange(() => { const k = this.o.lobby!.state.players.map((p) => p.id + p.name + p.hero + (p.away ? 'x' : '')).join(); if (this.alive && this.side === 'invite' && k !== this.who && !this.root.hidden) { this.who = k; this.rebuild(); } }) ?? null; }
  protected override onDispose(): void { this.off?.(); clearInterval(this.clock); }
  /** stardust that comes home if one leaves now (growth.md 5.4) */ private get worth(): number { const s = this.o.state; return worthBanking(s) ? applyRun(this.ui.store.profile, summarise(s, this.o.localSlots[0], s.mode === 'daily' ? today() : undefined)).gains.dustSum : 0; }
  private resume(): void { this.close(); this.o.onResume(); }
  private async invite(): Promise<void> { this.sure = null; this.side = 'invite'; const have = this.o.lobby?.state.status === 'open' ? this.o.lobby.state.code : ''; if (have || !this.o.onInvite) { this.code = have; this.rebuild(); return; } this.busy = true; this.err = ''; this.rebuild(); try { this.code = await this.o.onInvite(); this.watch(); uiBus.sound('tie'); } catch (e) { this.err = (e as Error).message; uiBus.sound('deny'); } this.busy = false; if (this.alive) this.rebuild(); }
  protected build(): void {
    const { state: s } = this.o, P = S.pause, online = this.online; this.went = this.goesOn; const row = (label: string, o: BtnOpts & { k: string }): HTMLElement => { const b = button(label, o); b.dataset.k = o.k; return b; };
    const ask = (k: 'restart' | 'quit' | 'room', f: () => void) => (): void => { if (this.sure === k) { this.close(); f(); } else { this.sure = k; uiBus.sound('deny'); this.rebuild(); } }; const can = !!this.o.onInvite || !!this.o.lobby;
    this.root.append(h('section.pmenu', null, h('h1', null, t(this.went ? P.titleOnline : P.title)), h('p.when', null, `${s.waves > 900 ? t(S.common.waveN, { n: s.wave }) : `${t(S.common.waveN, { n: s.wave })} ${t(S.common.of)} ${s.waves}`} · ${mmss(s.stats.time)}`), h('p.pstate', { class: this.went ? 'on' : '', role: 'status' }, t(this.went ? P.goesOn : P.stands)),
      h('div.stackb', null, row(t(P.resume), { k: 'resume', kind: 'brass', size: 'big', icon: 'play', auto: true, back: true, on: () => this.resume() }),
        can ? row(t(S.lobby.invite), { k: 'invite', icon: 'invite', cls: this.side === 'invite' ? 'cur' : '', on: () => { if (this.side === 'invite' && !this.busy && !this.err) { this.side = 'run'; this.rebuild(); } else void this.invite(); } }) : null,
        row(t(P.settings), { k: 'settings', icon: 'gear', on: () => this.ui.open(new SettingsScreen(this.ui)) }), row(t(P.how), { k: 'how', icon: 'book', on: () => this.ui.open(new HowScreen(this.ui)) }),
        this.o.onPhoto ? row(t(P.photo), { k: 'photo', icon: 'camera', on: () => { this.close(); this.o.onPhoto!(); } }) : null,
        this.o.onRestart && (!online || this.o.isHost !== false) ? row(t(this.sure === 'restart' ? P.restartSure : P.restart), { k: 'restart', kind: this.sure === 'restart' ? 'red' : 'green', icon: 'reroll', on: ask('restart', this.o.onRestart) }) : null,
        this.o.onLobby && this.company ? row(t(this.sure === 'room' ? P.roomSure : P.room), { k: 'room', kind: this.sure === 'room' ? 'red' : 'green', icon: 'people', on: ask('room', this.o.onLobby) }) : null,
        row(this.sure === 'quit' ? t(online && this.company ? (this.worth ? P.quitCountsOnline : P.quitSureOnline) : this.worth ? P.quitCounts : P.quitSure, { n: this.worth }) : t(online ? P.quitOnline : P.quit), { k: 'quit', kind: this.sure === 'quit' ? 'red' : 'green', icon: online ? 'home' : 'cabinet', on: ask('quit', this.o.onQuit) }))),
      this.side === 'invite' ? this.inviting() : this.overview());
  }
  private inviting(): HTMLElement {
    const L = S.lobby, e = (this.err in S.errors ? this.err : 'unknown') as LobbyError, st = this.o.lobby?.state;
    if (this.busy) return h('aside.pside.pinv', { role: 'status' }, h('h2', null, t(L.inviteOpening)), h('i.dotsrun', null, h('i'), h('i'), h('i')), h('p', null, t(L.patience)));
    if (this.err) return h('aside.pside.pinv', { role: 'alert' }, h('h2', null, t(S.errors[e])), h('p', null, t(S.help[e])), st?.advice ? h('p', null, t(st.advice)) : null, button(t(L.retry), { kind: 'brass', on: () => void this.invite() }));
    const seat = (id: string): number | undefined => this.o.state.heroes.find((x) => x.playerId === id)?.id;
    const code = this.code || st?.code || ''; return h('aside.pside.pinv.scroll', null, h('h2', null, t(L.invite)), h('p', null, t(L.inviteSub)), inviteCard(code), st ? h('ul.inhere', null, st.players.map((p, i) => h('li', { style: { '--pc': `var(--p${p.color})` } }, h('span.mc', { html: heroPic(p.hero) }), h('b', null, el(playerSign(seat(p.id) ?? p.slot ?? i)), p.name)))) : null, this.o.onInvite ? h('p.quiet', null, t(L.inviteWait)) : null);
  }
  /** what you have: the Hearth, your Warden, the hand, the blessings and what they do together */
  private overview(): HTMLElement {
    const { state: s } = this.o, P = S.pause, x = s.heroes[this.o.localSlots[0]], stacks = x ? charmStacks(x.charms) : [], lit = s.lamp.level, next = LAMP_STEPS[lit], cost = lampCost(s), mine = TOWER_IDS.filter((k) => x && holds(x.hand, k));
    const pairs = stacks.flatMap(({ def }, i) => partners(def.id, stacks.slice(i + 1).map((y) => y.def.id)).map((p) => ({ a: def.id, b: p.with, x: `${t(def.name)} + ${t(stacks.find((y) => y.def.id === p.with)!.def.name)}`, y: t(p.text) }))).slice(0, 6), sums = x ? charmSummary(x.hero, x.charms, this.ui.store.profile.perks) : [];
    return h('aside.pside.scroll.cue', null,
      h('section.phearth', null, h('h2', null, t(S.hud.lampDir), h('span.num', null, ` ${Math.ceil(s.lampHp)}`), h('small', null, `/${Math.round(s.lampMaxHp)}`)), h('ol', null, LAMP_STEPS.map((st, i) => h('li', { class: i < lit ? 'on' : i === lit ? 'nx' : '' }, el(thingIcon(st.icon)), h('div', null, h('b', null, t(st.name)), h('small', null, i < lit ? t(st.desc) : i === lit ? t(P.lampCost, { n: cost }) : ''))))), next ? h('p', null, t(P.lampHow)) : h('p', null, t(P.lampFull))),
      x ? h('section.pab', null, h('h2', null, t(HEROES[x.hero].name), h('small', null, t(P.level, { n: s.level }))), h('ul.myabs', null, SLOTS.map((k) => { const a = abilityOf(x.hero, k), r = x[`${k}R`], f = x[`${k}F`]; return h('li', { class: r ? '' : 'none' }, h('span.pabi', { html: icon(slotPic(x.hero, k)) }), h('div', null, h('b', null, t(a.name), h('span.pips', { 'aria-label': `${r}/4` }, Array.from({ length: 4 }, (_, i) => h('i', { class: i < r ? 'on' : '' })))), r && f ? h('em', null, t(a.forms[f - 1].name)) : null, h('p', null, t(abilityText(a, Math.max(1, r))), r ? null : h('small', null, ` ${t(P.untaken)[0].toUpperCase()}${t(P.untaken).slice(1)}.`)))); }))) : null,
      h('section.pch', null, h('h2', null, t(P.charms)), stacks.length ? h('ul.chl', null, stacks.map(({ def, n }) => h('li', { class: `r${def.rarity}`, style: { '--kc': blessHue(def.id) }, title: t(kindName(def.id)) }, h('span.chip', null, el(blessIcon(def.id))), h('div', null, h('b', null, t(def.name), n > 1 ? h('span.num', null, ` ×${n}`) : null), h('p', null, t(descOf(def.id, x!.hero))))))) : h('p.none', null, t(P.noCharms)),
        pairs.length ? h('div.pairs', null, h('h3', null, t(P.pairs)), h('ul', null, pairs.map((p) => h('li', null, el(blessIcon(p.a, 'sm')), el(blessIcon(p.b, 'sm')), h('span', null, h('b', null, p.x), h('small', null, p.y)))))) : null,
        sums.length ? h('div.psum', null, h('h3', null, t(P.sum)), h('dl.sums', null, sums.map((r) => h('div', null, h('dt', null, t(r.label)), h('dd.num', null, t(r.value)))))) : null),
      h('section.ptw', null, h('h2', null, t(P.hand)), h('ul.standing', null, mine.map((k) => { const up = s.towers.filter((w) => w.type === k), best = [...up].sort((a, b) => b.level - a.level)[0], kills = up.reduce((n, w) => n + w.kills, 0); return h('li', { class: up.length ? 'up' : '' }, h('span', { html: towerIcon(k, best?.branch ?? '') }), h('div', null, h('b', null, t(best ? towerName(k, best.level, best.branch) : towerName(k, 1, ''))), h('small', null, up.length ? `${t(P.standing, { n: up.length })} · ${t(S.drawer.kills, { n: kills })}` : ''))); }))));
  }
  override onBack(): boolean { if (this.sure) { this.sure = null; this.rebuild(); return true; } if (this.side === 'invite') { this.side = 'run'; this.rebuild(); return true; } this.resume(); return true; }
}
