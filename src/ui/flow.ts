/** Wires the menu pages to each other and hands the app one finished request: start this run. */
import type { Difficulty, GameMode, HeroId, LevelId, RunSetup } from '@/sim/types';
import { borrowHero, CABINET, dailySpecimen, daySeat, endlessUnlocked, unlockedHeroes, unlockedLevels, weekOf, weekSpecimen } from '@/content';
import type { GameId, LobbyApi, LobbyProfile, NightPick } from './lobby-api';
import { kitOf } from '@/swarm/content/profile';
import { normaliseCode } from './lobby-api';
import { t } from './dom';
import { S } from './strings';
import { playerCard, playerSeat } from './card';
import { isBuilt, readLevelInfo, tint } from './levels-info';
import { TIDIED, today } from './store';
import { MenuScreen } from './screens/menu';
import { CabinetScreen } from './screens/cabinet';
import { LobbyScreen } from './screens/lobby';
import { PAGES } from './screens';
import type { UI } from './ui';

export interface RunRequest { setup: RunSetup; /** the hero slot on this machine: one entry */ localSlots: number[]; online: boolean; /** daily specimen: the date it belongs to */ date?: string }
export interface FlowOptions {
  lobby: LobbyApi | null;
  startRun(r: RunRequest): void;
  /** the other game, alone: a night of Nattsverm */ startNight?(r: NightRequest): void;
  /** the pages of Night Swarm (`openDesk`, src/swarm/ui) */ desk?(f: MenuFlow, o?: { room?: boolean }): void;
  /** a room this window was in a moment ago (reload, crash): offered as "Back to ABCDE" */ lastRoom?(): string | null;
  /** a page about this diorama is up; answers with the one that stands behind the glass, if any */ backdrop?(id: LevelId, view: ShowcaseView): LevelId | null | void;
  /** fetch the newest release and reload (keeps `?join=…`) */ onReload?(): void;
  /** draw this figure inside the rectangle (CSS px), or stop drawing with null */ portrait?(hero: HeroId | null, rect: DOMRect | null, color: number): void;
  /** the same for a tower or an ability at work; say it again when the rectangle moves */ live?(what: TowerPicture | AbilityPicture | null, rect: DOMRect | null): void;
}
import type { ShowcaseView } from '@/game/showcase';
import type { AbilityPicture } from '@/game/show-ability';
import type { TowerPicture } from '@/game/show-tower';
import type { NightRequest } from '@/swarm/ui/api';
import type { SwarmPlayer } from '@/swarm/types';
export type Party = 'solo' | 'online';

export class MenuFlow {
  levelId: LevelId; difficulty: Difficulty; mode: GameMode = 'campaign'; party: Party = 'solo'; /** what a room that is opened now is for */ game: GameId = 'guard'; /** the card the room was last shown */ private told = '';
  constructor(readonly ui: UI, readonly o: FlowOptions) {
    const d = ui.store.data; const open = unlockedLevels(ui.store.profile); this.levelId = open.includes(d.lastLevel) ? d.lastLevel : 'cove'; this.game = d.lastGame; this.difficulty = d.lastDifficulty; void readLevelInfo(); this.settle(); ui.store.onChange(() => this.tell());
  }
  /** After starting over or bringing in another save: nothing stays chosen that is locked now. */
  settle(): void { const { data: d, profile: p } = this.ui.store; if (!unlockedLevels(p).includes(this.levelId)) this.levelId = 'cove'; if (!unlockedHeroes(p).includes(d.hero)) this.ui.store.update((x) => { x.hero = 'linnea'; }); }
  setParty(p: Party): void { this.party = p; }
  get canOnline(): boolean { return !!this.o.lobby; }
  /** what this player brings along, as the room gets to know it */ profile(): LobbyProfile { const c = playerCard(this.ui.store); this.told = JSON.stringify(c); return c; }
  /** the room hears of it when something on that card has changed, on whatever page */ private tell(): void { if (this.o.lobby?.state.status === 'open' && JSON.stringify(playerCard(this.ui.store)) !== this.told) this.o.lobby.setProfile(this.profile()); }
  /** The colours of the interface follow the diorama: the chosen one, and on the title page the one that can be seen. */
  look(id: LevelId, view: ShowcaseView): void { const seen = this.o.backdrop?.(id, view); tint(view === 'menu' && seen ? seen : id); }

