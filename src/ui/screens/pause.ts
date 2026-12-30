import type { GameState } from '@/sim/types';
import { CHARMS, HEROES, RARITY_NAME, charmStacks, towerName } from '@/content';
import { h, mmss, t } from '../dom';
import { S } from '../strings';
import { towerIcon } from '../icons';
import { thingIcon } from '../icons-things';
import { button, uiBus, type BtnOpts } from '../widgets';
import { Screen } from './screen';
import { HowScreen } from './how';
import { SettingsScreen } from './settings';
import type { UI } from '../ui';

export interface PauseOptions { state: GameState; localSlots: number[]; online?: boolean; isHost?: boolean; onResume(): void; onRestart?(): void; onQuit(): void; onPhoto?(): void }
/** "Back in five minutes": an enamel sign on two chains, and beside it what is tied to your bow. */
export class PauseScreen extends Screen {
  private sure: 'restart' | 'quit' | null = null;
  constructor(ui: UI, private o: PauseOptions) { super(ui, 'pause'); }
  private resume(): void { this.close(); this.o.onResume(); }
  protected build(): void {
    const { state: s, online } = this.o; const row = (label: string, o: BtnOpts & { k: string }): HTMLElement => { const b = button(label, o); b.dataset.k = o.k; return b; };
    const ask = (k: 'restart' | 'quit', f: () => void) => (): void => { if (this.sure === k) { this.close(); f(); } else { this.sure = k; uiBus.sound('deny'); this.rebuild(); } };
    const me = s.heroes[this.o.localSlots[0]];
    const stacks = this.o.localSlots.flatMap((i) => s.heroes[i] ? [{ x: s.heroes[i], c: charmStacks(s.heroes[i].charms) }] : []); const tw = new Map<string, { n: number; type: (typeof s.towers)[number] }>(); for (const w of s.towers) { const k = w.type + w.branch + (w.level > 3); const e = tw.get(k); if (e) e.n++; else tw.set(k, { n: 1, type: w }); }
    this.root.append(h('div.hungsign', null, h('i.nail'), h('i.cord.a'), h('i.cord.b'), h('section.plate.signface', null, h('i.scr'), h('i.scr'), h('i.scr'), h('i.scr'),
      h('h1', null, t(online ? S.pause.titleOnline : S.pause.title)), h('p.when', null, `${s.waves > 900 ? t(S.common.waveN, { n: s.wave }) : `${t(S.common.waveN, { n: s.wave })} ${t(S.common.of)} ${s.waves}`} · ${mmss(s.stats.time)}`),
      h('div.stackb', null,
        row(t(S.pause.resume), { k: 'resume', kind: 'brass', size: 'big', icon: 'play', auto: true, back: true, on: () => this.resume() }),
        row(t(S.pause.settings), { k: 'settings', icon: 'gear', on: () => this.ui.open(new SettingsScreen(this.ui)) }), row(t(S.pause.how), { k: 'how', icon: 'book', on: () => this.ui.open(new HowScreen(this.ui)) }),
        this.o.onPhoto ? row(t(S.pause.photo), { k: 'photo', icon: 'camera', on: () => { this.close(); this.o.onPhoto!(); } }) : null,
        this.o.onRestart && (!online || this.o.isHost) ? row(t(this.sure === 'restart' ? S.pause.restartSure : S.pause.restart), { k: 'restart', kind: this.sure === 'restart' ? 'red' : 'green', icon: 'reroll', on: ask('restart', this.o.onRestart) }) : null,
        row(this.sure === 'quit' ? t(S.pause.quitSure) : t(online ? S.pause.quitLobby : S.pause.quit), { k: 'quit', kind: this.sure === 'quit' ? 'red' : 'green', icon: online ? 'home' : 'cabinet', on: ask('quit', this.o.onQuit) })))),
      h('aside.paper.ruled.scroll.tied', null, ...stacks.map(({ x, c }) => h('section', null, h('h2', null, stacks.length > 1 ? x.name || t(HEROES[x.hero].name) : t(S.pause.charms)), c.length ? h('ul', null, c.map(({ def, n }) => h('li', null, h('span.chip', { class: 'r' + def.rarity, html: thingIcon(def.icon) }), h('div', null, h('b', null, t(def.name), n > 1 ? h('span.num', null, ` ×${n}`) : null), h('p', null, t(def.desc)))))) : h('p.none', null, t(S.pause.noCharms)))),
        tw.size ? h('section', null, h('h2', null, t(S.pause.towers)), h('ul.standing', null, [...tw.values()].map(({ n, type }) => h('li', null, h('span', { html: towerIcon(type.type, type.level > 3 ? type.branch : '') }), t(towerName(type.type, type.level, type.branch)), h('b.num', null, `×${n}`))))) : null));
    void me; void CHARMS; void RARITY_NAME;
  }
  override onBack(): boolean { if (this.sure) { this.sure = null; this.rebuild(); return true; } this.resume(); return true; }
}