  /** First screen: the menu, or straight into the room when the link carries a code. */
  start(): void { const code = normaliseCode(new URLSearchParams(location.search).get('join') ?? ''); if (code.length === 5 && this.o.lobby) this.lobby(code); else this.menu(); }
  menu(): void { this.reset(); this.look(this.levelId, 'menu'); this.ui.open(new MenuScreen(this)); const st = this.ui.store; if (st.seen(TIDIED)) { st.update((d) => { d.seen = d.seen.filter((x) => x !== TIDIED); }); setTimeout(() => this.ui.toast(t(S.bench.tidied), 7000), 900); } }
  /** The desk of Night Swarm (figure, arena, sewing box) over the menu, so "back" leads there. */
  nightDesk(): void { this.reset(); this.ui.open(new MenuScreen(this)); this.desk(); }
  /** `room`: only to choose arena and night for the room */ desk(o?: { room?: boolean }): void { this.ui.store.update((d) => { d.lastGame = 'swarm'; }); this.o.desk?.(this, o); }
  /** the same people again, with what they have won since */ nightPlayers(p: SwarmPlayer[]): SwarmPlayer[] { return p.map((x) => (x.playerId === 'local0' ? { ...x, kit: kitOf(this.ui.store.data.swarm, x.hero) } : x)); }
  /** One night, alone. The desk has made its choices; name, figure and what it owns come from the save. */
  beginSwarm(n: NightPick & { seed?: number; /** the night of the day: the date it belongs to */ date?: string; /** … and who goes out in it, whoever is chosen otherwise */ hero?: HeroId }): void {
    const d = this.ui.store.data, hero = n.hero ?? d.hero; this.ui.store.update((x) => { x.lastGame = 'swarm'; }); this.close();
    this.o.startNight?.({ setup: { game: 'swarm', stage: n.stage, night: n.night, mode: n.mode, vows: [...n.vows], seed: n.seed ?? (Math.random() * 0x7fffffff) | 0, players: [{ playerId: 'local0', name: d.name, hero, color: d.color, kit: kitOf(d.swarm, hero) }] }, online: false, date: n.date });
  }
  /** Level select over the menu, so "back" leads there. */
  cabinet(): void { this.reset(); const d = this.ui.store.data; if (unlockedLevels(this.ui.store.profile).includes(d.lastLevel)) this.levelId = d.lastLevel; this.ui.open(new MenuScreen(this)); this.ui.open(new CabinetScreen(this)); }
  lobby(code = ''): void { this.reset(); this.ui.open(new MenuScreen(this)); this.setParty('online'); this.game = this.o.lobby?.state.game ?? this.game; this.ui.open(new LobbyScreen(this, code)); }
  close(): void { this.o.portrait?.(null, null, 0); this.o.live?.(null, null); this.ui.closeAll(); }
  private reset(): void { this.close(); this.setParty('solo'); }
  /** the page for playing with friends, with this game on the table */ together(g: GameId): void { this.game = g; if (this.o.lobby?.state.status !== 'open') this.o.lobby?.setGame(g); this.setParty('online'); this.ui.open(new LobbyScreen(this)); }
  /** any page, by the name of the button that leads there (screens/index.ts) */ open(page: string): void { const make = PAGES[page]; if (make) this.ui.open(make(this)); else if (import.meta.env?.DEV) console.warn('no page', page); }
  pickHero(): void { this.open('hero'); }
  setHero(id: HeroId, color: number): void { this.ui.store.update((d) => { d.hero = id; d.color = color; }); }

  // ---- starting ------------------------------------------------------------------------------------------------------
  begin(): void {
    const mode = this.mode === 'endless' && !endlessUnlocked(this.ui.store.profile, this.levelId) ? 'campaign' : this.mode; this.chosen();
    this.go({ levelId: this.levelId, mode, difficulty: this.difficulty, seed: (Math.random() * 0x7fffffff) | 0, mutators: [], players: [playerSeat(this.ui.store)], patient: this.ui.store.settings.hints && !this.ui.store.profile.runs });
  }
  /** everybody with the same hand, learned or not, and one step in all of it */
  daily(): void { const date = today(), d = this.dailySpec(date); this.go({ levelId: d.levelId, mode: 'daily', difficulty: 'proper', seed: d.seed, mutators: [...d.mutators], players: [daySeat(playerSeat(this.ui.store), date)] }, date); }
  /** two rules at once on the numbers of Full Invasion, with everything one has; `date` is the week */
  weekly(): void { const week = weekOf(new Date().toISOString().slice(0, 10)), d = weekSpecimen(week, CABINET); this.go({ levelId: d.levelId, mode: 'daily', difficulty: 'infestation', seed: d.seed, mutators: [...d.mutators], players: [playerSeat(this.ui.store)] }, week); }
  /** a Warden who is still closed, once: it is written down in the moment the run starts */
  borrow(hero: HeroId): void { const st = this.ui.store, p = borrowHero(st.profile, hero, this.levelId); if (!p) return; this.chosen(); st.setProfile(p); this.go({ levelId: this.levelId, mode: 'campaign', difficulty: this.difficulty, seed: (Math.random() * 0x7fffffff) | 0, mutators: [], players: [playerSeat(st, hero)] }); }
  /** the map opens where one played last */ private chosen(): void { this.ui.store.update((d) => { d.lastLevel = this.levelId; d.lastDifficulty = this.difficulty; d.lastGame = 'guard'; }); }
  dailySpec(date = today()): ReturnType<typeof dailySpecimen> { const built = CABINET.filter(isBuilt); return dailySpecimen(date, built.length ? built : CABINET); }
  private go(setup: RunSetup, date?: string): void { this.close(); this.o.startRun({ setup, localSlots: [0], online: false, date }); }
}
